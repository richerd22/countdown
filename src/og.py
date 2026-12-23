"""OG image + touch icon for The Countdown: our own film-leader frame. No agency's or studio's leader, patch or logo is copied."""
import os, sys, math
from PIL import Image, ImageDraw, ImageFont
H = os.path.dirname(os.path.abspath(__file__))
OUT = os.environ.get("COUNTDOWN_OUT", "/home/claude/countdown")
S = 2
T = lambda n, s: ImageFont.truetype(f"{H}/ttf/{n}.ttf", s * S)
SS = "saira-stencil-one-latin-400-normal"
INK, PA, GR, OR = (20, 23, 26), (207, 198, 176), (150, 141, 121), (201, 52, 0)
def frame(d, x, y, w, h, n, S, size):
    cx, cy = x + w / 2, y + h / 2
    d.rectangle([x * S, y * S, (x + w) * S, (y + h) * S], fill=PA)
    pts = [(cx, cy), (cx, y)] + [(cx + math.sin(a) * w, cy - math.cos(a) * w) for a in [k * .05 for k in range(0, 45)]]
    im2 = Image.new("L", d._image.size, 0); q = ImageDraw.Draw(im2); q.polygon([(p * S, r * S) for p, r in pts], fill=255)
    m = Image.new("L", d._image.size, 0); ImageDraw.Draw(m).rectangle([x * S, y * S, (x + w) * S, (y + h) * S], fill=255)
    from PIL import ImageChops
    d._image.paste(GR, (0, 0), ImageChops.multiply(im2, m))
    d.line([x * S, cy * S, (x + w) * S, cy * S], fill=INK, width=4 * S); d.line([cx * S, y * S, cx * S, (y + h) * S], fill=INK, width=4 * S)
    for r in (.375, .325): d.ellipse([(cx - h * r) * S, (cy - h * r) * S, (cx + h * r) * S, (cy + h * r) * S], outline=INK, width=6 * S)
    f = T(SS, size) if S == 2 else ImageFont.truetype(f"{H}/ttf/{SS}.ttf", size)
    b = d.textbbox((0, 0), n, font=f); d.text((cx * S - (b[0] + b[2]) / 2, cy * S - (b[1] + b[3]) / 2), n, font=f, fill=OR)
im = Image.new("RGB", (1200 * S, 630 * S), (241, 237, 226)); d = ImageDraw.Draw(im)
for k in range(-2, 80): d.polygon([(k * 32 * S, 0), ((k * 32 + 16) * S, 0), ((k * 32 + 2) * S, 14 * S), ((k * 32 - 14) * S, 14 * S)], fill=INK if k % 2 else (255, 90, 31))
d.rectangle([640 * S, 14 * S, 1200 * S, 630 * S], fill=INK)
for y in range(-1, 8):
    for x in (656, 1156): d.rounded_rectangle([x * S, (y * 84 + 30) * S, (x + 28) * S, (y * 84 + 76) * S], 6 * S, fill=(241, 237, 226))
frame(d, 700, 44, 440, 556, "3", S, 290)
n_src = sys.argv[1] if len(sys.argv) > 1 else ""; mono = T("ibm-plex-mono-latin-600-normal", 22)
d.text((60 * S, 92 * S), "COLD.FYI DEEP DIVE NO. 33", font=mono, fill=INK)
for k, (w, c) in enumerate((("THE", INK), ("COUNT", OR), ("DOWN", OR))): d.text((56 * S, (126 + k * 118) * S), w, font=T(SS, 132), fill=c)
d.text((60 * S, 548 * S), "COUNTDOWN.COLD.FYI" + (f"  -  {n_src} SOURCES" if n_src else ""), font=mono, fill=INK)
im.resize((1200, 630), Image.LANCZOS).save(f"{OUT}/og.png")
ic = Image.new("RGB", (720, 720), PA); frame(ImageDraw.Draw(ic), 0, 0, 720, 720, "3", 1, 460); ic.resize((180, 180), Image.LANCZOS).save(f"{OUT}/apple-touch-icon.png"); print("og ok")
