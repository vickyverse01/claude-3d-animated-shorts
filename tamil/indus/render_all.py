# Render the Indus Valley scenes. python3 render_all.py part nparts [s01,s05]
import sys, json
from render25 import render
from story import SCENES
T = json.load(open('timing.json')); L = json.load(open('scenes/layers.json'))
KB = {  # (zoom start, zoom end, centre start, centre end): slow pushes and pans, varied direction
 's01': (1.0, 1.1, (0.5, 0.5), (0.5, 0.47)), 's02': (1.08, 1.0, (0.5, 0.45), (0.5, 0.5)), 's03': (1.0, 1.08, (0.45, 0.5), (0.58, 0.48)),
 's04': (1.0, 1.1, (0.5, 0.5), (0.5, 0.55)), 's05': (1.0, 1.12, (0.5, 0.5), (0.48, 0.52)), 's06': (1.02, 1.12, (0.5, 0.55), (0.5, 0.45)),
 's07': (1.08, 1.0, (0.4, 0.55), (0.5, 0.5)), 's08': (1.0, 1.08, (0.4, 0.5), (0.52, 0.55)), 's09': (1.0, 1.1, (0.5, 0.5), (0.5, 0.52)),
 's10': (1.08, 1.0, (0.55, 0.55), (0.5, 0.5)), 's11': (1.0, 1.08, (0.42, 0.55), (0.55, 0.5)), 's12': (1.0, 1.1, (0.5, 0.5), (0.48, 0.55)),
 's13': (1.1, 1.0, (0.45, 0.5), (0.5, 0.5)), 's14': (1.0, 1.12, (0.5, 0.5), (0.5, 0.5)), 's15': (1.08, 1.0, (0.5, 0.4), (0.5, 0.5)),
 's16': (1.0, 1.06, (0.5, 0.5), (0.5, 0.5)), 's17': (1.0, 1.1, (0.4, 0.5), (0.7, 0.5)), 's18': (1.0, 1.08, (0.35, 0.5), (0.65, 0.5)),
 's19': (1.0, 1.12, (0.5, 0.5), (0.5, 0.5)), 's20': (1.08, 1.0, (0.5, 0.5), (0.5, 0.5)), 's21': (1.0, 1.08, (0.35, 0.55), (0.55, 0.5)),
 's22': (1.0, 1.08, (0.5, 0.5), (0.5, 0.45)), 's23': (1.0, 1.1, (0.5, 0.55), (0.5, 0.45)), 's24': (1.0, 1.12, (0.5, 0.6), (0.5, 0.5)),
 's25': (1.06, 1.0, (0.5, 0.45), (0.5, 0.5)),
}
part, n = int(sys.argv[1]), int(sys.argv[2])
only = sys.argv[3].split(',') if len(sys.argv) > 3 else None
for k, (sid, cap, txt, _) in enumerate(SCENES):
    if k % n != part or (only and sid not in only): continue
    m = L[sid]
    render(sid, T[sid]['dur'], KB[sid], m['layers'], caption=None if m.get('nocap') else cap, particles=m.get('particles'),
           fade_in=0.8 if sid == 's01' else 0.4, fade_out=1.2 if sid == 's25' else 0.4)
    print('done', sid, flush=True)
