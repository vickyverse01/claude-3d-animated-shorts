# கரிகால் சோழன் scenes. Each scene = background + moving layers (each layer is its own transparent PNG).
# LAYERS[sid] = [(layer_name, motion, pivot_xy_in_1920_space)]; motion names are interpreted by render2.py.
import os, sys, math
from art2 import *
def both(fn, *a, **kw):
    return fn(*a, **kw), fn(*a, **dict(kw, closed=True))
os.makedirs('scenes', exist_ok=True)
LAYERS = {}

def save(sid, bg, layers=()):
    open(f'scenes/{sid}.svg', 'w').write(doc(bg))
    LAYERS[sid] = []
    for item in layers:
        name, svg, motion, pivot = item[:4]
        open(f'scenes/{sid}_{name}.svg', 'w').write(doc(svg))
        if len(item) > 4: open(f'scenes/{sid}_{name}_blink.svg', 'w').write(doc(item[4]))
        LAYERS[sid].append((name, motion, pivot))

def city_bg(evening=False):
    b = sky([(0, '#f6a85c' if evening else '#6db3e8'), (0.6, '#fbd38d' if evening else '#bfe3f7'), (1, '#fdebc8')])
    b += sun(1600, 230, 80)
    b += cloud(220, 170, 1.1) + cloud(1180, 120, 0.8, 0.85)
    b += hills(560, 70, '#b9c9a0', 3, op=0.8)
    b += gopuram(1520, 600, 0.9)
    # houses row
    for k, x in enumerate(range(-40, 1960, 230)):
        col = ['#e8c99b', '#dcb380', '#efd4a8'][k % 3]
        b += (f'<rect x="{x}" y="430" width="220" height="250" fill="{col}" stroke="{OUT}" stroke-width="3"/>'
              f'<path d="M{x-14},440 L{x+110},360 L{x+234},440 Z" fill="#b5543a" stroke="{OUT}" stroke-width="3"/>'
              f'<rect x="{x+80}" y="560" width="60" height="120" rx="28" fill="#7a4a24" stroke="{OUT}" stroke-width="2"/>'
              f'<rect x="{x+25}" y="480" width="40" height="45" fill="#5a3a1e"/><rect x="{x+155}" y="480" width="40" height="45" fill="#5a3a1e"/>'
              f'<path d="M{x},440 h220" stroke="#fff3d6" stroke-width="6" stroke-dasharray="4 10"/>')
    b += '<path d="M0,680 L1920,680 L1920,1080 L0,1080 Z" fill="#d8b98a"/>'
    b += '<path d="M0,680 L1920,680 L1920,700 L0,700 Z" fill="#c2a273"/>'
    # kolam dots on street
    b += ''.join(f'<circle cx="{x}" cy="{y}" r="3" fill="#fffaf0" opacity="0.7"/>' for x in range(200, 1800, 90) for y in (900, 960))
    return b

def s02():
    b = sky([(0, '#5aa7e0'), (0.55, '#b8e0f5'), (1, '#fdf0d0')])
    b += sun(1480, 210, 75)
    b += cloud(180, 160, 1.2) + cloud(900, 110, 0.8, 0.8) + cloud(1650, 330, 0.7, 0.7)
    b += hills(470, 80, '#a9c6d8', 11, op=0.9) + hills(520, 60, '#94b88a', 12)
    # Uraiyur palace on a rise with tiger flags
    b += '<path d="M1050,580 Q1420,420 1820,580 Z" fill="#7fae5f"/>'
    b += tamil_palace(1430, 540, 0.75) + gopuram(1110, 575, 0.5)
    b += fields(560, 1080)
    # Kaveri river winding through the fields
    b += ('<path d="M-20,720 C300,690 520,770 820,745 C1120,720 1300,820 1500,880 C1700,940 1850,920 1940,900 L1940,1000 C1800,1020 1600,1020 1420,975 C1220,915 1040,840 800,850 C520,860 300,800 -20,815 Z" fill="url(#water)" stroke="#e8f6ff" stroke-width="4"/>')
    b += ''.join(f'<path d="M{x},{y} q18,-8 36,0" stroke="#d6f0ff" stroke-width="4" fill="none" opacity="0.8"/>' for x, y in ((120, 760), (420, 775), (760, 805), (1080, 835), (1380, 900), (1700, 955)))
    b += egret(980, 700, 0.9) + egret(1140, 690, 0.8, True) + egret(560, 960, 1.2)
    b += hut(260, 640, 0.7) + hut(420, 655, 0.6) + hut(1000, 660, 0.55) + hut(560, 630, 0.45)
    b += banana(330, 1080, 0.9) + banana(1560, 1080, 0.8) + flowers(1000, 1075, 25, 8)
    b += person(860, 1030, 0.45, skin='brown', dhoti='#e8d3a8', head='turban', expr='smile', jewel=False, hands=((-60, -330), (60, -330)))
    b += palm(80, 1000, 380, 1.0, 30) + palm(1820, 1010, 420, 1.0, -30) + palm(1700, 1040, 330, 0.9, 20)
    b += vignette(0.35)
    farmer, farmer_b = both(person, 1240, 1060, 0.55, skin='brown', dhoti='#f5efe0', head='turban', expr='smile', jewel=False,
                    hands=((-120, -300), (110, -280)), mustache='#1d120a')
    bird = ''.join(f'<path d="M{x},{y} q12,-10 24,0 q12,-10 24,0" stroke="#2b1a0e" stroke-width="4" fill="none"/>' for x, y in ((0, 0), (60, 30), (120, 10)))
    save('s02', b, [('farmer', farmer, 'still', (1240, 1060), farmer_b), ('birds', f'<g transform="translate(300,260)">{bird}</g>', 'fly', (0, 0))])

