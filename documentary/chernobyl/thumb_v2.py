# v2 thumbnail: "before / after" split. Left: sunny Pripyat boulevard. Right: the reactor exploding at night. Jagged glowing split + big hook text.
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
R = sys.argv[1]; out = sys.argv[2]; W, H = 1280, 720
def load(n, cx, flip=False):
    im = Image.open(f'{R}/{n}.jpg').convert('RGB'); w, h = im.size; s = H / h
    if flip: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    im = im.resize((int(w * s), H), Image.LANCZOS); x0 = int(im.width * cx - W / 2); x0 = max(0, min(im.width - W, x0))
    return ImageEnhance.Contrast(ImageEnhance.Color(im.crop((x0, 0, x0 + W, H))).enhance(1.3)).enhance(1.1)
a = load('pripyat_town', 0.55); b = load('explosion', 0.5, flip=True)
pts = [(560, 0), (610, 120), (575, 230), (640, 340), (600, 450), (675, 560), (640, 720), (W, 720), (W, 0)]
m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).polygon(pts, fill=255)
img = Image.composite(b, a, m).convert('RGBA')
gl = Image.new('RGBA', (W, H), (0, 0, 0, 0)); g = ImageDraw.Draw(gl); g.line(pts[:7], fill=(255, 150, 40, 255), width=16)
img.alpha_composite(gl.filter(ImageFilter.GaussianBlur(10))); d0 = ImageDraw.Draw(img); d0.line(pts[:7], fill=(255, 235, 190, 255), width=4)
sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(sh).rectangle([0, 470, W, H], fill=(0, 0, 0, 170))
img.alpha_composite(sh.filter(ImageFilter.GaussianBlur(30)))
d = ImageDraw.Draw(img); fb = '/usr/share/fonts/truetype/noto/NotoSerif-Bold.ttf'
def txt(xy, s, size, col, sw=7, anchor='la'):
    d.text(xy, s, font=ImageFont.truetype(fb, size), fill=col, stroke_width=sw, stroke_fill=(10, 6, 2), anchor=anchor)
txt((40, 30), 'APRIL 25', 46, (255, 255, 255), 5); txt((W - 40, 30), 'APRIL 26 · 1:23 A.M.', 46, (255, 220, 120), 5, 'ra')
txt((W // 2, 600), '36 SECONDS', 150, (255, 205, 50), 9, 'mm')
txt((W // 2, 690), 'that emptied a city', 50, (255, 245, 225), 5, 'mm')
img.convert('RGB').save(out, quality=92)
