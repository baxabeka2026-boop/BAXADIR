// node tools/stills.cjs out/a.jpg 0,1.2,3 [cols] [width]  -> contact sheet of frames
const { chromium } = require("playwright"), fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
(async () => {
  const [out, times, cols = 3, w = 640] = process.argv.slice(2), ts = times.split(",").map(Number), dir = fs.mkdtempSync("/tmp/still-");
  const b = await chromium.launch({ args: ["--allow-file-access-from-files"] }), p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); p.on("pageerror", (e) => console.log("ERR", e.message)); p.on("console", (m) => m.type() === "error" && console.log(m.text()));
  await p.goto("file://" + path.resolve(__dirname, "../index.html")); await p.waitForTimeout(600);
  let i = 0; for (const t of ts) { await p.evaluate((x) => renderAt(x), t); await p.screenshot({ path: `${dir}/${String(i++).padStart(3, "0")}.png` }); }
  await b.close(); execFileSync("ffmpeg", ["-v", "error", "-y", "-i", dir + "/%03d.png", "-vf", `scale=${w}:-2,tile=${cols}x${Math.ceil(ts.length / cols)}`, "-frames:v", "1", "-q:v", "3", out]); fs.rmSync(dir, { recursive: true });
})();