def s07():
    b = city_bg()
    crowd = ''
    for k, x in enumerate(range(60, 1900, 150)):
        if 640 < x < 1500: continue
        crowd += person(x, 760 + (k % 2) * 20, 0.42, skin=['wheat', 'brown', 'fair', 'dark'][k % 4], head=['hair', 'turban', 'kudumi'][k % 3],
                        dhoti=['#f5efe0', '#e8d3a8', '#f0e4c8'][k % 3], expr='laugh', jewel=False, hands=((-110, -470), (110, -470)))
    b += ''.join(f'<path d="M{x},440 Q{x+115},500 {x+230},440" stroke="#2e7d32" stroke-width="3" fill="none"/>' + ''.join(f'<path d="M{x+20+j*24},{440+ 60*math.sin(math.pi*(20+j*24)/230)*0.95:.0f} l-6,26 l12,0 Z" fill="#3d9b4a"/>' for j in range(9)) for x in range(-40, 1960, 230))
    b += crowd + tiger_flag(700, 330, 0.9) + tiger_flag(1460, 330, 0.9)
    b += ''.join(f'<g transform="translate({x},{y})"><path d="M-40,0 a40,20 0 1,0 80,0 a40,20 0 1,0 -80,0" fill="none" stroke="#fffaf0" stroke-width="4"/><circle r="6" fill="#e74c3c"/></g>' for x, y in ((300, 900), (1700, 930), (980, 1010)))
    b += vignette(0.35)
    ele = elephant(0, 0, 1.0, trunk='up', garland_in_trunk=False)
    kari, kari_b = both(person, 1460, 1000, 0.95, skin='wheat', dhoti='#f5efe0', border='#c0392b', head='kudumi', expr='smile',
                  hands=((-100, -240), (100, -240)), sash='#e67e22', jewel=False, child=True)
    gar = garland(0, 0, 120, 130)
    save('s07', b, [('elephant', f'<g transform="translate(720,1000) scale(1.05)">{ele}</g>', 'walk', (720, 1000)),
                    ('kari', kari, 'still', (1460, 1000), kari_b),
                    ('garland', f'<g transform="translate(1135,520)">{gar}</g>', 'garland', (1135, 520))])

