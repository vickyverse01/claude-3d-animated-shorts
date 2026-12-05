# Original synthesized sound design for the Chernobyl documentary (no samples, no third-party music: monetization safe).
#   python3 sfx.py -> voice_adam/sfx.wav (48 kHz stereo, same length as narration.wav)
# Low drone bed, Geiger clicks (cold open, end), heartbeat pulse (Act 3), two explosion booms, soft string-like pad (epilogue).
import json, numpy as np, soundfile as sf
from render_real_all import sentence_starts
SR = 48000
T = json.load(open('timing_voice_adam.json')); END = max(v['start'] + v['dur'] for v in T.values())
n = int(END * SR); L = np.zeros(n); R = np.zeros(n); rng = np.random.default_rng(7)
t = np.arange(n) / SR
def st(sid): return T[sid]['start']
def en(sid): return T[sid]['start'] + T[sid]['dur']
def env(points):  # piecewise-linear envelope [(time, gain)]
    xs, ys = zip(*points); return np.interp(t, xs, ys)
def lp(x, a):  # one-pole low-pass
    from scipy.signal import lfilter
    return lfilter([1 - a], [1, -a], x)
def add(x, at, g=1.0, pan=0.0):
    i = int(at * SR); x = x[: max(0, n - i)]; L[i:i + len(x)] += x * g * (1 - pan) ; R[i:i + len(x)] += x * g * (1 + pan)
# 1. drone bed: detuned low sines + filtered noise, swelling in Act 3, gone for the memorial card
dr = sum(np.sin(2 * np.pi * f * t + p) * a for f, p, a in [(55, 0, 1), (55.4, 1, 0.8), (82.4, 2, 0.5), (110.3, 3, 0.25)])
dr *= 0.75 + 0.25 * np.sin(2 * np.pi * 0.07 * t)
dr += lp(rng.normal(0, 1, n), 0.995) * 6
g = env([(0, 0.0), (3, 0.5), (st('s02'), 0.35), (st('s03'), 0.25), (st('s06'), 0.35), (st('s10'), 0.6), (st('s13'), 0.9), (en('s13') - 0.4, 0.9), (en('s13'), 0.0),
         (st('s15'), 0.0), (st('s15') + 3, 0.45), (st('s20'), 0.4), (st('s24'), 0.2), (en('s26'), 0.15), (END, 0.0)])
L += dr * g * 0.018; R += dr * g * 0.018
# 2. Geiger clicks
def geiger(a, b, r0, r1, gain=0.25):
    tt = a
    while tt < b:
        rate = r0 + (r1 - r0) * (tt - a) / max(1e-3, b - a); tt += rng.exponential(1 / rate)
        if tt >= b: break
        k = rng.normal(0, 1, 90) * np.exp(-np.arange(90) / 12); add(k, tt, gain * rng.uniform(0.6, 1), rng.uniform(-0.3, 0.3))
geiger(0.3, en('s00'), 1.5, 3); geiger(st('s01'), en('s01'), 2, 9, 0.18); geiger(st('s13') + 6, en('s13'), 6, 2, 0.15)
geiger(st('s22'), en('s22'), 3, 3, 0.1); add(rng.normal(0, 1, 90) * np.exp(-np.arange(90) / 12), END - 2.5, 0.3)
# 3. heartbeat pulse through Act 3 (1:23:04 to the explosion), quickening
def thump(f=48, d=0.25):
    x = np.arange(int(d * SR)) / SR; return np.sin(2 * np.pi * f * x * (1 - 0.3 * x / d)) * np.exp(-x / 0.06)
tt, a, b = st('s10'), st('s10'), st('s13')
while tt < b:
    bpm = 62 + 40 * (tt - a) / (b - a); add(thump(), tt, 0.32); add(thump(44), tt + 0.28, 0.22); tt += 60 / bpm
# 4. explosions (2), the second one bigger
s13 = sentence_starts('s13')
def boom(d=5.0):
    x = np.arange(int(d * SR)) / SR
    sub = np.sin(2 * np.pi * (70 * np.exp(-x / 1.2) + 26) * x) * np.exp(-x / 1.1)
    nz = lp(rng.normal(0, 1, len(x)), 0.97) * np.exp(-x / 0.7) * 3
    crack = rng.normal(0, 1, len(x)) * np.exp(-x / 0.05) * 0.6
    return np.tanh((sub + nz + crack) * 1.4)
add(boom(4), st('s13') + 0.6, 0.55); add(boom(6), st('s13') + s13[1] + 0.9, 0.75)
# 5. soft pad in the epilogue (A minor -> F -> C -> G), slow attack
def pad(freqs, d):
    x = np.arange(int(d * SR)) / SR; e = np.minimum(1, x / 2.5) * np.minimum(1, (d - x) / 2.5)
    y = sum(np.sin(2 * np.pi * f * k * x + k) / k ** 1.5 * (1 + 0.003 * np.sin(5 * x)) for f in freqs for k in (1, 2, 3))
    return lp(y, 0.6) * e
chords = [(110, 130.8, 164.8), (87.3, 130.8, 174.6), (130.8, 164.8, 196), (98, 146.8, 196)]
a, b = st('s24'), en('s26'); d = (b - a) / 4
for i, c in enumerate(chords): add(pad(c, d + 2.0), a + i * d - 1.0, 0.05, (-0.2, 0.2, -0.1, 0.1)[i])
mix = np.stack([L, R], 1); mix /= max(1.0, np.abs(mix).max() / 0.9)
sf.write('voice_adam/sfx.wav', mix.astype(np.float32), SR); print('sfx', round(END, 1), 's')
