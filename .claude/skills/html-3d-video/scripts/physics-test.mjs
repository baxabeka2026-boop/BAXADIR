#!/usr/bin/env node
// Checks assets/physics/physics.js against textbook answers. Run after changing the module or upgrading Rapier.
import { createSim, sprint, jump, swing, footCycle, timeWarp, f, G, AIR, WATER } from '../assets/physics/physics.js';

let bad = 0;
function check(name, got, want, tolPct = 1) {
  const err = want === 0 ? Math.abs(got) * 100 : Math.abs((got - want) / want) * 100;
  const ok = err <= tolPct;
  if (!ok) bad++;
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name.padEnd(52)} sim ${got.toFixed(4).padStart(10)}   theory ${want.toFixed(4).padStart(10)}   ${err.toFixed(3)}%`);
}
const vac = { rho: 0, mu: 1 };

{ // vertical throw
  const s = await createSim({ duration: 2, fluid: vac });
  const b = s.addBody({ shape: { ball: 0.1 }, mass: 3, pos: [0, 0, 0], vel: [0, 6, 0] });
  s.bake();
  check('throw: peak height, 6 m/s up (m)', s.peak(b).y, f.jumpHeight(6), 0.5);
}
{ // projectile
  const s = await createSim({ duration: 3, fluid: vac });
  const v = 12, d = 40, r = (d * Math.PI) / 180;
  const b = s.addBody({ shape: { ball: 0.1 }, mass: 1, vel: [v * Math.cos(r), v * Math.sin(r), 0] });
  s.bake();
  const T = (2 * v * Math.sin(r)) / G;
  check('projectile: range, 12 m/s at 40 deg (m)', s.state(b, T).pos[0], f.range(v, d), 0.5);
}
{ // sliding to a stop
  const s = await createSim({ duration: 4, fluid: vac });
  s.addFloor();
  const b = s.addBody({ shape: { box: [1, 0.3, 1] }, mass: 70, pos: [0, 0.15, 0], vel: [4, 0, 0], friction: 0.5, restitution: 0 });
  s.bake();
  check('slide: stopping distance, 4 m/s, mu 0.5 (m)', s.travel(b), f.slideDistance(4, 0.5), 2);
}
for (const [e, wa, wb] of [[0, 20 / 3, 20 / 3], [0.5, 5, 10], [1, 10 / 3, 40 / 3]]) { // head-on collision 100 kg @ 10 m/s -> 50 kg
  const s = await createSim({ duration: 1, fluid: vac, gravity: 0 });
  const o = { shape: { ball: 0.3 }, friction: 0, restitution: Math.sqrt(e) };
  const a = s.addBody({ ...o, mass: 100, pos: [-2, 0, 0], vel: [10, 0, 0] });
  const b = s.addBody({ ...o, mass: 50, pos: [0, 0, 0] });
  s.bake();
  check(`collision e=${e}: striker speed after (m/s)`, s.state(a, 1).vel[0], wa);
  check(`collision e=${e}: target speed after (m/s)`, s.state(b, 1).vel[0], wb);
}
{ // strike(): momentum, energy budget, spin
  const s = await createSim({ duration: 1, fluid: vac, gravity: 0 });
  const box = s.addBody({ shape: { box: [0.6, 1.2, 0.4] }, mass: 40 });
  const hi = s.strike({ target: box, t: 0.1, mass: 5, speed: 12, dir: [0, 0, 1], point: [0, 0.5, -0.2], restitution: 0.2 });
  s.bake();
  const st = s.state(box, 1);
  const Ix = (40 / 12) * (1.2 ** 2 + 0.4 ** 2);
  const J = (1.2 * 12) / (1 / 5 + 1 / 40 + 0.5 ** 2 / Ix);
  check('strike: impulse, off-centre blow (N s)', hi.impulse, J, 0.1);
  check('strike: target speed (m/s)', st.vel[2], J / 40, 0.1);
  check('strike: target spin (rad/s)', st.angvel[0], (J * 0.5) / Ix, 0.5);
  check('strike: total momentum kept (kg m/s)', 40 * st.vel[2] + 5 * hi.limbAfter, 60, 0.1);
}
{ // dummy: whole-body momentum right after a blow, mass, and that it settles
  const s = await createSim({ duration: 6 });
  s.addFloor();
  const d = s.addDummy({ holdUntil: 0.5 });
  s.push({ target: d.chest, t: 0.5, impulse: 131, dir: [0, 0, 1] });
  s.bake();
  const m = d.all.reduce((q, b) => q + b.mass, 0);
  check('dummy: mass (kg)', m, 70, 0.1);
  check('dummy: speed of the whole body after 131 N s (m/s)', s.com(d.all, 0.5 + 2 / 480).vel[2], 131 / 70, 4);
  const end = s.com(d.all, 6);
  check('dummy: at rest at the end (m/s)', Math.hypot(...end.vel), 0, 5);
  // The neck joint sits 0.23 m above the chest centre and 0.135 m below the head centre: farther apart means it tore.
  let gap = 0;
  for (let t = 0; t < 6; t += 0.01) {
    const c = s.state(d.parts.chest, t).pos, h = s.state(d.parts.head, t).pos;
    gap = Math.max(gap, Math.hypot(c[0] - h[0], c[1] - h[1], c[2] - h[2]) - 0.365);
  }
  check('dummy: neck joint stays closed (m)', Math.max(0, gap), 0, 1);
  console.log(`     dummy: slid ${(end.pos[2] - s.com(d.all, 0).pos[2]).toFixed(2)} m, centre of mass ends ${end.pos[1].toFixed(2)} m up`);
}
{ // strike on a jointed dummy: the chest must leave the limb at restitution x closing speed
  const s = await createSim({ duration: 1 });
  s.addFloor();
  const d = s.addDummy({ holdUntil: 0.2 });
  const hit = s.strike({ target: d.chest, t: 0.2, mass: 6, speed: 9, dir: [0, 0, 1], restitution: 0.2 });
  s.bake();
  check('strike on dummy: separation / closing speed', (s.state(d.chest, 0.2 + 1 / 480).vel[2] - hit.limbAfter) / 9, 0.2, 8);
  check('strike on dummy: whole-body momentum = impulse (N s)', s.com(d.all, 0.2 + 1 / 480).vel[2] * 70, hit.impulse, 2);
  console.log(`     effective mass met by the limb: ${(1 / ((1.2 * 9) / hit.impulse - 1 / 6)).toFixed(1)} kg of 70 (chest alone 24.9)`);
}
{ // terminal speed, buoyancy, added mass
  const s = await createSim({ duration: 60 });
  const b = s.addBody({ shape: { ball: 0.11 }, mass: 0.43, cd: 0.25, pos: [0, 0, 0] });
  s.bake();
  check('drag: terminal speed of a football in air (m/s)', s.state(b, 60).speed, f.terminalSpeed({ mass: 0.43, cd: 0.25, area: Math.PI * 0.11 ** 2 }), 0.5);
  const w = await createSim({ duration: 0.02, fluid: WATER });
  const r = 0.1, vol = (4 / 3) * Math.PI * r ** 3;
  const u = w.addBody({ shape: { ball: r }, mass: 1, addedMass: 0.5 });
  w.bake();
  check('water: first upward acceleration of a 1 kg float (m/s2)', w.state(u, 0.02).vel[1] / 0.02, ((WATER.rho * vol - 1) * G) / (1 + 0.5 * WATER.rho * vol), 1);
}
{ // flea-size jump with air drag, against an independent fine integration
  const s = await createSim({ duration: 0.5, hz: 2000 });
  const r = 0.0007, m = 0.7e-6;
  const b = s.addBody({ shape: { ball: r }, mass: m, cd: 'sphere', vel: [0, 1.9, 0] });
  s.bake();
  let v = 1.9, y = 0; const h = 1e-6;
  while (v > 0) { const re = f.reynolds(v, 2 * r); v -= (G + (0.5 * AIR.rho * f.sphereCd(re) * Math.PI * r * r * v * v) / m) * h; y += v * h; }
  check('flea-size ball: peak with air drag, 1.9 m/s (m)', s.peak(b).y, y, 1);
  console.log(`     without air it would reach ${f.jumpHeight(1.9).toFixed(3)} m`);
}
{ // closed-form motion is self-consistent: velocity is the derivative of position
  const near = (fn, d, t) => (fn(t + 1e-5) - fn(t - 1e-5)) / 2e-5 - d(t);
  const r = sprint({ vmax: 25.9, tau: 2, hold: 20, cruise: 4, decay: 5 });
  check('sprint: dx/dt = v', Math.max(...[0.5, 5, 19, 25, 60].map((t) => Math.abs(near(r.x, r.v, t)))), 0, 0.1);
  check('sprint: x(timeAt(200)) (m)', r.x(r.timeAt(200)), 200, 0.01);
  const j = jump({ height: 1.74, angle: 70, t0: 1 });
  check('jump: dy/dt = vy', Math.max(...[0.8, 1.05, j.apex, j.landing + 0.01].map((t) => Math.abs(near((q) => j.at(q).y, (q) => j.at(q).vy, t)))), 0, 0.1);
  check('jump: dx/dt = vx', Math.max(...[1.05, j.apex, j.landing + 0.01].map((t) => Math.abs(near((q) => j.at(q).x, (q) => j.at(q).vx, t)))), 0, 0.1);
  check('jump: rise after take-off (m)', j.at(j.apex).y, 1.74, 0.01);
  const w = swing({ radius: 0.8, speed: 9, hit: 2 });
  check('swing: tip speed at contact (m/s)', ((w.angle(2) - w.angle(2 - 1e-6)) / 1e-6) * 0.8, 9, 0.1);
  let slip = 0;
  for (let d = 0; d < 6; d += 0.001) { const a = footCycle(d, { stride: 2 }), b = footCycle(d + 0.001, { stride: 2 }); if (a.planted && b.planted && b.along < a.along) slip = Math.max(slip, Math.abs(b.along - a.along + 0.001)); }
  check('feet: slip while planted (m per mm run)', slip, 0, 0.01);
  check('timeWarp: 1x 2 s, 0.1x 2 s, 1x 1 s -> (s)', timeWarp([[0, 1], [2, 0.1], [4, 1]]).map(5), 3.2, 0.001);
}
{ // determinism
  const make = async () => {
    const s = await createSim({ duration: 3 });
    s.addFloor();
    const d = s.addDummy({ holdUntil: 0.2 });
    s.strike({ target: d.chest, t: 0.2, mass: 8, speed: 10, dir: [0.1, 0, 1] });
    for (let i = 0; i < 12; i++) s.addBody({ shape: { box: [0.4, 0.4, 0.4] }, mass: 5, pos: [(i % 3) * 0.41 - 0.41, 0.2 + Math.floor(i / 3) * 0.4, 1.4] });
    return s.bake().hash();
  };
  const a = await make(), b = await make();
  if (a !== b) bad++;
  console.log(`${a === b ? 'OK  ' : 'FAIL'} two bakes are bit-identical: ${a} ${b}`);
}
console.log(bad ? `\n${bad} FAILED` : '\nAll checks passed');
process.exit(bad ? 1 : 0);
