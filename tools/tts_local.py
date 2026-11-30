# Free, offline voice + word timings with Piper (no API, no key). Run in the work dir: python3 tts_local.py
# in: script.json {lines:[{id,vo,pause?}], say?:{word: respelling}}  out: voice_raw.mp3 + timing_raw.json (same shape as tts.mjs, so fit.py/captions.py just work)
# env: PIPER_MODEL (default ~/.local/share/piper/en-us-ryan-high.onnx, a deep US male narrator; get it with scripts/fetch-voice.sh)
#      LENGTH_SCALE (speech pace, <1 = faster, default 0.95), PITCH (e.g. 0.94 = a little deeper, default 1.0), GAP (s between lines, default 0.25)
# Word times are spread over each line by phoneme count, which is close enough for word-by-word captions.
import json, os, subprocess, sys, tempfile, wave
import numpy as np
try:
    from piper import PiperVoice
    from piper.config import SynthesisConfig
except ImportError:
    sys.exit('Piper is not installed: pip install piper-tts  (then bash scripts/fetch-voice.sh)')

MODEL = os.path.expanduser(os.environ.get('PIPER_MODEL', '~/.local/share/piper/en-us-ryan-high.onnx'))
if not os.path.exists(MODEL):
    sys.exit(f'No Piper voice at {MODEL}: run bash scripts/fetch-voice.sh or set PIPER_MODEL')
LEAD, GAP = 0.3, float(os.environ.get('GAP', 0.25))
PITCH = float(os.environ.get('PITCH', 1.0))
voice = PiperVoice.load(MODEL)
cfg = SynthesisConfig(length_scale=float(os.environ.get('LENGTH_SCALE', 0.95)))
SR = voice.config.sample_rate

def trim(a, thr=300):   # drop the silence Piper leaves at the start and end of a line
    loud = np.nonzero(np.abs(a.astype(np.int32)) > thr)[0]
    if not len(loud): return a
    i0, i1 = loud[0], loud[-1] + 1
    return a[max(0, i0 - int(0.02 * SR)):min(len(a), i1 + int(0.05 * SR))]

def phonemes(w):
    n = sum(len(p) for p in voice.phonemize(w))
    return max(n, 1)

J = json.load(open('script.json')); S = J['lines']
SAY = J.get('say', {})   # optional pronunciations, e.g. {"Ramesh": "Rah-maysh"}: spoken that way, captioned as written
import re
def say(text): return re.sub(r"[A-Za-z][\w'-]*", lambda m: SAY.get(m.group(0), m.group(0)), text)
pcm, t, lines = bytearray(), 0.0, []
for l in S:
    a = trim(np.concatenate([c.audio_int16_array for c in voice.synthesize(say(l['vo']), syn_config=cfg)]))
    dur = len(a) / SR
    ws = l['vo'].split(' '); w8 = [phonemes(say(w)) for w in ws]; tot = sum(w8)
    words, acc = [], 0
    for w, k in zip(ws, w8):
        words.append({'w': w, 't': round(t + dur * acc / tot + LEAD, 3)}); acc += k
    lines.append({'id': l['id'], 'text': l['vo'], 'start': round(t + LEAD, 3), 'end': round(t + dur + LEAD, 3), 'words': words})
    gap = float(l.get('pause', GAP))   # optional per-line pause after the line (dramatic beats)
    pcm += a.tobytes() + bytes(int(gap * SR) * 2); t += dur + gap

with tempfile.TemporaryDirectory() as d:
    wav = os.path.join(d, 'v.wav')
    with wave.open(wav, 'wb') as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes(bytes(pcm))
    af = ['-af', f'asetrate={SR * PITCH:.0f},aresample=44100,atempo={1 / PITCH:.4f}'] if PITCH != 1.0 else ['-ar', '44100']
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, *af, '-b:a', '128k', 'voice_raw.mp3'], check=True)

duration = round(t - gap + LEAD + 0.6, 3)
json.dump({'duration': duration, 'lines': lines}, open('timing_raw.json', 'w'), indent=1)
print('\n'.join(f"{l['id']}: {l['start']:.2f}-{l['end']:.2f} {l['text']}" for l in lines), '\nraw duration', duration)
