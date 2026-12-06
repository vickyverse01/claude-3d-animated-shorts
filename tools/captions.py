# Word-by-word captions + cards as one transparent overlay (this ffmpeg has no drawtext). Run in the work dir with
#   ~/.local/share/unmark-venv/bin/python captions.py
# env: CAP_Y (0-1), CAP_SIZE (px, default 122), CAP_STROKE (px), CAP_SHADOW=1 (soft drop shadow)
# cards.json: [{"text","from":"<line id>"|seconds,"plus":0,"to":"<line id>"|"end"|seconds,"toPlus":0,"y":0.16,"size":104,"color":"#ffd400"}]
# The last line (the follow line) gets no word captions when cards.json has a card starting on it.
import json, os, subprocess
from PIL import Image, ImageDraw, ImageFont, ImageFilter
T = json.load(open('timing.json')); L = T['lines']; DUR = T['duration']
W, H = 1080, 1920; FONT = os.environ.get('FONT', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'engine', 'film', 'Inter-Black.otf'))
if not os.path.exists(FONT) or os.path.getsize(FONT) < 10000:   # fetch-assets failed (proxy) → a system Inter Black if there is one
    FONT = next((f for f in ['/usr/share/fonts/opentype/inter/Inter-Black.otf', '/Library/Fonts/Inter-Black.otf', os.path.expanduser('~/Library/Fonts/Inter-Black.otf')] if os.path.exists(f)), FONT)
cards = json.load(open('cards.json')) if os.path.exists('cards.json') else []
at = {l['id']: l['start'] for l in L}
def tm(v, plus=0): return (DUR if v == 'end' else at[v] if isinstance(v, str) else float(v)) + (plus or 0)
rgb = lambda c: tuple(int(c.lstrip('#')[i:i + 2], 16) for i in (0, 2, 4)) if isinstance(c, str) else tuple(c)
words = [w for l in L for w in l['words']]
items = []
for i, w in enumerate(words):
    t0 = w['t']; t1 = min(words[i + 1]['t'] if i + 1 < len(words) else t0 + 0.8, t0 + 1.2)
    # storybook default (2026-12-06, references/STYLE-STUDY-2026-12.md): small heavy words at y 0.70 that pop in (1.12 → 1.06 → 1.0
    # over two frames). The old big centre captions: CAP_Y=0.56 CAP_SIZE=122 CAP_POP=0
    y, size, txt = float(os.environ.get('CAP_Y', 0.70)), int(os.environ.get('CAP_SIZE', 66)), w['w'].strip('"“”')
    if os.environ.get('CAP_POP', '1') != '0' and t1 - t0 > 0.1:
        items += [(t0, t0 + 1 / 30, txt, y, round(size * 1.12), (255, 255, 255)), (t0 + 1 / 30, t0 + 2 / 30, txt, y, round(size * 1.06), (255, 255, 255))]; t0 += 2 / 30
    items.append((t0, t1, txt, y, size, (255, 255, 255)))
for c in cards:
    items.append((tm(c['from'], c.get('plus')), tm(c.get('to', 'end'), c.get('toPlus')), c['text'], c.get('y', 0.16), c.get('size', 104), rgb(c.get('color', '#ffd400'))))
cuts = sorted({0.0, DUR, *[round(x, 4) for it in items for x in it[:2] if x < DUR]})
os.makedirs('cap', exist_ok=True); lines = []; cache = {}
for a, b in zip(cuts, cuts[1:]):
    m = (a + b) / 2; act = tuple(it for it in items if it[0] <= m < it[1])
    if act not in cache:
        im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
        for _, _, txt, y, size, fill in act:
            f = ImageFont.truetype(FONT, size)
            while d.textlength(txt, font=f) > W - 120: size -= 4; f = ImageFont.truetype(FONT, size)
            sw = int(os.environ.get('CAP_STROKE', 0)) or max(6, size // 10)
            if os.environ.get('CAP_SHADOW', '1') != '0':
                sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(sh).text((W / 2, H * y + 4), txt, font=f, fill=(0, 0, 0, 140), anchor='mm', stroke_width=sw, stroke_fill=(0, 0, 0, 140))
                im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(7))); d = ImageDraw.Draw(im)   # soft drop shadow like the references
            d.text((W / 2, H * y), txt, font=f, fill=fill, anchor='mm', stroke_width=sw, stroke_fill=(0, 0, 0))
        p = f'cap/s{len(cache):03d}.png'; im.save(p); cache[act] = p
    lines += [f"file '{os.path.basename(cache[act])}'", f'duration {b - a:.3f}']
lines.append(f"file '{os.path.basename(cache[act])}'")
open('cap/list.txt', 'w').write('\n'.join(lines) + '\n')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', 'cap/list.txt', '-vf', 'fps=30,format=rgba', '-c:v', 'png', '-t', f'{DUR:.3f}', 'cap/overlay.mov'], check=True)
print('cap/overlay.mov', len(cache), 'pictures')
