// Render dev stills: node scripts/es_shots.mjs <outdir> [frames...]
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition, openBrowser } from "@remotion/renderer";
import path from "node:path";
import fs from "node:fs";
const browserExecutable = "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome";
const chromiumOptions = { gl: "swangle" };
const [out, ...fr] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const puppeteerInstance = await openBrowser("chrome", { browserExecutable, chromiumOptions });
const composition = await selectComposition({ serveUrl, id: process.env.COMP ?? "EsShots", browserExecutable, chromiumOptions, puppeteerInstance });
const frames = fr.length ? fr.map(Number) : [...Array(composition.durationInFrames).keys()];
for (const frame of frames) {
  await renderStill({ composition, serveUrl, frame, output: `${out}/s_${frame}.jpg`, imageFormat: "jpeg", jpegQuality: 85, browserExecutable, chromiumOptions, puppeteerInstance, scale: 0.5, logLevel: process.env.LOGV ? "verbose" : "info" });
  console.log("ok", frame);
}
await puppeteerInstance.close({ silent: true });