def court_bg():
    b = sky([(0, '#5a2a12'), (1, '#8a4a22')])
    b += '<rect x="0" y="0" width="1920" height="150" fill="#3d1c0c"/>'
    b += ''.join(f'<path d="M{x},150 q60,60 120,0" fill="#c0392b" stroke="{OUT}" stroke-width="3"/><circle cx="{x+60}" cy="196" r="7" fill="url(#gold)"/>' for x in range(0, 1920, 120))
    b += '<path d="M0,150 h1920" stroke="url(#goldh)" stroke-width="10"/>'
    for x in (270, 600, 1320, 1650):
        b += niche(x, 300, 150, 260)
    b += '<path d="M0,620 h1920" stroke="#c9a24f" stroke-width="6"/><path d="M0,640 h1920" stroke="#3d1c0c" stroke-width="20" opacity="0.5"/>'
    # floor in perspective
    b += '<path d="M0,760 L1920,760 L1920,1080 L0,1080 Z" fill="#b08a5a"/>'
    for k in range(-12, 13):
        b += f'<path d="M{960 + k*60},760 L{960 + k*260},1080" stroke="#8f6c42" stroke-width="3"/>'
    for y in (800, 860, 940, 1040):
        b += f'<path d="M0,{y} L1920,{y}" stroke="#8f6c42" stroke-width="3"/>'
    b += '<rect x="600" y="760" width="720" height="320" fill="#9e1f24" opacity="0.9"/><path d="M600,780 h720 M600,1060 h720" stroke="url(#goldh)" stroke-width="10"/>'
    b += ''.join(f'<circle cx="{x}" cy="{y}" r="4" fill="#fff3d6" opacity="0.8"/>' for x in range(640, 1300, 40) for y in (800, 1040))
    b += ''.join(f'<path d="M{x},{920} l30,-30 l30,30 l-30,30 Z" fill="none" stroke="#f2c12e" stroke-width="3" opacity="0.6"/>' for x in range(650, 1280, 120))
    for x in (120, 420, 1500, 1800):
        b += pillar(x, 170, 790, 80)
        b += f'<path d="M{x-62},{200} q30,30 62,30 q32,0 62,-30" fill="#b0905e" stroke="{OUT}" stroke-width="3"/>'
        b += ''.join(f'<path d="M{x-40},{y} q40,-24 80,0" stroke="#8c7048" stroke-width="4" fill="none"/>' for y in (420, 560))
    b += drape(-20, 150, 640) + drape(1940, 150, 640, flip=True)
    b += lamp(700, 330) + lamp(1220, 330)
    b += '<circle cx="960" cy="520" r="420" fill="url(#warm)" opacity="0.35"/>'
    # seated courtiers on benches along the side walls
    for k, x in enumerate((215, 300, 1620, 1705)):
        b += f'<rect x="{x-60}" y="700" width="120" height="40" fill="#7a4a24" stroke="{OUT}" stroke-width="2"/>'
        b += person(x, 790, 0.38, skin=['brown', 'wheat', 'dark', 'wheat'][k], dhoti='#f5efe0', head=['turban', 'kudumi', 'turban', 'whitehair'][k],
                    mustache='#1d120a' if k != 3 else 'white', beard='white' if k == 3 else None, expr='calm', jewel=False, seated=True,
                    hands=((-90, -180), (90, -180)), flip=k >= 2)
    b += umbrella(960, 170, 1.0)
    return b

def attendants():
    a1 = person(700, 800, 0.6, skin='brown', dhoti='#f5efe0', border='#c0392b', head='turban', mustache='#1d120a', expr='calm', jewel=False,
                hands=((-90, -240), (110, -360)), front=chamara(110, -360, 1.2, 15))
    a2 = person(1220, 800, 0.6, skin='wheat', dhoti='#f5efe0', border='#c0392b', head='turban', mustache='#1d120a', expr='calm', jewel=False,
                hands=((-110, -360), (90, -240)), front=chamara(-110, -360, 1.2, -15), flip=True)
    return a1 + a2

def s11():
    b = court_bg()
    b += throne(960, 780, 1.0) + tiger_head(780, 600, 0.9) + tiger_head(1140, 600, 0.9) + attendants()
    b += vignette(0.5)
    elder, elder_b = both(person, 960, 780, 0.9, skin='wheat', dhoti='#f5efe0', border='#c0392b', head='whitehair', beard='white', mustache='white',
                   expr='calm', sash='#e67e22', hands=((-120, -170), (120, -170)), sacred=True, seated=True)
    old1, old1_b = both(person, 330, 1040, 0.78, skin='brown', dhoti='#f5efe0', head='bald', mustache='white', expr='surprise', jewel=False,
                  hands=((-100, -300), (110, -230)), stick=True, sash='#e8e4da')
    old2, old2_b = both(person, 1590, 1040, 0.78, skin='dark', dhoti='#efe6d0', head='turban', beard='white', mustache='white', expr='surprise', jewel=False,
                  hands=((-110, -230), (100, -320)), flip=True)
    save('s11', b, [('elder', elder, 'still', (960, 780), elder_b), ('old1', old1, 'still', (330, 1040), old1_b), ('old2', old2, 'still', (1590, 1040), old2_b)])


def palace_night():
    return sky([(0, '#0d1433'), (0.6, '#2a2050'), (1, '#4a2a3a')]) + stars_k(100)

def stars_k(n, seed=3):
    r = random.Random(seed)
    return ''.join(f'<circle cx="{r.uniform(0,W):.0f}" cy="{r.uniform(0,520):.0f}" r="{r.choice([1.2,1.8,2.4])}" fill="#fffbe8" opacity="{r.uniform(0.4,0.9):.2f}"/>' for _ in range(n))

