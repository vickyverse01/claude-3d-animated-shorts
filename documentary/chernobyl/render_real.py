# Realistic documentary renderer (owner, Dec 2026: "make it like a realistic documentary video").
# Each shot is a photoreal still (RealVisXL V4 Lightning, openrail++, made by gen_real.py) turned into a moving "3D photo":
#   depth map (Depth-Anything-V2-Small, Apache-2.0) -> per-pixel parallax while the camera dollies / pans, so near things move more than far ones.
# On top: slow push/pull, soft cuts between shots, drifting dust, warm grade, film grain, gentle exposure flicker, lower-third titles.
#   from render_real import render_shots; render_shots('out.mp4', [dict(img=..., depth=..., dur=3.5, z=(1.0, 1.12), c0=(.5,.5), c1=(.5,.48), par=0.06)], lower=('MOHENJO-DARO', 'c. 2500 BCE'))
import os, math, random, subprocess
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter
W, H, FPS = 1920, 1080, 30
FONT_B = '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'
FONT_R = '/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf'

def ease(u): u = max(0.0, min(1.0, u)); return u * u * (3 - 2 * u)

MOVES = {'in': dict(z=(1.0, 1.24), c0=(0.5, 0.5), c1=(0.5, 0.46)), 'out': dict(z=(1.26, 1.0), c0=(0.5, 0.46), c1=(0.5, 0.5)),   # v2: bolder moves
         'L': dict(z=(1.25, 1.3), c0=(0.6, 0.5), c1=(0.4, 0.5)), 'R': dict(z=(1.25, 1.3), c0=(0.4, 0.5), c1=(0.6, 0.5)),
         'up': dict(z=(1.28, 1.32), c0=(0.5, 0.6), c1=(0.5, 0.4)), 'dn': dict(z=(1.28, 1.32), c0=(0.5, 0.4), c1=(0.5, 0.6))}
def apply_move(s):
    mv = s.get('mv')
    if mv == 'det':
        c = s['c']; s.setdefault('z', (1.55, 1.7)); s.setdefault('c0', (c[0] - 0.015, c[1])); s.setdefault('c1', (c[0] + 0.015, c[1] - 0.01))
    elif mv in MOVES:
        for k, v in MOVES[mv].items(): s.setdefault(k, v)
    return s

def load_shot(s):
    if 'map' in s or s.get('black'): return dict(s)
    s = apply_move(dict(s))
    im = cv2.cvtColor(cv2.imread(s['img']), cv2.COLOR_BGR2RGB).astype(np.float32)
    h0, w0 = im.shape[:2]
    S = 2.0 if w0 < 1700 else 1.0                              # upscale once so close framings stay sharp (v2 stills are already 2016 px)
    im = cv2.resize(im, (int(w0 * S), int(h0 * S)), interpolation=cv2.INTER_LANCZOS4)
    d = np.asarray(Image.open(s['depth']).convert('L')).astype(np.float32) / 255.0
    d = cv2.resize(d, (im.shape[1], im.shape[0]), interpolation=cv2.INTER_CUBIC)
    d = cv2.GaussianBlur(d, (0, 0), 6)                         # soft depth edges = fewer tearing artefacts
    return dict(s, im=im, d=d)

