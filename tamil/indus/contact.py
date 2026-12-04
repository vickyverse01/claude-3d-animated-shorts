# contact sheet of composed scenes: python3 contact.py s02,s03 out.jpg
import sys, json
from PIL import Image
ids = sys.argv[1].split(','); L = json.load(open('scenes/layers.json'))
tiles = []
for sid in ids:
    im = Image.open(f'scenes/{sid}.png').convert('RGBA')
    for n, k, p in L[sid]['layers']: im.alpha_composite(Image.open(f'scenes/{sid}_{n}.png').convert('RGBA'))
    tiles.append(im.convert('RGB').resize((736, 414)))
cols = 2; rows = (len(tiles) + 1) // 2
sheet = Image.new('RGB', (cols * 740, rows * 418), 'white')
for i, t in enumerate(tiles): sheet.paste(t, ((i % cols) * 740, (i // cols) * 418))
sheet.save(sys.argv[2], quality=85)
