# Caption timing for the D.B. Cooper film: spoken numbers shown as digits ("nineteen seventy-one" -> "1971" ...)
import json, re
T = json.load(open('timing.json'))
MERGE = [(['two', 'hundred', 'thousand', 'dollars'], '$200,000'), (['five', 'thousand', 'eight', 'hundred', 'dollars'], '$5,800'), (['twenty-fourth'], '24th'), (['nineteen', 'seventy-one'], '1971'),
         (['three-oh-five'], '305'), (['eighteen', 'c'], '18C'), (['thirty-six'], '36'), (['eight', 'p.m.'], '8 PM'), (['eight', 'hundred'], '800'), (['nineteen', 'eighty'], '1980'),
         (['eight-year-old'], '8-year-old'), (['twenty', 'sixteen'], '2016'), (['forty-five'], '45'), (['ten', 'thousand'], '10,000'), (['twenty-dollar'], '$20'), (['four'], '4')]
key = lambda w: re.sub(r'[^\w.-]', '', w.lower()).rstrip(',') .rstrip('.') if not w.lower().rstrip(',').endswith('p.m.') else 'p.m.'
for l in T['lines']:
    ws, out, i = l['words'], [], 0
    while i < len(ws):
        for seq, rep in MERGE:
            if [key(w['w']) for w in ws[i:i + len(seq)]] == seq:
                tail = re.findall(r'[.,!?:]+$', ws[i + len(seq) - 1]['w']); out.append({'w': rep + (tail[0] if tail and not rep.endswith('PM') else (',' if tail and tail[0].endswith(',') else '')), 't': ws[i]['t']}); i += len(seq); break
        else: out.append(ws[i]); i += 1
    l['words'] = out
json.dump(T, open('cap_timing.json', 'w'), indent=1)
print(' '.join(w['w'] for l in T['lines'] for w in l['words']))
