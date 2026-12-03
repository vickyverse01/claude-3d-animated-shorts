# Draws the 17 ஞானப்பழம் scene pictures into scenes/ (SVG + layers). Run from this folder.
import os, sys, math, random
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../.claude/skills/tamil-mythology-video/scripts'))
from art import *
os.makedirs('scenes', exist_ok=True)

# ---------- extra props ----------
def kailash_bg(night=False):
    if night:
        b = sky([(0, '#0d1b3d'), (0.6, '#2c3e72'), (1, '#6c7fb0')]) + stars(140, 4, 600)
    else:
        b = sky([(0, '#3f7fd1'), (0.55, '#9fd0f5'), (1, '#eaf4ff')])
        b += '<circle cx="1620" cy="200" r="180" fill="url(#glow)" opacity="0.8"/>'
        b += cloud(180, 190, 1.2, 0.8) + cloud(1350, 330, 0.9, 0.6)
    b += kailash(960, 760, 1300, 600, '#7d90b5', '#62759a')
    b += ranges(760, 120, '#a9bbd8', 21)
    b += '<path d="M0,820 Q480,770 960,790 Q1440,770 1920,815 L1920,1080 L0,1080 Z" fill="url(#snow)"/>'
    b += '<path d="M0,900 Q600,870 1200,890 Q1600,880 1920,900 L1920,1080 L0,1080 Z" fill="#dfe8f6"/>'
    return b

def globe(x, y, r, orbit=True):
    i = uid('gl')
    g = (f'<defs><clipPath id="{i}"><circle cx="{x}" cy="{y}" r="{r}"/></clipPath></defs>'
         f'<circle cx="{x}" cy="{y}" r="{r*1.6}" fill="url(#glow)" opacity="0.6"/>'
         f'<circle cx="{x}" cy="{y}" r="{r}" fill="#2e86de"/>'
         f'<g clip-path="url(#{i})" fill="#27ae60">'
         f'<path d="M{x-r*0.7},{y-r*0.6} q{r*0.4},-{r*0.2} {r*0.6},{r*0.1} q{r*0.1},{r*0.4} -{r*0.2},{r*0.6} q-{r*0.4},{r*0.1} -{r*0.5},-{r*0.3} Z"/>'
         f'<path d="M{x+r*0.1},{y-r*0.2} q{r*0.5},-{r*0.3} {r*0.8},{r*0.1} q-{r*0.1},{r*0.6} -{r*0.4},{r*0.9} q-{r*0.3},-{r*0.2} -{r*0.4},-{r*1.0} Z"/>'
         f'<path d="M{x-r*0.5},{y+r*0.35} q{r*0.3},0 {r*0.35},{r*0.3} q-{r*0.2},{r*0.3} -{r*0.45},{r*0.2} Z"/></g>'
         f'<circle cx="{x}" cy="{y}" r="{r}" fill="none" stroke="#fff" stroke-width="4" opacity="0.6"/>'
         f'<ellipse cx="{x-r*0.35}" cy="{y-r*0.4}" rx="{r*0.25}" ry="{r*0.15}" fill="#fff" opacity="0.35"/>')
    if orbit:
        g += (f'<ellipse cx="{x}" cy="{y}" rx="{r*1.9}" ry="{r*0.55}" fill="none" stroke="#fff3b0" stroke-width="5" stroke-dasharray="14 14" transform="rotate(-12 {x} {y})"/>'
              f'<path d="M{x+r*1.8},{y-r*0.6} l26,-4 l-14,22 Z" fill="#fff3b0" transform="rotate(-12 {x} {y})"/>')
    return g

