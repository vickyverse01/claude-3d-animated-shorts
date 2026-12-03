# Tamil subtitles (.srt) from the per-sentence voice files and timing.json
import json, subprocess, sys
from voice import sentences, LEAD, GAP, dur_of
from story import SCENES
T = json.load(open('timing.json')); TEMPO = 0.94
def ts(x): h, r = divmod(x, 3600); m, s = divmod(r, 60); return f'{int(h):02d}:{int(m):02d}:{int(s):02d},{int(round((s%1)*1000)):03d}'.replace(',1000', ',999')
out, n = [], 1
for sid, cap, txt, d in SCENES:
    t = T[sid]['start'] + LEAD
    for i, s in enumerate(sentences(txt)):
        a = dur_of(f'voice/raw/{sid}_{i:02d}.wav') / TEMPO
        out.append(f'{n}\n{ts(t)} --> {ts(t + a)}\n{s}\n'); n += 1
        t += a + GAP / TEMPO
open(sys.argv[1], 'w').write('\n'.join(out)); print(n - 1, 'subtitles')
