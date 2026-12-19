import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path";
const browserExecutable = "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome";
const chromiumOptions = { gl: "swangle" };
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const composition = await selectComposition({ serveUrl, id: process.argv[2] ?? "BadAiblingThumb", browserExecutable, chromiumOptions });
await renderStill({ composition, serveUrl, frame: 0, output: process.argv[3] ?? "out/channel/BadAibling_Thumbnail_1280x720.jpg", imageFormat: "jpeg", jpegQuality: 92, browserExecutable, chromiumOptions });
console.log("ok");