def palm(x, by, h=260, s=1.0):
    p = [f'<path d="M{x},{by} Q{x+30*s},{by-h/2} {x+10*s},{by-h}" stroke="#7a5230" stroke-width="{16*s}" fill="none" stroke-linecap="round"/>']
    tx, ty = x + 10 * s, by - h
    for a in (-160, -125, -90, -55, -20, 15, 200):
        r = math.radians(a)
        ex, ey = tx + 120 * s * math.cos(r), ty + 120 * s * math.sin(r) + 30 * s
        mx, my = tx + 60 * s * math.cos(r), ty + 60 * s * math.sin(r) - 25 * s
        p.append(f'<path d="M{tx},{ty} Q{mx:.0f},{my:.0f} {ex:.0f},{ey:.0f}" stroke="#2e8b3e" stroke-width="{14*s}" fill="none" stroke-linecap="round"/>')
    return ''.join(p)

def tree(x, by, s=1.0, col='#2e8b3e'):
    return (f'<rect x="{x-10*s}" y="{by-90*s}" width="{20*s}" height="{90*s}" fill="#6d4c2f"/>'
            f'<circle cx="{x}" cy="{by-130*s}" r="{65*s}" fill="{col}"/><circle cx="{x-45*s}" cy="{by-100*s}" r="{45*s}" fill="{col}"/>'
            f'<circle cx="{x+45*s}" cy="{by-100*s}" r="{45*s}" fill="{col}"/>')

def notes(x, y, s=1.0):
    out = []
    for k, (dx, dy) in enumerate(((0, 0), (60, -50), (115, -10))):
        X, Y = x + dx * s, y + dy * s
        out.append(f'<g fill="#fff3b0" stroke="#fff3b0"><ellipse cx="{X}" cy="{Y}" rx="{13*s}" ry="{10*s}" transform="rotate(-20 {X} {Y})"/>'
                   f'<line x1="{X+11*s}" y1="{Y}" x2="{X+11*s}" y2="{Y-55*s}" stroke-width="{5*s}"/>'
                   f'<path d="M{X+11*s},{Y-55*s} q{20*s},{10*s} {22*s},{30*s}" fill="none" stroke-width="{5*s}"/></g>')
    return ''.join(out)

def thought(x, y, w, h, inner=''):
    return (f'<circle cx="{x-w*0.5-30}" cy="{y+h*0.65+70}" r="14" fill="#fff" opacity="0.95"/>'
            f'<circle cx="{x-w*0.5+5}" cy="{y+h*0.65+30}" r="22" fill="#fff" opacity="0.95"/>'
            f'<ellipse cx="{x}" cy="{y}" rx="{w}" ry="{h}" fill="#fff" opacity="0.95"/>' + inner)

def temple(x, base, s=1.0):
    g = [f'<g transform="translate({x},{base}) scale({s})">']
    g.append('<rect x="-150" y="-90" width="300" height="90" fill="#e8b04a"/><rect x="-150" y="-100" width="300" height="14" fill="#c0392b"/>')
    g.append('<rect x="-30" y="-70" width="60" height="70" rx="28" fill="#5d2e0c"/>')
    for k in range(5):
        w = 120 - k * 20; y = -100 - k * 42
        g.append(f'<path d="M{-w},{y} L{-w+14},{y-42} L{w-14},{y-42} L{w},{y} Z" fill="{"#f2c12e" if k%2==0 else "#e0a526"}" stroke="#b8860b" stroke-width="2"/>')
    g.append('<path d="M-30,-310 Q0,-350 30,-310 Z" fill="#f2c12e"/><circle cx="0" cy="-352" r="9" fill="#ffe27a"/>')
    g.append('<circle cx="0" cy="-200" r="120" fill="url(#glow)" opacity="0.5"/>')
    g.append('</g>')
    return ''.join(g)

