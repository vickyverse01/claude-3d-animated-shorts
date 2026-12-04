# Documentary-style 2.5D renderer (owner feedback Dec 2026: "not engaging, characters static, make it like documentary videos").
#  - several camera shots per scene with soft cuts (authored in the scene, or planned automatically from the character layers)
#  - depth parallax: every layer has a depth; when the camera pans, near layers slide more than the background
#  - characters walk (slide + step bob + arm-swing poses) or gesture (pose holds); blinking
#  - dust/embers in front of and behind the characters, film grade, grain, flicker, lower-third place/date titles
# Scenes are built at RS=2.3 into scenes_doc/ (SD=scenes_doc RS=2.3 python3 scenes.py ...), so close-ups up to ~2.2x stay sharp.
import os, sys, math, json, random, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
W, H, FPS = 1920, 1080, 30
SD = os.environ.get('SD', 'scenes_doc')
FONT_B = '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'
FONT_R = '/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf'

def ease(u): u = max(0.0, min(1.0, u)); return u * u * (3 - 2 * u)

def plan_shots(dur, layers, cw, ch, seed):
    """automatic coverage: wide push-in, then close/medium shots on the characters, ending on a wide pull-back"""
    rnd = random.Random(seed)
    foc = [l for l in layers if l.get('focus') and l.get('bbox')]
    shots = []
    n = max(2, int(round(dur / 4.6)))
    for k in range(n):
        if k == 0:
            shots.append((1.0, 1.1, (0.5, 0.5), (0.5 + rnd.uniform(-0.04, 0.04), 0.48)))
        elif k == n - 1 and n > 2:
            shots.append((1.35, 1.05, (0.5, 0.52), (0.5, 0.5)))
        elif foc:
            l = foc[(k - 1) % len(foc)]; x0, y0, x1, y1 = l['bbox']
            cx, cy = (x0 + x1) / 2 / cw, (y0 + 0.62 * (y1 - y0)) / ch
            hgt = (y1 - y0) / ch
            z = max(1.25, min(2.15, 0.78 / max(hgt, 0.2)))
            dx = rnd.choice([-1, 1]) * 0.05
            shots.append((z, z * 1.06, (cx - dx, cy), (cx + dx, cy - 0.015)))
        else:
            shots.append((1.3, 1.45, (0.3 + 0.4 * rnd.random(), 0.5), (0.5, 0.5)))
    each = dur / len(shots)
    return [(each, s) for s in shots]

def load_layers(sid, meta):
    out = []
    for m in meta:
        p = f'{SD}/{sid}_{m["name"]}.png'
        im = Image.open(p).convert('RGBA')
        frames = [im] + [Image.open(p.replace('.png', f'_p{k+1}.png')).convert('RGBA') for k in range(m.get('poses', 0))]
        bl = p.replace('.png', '_blink.png')
        blink = Image.open(bl).convert('RGBA') if os.path.exists(bl) else None
        bb = None
        for f in frames + ([blink] if blink else []):
            b = f.getbbox()
            if b: bb = b if bb is None else (min(bb[0], b[0]), min(bb[1], b[1]), max(bb[2], b[2]), max(bb[3], b[3]))
        bb = bb or (0, 0, 1, 1)
        out.append(dict(m, frames=[f.crop(bb) for f in frames], blink=blink.crop(bb) if blink else None, bbox=bb))
    return out

def layer_motion(l, t, dur, k):
    kind = l['kind']; ph = k * 1.3
    if kind.startswith('walk:'):
        ax, ay = map(float, kind[5:].split(','))
        u = t / dur
        step = abs(math.sin(math.pi * t / 0.42 + ph))
        pose = 1 + int(t / 0.42 + ph) % 2 if len(l['frames']) > 2 else 0
        return ax * u, ay * u - 7 * step, pose, 0.0
    if kind == 'gesture':
        cyc = (t + ph) % 3.2
        pose = 1 if cyc < 1.4 else (2 if cyc < 1.8 else 0)
        pose = min(pose, len(l['frames']) - 1)
        b = math.sin(2 * math.pi * t / 3.4 + ph)
        return 0, 0, pose, 0.012 * b
    if kind.startswith('slide:'):
        ax, ay = map(float, kind[6:].split(',')); u = ease(t / dur)
        return ax * u, ay * u, 0, 0.0
    if kind == 'bob':
        return 0, 6 * math.sin(2.2 * t + ph), 0, 0.0
    if kind == 'flicker':
        return 0, 0, 0, 0.05 * math.sin(17 * t + ph) + 0.03 * math.sin(29 * t)
    if kind == 'breathe':
        return 0, 0, 0, 0.012 * math.sin(2 * math.pi * t / 3.4 + ph)
    return 0, 0, 0, 0.0

