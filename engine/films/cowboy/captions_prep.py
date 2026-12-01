# Caption timing for "The Cowboy and the Wild Horse": spoken numbers shown as digits ("eighteen eighty-four" -> "1884" ...)
import json, re
T = json.load(open('timing.json'))
MERGE = [(['eighteen', 'eighty-four'], '1884'), (['sixty-four'], '64'), (['fifty'], '50'), (['three'], '3'), (['twelve', 'dollars'], '$12'), (['two'], '2')]
key = lambda w: re.sub(r'[^\w-]', '', w.lower())
for l in T['lines']:
    ws, out, i = l['words'], [], 0
    while i < len(ws):
        for seq, rep in MERGE:
            if [key(w['w']) for w in ws[i:i + len(seq)]] == seq:
                tail = re.findall(r'[.,!?:]+$', ws[i + len(seq) - 1]['w']); out.append({'w': rep + (tail[0] if tail else ''), 't': ws[i]['t']}); i += len(seq); break
        else: out.append(ws[i]); i += 1
    l['words'] = out
json.dump(T, open('cap_timing.json', 'w'), indent=1)
print(' '.join(w['w'] for l in T['lines'] for w in l['words']))