import random
def s01():
    b = sky([(0, '#2a0f3a'), (0.45, '#9a3b3b'), (0.75, '#f39c12'), (1, '#fbd38d')])
    b += sun(960, 640, 150, '#ffe9a8')
    b += hills(700, 70, '#5a2a3a', 7) + hills(760, 50, '#3d1c2a', 8)
    b += kallanai(760) + '<rect x="0" y="866" width="1920" height="214" fill="url(#water)"/>'
    b += ''.join(f'<path d="M{x},{y} q20,-8 40,0" stroke="#ffd9a0" stroke-width="4" fill="none" opacity="0.8"/>' for x, y in ((200, 920), (600, 960), (1100, 930), (1500, 990), (1750, 940)))
    b += palm(1880, 760, 260, 0.8, -15, '#2a1a20', '#1a0f14') + palm(1060, 760, 200, 0.6, 10, '#2a1a20', '#1a0f14')
    b += tamil_text(960, 250, 'கரிகால் சோழன்', 150, 'url(#gold)', sw=12)
    b += tamil_text(960, 360, 'நரைமுடி தீர்ப்பு', 80, '#fff3d6', sw=8)
    b += vignette(0.45)
    king, king_b = both(person, 380, 1000, 0.95, skin='wheat', dhoti='#f5efe0', border='#c0392b', head='crown', mustache='#1d120a', expr='smile',
                        sash='#c0392b', hands=((-100, -250), (95, -330)), front=sword(95, -330, -80, 260))
    save('s01', b, [('flag1', tiger_flag(1500, 520, 1.1), 'still', (1500, 520)), ('flag2', tiger_flag(1720, 560, 0.9), 'still', (1720, 560)),
                    ('king', king, 'still', (380, 1000), king_b)])

def prison_bg(fire=False):
    b = stone_wall(0, 760, '#5d554a' if not fire else '#6a4a3a', '#4d463d' if not fire else '#5a3a2e')
    b += f'<rect x="760" y="120" width="400" height="260" fill="{"#152044" if not fire else "#3a1408"}" stroke="{OUT}" stroke-width="4"/>'
    if not fire:
        b += '<circle cx="1060" cy="190" r="40" fill="#f6f2d0"/><circle cx="1060" cy="190" r="120" fill="url(#glow)" opacity="0.4"/>'
        b += '<path d="M760,380 L620,760 L1300,760 L1160,380 Z" fill="#c8d4ff" opacity="0.12"/>'
    b += bars(760, 120, 1160, 380, 6)
    b += '<path d="M0,760 L1920,760 L1920,1080 L0,1080 Z" fill="#4a4036"/>'
    b += ''.join(f'<path d="M{x},760 L{x - 200 + x*0.2:.0f},1080" stroke="#3a3229" stroke-width="3"/>' for x in range(0, 1960, 160))
    b += '<path d="M200,900 q40,-20 80,0 q40,20 80,0" stroke="#8a7a5a" stroke-width="10" fill="none"/>'
    b += ''.join(f'<path d="M{x},{y} q-30,60 0,120 q30,60 0,120" stroke="#3a3a42" stroke-width="7" fill="none" stroke-dasharray="14 6"/><circle cx="{x}" cy="{y}" r="12" fill="#3a3a42"/>' for x, y in ((520, 420), (1420, 420)))
    b += '<path d="M1380,900 Q1460,840 1560,880 Q1620,910 1580,940 L1360,940 Z" fill="#c9a86a" stroke="#8a6a2a" stroke-width="3"/>'
    b += ''.join(f'<path d="M{1370+k*22},935 l{(k%3-1)*14},-50" stroke="#e0c27a" stroke-width="3"/>' for k in range(10))
    b += f'<ellipse cx="620" cy="930" rx="45" ry="55" fill="#a0522d" stroke="{OUT}" stroke-width="3"/><ellipse cx="620" cy="880" rx="26" ry="8" fill="#5a2a12"/>'
    return b

def s03():
    b = prison_bg()
    b += lamp(240, 330, 0.9)
    b += vignette(0.6)
    boy, boy_b = both(person, 960, 900, 0.62, skin='wheat', dhoti='#e8e0cc', border='#8a6a2a', head='kudumi', expr='sad', jewel=False, child=True,
                      hands=((-70, -230), (70, -230)))
    g1 = person(300, 1060, 0.88, skin='dark', top='#3b2f2f', dhoti='#4a3a3a', dhoti2='#2e2424', border='#7a1f1f', head='turban', mustache='#1d120a',
                expr='angry', jewel=False, hands=((-90, -240), (110, -330)), front=spear(110, -330))
    g2 = person(1640, 1060, 0.88, skin='brown', top='#2f2f3b', dhoti='#3a3a4a', dhoti2='#24242e', border='#7a1f1f', head='hair', mustache='#1d120a',
                expr='angry', jewel=False, hands=((-110, -330), (90, -240)), front=spear(-110, -330), flip=True)
    save('s03', b, [('boy', boy, 'still', (960, 900), boy_b), ('g1', g1, 'still', (300, 1060)), ('g2', g2, 'still', (1640, 1060))])

