# Re-voice a finished film without re-rendering: fit a NEW narration into the line slots of the existing timing.json.
#   cd <work>; cp timing.json timing_locked.json; <make new voice_raw.mp3 + timing_raw.json>; python3 tools/refit.py
# Each new line is placed at its old start; if it runs longer than its slot (until the next line), it is sped up (atempo, max x1.25),
# a shorter line is left at natural speed with extra pause after it. Writes voice.wav and timing.json (word times rescaled).
import json, subprocess, numpy as np, soundfile as sf, os
OLD = json.load(open('timing_locked.json')); NEW = json.load(open('timing_raw.json'))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', 'voice_raw.mp3', '-ac', '1', '-ar', '44100', '_raw.wav'], check=True)
x, sr = sf.read('_raw.wav'); dur = OLD['duration'] if 'duration' in OLD else OLD['lines'][-1]['end'] + 0.5
out = np.zeros(int((dur + 3) * sr), np.float32); lines = []
for i, (o, n) in enumerate(zip(OLD['lines'], NEW['lines'])):
    slot = (OLD['lines'][i + 1]['start'] - 0.12 if i + 1 < len(OLD['lines']) else o['end'] + 1.0) - o['start']
    seg = x[int(n['start'] * sr):int(n['end'] * sr) + 1]; L = len(seg) / sr; k = max(1.0, L / slot)
    if k > 1.0: sf.write('_s.wav', seg, sr); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '_s.wav', '-af', f'atempo={min(k, 1.25):.4f}', '_t.wav'], check=True); seg, _ = sf.read('_t.wav')
    a = int(o['start'] * sr); out[a:a + len(seg)] += seg[:len(out) - a]; L2 = len(seg) / sr
    lines.append({**o, 'text': n['text'], 'end': round(o['start'] + L2, 3), 'words': [{'w': w['w'], 't': round(o['start'] + (w['t'] - n['start']) * L2 / L, 3)} for w in n['words']]})
    if k > 1.25: print(f"!! {o['id']} needs x{k:.2f} to fit; it overlaps the next line by {L / 1.25 - slot:.2f}s: shorten the text")
sf.write('voice.wav', out[:int((lines[-1]['end'] + 0.6) * sr)], sr)
json.dump({**OLD, 'lines': lines}, open('timing.json', 'w'), indent=1); [os.remove(f) for f in ('_raw.wav', '_s.wav', '_t.wav') if os.path.exists(f)]
for l in lines: print(l['id'], l['start'], l['end'], l['text'])
