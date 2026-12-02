# Episode thumbnail: python3 tools/covid_thumb.py frame.png out.jpg EP "TITLE LINE 1" "TITLE LINE 2" "PLACE · DATE"  (use a frame from out/covid/epNN-video.mp4, which has no captions)
import sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
src, out, ep, l1, l2, bottom = sys.argv[1:7]
F = '/home/user/claude-3d-animated-shorts/engine/film/Anton.ttf'
im = Image.open(src).convert('RGB').resize((1080, 1920), Image.LANCZOS)
# darken top and bottom for text
ov = Image.new('L', (1080, 1920), 0); d = ImageDraw.Draw(ov)
for y in range(1920):
    a = max(0, 1 - y / 760) * 200 if y < 760 else max(0, (y - 1450) / 470) * 220
    d.line([(0, y), (1080, y)], fill=int(a))
im = Image.composite(Image.new('RGB', im.size, (10, 12, 20)), im, ov)
d = ImageDraw.Draw(im)
def text(s, y, size, col, maxw=1000):
    f = ImageFont.truetype(F, size)
    while d.textlength(s, font=f) > maxw: size -= 4; f = ImageFont.truetype(F, size)
    w = d.textlength(s, font=f); d.text(((1080 - w) / 2, y), s, font=f, fill=col, stroke_width=max(6, size // 14), stroke_fill=(0, 0, 0))
text('THE YEAR THE WORLD STOPPED', 60, 96, (255, 255, 255))
text(f'EPISODE {ep}', 170, 80, (255, 212, 0))
text(l1, 270, 190, (255, 255, 255))
text(l2, 470, 190, (255, 74, 58))
text(bottom, 1640, 120, (255, 212, 0))
text('THE COVID-19 STORY', 1790, 84, (255, 255, 255))
im.save(out, quality=92)