def devotee(x, by, s=1.0, col='#e67e22', kavadi=True):
    g = (f'<g transform="translate({x},{by}) scale({s})">'
         f'<path d="M-14,0 L-10,-40 L10,-40 L14,0 Z" fill="#f0ead6"/>'
         f'<path d="M-16,-40 L16,-40 L12,-80 L-12,-80 Z" fill="{col}"/><circle cx="0" cy="-92" r="12" fill="#8d5524"/>')
    if kavadi:
        g += ('<path d="M-48,-100 Q0,-150 48,-100" stroke="#c0392b" stroke-width="7" fill="none"/>'
              '<line x1="-52" y1="-98" x2="52" y2="-98" stroke="#8a5a2b" stroke-width="6"/>'
              '<circle cx="-48" cy="-96" r="7" fill="#f2c12e"/><circle cx="48" cy="-96" r="7" fill="#f2c12e"/>'
              '<path d="M-20,-130 l20,-20 l20,20 Z" fill="#2ecc71"/>')
    return g + '</g>'

def save(name, body, fg=None):
    open(f'scenes/{name}.svg', 'w').write(doc(body))
    if fg is not None:
        open(f'scenes/{name}_fg.svg', 'w').write(doc(fg))

# ---------- scenes ----------
def s01():
    b = sky([(0, '#120a2e'), (0.6, '#3b1d5e'), (1, '#a8461f')]) + stars(160, 2, 650)
    b += '<circle cx="960" cy="330" r="330" fill="url(#glow)" opacity="0.8"/>'
    b += ''.join(f'<line x1="960" y1="330" x2="{960+520*math.cos(math.radians(a)):.0f}" y2="{330+520*math.sin(math.radians(a)):.0f}" stroke="#ffe27a" stroke-width="6" opacity="0.18"/>' for a in range(0, 360, 15))
    b += mango(960, 330, 1.7)
    b += ranges(930, 160, '#2a1240', 5) + ranges(1000, 90, '#1a0b2a', 9)
    b += '<path d="M1380,1080 Q1500,760 1640,720 Q1780,760 1900,1080 Z" fill="#140822"/>' + temple(1640, 726, 0.32)
    b += tamil_text(960, 800, 'ஞானப்பழம்', 150, 'url(#gold)', sw=10)
    b += tamil_text(960, 885, 'முருகன் பழனி மலை வந்த கதை', 56, '#fff3d6', sw=6)
    save('s01', b)

def s02():
    b = kailash_bg()
    b += ganesha(480, 905, 0.72)
    b += shiva(800, 900, 0.95)
    b += parvati(1080, 900, 0.88, hands=((-70, -250), (-20, -270)))
    b += murugan(1360, 905, 0.66)
    b += mouse(300, 905, 0.6) 
    save('s02', b)

def s03():
    b = kailash_bg()
    b += shiva(560, 900, 0.92, hands=((-95, -200), (110, -300)))
    b += parvati(830, 900, 0.85)
    b += cloud(1250, 860, 1.6, 0.95) + cloud(1500, 880, 1.2, 0.9)
    b += narada(1380, 880, 0.9, hands=((-40, -200), (40, -300)))
    fg = mango(1120, 420, 0.75)
    save('s03', b, fg)

def s04():
    b = kailash_bg()
    b += ganesha(420, 905, 0.72, hands=((-120, -250), (110, -300)))
    b += shiva(900, 900, 0.95, hands=((-95, -200), (95, -360)), front=trident(-95, -200) + mango(95, -400, 0.55))
    b += murugan(1380, 905, 0.66, hands=((-100, -300), (85, -215)))
    b += narada(1680, 900, 0.72)
    b += tamil_text(640, 260, '?', 160, '#fff3b0', sw=8) + tamil_text(1170, 260, '?', 160, '#fff3b0', sw=8)
    save('s04', b)

def s05():
    b = kailash_bg()
    b += globe(1250, 250, 115)
    b += mango(1510, 175, 0.45)
    b += ganesha(380, 905, 0.7)
    b += parvati(720, 900, 0.82)
    b += shiva(990, 900, 0.92, hands=((-95, -200), (120, -400)))
    b += murugan(1300, 905, 0.66, hands=((-80, -300), (85, -215)))
    b += narada(1620, 900, 0.75)
    save('s05', b)

