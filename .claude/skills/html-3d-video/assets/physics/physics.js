// Physics for frame-by-frame video. SI units everywhere: metres, seconds, kilograms, newtons.
//
// Two layers:
//   1. Closed-form motion (sprint, jump, swing) for things that move by their own muscles.
//   2. A rigid-body simulation (Rapier) for things that get hit, thrown, dropped or knocked over.
// The simulation is baked once before the first frame and then only sampled, so renderFrame(t) stays a
// pure function of t: chunked renders match, and slow motion or replays are just another sample time.
import RAPIER from '../vendor/rapier/rapier.mjs';

export const G = 9.81;
export const AIR = { rho: 1.225, mu: 1.81e-5 };
export const WATER = { rho: 998, mu: 1.0e-3 };
export const SEA = { rho: 1025, mu: 1.08e-3 };

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const len = (v) => Math.hypot(v[0], v[1], v[2]);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (v) => { const l = len(v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const V = (a) => ({ x: a[0], y: a[1], z: a[2] });
const A = (v) => [v.x, v.y, v.z];

// ---------------------------------------------------------------- formulas
export const f = {
  kmh: (ms) => ms * 3.6,
  ms: (kmh) => kmh / 3.6,
  jumpSpeed: (h, g = G) => Math.sqrt(2 * g * h),
  jumpHeight: (v, g = G) => (v * v) / (2 * g),
  airTime: (h, g = G) => 2 * Math.sqrt((2 * h) / g),
  range: (v, deg, g = G) => (v * v * Math.sin((2 * deg * Math.PI) / 180)) / g,
  minSpeedForRange: (d, g = G) => Math.sqrt(g * d),
  slideDistance: (v, mu, g = G) => (v * v) / (2 * mu * g),
  energy: (m, v) => 0.5 * m * v * v,
  // Mean contact force from an impulse. The contact time must come from a source: a rigid-body engine cannot know it.
  meanForce: (impulse, contactTime) => impulse / contactTime,
  terminalSpeed: ({ mass, cd, area, rho = AIR.rho, volume = 0, g = G }) =>
    Math.sqrt((2 * Math.max(0, mass - rho * volume) * g) / (rho * cd * area)),
  reynolds: (v, size, fluid = AIR) => (fluid.rho * v * size) / fluid.mu,
  // Schiller-Naumann sphere drag: right from dust and insects (Re < 1) up to balls (Re ~ 1e5).
  sphereCd: (re) => (re < 1e-9 ? 0 : re < 1000 ? (24 / re) * (1 + 0.15 * Math.pow(re, 0.687)) : 0.44),
};

// ---------------------------------------------------------------- closed-form motion
// Straight-line run: v = vmax (1 - e^(-t/tau)), then fades towards `cruise` once `hold` seconds have passed.
export function sprint({ vmax, tau = 1.5, start = 0, hold = Infinity, cruise = 0, decay = 3 }) {
  const vAcc = (s) => vmax * (1 - Math.exp(-s / tau));
  const xAcc = (s) => vmax * (s - tau * (1 - Math.exp(-s / tau)));
  const vh = hold === Infinity ? vmax : vAcc(hold);
  const xh = hold === Infinity ? 0 : xAcc(hold);
  const v = (t) => {
    const s = t - start;
    if (s <= 0) return 0;
    return s <= hold ? vAcc(s) : cruise + (vh - cruise) * Math.exp(-(s - hold) / decay);
  };
  const x = (t) => {
    const s = t - start;
    if (s <= 0) return 0;
    if (s <= hold) return xAcc(s);
    const u = s - hold;
    return xh + cruise * u + (vh - cruise) * decay * (1 - Math.exp(-u / decay));
  };
  const timeAt = (d) => {
    let lo = start, hi = start + 1;
    while (x(hi) < d) { hi = start + (hi - start) * 2; if (hi > 1e7) return Infinity; }
    for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (x(m) < d) lo = m; else hi = m; }
    return (lo + hi) / 2;
  };
  return { x, v, timeAt, a0: vmax / tau };
}

// Leg phase locked to distance, so planted feet never slide. `swing` is the foot angle range in stance.
// Returns the foot offset along the run direction (m, relative to the hip) and its lift (m).
export function footCycle(distance, { stride, duty = 0.4, phase = 0, lift = 0.15 }) {
  const p = (((distance / stride + phase) % 1) + 1) % 1;
  const reach = stride * duty; // body travel while this foot is planted
  if (p < duty) return { planted: true, along: reach * (0.5 - p / duty), lift: 0 };
  const k = (p - duty) / (1 - duty);
  const s = k * k * (3 - 2 * k);
  return { planted: false, along: reach * (s - 0.5), lift: lift * Math.sin(Math.PI * k) };
}

// Standing or running jump of the centre of mass. y = 0 is the centre of mass at the instant of take-off.
// `height` is the rise after take-off; or give `speed`. `angle` 90 = straight up. t0 = start of the push.
export function jump({ height, speed, angle = 90, t0 = 0, push = 0.2, land = push, crouch = 0.35, g = G }) {
  const rad = (angle * Math.PI) / 180;
  const vy = height !== undefined ? Math.sqrt(2 * g * height) : speed * Math.sin(rad);
  const vx = angle === 90 ? 0 : vy / Math.tan(rad);
  const tp = (2 * push) / vy;
  const ap = vy / tp;
  const ax = vx / tp;
  const takeoff = t0 + tp;
  const air = (2 * vy) / g;
  const landing = takeoff + air;
  const tl = (2 * land) / vy;
  const at = (t) => {
    if (t < t0 - crouch) return { x: -0.5 * ax * tp * tp, y: 0, vx: 0, vy: 0, phase: 'stand' };
    if (t < t0) {
      const k = (t - t0 + crouch) / crouch;
      return { x: -0.5 * ax * tp * tp, y: -push * k * k * (3 - 2 * k), vx: 0, vy: (-push * 6 * k * (1 - k)) / crouch, phase: 'crouch' };
    }
    if (t < takeoff) {
      const s = t - t0;
      return { x: 0.5 * ax * (s * s - tp * tp), y: -push + 0.5 * ap * s * s, vx: ax * s, vy: ap * s, phase: 'push' };
    }
    if (t < landing) {
      const s = t - takeoff;
      return { x: vx * s, y: vy * s - 0.5 * g * s * s, vx, vy: vy - g * s, phase: 'air' };
    }
    if (t < landing + tl) {
      const s = t - landing;
      const k = s / tl;
      return { x: vx * air + vx * (s - (0.5 * s * s) / tl), y: -vy * s + (0.5 * vy * s * s) / tl, vx: vx * (1 - k), vy: -vy * (1 - k), phase: 'land' };
    }
    const k = clamp((t - landing - tl) / 0.45, 0, 1);
    return { x: vx * air + 0.5 * vx * tl, y: -land * (1 - k * k * (3 - 2 * k)), vx: 0, vy: 0, phase: 'stand' };
  };
  return {
    at, takeoff, landing, end: landing + tl, apex: takeoff + vy / g, airTime: air,
    height: (vy * vy) / (2 * g), distance: vx * air, speed: Math.hypot(vx, vy),
    pushTime: tp, groundForce: Math.hypot(ap + g, ax) / g, // in body weights
    peakPower: Math.hypot(ap + g, ax) * Math.hypot(vx, vy), // W per kg at take-off
  };
}

// A limb or tail swung about a joint by a constant torque. It reaches `speed` at the tip at time `hit`.
// Pass the limb speed left after the blow (strike().limbAfter) as `after` so follow-through is honest.
export function swing({ radius, speed, hit, back = 1.6, after = 0, settle = 0.35 }) {
  const w = speed / radius;
  const T = (2 * back) / w;
  const al = w / T;
  const wa = after / radius;
  return {
    start: hit - T, duration: T, angularSpeed: w,
    angle: (t) => {
      if (t <= hit - T) return -back;
      if (t <= hit) { const s = t - (hit - T); return -back + 0.5 * al * s * s; }
      return wa * settle * (1 - Math.exp(-(t - hit) / settle));
    },
    tipSpeed: (t) => (t <= hit - T ? 0 : t <= hit ? al * (t - (hit - T)) * radius : after * Math.exp(-(t - hit) / settle)),
  };
}

// Video time -> simulated time. keys: [[videoTime, rate], ...]; the rate holds until the next key.
// [[0, 1], [2, 0.1], [4, 1]] plays real time, then 10x slow motion from 2 s to 4 s, then real time.
export function timeWarp(keys, offset = 0) {
  const ks = [...keys].sort((a, b) => a[0] - b[0]);
  const rate = (t) => { let r = ks[0][1]; for (const k of ks) if (t >= k[0]) r = k[1]; return r; };
  const map = (t) => {
    let s = offset;
    for (let i = 0; i < ks.length; i++) {
      const a = ks[i][0];
      const b = i + 1 < ks.length ? ks[i + 1][0] : Infinity;
      if (t <= a) break;
      s += (Math.min(t, b) - a) * ks[i][1];
    }
    return s;
  };
  return { map, rate };
}

// ---------------------------------------------------------------- rigid-body simulation
function colliderDesc(shape) {
  const [kind, a] = Object.entries(shape)[0];
  const C = RAPIER.ColliderDesc;
  // Sizes match the three.js geometry of the same name (full sizes, not halves).
  if (kind === 'ball') return C.ball(a);
  if (kind === 'box') return C.cuboid(a[0] / 2, a[1] / 2, a[2] / 2);
  if (kind === 'capsule') return C.capsule(a[1] / 2, a[0]);
  if (kind === 'cylinder') return C.cylinder(a[1] / 2, a[0]);
  if (kind === 'cone') return C.cone(a[1] / 2, a[0]);
  if (kind === 'hull') { const d = C.convexHull(a); if (!d) throw new Error('physics: hull failed'); return d; }
  throw new Error('physics: unknown shape ' + kind);
}

const quat = (r) => {
  if (!r) return { x: 0, y: 0, z: 0, w: 1 };
  if (r.w !== undefined) return r;
  if (r.length === 4) return { x: r[0], y: r[1], z: r[2], w: r[3] };
  const [x, y, z] = r.map((q) => q / 2);
  const [cx, sx, cy, sy, cz, sz] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)];
  return { x: sx * cy * cz + cx * sy * sz, y: cx * sy * cz - sx * cy * sz, z: cx * cy * sz + sx * sy * cz, w: cx * cy * cz - sx * sy * sz };
};