def particles(cfg, seed):
    if not cfg: return []
    rnd = random.Random(seed); ps = []
    for i in range(cfg.get('n', 60)):
        front = rnd.random() < cfg.get('front', 0.35)
        p = dict(x=rnd.uniform(0, W), y=rnd.uniform(0, H), r=rnd.uniform(3, 7) if front else rnd.uniform(1.4, 3.2), front=front,
                 vx=rnd.uniform(-16, 16), vy=rnd.uniform(-12, 8), a=rnd.uniform(0.2, 0.6), ph=rnd.uniform(0, 6.3), depth=1.0 if front else 0.4)
        k = cfg['kind']
        if k == 'embers': p['vy'] = rnd.uniform(-70, -25)
        if k == 'ash': p['vy'] = rnd.uniform(15, 40)
        if k == 'rain': p.update(vy=rnd.uniform(800, 950), vx=-120, r=rnd.uniform(1.5, 3), a=rnd.uniform(0.25, 0.5))
        if k == 'mist': p.update(r=rnd.uniform(170, 340), vx=rnd.uniform(8, 22), vy=0, a=rnd.uniform(0.05, 0.12), y=rnd.uniform(H * cfg.get('y0', 0.5), H * cfg.get('y1', 0.9)))
        if k == 'dust': p['y'] = rnd.uniform(H * 0.25, H)
        ps.append(p)
    return ps

def draw_particles(img, ps, t, cfg, front, pan):
    if not ps: return
    col = tuple(int(cfg.get('col', '#ffd27a')[i:i + 2], 16) for i in (1, 3, 5))
    ov = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    for p in ps:
        if p['front'] != front: continue
        x = (p['x'] + p['vx'] * t + 18 * math.sin(0.6 * t + p['ph']) - pan[0] * p['depth'] * 0.6) % W
        y = (p['y'] + p['vy'] * t + 10 * math.sin(0.9 * t + p['ph']) - pan[1] * p['depth'] * 0.6) % H
        a = p['a'] * (0.6 + 0.4 * math.sin(1.7 * t + p['ph'])) if cfg['kind'] in ('spark', 'embers', 'dust') else p['a']
        r = p['r']
        if cfg['kind'] == 'rain': d.line([(x, y), (x - 10, y + 46)], fill=col + (int(255 * a),), width=max(1, int(r)))
        else: d.ellipse([x - r, y - r, x + r, y + r], fill=col + (int(255 * a),))
    if cfg['kind'] == 'mist': ov = ov.filter(ImageFilter.GaussianBlur(40))
    elif front: ov = ov.filter(ImageFilter.GaussianBlur(1.6))
    img.alpha_composite(ov)

