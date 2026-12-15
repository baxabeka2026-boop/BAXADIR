// Re-render specific frames of a composition as PNG stills, one browser, sequential.
// usage: node scripts/ba_fix_frames.mjs <COMP> <outdir> <frames-file>
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition, openBrowser} from '@remotion/renderer';
import fs from 'node:fs';
import path from 'node:path';
const [comp, outdir, listFile] = process.argv.slice(2);
const frames = fs.readFileSync(listFile, 'utf8').trim().split(/\s+/).map(Number);
fs.mkdirSync(outdir, {recursive: true});
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const chromiumOptions = {gl: 'swangle'};
const browserExecutable = '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';
let browser = await openBrowser('chrome', {browserExecutable, chromiumOptions});
const composition = await selectComposition({serveUrl, id: comp, puppeteerInstance: browser, chromiumOptions, browserExecutable});
let n = 0;
for (const f of frames) {
  const out = `${outdir}/f_${String(f).padStart(5, '0')}.png`;
  if (fs.existsSync(out)) continue;
  await renderStill({composition, serveUrl, frame: f, output: out, puppeteerInstance: browser, chromiumOptions, browserExecutable, timeoutInMilliseconds: 600000});
  if (++n % 20 === 0) {
    console.log('done', n, f, new Date().toTimeString().slice(0, 8));
    await browser.close({silent: true});
    browser = await openBrowser('chrome', {browserExecutable, chromiumOptions});
  }
}
await browser.close({silent: true});
console.log('ALLDONE', n);
