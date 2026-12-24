#!/usr/bin/env node
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

function loadPlaywright() {
  const candidates = ['playwright', '/opt/npm-tools/node_modules/playwright'];
  for (const c of candidates) {
    try { return require(c); } catch (e) {}
  }
  console.error('playwright topilmadi: npm i -g playwright');
  process.exit(1);
}
const { chromium } = loadPlaywright();

function parseArgs(argv) {
  const a = { fps: 30, width: 1920, height: 1080, crf: 16, preset: 'medium', format: 'png', out: 'output.mp4', ss: 1 };
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    const v = argv[i + 1];
    if (k === '--html') { a.html = v; i++; }
    else if (k === '--out') { a.out = v; i++; }
    else if (k === '--fps') { a.fps = +v; i++; }
    else if (k === '--width') { a.width = +v; i++; }
    else if (k === '--height') { a.height = +v; i++; }
    else if (k === '--duration') { a.duration = +v; i++; }
    else if (k === '--crf') { a.crf = +v; i++; }
    else if (k === '--preset') { a.preset = v; i++; }
    else if (k === '--audio') { a.audio = v; i++; }
    else if (k === '--format') { a.format = v; i++; }
    else if (k === '--preview') { a.preview = v; i++; }
    else if (k === '--poster') { a.poster = +v; i++; }
    else if (k === '--start') { a.start = +v; i++; }
    else if (k === '--end') { a.end = +v; i++; }
  }
  if (!a.html) {
    console.error('Ishlatish: node render.js --html scene.html --out video.mp4 [--fps 30] [--width 1920] [--height 1080] [--duration S] [--crf 16] [--audio file] [--poster SEC] [--start S --end S]');
    process.exit(1);
  }
  return a;
}

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.hdr': 'application/octet-stream',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav',
};

function serve(roots) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const rel = decodeURIComponent(req.url.split('?')[0]);
      for (const root of roots) {
        const p = path.join(root, rel);
        if (p.startsWith(root) && fs.existsSync(p) && fs.statSync(p).isFile()) {
          res.writeHead(200, { 'Content-Type': MIME[path.extname(p).toLowerCase()] || 'application/octet-stream' });
          fs.createReadStream(p).pipe(res);
          return;
        }
      }
      res.writeHead(404);
      res.end();
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

async function main() {
  const args = parseArgs(process.argv);
  const htmlAbs = path.resolve(args.html);
  const htmlDir = path.dirname(htmlAbs);
  const skillAssets = path.resolve(__dirname, '..', 'assets');
  const server = await serve([htmlDir, skillAssets]);
  const port = server.address().port;
  const url = `http://127.0.0.1:${port}/${path.basename(htmlAbs)}`;

  const browser = await chromium.launch({
    args: [
      '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist', '--enable-webgl', '--hide-scrollbars', '--force-color-profile=srgb',
      '--disable-lcd-text', '--font-render-hinting=none',
    ],
  });
  const page = await browser.newPage({ viewport: { width: args.width, height: args.height }, deviceScaleFactor: 1 });
  page.on('console', (m) => { if (m.type() === 'error') console.error('[page]', m.text()); });
  page.on('pageerror', (e) => console.error('[pageerror]', e.message));

  await page.goto(url, { waitUntil: 'load' });
  await page.waitForFunction('window.__ready === true', null, { timeout: 120000 });

  const meta = await page.evaluate(() => ({ duration: window.VIDEO && window.VIDEO.duration }));
  const duration = args.duration || meta.duration;
  if (!duration) {
    console.error('Davomiylik yo\'q: sahnada window.VIDEO.duration belgilang yoki --duration bering');
    process.exit(1);
  }

  if (args.poster !== undefined) {
    await page.evaluate(async (t) => { await window.renderFrame(t); }, args.poster);
    const out = args.out.replace(/\.mp4$/i, '') + '_poster.png';
    await page.screenshot({ path: out });
    console.log('Poster:', out);
    await browser.close();
    server.close();
    return;
  }

  const t0 = args.start || 0;
  const t1 = args.end || duration;
  const total = Math.max(1, Math.round((t1 - t0) * args.fps));
  const outAbs = path.resolve(args.out);
  fs.mkdirSync(path.dirname(outAbs), { recursive: true });

  const ff = ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(args.fps), '-c:v', args.format === 'jpeg' ? 'mjpeg' : 'png', '-i', '-'];
  if (args.audio) ff.push('-i', path.resolve(args.audio));
  ff.push(
    '-c:v', 'libx264', '-preset', args.preset, '-crf', String(args.crf), '-pix_fmt', 'yuv420p',
    '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2:flags=lanczos', '-r', String(args.fps),
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart',
  );
  if (args.audio) ff.push('-c:a', 'aac', '-b:a', '192k', '-shortest');
  ff.push(outAbs);

  const proc = spawn('ffmpeg', ff, { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => {
    proc.on('close', (c) => (c === 0 ? res() : rej(new Error('ffmpeg exit ' + c))));
    proc.on('error', rej);
  });
  proc.stdin.on('error', () => {});

  const started = Date.now();
  for (let i = 0; i < total; i++) {
    const t = t0 + i / args.fps;
    await page.evaluate(async (tt) => { await window.renderFrame(tt); }, t);
    const buf = await page.screenshot(args.format === 'jpeg' ? { type: 'jpeg', quality: 95 } : { type: 'png' });
    if (!proc.stdin.write(buf)) await new Promise((r) => proc.stdin.once('drain', r));
    if (i % 15 === 0 || i === total - 1) {
      const el = (Date.now() - started) / 1000;
      const eta = (el / (i + 1)) * (total - i - 1);
      process.stdout.write(`\rkadr ${i + 1}/${total}  ${((i + 1) / total * 100).toFixed(0)}%  qolgan ~${eta.toFixed(0)}s   `);
    }
  }
  proc.stdin.end();
  await done;
  process.stdout.write('\n');
  await browser.close();
  server.close();
  const size = (fs.statSync(outAbs).size / 1048576).toFixed(2);
  console.log(`Tayyor: ${outAbs} (${size} MB, ${total} kadr, ${args.width}x${args.height} @ ${args.fps}fps)`);
}

main().catch((e) => { console.error(e); process.exit(1); });
