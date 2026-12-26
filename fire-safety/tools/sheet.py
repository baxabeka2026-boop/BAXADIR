"""contact sheet: python tools/sheet.py out.png cols f1 f2 ..."""
import sys, os
from PIL import Image, ImageDraw
H = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "out", "stills"); out, cols, fs = sys.argv[1], int(sys.argv[2]), [int(x) for x in sys.argv[3:]]
ims = [(f, Image.open(f"{H}/s_{f:04d}.png").convert("RGB")) for f in fs if os.path.exists(f"{H}/s_{f:04d}.png")]; w = 1500 // cols; h = int(w * 16 / 9); S = Image.new("RGB", (w * cols, h * ((len(ims) + cols - 1) // cols)))
for i, (f, im) in enumerate(ims): im = im.resize((w - 4, h - 4)); ImageDraw.Draw(im).text((6, 6), str(f), fill="white", stroke_width=2, stroke_fill="black"); S.paste(im, ((i % cols) * w, (i // cols) * h))
S.save(out)
