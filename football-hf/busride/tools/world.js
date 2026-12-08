// 3D background for the bus-ride short (three.js r158, toon shading). Pure function of time t (seconds).
(function () {
  const W = 1080, H = 1920;
  const canvas = document.getElementById("world-canvas");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, W / H, 0.5, 2000);

  // seeded random
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const R = rng(42);

  const grad = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat);
  grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true;
  const mats = {};
  function M(hex) { if (!mats[hex]) mats[hex] = new THREE.MeshToonMaterial({ color: hex, gradientMap: grad }); return mats[hex]; }
  function box(w, h, d, c, x, y, z, parent) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(c)); m.position.set(x, y, z); (parent || scene).add(m); return m; }
  function cyl(rt, rb, h, c, x, y, z, parent, seg) { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 12), M(c)); m.position.set(x, y, z); (parent || scene).add(m); return m; }
  function sph(r, c, x, y, z, parent) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), M(c)); m.position.set(x, y, z); (parent || scene).add(m); return m; }
  function canvasTex(w, h, draw) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

  const hemi = new THREE.HemisphereLight(0xeaf2ff, 0x6a7a55, 1.1); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1dc, 1.6); sun.position.set(30, 60, 40); scene.add(sun);
  scene.fog = new THREE.Fog(0xbfd2e2, 90, 420);

  // ---------------------------------------------------------------- Carrington (origin)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), M(0x6e9a4e)); ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(14, 260), M(0x55575c)); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.02, 40); scene.add(road);
  for (let z = -60; z < 170; z += 8) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 3.5), M(0xf3efe2)); l.rotation.x = -Math.PI / 2; l.position.set(0, 0.04, z); scene.add(l); }
  // gate + fence
  box(2.2, 6, 2.2, 0x9b4a35, -8.5, 3, 0); box(2.2, 6, 2.2, 0x9b4a35, 8.5, 3, 0);
  box(2.6, 0.5, 2.6, 0xd9d2c2, -8.5, 6.2, 0); box(2.6, 0.5, 2.6, 0xd9d2c2, 8.5, 6.2, 0);
  const gateL = new THREE.Group(), gateR = new THREE.Group(); scene.add(gateL, gateR);
  gateL.position.set(-7.4, 0, 0); gateR.position.set(7.4, 0, 0);
  for (let i = 0; i < 8; i++) { box(0.18, 4.6, 0.18, 0x1c1c1f, 0.45 + i * 0.9, 2.5, 0, gateL); box(0.18, 4.6, 0.18, 0x1c1c1f, -0.45 - i * 0.9, 2.5, 0, gateR); }
  box(7.4, 0.25, 0.2, 0x1c1c1f, 3.7, 4.6, 0, gateL); box(7.4, 0.25, 0.2, 0x1c1c1f, 3.7, 0.6, 0, gateL);
  box(7.4, 0.25, 0.2, 0x1c1c1f, -3.7, 4.6, 0, gateR); box(7.4, 0.25, 0.2, 0x1c1c1f, -3.7, 0.6, 0, gateR);
  for (let s = -1; s <= 1; s += 2) for (let x = 11; x < 120; x += 4) { box(0.25, 2.6, 0.25, 0x2f3a2f, s * x, 1.3, 0); box(4, 0.15, 0.12, 0x2f3a2f, s * (x + 2), 2.2, 0); box(4, 0.15, 0.12, 0x2f3a2f, s * (x + 2), 1.0, 0); }
  // training building
  box(70, 9, 18, 0xe4dccb, -12, 4.5, -48); box(70.5, 1.2, 18.5, 0x8c8a84, -12, 9.4, -48);
  for (let x = -44; x < 22; x += 5) box(3, 3, 0.3, 0x2c3e55, x, 5, -38.8);
  box(26, 6, 14, 0xd8cfbd, 30, 3, -40);
  // trees
  for (let i = 0; i < 70; i++) {
    const side = R() < 0.5 ? -1 : 1; const x = side * (14 + R() * 120); const z = -90 + R() * 220;
    if (Math.abs(z) < 3 && Math.abs(x) < 120) continue;
    const s = 0.8 + R() * 1.0; cyl(0.35 * s, 0.45 * s, 3 * s, 0x6b4a2e, x, 1.5 * s, z);
    const g = new THREE.Mesh(new THREE.ConeGeometry(2.4 * s, 6 * s, 8), M(R() < 0.5 ? 0x3f6b35 : 0x4f7d3c)); g.position.set(x, 5.5 * s, z); scene.add(g);
  }
  // bus builder
  function makeBus(color, dark) {
    const g = new THREE.Group();
    box(3.4, 3.4, 13, color, 0, 2.3, 0, g);
    box(3.46, 1.3, 11.4, 0x1d2735, 0, 3.1, -0.6, g);
    box(3.0, 1.6, 0.1, 0x1d2735, 0, 3.0, 6.52, g);
    box(3.5, 0.35, 13.1, dark, 0, 0.75, 0, g);
    box(3.5, 0.18, 13.1, 0xf3efe2, 0, 1.55, 0, g);
    for (const z of [-4.2, 4.2]) for (const x of [-1.75, 1.75]) { const w = cyl(0.65, 0.65, 0.5, 0x161616, x, 0.65, z, g, 16); w.rotation.z = Math.PI / 2; }
    box(0.6, 0.3, 0.1, 0xfff3c4, -1.1, 1.2, 6.52, g); box(0.6, 0.3, 0.1, 0xfff3c4, 1.1, 1.2, 6.52, g);
    return g;
  }
  const bus = makeBus(0xd2231a, 0x8e1712); scene.add(bus); bus.position.set(0, 0, -14);
  // police car
  const police = new THREE.Group(); scene.add(police);
  box(2.2, 1.1, 4.6, 0xf4f1ea, 0, 0.9, 0, police); box(1.9, 0.8, 2.4, 0x23324a, 0, 1.8, -0.2, police);
  box(2.24, 0.3, 4.62, 0x2a5bd7, 0, 0.9, 0, police);
  const blueA = box(0.5, 0.25, 0.4, 0x3d7bff, -0.4, 2.35, -0.2, police), blueB = box(0.5, 0.25, 0.4, 0x3d7bff, 0.4, 2.35, -0.2, police);
  for (const z of [-1.5, 1.5]) for (const x of [-1.1, 1.1]) { const w = cyl(0.45, 0.45, 0.35, 0x161616, x, 0.45, z, police, 14); w.rotation.z = Math.PI / 2; }
  // crowd
  const crowd = []; const jackets = [0x2e3a4a, 0x3b3b42, 0x5a3e2e, 0x1f2a24, 0x6b2420, 0x2b2b30, 0x8a1d18];
  const skins = [0xf0c6a0, 0xe2ae86, 0xb47b55, 0x7a4b30, 0xf5d2b4];
  for (let i = 0; i < 110; i++) {
    const g = new THREE.Group();
    const c = jackets[Math.floor(R() * jackets.length)];
    cyl(0.32, 0.36, 1.1, 0x2a2a30, 0, 0.55, 0, g, 8);
    cyl(0.38, 0.42, 1.0, c, 0, 1.55, 0, g, 8);
    sph(0.3, skins[Math.floor(R() * skins.length)], 0, 2.35, 0, g);
    if (R() < 0.45) box(0.9, 0.16, 0.2, 0xc8102e, 0, 2.0, 0.3, g); // scarf
    if (R() < 0.3) cyl(0.32, 0.32, 0.22, 0x1c1c1f, 0, 2.6, 0, g, 10); // hat
    const x = -11 + R() * 22, z = 2.2 + R() * 13;
    g.position.set(x, 0, z); g.rotation.y = Math.PI + (R() - 0.5) * 0.8;
    scene.add(g); crowd.push({ g, x, z, ph: R() * 6.28, side: x < 0 ? -1 : 1 });
  }
  // banners held up
  const bannerTex = canvasTex(512, 128, (c, w, h) => { c.fillStyle = "#f3efe2"; c.fillRect(0, 0, w, h); c.strokeStyle = "#1f1a17"; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, h - 10); c.fillStyle = "#c8102e"; c.font = "bold 50px Archivo Black, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("WE WANT CHANGE", w / 2, h / 2 + 4); });
  const banners = [];
  for (const [x, z] of [[-4, 4], [5, 6], [0, 10]]) {
    const b = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), new THREE.MeshBasicMaterial({ map: bannerTex, side: THREE.DoubleSide })); b.position.set(x, 3.6, z); scene.add(b); banners.push(b);
    cyl(0.06, 0.06, 3.6, 0x6b4a2e, x - 3, 1.8, z); cyl(0.06, 0.06, 3.6, 0x6b4a2e, x + 3, 1.8, z);
  }

  // ---------------------------------------------------------------- stadium (x = 400)
  const SX = 400;
  const pitchTex = canvasTex(680, 1050, (c, w, h) => {
    for (let i = 0; i < 14; i++) { c.fillStyle = i % 2 ? "#4f8f3a" : "#5c9c44"; c.fillRect(0, (i * h) / 14, w, h / 14 + 1); }
    c.strokeStyle = "#f6f3ea"; c.lineWidth = 6; c.strokeRect(20, 20, w - 40, h - 40);
    c.beginPath(); c.moveTo(20, h / 2); c.lineTo(w - 20, h / 2); c.stroke();
    c.beginPath(); c.arc(w / 2, h / 2, 91, 0, Math.PI * 2); c.stroke();
    c.strokeRect(w / 2 - 201, 20, 402, 165); c.strokeRect(w / 2 - 201, h - 185, 402, 165);
    c.strokeRect(w / 2 - 92, 20, 184, 55); c.strokeRect(w / 2 - 92, h - 75, 184, 55);
  });
  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(68, 105), new THREE.MeshToonMaterial({ map: pitchTex, gradientMap: grad })); pitch.rotation.x = -Math.PI / 2; pitch.position.set(SX, 0.03, 0); scene.add(pitch);
  const apron = new THREE.Mesh(new THREE.PlaneGeometry(90, 130), M(0x3f7a32)); apron.rotation.x = -Math.PI / 2; apron.position.set(SX, 0.02, 0); scene.add(apron);
  const crowdTex = canvasTex(1024, 256, (c, w, h) => {
    const r = rng(7); c.fillStyle = "#8e1712"; c.fillRect(0, 0, w, h);
    for (let y = 8; y < h; y += 14) for (let x = 4; x < w; x += 12) { if (r() < 0.82) { c.fillStyle = ["#d2231a", "#f3efe2", "#1f1a17", "#e2ae86", "#d2231a", "#2e3a4a"][Math.floor(r() * 6)]; c.beginPath(); c.arc(x + r() * 4, y, 4.5, 0, 7); c.fill(); } }
  });
  crowdTex.wrapS = THREE.RepeatWrapping; crowdTex.repeat.set(3, 1);
  function stand(w, x, z, ry) {
    const g = new THREE.Group(); g.position.set(SX + x, 0, z); g.rotation.y = ry; scene.add(g);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w, 26), new THREE.MeshToonMaterial({ map: crowdTex, gradientMap: grad }));
    face.position.set(0, 13, 0); face.rotation.x = -0.62; g.add(face);
    box(w, 34, 2, 0xb3241c, 0, 17, -11, g); box(w + 2, 2, 22, 0xe8e1d1, 0, 34, -2, g);
    box(w, 3, 1, 0xf3efe2, 0, 1.5, 9, g);
  }
  stand(110, 0, -72, 0); stand(110, 0, 72, Math.PI); stand(140, -52, 0, Math.PI / 2); stand(140, 52, 0, -Math.PI / 2);
  for (const [x, z] of [[-48, -68], [48, -68], [-48, 68], [48, 68]]) { cyl(0.8, 1.2, 50, 0x9a9a9a, SX + x, 25, z); box(8, 4, 1, 0xf3efe2, SX + x, 51, z); }
  function goal(z, dir) {
    const g = new THREE.Group(); g.position.set(SX, 0, z); scene.add(g);
    cyl(0.12, 0.12, 2.44, 0xffffff, -3.66, 1.22, 0, g); cyl(0.12, 0.12, 2.44, 0xffffff, 3.66, 1.22, 0, g);
    const bar = cyl(0.12, 0.12, 7.32, 0xffffff, 0, 2.44, 0, g); bar.rotation.z = Math.PI / 2;
    const net = new THREE.Mesh(new THREE.BoxGeometry(7.3, 2.4, 2.2), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.55 }));
    net.position.set(0, 1.2, dir * 1.1); g.add(net); return net;
  }
  const net = goal(52.5, 1); goal(-52.5, -1);

  // ---------------------------------------------------------------- car park (x = 800)
  const PX = 800;
  const lot = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), M(0x4c4e53)); lot.rotation.x = -Math.PI / 2; lot.position.set(PX, 0.03, 0); scene.add(lot);
  for (let x = -30; x <= 30; x += 6) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 10), M(0xf3efe2)); l.rotation.x = -Math.PI / 2; l.position.set(PX + x, 0.05, 6); scene.add(l); }
  box(140, 24, 6, 0xb3241c, PX, 12, -22); box(140, 2, 7, 0xe8e1d1, PX, 24.5, -22);
  for (let x = -60; x < 70; x += 10) box(4, 6, 0.4, 0x2c3e55, PX + x, 14, -18.8);
  const busRed = makeBus(0xd2231a, 0x8e1712); busRed.position.set(PX - 5, 0, -2); busRed.rotation.y = Math.PI / 2; scene.add(busRed);
  const busSky = makeBus(0x6cb4e4, 0x2f6f9e); busSky.position.set(PX + 3, 0, 8); busSky.rotation.y = -Math.PI / 2; scene.add(busSky);
  for (const x of [-40, -10, 20, 50]) { cyl(0.2, 0.25, 9, 0x6a6a6a, PX + x, 4.5, 16); box(1.6, 0.4, 0.8, 0xfff3c4, PX + x, 9.1, 16); }

  // ---------------------------------------------------------------- per-frame
  const ease = (x) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));
  const lerp = (a, b, k) => a + (b - a) * k;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  function lv(a, b, k) { return V(lerp(a.x, b.x, k), lerp(a.y, b.y, k), lerp(a.z, b.z, k)); }
  const sky = { day: new THREE.Color(0xbfd2e2), dusk: new THREE.Color(0xe9b98c), night: new THREE.Color(0x2b3550) };

  function shake(t, at, amp) { const d = t - at; if (d < 0 || d > 0.5) return 0; return Math.sin(d * 70) * amp * (1 - d / 0.5); }

  function render(t) {
    // crowd sway / parting
    const part = ease((t - 24.2) / 1.2) * (t < 40 ? 1 : 0);
    for (const c of crowd) {
      c.g.position.x = c.x + c.side * part * 9;
      c.g.position.y = Math.max(0, Math.sin(t * 5 + c.ph)) * 0.18;
      c.g.rotation.z = Math.sin(t * 2.2 + c.ph) * 0.06;
    }
    banners.forEach((b, i) => { b.position.y = 3.6 + Math.sin(t * 3 + i) * 0.12; b.visible = !(t > 24 && t < 40); });
    // bus: rocks while stuck, drives out 24.6-28
    const go = ease((t - 24.6) / 3.4);
    bus.position.z = -14 + go * 70; bus.position.y = t < 24.6 ? Math.abs(Math.sin(t * 9)) * 0.06 : 0;
    gateL.rotation.y = -ease((t - 24.2) / 0.8) * 1.6 * (t < 40 ? 1 : 0); gateR.rotation.y = ease((t - 24.2) / 0.8) * 1.6 * (t < 40 ? 1 : 0);
    police.position.set(-2.2, 0, 22 + ease((t - 24.0) / 3.6) * 60); police.visible = t >= 23.5 && t < 28.5;
    const flash = Math.floor(t * 8) % 2; blueA.material = M(flash ? 0x7fb0ff : 0x1e3d99); blueB.material = M(flash ? 0x1e3d99 : 0x7fb0ff);
    if (t >= 56) { bus.position.z = 10 + (t - 56) * 7; }
    net.scale.z = 1 + Math.max(shake(t, 29.6, 0.5), shake(t, 31.2, 0.5), shake(t, 34.4, 0.5));

    // sky / light by segment
    let bg = sky.day;
    if (t >= 40 && t < 48) bg = sky.day.clone().lerp(sky.dusk, 0.35);
    if (t >= 48 && t < 56) bg = sky.day.clone().lerp(sky.dusk, 0.5);
    if (t >= 56) bg = sky.dusk;
    scene.background = bg; scene.fog.color = bg;
    sun.color.set(t >= 48 ? 0xffd9a8 : 0xfff1dc);

    // camera
    let pos, look, fov = 50;
    if (t < 6) { const k = ease(t / 6); pos = lv(V(24, 10, 36), V(13, 5.5, 20), k); look = V(0, 2.4, -10); }
    else if (t < 11) { const k = ease((t - 6) / 5); pos = lv(V(-7, 1.7, 24), V(-3, 1.7, 21), k); look = V(0, 3.2, 2); }
    else if (t < 16) { const k = (t - 11) / 5; pos = V(0.4 + Math.sin(t * 1.3) * 0.05, 2.9, -7.0); look = V(lerp(-1, 1, k), 2.2, 10); fov = 62; }
    else if (t < 24) { const a = lerp(0.35, 1.05, (t - 16) / 8); pos = V(SX + Math.sin(a) * 78, 26, Math.cos(a) * 78); look = V(SX, 0, 0); }
    else if (t < 28) { pos = V(15, 4.5, lerp(14, 40, ease((t - 24) / 4))); look = V(0, 2, bus.position.z); }
    else if (t < 40) {
      const s = shake(t, 29.6, 0.35) + shake(t, 31.2, 0.35) + shake(t, 34.4, 0.35);
      pos = V(SX + Math.sin(t * 0.4) * 3 + s, 7 + s * 0.5, 74); look = V(SX, 2, 30);
    }
    else if (t < 48) { const k = ease((t - 40) / 8); pos = lv(V(6, 22, 40), V(3, 15, 30), k); look = V(0, 2, 2); }
    else if (t < 56) { const k = ease((t - 48) / 8); pos = lv(V(PX + 6, 4.2, 42), V(PX + 3, 3.8, 37), k); look = V(PX + 1, 3.2, 4); }
    else { pos = V(9, 3.4, 52); look = V(0, 2.2, bus.position.z); }
    camera.fov = fov; camera.updateProjectionMatrix();
    camera.position.copy(pos); camera.lookAt(look);
    renderer.render(scene, camera);
  }
  window.addEventListener("hf-seek", (e) => render(e.detail.time));
  render(0);
})();