def s06():
    b = kailash_bg()
    b += ganesha(260, 905, 0.6) + parvati(470, 900, 0.7) + shiva(680, 900, 0.75)
    b += '<path d="M1100,900 C1250,820 1400,600 1600,420" stroke="#fff" stroke-width="7" stroke-dasharray="4 22" stroke-linecap="round" fill="none" opacity="0.9"/>'
    rider = murugan(15, 25, 0.5, expr='smile', hands=((-90, -260), (95, -235)), front=vel(95, -235))
    fg = peacock_flying(1420, 700, 1.1, rider)
    save('s06', b, fg)

def s07():
    b = sky([(0, '#2e86de'), (0.55, '#7fc8f8'), (1, '#ffe3b3')])
    b += '<circle cx="960" cy="180" r="200" fill="url(#glow)"/><circle cx="960" cy="180" r="70" fill="#fff2b0"/>'
    b += cloud(200, 230, 1.2, 0.8) + cloud(1500, 260, 1.0, 0.7)
    # snow peaks (left), desert (middle), forest and sea (right)
    b += kailash(330, 900, 760, 460, '#8fa3c4', '#7388ab')
    b += '<path d="M0,880 Q300,850 620,890 L620,1080 L0,1080 Z" fill="url(#snow)"/>'
    b += '<path d="M560,900 Q720,800 900,880 Q1040,810 1240,890 L1240,1080 L560,1080 Z" fill="#e9b96e"/>'
    b += '<path d="M700,850 l40,-70 l40,70 Z M1020,860 l30,-55 l30,55 Z" fill="#d99a4e"/>'
    b += '<path d="M1180,900 Q1250,870 1330,890 L1330,1080 L1180,1080 Z" fill="#4f8f3a"/>'
    b += '<path d="M1300,885 L1920,860 L1920,1080 L1300,1080 Z" fill="#1f6fb2"/>'
    b += ''.join(f'<path d="M{x},{y} q20,-14 40,0 q20,-14 40,0" stroke="#bfe3ff" stroke-width="5" fill="none"/>' for x, y in ((1400, 930), (1580, 970), (1760, 920), (1480, 1030), (1780, 1020)))
    b += ''.join(tree(x, 900, 0.7, '#1e7a3a') for x in (1210, 1290))
    rider = murugan(15, 25, 0.5, expr='smile', hands=((-90, -260), (95, -235)), front=vel(95, -235))
    fg = peacock_flying(300, 500, 1.0, rider)
    save('s07', b, fg)

def s08():
    b = kailash_bg()
    b += ganesha(760, 905, 0.9, expr='closed', hands=((-80, -230), (80, -230)))
    b += mouse(1040, 905, 0.9, flip=True)
    inner = globe(1330, 300, 70, orbit=False) + tamil_text(1480, 340, '?', 130, '#c0392b', sw=0)
    b += thought(1380, 300, 230, 150, inner)
    save('s08', b)

def s09():
    b = kailash_bg()
    b += '<ellipse cx="960" cy="760" rx="560" ry="150" fill="none" stroke="#fff3b0" stroke-width="7" stroke-dasharray="20 18"/>'
    b += ''.join(f'<path d="M{x},{y} l28,0 l-14,-22 Z" fill="#fff3b0" transform="rotate({r} {x} {y})"/>' for x, y, r in ((960, 907, 0), (1515, 780, -80), (405, 740, 100), (960, 612, 180)))
    b += parvati(840, 740, 0.82, hands=((-30, -260), (30, -260)))
    b += shiva(1080, 740, 0.88, hands=((-30, -260), (88, -230)))
    fg = ganesha(960, 960, 0.5, hands=((-50, -300), (50, -300)))
    save('s09', b, fg)

def s10():
    b = kailash_bg()
    b += parvati(560, 900, 0.85)
    b += shiva(860, 900, 0.95, hands=((-95, -200), (175, -300)), front=trident(-95, -200) + mango(190, -330, 0.5))
    b += ganesha(1180, 905, 0.75, hands=((-150, -320), (120, -250)))
    b += narada(1570, 900, 0.8) + notes(1680, 360, 1.1)
    save('s10', b)

