# Veranda (திண்ணை) scenes: grandmother telling the story to her grandson by an oil lamp at night.
import os, sys, json, random, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../karikalan'))
from art2 import *
os.makedirs('scenes', exist_ok=True)
LAYERS = {}

def glasses(hc=-462):
    return (f'<circle cx="-18" cy="{hc+2}" r="15" fill="#ffffff22" stroke="#5a3a1e" stroke-width="3"/><circle cx="18" cy="{hc+2}" r="15" fill="#ffffff22" stroke="#5a3a1e" stroke-width="3"/>'
            f'<path d="M-3,{hc} q3,-4 6,0 M-33,{hc} l-14,-4 M33,{hc} l14,-4" stroke="#5a3a1e" stroke-width="3" fill="none"/>')

def paatti(cx, by, s=1.0, expr='smile', closed=False, hands=((-120, -170), (120, -170)), flip=False):
    pallu = (f'<path d="M-64,-404 Q-10,-400 30,-360 Q66,-320 70,-262 L40,-262 Q20,-330 -30,-372 Q-50,-388 -66,-380 Z" fill="#7d3c98" stroke="{OUT}" stroke-width="2.5"/>'
             f'<path d="M-60,-398 Q0,-388 60,-280" stroke="url(#goldh)" stroke-width="6" fill="none"/>')
    front = glasses() + '<circle cx="10" cy="-444" r="3.5" fill="#fff8d0" stroke="#c9a24f" stroke-width="1"/>' + pallu
    return person(cx, by, s, skin='wheat', dhoti='#7d3c98', dhoti2='#5b2c6f', border='#f2c12e', top='#c0392b', head='whitehair', expr=expr,
                  closed=closed, hands=hands, seated=True, front=front, flip=flip)

def peran(cx, by, s=0.62, expr='surprise', closed=False, hands=((-110, -200), (110, -200)), flip=False):
    p = person(cx, by, s, skin='fair', dhoti='#f5efe0', border='#2471a3', top='#2e86c1', head='short', expr=expr, closed=closed,
               hands=hands, seated=True, jewel=False, child=True, flip=flip)
    return p

def veranda_bg(close=False):
    b = sky([(0, '#0b1230'), (0.7, '#1d2a5a'), (1, '#2c3a6a')])
    r = random.Random(5)
    b += ''.join(f'<circle cx="{r.uniform(0,W):.0f}" cy="{r.uniform(0,600):.0f}" r="{r.choice([1.2,1.8,2.4])}" fill="#fffbe8" opacity="{r.uniform(0.4,0.9):.2f}"/>' for _ in range(120))
    b += '<circle cx="1560" cy="200" r="70" fill="#fdf6d8"/><circle cx="1560" cy="200" r="200" fill="url(#glow)" opacity="0.35"/>'
    b += '<circle cx="1585" cy="185" r="62" fill="#1d2a5a" opacity="0.0"/>'
    b += palm(1780, 700, 360, 0.9, -20, '#14301c', '#0c2012') + palm(1380, 700, 300, 0.7, 18, '#14301c', '#0c2012')
    b += hills(640, 40, '#101a38', 2)
    # house: wall, tiled roof edge, pillars, thinnai platform
    b += '<rect x="0" y="0" width="1920" height="90" fill="#5a2a14"/>' + ''.join(f'<path d="M{x},90 q40,26 80,0" fill="#7a3a1e" stroke="{OUT}" stroke-width="2"/>' for x in range(0, 1920, 80))
    b += f'<rect x="0" y="90" width="520" height="640" fill="#d9b382" stroke="{OUT}" stroke-width="3"/>'
    b += f'<rect x="110" y="220" width="250" height="400" rx="10" fill="#6d4423" stroke="{OUT}" stroke-width="4"/><path d="M235,220 v400" stroke="{OUT}" stroke-width="3"/>'
    b += ''.join(f'<circle cx="{x}" cy="{y}" r="6" fill="url(#gold)"/>' for x in (170, 300) for y in (300, 420, 540))
    b += f'<path d="M110,215 h250" stroke="#c0392b" stroke-width="10"/>' + ''.join(f'<path d="M{110+k*25},220 l-6,22 h12 Z" fill="#3d9b4a"/>' for k in range(11))
    for x in (620, 1180):
        b += pillar(x, 110, 740, 46, '#e8d4a8', '#c4a676')
    b += f'<rect x="0" y="730" width="1920" height="70" fill="#b5654a" stroke="{OUT}" stroke-width="3"/><rect x="0" y="730" width="1920" height="14" fill="#cf7b5e"/>'
    b += '<rect x="0" y="800" width="1920" height="280" fill="#8a6a4a"/>'
    # kolam in front of the house
    b += ''.join(f'<circle cx="{1560 + x*36}" cy="{960 + y*22}" r="4" fill="#fff8e8"/>' for x in range(-5, 6) for y in range(-3, 4) if abs(x) + abs(y) < 6)
    b += '<path d="M1380,960 Q1560,870 1740,960 Q1560,1050 1380,960 Z M1470,960 Q1560,910 1650,960 Q1560,1010 1470,960 Z" stroke="#fff8e8" stroke-width="3" fill="none"/>'
    b += '<rect width="1920" height="1080" fill="#ffb347" opacity="0.06"/>'
    return b

