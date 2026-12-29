"""Compare the small A/B renders of ka_ab.sh -> list of changed 90-frame pieces (out/kaprun/ab/changed.txt). usage: python3 scripts/ka_ab.py TOTAL [threshold]"""
import subprocess, sys, numpy as np
T = int(sys.argv[1]); th = float(sys.argv[2]) if len(sys.argv) > 2 else 5.; O = "out/kaprun/ab/"; Q = (T // 90 // 4 + 1) * 90; W, H = 480, 264; ch, val = set(), []
def rd(p): b = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-vf", f"scale={W}:270,crop={W}:{H}:0:0", "-f", "rawvideo", "-pix_fmt", "gray", "-"], capture_output=True).stdout; return np.frombuffer(b, np.uint8).reshape(-1, H, W).astype(np.float32)
for w in range(4):
    a, b = rd(f"{O}A{w}.mp4"), rd(f"{O}B{w}.mp4"); assert len(a) == len(b) and len(a) > 200, (w, len(a), len(b))
    m = np.abs(a - b).reshape(len(a), H // 8, 8, W // 8, 8).mean((2, 4)).max((1, 2))
    for i, v in enumerate(m):
        f = w * Q + i * 15; val.append((f, float(v)))
        if v > th: ch |= {max(0, f - 15) // 90 * 90, f // 90 * 90, min(T - 1, f + 15) // 90 * 90}
open(O + "changed.txt", "w").write("\n".join(f"{c:05d}" for c in sorted(ch)) + "\n"); np.save(O + "val.npy", np.array(val)); v = np.array([x[1] for x in val])
print("samples", len(v), "changed pieces", len(ch), "of", T // 90 + 1, "| below:", np.round(np.percentile(v[v <= th], [50, 90, 99, 100]), 2), "| above:", np.round(np.sort(v[v > th])[:8], 2))