def s11():
    b = kailash_bg()
    b += ganesha(560, 905, 0.75, hold=mango(150, -300, 0.6), hands=((-120, -250), (130, -280)))
    b += mouse(330, 905, 0.6)
    b += murugan(1320, 905, 0.72, expr='frown', hands=((-60, -200), (85, -215)))
    b += '<path d="M1500,560 l40,-30 l-10,30 l40,-20" stroke="#c0392b" stroke-width="7" fill="none" stroke-linecap="round"/>'
    save('s11', b)

def s12():
    b = sky([(0, '#3b2a6b'), (0.5, '#c0607a'), (1, '#f6b26b')])
    b += '<circle cx="1500" cy="560" r="230" fill="url(#glow)" opacity="0.7"/>'
    b += kailash(500, 820, 1100, 520, '#6e6a9a', '#58547f')
    b += ranges(820, 100, '#8a6f9e', 31)
    b += '<path d="M0,860 Q960,820 1920,860 L1920,1080 L0,1080 Z" fill="#e6d8e8"/>'
    # discarded crown and robe on the ground
    b += '<g transform="translate(700,895)"><path d="M-130,0 Q-100,-60 0,-50 Q100,-60 140,0 Z" fill="#d35400"/><path d="M-80,-20 Q0,-55 90,-15" stroke="#f39c12" stroke-width="16" fill="none"/>'
    b += '<path d="M-40,-48 C-30,-60 -10,-70 0,-62" stroke="#f2c12e" stroke-width="6" fill="none"/></g>'
    b += f'<g transform="translate(560,900) rotate(-18) scale(0.55)">{crown(0)}</g>'
    b += murugan_ascetic(1060, 905, 0.78, expr='sad')
    b += '<path d="M1250,700 L1480,640" stroke="#fff3b0" stroke-width="6" stroke-dasharray="4 18" stroke-linecap="round"/>'
    b += '<path d="M1480,640 l-22,-12 l4,24 Z" fill="#fff3b0"/>'
    save('s12', b)

def s13():
    b = sky([(0, '#5fb3e8'), (0.6, '#bfe6f7'), (1, '#fff3d0')])
    b += '<circle cx="380" cy="230" r="200" fill="url(#glow)"/><circle cx="380" cy="230" r="70" fill="#fff2b0"/>'
    b += cloud(1300, 200, 1.0, 0.8)
    b += ranges(820, 120, '#7fb77e', 41)
    b += '<path d="M600,1080 Q780,620 1000,560 Q1240,610 1420,1080 Z" fill="#3f8f4a"/>'
    b += '<path d="M1000,560 Q1240,610 1420,1080 L1150,1080 Q1100,700 1000,560 Z" fill="#357a3f"/>'
    b += '<path d="M0,920 Q960,880 1920,920 L1920,1080 L0,1080 Z" fill="#5fa85a"/>'
    b += ''.join(palm(x, 960, h, 1) for x, h in ((180, 300), (360, 240), (1560, 280), (1760, 320)))
    b += ''.join(tree(x, 960, 0.8, '#2f7d3a') for x in (520, 1450))
    b += murugan_ascetic(1000, 575, 0.5, expr='closed', hands=((-30, -270), (30, -270)), front='')
    save('s13', b)

def s14():
    b = sky([(0, '#f39c12'), (0.5, '#f8c471'), (1, '#fdebd0')])
    b += '<circle cx="960" cy="200" r="260" fill="url(#glow)"/>'
    b += tamil_text(780, 250, 'பழம் நீ', 150, 'url(#gold)', sw=9)
    b += ranges(860, 120, '#b9a36a', 51)
    b += '<path d="M200,1080 Q600,780 960,760 Q1320,780 1720,1080 Z" fill="#6b8f3a"/>'
    b += parvati(660, 900, 0.85, hands=((-70, -250), (120, -290)))
    b += murugan_ascetic(960, 905, 0.72, expr='smile')
    b += shiva(1260, 900, 0.92, hands=((-120, -300), (88, -230)))
    save('s14', b)

