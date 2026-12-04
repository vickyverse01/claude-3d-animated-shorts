# Indus Valley: the civilization that disappeared. Scenes parsed from script.txt (owner's English voice-over script).
import re, os
HERE = os.path.dirname(os.path.abspath(__file__))
TITLE = 'The Indus Valley: The Civilization That Disappeared'
_raw = open(os.path.join(HERE, 'script.txt'), encoding='utf-8').read()
_blocks = re.findall(r'SCENE (\d+) · ([0-9:]+)–([0-9:]+) \((\d+) sec\)(?: · ([^\n]+))?\n(.+?)(?=\n\s*\n|\Z)', _raw, re.S)
CAPTIONS = {2: 'The Indus Valley', 25: 'Thanks for watching'}
SCENES = [(f's{int(n):02d}', (cap or CAPTIONS.get(int(n), '')).strip(), ' '.join(txt.split()), int(d))
          for n, a, b, d, cap, txt in _blocks]
# spoken spellings for the English voice (subtitles keep the original words)
SAY = [('Mohenjo-daro', 'Mohenjo daaro'), ('Harappa', 'Harappaa'), ('Meluhha', 'Meloohaa'), ('Dholavira', 'Dholaa veera'),
       ('Rakhigarhi', 'Raakhee garhee'), ('Ghaggar-Hakra', 'Ghaggar Hakraa'), ('Iravatham Mahadevan', 'Iravatham Mahaadevan'),
       ('pipal', 'peepal'), ('1850s', 'eighteen fifties'), ('1920s', 'nineteen twenties'), ('2500 BCE', 'twenty five hundred B C E'),
       ('1900 BCE', 'nineteen hundred B C E'), ('Saraswati', 'Saraswathi'), ('Lothal', 'Lothaal'), ('storeys', 'stories'),
       ('UNESCO', 'Unesco'), ('"', ''), ('“', ''), ('”', '')]
def say(s):
    for a, b in SAY: s = s.replace(a, b)
    return s
if __name__ == '__main__':
    for s in SCENES: print(s[0], s[3], s[1], '|', s[2][:60])
    print(len(SCENES), 'scenes', sum(len(s[2].split()) for s in SCENES), 'words')
