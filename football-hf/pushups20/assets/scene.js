// Stadium at night, the rhythm lane, the HUD and the end card.
(function (g) {
  const C = g.CHART, R = g.RIG, { clamp, lerp, sm, mix, INK } = R, W = 1920, H = 1080, TAU = Math.PI * 2;
  const LANE = { L: "#FFB51F", D: "#22BFFF", R: "#7BF03C", C: "#FF3D93", P: "#FF2A40", W: "#FFFFFF" };
  const PX = 492, FY = 842, SC = 1.17;                       // player on the floor
  const HX = 1392, HV = 286, HIT = 884, HW = 352, KZ = 1.5, AHEAD = 2.35; // lane: centre, vanishing y, hit line y, half width
  const BIG = "900 italic", NOR = "800";
  const rng = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const cv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;

  function txt(c, s, x, y, size, o = {}) {
    c.save(); c.translate(x, y); if (o.scale) c.scale(o.scale, o.scale); if (o.rot) c.rotate(o.rot);
    c.font = `${o.w || BIG} ${size}px BC`; c.textAlign = o.align || "center"; c.textBaseline = "alphabetic"; c.lineJoin = "round"; if (c.letterSpacing !== undefined) c.letterSpacing = (o.ls || 0) + "px";
    if (o.sw) { c.lineWidth = o.sw; c.strokeStyle = o.stroke || "#070417"; c.strokeText(s, 0, 0); }
    c.fillStyle = o.fill || "#fff"; c.fillText(s, 0, 0); c.restore();
  }

  // ---------- cached stadium
  let back, crowdA, crowdB, layer, refl;
  function build() {
    back = cv(W, H); let c = back.getContext("2d"), r = rng(7);
    let gr = c.createLinearGradient(0, 0, 0, 560); gr.addColorStop(0, "#03051A"); gr.addColorStop(0.55, "#0A1140"); gr.addColorStop(1, "#1A2570"); c.fillStyle = gr; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(255,255,255,${0.15 + r() * 0.5})`; c.fillRect(r() * W, r() * 190, 2, 2); }
    // bowl: two tiers curving away from the camera
    const curve = (y, k) => { c.beginPath(); c.moveTo(-20, y - k); c.quadraticCurveTo(W / 2, y + k, W + 20, y - k); };
    const tier = (y0, y1, k, a, b) => { c.beginPath(); c.moveTo(-20, y0 - k); c.quadraticCurveTo(W / 2, y0 + k, W + 20, y0 - k); c.lineTo(W + 20, y1); c.quadraticCurveTo(W / 2, y1 + k * 0.3, -20, y1); c.closePath(); const q = c.createLinearGradient(0, y0 - k, 0, y1); q.addColorStop(0, a); q.addColorStop(1, b); c.fillStyle = q; c.fill(); };
    tier(205, 420, 52, "#070B2C", "#0F1850"); tier(392, 575, 26, "#0A1040", "#16226A");
    c.lineWidth = 10; c.strokeStyle = "#2A3794"; curve(205, 52); c.stroke(); c.lineWidth = 7; c.strokeStyle = "#2C3A9E"; curve(392, 26); c.stroke();
    // floodlight racks on the roof
    LIGHTS.forEach(([x, y]) => { c.fillStyle = "#050824"; c.fillRect(x - 5, y, 10, 90); c.beginPath(); c.roundRect(x - 62, y - 24, 124, 48, 8); c.fill(); for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) { c.fillStyle = "#FDFBEA"; c.beginPath(); c.arc(x - 46 + i * 23, y - 10 + j * 21, 8, 0, TAU); c.fill(); } });
    // pitch, glossy after rain
    gr = c.createLinearGradient(0, 575, 0, H); gr.addColorStop(0, "#0E3B3A"); gr.addColorStop(0.22, "#0A2536"); gr.addColorStop(1, "#040716"); c.fillStyle = gr; c.fillRect(0, 575, W, H - 575);
    for (let i = -14; i < 14; i++) if (i % 2) { c.beginPath(); const f = (a, s) => W / 2 + a * s; c.moveTo(f((i - 0.5) * 95, 1), 575); c.lineTo(f((i + 0.5) * 95, 1), 575); c.lineTo(f((i + 0.5) * 95, 4.2), H); c.lineTo(f((i - 0.5) * 95, 4.2), H); c.fillStyle = "rgba(90,255,190,.03)"; c.fill(); }
    c.strokeStyle = "rgba(235,250,255,.3)"; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 618); c.lineTo(W, 618); c.stroke(); c.lineWidth = 7; c.beginPath(); c.ellipse(PX, FY - 26, 560, 128, 0, 0, TAU); c.stroke();
    // crowd, two alternating sets so the stands bounce on the beat
    crowdA = cv(W, 420); crowdB = cv(W, 420); const ca = crowdA.getContext("2d"), cb = crowdB.getContext("2d"), cols = ["#4E63D8", "#8492F2", "#3A4AB4", "#C5CCFF", "#FF7A6B", "#FFD36B", "#5A6EE0"];
    const row = (y, k, s) => { for (let x = -10; x < W + 10; x += s * 2.15) { const u = (x / W) * 2 - 1, yy = y + k * (1 - 2 * u * u) * 0.5 + (r() - 0.5) * 3, q = r() < 0.5 ? ca : cb; q.globalAlpha = 0.28 + r() * 0.42; q.fillStyle = cols[Math.floor(r() * cols.length)]; q.beginPath(); q.arc(x + r() * 4, yy, s * 0.62, 0, TAU); q.fill(); q.beginPath(); q.ellipse(x + r() * 4, yy + s * 1.25, s * 0.95, s * 0.9, 0, Math.PI, 0); q.fill(); } };
    for (let i = 0; i < 6; i++) row(88 + i * 27, 74, 6.4 + i * 0.5); for (let i = 0; i < 6; i++) row(262 + i * 25, 34, 8.2 + i * 0.6);
    layer = cv(1100, 860); refl = cv(1100, 300);
  }
  const LIGHTS = [[250, 178], [745, 226], [1175, 226], [1670, 178]];

  // ---------- timeline helpers
  const beatAt = (t) => { let b = C.beats[0]; for (const x of C.beats) { if (x.t <= t) b = x; else break; } return { ...b, k: (t - b.t) / b.d }; };
  const rankAt = (t) => { let i = 0; C.RANKS.forEach((r, k) => { if (t >= r.t0) i = k; }); return i; };
  const lastHit = (t) => { let a = null; for (const x of C.acts) if (x.t <= t) a = x; return a; };
  const plank = C.notes.find((n) => n.plank);

  function rankCol(t) { const i = rankAt(t); if (!i) return C.RANKS[0].col; const k = sm(0, 0.3, t - C.RANKS[i].t0), m = mix(C.RANKS[i - 1].col, C.RANKS[i].col, k); return "#" + m.match(/\d+/g).map((v) => (+v).toString(16).padStart(2, "0")).join(""); }

  // ---------- lane
  const PJ = (x, z) => { const s = 1 / (1 + KZ * z); return [HX + x * HW * s, HV + (HIT - HV) * s, s]; };
  function quad(c, x0, x1, z0, z1) { const a = PJ(x0, z0), b = PJ(x1, z0), d = PJ(x1, z1), e = PJ(x0, z1); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.lineTo(e[0], e[1]); c.closePath(); }
  const LX = { L: [-1, -1 / 3], D: [-1 / 3, 1 / 3], R: [1 / 3, 1], C: [-1, 1], P: [-1, 1] };
  function lane(c, t, col, bt) {
    const near = -0.075;
    c.save();
    quad(c, -1.03, 1.03, near, AHEAD); let gr = c.createLinearGradient(0, PJ(0, AHEAD)[1], 0, PJ(0, near)[1]); gr.addColorStop(0, "rgba(5,8,34,.25)"); gr.addColorStop(0.25, "rgba(6,9,38,.86)"); gr.addColorStop(1, "rgba(8,12,46,.94)"); c.fillStyle = gr; c.fill();
    c.save(); c.globalAlpha = 0.16 + 0.12 * Math.exp(-bt.k * 4); c.fillStyle = col; quad(c, -1.03, 1.03, near, 0.9); c.fill(); c.restore();
    // beat lines
    C.beats.forEach((b) => { const z = b.t - t; if (z > 0 && z < AHEAD) { const a = PJ(-1, z), d = PJ(1, z); c.strokeStyle = `rgba(190,205,255,${0.3 * (1 - z / AHEAD)})`; c.lineWidth = 3 * a[2] + 0.5; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(d[0], d[1]); c.stroke(); } });
    [-1, -1 / 3, 1 / 3, 1].forEach((x, i) => { const a = PJ(x, near), b = PJ(x, AHEAD), e = i % 3 === 0; gr = c.createLinearGradient(0, b[1], 0, a[1]); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(1, e ? "#fff" : "rgba(200,212,255,.6)"); c.strokeStyle = gr; c.lineWidth = e ? 6 : 3; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); });
    // pads
    const cur = lastHit(t);
    ["L", "D", "R"].forEach((k) => {
      const [a, b] = LX[k], on = cur && (cur.lane === k || cur.lane === "C" || cur.lane === "P") ? (cur.hold && t < cur.t + cur.hold ? 1 : Math.exp(-(t - cur.t - cur.hold) * 9)) : 0;
      const cl = on > 0.05 && cur.lane !== k ? LANE[cur.lane] : LANE[k];
      quad(c, a + 0.022, b - 0.022, near + 0.012, 0.075); c.fillStyle = rgba(cl, 0.17 + 0.75 * on); c.fill(); c.lineWidth = 6; c.strokeStyle = rgba(cl, 0.95); c.stroke();
    });
    if (cur && t - cur.t < 0.34) { const k = (t - cur.t) / 0.34, [a, b] = LX[cur.lane], p = PJ((a + b) / 2, 0); c.save(); c.translate(p[0], p[1]); c.scale(1 + 0.22 * k, 1 + 0.5 * k); c.translate(-p[0], -p[1]); quad(c, a, b, near, 0.085); c.globalAlpha = (1 - k) * (1 - k); c.lineWidth = 11 * (1 - k) + 2; c.strokeStyle = "#fff"; c.stroke(); c.restore(); }
    // tiles, far to near
    [...C.acts].reverse().forEach((a) => {
      const z0 = a.t - t, zEnd = a.t + a.hold - t; if (zEnd < 0.0 || z0 > AHEAD || (!a.hold && z0 < 0)) return;
      const cl = LANE[a.lane], [x0, x1] = LX[a.lane], fade = sm(AHEAD, AHEAD - 0.5, z0), th = a.lane === "C" ? 0.085 : 0.12, z = Math.max(0, z0);
      c.save(); c.globalAlpha = fade;
      if (a.hold) { quad(c, x0 + 0.04, x1 - 0.04, z, Math.min(AHEAD, Math.max(z, zEnd))); const q = c.createLinearGradient(0, PJ(0, z)[1], 0, PJ(0, Math.min(AHEAD, zEnd))[1]); q.addColorStop(0, rgba(cl, 0.85)); q.addColorStop(1, rgba(cl, 0.34)); c.fillStyle = q; c.fill(); }
      if (z0 >= 0) {
        const p = PJ(x0, z), s = p[2], hgt = 26 * s;
        quad(c, x0 + 0.03, x1 - 0.03, z, z + th); c.fillStyle = mix(cl, "#FFFFFF", 0.18); c.fill(); c.lineWidth = 5 * s; c.strokeStyle = "#fff"; c.stroke();
        const f0 = PJ(x0 + 0.03, z), f1 = PJ(x1 - 0.03, z); c.beginPath(); c.moveTo(f0[0], f0[1]); c.lineTo(f1[0], f1[1]); c.lineTo(f1[0], f1[1] + hgt); c.lineTo(f0[0], f0[1] + hgt); c.closePath(); c.fillStyle = mix(cl, "#0A0630", 0.38); c.fill(); c.stroke();
        const lab = a.lane === "P" ? "PLANK" : a.lane === "C" ? "CLAP!" : a.hold ? "HOLD" : { L: "LEFT", D: "DOWN", R: "RIGHT" }[a.lane], q = PJ((x0 + x1) / 2, z + th);
        if (s > 0.27) { c.globalAlpha = fade * sm(0.27, 0.36, s); txt(c, lab, q[0], q[1] - 7 * s, (a.lane === "C" || a.lane === "P" ? 104 : 86) * s, { sw: 17 * s }); }
      }
      c.restore();
    });
    c.restore();
  }

  // ---------- badges / ladder / card
  function badge(c, x, y, s, i, on) {
    const col = C.RANKS[i].col; c.save(); c.translate(x, y); c.scale(s, s); c.globalAlpha *= on ? 1 : 0.55;
    c.beginPath(); c.moveTo(-24, -26); c.quadraticCurveTo(0, -36, 24, -26); c.lineTo(24, 4); c.quadraticCurveTo(22, 24, 0, 34); c.quadraticCurveTo(-22, 24, -24, 4); c.closePath(); c.fillStyle = col; c.fill(); c.lineWidth = 5; c.strokeStyle = on ? "#fff" : "#8F9BD8"; c.stroke();
    c.strokeStyle = "#fff"; c.lineWidth = 5.5; c.lineCap = c.lineJoin = "round";
    if (i < 4) { for (let k = 0; k <= Math.min(i, 2); k++) { const yy = 12 - k * 11 + (i === 0 ? -8 : i === 1 ? -4 : 0); c.beginPath(); c.moveTo(-11, yy); c.lineTo(0, yy - 9); c.lineTo(11, yy); c.stroke(); } if (i === 3) { c.fillStyle = "#fff"; c.beginPath(); c.arc(0, -22, 4.5, 0, TAU); c.fill(); } }
    else { c.fillStyle = "#fff"; c.beginPath(); c.moveTo(-15, 11); c.lineTo(-17, -11); c.lineTo(-7, -1); c.lineTo(0, -16); c.lineTo(7, -1); c.lineTo(17, -11); c.lineTo(15, 11); c.closePath(); c.fill(); }
    c.restore();
  }
  const reps = (t) => { let n = 0; C.notes.forEach((x) => { if (x.n && !x.plank && x.t <= t) n = x.n; }); return n; };
  const CARD = { x: 976, y: 168, w: 846, h: 770 };
  function ladder(c, t) {
    const out = sm(0, 0.35, t - C.FIN), ri = rankAt(t), n = reps(t), x0 = 192, sw = 307, y = 80;
    c.save(); c.globalAlpha = 1 - out;
    c.beginPath(); c.roundRect(x0, y - 38, sw * 5, 76, 38); c.fillStyle = "rgba(6,8,34,.84)"; c.fill(); c.lineWidth = 3; c.strokeStyle = "rgba(170,185,255,.35)"; c.stroke(); c.save(); c.clip();
    C.RANKS.forEach((r, i) => { if (t < C.RANKS[0].t0 - 0.1) return; const pr = i < ri ? 1 : i > ri ? 0 : clamp((n - r.from + 1) / (r.to - r.from + 1)); if (pr > 0) { const hitT = C.notes.filter((q) => q.n === n && !q.plank)[0]; const e = hitT && i === ri ? sm(0, 0.16, t - hitT.t) : 1, p0 = i === ri ? (n - r.from) / (r.to - r.from + 1) : 1; c.fillStyle = rgba(r.col, i === ri ? 0.92 : 0.42); c.fillRect(x0 + i * sw, y - 38, sw * lerp(p0, pr, e), 76); } });
    c.restore();
    C.RANKS.forEach((r, i) => { const on = i <= ri && t > C.RANKS[0].t0 - 0.1, now = i === ri && on; txt(c, r.name, x0 + i * sw + 98, y + 15, 42, { w: NOR, align: "left", fill: on ? "#fff" : "#A9B4EA", ls: 1 }); });
    c.restore();
    C.RANKS.forEach((r, i) => { // badges leave the bar for the card
      const k = sm(0.12 + i * 0.07, 0.62 + i * 0.07, t - C.FIN), ax = x0 + i * sw + 56, bx = CARD.x + 107 + i * 158, by = CARD.y + 392, on = i <= ri && t > C.RANKS[0].t0 - 0.1;
      const pop = i === ri ? 0.35 * Math.exp(-(t - r.t0) * 6) * (t >= r.t0 ? 1 : 0) : 0; badge(c, lerp(ax, bx, k), lerp(y - 1, by, k) - Math.sin(k * Math.PI) * 60, lerp(0.84, 1.62, k) + pop, i, on || k > 0);
    });
  }
  function card(c, t) {
    const e = t - C.FIN - 0.06; if (e < 0) return; const k = 1 - Math.pow(1 - clamp(e / 0.4), 3), { x, y, w, h } = CARD, T = C.TEXT;
    c.save(); c.translate((1 - k) * 980, 0);
    c.beginPath(); c.roundRect(x, y, w, h, 40); c.fillStyle = "rgba(7,8,36,.94)"; c.fill(); c.lineWidth = 6; c.strokeStyle = "#fff"; c.stroke();
    txt(c, T.q1, x + w / 2, y + 140, 118, {}); const p = 1 + 0.16 * Math.exp(-Math.max(0, e - 0.4) * 9) * (e > 0.4 ? 1 : 0); txt(c, T.q2, x + w / 2, y + 286, 172, { fill: "#FFC21E", scale: p });
    C.RANKS.forEach((r, i) => { const a = sm(0.5 + i * 0.07, 0.68 + i * 0.07, t - C.FIN); c.globalAlpha = a; txt(c, r.name, x + 107 + i * 158, y + 494, 40, { w: NOR }); txt(c, r.from + "-" + r.to, x + 107 + i * 158, y + 536, 36, { w: NOR, fill: "#AEB9F2" }); });
    c.globalAlpha = 1; const bk = clamp((e - 0.75) / 0.22), bt = beatAt(t); if (bk > 0) { c.save(); c.translate(x + w / 2, y + 622); const q = (1 - Math.pow(1 - bk, 3)) * (1 + 0.035 * Math.exp(-bt.k * 5)); c.scale(q, q); c.beginPath(); c.roundRect(-330, -52, 660, 104, 52); c.fillStyle = "#FFC21E"; c.fill(); txt(c, T.cta, 0, 25, 74, { fill: "#140A2C" }); c.restore(); }
    if (T.channel) { c.globalAlpha = sm(1.0, 1.25, e); txt(c, T.channel, x + w / 2, y + 730, 44, { w: NOR, ls: 5, fill: "#fff" }); }
    c.restore();
  }

  // ---------- frame
  function frame(c, t) {
    t = Math.min(t, C.DURATION - 0.001);
    const bt = beatAt(t), col = rankCol(t), hold = R.holdNow(t), end = t - C.FIN, ri = rankAt(t), pulse = Math.exp(-bt.k * 4.2), inPlank = t >= plank.t && t < plank.t + plank.hold;
    const danger = inPlank ? sm(0, 0.25, t - plank.t) * (1 - sm(-0.12, 0, t - plank.t - plank.hold)) : 0;
    const main = danger ? mix(col, "#FF1F3A", danger).match(/\d+/g).reduce((s, v) => s + (+v).toString(16).padStart(2, "0"), "#") : col;
    // camera: a nudge on hits, a slow push into every hold
    const cur = lastHit(t); let kick = cur ? Math.exp(-(t - cur.t) * 11) * (cur.lane === "C" ? 9 : 5) : 0; if (end > 0.6) kick = Math.exp(-(end - 0.68) * 10) * 12 * (end > 0.68 ? 1 : 0);
    const z = 1.018 + 0.05 * hold + 0.012 * pulse;
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.fillStyle = "#03051A"; c.fillRect(0, 0, W, H);
    c.save(); c.translate(W / 2, 620); c.scale(z, z); c.translate(-W / 2, -620 + kick);
    c.drawImage(back, 0, 0);
    const hop = pulse * 5; c.drawImage(crowdA, 0, 170 - (bt.i % 2 ? hop : 0)); c.drawImage(crowdB, 0, 170 - (bt.i % 2 ? 0 : hop));
    c.globalCompositeOperation = "lighter";
    { const q = rng(Math.floor(t * 9) + 40); for (let i = 0; i < 3 + ri * 3; i++) { const x = q() * W, y = 250 + q() * 290; c.fillStyle = `rgba(255,255,255,${0.35 + q() * 0.6})`; c.beginPath(); c.arc(x, y, 2 + q() * 5, 0, TAU); c.fill(); } } // camera flashes
    // rank colour washes the bowl and the pitch
    let gr = c.createRadialGradient(PX, 560, 40, PX, 560, 980); gr.addColorStop(0, rgba(main, 0.55 + 0.16 * pulse)); gr.addColorStop(0.45, rgba(main, 0.2)); gr.addColorStop(1, rgba(main, 0.03)); c.fillStyle = gr; c.fillRect(-60, -60, W + 120, H + 120);
    gr = c.createLinearGradient(0, 300, 0, 600); gr.addColorStop(0, rgba(main, 0)); gr.addColorStop(1, rgba(main, 0.3)); c.fillStyle = gr; c.fillRect(-60, 300, W + 120, 300);
    LIGHTS.forEach(([x, y], i) => { const a = 0.35 * Math.sin(t * 0.8 + i * 1.7) + (i < 2 ? 0.12 : -0.12); c.save(); c.translate(x, y); c.rotate(a); const q = c.createLinearGradient(0, 0, 0, 760); q.addColorStop(0, "rgba(255,255,255,.2)"); q.addColorStop(0.35, rgba(main, 0.1)); q.addColorStop(1, rgba(main, 0)); c.fillStyle = q; c.beginPath(); c.moveTo(-34, 0); c.lineTo(34, 0); c.lineTo(190, 760); c.lineTo(-190, 760); c.fill(); c.restore(); const h = c.createRadialGradient(x, y, 4, x, y, 150); h.addColorStop(0, "rgba(255,250,225,.6)"); h.addColorStop(1, "rgba(255,250,225,0)"); c.fillStyle = h; c.fillRect(x - 150, y - 150, 300, 300); });
    c.globalCompositeOperation = "source-over";
    // led boards scroll with the tempo
    c.fillStyle = "#070A2C"; c.fillRect(-60, 556, W + 120, 44); const off = (t * 130) % 96; for (let x = -160 + off; x < W + 160; x += 96) { c.fillStyle = rgba(main, 0.95); c.beginPath(); c.moveTo(x, 594); c.lineTo(x + 22, 562); c.lineTo(x + 64, 562); c.lineTo(x + 42, 594); c.fill(); }
    // rank name, huge, behind the player
    C.RANKS.forEach((r) => { const e = t - r.t0 + 0.02, L = Math.min(1.75, r.t1 - r.t0); if (e < 0 || e > L) return; const k = 1 - Math.pow(1 - clamp(e / 0.22), 3), a = sm(0, 0.1, e) * (1 - sm(L - 0.25, L, e)); c.save(); c.globalAlpha = a; c.font = `${BIG} 268px BC`; txt(c, r.name, PX, 368 - (1 - k) * 40, Math.min(268, (268 * 790) / c.measureText(r.name).width), { scale: 1.35 - 0.35 * k + e * 0.02, fill: "#fff", sw: 26, stroke: mix(r.col, "#0A0630", 0.35) }); c.restore(); });

    // player and ball on a layer, so the floor can mirror them
    const lc = layer.getContext("2d"); lc.setTransform(1, 0, 0, 1, 0, 0); lc.clearRect(0, 0, 1100, 860); lc.translate(500, 720); lc.scale(SC, SC); const info = R.player(lc, t); lc.setTransform(1, 0, 0, 1, 0, 0);
    lc.save(); lc.globalCompositeOperation = "source-atop"; gr = lc.createLinearGradient(0, 120, 0, 740); gr.addColorStop(0, "rgba(255,255,255,.13)"); gr.addColorStop(0.4, "rgba(255,255,255,0)"); gr.addColorStop(1, rgba(main, 0.3)); lc.fillStyle = gr; lc.fillRect(0, 0, 1100, 860); lc.restore();
    let ph = bt.k, clapNow = cur && cur.lane === "C" && t - cur.t < cur.d ? 1 : 0; const by = -Math.sin(Math.min(1, ph) * Math.PI) * (end > 0.6 ? 10 : 20 + clapNow * 70), roll = t * 1.5;
    R.ball(lc, 500 + 408, 720 - 52 + by, 50, roll);
    const rc = refl.getContext("2d"); rc.setTransform(1, 0, 0, 1, 0, 0); rc.globalCompositeOperation = "source-over"; rc.clearRect(0, 0, 1100, 300); rc.save(); rc.translate(0, 0); rc.scale(1, -1); rc.drawImage(layer, 0, -728); rc.restore(); rc.globalCompositeOperation = "destination-in"; gr = rc.createLinearGradient(0, 0, 0, 250); gr.addColorStop(0, "rgba(0,0,0,.42)"); gr.addColorStop(1, "rgba(0,0,0,0)"); rc.fillStyle = gr; rc.fillRect(0, 0, 1100, 300);
    c.save(); c.beginPath(); c.ellipse(PX + info.sx * 0.6, FY + 2, 330, 46, 0, 0, TAU); c.fillStyle = rgba("#02030F", 0.55); c.filter = "none"; c.fill(); c.restore();
    c.save(); c.globalCompositeOperation = "lighter"; gr = c.createRadialGradient(PX, 0, 10, PX, 0, 460); gr.addColorStop(0, rgba(main, 0.55)); gr.addColorStop(1, rgba(main, 0)); c.translate(0, FY + 6); c.scale(1, 0.2); c.fillStyle = gr; c.fillRect(0, -500, 1100, 1000); c.restore();
    c.drawImage(refl, PX - 500, FY + 10);
    // floor rings, one per hit
    C.acts.forEach((a) => { const e = t - a.t; if (e < 0 || e > 0.6) return; const k = 1 - Math.pow(1 - e / 0.6, 2), cx = PX + (a.lane === "L" ? -120 : a.lane === "R" ? 120 : 0); c.beginPath(); c.ellipse(cx, FY + 4, 110 + 380 * k, 24 + 82 * k, 0, 0, TAU); c.lineWidth = 12 * (1 - k) + 1; c.strokeStyle = rgba(LANE[a.lane], 1 - k); c.stroke(); });
    c.drawImage(layer, PX - 500, FY - 720);
    // clap burst and sweat flicks
    C.acts.forEach((a, i) => { const e = t - a.t; if (e < 0 || e > 0.42) return; const q = rng(i * 91 + 5), k = e / 0.42, clap = a.lane === "C"; const ox = PX + info.sx * SC, oy = clap ? FY - 238 * SC : FY + (info.hy - 20) * SC; for (let j = 0; j < (clap ? 14 : 4 + ri * 2); j++) { const an = clap ? (j / 14) * TAU + 0.2 : -Math.PI * (0.12 + 0.76 * q()), d = clap ? 80 + 170 * (1 - (1 - k) * (1 - k)) : 165 + 170 * k * (0.5 + q()), x = ox + Math.cos(an) * d, y = oy + Math.sin(an) * d + (clap ? 0 : 230 * k * k); c.globalAlpha = 1 - k; if (clap) { c.strokeStyle = j % 2 ? "#fff" : LANE.C; c.lineWidth = 11 * (1 - k) + 2; c.lineCap = "round"; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(an) * 34, y + Math.sin(an) * 34); c.stroke(); } else { c.fillStyle = "#9BE8FF"; c.beginPath(); c.arc(x, y, 6 - 3 * k, 0, TAU); c.fill(); } } c.globalAlpha = 1; });

    const slide = sm(-0.05, 0.42, end); if (slide < 1) { c.save(); c.translate(0, slide * 700); c.globalAlpha = 1 - slide; lane(c, t, main, bt); c.restore(); }
    c.restore();

    // edges: speed streaks late in the climb, red squeeze in the plank
    if (end < 0 && t > C.RANKS[2].t0) { const q = rng(Math.floor(t * 15) + 9), n = (ri - 1) * 5; c.save(); c.globalCompositeOperation = "lighter"; for (let i = 0; i < n; i++) { const an = q() * TAU, r0 = 900 + q() * 160, x = W / 2 + Math.cos(an) * r0, y = H / 2 + Math.sin(an) * r0 * 0.62; c.strokeStyle = `rgba(255,255,255,${0.12 + q() * 0.25})`; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(an) * 190, y + Math.sin(an) * 130); c.stroke(); } c.restore(); }
    const vg = c.createRadialGradient(W / 2, H / 2, 760, W / 2, H / 2, 1220); vg.addColorStop(0, "rgba(2,3,16,0)"); vg.addColorStop(1, danger || hold ? rgba("#C80018", 0.25 + 0.6 * Math.max(danger, hold * 0.7)) : "rgba(2,3,16,.6)"); c.fillStyle = vg; c.fillRect(0, 0, W, H);

    // HUD
    card(c, t); ladder(c, t);
    if (end < 0) {
      let q = C.cues[0]; for (const x of C.cues) if (x.t <= t) q = x; const e = t - q.t, pop = 1 + 0.3 * Math.exp(-e * 16), cl = LANE[q.lane] || "#fff", lines = Array.isArray(q.w) ? q.w : [q.w], shk = (q.lane === "P" ? 3 : 0) * Math.sin(t * 70);
      if (lines.length === 1) txt(c, lines[0], HX + shk, 262, q.lane === "W" ? 176 : 152, { fill: cl, sw: 24, scale: q.t === 0 ? 1 : pop });
      else { txt(c, lines[0], HX, 224, 122, { fill: cl, sw: 22, scale: pop }); if (e > 0.42) txt(c, lines[1], HX, 340, 122, { fill: "#FFC21E", sw: 22, scale: 1 + 0.3 * Math.exp(-(e - 0.42) * 16) }); }
      const go = t - 3 * C.ib; // 3-2-1
      if (go >= 0 && t < C.RANKS[0].t0) { const k = Math.floor(go / C.ib), f = go / C.ib - k; c.save(); c.globalAlpha = 1 - sm(0.75, 1, f); txt(c, String(3 - k), HX, 868, 300, { sw: 36, scale: 1 + 0.55 * Math.exp(-f * 9) }); c.restore(); }
      const n = reps(t), hitN = C.notes.find((x) => x.n === n && !x.plank && n), in0 = sm(-0.3, 0, t - C.RANKS[0].t0);
      if (in0 > 0) { c.save(); c.globalAlpha = in0; const secs = inPlank ? Math.max(1, Math.ceil((plank.t + plank.hold - t))) : 0, ps = inPlank ? 1 + 0.35 * Math.exp(-((plank.t + plank.hold - t) % 1 > 0 ? (1 - ((plank.t + plank.hold - t) % 1)) : 0) * 9) : 1 + 0.35 * (hitN ? Math.exp(-(t - hitN.t) * 11) : 0);
        txt(c, String(inPlank ? secs : n), 1010, 520, 210, { sw: 26, scale: ps, fill: inPlank ? "#FF4256" : "#fff" }); txt(c, inPlank ? "SECONDS" : "OF " + C.TOTAL, 1010, 572, 46, { w: NOR, sw: 12, ls: 3 });
        const bp = C.RANKS[ri].bpm; txt(c, String(bp), 1766, 506, 124, { sw: 22, fill: mix("#FFFFFF", "#FF5A2E", ri / 4), scale: 1 + 0.07 * pulse }); txt(c, "BPM", 1766, 554, 46, { w: NOR, sw: 12, ls: 3 }); c.restore(); }
    } else { // confetti
      const q = rng(77); for (let i = 0; i < 110; i++) { const x0 = q() * W, s = 0.5 + q(), d = q() * 0.5, e = end - d * 0.4, y = -60 + e * (420 + 380 * q()) , sx = Math.sin(e * 4 + i) * 38, w = 13 + 12 * q(), cc = ["#FFC21E", "#FF3D93", "#22BFFF", "#7BF03C", "#fff", "#FF4B3E"][i % 6]; if (e < 0 || y > H + 40) continue; c.save(); c.translate(x0 + sx, y); c.rotate(e * 5 * s + i); c.scale(1, Math.cos(e * 9 * s + i)); c.fillStyle = cc; c.fillRect(-w / 2, -w / 3.2, w, w / 1.6); c.restore(); }
    }
    if (end >= -0.02 && end < 0.16) { c.fillStyle = `rgba(255,255,255,${0.55 * (1 - end / 0.16)})`; c.fillRect(0, 0, W, H); }
  }
  g.SCENE = { build, frame };
})(window);
