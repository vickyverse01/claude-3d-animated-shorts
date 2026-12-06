# Procedural SFX + a light plucked music bed for storybook shorts (numpy only, no samples, no network). 2026-12-06.
# The references never go silent: a music bed sits under the voice and every action has a hit (~1 transient per 0.5 s).
#   python3 tools/sfx.py cues.json out.wav [duration]
# cues.json: {"bed": {"bpm": 112, "gain": 0.16, "key": "D"}, "cues": [["whoosh", 0.8], ["thud", 9.35, 1.0], ["pop", 4.5], ...]}
# kinds: whoosh, thud, pop, sparkle, slide, sizzle, boing, laugh, gasp, ding, scream
import json, sys, wave
import numpy as np

SR = 44100
rng = np.random.default_rng(7)
def t(d): return np.arange(int(d * SR)) / SR
def env(n, a=0.005, r=0.2):
    e = np.ones(n); na, nr = max(1, int(a * SR)), max(1, int(r * SR)); e[:na] = np.linspace(0, 1, na); e[-nr:] *= np.linspace(1, 0, nr) ** 2; return e
def lp(x, k=0.1):   # one-pole low-pass (k small = darker)
    y = np.empty_like(x); s = 0.0
    for i, v in enumerate(x): s += k * (v - s); y[i] = s
    return y
def bp_noise(d, f0, f1, q=0.15):   # swept band-ish noise: difference of two low-passes with a moving cutoff
    n = int(d * SR); x = rng.standard_normal(n); f = np.linspace(f0, f1, n); k = np.clip(2 * np.pi * f / SR, 0.001, 0.99)
    y1 = np.empty(n); y2 = np.empty(n); a = b = 0.0
    for i in range(n): a += k[i] * (x[i] - a); b += k[i] * q * (x[i] - b); y1[i] = a; y2[i] = b
    return y1 - y2

def whoosh(g=1.0, d=0.45): x = bp_noise(d, 300, 2400); return g * 0.9 * x / (np.abs(x).max() + 1e-9) * np.sin(np.linspace(0, np.pi, len(x))) ** 1.5
def thud(g=1.0):
    tt = t(0.5); f = 120 * np.exp(-tt * 9) + 45; body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 9)
    click = lp(rng.standard_normal(len(tt)), 0.25) * np.exp(-tt * 60); return g * (0.95 * body + 0.6 * click)
def pop(g=1.0):
    tt = t(0.12); f = 900 * np.exp(-tt * 30) + 300; return g * 0.6 * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 40)
def sparkle(g=1.0):
    out = np.zeros(int(0.6 * SR))
    for i, fr in enumerate([2093, 2637, 3136, 4186]):
        tt = t(0.4); s = np.sin(2 * np.pi * fr * tt) * np.exp(-tt * 9) * 0.25; o = int(i * 0.05 * SR); out[o:o + len(s)] += s
    return g * out
def slide(g=1.0, d=0.9): x = lp(rng.standard_normal(int(d * SR)), 0.05); return g * 1.6 * x * env(len(x), 0.05, 0.3)
def sizzle(g=1.0, d=1.2): x = rng.standard_normal(int(d * SR)); x = x - lp(x, 0.3); crack = (rng.random(len(x)) > 0.998) * rng.standard_normal(len(x)) * 3; return g * 0.25 * (x + crack) * env(len(x), 0.05, 0.4)
def boing(g=1.0):
    tt = t(0.6); f = 180 + 120 * np.sin(2 * np.pi * 9 * tt) * np.exp(-tt * 4); return g * 0.5 * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 4)
def ding(g=1.0): tt = t(1.0); return g * 0.35 * (np.sin(2 * np.pi * 1318 * tt) + 0.4 * np.sin(2 * np.pi * 2636 * tt)) * np.exp(-tt * 5)
def _voice(f0, d, vib=6, formants=(700, 1200), breath=0.15):
    tt = t(d); f = f0 * (1 + 0.03 * np.sin(2 * np.pi * vib * tt)); ph = 2 * np.pi * np.cumsum(f) / SR
    src = sum(np.sin(k * ph) / k for k in range(1, 14)) + breath * rng.standard_normal(len(tt)); y = 0
    for fm in formants: y = y + np.sin(2 * np.pi * fm * tt) * 0 + lp(src, 2 * np.pi * fm / SR)   # crude vowel colour
    return y
