# SFX cue sheet for a COVID episode (episodes 6+): a soft whoosh on every shot change, plus any hand-placed cues.
#   python3 tools/covid_cues.py shott.txt timing.json cues.json EP
# shott.txt = the "SHOTT [...]" line covid.html prints with &cues=1. Extra cues: films/covid/epNN/cues_extra.json = [["pop", 12.3, 0.8], ...]
import json, os, sys
shott_f, timing_f, out_f, ep = sys.argv[1:5]
line = open(shott_f).read().strip()
shots = json.loads(line.split(' ', 1)[1]) if line.startswith('SHOTT') else []
T = json.load(open(timing_f)); end = T['lines'][-1]['end']
cues = [['whoosh', max(0.0, s - 0.12), 0.32] for s in shots[1:] if s < end + 1]
extra = os.path.join(os.path.dirname(timing_f), 'cues_extra.json')
if os.path.exists(extra): cues += json.load(open(extra))
bed = {'bpm': 88, 'key': ['D', 'A', 'E', 'G'][int(ep) % 4], 'gain': 0.11}
json.dump({'bed': bed, 'cues': sorted(cues, key=lambda c: c[1])}, open(out_f, 'w'))
print(len(cues), 'cues')
