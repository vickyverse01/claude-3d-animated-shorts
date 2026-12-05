# English subtitles (.srt) from the per-sentence voice files and timing.json
import json, sys, os
from voice import sentences, gap_after, LEAD, dur_of
from story import SCENES
VD = os.environ.get('VDIR', 'voice')
T = json.load(open('timing.json' if VD == 'voice' else f'timing_{VD}.json'))
def ts(x): h, r = divmod(x, 3600); m, s = divmod(r, 60); return f'{int(h):02d}:{int(m):02d}:{int(s):02d},{int(round((s%1)*1000)):03d}'.replace(',1000', ',999')
out, n = [], 1
for sid, cap, txt, d in SCENES:
    t = T[sid]['start'] + LEAD
    for i, s in enumerate(sentences(txt)):
        a = dur_of(f'{VD}/raw/{sid}_{i:02d}.wav')
        out.append(f'{n}\n{ts(t)} --> {ts(t + a)}\n{s}\n'); n += 1
        t += a + gap_after(s)
open(sys.argv[1], 'w').write('\n'.join(out)); print(n - 1, 'subtitles')