def s04():
    b = prison_bg(fire=True)
    b += smoke(400, 300, 1.4, 0.45) + smoke(1500, 280, 1.6, 0.45)
    b += '<rect width="1920" height="1080" fill="#ff5a1a" opacity="0.12"/>'
    b += vignette(0.55)
    boy, boy_b = both(person, 960, 900, 0.62, skin='wheat', dhoti='#e8e0cc', border='#8a6a2a', head='kudumi', expr='angry', jewel=False, child=True,
                      hands=((-120, -330), (120, -330)))
    back = fire_row(780, 0, 700, 160, 5) + fire_row(780, 1220, 1920, 160, 6)
    fl = fire_row(1080, -40, 600, 320, 3) + fire_row(1080, 1320, 1980, 320, 4)
    beam = f'<g transform="translate(1250,820) rotate(-25)"><rect x="-160" y="-18" width="320" height="36" fill="#3a2414" stroke="{OUT}" stroke-width="3"/>{flame(-60, -14, 90)}{flame(60, -14, 70)}</g>'
    save('s04', b, [('fireback', back, 'flicker', (960, 780)), ('boy', boy, 'still', (960, 900), boy_b), ('beam', beam, 'flicker', (1250, 820)), ('fire', fl, 'flicker', (960, 1080))])