def laugh(g=1.0, d=2.0, voices=4):   # crowd laughter walla: several "ha-ha-ha" pulse trains
    out = np.zeros(int(d * SR))
    for v in range(voices):
        f0 = rng.uniform(140, 300); rate = rng.uniform(5.5, 7.5); x = _voice(f0, d)
        pulses = np.clip(np.sin(2 * np.pi * rate * t(d) + rng.uniform(0, 6)), 0, 1) ** 2
        out += x * pulses * env(len(x), 0.05, 0.5) * rng.uniform(0.5, 1)
    return g * 0.5 * out / (np.abs(out).max() + 1e-9)
def gasp(g=1.0): x = bp_noise(0.35, 900, 2500); return g * 0.6 * x / (np.abs(x).max() + 1e-9) * env(len(x), 0.08, 0.15)
def scream(g=1.0, d=0.9):
    tt = t(d); f = 520 + 160 * np.sin(np.pi * tt / d) + 15 * np.sin(2 * np.pi * 7 * tt); ph = 2 * np.pi * np.cumsum(f) / SR
    x = sum(np.sin(k * ph) / k for k in range(1, 8)) + 0.2 * rng.standard_normal(len(tt)); return g * 0.3 * x * env(len(tt), 0.05, 0.3)
KINDS = dict(whoosh=whoosh, thud=thud, pop=pop, sparkle=sparkle, slide=slide, sizzle=sizzle, boing=boing, ding=ding, laugh=laugh, gasp=gasp, scream=scream)

def pluck(f, d=0.6):   # Karplus-Strong lute-ish pluck
    n = int(SR / f); buf = rng.uniform(-1, 1, n); out = np.empty(int(d * SR))
    for i in range(len(out)): out[i] = buf[i % n]; buf[i % n] = 0.5 * (buf[i % n] + buf[(i + 1) % n]) * 0.996
    return out * env(len(out), 0.002, 0.2)
def bed(dur, bpm=112, key='D', gain=0.16):
    root = {'C': 130.81, 'D': 146.83, 'E': 164.81, 'F': 174.61, 'G': 196.0, 'A': 220.0}[key]
    scale = [0, 2, 3, 5, 7, 9, 10, 12]                   # dorian: a playful period feel
    prog = [[0, 4, 7], [5, 9, 12], [3, 7, 10], [4, 7, 11]]   # simple four-bar loop (scale degrees, approx)
    beat = 60 / bpm; out = np.zeros(int((dur + 2) * SR)); pat = [0, 2, 1, 2, 0, 2, 1, 2]
    for b in range(int(dur / beat * 2) + 1):          # eighth notes
        bar = (b // 8) % 4; ch = prog[bar]; deg = ch[pat[b % 8] % 3]; f = root * 2 ** ((deg if deg < 12 else deg) / 12)
        s = pluck(f * (2 if b % 8 in (2, 6) else 1), 0.5) * (1.0 if b % 2 == 0 else 0.7); o = int(b * beat / 2 * SR); out[o:o + len(s)] += s[:len(out) - o]
        if b % 8 == 0: s = pluck(root / 2 * 2 ** (ch[0] / 12), 1.4) * 1.2; out[o:o + len(s)] += s[:len(out) - o]
    out = out[:int(dur * SR)]; return gain * out / (np.abs(out).max() + 1e-9) * env(len(out), 0.3, 1.0)

def main():
    cfg = json.load(open(sys.argv[1])); dur = float(sys.argv[3]) if len(sys.argv) > 3 else max(c[1] for c in cfg['cues']) + 2
    mix = np.zeros(int(dur * SR))
    if cfg.get('bed'): b = bed(dur, **cfg['bed']); mix[:len(b)] += b
    for c in cfg['cues']:
        kind, at, g = c[0], c[1], (c[2] if len(c) > 2 else 1.0); x = KINDS[kind](g); o = int(at * SR)
        if o < len(mix): mix[o:o + len(x)] += x[:len(mix) - o]
    mix = np.tanh(mix * 1.1) * 0.9; st = (np.stack([mix, mix], 1) * 32767).astype(np.int16)
    with wave.open(sys.argv[2], 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(st.tobytes())
    print(sys.argv[2], f'{dur:.2f}s', len(cfg['cues']), 'cues')
if __name__ == '__main__': main()
