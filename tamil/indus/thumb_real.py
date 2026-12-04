# Thumbnail for the realistic documentary version: aerial city still + seal inset + big title.
import sys, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
R = sys.argv[1]; out = sys.argv[2]
W, H = 1280, 720
bg = Image.open(f'{R}/a_city.jpg').convert('RGB').resize((W, int(W * 768 / 1344)), Image.LANCZOS).crop((0, 0, W, H))
bg = ImageEnhance.Contrast(ImageEnhance.Color(bg).enhance(1.15)).enhance(1.12)
a = np.asarray(bg).astype(np.float32)
xs = np.linspace(0, 1, W)[None, :, None]; a = a * (0.38 + 0.62 * np.clip((xs - 0.05) / 0.6, 0, 1))      # dark left for text
a[..., 0] *= 1.05; a[..., 2] *= 0.9
img = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert('RGBA')
seal = Image.open(f'{R}/s14_unicorn.jpg').convert('RGB'); sw, sh = seal.size
seal = seal.crop((int(sw * 0.27), int(sh * 0.04), int(sw * 0.73), int(sh * 0.86))).resize((380, 380), Image.LANCZOS)
fr = Image.new('RGBA', (400, 400), (214, 166, 60, 255)); fr.paste(seal, (10, 10))
sh_ = Image.new('RGBA', img.size, (0, 0, 0, 0)); ImageDraw.Draw(sh_).rectangle([850, 290, 1270, 710], fill=(0, 0, 0, 200))
img.alpha_composite(sh_.filter(ImageFilter.GaussianBlur(18))); img.alpha_composite(fr.rotate(-5, expand=True, resample=Image.BICUBIC), (840, 270))
d = ImageDraw.Draw(img)
fb = '/usr/share/fonts/truetype/noto/NotoSerif-Bold.ttf'
def txt(xy, s, size, col):
    f = ImageFont.truetype(fb, size)
    d.text(xy, s, font=f, fill=col, stroke_width=6, stroke_fill=(10, 6, 2))
txt((48, 60), 'THE LOST', 104, (255, 255, 255)); txt((48, 180), 'CITIES', 150, (255, 200, 60)); txt((52, 350), 'OF THE INDUS', 84, (255, 255, 255))
d.rectangle([52, 470, 470, 478], fill=(255, 200, 60))
txt((52, 500), 'Nobody can read', 46, (255, 236, 200)); txt((52, 556), 'their writing', 46, (255, 236, 200))
img.convert('RGB').save(out, quality=92)