def kuthuvilakku(x, by, s=1.0):
    return (f'<g transform="translate({x},{by}) scale({s})"><ellipse cx="0" cy="-6" rx="60" ry="14" fill="url(#gold)" stroke="{OUT}" stroke-width="2"/>'
            f'<path d="M-10,-10 L-8,-170 L8,-170 L10,-10 Z" fill="url(#goldh)" stroke="{OUT}" stroke-width="2"/>'
            f'<ellipse cx="0" cy="-90" rx="16" ry="8" fill="url(#gold)"/><ellipse cx="0" cy="-172" rx="58" ry="14" fill="url(#gold)" stroke="{OUT}" stroke-width="2"/>'
            f'<path d="M-6,-186 q6,-30 12,0 Z" fill="url(#gold)"/><path d="M0,-200 l-8,-26 h16 Z" fill="url(#gold)"/></g>')

def lamp_flames(x, by, s=1.0):
    return (f'<g transform="translate({x},{by}) scale({s})"><circle cx="0" cy="-200" r="260" fill="url(#warm)" opacity="0.55"/>'
            + ''.join(f'<path d="M{dx},-180 q9,-14 0,-36 q-9,22 0,36 Z" fill="#ffd34d" stroke="#ff8a1a" stroke-width="2"/>' for dx in (-44, 0, 44)) + '</g>')

def save(sid, bg, layers):
    open(f'scenes/{sid}.svg', 'w').write(doc(bg)); LAYERS[sid] = []
    for item in layers:
        name, svg, motion, pivot = item[:4]
        open(f'scenes/{sid}_{name}.svg', 'w').write(doc(svg))
        if len(item) > 4: open(f'scenes/{sid}_{name}_blink.svg', 'w').write(doc(item[4]))
        LAYERS[sid].append((name, motion, pivot))

def v1():
    b = veranda_bg() + kuthuvilakku(960, 738, 1.0) + vignette(0.5)
    g = paatti(700, 905, 1.1, 'smile', hands=((-120, -170), (150, -300)))
    gb = paatti(700, 905, 1.1, 'smile', True, hands=((-120, -170), (150, -300)))
    k = peran(1200, 885, 0.8, 'laugh', hands=((-140, -330), (140, -330)), flip=True)
    kb = peran(1200, 885, 0.8, 'laugh', True, hands=((-140, -330), (140, -330)), flip=True)
    save('v1', b, [('paatti', g, 'still', (700, 905), gb), ('peran', k, 'still', (1200, 885), kb), ('flame', lamp_flames(960, 738, 1.0), 'flicker', (960, 558))])

def v2():
    b = veranda_bg() + kuthuvilakku(1400, 738, 1.0) + vignette(0.5)
    g = paatti(780, 905, 1.15, 'calm', hands=((-120, -170), (160, -330)))
    gb = paatti(780, 905, 1.15, 'calm', True, hands=((-120, -170), (160, -330)))
    k = peran(1090, 885, 0.82, 'surprise', hands=((-90, -330), (90, -330)), flip=True)
    kb = peran(1090, 885, 0.82, 'surprise', True, hands=((-90, -330), (90, -330)), flip=True)
    save('v2', b, [('paatti', g, 'still', (780, 905), gb), ('peran', k, 'still', (1090, 885), kb), ('flame', lamp_flames(1400, 738, 1.0), 'flicker', (1400, 558))])

def v3():
    b = veranda_bg() + kuthuvilakku(1400, 738, 1.0) + vignette(0.55)
    g = paatti(820, 905, 1.15, 'smile', hands=((-120, -170), (170, -260)))
    gb = paatti(820, 905, 1.15, 'smile', True, hands=((-120, -170), (170, -260)))
    k = peran(1030, 885, 0.8, 'smile', True, hands=((-90, -200), (90, -200)), flip=True)
    save('v3', b, [('paatti', g, 'still', (820, 905), gb), ('peran', k, 'still', (1030, 885)), ('flame', lamp_flames(1400, 738, 1.0), 'flicker', (1400, 558))])

if __name__ == '__main__':
    v1(); v2(); v3()
    json.dump(LAYERS, open('scenes/layers_v.json', 'w'), indent=1); print('ok')
