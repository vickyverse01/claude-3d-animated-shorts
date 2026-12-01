# Caption timing for the night-bus film: spoken numbers shown as digits ("two A.M." -> "2 AM", "forty-seven" -> "47"...)
import json, re
T = json.load(open('timing.json'))
MERGE = [(['two', 'a.m.'], '2 AM'), (['three', 'thirty'], '3:30'), (['nineteen', 'ninety-four'], '1994'), (['two', 'forty-seven'], '2:47'), (['forty-seven'], '47'), (['thirteen'], '13')]
key = lambda w: re.sub(r'[^\w.:-]', '', w.lower()).rstrip('.,') if not w.lower().rstrip(',').endswith('a.m.') else 'a.m.'
for l in T['lines']:
    ws, out, i = l['words'], [], 0
    while i < len(ws):
        for seq, rep in MERGE:
            if [key(w['w']) for w in ws[i:i + len(seq)]] == seq:
                tail = re.findall(r'[.,!?]+$', ws[i + len(seq) - 1]['w']); out.append({'w': rep, 't': ws[i]['t']}); i += len(seq); break
        else: out.append(ws[i]); i += 1
    l['words'] = out
T['duration'] = 112.95
json.dump(T, open('cap_timing.json', 'w'), indent=1)
print(' '.join(w['w'] for l in T['lines'] for w in l['words'])[:900])
