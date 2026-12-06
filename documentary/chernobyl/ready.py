import os, sys
from plan_real import PLAN
R = 'real2'; done = set(os.listdir('out_v2')) if os.path.isdir('out_v2') else set()
busy = set(sys.argv[1:])
out = []
for sid, v in PLAN.items():
    if f'{sid}.mp4' in done or sid in busy: continue
    srcs = {s['src'] for s in v if not s['src'].startswith(('map:', 'black'))}
    if all(os.path.exists(f'{R}/{s}.jpg') and os.path.exists(f'{R}/{s}_depth.png') for s in srcs): out.append(sid)
print(' '.join(out))
