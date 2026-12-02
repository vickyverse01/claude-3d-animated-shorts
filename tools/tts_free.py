# Free voice + word timings with Kokoro (runs offline, no API key). Drop-in for tts.mjs. Run in the work dir:
#   python3 tools/tts_free.py            # default (owner 2026-12-02): deep dark documentary narrator, matched to the owner's reference voiceover
#   PRESET=adam python3 tools/tts_free.py   # the earlier bold Adam narrator
#   VOICE=am_onyx SPEED=0.9 PITCH=0.95 python3 tools/tts_free.py
# in: script.json {lines:[{id,vo,say?}]}  (say = optional respelling for names, e.g. "Lee Wen-lyahng"; captions use vo)   out: voice_raw.mp3 + timing_raw.json (same shape as tts.mjs)
# Each line is synthesised on its own, so line start/end are exact; word times inside a line are spread by word length.
# Polish = slightly lower pitch, bass lift, compression, light room, -14 LUFS (the "bold narrator" sound).
# Setup once: pip install kokoro-onnx soundfile ; the model (~350 MB) downloads to ~/.cache/kokoro on first run.
import json, os, subprocess, tempfile, urllib.request
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

PRESET = os.environ.get('PRESET', 'adam')   # owner 2026-12-02: back to the free bold Adam narrator for the series
# ref (default, owner 2026-12-02): a voice cloned from the owner's reference voiceover = tools/voices/narrator-ref.npy, a Kokoro style blend found by
#   speaker-embedding search (see narrator-ref.json); natural pitch, slower pace, dark EQ
# deep: Kokoro am_onyx (median pitch ~85 Hz like the reference's ~88 Hz), natural pitch, dark EQ (spectral centroid ~0.9 kHz like the reference)
PRE = {'ref': ('ref', '0.74', '1.0', "highpass=f=45,bass=g=10:f=100:w=0.9,equalizer=f=220:t=q:w=1:g=3,treble=g=-12:f=2500,lowpass=f=4800,acompressor=threshold=-22dB:ratio=3:attack=10:release=150:makeup=3,aecho=0.8:0.5:40:0.06,loudnorm=I=-14:TP=-1.5"),
       'deep': ('am_onyx', '0.95', '1.0', "highpass=f=45,bass=g=8:f=110:w=0.9,equalizer=f=250:t=q:w=1:g=2,treble=g=-9:f=3000,lowpass=f=5500,acompressor=threshold=-22dB:ratio=3:attack=10:release=150:makeup=3,aecho=0.8:0.5:40:0.08,loudnorm=I=-14:TP=-1.5"),
       'adam': ('am_adam', '0.92', '0.95', "highpass=f=60,bass=g=4:f=130:w=0.8,equalizer=f=3000:t=q:w=1:g=2,acompressor=threshold=-20dB:ratio=3:attack=10:release=150:makeup=3,aecho=0.8:0.5:40:0.12,loudnorm=I=-14:TP=-1.5")}[PRESET]
VOICE = os.environ.get('VOICE', PRE[0]); SPEED = float(os.environ.get('SPEED', PRE[1]))
PITCH = float(os.environ.get('PITCH', PRE[2])); LANG = os.environ.get('LANG_CODE', 'en-gb' if VOICE.startswith('b') else 'en-us')
LINE_GAP = float(os.environ.get('LINE_GAP', '0.5' if PRESET in ('deep', 'ref') else '0.35')); LEAD = 0.3
CACHE = os.path.expanduser('~/.cache/kokoro'); BASE = 'https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/'
os.makedirs(CACHE, exist_ok=True)
for f in ('kokoro-v1.0.onnx', 'voices-v1.0.bin'):
    if not os.path.exists(os.path.join(CACHE, f)):
        print('downloading', f); urllib.request.urlretrieve(BASE + f, os.path.join(CACHE, f))
STYLE = None
if VOICE in ('ref', 'ref-clean'): STYLE = np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'voices', 'narrator-' + VOICE + '.npy'))   # ref-clean = a safer blend (no extrapolation)
K = Kokoro(os.path.join(CACHE, 'kokoro-v1.0.onnx'), os.path.join(CACHE, 'voices-v1.0.bin'))

def trim(x, sr, th=0.01):                       # cut leading/trailing silence so line times are tight
    idx = np.where(np.abs(x) > th)[0]
    return x[max(0, idx[0] - int(0.02 * sr)): idx[-1] + int(0.05 * sr)] if len(idx) else x

S = json.load(open('script.json'))['lines']
chunks, lines, t, sr = [], [], LEAD, 24000
for l in S:
    a, sr = K.create(l.get('say', l['vo']), voice=STYLE if STYLE is not None else VOICE, speed=SPEED, lang=LANG); a = trim(a, sr)
    d = len(a) / sr
    ws = l['vo'].split(' '); wt = [len(w) + 2 + (3 if w[-1] in ',.;:!?…' else 0) for w in ws]; tot = sum(wt); c = 0
    words = []
    for w, k in zip(ws, wt): words.append({'w': w, 't': round(t + d * c / tot, 3)}); c += k
    lines.append({'id': l['id'], 'text': l['vo'], 'start': round(t, 3), 'end': round(t + d, 3), 'words': words})
    chunks += [a, np.zeros(int(LINE_GAP * sr), np.float32)]; t += d + LINE_GAP
raw = np.concatenate([np.zeros(int(LEAD * sr), np.float32)] + chunks[:-1] + [np.zeros(int(0.6 * sr), np.float32)])
with tempfile.TemporaryDirectory() as tmp:
    w = os.path.join(tmp, 'raw.wav'); sf.write(w, raw, sr)
    af = f"asetrate={sr}*{PITCH},aresample=44100,atempo={1 / PITCH:.5f}," + PRE[3]
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-af', af, '-ar', '44100', '-ac', '1', '-b:a', '160k', 'voice_raw.mp3'], check=True)
duration = round(lines[-1]['end'] + 0.6, 3)
json.dump({'duration': duration, 'lines': lines}, open('timing_raw.json', 'w'), indent=1)
print('\n'.join(f"{l['id']}: {l['start']:.2f}-{l['end']:.2f} {l['text']}" for l in lines), '\nraw duration', duration, f'({VOICE})')