def s15():
    b = sky([(0, '#4a2a6e'), (0.45, '#d35400'), (1, '#f8c471')])
    b += '<circle cx="960" cy="330" r="300" fill="url(#glow)" opacity="0.7"/>'
    b += ranges(860, 110, '#7a4a6a', 61)
    b += '<path d="M380,1080 Q700,520 960,470 Q1220,520 1540,1080 Z" fill="#3d5a2a"/>'
    b += temple(960, 480, 0.75)
    path = 'M960,490 L1080,580 L880,660 L1120,750 L840,840 L1180,940 L900,1080'
    b += f'<path d="{path}" stroke="#e8d3a8" stroke-width="26" fill="none" stroke-linejoin="round"/>'
    b += f'<path d="{path}" stroke="#bfa070" stroke-width="26" fill="none" stroke-dasharray="3 12" stroke-linejoin="round"/>'
    cols = ['#e67e22', '#f1c40f', '#c0392b', '#e67e22', '#d35400', '#f39c12', '#c0392b', '#e67e22']
    for k, (x, y, s) in enumerate(((1040, 572, 0.45), (960, 610, 0.5), (900, 652, 0.55), (1010, 700, 0.6), (1090, 745, 0.65), (930, 800, 0.7), (870, 840, 0.75), (1100, 915, 0.8))):
        b += devotee(x, y, s, cols[k % len(cols)], kavadi=(k % 2 == 0))
    save('s15', b)

def s16():
    b = sky([(0, '#fbe3b8'), (0.6, '#f8c471'), (1, '#f39c12')])
    b += '<circle cx="960" cy="420" r="520" fill="url(#glow)" opacity="0.8"/>'
    b += kailash(960, 820, 1400, 420, '#c9a27a', '#b38d66')
    b += '<path d="M0,860 Q960,820 1920,860 L1920,1080 L0,1080 Z" fill="#f5deb3"/>'
    b += ganesha(520, 905, 0.72, hold=mango(150, -300, 0.55), hands=((-120, -250), (130, -280)))
    b += shiva(820, 900, 0.92) + parvati(1090, 900, 0.86)
    b += murugan(1380, 905, 0.68)
    save('s16', b)

def s17():
    b = sky([(0, '#4a0d0d'), (1, '#8e1b1b')])
    b += '<circle cx="960" cy="300" r="380" fill="url(#glow)" opacity="0.35"/>'
    b += vel(960, 470, 330)
    b += tamil_text(960, 640, 'கதை பிடித்திருந்தால்', 72, '#fff3d6', sw=6)
    # like button + subscribe button
    b += ('<g transform="translate(560,700)"><rect width="340" height="110" rx="55" fill="#ffffff"/>'
          '<path d="M60,78 L60,42 L78,42 L98,14 Q110,10 108,28 L104,42 L132,42 Q142,44 138,56 L128,80 Q124,86 116,86 L78,86 Z M44,44 h12 v42 h-12 Z" fill="#202020"/>'
          + tamil_text(235, 72, 'லைக்', 48, '#202020', weight='bold') + '</g>')
    b += ('<g transform="translate(1020,700)"><rect width="340" height="110" rx="55" fill="#e62117"/>'
          + tamil_text(170, 72, 'சப்ஸ்க்ரைப்', 44, '#ffffff', weight='bold') + '</g>')
    b += tamil_text(960, 940, 'வெற்றிவேல் முருகனுக்கு அரோகரா!', 64, 'url(#gold)', sw=6)
    save('s17', b)

if __name__ == '__main__':
    for f in (s01, s02, s03, s04, s05, s06, s07, s08, s09, s10, s11, s12, s13, s14, s15, s16, s17):
        f()
    print('ok')