_grain = [Image.fromarray(np.random.default_rng(s).normal(128, 22, (H // 2, W // 2)).clip(0, 255).astype('uint8')).resize((W, H)) for s in range(8)]
def film(img, t, i):
    # warm documentary grade, gentle exposure flicker, grain
    a = np.asarray(img).astype(np.float32)
    a = a * (1.0 + 0.012 * math.sin(7.3 * t) + 0.008 * math.sin(13.1 * t))
    a[..., 0] *= 1.03; a[..., 2] *= 0.95
    g = np.asarray(_grain[i % 8]).astype(np.float32) - 128
    a = a + g[..., None] * 0.16
    return Image.fromarray(a.clip(0, 255).astype('uint8'))

def lower_third(img, t, title, sub, t0=0.8, hold=4.2):
    u = t - t0
    if u < 0 or u > hold + 0.8: return
    a = min(1, u / 0.5) if u < hold else max(0, 1 - (u - hold) / 0.8)
    slide = (1 - ease(min(1, u / 0.6))) * -60
    ov = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    fb, fr = ImageFont.truetype(FONT_B, 62), ImageFont.truetype(FONT_R, 34)
    x, y = 110 + slide, H - 250
    wline = int(min(1, u / 0.7) * 520)
    d.rectangle([x - 30, y - 20, x + 640, y + 140], fill=(0, 0, 0, int(110 * a)))
    d.rectangle([x, y + 76, x + wline, y + 80], fill=(201, 154, 46, int(255 * a)))
    d.text((x, y - 2), title, font=fb, fill=(255, 232, 170, int(255 * a)))
    if sub: d.text((x, y + 92), sub, font=fr, fill=(246, 231, 200, int(255 * a)))
    img.alpha_composite(ov)

def chapter_title(img, t, text, t0=0.6, hold=3.2):
    """small chapter label top-left (replaces the big caption band)"""
    u = t - t0
    if not text or u < 0 or u > hold + 0.7: return
    a = min(1, u / 0.5) if u < hold else max(0, 1 - (u - hold) / 0.7)
    ov = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    f = ImageFont.truetype(FONT_B, 40)
    d.rectangle([70, 64, 78, 120], fill=(201, 154, 46, int(255 * a)))
    d.text((98, 66), text.upper(), font=f, fill=(255, 240, 210, int(240 * a)))
    img.alpha_composite(ov)

def frame_at(B, layers, ps, cfg, shot, su, t, dur, rnd_blinks, meta):
    cw, ch = B.size
    z0, z1, c0, c1 = shot
    z = z0 + (z1 - z0) * ease(su); cx = c0[0] + (c1[0] - c0[0]) * ease(su); cy = c0[1] + (c1[1] - c0[1]) * ease(su)
    cx += 0.0022 * math.sin(0.7 * t) / z; cy += 0.0016 * math.sin(0.93 * t + 1.0) / z     # gentle handheld drift
    vw, vh = cw / z, ch / z
    x0 = min(max(cx * cw - vw / 2, 0), cw - vw); y0 = min(max(cy * ch - vh / 2, 0), ch - vh)
    sc = W / vw
    pan = ((x0 + vw / 2 - cw / 2) * sc / z, (y0 + vh / 2 - ch / 2) * sc / z)   # screen-space pan from the centre, for parallax
    img = B.resize((W, H), Image.BILINEAR, box=(x0, y0, x0 + vw, y0 + vh)).convert('RGBA')
    draw_particles(img, ps, t, cfg, False, pan)
    K = cw / 1920.0
    for k, l in enumerate(layers):
        dx, dy, pose, br = layer_motion(l, t, dur, k)
        blinking = l['blink'] is not None and any(0 <= t - b < 0.13 for b in rnd_blinks[k])
        spr = l['blink'] if blinking and pose == 0 else l['frames'][pose]
        bx0, by0 = l['bbox'][:2]
        par = l.get('depth', 0.5) * 0.35
        # layer position in canvas px (+ motion in 1920 units) minus parallax, then to screen
        px = (bx0 + dx * K - x0) * sc - pan[0] * par
        py = (by0 + dy * K - y0) * sc - pan[1] * par
        w, h = spr.size; sw, sh = w * sc, h * sc * (1 + br)
        if px > W or py > H or px + sw < 0 or py + sh < 0: continue
        # crop the sprite to the visible part before resizing (fast close-ups)
        vx0 = max(0, -px) / sc; vy0 = max(0, -py) / (sc * (1 + br)); vx1 = min(w, (W - px) / sc); vy1 = min(h, (H - py) / (sc * (1 + br)))
        if vx1 <= vx0 or vy1 <= vy0: continue
        part = spr.crop((int(vx0), int(vy0), int(math.ceil(vx1)), int(math.ceil(vy1))))
        tw, th = max(1, int(round(part.size[0] * sc))), max(1, int(round(part.size[1] * sc * (1 + br))))
        part = part.resize((tw, th), Image.BILINEAR)
        ox = int(round(px + int(vx0) * sc)); oy = int(round(py + int(vy0) * sc * (1 + br) - h * sc * br))
        img.alpha_composite(part, (max(0, ox), max(0, oy)), (max(0, -ox), max(0, -oy)))
    draw_particles(img, ps, t, cfg, True, pan)
    return img

def render(sid, dur, meta, caption=None, out_dir='out_doc', clip=None, fade_in=0.4, fade_out=0.4, lower=None):
    B = Image.open(f'{SD}/{sid}.png').convert('RGB')
    layers = load_layers(sid, meta['layers2'])
    shots = meta.get('shots') or plan_shots(dur, layers, *B.size, seed=sid)
    tot = sum(s[0] for s in shots); shots = [(d * dur / tot, s) for d, s in shots]       # stretch to the scene length
    starts = np.cumsum([0] + [d for d, _ in shots])
    cfg = meta.get('particles') or {}; ps = particles(cfg, sid)
    rnd = random.Random(sid); blinks = []
    for _ in layers:
        t, bt = rnd.uniform(0.8, 2.5), []
        while t < dur: bt.append(t); t += rnd.uniform(2.6, 4.2)
        blinks.append(bt)
    lower = lower or meta.get('lower')
    os.makedirs(out_dir, exist_ok=True); tmp = f'{out_dir}/{sid}.tmp.mp4'
    ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                           '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', tmp], stdin=subprocess.PIPE)
    n = int(round((clip or dur) * FPS)); XF = 0.3
    for i in range(n):
        t = i / FPS
        k = min(len(shots) - 1, int(np.searchsorted(starts, t, side='right') - 1))
        su = (t - starts[k]) / shots[k][0]
        img = frame_at(B, layers, ps, cfg, shots[k][1], su, t, dur, blinks, meta)
        if k > 0 and t - starts[k] < XF:          # soft cut: dissolve from the previous shot
            prev = frame_at(B, layers, ps, cfg, shots[k - 1][1], (t - starts[k - 1]) / shots[k - 1][0], t, dur, blinks, meta)
            img = Image.blend(prev, img, (t - starts[k]) / XF)
        if lower: lower_third(img, t, *lower)
        elif caption: chapter_title(img, t, caption)
        out = film(img.convert('RGB'), t, i)
        end = clip or dur
        f = min(1, t / fade_in if fade_in else 1, (end - t) / fade_out if fade_out else 1)
        if f < 1: out = Image.blend(Image.new('RGB', (W, H)), out, max(0, f))
        ff.stdin.write(out.tobytes())
    ff.stdin.close(); assert ff.wait() == 0
    os.replace(tmp, f'{out_dir}/{sid}.mp4')
