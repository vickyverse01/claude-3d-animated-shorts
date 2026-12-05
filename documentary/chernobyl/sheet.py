import sys, glob, os
from PIL import Image, ImageDraw, ImageFont
fs = sys.argv[2:]; cols = 4; tw, th = 480, 274
s = Image.new('RGB', (cols * tw, ((len(fs) + cols - 1) // cols) * th), 'white'); d = ImageDraw.Draw(s)
f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 20)
for i, p in enumerate(fs):
    x, y = (i % cols) * tw, (i // cols) * th; s.paste(Image.open(p).resize((tw - 4, th - 4)), (x, y))
    d.text((x + 6, y + 4), os.path.basename(p)[:-4], font=f, fill='yellow', stroke_width=2, stroke_fill='black')
s.save(sys.argv[1], quality=85)
