# Layered scene renderer: background + moving character layers + camera move + Tamil caption.
import sys, os, math, json, subprocess, random
from PIL import Image
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../.claude/skills/tamil-mythology-video/scripts'))
from render import caption_png, ease
W, H, FPS, K = 1920, 1080, 30, 1.15
def clamp(x): return max(0.0, min(1.0, x))
def motion(kind, t, d, k):
    ph = k * 1.7
    if kind == 'breathe':
        b = math.sin(2 * math.pi * t / 3.4 + ph)
        return 0, 0, 1 - 0.004 * b, 1 + 0.012 * b
    if kind == 'fly':
        return 70 * t, 10 * math.sin(2.6 * t + ph), 1, 1
    if kind == 'walk':
        u = ease(clamp(t / (0.55 * d)))
        step = abs(math.sin(math.pi * t * 1.4)) if u < 0.999 else 0
        return 110 * u, -5 * step, 1, 1 + 0.004 * math.sin(2 * math.pi * t / 3.4)
    if kind == 'garland':
        dx, dy, _, _ = motion('walk', t, d, k)
        v = ease(clamp((t - 0.58 * d) / (0.14 * d)))
        return dx + 215 * v, dy + 92 * v, 1, 1
    if kind == 'bob':
        return 0, 6 * math.sin(2.2 * t + ph), 1, 1
    if kind == 'flicker':
        return 0, 0, 1 + 0.04 * math.sin(17 * t + ph) + 0.03 * math.sin(29 * t), 1 + 0.09 * math.sin(13 * t + ph) + 0.05 * math.sin(31 * t)
    if kind == 'still':
        return 0, 0, 1, 1
    if kind.startswith('slide:'):
        ax, ay = map(float, kind[6:].split(','))
        u = ease(clamp(t / d))
        return ax * u, ay * u, 1, 1
    raise ValueError(kind)

def render(sid, dur, kb, layers, caption=None, fade_in=0.5, fade_out=0.5, out_dir='out', blink=True):
    B = Image.open(f'scenes/{sid}.png').convert('RGBA'); sw, sh = B.size
    L = []
    for k, (name, kind, pivot) in enumerate(layers):
        im = Image.open(f'scenes/{sid}_{name}.png').convert('RGBA')
        bb = im.getbbox() or (0, 0, 1, 1)
        spr = im.crop(bb)
        bl = f'scenes/{sid}_{name}_blink.png'
        bspr = Image.open(bl).convert('RGBA').crop(bb) if os.path.exists(bl) and blink else None
        L.append((spr, bspr, bb, kind, (pivot[0] * K, pivot[1] * K), k))
    cap = caption_png(caption, f'scenes/{sid}_cap.png') if caption else None
    os.makedirs(out_dir, exist_ok=True)
    tmp = f'{out_dir}/{sid}.tmp.mp4'
    ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                           '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', tmp], stdin=subprocess.PIPE)
    n = int(round(dur * FPS)); z0, z1, c0, c1 = kb
    rnd = random.Random(sid)
    blinks = {}
    for k in range(len(L)):
        t, bt = rnd.uniform(0.8, 2.5), []
        while t < dur: bt.append(t); t += rnd.uniform(2.6, 4.2)
        blinks[k] = bt
    for i in range(n):
        t = i / FPS; u = ease(i / max(1, n - 1))
        fr = B.copy()
        for spr, bspr, bb, kind, (px, py), k in L:
            dx, dy, sx, sy = motion(kind, t, dur, k)
            use = bspr if bspr is not None and any(0 <= t - b < 0.13 for b in blinks[k]) else spr
            w, h = use.size
            if abs(sx - 1) > 1e-4 or abs(sy - 1) > 1e-4:
                nw, nh = max(1, round(w * sx)), max(1, round(h * sy))
                img = use.resize((nw, nh), Image.BICUBIC)
                x0 = px + (bb[0] - px) * sx; y0 = py + (bb[1] - py) * sy
            else:
                img = use; x0, y0 = bb[0], bb[1]
            fr.alpha_composite(img, (int(round(x0 + dx * K)), int(round(y0 + dy * K)))) if 0 <= x0 + dx * K and 0 <= y0 + dy * K else fr.paste(img, (int(round(x0 + dx * K)), int(round(y0 + dy * K))), img)
        z = z0 + (z1 - z0) * u; cx = c0[0] + (c1[0] - c0[0]) * u; cy = c0[1] + (c1[1] - c0[1]) * u
        ww, hh = sw / z, sh / z
        x0 = min(max(cx * sw - ww / 2, 0), sw - ww); y0 = min(max(cy * sh - hh / 2, 0), sh - hh)
        out = fr.convert('RGB').resize((W, H), Image.BICUBIC, box=(x0, y0, x0 + ww, y0 + hh))
        if cap:
            a = min(1, max(0, (t - 0.6) / 0.5))
            if a > 0:
                m = cap.getchannel('A').point(lambda v: int(v * a)); out.paste(cap.convert('RGB'), (0, H - 200), m)
        f = min(1, (t / fade_in) if fade_in else 1, ((dur - t) / fade_out) if fade_out else 1)
        if f < 1: out = Image.blend(Image.new('RGB', (W, H)), out, max(0, f))
        ff.stdin.write(out.tobytes())
    ff.stdin.close(); assert ff.wait() == 0
    os.replace(tmp, f'{out_dir}/{sid}.mp4')
