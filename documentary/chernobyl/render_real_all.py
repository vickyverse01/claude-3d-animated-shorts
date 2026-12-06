# Chernobyl documentary (copied from tamil/indus). Render the full realistic documentary version, scene by scene (plan_real.PLAN), with Adam's narration timing.
#   REAL=<folder of stills + _depth.png> GEO=<map data folder> python3 render_real_all.py [s01 s02 ...]   -> out_real/sNN.mp4
#   python3 render_real_all.py join   -> out_real/Indus-realistic.mp4 (scenes + voice_adam/narration.wav)
import os, sys, json, subprocess
from plan_real import PLAN
from story import SCENES
from voice import sentences, gap_after, LEAD, dur_of
REAL = os.environ.get('REAL', 'real2')
FIRE = {'explosion', 'fire_trucks', 'roof_fire', 'graphite_roof', 'smoke_dawn', 'core_open', 'wreck_aerial', 'arch_hole', 'liquidators', 'surge', 'helicopters'}
MAXSHOT = 3.4   # v2: faster cutting, split long shots of one still into several moves
ALT = {'in': ['R', 'out', 'L'], 'out': ['L', 'in', 'R'], 'L': ['in', 'R', 'out'], 'R': ['out', 'L', 'in'], 'up': ['in', 'L'], 'dn': ['out', 'R'], 'det': ['out', 'L']}; OUT = os.environ.get('OUT', 'out_v2'); VD = 'voice_adam'
T = json.load(open(f'timing_{VD}.json')); CAP = {sid: cap for sid, cap, txt, d in SCENES}; TXT = {sid: txt for sid, cap, txt, d in SCENES}

def sentence_starts(sid):
    t, out = LEAD, []
    for i, s in enumerate(sentences(TXT[sid])):
        out.append(t); t += dur_of(f'{VD}/raw/{sid}_{i:02d}.wav') + gap_after(s)
    return out

def scene_shots(sid):
    dur = T[sid]['dur']; st = sentence_starts(sid); plan = PLAN[sid]
    groups = []
    for sh in plan:
        if groups and groups[-1][0] == sh['s']: groups[-1][1].append(sh)
        else: groups.append((sh['s'], [sh]))
    starts = [0.0] + [max(0.0, st[g[0]] - 0.25 + g[1][0].get('off', 0)) for g in groups[1:]]
    shots = []
    for k, (si, gs) in enumerate(groups):
        a, b = starts[k], (starts[k + 1] if k + 1 < len(groups) else dur)
        ws = [sh.get('w', 1.0) for sh in gs]
        for j, sh in enumerate(gs):
            d = (b - a) * ws[j] / sum(ws); q = {kk: v for kk, v in sh.items() if kk not in ('s', 'src', 'w', 'off')}
            if sh['src'].startswith('map:'): q['map'] = sh['src'][4:]
            elif sh['src'] == 'black': q['black'] = True
            else: q['img'] = f'{REAL}/{sh["src"]}.jpg'; q['depth'] = f'{REAL}/{sh["src"]}_depth.png'
            q['dur'] = d
            if sh['src'] in FIRE: q['fx'] = 'embers'
            src = sh['src']
            if 'img' in q and not q.get('title') and d > MAXSHOT * 1.25:
                n = int(d // MAXSHOT + (1 if d % MAXSHOT > 1.2 else 0)); n = max(2, n)
                for m in range(n):
                    qq = dict(q); qq['dur'] = d / n
                    if m > 0:
                        for kk in ('lower', 'z', 'c0', 'c1', 'c'): qq.pop(kk, None)
                        mv = ALT.get(q['mv'], ['in'])[(m - 1) % len(ALT.get(q['mv'], ['in']))]
                        if m == 1 and q['mv'] != 'det':
                            import random as _r; rr = _r.Random(f'{sid}{src}{j}')
                            mv = 'det'; qq['c'] = (rr.uniform(0.3, 0.7), rr.uniform(0.38, 0.65)); qq['z'] = (1.45, 1.6)
                        qq['mv'] = mv
                    shots.append(qq)
            else: shots.append(q)
    # keep frame count exact: last shot absorbs rounding
    return shots

def render(sid):
    from render_real import render_shots
    os.makedirs(OUT, exist_ok=True)
    shots = scene_shots(sid)
    chap = CAP[sid] or None
    render_shots(f'{OUT}/{sid}.mp4', shots, chapter=chap, seed=sid, fade_in=0.0, fade_out=1.5 if sid == 's27' else 0.0, XF=0.5)
    print(sid, 'done', flush=True)

if __name__ == '__main__':
    args = sys.argv[1:] or [s for s, *_ in SCENES]
    if args[0] == 'plan':
        for sid, *_ in SCENES:
            print(sid, T[sid]['dur'], [(q.get('map') or ('black' if q.get('black') else os.path.basename(q['img'])[:-4]), round(q['dur'], 1)) for q in scene_shots(sid)])
    elif args[0] == 'join':
        ids = [s for s, *_ in SCENES]
        open(f'{OUT}/list.txt', 'w').write(''.join(f"file '{s}.mp4'\n" for s in ids))
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', f'{OUT}/list.txt', '-i', f'{VD}/narration.wav', '-i', f'{VD}/sfx.wav',
                        '-filter_complex', '[2:a]volume=0.7[s];[1:a][s]amix=inputs=2:normalize=0,alimiter=limit=0.95[a]', '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', f'{OUT}/Chernobyl.mp4'], check=True)
        print('joined')
    else:
        for sid in args: render(sid)