def s05():
    b = sky([(0, '#120a24'), (0.6, '#3a1430'), (1, '#7a2a1a')]) + stars_k(80, 9)
    b += f'<rect x="250" y="300" width="760" height="460" fill="#4d463d" stroke="{OUT}" stroke-width="4"/>'
    b += ''.join(f'<rect x="{x}" y="{y}" width="120" height="56" rx="6" fill="#5a5246" stroke="#3b342b" stroke-width="2"/>' for y in range(306, 750, 60) for x in range(256 + (0 if (y//60)%2 else 50), 990, 125))
    b += bars(480, 380, 760, 560, 4)
    b += '<path d="M220,310 L630,150 L1040,310 Z" fill="#3a2a22" stroke="{OUT}" stroke-width="4"/>'.replace('{OUT}', OUT)
    b += smoke(600, 200, 1.8, 0.5)
    b += '<path d="M0,760 L1920,760 L1920,1080 L0,1080 Z" fill="#3a2e24"/>'
    b += palm(1700, 900, 380, 1.0, -25, '#1f4f2a', '#14361c') + palm(1500, 860, 300, 0.8, 20, '#1f4f2a', '#14361c')
    b += tufts(800, 1060, 60, 4, '#2f3a22')
    b += '<circle cx="640" cy="560" r="600" fill="url(#warm)" opacity="0.35"/>'
    b += vignette(0.5)
    fl = fire_row(770, 230, 1040, 260, 7) + fire_row(330, 330, 930, 160, 8)
    boy, boy_b = both(person, 1280, 940, 0.66, skin='wheat', dhoti='#e8e0cc', border='#8a6a2a', head='kudumi', expr='angry', jewel=False, child=True,
                      hands=((-130, -360), (140, -300)), behind='<path d="M-50,-10 q30,-30 60,0" stroke="#ff7a1a" stroke-width="14" fill="none" opacity="0.9"/><circle cx="-26" cy="-8" r="28" fill="#ff8a1a" opacity="0.45" filter="url(#blur2)"/>')
    save('s05', b, [('fire', fl, 'flicker', (635, 770)), ('boy', boy, 'slide:120,0', (1280, 940), boy_b)])

def s06():
    b = sky([(0, '#7ec3ea'), (1, '#e9f6d8')]) + sun(300, 180, 70)
    b += hills(520, 90, '#8fbf7a', 21) + hills(600, 60, '#6fa85a', 22)
    b += ''.join(palm(x, 700, h, 0.8, l) for x, h, l in ((120, 360, 20), (1820, 330, -20)))
    b += '<path d="M0,640 Q960,600 1920,640 L1920,1080 L0,1080 Z" fill="#c9a86a"/>'
    b += target(1640, 900, 0.9) + target(1420, 820, 0.6)
    rack = f'<g transform="translate(1180,900)"><rect x="-120" y="-20" width="240" height="20" fill="#6d4423" stroke="{OUT}" stroke-width="2"/><rect x="-120" y="-240" width="240" height="16" fill="#6d4423" stroke="{OUT}" stroke-width="2"/>'
    rack += ''.join(f'<path d="M{x},-10 L{x},-300" stroke="#7a4a24" stroke-width="7"/><path d="M{x},-330 l10,30 h-20 Z" fill="#cfd8dc" stroke="{OUT}" stroke-width="2"/>' for x in (-90, -50, -10))
    rack += '<path d="M40,-20 Q100,-150 40,-280" stroke="#6d4423" stroke-width="8" fill="none"/><path d="M40,-20 L40,-280" stroke="#e8e4da" stroke-width="2"/><path d="M90,-30 L90,-260" stroke="#6d4423" stroke-width="6"/></g>'
    b += rack + banana(80, 760, 0.9) + banana(1860, 760, 0.8)
    b += f'<g transform="translate(1250,660) scale(0.38)">{elephant(0, 0, 1.0, trunk="curl")}</g>'
    b += tufts(680, 1070, 90, 6, '#8a7a3a') + flowers(700, 1060, 20, 3)
    b += vignette(0.3)
    uncle, uncle_b = both(person, 500, 1000, 0.95, skin='brown', dhoti='#f5efe0', border='#1e8449', head='turban', mustache='#3a3a3a', beard='#5a5a5a',
                          expr='smile', sash='#1e8449', hands=((-100, -260), (150, -380)))
    boy, boy_b = both(person, 900, 1010, 0.78, skin='wheat', dhoti='#f5efe0', border='#c0392b', head='kudumi', expr='angry', jewel=False, child=True,
                      hands=((-110, -300), (130, -360)), front=sword(130, -360, -55, 240))
    save('s06', b, [('uncle', uncle, 'still', (500, 1000), uncle_b), ('boy', boy, 'still', (900, 1010), boy_b)])

def court_people(king_expr='smile', crown=True):
    return both(person, 960, 780, 0.9, skin='wheat', dhoti='#f5efe0', border='#c0392b', head='crown' if crown else 'kudumi', expr=king_expr,
                sash='#c0392b', hands=((-120, -170), (120, -170)), seated=True)

def s08():
    b = court_bg() + throne(960, 780, 1.0) + tiger_head(780, 600, 0.9) + tiger_head(1140, 600, 0.9) + attendants() + vignette(0.5)
    king, king_b = court_people('smile')
    c1, c1_b = both(person, 300, 1050, 0.8, skin='brown', dhoti='#efe6d0', head='turban', mustache='#1d120a', expr='sad', jewel=False, hands=((-60, -400), (100, -240)))
    c2, c2_b = both(person, 470, 1060, 0.8, skin='dark', dhoti='#f5efe0', head='hair', mustache='#1d120a', expr='angry', jewel=False, hands=((-100, -240), (60, -420)), flip=True)
    c3, c3_b = both(person, 1620, 1050, 0.8, skin='wheat', dhoti='#efe6d0', head='kudumi', beard='#3a2a1a', expr='sad', jewel=False, hands=((-60, -420), (100, -240)), flip=True)
    save('s08', b, [('king', king, 'still', (960, 780), king_b), ('c1', c1, 'still', (300, 1050), c1_b), ('c2', c2, 'still', (470, 1060), c2_b), ('c3', c3, 'still', (1620, 1050), c3_b)])

def old_men(e1, e2, h1=((-100, -300), (110, -230)), h2=((-110, -230), (100, -320)), x1=330, x2=1590):
    o1 = both(person, x1, 1040, 0.8, skin='brown', dhoti='#f5efe0', head='bald', mustache='white', expr=e1, jewel=False, hands=h1, stick=True, sash='#e8e4da')
    o2 = both(person, x2, 1040, 0.8, skin='dark', dhoti='#efe6d0', head='turban', beard='white', mustache='white', expr=e2, jewel=False, hands=h2, flip=True)
    return o1, o2

def s09():
    b = court_bg() + throne(960, 780, 1.0) + tiger_head(780, 600, 0.9) + tiger_head(1140, 600, 0.9) + attendants() + vignette(0.5)
    king, king_b = court_people('calm')
    (o1, o1b), (o2, o2b) = old_men('angry', 'angry', ((-100, -260), (170, -400)), ((-170, -400), (100, -260)), 640, 1280)
    save('s09', b, [('king', king, 'still', (960, 780), king_b), ('o1', o1, 'still', (640, 1040), o1b), ('o2', o2, 'still', (1280, 1040), o2b)])

def s10():
    b = court_bg() + throne(960, 780, 1.0) + tiger_head(780, 600, 0.9) + tiger_head(1140, 600, 0.9) + attendants() + vignette(0.5)
    king, king_b = court_people('calm')
    (o1, o1b), (o2, o2b) = old_men('laugh', 'laugh', ((-120, -400), (110, -230)), ((-110, -230), (120, -400)), 560, 1360)
    save('s10', b, [('king', king, 'still', (960, 780), king_b), ('o1', o1, 'slide:-140,0', (560, 1040), o1b), ('o2', o2, 'slide:140,0', (1360, 1040), o2b)])

def s12():
    b = court_bg() + throne(960, 780, 1.0) + tiger_head(780, 600, 0.9) + tiger_head(1140, 600, 0.9) + attendants() + ola(1350, 1000, 0.8) + vignette(0.5)
    elder, elder_b = both(person, 960, 780, 0.9, skin='wheat', dhoti='#f5efe0', border='#c0392b', head='whitehair', beard='white', mustache='white',
                          expr='calm', sash='#e67e22', hands=((-120, -170), (150, -330)), sacred=True, seated=True)
    (o1, o1b), (o2, o2b) = old_men('smile', 'smile', ((-60, -330), (60, -330)), ((-60, -330), (60, -330)))
    w, w_b = both(person, 1650, 1060, 0.75, skin='brown', dhoti='#f5efe0', head='whitehair', mustache='white', expr='calm', jewel=False, hands=((-100, -240), (100, -240)), flip=True)
    save('s12', b, [('elder', elder, 'still', (960, 780), elder_b), ('o1', o1, 'still', (330, 1040), o1b), ('o2', o2, 'still', (1590, 1040), o2b)])

def s13():
    b = court_bg() + throne(960, 780, 1.0) + tiger_head(780, 600, 0.9) + tiger_head(1140, 600, 0.9) + attendants() + vignette(0.5)
    wig = (f'<g transform="translate(1120,500) rotate(-12)"><path d="M-55,10 Q-62,-60 0,-64 Q62,-60 55,10 Q40,-24 0,-22 Q-40,-24 -55,10 Z" fill="#f2f0ea" stroke="{OUT}" stroke-width="2.5"/>'
           f'<ellipse cx="0" cy="-74" rx="28" ry="20" fill="#f2f0ea" stroke="{OUT}" stroke-width="2.5"/>'
           f'<path d="M-50,40 Q-52,130 0,160 Q52,130 50,40 Q36,74 0,76 Q-36,74 -50,40 Z" fill="#f4f2ec" stroke="{OUT}" stroke-width="2.5"/>'
           f'<path d="M-30,90 q4,30 0,52 M0,96 q4,34 0,58 M30,90 q-4,30 0,52 M-40,-40 q20,-10 40,-8 M0,-48 q22,-4 40,8" stroke="#cfcac0" stroke-width="2.5" fill="none"/>'
           f'<path d="M-36,52 Q-18,44 0,54 Q18,44 36,52" stroke="#e0dbd0" stroke-width="10" fill="none" stroke-linecap="round"/></g>')
    king, king_b = both(person, 960, 1000, 0.95, skin='wheat', dhoti='#f5efe0', border='#c0392b', head='crown', expr='smile', sash='#c0392b',
                        hands=((-100, -250), (160, -440)))
    (o1, o1b), (o2, o2b) = old_men('surprise', 'surprise', ((-60, -330), (60, -330)), ((-60, -330), (60, -330)), 420, 1500)
    save('s13', b, [('king', king, 'still', (960, 1000), king_b), ('wig', wig, 'still', (1120, 520)), ('o1', o1, 'still', (420, 1040), o1b), ('o2', o2, 'still', (1500, 1040), o2b)])

def s14():
    b = sky([(0, '#5aa7e0'), (0.6, '#bfe3f7'), (1, '#fdf0d0')]) + sun(1600, 180, 70)
    b += cloud(200, 150, 1.0) + cloud(1000, 120, 0.8, 0.85)
    b += hills(500, 60, '#9cc49a', 31) + fields(520, 640, 9)
    b += '<rect x="0" y="600" width="1920" height="120" fill="url(#water)"/>'
    b += kallanai(700)
    b += '<rect x="0" y="790" width="1920" height="290" fill="url(#water)"/>'
    b += ''.join(f'<path d="M{x},790 q10,40 0,80" stroke="#e8f6ff" stroke-width="10" fill="none" opacity="0.7"/>' for x in range(120, 1900, 130))
    # memorial: Karikalan on his elephant on a pedestal
    b += f'<rect x="1260" y="520" width="380" height="180" fill="url(#stone)" stroke="{OUT}" stroke-width="3"/>'
    rider = person(0, 0, 0.55, skin='#b08d57', dhoti='#c9a24f', dhoti2='#a8843a', border='#8a6a2a', head='crown', mustache='#5a4020', expr='calm', jewel=False,
                   hands=((-90, -250), (80, -360)), front=sword(80, -360, -70, 220))
    b += f'<g transform="translate(1450,520) scale(0.5)"><g transform="translate(-40,-330)">{rider}</g>{elephant(0, 0, 1.0, trunk="up")}</g>'
    b += boat(400, 940, 1.0) + boat(900, 1010, 0.8) + gopuram(300, 520, 0.4) + palm(80, 610, 260, 0.7, 15) + palm(1860, 610, 280, 0.7, -15)
    b += person(700, 600, 0.3, skin='brown', dhoti='#e8d3a8', head='turban', expr='smile', jewel=False, hands=((-60, -330), (60, -330)))
    b += egret(1100, 590, 0.6) + egret(1180, 585, 0.5, True)
    b += vignette(0.3)
    water = ''.join(f'<path d="M{x},{y} q20,-8 40,0" stroke="#d6f0ff" stroke-width="4" fill="none" opacity="0.8"/>' for x in range(60, 1900, 170) for y in (880, 960, 1040))
    bird = ''.join(f'<path d="M{x},{y} q12,-10 24,0 q12,-10 24,0" stroke="#2b1a0e" stroke-width="4" fill="none"/>' for x, y in ((0, 0), (60, 30), (120, 10)))
    save('s14', b, [('water', water, 'slide:60,0', (0, 0)), ('birds', f'<g transform="translate(200,300)">{bird}</g>', 'fly', (0, 0))])

def s15():
    b = sky([(0, '#f6a85c'), (0.5, '#fbd38d'), (1, '#fdebc8')]) + sun(960, 520, 160)
    b += hills(700, 70, '#c98a5a', 41) + kallanai(740)
    b += '<rect x="0" y="830" width="1920" height="250" fill="url(#water)"/>'
    b += ''.join(f'<g transform="translate({x},726) scale(0.35)">' + tiger_flag(0, 0, 1.0) + '</g>' for x in (120, 420, 1580, 1860))
    b += ''.join(f'<g transform="translate({x},726) scale(0.18)">{elephant(0, 0, 1.0, trunk="up", flip=x > 960)}</g>' for x in (260, 1700))
    b += ''.join(f'<path d="M{x},{y} q20,-8 40,0" stroke="#ffe0b0" stroke-width="4" fill="none" opacity="0.8"/>' for x, y in ((200, 900), (600, 960), (1300, 930), (1600, 1000)))
    b += vignette(0.4)
    king, king_b = both(person, 960, 1040, 1.0, skin='wheat', dhoti='#f5efe0', border='#c0392b', head='crown', mustache='#1d120a', expr='smile',
                        sash='#c0392b', hands=((-100, -250), (95, -330)), front=sword(95, -330, -80, 260))
    save('s15', b, [('flag', tiger_flag(1450, 520, 1.1), 'still', (1450, 520)), ('king', king, 'still', (960, 1040), king_b)])

def s16():
    b = sky([(0, '#4a0d0d'), (1, '#8e1b1b')])
    b += '<circle cx="960" cy="330" r="380" fill="url(#glow)" opacity="0.3"/>'
    b += tamil_text(960, 470, 'கதை பிடித்திருந்தால்', 72, '#fff3d6', sw=6)
    b += ('<g transform="translate(430,540)"><rect width="320" height="110" rx="55" fill="#ffffff"/>'
          '<path d="M60,78 L60,42 L78,42 L98,14 Q110,10 108,28 L104,42 L132,42 Q142,44 138,56 L128,80 Q124,86 116,86 L78,86 Z M44,44 h12 v42 h-12 Z" fill="#202020"/>'
          + tamil_text(225, 72, 'லைக்', 46, '#202020') + '</g>')
    b += ('<g transform="translate(800,540)"><rect width="320" height="110" rx="55" fill="#ffffff"/>'
          '<path d="M70,70 L130,40 M70,70 L130,96 M70,70" stroke="#202020" stroke-width="7"/><circle cx="70" cy="70" r="13" fill="#202020"/><circle cx="130" cy="40" r="13" fill="#202020"/><circle cx="130" cy="96" r="13" fill="#202020"/>'
          + tamil_text(230, 72, 'ஷேர்', 46, '#202020') + '</g>')
    b += ('<g transform="translate(1170,540)"><rect width="320" height="110" rx="55" fill="#e62117"/>' + tamil_text(160, 72, 'சப்ஸ்க்ரைப்', 42, '#ffffff') + '</g>')
    b += tamil_text(960, 800, 'மேலும் பல தமிழ் வரலாற்றுக் கதைகள்', 56, 'url(#gold)', sw=5)
    b += tamil_text(960, 920, 'நன்றி!', 90, 'url(#gold)', sw=7)
    save('s16', b, [('flag', tiger_flag(160, 160, 0.9), 'still', (160, 160))])

if __name__ == '__main__':
    import json
    only = sys.argv[1:] or [k for k in dir() if False]
    for f in (s01, s02, s03, s04, s05, s06, s07, s08, s09, s10, s11, s12, s13, s14, s15, s16):
        if not sys.argv[1:] or f.__name__ in sys.argv[1:]:
            f()
    old = json.load(open('scenes/layers.json')) if os.path.exists('scenes/layers.json') else {}
    old.update(LAYERS); json.dump(old, open('scenes/layers.json', 'w'), indent=1)
    print('ok', list(LAYERS))
