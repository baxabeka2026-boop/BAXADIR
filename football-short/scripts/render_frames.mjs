// usage: node scripts/render_frames.mjs <outDir> <from> <to> <step> <offset>  — renders every `step`-th frame starting at
// from+offset with renderStill (reliable with software WebGL, unlike renderMedia), skipping frames already on disk.
import fs from "node:fs";
if (process.env.REMOTION_TMP) { fs.mkdirSync(process.env.REMOTION_TMP, { recursive: true }); process.env.TEMP = process.env.TMP = process.env.REMOTION_TMP; }
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path";
const [dir, from, to, step = "1", offset = "0"] = process.argv.slice(2);
fs.mkdirSync(dir, { recursive: true });
const browserExecutable = process.env.CHROME_PATH;
const chromiumOptions = { gl: process.env.GL || "swangle" };
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
const composition = await selectComposition({ serveUrl, id: process.env.COMP || "PenaltyShort720", browserExecutable, chromiumOptions });
for (let f = Number(from) + Number(offset); f <= Number(to); f += Number(step)) {
  const out = path.join(dir, `f_${String(f).padStart(4, "0")}.jpg`);
  if (fs.existsSync(out) && fs.statSync(out).size > 0) continue;
  await renderStill({ composition, serveUrl, frame: f, output: out + ".tmp.jpg", imageFormat: "jpeg", jpegQuality: 95, browserExecutable, chromiumOptions, timeoutInMilliseconds: 240000 });
  fs.renameSync(out + ".tmp.jpg", out);
}
console.log("worker done", offset);
