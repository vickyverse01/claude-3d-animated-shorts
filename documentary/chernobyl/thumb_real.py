# Thumbnail for the Chernobyl documentary: explosion still (darkened left), AZ-5 button inset, big title.
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
R = sys.argv[1]; out = sys.argv[2]
W, H = 1280, 720
bg = Image.open(f'{R}/explosion.jpg').convert('RGB').resize((W, int(W * 768 / 1344)), Image.LANCZOS).crop((0, 0, W, H))
bg = ImageEnhance.Contrast(ImageEnhance.Color(bg).enhance(1.25)).enhance(1.12)
a = np.asarray(bg).astype(np.float32)
xs = np.linspace(0, 1, W)[None, :, None]; a = a * (0.32 + 0.68 * np.clip((xs - 0.05) / 0.6, 0, 1))
img = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert('RGBA')
ins = Image.open(f'{R}/az5.jpg').convert('RGB'); sw, sh = ins.size
ins = ins.crop((int(sw * 0.2), 0, int(sw * 0.2) + sh, sh)).resize((340, 340), Image.LANCZOS)
fr = Image.new('RGBA', (356, 356), (235, 60, 40, 255)); fr.paste(ins, (8, 8))
shd = Image.new('RGBA', img.size, (0, 0, 0, 0)); ImageDraw.Draw(shd).rectangle([890, 330, 1265, 705], fill=(0, 0, 0, 200))
img.alpha_composite(shd.filter(ImageFilter.GaussianBlur(18))); img.alpha_composite(fr.rotate(-4, expand=True, resample=Image.BICUBIC), (880, 320))
d = ImageDraw.Draw(img); fb = '/usr/share/fonts/truetype/noto/NotoSerif-Bold.ttf'
def txt(xy, s, size, col):
    d.text(xy, s, font=ImageFont.truetype(fb, size), fill=col, stroke_width=6, stroke_fill=(10, 6, 2))
txt((44, 50), 'CHERNOBYL', 128, (255, 210, 60)); txt((48, 210), '1:23 A.M.', 110, (255, 255, 255))
d.rectangle([52, 360, 520, 368], fill=(235, 60, 40))
txt((52, 392), 'The night the', 52, (255, 236, 200)); txt((52, 456), 'reactor burst', 52, (255, 236, 200))
img.convert('RGB').save(out, quality=92)
