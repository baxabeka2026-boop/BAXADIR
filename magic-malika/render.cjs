// usage: node malika_render.cjs <dir> <outDir> <times comma | "all">
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => {
  const [dir, out, which] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('console', (m) => { if (m.type() === 'error') console.log('ERR', m.text()); });
  await p.goto('file://' + path.resolve(dir, 'index.html')); await p.evaluate(() => window.ready);
  const dur = await p.evaluate(() => window.DUR);
  const frames = which === 'all' ? [...Array(Math.round(dur * 30)).keys()] : which.split(',').map((s) => Math.round(Number(s) * 30));
  const c = await p.$('canvas');
  for (const f of frames) {
    await p.evaluate((t) => window.draw(t), f / 30);
    await c.screenshot({ path: path.join(out, `f_${String(f).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 92 });
  }
  await b.close();
})();
