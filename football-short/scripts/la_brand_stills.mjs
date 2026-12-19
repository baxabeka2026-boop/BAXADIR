import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path";
const browserExecutable = "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome";
const chromiumOptions = { gl: "swangle" };
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
for (const [id, file, fmt] of [["BrandAvatar", "DieSekundeDavor_Avatar_800.png", "png"], ["BrandBanner", "DieSekundeDavor_Banner_2560x1440.jpg", "jpeg"], ["BrandWatermark", "DieSekundeDavor_Watermark_150.png", "png"], ["LathenThumb", "Lathen_Thumbnail_1280x720.jpg", "jpeg"]]) {
  const composition = await selectComposition({ serveUrl, id, browserExecutable, chromiumOptions });
  await renderStill({ composition, serveUrl, frame: 0, output: `out/channel/${file}`, imageFormat: fmt, ...(fmt === "jpeg" ? { jpegQuality: 92 } : {}), browserExecutable, chromiumOptions });
  console.log("ok", file);
}
