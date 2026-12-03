# Render கரிகால் சோழன் scenes. Usage: python3 render_all.py part nparts [s01,s05]
import sys, json
from render2 import render
from story import SCENES
T = json.load(open('timing.json')); L = json.load(open('scenes/layers.json'))
KB = {
 's01': (1.0, 1.06, (0.5, 0.5), (0.45, 0.48)), 's02': (1.06, 1.0, (0.6, 0.42), (0.5, 0.5)), 's03': (1.0, 1.1, (0.5, 0.5), (0.5, 0.55)),
 's04': (1.04, 1.12, (0.5, 0.55), (0.5, 0.58)), 's05': (1.08, 1.0, (0.4, 0.5), (0.5, 0.5)), 's06': (1.0, 1.08, (0.5, 0.5), (0.42, 0.55)),
 's07': (1.0, 1.08, (0.5, 0.5), (0.6, 0.48)), 's08': (1.1, 1.0, (0.5, 0.4), (0.5, 0.5)), 's09': (1.0, 1.08, (0.5, 0.5), (0.5, 0.56)),
 's10': (1.08, 1.0, (0.5, 0.5), (0.5, 0.5)), 's11': (1.0, 1.1, (0.5, 0.5), (0.5, 0.42)), 's12': (1.06, 1.0, (0.55, 0.45), (0.5, 0.5)),
 's13': (1.0, 1.12, (0.5, 0.5), (0.52, 0.5)), 's14': (1.0, 1.06, (0.4, 0.5), (0.6, 0.45)), 's15': (1.08, 1.0, (0.5, 0.4), (0.5, 0.5)),
 's16': (1.0, 1.03, (0.5, 0.5), (0.5, 0.5)),
}
part, n = int(sys.argv[1]), int(sys.argv[2])
only = sys.argv[3].split(',') if len(sys.argv) > 3 else None
for k, (sid, cap, txt, _) in enumerate(SCENES):
    if k % n != part or (only and sid not in only): continue
    render(sid, T[sid]['dur'], KB[sid], L[sid], caption=cap, fade_in=0.8 if sid == 's01' else 0.4, fade_out=1.0 if sid == 's16' else 0.4)
    print('done', sid, flush=True)