const STRIDE = 13; // pos 3, quat 4, linvel 3, angvel 3

export async function createSim({ duration, hz = 480, gravity = G, fluid = AIR, surfaceY = Infinity } = {}) {
  await RAPIER.init();
  if (!(duration > 0)) throw new Error('physics: duration is required');
  const world = new RAPIER.World({ x: 0, y: -gravity, z: 0 });
  world.timestep = 1 / hz;
  world.integrationParameters.numSolverIterations = 8;
  const queue = new RAPIER.EventQueue(true);
  const bodies = [];
  const byCollider = new Map();
  const events = [];
  const spans = [];
  const steps = Math.ceil(duration * hz);
  let baked = false;
  let groupBit = 1;

  // Friction and restitution multiply, statics default to 1: so a body's own `friction` IS the coefficient
  // against the ground, and between two bodies the product applies.
  const finish = (desc, friction, restitution) => desc
    .setFriction(friction).setRestitution(restitution)
    .setFrictionCombineRule(RAPIER.CoefficientCombineRule.Multiply)
    .setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Multiply)
    .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);

  const sim = {
    RAPIER, world, bodies, impacts: [], strikes: [], hz, duration,

    addStatic({ name = 'static', shape, pos = [0, 0, 0], rot, friction = 1, restitution = 1 }) {
      const rb = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(...pos).setRotation(quat(rot)));
      const c = world.createCollider(finish(colliderDesc(shape), friction, restitution), rb);
      const b = { name, rb, static: true };
      byCollider.set(c.handle, b);
      return b;
    },
    addFloor({ y = 0, size = 400, friction = 1, restitution = 1 } = {}) {
      return sim.addStatic({ name: 'floor', shape: { box: [size, 2, size] }, pos: [0, y - 1, 0], friction, restitution });
    },

    // cd: number or 'sphere' (Reynolds-dependent). area (m2) and volume (m3) default to the shape's own for balls.
    addBody(o) {
      if (!(o.mass > 0)) throw new Error(`physics: body "${o.name || '?'}" needs a mass in kg`);
      const ball = o.shape && o.shape.ball;
      const volume = o.volume ?? (ball ? (4 / 3) * Math.PI * ball ** 3 : 0);
      const area = o.area ?? (ball ? Math.PI * ball ** 2 : 0);
      if (o.cd && !area) throw new Error(`physics: body "${o.name}" has cd but no area`);
      // Added mass: accelerating a body in a dense fluid also accelerates fluid around it (0.5 V for a sphere).
      const added = (o.addedMass || 0) * fluid.rho * volume;
      const total = o.mass + added;
      const desc = RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(...(o.pos || [0, 0, 0])).setRotation(quat(o.rot))
        .setLinvel(...(o.vel || [0, 0, 0])).setAngvel(V(o.angvel || [0, 0, 0]))
        .setCcdEnabled(true).setCanSleep(false).setGravityScale(o.mass / total)
        .setAngularDamping(o.angularDamping || 0);
      const rb = world.createRigidBody(desc);
      const cd = finish(colliderDesc(o.shape), o.friction ?? 0.6, o.restitution ?? 0.1).setMass(total);
      if (o.groups !== undefined) cd.setCollisionGroups(o.groups);
      const c = world.createCollider(cd, rb);
      const b = { name: 'body', ...o, rb, volume, area, total, size: ball ? 2 * ball : Math.sqrt(area), index: bodies.length };
      if (o.holdUntil !== undefined) { b.held = true; rb.setBodyType(RAPIER.RigidBodyType.Fixed, false); }
      byCollider.set(c.handle, b);
      bodies.push(b);
      return b;
    },

    at(t, fn) { events.push({ t, fn }); return sim; },
    during(t0, t1, fn) { spans.push({ t0, t1, fn }); return sim; },

    // A blow from a limb of effective mass `mass` moving at `speed`, solved with Newton's impact law at the
    // contact point, including the spin it gives the target. The returned object is filled in by bake().
    strike({ target, t, mass, speed, dir, point, restitution = 0.1, name = 'strike' }) {
      const n = unit(dir);
      const r = { name, t, limbSpeed: speed, limbMass: mass, limbEnergy: f.energy(mass, speed) };
      sim.strikes.push(r);
      events.push({ t, order: 1, fn: () => {
        const rb = target.rb;
        rb.recomputeMassPropertiesFromColliders();
        const p = point || A(rb.worldCom());
        const k = 1 / mass + (target.jointed ? jointedInvMass(rb, p, n) : freeInvMass(rb, p, n));
        const vp = A(rb.velocityAtPoint(V(p)));
        const closing = speed - dot(vp, n);
        const J = closing > 0 ? ((1 + restitution) * closing) / k : 0;
        rb.applyImpulseAtPoint(V(n.map((q) => q * J)), V(p), true);
        Object.assign(r, { impulse: J, limbAfter: speed - J / mass, targetSpeed: J * rb.invMass(), point: p, dir: n });
      } });
      return r;
    },
    // A measured impulse (N s), for sources that report the impulse itself.
    push({ target, t, impulse, dir, point, name = 'push' }) {
      const n = unit(dir);
      const r = { name, t, impulse };
      sim.strikes.push(r);
      events.push({ t, order: 1, fn: () => {
        const rb = target.rb;
        rb.recomputeMassPropertiesFromColliders();
        const p = point || A(rb.worldCom());
        rb.applyImpulseAtPoint(V(n.map((q) => q * impulse)), V(p), true);
        Object.assign(r, { point: p, dir: n, targetSpeed: impulse * rb.invMass() });
      } });
      return r;
    },

    // Crash-test dummy: 13 parts, standing, facing +z, feet at `pos`. Mass shares are Dempster's body-segment
    // fractions. Joints have limits and a little stiffness. It stands still until `holdUntil`, then falls freely.
    addDummy({ name = 'dummy', pos = [0, 0, 0], height = 1.75, mass = 70, holdUntil, friction = 0.6, yaw = 0, stiffness = 1 }) {
      const h = height / 1.75;
      const bit = 1 << (groupBit = (groupBit % 14) + 1);
      const groups = ((bit << 16) | (0xffff & ~bit)) >>> 0; // parts of one dummy do not collide with each other
      const cs = Math.cos(yaw), sn = Math.sin(yaw);
      const place = (p) => [pos[0] + (p[0] * cs + p[2] * sn) * h, pos[1] + p[1] * h, pos[2] + (-p[0] * sn + p[2] * cs) * h];
      const defs = {
        pelvis: [{ capsule: [0.12, 0.10] }, 0.142, [0, 0.98, 0], true],
        chest: [{ capsule: [0.145, 0.20] }, 0.355, [0, 1.27, 0]],
        head: [{ ball: 0.115 }, 0.081, [0, 1.635, 0]],
        thighL: [{ capsule: [0.075, 0.27] }, 0.1, [0.1, 0.71, 0]], thighR: [{ capsule: [0.075, 0.27] }, 0.1, [-0.1, 0.71, 0]],
        shinL: [{ capsule: [0.055, 0.30] }, 0.0465, [0.1, 0.29, 0]], shinR: [{ capsule: [0.055, 0.30] }, 0.0465, [-0.1, 0.29, 0]],
        footL: [{ box: [0.09, 0.07, 0.25] }, 0.0145, [0.1, 0.036, 0.05]], footR: [{ box: [0.09, 0.07, 0.25] }, 0.0145, [-0.1, 0.036, 0.05]],
        armL: [{ capsule: [0.045, 0.20] }, 0.028, [0.215, 1.27, 0]], armR: [{ capsule: [0.045, 0.20] }, 0.028, [-0.215, 1.27, 0]],
        foreL: [{ capsule: [0.038, 0.24] }, 0.022, [0.215, 0.97, 0]], foreR: [{ capsule: [0.038, 0.24] }, 0.022, [-0.215, 0.97, 0]],
      };
      const parts = {};
      for (const [k, [shape, share, p, sideways]] of Object.entries(defs)) {
        const [kind, a] = Object.entries(shape)[0];
        const s = { [kind]: Array.isArray(a) ? a.map((q) => q * h) : a * h };
        parts[k] = sim.addBody({
          name: `${name}.${k}`, shape: s, mass: share * mass, pos: place(p), friction, restitution: 0.05, groups, holdUntil,
          rot: sideways ? mulQ(quat([0, yaw, 0]), quat([0, 0, Math.PI / 2])) : [0, yaw, 0],
          angularDamping: 0.4, part: k,
        });
      }
      const D = Math.PI / 180;
      const scale = (mass / 70) * h * h * stiffness;
      const link = (a, b, p, kind, lim, k = 12, c = 2.5) => {
        const w = place(p);
        const la = toLocal(parts[a].rb, w), lb = toLocal(parts[b].rb, w);
        let j;
        if (kind === 'hinge') {
          const axis = [cs, 0, -sn];
          j = world.createImpulseJoint(RAPIER.JointData.revoluteWithAxes(V(la), V(lb), V(dirLocal(parts[a].rb, axis)), V(dirLocal(parts[b].rb, axis))), parts[a].rb, parts[b].rb, true);
          j.setLimits(lim[0] * D, lim[1] * D);
          j.configureMotorPosition(0, k * scale, c * scale);
        } else {
          j = world.createImpulseJoint(RAPIER.JointData.spherical(V(la), V(lb)), parts[a].rb, parts[b].rb, true);
          // Align both joint frames in the standing pose so limits are measured from "standing".
          const q = quat([0, yaw, 0]);
          j.setFrameX1(mulQ(conj(parts[a].rb.rotation()), q));
          j.setFrameX2(mulQ(conj(parts[b].rb.rotation()), q));
          ['AngX', 'AngY', 'AngZ'].forEach((ax, i) => {
            const id = RAPIER.JointAxis[ax];
            j.rawSet.jointSetLimits(j.handle, id, lim[i][0] * D, lim[i][1] * D);
            j.rawSet.jointConfigureMotorPosition(j.handle, id, 0, k * scale, c * scale);
          });
        }
        j.setContactsEnabled(false);
        return j;
      };
      // +x rotation tips a part's top towards +z; so legs swing forward with negative x rotation.
      link('pelvis', 'chest', [0, 1.09, 0], 'ball', [[-25, 45], [-30, 30], [-25, 25]], 60, 8);
      link('chest', 'head', [0, 1.5, 0], 'ball', [[-45, 45], [-50, 50], [-35, 35]], 10, 1.2);
      for (const [s, x] of [['L', 1], ['R', -1]]) {
        const out = (a, b) => (x > 0 ? [-a, b] : [-b, a]);
        link('pelvis', 'thigh' + s, [0.1 * x, 0.9, 0], 'ball', [[-110, 20], [-30, 30], out(15, 40)], 14, 4);
        link('thigh' + s, 'shin' + s, [0.1 * x, 0.5, 0], 'hinge', [0, 135], 8, 2.5);
        link('shin' + s, 'foot' + s, [0.1 * x, 0.075, 0], 'hinge', [-25, 40], 6, 0.8);
        link('chest', 'arm' + s, [0.215 * x, 1.41, 0], 'ball', [[-170, 50], [-60, 60], out(20, 120)], 3, 1);
        link('arm' + s, 'fore' + s, [0.215 * x, 1.12, 0], 'hinge', [-140, 0], 2, 0.6);
      }
      const all = Object.values(parts);
      for (const b of all) b.jointed = true;
      return { name, parts, all, mass, height, chest: parts.chest };
    },

    bake() {
      if (baked) throw new Error('physics: already baked');
      baked = true;
      events.sort((a, b) => a.t - b.t || (a.order || 0) - (b.order || 0));
      for (const b of bodies) b.rec = new Float32Array((steps + 1) * STRIDE);
      let ei = 0;
      const dt = 1 / hz;
      for (let i = 0; i <= steps; i++) {
        const t = i * dt;
        for (const b of bodies) {
          if (b.held && t >= b.holdUntil - 1e-9) {
            b.held = false;
            b.rb.setBodyType(RAPIER.RigidBodyType.Dynamic, true);
            b.rb.recomputeMassPropertiesFromColliders();
          }
        }
        while (ei < events.length && events[ei].t <= t + 1e-9) events[ei++].fn(sim, t);
        for (const b of bodies) {
          const p = b.rb.translation(), q = b.rb.rotation(), v = b.rb.linvel(), w = b.rb.angvel();
          if (!Number.isFinite(p.x + p.y + p.z + q.w)) throw new Error(`physics: "${b.name}" blew up at t=${t.toFixed(3)} s`);
          b.rec.set([p.x, p.y, p.z, q.x, q.y, q.z, q.w, v.x, v.y, v.z, w.x, w.y, w.z], i * STRIDE);
        }
        if (i === steps) break;
        for (const b of bodies) {
          if (b.held) continue;
          b.rb.resetForces(false);
          b.rb.resetTorques(false);
          fluidForces(b, dt);
        }
        for (const s of spans) if (t >= s.t0 && t < s.t1) s.fn(sim, t, dt);
        world.step(queue);
        queue.drainCollisionEvents((h1, h2, started) => {
          if (!started) return;
          const a = byCollider.get(h1), b = byCollider.get(h2);
          const va = a.static ? [0, 0, 0] : [...a.rec.subarray(i * STRIDE + 7, i * STRIDE + 10)];
          const vb = b.static ? [0, 0, 0] : [...b.rec.subarray(i * STRIDE + 7, i * STRIDE + 10)];
          const speed = len(sub(va, vb));
          if (speed > 0.05) sim.impacts.push({ t: t + dt, a: a.name, b: b.name, speed });
        });
      }
      return sim;
    },

    // State of a body at simulated time s (seconds).
    state(b, s) {
      if (!baked) throw new Error('physics: call bake() first');
      const x = clamp(s * hz, 0, steps);
      const i = Math.min(steps - 1, Math.floor(x));
      const k = x - i;
      const R = b.rec, o = i * STRIDE, n = o + STRIDE;
      const mix = (j) => R[o + j] + (R[n + j] - R[o + j]) * k;
      const sgn = R[o + 3] * R[n + 3] + R[o + 4] * R[n + 4] + R[o + 5] * R[n + 5] + R[o + 6] * R[n + 6] < 0 ? -1 : 1;
      let q = [3, 4, 5, 6].map((j) => R[o + j] + (sgn * R[n + j] - R[o + j]) * k);
      const ql = Math.hypot(...q);
      q = q.map((c) => c / ql);
      const vel = [mix(7), mix(8), mix(9)];
      return { pos: [mix(0), mix(1), mix(2)], quat: q, vel, angvel: [mix(10), mix(11), mix(12)], speed: len(vel) };
    },
    // Copies the state at simulated time s onto every body's `mesh`.
    apply(s) {
      for (const b of bodies) {
        if (!b.mesh) continue;
        const st = sim.state(b, s);
        b.mesh.position.set(...st.pos);
        b.mesh.quaternion.set(...st.quat);
      }
    },
    com(list, s) {
      let m = 0; const c = [0, 0, 0], v = [0, 0, 0];
      for (const b of list) { const st = sim.state(b, s); m += b.mass; for (let i = 0; i < 3; i++) { c[i] += b.mass * st.pos[i]; v[i] += b.mass * st.vel[i]; } }
      return { pos: c.map((q) => q / m), vel: v.map((q) => q / m), mass: m };
    },
    // Highest point the centre reaches, and how far it ends up from the start on the ground plane.
    peak(b) { let y = -Infinity, t = 0; for (let i = 0; i <= steps; i++) { const q = b.rec[i * STRIDE + 1]; if (q > y) { y = q; t = i / hz; } } return { y, t }; },
    travel(b, s = duration) { const a = sim.state(b, 0).pos, c = sim.state(b, s).pos; return Math.hypot(c[0] - a[0], c[2] - a[2]); },
    // Fingerprint of the whole bake: two renders are identical when their hashes are.
    hash() {
      let h = 2166136261;
      for (const b of bodies) for (const x of new Uint32Array(b.rec.buffer)) { h ^= x; h = Math.imul(h, 16777619); }
      return (h >>> 0).toString(16).padStart(8, '0');
    },
  };

  // How easily point p of a body gives way along n, in 1/kg. Free body: textbook formula with spin.
  function freeInvMass(rb, p, n) {
    const c = cross(sub(p, A(rb.worldCom())), n);
    const e = rb.effectiveWorldInvInertia().elements;
    const Ic = [e[0] * c[0] + e[1] * c[1] + e[2] * c[2], e[1] * c[0] + e[3] * c[1] + e[4] * c[2], e[2] * c[0] + e[4] * c[1] + e[5] * c[2]];
    return rb.invMass() + dot(c, Ic);
  }
  // Body in a jointed chain: its neighbours resist too. Measured by tapping a copy of the world with 1 N s.
  function jointedInvMass(rb, p, n) {
    const snap = world.takeSnapshot();
    const probe = (J) => {
      const w = RAPIER.World.restoreSnapshot(snap);
      const r = w.getRigidBody(rb.handle);
      w.timestep = 1e-5;
      w.integrationParameters.numSolverIterations = 40;
      if (J) r.applyImpulseAtPoint(V(n.map((q) => q * J)), V(p), true);
      w.step();
      const v = dot(A(r.velocityAtPoint(V(p))), n);
      w.free();
      return v;
    };
    return probe(1) - probe(0);
  }

  function fluidForces(b, dt) {
    const p = b.rb.translation();
    const half = (b.size || 0.001) / 2;
    const wet = surfaceY === Infinity ? 1 : clamp((surfaceY - p.y + half) / (2 * half), 0, 1);
    const rho = fluid.rho * wet + (surfaceY === Infinity ? 0 : AIR.rho * (1 - wet));
    if (b.buoyant ?? fluid.rho > 10) if (b.volume) b.rb.addForce({ x: 0, y: rho * b.volume * gravity, z: 0 }, true);
    if (!b.cd) return;
    const v = b.rb.linvel();
    const s = Math.hypot(v.x, v.y, v.z);
    if (s < 1e-9) return;
    const cd = b.cd === 'sphere' ? f.sphereCd(f.reynolds(s, b.size, fluid)) : b.cd;
    const k = 0.5 * rho * cd * b.area * s;
    const q = -k / (1 + (k * dt) / b.total); // implicit in v, so strong drag cannot overshoot
    b.rb.addForce({ x: v.x * q, y: v.y * q, z: v.z * q }, true);
  }
  return sim;
}

