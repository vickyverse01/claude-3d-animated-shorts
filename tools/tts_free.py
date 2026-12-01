# Free voice + word timings with Kokoro (runs offline, no API key). Drop-in for tts.mjs. Run in the work dir:
#   python3 tools/tts_free.py            # default: bold Adam narrator
#   VOICE=am_onyx SPEED=0.9 PITCH=0.95 python3 tools/tts_free.py
# in: script.json {lines:[{id,vo}]}   out: voice_raw.mp3 + timing_raw.json (same shape as tts.mjs)
# Each line is synthesised on its own, so line start/end are exact; word times inside a line are spread by word length.
# Polish = slightly lower pitch, bass lift, compression, light room, -14 LUFS (the "bold narrator" sound).
# Setup once: pip install kokoro-onnx soundfile ; the model (~350 MB) downloads to ~/.cache/kokoro on first run.
import json, os, subprocess, tempfile, urllib.request
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

VOICE = os.environ.get('VOICE', 'am_adam'); SPEED = float(os.environ.get('SPEED', '0.92'))
PITCH = float(os.environ.get('PITCH', '0.95')); LANG = os.environ.get('LANG_CODE', 'en-gb' if VOICE.startswith('b') else 'en-us')
LINE_GAP = float(os.environ.get('LINE_GAP', '0.35')); LEAD = 0.3
CACHE = os.path.expanduser('~/.cache/kokoro'); BASE = 'https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/'
os.makedirs(CACHE, exist_ok=True)
for f in ('kokoro-v1.0.onnx', 'voices-v1.0.bin'):
    if not os.path.exists(os.path.join(CACHE, f)):
        print('downloading', f); urllib.request.urlretrieve(BASE + f, os.path.join(CACHE, f))
K = Kokoro(os.path.join(CACHE, 'kokoro-v1.0.onnx'), os.path.join(CACHE, 'voices-v1.0.bin'))

def trim(x, sr, th=0.01):                       # cut leading/trailing silence so line times are tight
    idx = np.where(np.abs(x) > th)[0]
    return x[max(0, idx[0] - int(0.02 * sr)): idx[-1] + int(0.05 * sr)] if len(idx) else x

S = json.load(open('script.json'))['lines']
chunks, lines, t, sr = [], [], LEAD, 24000
for l in S:
    a, sr = K.create(l['vo'], voice=VOICE, speed=SPEED, lang=LANG); a = trim(a, sr)
    d = len(a) / sr
    ws = l['vo'].split(' '); wt = [len(w) + 2 + (3 if w[-1] in ',.;:!?…' else 0) for w in ws]; tot = sum(wt); c = 0
    words = []
    for w, k in zip(ws, wt): words.append({'w': w, 't': round(t + d * c / tot, 3)}); c += k
    lines.append({'id': l['id'], 'text': l['vo'], 'start': round(t, 3), 'end': round(t + d, 3), 'words': words})
    chunks += [a, np.zeros(int(LINE_GAP * sr), np.float32)]; t += d + LINE_GAP
raw = np.concatenate([np.zeros(int(LEAD * sr), np.float32)] + chunks[:-1] + [np.zeros(int(0.6 * sr), np.float32)])
with tempfile.TemporaryDirectory() as tmp:
    w = os.path.join(tmp, 'raw.wav'); sf.write(w, raw, sr)
    af = (f"asetrate={sr}*{PITCH},aresample=44100,atempo={1 / PITCH:.5f},highpass=f=60,bass=g=4:f=130:w=0.8,"
          "equalizer=f=3000:t=q:w=1:g=2,acompressor=threshold=-20dB:ratio=3:attack=10:release=150:makeup=3,"
          "aecho=0.8:0.5:40:0.12,loudnorm=I=-14:TP=-1.5")
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-af', af, '-ar', '44100', '-ac', '1', '-b:a', '160k', 'voice_raw.mp3'], check=True)
duration = round(lines[-1]['end'] + 0.6, 3)
json.dump({'duration': duration, 'lines': lines}, open('timing_raw.json', 'w'), indent=1)
print('\n'.join(f"{l['id']}: {l['start']:.2f}-{l['end']:.2f} {l['text']}" for l in lines), '\nraw duration', duration, f'({VOICE})')
