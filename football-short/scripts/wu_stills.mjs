// node scripts/wu_stills.mjs <bundle> <comp> <outdir> <scale> "frames": stills with the installed Chromium
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";
const [serveUrl, id, out, scale, frames] = process.argv.slice(2);
const o = { browserExecutable: "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", chromiumOptions: { gl: "swangle" }, timeoutInMilliseconds: 300000, logLevel: "error" };
// a fresh browser per still: a second page in the same GL process gives black tiles
for (const f of frames.trim().split(/\s+/)) { const b = await openBrowser("chrome", o), composition = await selectComposition({ serveUrl, id, puppeteerInstance: b, ...o });
  await renderStill({ composition, serveUrl, output: `${out}/${id === "WuShots" ? "s" : id}_${String(f).padStart(4, "0")}.jpeg`, frame: +f, imageFormat: "jpeg", jpegQuality: 88, scale: +scale, puppeteerInstance: b, ...o }); await b.close({ silent: true }); }
process.exit(0);
