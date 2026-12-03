# Renders scene clips. Usage: python3 render_all.py [part] [nparts]   (durations from timing.json if present)
import os, sys, json, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../.claude/skills/tamil-mythology-video/scripts'))
from render import render, ease
from story import SCENES
T = json.load(open('timing.json')) if os.path.exists('timing.json') else {}
def bob(t, a=12, w=2.2): return a * math.sin(w * t)
MOVES = {
 's01': ((1.0, 1.08, (0.5, 0.5), (0.5, 0.45)), None),
 's02': ((1.0, 1.08, (0.45, 0.55), (0.55, 0.5)), None),
 's03': ((1.06, 1.0, (0.6, 0.5), (0.45, 0.5)), lambda t, d: (-430 * ease(min(1, t / d * 1.3)), 190 * ease(min(1, t / d * 1.3)) + bob(t))),
 's04': ((1.0, 1.1, (0.5, 0.5), (0.48, 0.45)), None),
 's05': ((1.08, 1.0, (0.55, 0.4), (0.5, 0.5)), None),
 's06': ((1.0, 1.06, (0.45, 0.55), (0.6, 0.45)), lambda t, d: (680 * (t / d) ** 1.6, -460 * (t / d) ** 1.6 + bob(t, 10))),
 's07': ((1.04, 1.04, (0.4, 0.5), (0.6, 0.5)), lambda t, d: (-350 + 1900 * t / d, -70 * math.sin(math.pi * t / d) + bob(t, 14))),
 's08': ((1.0, 1.1, (0.5, 0.5), (0.55, 0.42)), None),
 's09': ((1.04, 1.0, (0.5, 0.55), (0.5, 0.5)), lambda t, d: (540 * math.sin(2 * math.pi * 3 * t / d), -60 * (1 - math.cos(2 * math.pi * 3 * t / d)) + bob(t, 6, 6))),
 's10': ((1.0, 1.1, (0.5, 0.5), (0.55, 0.45)), None),
 's11': ((1.08, 1.0, (0.65, 0.45), (0.5, 0.5)), None),
 's12': ((1.0, 1.1, (0.45, 0.5), (0.55, 0.45)), None),
 's13': ((1.0, 1.12, (0.5, 0.5), (0.52, 0.4)), None),
 's14': ((1.06, 1.0, (0.45, 0.35), (0.5, 0.5)), None),
 's15': ((1.12, 1.0, (0.5, 0.35), (0.5, 0.5)), None),
 's16': ((1.0, 1.06, (0.5, 0.5), (0.5, 0.45)), None),
 's17': ((1.0, 1.04, (0.5, 0.5), (0.5, 0.5)), None),
}
part, nparts = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (0, 1)
only = sys.argv[3].split(',') if len(sys.argv) > 3 else None
for k, (sid, cap, txt, d) in enumerate(SCENES):
    if k % nparts != part or (only and sid not in only): continue
    d = T.get(sid, {}).get('dur', d)
    kb, mv = MOVES[sid]
    fg = f'scenes/{sid}_fg.png' if mv else None
    render(sid, f'scenes/{sid}.png', d, kb, fg=fg, fgmove=mv, caption=cap,
           fade_in=0.8 if sid == 's01' else 0.4, fade_out=0.4 if sid != 's17' else 1.0)
    print('done', sid, d, flush=True)
