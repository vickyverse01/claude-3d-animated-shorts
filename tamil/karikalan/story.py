# கரிகால் சோழன் – நரைமுடி தீர்ப்பு: scenes parsed from the owner's script.txt
import re, os
H = os.path.dirname(os.path.abspath(__file__))
def load():
    txt = open(os.path.join(H, 'script.txt'), encoding='utf-8').read().split('\n')
    out, i = [], 0
    while i < len(txt):
        m = re.match(r'காட்சி (\d+) · [^·]+· (?:\(\d+[^)]*\)|\S+) ?·? ?(.*)$', txt[i].strip())
        if txt[i].startswith('காட்சி '):
            parts = [p.strip() for p in txt[i].split('·')]
            cap = parts[-1]
            n = int(parts[0].split()[1])
            out.append((f's{n:02d}', cap, txt[i + 1].strip()))
            i += 2; continue
        i += 1
    return out
S = load()
CAPS_OFF = {'s01', 's16'}
SCENES = [(sid, None if sid in CAPS_OFF else cap, t, 20) for sid, cap, t in S]
if __name__ == '__main__':
    for s in SCENES: print(s[0], s[1], len(s[2].split()))
