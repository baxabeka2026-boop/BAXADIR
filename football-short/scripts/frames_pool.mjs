// usage: node scripts/frames_pool.mjs <COMP> <outDir> <frames: "a-b" or "1,5,9"> [workers=3] [scale=1] [quality=94]
// Bundles once, then N workers with a persistent browser each (software WebGL), a fresh browser every 80 frames.
// Resumable: frames already on disk are skipped. Every frame is written to a temp name first.
import fs from "node:fs"; import path from "node:path";
import { bundle } from "@remotion/bundler"; import { renderStill, selectComposition, openBrowser } from "@remotion/renderer";
const [comp, dir, spec, nw = "3", scale = "1", q = "94"] = process.argv.slice(2);
fs.mkdirSync(dir, { recursive: true });
const browserExecutable = process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", chromiumOptions = { gl: process.env.GL || "swangle" };
const range = spec.includes("-") ? (([a, b]) => Array.from({ length: b - a + 1 }, (_, i) => a + i))(spec.split("-").map(Number)) : spec.split(",").map(Number);
const file = (f) => path.join(dir, `f_${String(f).padStart(4, "0")}.jpg`);
const todo = range.filter((f) => !fs.existsSync(file(f)));
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
const composition = await selectComposition({ serveUrl, id: comp, browserExecutable, chromiumOptions });
console.log("frames in comp", composition.durationInFrames, "todo", todo.length); const t0 = Date.now(); let done = 0;
const open = () => openBrowser("chrome", { browserExecutable, chromiumOptions });
const worker = async (id) => {
  let br = await open(), n = 0;
  while (todo.length) {
    const f = todo.shift(), tmp = path.join(dir, `tmp_${id}.jpg`);
    for (let k = 0; ; k++) try {
      await renderStill({ composition, serveUrl, frame: f, output: tmp, overwrite: true, imageFormat: "jpeg", jpegQuality: Number(q), scale: Number(scale), puppeteerInstance: br, browserExecutable, chromiumOptions, timeoutInMilliseconds: 120000,
        onBrowserLog: (l) => { if (l.type === "error") console.log("[browser]", l.text.slice(0, 200)); } });
      fs.renameSync(tmp, file(f)); break;
    } catch (e) { console.log("retry", f, String(e.message).slice(0, 200)); await br.close({ silent: true }).catch(() => {}); br = await open(); if (k > 3) throw e; }
    if (++n % 80 === 0) { await br.close({ silent: true }); br = await open(); }
    if (++done % 25 === 0) console.log(done, "done", ((Date.now() - t0) / done / 1000).toFixed(2), "s/frame");
  }
  await br.close({ silent: true });
};
await Promise.all(Array.from({ length: Number(nw) }, (_, i) => worker(i)));
console.log("ALLDONE", done, ((Date.now() - t0) / 1000).toFixed(0) + "s"); fs.rmSync(serveUrl, { recursive: true, force: true }); process.exit(0);