const conj = (q) => ({ x: -q.x, y: -q.y, z: -q.z, w: q.w });
const mulQ = (a, b) => ({
  x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y, y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
  z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w, w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
});
const rotate = (q, v) => { const u = [q.x, q.y, q.z], t = cross(u, v).map((c) => 2 * c), c2 = cross(u, t); return [0, 1, 2].map((i) => v[i] + q.w * t[i] + c2[i]); };
const toLocal = (rb, w) => rotate(conj(rb.rotation()), sub(w, A(rb.translation())));
const dirLocal = (rb, d) => rotate(conj(rb.rotation()), d);

// three.js geometry with the same size as a physics shape.
export function toGeometry(THREE, shape) {
  const [kind, a] = Object.entries(shape)[0];
  if (kind === 'ball') return new THREE.SphereGeometry(a, 40, 28);
  if (kind === 'box') return new THREE.BoxGeometry(...a);
  if (kind === 'capsule') return new THREE.CapsuleGeometry(a[0], a[1], 12, 28);
  if (kind === 'cylinder') return new THREE.CylinderGeometry(a[0], a[0], a[1], 48);
  if (kind === 'cone') return new THREE.ConeGeometry(a[0], a[1], 48);
  throw new Error('toGeometry: build a mesh by hand for ' + kind);
}
