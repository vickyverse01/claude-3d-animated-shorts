# Show spoken numbers as digits in the word captions ("twenty-seventh" -> "27th"). Edits timing.json in place (idempotent). Run in the work dir.
import json, re
MERGE = [(['eleven', 'million'], '11 million'), (['twenty-seventh'], '27th'), (['thirty-first'], '31st'), (['twenty-seven'], '27'), (['twenty', 'nineteen'], '2019'), (['twenty', 'twenty'], '2020'), (['twenty', 'twenty-one'], '2021'),
         (['one', 'point', 'three', 'billion'], '1.3 billion'), (['twenty-one'], '21'), (['sixty-eight'], '68'), (['nine'], '9'), (['ninety'], '90'), (['five'], '5'), (['three'], '3'), (['twelve'], '12'), (['sixteenth'], '16th'), (['eighth'], '8th'), (['eleventh'], '11th'), (['twenty-second'], '22nd'), (['twenty-fourth'], '24th'), (['thirtieth'], '30th'), (['fifth'], '5th')]
key = lambda w: re.sub(r'[^\w-]', '', w.lower())
T = json.load(open('timing.json'))
for l in T['lines']:
    ws, out, i = l['words'], [], 0
    while i < len(ws):
        for seq, rep in MERGE:
            if [key(w['w']) for w in ws[i:i + len(seq)]] == seq:
                tail = re.findall(r'[.,!?:]+$', ws[i + len(seq) - 1]['w']); out.append({'w': rep + (tail[0] if tail else ''), 't': ws[i]['t']}); i += len(seq); break
        else: out.append(ws[i]); i += 1
    l['words'] = out
json.dump(T, open('timing.json', 'w'), indent=1)
print(' '.join(w['w'] for l in T['lines'] for w in l['words']))
