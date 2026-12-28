// The keeper: a front-view push-up rig. Every value is a function of time.
(function (g) {
  const C = g.CHART, TAU = Math.PI * 2;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const sm = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
  const E = { io: (k) => (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k)), in: (k) => Math.pow(k, 1.8), out: (k) => 1 - Math.pow(1 - k, 2.2), lin: (k) => k };
  const mix = (a, b, k) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], k))).join(",")})`; };

  // ---- body keys: h height (1 up, 0 chest down), x lean, c hands-together
  const K = [];
  const key = (t, h, x, c, e) => K.push({ t, h, x, c, e: e || "io" });
  key(-1, 1, 0, 0);
  C.notes.forEach((n) => {
    const xs = n.k === "L" ? -1 : n.k === "R" ? 1 : 0, d = n.d, last = n.n === C.TOTAL && !n.plank;
    const pre = n.t - 0.72 * d;
    if (K[K.length - 1].t < pre) key(pre, 1, 0, 0);
    if (n.plank) { key(n.t, 0.8, 0, 0); key(n.t + n.hold, 0.62, 0, 0, "lin"); key(n.t + n.hold + 0.35 * d, 1, 0, 0, "out"); return; }
    key(n.t, 0, xs, 0, "in");
    if (n.hold) key(n.t + n.hold, 0.03, xs, 0, "lin");
    if (n.clap) { key(n.t + 0.14 * d, 0.0, 0, 0); key(n.t + d, 1.55, 0, 1, "out"); key(n.t + 1.42 * d, 1, 0, 0, "in"); }
    else if (last) { key(n.t + 0.35 * d, 0.0, 0, 0); key(n.t + 1.1 * d, 0.45, 0, 0); key(n.t + 1.5 * d, 0.5, 0, 0); key(n.t + 1.95 * d, 1.05, 0, 0, "out"); }
    else key(n.t + n.hold + 0.12 * d, 0.02, xs, 0), key(n.t + n.hold + 0.85 * d, 1, 0, 0, "out");
  });
  key(C.FIN + 0.42, 1, 0, 0); key(C.FIN + 0.68, -0.28, 0, 0, "in"); key(C.FIN + 0.82, -0.12, 0, 0, "out"); key(C.FIN + 0.98, -0.24, 0, 0); key(99, -0.24, 0, 0);
  function body(t) {
    let i = 1; while (i < K.length - 1 && K[i].t <= t) i++;
    const a = K[i - 1], b = K[i], k = E[b.e](clamp((t - a.t) / Math.max(1e-4, b.t - a.t)));
    return { h: lerp(a.h, b.h, k), x: lerp(a.x, b.x, k), c: lerp(a.c, b.c, k) };
  }
  const holdNow = (t) => { let v = 0; C.notes.forEach((n) => { if (n.hold && t > n.t && t < n.t + n.hold) v = Math.max(v, sm(0, 0.35, t - n.t) * (0.55 + 0.45 * (t - n.t) / n.hold)); }); return v; };
  const tired = (t) => clamp((t - 6) / 19);

  const INK = "#160D2B", SKIN = "#C98352", SKIN2 = "#A9643A", KIT = "#FF4B3E", KIT2 = "#D92F33", CREAM = "#FFF1DC", LIME = "#C9F73A", LIME2 = "#93C41C", HAIR = "#2B1636";

  function limb(c, pts, w, col, ow = 7) {
    c.lineJoin = c.lineCap = "round";
    const path = () => { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); };
    path(); c.lineWidth = w + ow * 2; c.strokeStyle = INK; c.stroke();
    path(); c.lineWidth = w; c.strokeStyle = col; c.stroke();
  }
  const seg = (a, b, k0, k1) => [[lerp(a[0], b[0], k0), lerp(a[1], b[1], k0)], [lerp(a[0], b[0], k1), lerp(a[1], b[1], k1)]];
  function ik(s, h, l1, l2, dir) {
    let dx = h[0] - s[0], dy = h[1] - s[1], d = Math.hypot(dx, dy); const D = clamp(d, 1, l1 + l2 - 0.5);
    const a = (l1 * l1 - l2 * l2 + D * D) / (2 * D), q = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    const ux = dx / d, uy = dy / d; return [s[0] + ux * a + dir * uy * q, s[1] + uy * a - dir * ux * q];
  }
  function blob(c, x, y, rx, ry, col, rot = 0, ow = 7) { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fillStyle = col; c.fill(); if (ow) { c.lineWidth = ow; c.strokeStyle = INK; c.stroke(); } }

  function glove(c, x, y, side, rot, clap) {
    c.save(); c.translate(x, y); c.scale(side, 1); c.rotate(rot);
    const F = clap ? [[-19, -46], [-5, -56], [10, -54], [23, -42]] : [[-31, 15], [-12, 25], [11, 25], [33, 14]];
    c.lineCap = "round";
    [[INK, 32], [LIME, 19]].forEach(([col, w]) => {
      c.strokeStyle = col; c.lineWidth = w;
      F.forEach((f) => { c.beginPath(); c.moveTo(f[0] * 0.4, f[1] * 0.2); c.lineTo(f[0], f[1]); c.stroke(); });
      c.beginPath(); c.moveTo(-14, -2); c.lineTo(-37, clap ? -12 : -5); c.stroke();
    });
    blob(c, 0, -7, 31, 21, LIME, 0, 0); c.beginPath(); c.ellipse(1, -7, 14, 9, 0, 0, TAU); c.fillStyle = "#fff"; c.globalAlpha = 0.8; c.fill(); c.globalAlpha = 1;
    c.restore();
  }

  function face(c, t, st) {
    // st: {hold, tired, last, end, look:[x,y]}
    const blink = !st.hold && (t * 0.42) % 1 > 0.955 && t < C.FIN;
    const sq = clamp(st.hold * 1.6 - 0.35) > 0.35 || (st.end > 0 && st.end < 1.1);
    const eyeY = -4;
    [-1, 1].forEach((s) => {
      const ex = s * 37;
      if (sq || (st.end > 1.7 && s > 0 && st.end < 2.35)) { // squeezed, or the wink
        c.strokeStyle = INK; c.lineWidth = 9; c.lineCap = c.lineJoin = "round"; c.beginPath();
        if (st.end > 1.7) { c.moveTo(ex - 20, eyeY + 4); c.quadraticCurveTo(ex, eyeY - 18, ex + 20, eyeY + 4); }
        else { c.moveTo(ex - s * 20, eyeY - 14); c.lineTo(ex + s * 12 - s * 26, eyeY); c.moveTo(ex + s * 18, eyeY - 16); c.lineTo(ex - s * 16, eyeY); c.lineTo(ex + s * 18, eyeY + 15); }
        c.stroke();
      } else {
        const wide = st.last ? 1.16 : 1, ry = (blink ? 4 : 27 * wide);
        blob(c, ex, eyeY, 24 * wide, ry, "#fff", 0, 6);
        if (!blink) { c.save(); c.beginPath(); c.ellipse(ex, eyeY, 24 * wide, ry, 0, 0, TAU); c.clip();
          const pr = st.last ? 9 : 13; blob(c, ex - s * 4 + st.look[0] * 9, eyeY + 2 + st.look[1] * 9, pr, pr * 1.12, INK, 0, 0); blob(c, ex - s * 4 + st.look[0] * 9 - 4, eyeY - 4 + st.look[1] * 9, 4.5, 4.5, "#fff", 0, 0);
          if (!st.last && st.end < 1.1) { c.fillStyle = SKIN2; c.beginPath(); c.moveTo(ex - 40, eyeY - 60); c.lineTo(ex + 40, eyeY - 60); c.lineTo(ex + 40, eyeY + (s > 0 ? -26 : -10) + 0); c.lineTo(ex - 40, eyeY + (s > 0 ? -10 : -26)); c.fill(); }
          c.restore(); }
      }
      const up = st.last ? -20 : st.end > 1.1 ? -15 : 0, an = (st.end > 1.1 || st.last ? 0.14 : t < 2.6 ? (s > 0 ? 0.16 : -0.1) : -0.3 - 0.12 * st.hold) * s;
      c.save(); c.translate(ex, eyeY - 32 + up); c.rotate(an); c.fillStyle = HAIR; c.beginPath(); c.roundRect(-25, -7, 50, 14, 7); c.fill(); c.restore();
    });
    blob(c, 0, 22, 9, 7, SKIN2, 0, 0); // nose
    c.lineCap = c.lineJoin = "round"; c.strokeStyle = INK;
    const my = 50;
    if (st.end > 1.1) { // relieved grin
      c.beginPath(); c.moveTo(-32, my - 10); c.quadraticCurveTo(0, my - 2, 34, my - 14); c.quadraticCurveTo(24, my + 24, -2, my + 22); c.quadraticCurveTo(-26, my + 18, -32, my - 10); c.fillStyle = "#7A1430"; c.fill(); c.save(); c.clip(); c.fillStyle = "#fff"; c.fillRect(-40, my - 20, 80, 19); c.fillStyle = "#FF6F7D"; c.beginPath(); c.ellipse(2, my + 24, 17, 11, 0, 0, TAU); c.fill(); c.restore(); c.lineWidth = 6; c.stroke();
    } else if (st.last) { c.beginPath(); c.ellipse(0, my + 2, 13, 17, 0, 0, TAU); c.fillStyle = "#7A1430"; c.fill(); c.lineWidth = 6; c.stroke(); }
    else if (t < 2.6) { c.lineWidth = 7; c.beginPath(); c.moveTo(-22, my + 2); c.quadraticCurveTo(6, my + 13, 28, my - 11); c.stroke(); } // cocky smirk
    else { // gritted teeth, wider with effort
      const w = 25 + 9 * Math.max(st.hold, st.tired * 0.6), hh = 11 + 6 * st.hold;
      c.beginPath(); c.roundRect(-w, my - hh, w * 2, hh * 2, 10); c.fillStyle = "#fff"; c.fill(); c.lineWidth = 6; c.stroke();
      c.lineWidth = 3.5; c.beginPath(); for (let i = -2; i <= 2; i++) { c.moveTo(i * w * 0.36, my - hh); c.lineTo(i * w * 0.36, my + hh); } c.moveTo(-w, my); c.lineTo(w, my); c.stroke();
    }
  }

  function hair(c, lag) {
    const P = [[-88, -18, 25], [-86, -50, 32], [-62, -80, 37], [-28, -99, 39], [10, -104, 41], [48, -92, 38], [78, -64, 33], [90, -26, 25]];
    P.forEach(([x, y, r]) => blob(c, x + lag[0] * (-y / 90), y + lag[1] * (-y / 90), r, r, HAIR, 0, 8));
    c.fillStyle = HAIR; c.beginPath(); c.ellipse(0, -58, 84, 48, 0, 0, TAU); c.fill();
    P.forEach(([x, y, r]) => { c.fillStyle = HAIR; c.beginPath(); c.arc(x + lag[0] * (-y / 90), y + lag[1] * (-y / 90), r - 1, 0, TAU); c.fill(); });
    c.strokeStyle = "#5A3570"; c.lineWidth = 6; c.lineCap = "round"; [[-52, -92, 15], [-12, -112, 16], [32, -112, 15], [64, -82, 14]].forEach(([x, y, r]) => { c.beginPath(); c.arc(x + lag[0], y + lag[1], r, 3.5, 5.2); c.stroke(); });
  }

  // draws around origin = floor point between the hands
  function player(c, t) {
    const b = body(t), v = (body(t + 0.02).h - body(t - 0.02).h) / 0.04, hold = holdNow(t), tr = tired(t), end = t - C.FIN;
    const shake = (hold * 3.2 + (t > C.FIN - 0.85 && end < 0.3 ? 3.4 : 0)) * Math.sin(t * 61) + hold * 1.6 * Math.sin(t * 97 + 1);
    const flush = clamp(0.12 + tr * 0.38 + hold * 0.5) * (end > 0 ? 1 - 0.6 * sm(0.5, 2, end) : 1);
    const skin = mix(SKIN, "#F0503A", flush * 0.62), skinD = mix(SKIN2, "#C22F2C", flush * 0.6);
    const h = b.h, sx = b.x * 122 + shake, sy = lerp(-112, -262, h) + shake * 0.3, lift = Math.max(0, h - 1);
    const hc = sm(0.3, 0.95, b.c);
    // far legs and boots
    const hipX = sx * 0.55, hipY = lerp(-104, -192, Math.min(h, 1)) - lift * 60;
    [-1, 1].forEach((s) => {
      const hip = [hipX + s * 34, hipY + 6], ft = [s * 104 + sx * 0.1, -50 - lift * 24], kn = [lerp(hip[0], ft[0], 0.52) + s * 10, lerp(hip[1], ft[1], 0.5) - 4];
      limb(c, [hip, kn, ft], 34, skinD, 6); limb(c, [[lerp(kn[0], ft[0], 0.35), lerp(kn[1], ft[1], 0.35)], ft], 33, KIT2, 6);
      c.save(); c.translate(ft[0] + s * 5, ft[1] + 14); c.rotate(s * 0.2); c.beginPath(); c.roundRect(-30, -24, 60, 42, 17); c.fillStyle = "#F7F7FF"; c.fill(); c.lineWidth = 7; c.strokeStyle = INK; c.stroke(); c.fillStyle = LIME2; c.fillRect(-26, 5, 52, 8); c.restore();
    });
    blob(c, hipX, hipY + 6, 74, 44, CREAM); // shorts
    const F = [-1, 1].map((s) => {
      const S = [sx + s * 96, sy + 8 - s * b.x * 10], floor = [s * 236, -14], cl = [sx * 0.2 + s * 25, sy + 92];
      const H = [lerp(floor[0], cl[0], hc), lerp(floor[1], cl[1], hc) - Math.sin(hc * Math.PI) * 10]; const el = ik(S, H, 138, 136, s);
      return { s, S, H, el };
    });
    const arm = ({ s, S, H, el }) => {
      limb(c, [S, el, H], 44, skin);
      const bend = clamp(1 - Math.hypot(H[0] - S[0], H[1] - S[1]) / 274); // muscle bulge when bent
      const m = [lerp(S[0], el[0], 0.62), lerp(S[1], el[1], 0.62)]; c.strokeStyle = skinD; c.lineWidth = 5; c.lineCap = "round"; c.beginPath(); c.arc(m[0], m[1], 13 + bend * 14, s > 0 ? -1.3 : 1.8, s > 0 ? 0.9 : 4.2); c.stroke();
      limb(c, seg(S, el, 0, 0.5), 58, KIT); 
      if (s > 0) { const q = seg(S, el, 0.24, 0.38); c.lineCap = "butt"; c.lineWidth = 58; c.strokeStyle = "#FFD23E"; c.beginPath(); c.moveTo(q[0][0], q[0][1]); c.lineTo(q[1][0], q[1][1]); c.stroke(); c.lineCap = "round"; };
      limb(c, seg(H, el, 0.12, 0.24), 47, "#fff"); // cuff
    };
    if (hc < 0.35) F.forEach(arm);
    // jersey: chest barrel, never folds below the hem
    const hem = Math.max(sy + 58, lerp(sy + 74, hipY + 20, 0.4)), mx = lerp(sx, hipX, 0.45);
    const jersey = () => { c.beginPath(); c.moveTo(sx - 112, sy - 8); c.bezierCurveTo(sx - 132, sy + 30, mx - 112, hem - 6, mx - 78, hem + 6);
    c.quadraticCurveTo(mx, hem + 24, mx + 78, hem + 6); c.bezierCurveTo(mx + 112, hem - 6, sx + 132, sy + 30, sx + 112, sy - 8); c.quadraticCurveTo(sx, sy - 62, sx - 112, sy - 8); c.closePath(); };
    jersey();     c.fillStyle = KIT; c.fill(); c.save(); c.clip(); c.fillStyle = KIT2; c.beginPath(); c.ellipse(mx, hem + 14, 128, 30, 0, 0, TAU); c.fill(); c.fillStyle = CREAM; c.beginPath(); c.moveTo(sx - 122, sy - 34); c.lineTo(sx - 84, sy - 46); c.lineTo(sx + 66, sy + 130); c.lineTo(sx + 20, sy + 130); c.closePath(); c.fill(); c.restore(); jersey(); c.lineWidth = 7; c.strokeStyle = INK; c.stroke();
    if (hc >= 0.35) F.forEach(arm);
    if (hc < 0.35) F.forEach(({ s, H }) => glove(c, H[0], H[1], s, 0, false));
    // head follows a hair late
    const lb = body(t - 0.035), hx = lerp(sx, lb.x * 122, 0.5) * 1.07 + shake * 0.6, hy = lerp(-112, -262, lb.h) - 74 + shake * 0.3, land = clamp(-v * 0.05, -0.05, 0.06);
    c.save(); c.translate(hx, hy); c.rotate(b.x * 0.1 + shake * 0.004); c.scale(1.06 + land, 1.06 - land);
    hair(c, [-(b.x - lb.x) * 40, clamp(v * 3.2, -15, 17)]);
    blob(c, -91, 8, 17, 22, skinD); blob(c, 91, 8, 17, 22, skinD);
    c.beginPath(); c.moveTo(-90, -28); c.bezierCurveTo(-96, 60, -58, 90, 0, 90); c.bezierCurveTo(58, 90, 96, 60, 90, -28); c.bezierCurveTo(70, -76, -70, -76, -90, -28); c.closePath(); c.fillStyle = skin; c.fill(); c.lineWidth = 8; c.strokeStyle = INK; c.stroke();
    c.save(); c.clip(); c.fillStyle = skinD; c.globalAlpha = 0.45; c.beginPath(); c.ellipse(0, 96, 88, 24, 0, 0, TAU); c.fill(); c.globalAlpha = 0.25 + 0.5 * flush; c.fillStyle = "#FF3B3B"; [-62, 62].forEach((x) => { c.beginPath(); c.ellipse(x, 34, 20, 13, 0, 0, TAU); c.fill(); }); c.globalAlpha = 1;
    c.fillStyle = HAIR; [[-66, -62, 27], [-26, -74, 28], [18, -76, 29], [60, -64, 27]].forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }); c.restore();
    const look = end > 1.1 ? [0.9, -0.5] : t < 2.6 ? [0.1, 0.1] : [0.75, -0.35];
    const last = t > C.notes[C.notes.length - 1].t - 0.85 && t < C.notes[C.notes.length - 1].t - 0.12;
    face(c, t, { hold: Math.max(hold, t > C.FIN - 0.8 && end < 0 ? 0.9 : 0), tired: tr, last, end, look });
    // sweat beads on the brow
    const nb = Math.floor(tr * 5); for (let i = 0; i < nb; i++) { const sxx = [-70, 72, -48, 54, 80][i], ph = (t * 0.55 + i * 0.37) % 1; c.globalAlpha = 1 - sm(0.75, 1, ph); const yy = -34 + ph * 74; c.beginPath(); c.moveTo(sxx, yy - 13); c.quadraticCurveTo(sxx + 10, yy + 3, sxx, yy + 8); c.quadraticCurveTo(sxx - 10, yy + 3, sxx, yy - 13); c.fillStyle = "#8FE3FF"; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); c.globalAlpha = 1; }
    c.restore();
    if (hc >= 0.35) F.forEach(({ s, H }) => glove(c, H[0], H[1], s, s * 0 + 0.25 * (1 - hc), true));
    return { b, sx, sy, hx, hy, hold, F };
  }

  // football: pentagon patches on a turning sphere
  const PH = (1 + Math.sqrt(5)) / 2, V = []; [[0, 1, PH], [0, 1, -PH], [0, -1, PH], [0, -1, -PH]].forEach(([a, b, d]) => { V.push([a, b, d], [b, d, a], [d, a, b]); });
  V.forEach((p) => { const m = Math.hypot(...p); p[0] /= m; p[1] /= m; p[2] /= m; });
  function ball(c, x, y, r, ang) {
    c.save(); c.translate(x, y); blob(c, 0, 0, r, r, "#fff", 0, 7); c.beginPath(); c.arc(0, 0, r - 3, 0, TAU); c.clip(); c.fillStyle = INK; c.strokeStyle = INK; c.lineWidth = 3.5;
    const ca = Math.cos(ang), sa = Math.sin(ang), rot = (p) => { const X = p[0] * ca - p[1] * sa, Y = p[0] * sa + p[1] * ca; return [X, Y * 0.92 - p[2] * 0.39, Y * 0.39 + p[2] * 0.92]; };
    V.forEach((p) => { const q = rot(p); if (q[2] < -0.15) return; const nb = V.filter((o) => o !== p && o[0] * p[0] + o[1] * p[1] + o[2] * p[2] > 0.4).map((o) => { const m = [0, 1, 2].map((i) => p[i] + (o[i] - p[i]) * 0.33), l = Math.hypot(...m); return rot(m.map((z) => z / l)); });
      nb.sort((a, b) => Math.atan2(a[1] - q[1], a[0] - q[0]) - Math.atan2(b[1] - q[1], b[0] - q[0])); c.beginPath(); nb.forEach((m, i) => c[i ? "lineTo" : "moveTo"](m[0] * r, m[1] * r)); c.closePath(); c.fill();
      nb.forEach((m) => { c.beginPath(); c.moveTo(m[0] * r, m[1] * r); c.lineTo((m[0] * 1.45 - q[0] * 0.45) * r, (m[1] * 1.45 - q[1] * 0.45) * r); c.stroke(); }); });
    const gr = c.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.2, 0, 0, r * 1.1); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(1, "rgba(30,15,70,.42)"); c.fillStyle = gr; c.fillRect(-r, -r, 2 * r, 2 * r); c.restore();
  }
  g.RIG = { player, ball, body, holdNow, clamp, lerp, sm, mix, INK };
})(window);