def shot_frame(sh, u):
    """u in 0..1 through the shot -> RGB float frame"""
    if sh.get('black'): return np.zeros((H, W, 3), np.float32)
    if 'map' in sh:
        from maps import map_frame
        return map_frame(sh['map'], u, sh['dur'])
    im, d = sh['im'], sh['d']; ih, iw = d.shape
    z0, z1 = sh.get('z', (1.0, 1.1)); c0, c1 = sh.get('c0', (0.5, 0.5)), sh.get('c1', (0.5, 0.5))
    e = ease(u)
    z = z0 + (z1 - z0) * e; cx = c0[0] + (c1[0] - c0[0]) * e; cy = c0[1] + (c1[1] - c0[1]) * e
    t = sh.get('t0', 0) + u * sh['dur']
    cx += 0.0018 * math.sin(0.7 * t) / z; cy += 0.0014 * math.sin(0.93 * t + 1) / z          # handheld drift
    z *= 1.04                                                   # margin so drift / parallax never shows the border
    hw = 0.5 / z; hh = 0.5 * H * iw / (W * z) / ih
    cx = min(max(cx, hw), 1 - hw); cy = min(max(cy, hh), 1 - hh)
    # base framing: fit the image width to the frame at z=1 (images are 16:9-ish)
    base = iw / W
    vw = W * base / z
    par = sh.get('par', 0.075)
    # camera translation relative to the shot start drives parallax (near pixels shift more)
    mx = (cx - c0[0]) * iw; my = (cy - c0[1]) * ih
    dz = (z / (z0 * 1.04) - 1.0)                                         # dolly in: near things grow faster
    xs, ys = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))
    sx = cx * iw + (xs - W / 2) * vw / W
    sy = cy * ih + (ys - H / 2) * vw / W
    dd = cv2.remap(d, sx, sy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    k = (dd - 0.5)
    sx2 = sx - k * (mx * par * 6) - (sx - cx * iw) * k * dz * par * 6
    sy2 = sy - k * (my * par * 6) - (sy - cy * ih) * k * dz * par * 6
    return cv2.remap(im, sx2, sy2, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)

def particles(n, seed, col=(255, 226, 168)):
    rnd = random.Random(seed)
    return [dict(x=rnd.uniform(0, W), y=rnd.uniform(H * 0.2, H), r=rnd.uniform(1.2, 4.5), vx=rnd.uniform(-14, 14), vy=rnd.uniform(-10, 6),
                 a=rnd.uniform(0.15, 0.5), ph=rnd.uniform(0, 6.3)) for _ in range(n)], col

def embers(n, seed):
    rnd = random.Random(seed)
    return [dict(x=rnd.uniform(0, W), y=rnd.uniform(0, H), r=rnd.uniform(1.0, 3.6), vx=rnd.uniform(-30, 30), vy=rnd.uniform(-140, -50),
                 a=rnd.uniform(0.5, 1.0), ph=rnd.uniform(0, 6.3)) for _ in range(n)]

def draw_embers(img, E, t):
    """glowing orange sparks rising and drifting (v2: moving fire on fire scenes)"""
    ov = Image.new('RGBA', (W, H), (0, 0, 0, 0)); dr = ImageDraw.Draw(ov)
    for p in E:
        x = (p['x'] + p['vx'] * t + 40 * math.sin(1.3 * t + p['ph'])) % W; y = (p['y'] + p['vy'] * t) % H
        a = p['a'] * (0.55 + 0.45 * math.sin(9 * t + p['ph'])); r = p['r']
        dr.ellipse([x - r * 2.6, y - r * 2.6, x + r * 2.6, y + r * 2.6], fill=(255, 120, 30, int(70 * a)))
        dr.ellipse([x - r, y - r, x + r, y + r], fill=(255, 214, 140, int(255 * a)))
    img.alpha_composite(ov.filter(ImageFilter.GaussianBlur(1.0)))

def draw_particles(img, P, t):
    ps, col = P
    ov = Image.new('RGBA', (W, H), (0, 0, 0, 0)); dr = ImageDraw.Draw(ov)
    for p in ps:
        x = (p['x'] + p['vx'] * t + 18 * math.sin(0.6 * t + p['ph'])) % W; y = (p['y'] + p['vy'] * t + 10 * math.sin(0.9 * t + p['ph'])) % H
        a = p['a'] * (0.6 + 0.4 * math.sin(1.7 * t + p['ph']))
        dr.ellipse([x - p['r'], y - p['r'], x + p['r'], y + p['r']], fill=col + (int(255 * a),))
    ov = ov.filter(ImageFilter.GaussianBlur(1.2))
    img.alpha_composite(ov)

_rng = np.random.default_rng(3)
_grain = [cv2.resize(_rng.normal(0, 1, (H // 2, W // 2)).astype(np.float32), (W, H)) for _ in range(8)]
_vig = None
def grade(a, t, i):
    global _vig
    if _vig is None:
        ys, xs = np.mgrid[0:H, 0:W].astype(np.float32)
        r = np.sqrt(((xs - W / 2) / (W / 2)) ** 2 + ((ys - H / 2) / (H / 2)) ** 2)
        _vig = (1 - 0.32 * np.clip(r - 0.45, 0, 1) ** 1.4)[..., None]
    a = a * (1.0 + 0.012 * math.sin(7.3 * t) + 0.008 * math.sin(13.1 * t))
    a = a * _vig
    m = a.mean(axis=2, keepdims=True); a = m + (a - m) * 1.16     # vibrant, rich colour (owner, Dec 2026: Chernobyl)
    a = 128 + (a - 128) * 1.06
    a = a + _grain[i % 8][..., None] * 5.5
    return np.clip(a, 0, 255).astype(np.uint8)

def lower_third(img, t, title, sub, t0=0.8, hold=4.2):
    u = t - t0
    if u < 0 or u > hold + 0.8: return
    a = min(1, u / 0.5) if u < hold else max(0, 1 - (u - hold) / 0.8)
    slide = (1 - ease(min(1, u / 0.6))) * -60
    ov = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    fb, fr = ImageFont.truetype(FONT_B, 60), ImageFont.truetype(FONT_R, 34)
    x, y = 110 + slide, H - 250
    tw = max(d.textlength(title, font=fb), d.textlength(sub or '', font=fr))
    d.rounded_rectangle([x - 34, y - 22, x + max(560, tw) + 40, y + 146], 10, fill=(14, 11, 9, int(215 * a)))   # dark heading panel (owner, Dec 2026)
    d.rectangle([x - 34, y - 22, x - 26, y + 146], fill=(201, 154, 46, int(255 * a)))
    d.rectangle([x, y + 76, x + int(min(1, u / 0.7) * 540), y + 80], fill=(201, 154, 46, int(255 * a)))
    d.text((x, y - 2), title, font=fb, fill=(255, 236, 190, int(255 * a)))
    if sub: d.text((x, y + 92), sub, font=fr, fill=(240, 232, 214, int(255 * a)))
    img.alpha_composite(ov)

def heading_panel(d, text, a, x=64, y=56, size=40):
    """Chapter / map heading on a dark panel with a gold bar (owner, Dec 2026: headings in a dark colour)."""
    f = ImageFont.truetype(FONT_B, size); tw = d.textlength(text, font=f)
    d.rounded_rectangle([x, y, x + tw + 64, y + size + 34], 8, fill=(14, 11, 9, int(215 * a)))
    d.rectangle([x, y, x + 8, y + size + 34], fill=(201, 154, 46, int(255 * a)))
    d.text((x + 34, y + 12), text, font=f, fill=(255, 238, 200, int(255 * a)))

def chapter_title(img, t, text, t0=0.6, hold=3.2):
    u = t - t0
    if not text or u < 0 or u > hold + 0.7: return
    a = min(1, u / 0.5) if u < hold else max(0, 1 - (u - hold) / 0.7)
    ov = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    heading_panel(d, text.upper(), a)
    img.alpha_composite(ov)

def title_card(img, t, title, sub, t0=0.5, dur=8.0):
    u = t - t0
    if u < 0: return
    a = min(1, u / 1.0) * max(0, min(1, (dur - 0.4 - t) / 0.9))
    fb = ImageFont.truetype(FONT_B, 96 if len(title) < 18 else 80); fr = ImageFont.truetype(FONT_R, 42)
    sh = Image.new('RGBA', img.size, (0, 0, 0, 0)); ds = ImageDraw.Draw(sh)
    tw = ds.textlength(title, font=fb); y = H // 2 - 100; sw = ds.textlength(sub, font=fr) if sub else 0
    ds.rectangle([W / 2 - max(tw, sw) / 2 - 60, y - 30, W / 2 + max(tw, sw) / 2 + 60, y + 215], fill=(0, 0, 0, int(110 * a)))
    ds.text(((W - tw) / 2 + 3, y + 4), title, font=fb, fill=(0, 0, 0, int(230 * a)))
    if sub: ds.text(((W - sw) / 2 + 2, y + 157), sub, font=fr, fill=(0, 0, 0, int(230 * a)))
    img.alpha_composite(sh.filter(ImageFilter.GaussianBlur(14)))
    ov = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    d.text(((W - tw) / 2, y), title, font=fb, fill=(255, 236, 190, int(255 * a)))
    lw = int(min(1, u / 1.2) * 520); d.rectangle([W // 2 - lw // 2, y + 132, W // 2 + lw // 2, y + 135], fill=(201, 154, 46, int(255 * a)))
    if sub: d.text(((W - sw) / 2, y + 155), sub, font=fr, fill=(248, 240, 222, int(250 * a)))
    img.alpha_composite(ov)

def text_card(img, t, line1, line2, dur):
    """plain cream text on black (cold-open timestamp, memorial line)"""
    a = max(0.0, min(1, (t - 0.4) / 0.8, (dur - 0.5 - t) / 0.8))
    if a <= 0: return
    d = ImageDraw.Draw(img); f1 = ImageFont.truetype(FONT_B, 64); f2 = ImageFont.truetype(FONT_R, 46)
    w1 = d.textlength(line1, font=f1); w2 = d.textlength(line2, font=f2)
    d.text(((W - w1) / 2, H / 2 - 80), line1, font=f1, fill=(255, 238, 200, int(255 * a)))
    a2 = max(0.0, min(1, (t - 1.4) / 0.8, (dur - 0.5 - t) / 0.8))
    d.text(((W - w2) / 2, H / 2 + 20), line2, font=f2, fill=(236, 226, 206, int(255 * a2)))

def render_shots(out, shots, lower=None, chapter=None, dust=90, seed='x', fade_in=0.6, fade_out=0.6, XF=0.45):
    shots = [load_shot(s) for s in shots]
    t0 = 0.0
    for s in shots: s['t0'] = t0; t0 += s['dur']
    dur = t0; P = particles(dust, seed); E = embers(110, str(seed) + 'e')
    ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                           '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', out + '.tmp.mp4'], stdin=subprocess.PIPE)
    n = int(round(dur * FPS))
    for i in range(n):
        t = i / FPS
        k = max(j for j, s in enumerate(shots) if s['t0'] <= t + 1e-6)
        s = shots[k]; a = shot_frame(s, (t - s['t0']) / s['dur'])
        if k > 0 and t - s['t0'] < XF:
            p = shots[k - 1]; b = shot_frame(p, min(1.0, (t - p['t0']) / p['dur']))
            w = ease((t - s['t0']) / XF); a = a * w + b * (1 - w)
        img = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert('RGBA')
        if s.get('fx') == 'embers': draw_embers(img, E, t)
        elif dust and 'map' not in s and not s.get('black'): draw_particles(img, P, t)
        if lower: lower_third(img, t, *lower)
        elif chapter and 'map' not in shots[0]: chapter_title(img, t, chapter)
        elif chapter: chapter_title(img, t, chapter, t0=0.6 + shots[0]['dur'])
        for q in shots:
            if q.get('lower'): lower_third(img, t, *q['lower'], t0=q['t0'] + 0.5, hold=3.2)
            if q.get('title'): title_card(img, t - q['t0'], *q['title'], dur=q['dur'])
            if q.get('card'): text_card(img, t - q['t0'], *q['card'], dur=q['dur'])
        fr = np.asarray(img.convert('RGB')).astype(np.float32)
        if s.get('fx') == 'embers': fr = fr * (1.0 + 0.035 * math.sin(11 * t) + 0.025 * math.sin(17.3 * t + 1))   # firelight flicker
        fr = grade(fr, t, i)
        f = min(1, t / fade_in if fade_in else 1, (dur - t) / fade_out if fade_out else 1)
        if f < 1: fr = (fr * max(0, f)).astype(np.uint8)
        ff.stdin.write(fr.tobytes())
    ff.stdin.close(); assert ff.wait() == 0
    os.replace(out + '.tmp.mp4', out)
