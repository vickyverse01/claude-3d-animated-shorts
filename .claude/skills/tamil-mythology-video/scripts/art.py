import math, random

W, H = 1920, 1080
_id = [0]
def uid(p='g'):
    _id[0] += 1
    return f'{p}{_id[0]}'

TAMIL_FONT = "Noto Sans Tamil, FreeSans"   # Noto Sans Tamil (apt: fonts-noto-core) when installed, else FreeSans

COMMON_DEFS = '''
<radialGradient id="halo" cx="50%" cy="50%" r="50%">
  <stop offset="0" stop-color="#fff6c8" stop-opacity="0.95"/>
  <stop offset="0.55" stop-color="#ffd86b" stop-opacity="0.55"/>
  <stop offset="1" stop-color="#ffb300" stop-opacity="0"/>
</radialGradient>
<radialGradient id="glow" cx="50%" cy="50%" r="50%">
  <stop offset="0" stop-color="#fffbe0" stop-opacity="1"/>
  <stop offset="0.35" stop-color="#ffe27a" stop-opacity="0.6"/>
  <stop offset="1" stop-color="#ffb300" stop-opacity="0"/>
</radialGradient>
<radialGradient id="mango" cx="38%" cy="35%" r="70%">
  <stop offset="0" stop-color="#fffbd0"/>
  <stop offset="0.35" stop-color="#ffd23f"/>
  <stop offset="1" stop-color="#e07b00"/>
</radialGradient>
<linearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#fff0a0"/>
  <stop offset="0.5" stop-color="#f2c12e"/>
  <stop offset="1" stop-color="#b8860b"/>
</linearGradient>
<linearGradient id="snow" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#ffffff"/>
  <stop offset="1" stop-color="#c9d6ee"/>
</linearGradient>
'''

def doc(body, defs=''):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" '
            f'width="{W}" height="{H}"><defs>{COMMON_DEFS}{defs}</defs>{body}</svg>')

# ---------- backgrounds ----------
def sky(stops):
    i = uid('sky')
    st = ''.join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in stops)
    return (f'<defs><linearGradient id="{i}" x1="0" y1="0" x2="0" y2="1">{st}</linearGradient></defs>'
            f'<rect width="{W}" height="{H}" fill="url(#{i})"/>')

def stars(n=120, seed=1, ymax=700, op=0.9):
    r = random.Random(seed)
    out = []
    for _ in range(n):
        x, y = r.uniform(0, W), r.uniform(0, ymax)
        rad = r.choice([1.2, 1.6, 2.2, 3])
        out.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{rad}" fill="#fffbe8" opacity="{r.uniform(0.4, op):.2f}"/>')
    return ''.join(out)

def cloud(x, y, s=1.0, op=0.9, col='#ffffff'):
    parts = [(0, 0, 60), (55, -25, 70), (120, 0, 55), (60, 15, 60), (-45, 15, 42), (165, 18, 40)]
    c = ''.join(f'<circle cx="{px}" cy="{py}" r="{pr}"/>' for px, py, pr in parts)
    return f'<g transform="translate({x},{y}) scale({s})" fill="{col}" opacity="{op}">{c}</g>'

def kailash(x, base, w=900, h=520, rock='#5b6d8f', shade='#465673'):
    top = base - h
    return (f'<path d="M{x-w/2},{base} L{x-w*0.12},{top+60} L{x},{top} L{x+w*0.14},{top+70} L{x+w/2},{base} Z" fill="{rock}"/>'
            f'<path d="M{x},{top} L{x+w*0.14},{top+70} L{x+w/2},{base} L{x+w*0.05},{base} Z" fill="{shade}"/>'
            f'<path d="M{x-w*0.12},{top+60} L{x},{top} L{x+w*0.14},{top+70} L{x+w*0.09},{top+120} '
            f'L{x+w*0.04},{top+95} L{x-w*0.02},{top+140} L{x-w*0.06},{top+100} L{x-w*0.1},{top+125} Z" fill="url(#snow)"/>')

def ranges(base, peaks, col, seed=3):
    r = random.Random(seed)
    pts = [f'M0,{H}', f'L0,{base}']
    x = 0
    while x < W:
        x2 = x + r.uniform(120, 260)
        pts.append(f'L{(x + x2)/2:.0f},{base - r.uniform(peaks*0.5, peaks):.0f} L{x2:.0f},{base - r.uniform(0, peaks*0.25):.0f}')
        x = x2
    pts.append(f'L{W},{H} Z')
    return f'<path d="{" ".join(pts)}" fill="{col}"/>'

def mango(x, y, s=1.0, glow=True):
    g = f'<circle cx="0" cy="0" r="150" fill="url(#glow)"/>' if glow else ''
    return (f'<g transform="translate({x},{y}) scale({s})">{g}'
            f'<path d="M0,-58 C45,-60 62,-10 50,30 C38,68 -10,72 -38,48 C-62,26 -55,-20 -35,-40 C-25,-52 -12,-57 0,-58 Z" fill="url(#mango)"/>'
            f'<path d="M2,-58 Q8,-75 18,-82" stroke="#6b4423" stroke-width="5" fill="none" stroke-linecap="round"/>'
            f'<path d="M16,-80 Q50,-100 72,-78 Q44,-62 16,-80 Z" fill="#3d9b4a"/>'
            f'<ellipse cx="-14" cy="-22" rx="12" ry="20" fill="#fffde8" opacity="0.6" transform="rotate(25 -14 -22)"/></g>')

# ---------- props ----------
def vel(x, y, length=330):
    # spear held at (x,y); shaft goes up
    t = y - length
    return (f'<line x1="{x}" y1="{y+70}" x2="{x}" y2="{t+40}" stroke="#8a5a2b" stroke-width="9" stroke-linecap="round"/>'
            f'<path d="M{x},{t-70} Q{x+34},{t-5} {x},{t+45} Q{x-34},{t-5} {x},{t-70} Z" fill="url(#gold)" stroke="#a0740a" stroke-width="3"/>'
            f'<path d="M{x},{t-50} L{x},{t+30}" stroke="#fff3b0" stroke-width="3"/>'
            f'<circle cx="{x}" cy="{t+48}" r="9" fill="#c0392b" stroke="#f2c12e" stroke-width="3"/>')

def staff(x, y, length=420):
    return (f'<line x1="{x}" y1="{y+150}" x2="{x}" y2="{y-length+150}" stroke="#7a4a1f" stroke-width="11" stroke-linecap="round"/>'
            f'<circle cx="{x}" cy="{y-length+150}" r="10" fill="#b8860b"/>')

def trident(x, y, length=520):
    t = y - length
    return (f'<line x1="{x}" y1="{y+80}" x2="{x}" y2="{t+40}" stroke="#6d6d6d" stroke-width="9"/>'
            f'<path d="M{x-45},{t-10} Q{x-45},{t+45} {x},{t+45} Q{x+45},{t+45} {x+45},{t-10}" fill="none" stroke="#9aa3ad" stroke-width="9"/>'
            f'<path d="M{x},{t-40} L{x},{t+45}" stroke="#9aa3ad" stroke-width="9"/>'
            f'<path d="M{x-45},{t-30} l-10,25 h20 Z M{x},{t-65} l-11,28 h22 Z M{x+45},{t-30} l-10,25 h20 Z" fill="#c5ccd4"/>'
            f'<ellipse cx="{x}" cy="{t+80}" rx="18" ry="12" fill="#c0392b"/>')

# ---------- faces / heads ----------
def face(kind='smile', cy=-410, hair='#2b1a12'):
    e = []
    if kind == 'closed':
        e.append(f'<path d="M-26,{cy-4} Q-17,{cy+4} -8,{cy-4} M8,{cy-4} Q17,{cy+4} 26,{cy-4}" stroke="{hair}" stroke-width="4" fill="none" stroke-linecap="round"/>')
    else:
        e.append(f'<ellipse cx="-17" cy="{cy-4}" rx="5.5" ry="7" fill="#20140c"/><ellipse cx="17" cy="{cy-4}" rx="5.5" ry="7" fill="#20140c"/>')
        e.append(f'<circle cx="-15" cy="{cy-7}" r="1.8" fill="#fff"/><circle cx="19" cy="{cy-7}" r="1.8" fill="#fff"/>')
    if kind == 'frown':
        e.append(f'<path d="M-29,{cy-24} L-9,{cy-16} M29,{cy-24} L9,{cy-16}" stroke="{hair}" stroke-width="5" stroke-linecap="round"/>')
        e.append(f'<path d="M-13,{cy+26} Q0,{cy+16} 13,{cy+26}" stroke="#7a2e1e" stroke-width="4" fill="none" stroke-linecap="round"/>')
    elif kind == 'sad':
        e.append(f'<path d="M-28,{cy-17} L-10,{cy-24} M28,{cy-17} L10,{cy-24}" stroke="{hair}" stroke-width="4" stroke-linecap="round"/>')
        e.append(f'<path d="M-12,{cy+27} Q0,{cy+19} 12,{cy+27}" stroke="#7a2e1e" stroke-width="4" fill="none" stroke-linecap="round"/>')
    else:
        e.append(f'<path d="M-28,{cy-20} Q-18,{cy-26} -8,{cy-20} M8,{cy-20} Q18,{cy-26} 28,{cy-20}" stroke="{hair}" stroke-width="4" fill="none" stroke-linecap="round"/>')
        e.append(f'<path d="M-14,{cy+20} Q0,{cy+32} 14,{cy+20}" stroke="#9b3a2a" stroke-width="4" fill="none" stroke-linecap="round"/>')
        e.append(f'<circle cx="-30" cy="{cy+12}" r="9" fill="#ff7b7b" opacity="0.28"/><circle cx="30" cy="{cy+12}" r="9" fill="#ff7b7b" opacity="0.28"/>')
    e.append(f'<path d="M-3,{cy+2} Q0,{cy+11} 4,{cy+8}" stroke="#b07a55" stroke-width="3" fill="none" stroke-linecap="round"/>')
    return ''.join(e)

def crown(cy=-410, w=42):
    top = cy - 135
    return (f'<path d="M{-w},{cy-30} L{-w+6},{cy-95} Q0,{top} {w-6},{cy-95} L{w},{cy-30} Q0,{cy-42} {-w},{cy-30} Z" fill="url(#gold)" stroke="#a0740a" stroke-width="2.5"/>'
            f'<path d="M{-w},{cy-30} Q0,{cy-46} {w},{cy-30}" stroke="#c0392b" stroke-width="7" fill="none"/>'
            f'<circle cx="0" cy="{cy-72}" r="10" fill="#c0392b" stroke="#fff0a0" stroke-width="3"/>'
            f'<circle cx="-20" cy="{cy-62}" r="5" fill="#27ae60"/><circle cx="20" cy="{cy-62}" r="5" fill="#27ae60"/>'
            f'<circle cx="0" cy="{top+6}" r="8" fill="url(#gold)" stroke="#a0740a" stroke-width="2"/>')

# ---------- generic divine figure (local coords, feet at y=0, head centre y=-410) ----------
def figure(cx, by, s=1.0, skin='#f2c094', robe='#c0392b', upper=None, trim='#f2c12e',
           head='crown', expr='smile', hands=((-88, -205), (88, -205)), back='', front='',
           hs=1.0, beard=False, flip=False, halo=True, hair='#2b1a12', ascetic=False):
    p = []
    hc = -410
    if halo:
        p.append(f'<circle cx="0" cy="{hc-15}" r="{110*hs}" fill="url(#halo)"/>')
    p.append(back)
    if head == 'parvati':
        p.append(f'<path d="M-50,-430 Q-80,-300 -60,-230 L60,-230 Q80,-300 50,-430 Z" fill="{hair}"/>')
    # feet
    p.append(f'<ellipse cx="-28" cy="-6" rx="22" ry="10" fill="{skin}"/><ellipse cx="28" cy="-6" rx="22" ry="10" fill="{skin}"/>')
    if ascetic:
        # bare legs + loincloth
        p.append(f'<path d="M-50,-215 L-42,-10 L-14,-10 L-8,-150 L8,-150 L14,-10 L42,-10 L50,-215 Z" fill="{skin}"/>')
        p.append(f'<path d="M-62,-225 L62,-225 L56,-170 Q0,-120 -56,-170 Z" fill="{robe}"/>')
        p.append(f'<path d="M-18,-170 L18,-170 L12,-110 L-12,-110 Z" fill="{robe}"/>')
        p.append(f'<rect x="-64" y="-232" width="128" height="12" rx="6" fill="#8e3b0f"/>')
    else:
        p.append(f'<path d="M-68,-215 Q-86,-100 -100,-12 Q0,4 100,-12 Q86,-100 68,-215 Z" fill="{robe}"/>')
        p.append(f'<path d="M-98,-28 Q0,-12 98,-28" stroke="{trim}" stroke-width="10" fill="none"/>')
        p.append(f'<path d="M-10,-205 L-14,-25 M10,-205 L14,-25" stroke="{trim}" stroke-width="5" opacity="0.6"/>')
        p.append(f'<rect x="-70" y="-228" width="140" height="18" rx="8" fill="url(#gold)"/>')
    torso_col = upper if upper else skin
    p.append(f'<path d="M-60,-345 Q-74,-280 -66,-215 L66,-215 Q74,-280 60,-345 Q0,-362 -60,-345 Z" fill="{torso_col}"/>')
    if upper:
        p.append(f'<path d="M-60,-345 L60,-345" stroke="{trim}" stroke-width="6"/>')
    # arms
    for sx, (hx, hy) in ((-58, hands[0]), (58, hands[1])):
        ex = sx + (hx - sx) * 0.5 + (18 if sx > 0 else -18)
        ey = -335 + (hy + 335) * 0.5
        p.append(f'<path d="M{sx},-335 Q{ex},{ey} {hx},{hy}" stroke="{skin}" stroke-width="25" fill="none" stroke-linecap="round"/>')
        p.append(f'<circle cx="{hx}" cy="{hy}" r="14" fill="{skin}"/>')
        bx = sx + (hx - sx) * 0.82; by_ = -335 + (hy + 335) * 0.82
        p.append(f'<circle cx="{bx:.0f}" cy="{by_:.0f}" r="9" fill="none" stroke="#f2c12e" stroke-width="5"/>')
    p.append(f'<rect x="-15" y="-372" width="30" height="34" fill="{skin}"/>')
    if not ascetic:
        p.append('<path d="M-42,-347 Q0,-292 42,-347" stroke="#f2c12e" stroke-width="7" fill="none"/>'
                 '<circle cx="0" cy="-312" r="9" fill="#c0392b" stroke="#f2c12e" stroke-width="3"/>')
    else:
        p.append('<path d="M-40,-347 Q0,-300 40,-347" stroke="#5d2e0c" stroke-width="4" fill="none" stroke-dasharray="2 7" stroke-linecap="round"/>')
    # head group (scaled about head centre)
    hp = []
    if head in ('crown', 'parvati'):
        hp.append(f'<circle cx="0" cy="{hc-4}" r="52" fill="{hair}"/>')
    if head == 'shiva':
        hp.append(f'<ellipse cx="0" cy="{hc-78}" rx="30" ry="42" fill="#5a3b22"/>'
                  f'<path d="M-18,{hc-100} Q0,{hc-60} 18,{hc-100} M-24,{hc-70} Q0,{hc-50} 24,{hc-70}" stroke="#3e2716" stroke-width="3" fill="none"/>'
                  f'<path d="M14,{hc-118} Q46,{hc-108} 40,{hc-76} Q34,{hc-100} 14,{hc-118} Z" fill="#fdfdf3"/>'
                  f'<circle cx="0" cy="{hc-4}" r="52" fill="#5a3b22"/>')
    if head == 'bun':
        hp.append(f'<ellipse cx="0" cy="{hc-62}" rx="22" ry="20" fill="#e8e4dc"/><circle cx="0" cy="{hc-6}" r="51" fill="#e8e4dc"/>')
    hp.append(f'<ellipse cx="-48" cy="{hc}" rx="9" ry="14" fill="{skin}"/><ellipse cx="48" cy="{hc}" rx="9" ry="14" fill="{skin}"/>')
    hp.append(f'<circle cx="0" cy="{hc}" r="48" fill="{skin}"/>')
    if head in ('crown', 'parvati'):
        hp.append(f'<path d="M-47,{hc-12} Q-40,{hc-50} 0,{hc-50} Q40,{hc-50} 47,{hc-12} Q30,{hc-36} 0,{hc-34} Q-30,{hc-36} -47,{hc-12} Z" fill="{hair}"/>')
    hp.append(face(expr, hc, hair if head != 'bun' else '#7a6a5a'))
    if head in ('shiva', 'bun', 'shaven'):
        hp.append(f'<path d="M-24,{hc-34} H24 M-26,{hc-26} H26 M-24,{hc-18} H24" stroke="#ffffff" stroke-width="3.5" opacity="0.9"/>'
                  f'<circle cx="0" cy="{hc-27}" r="4" fill="#d0312d"/>')
    else:
        hp.append(f'<path d="M0,{hc-36} L0,{hc-18}" stroke="#d0312d" stroke-width="5" stroke-linecap="round"/>')
    if head == 'shiva':
        hp.append(f'<ellipse cx="0" cy="{hc-40}" rx="3" ry="7" fill="#d0312d"/>')
    if beard:
        hp.append(f'<path d="M-44,{hc+4} Q-40,{hc+95} 0,{hc+110} Q40,{hc+95} 44,{hc+4} Q30,{hc+40} 0,{hc+40} Q-30,{hc+40} -44,{hc+4} Z" fill="#eeeae2"/>'
                  f'<path d="M-14,{hc+22} Q0,{hc+30} 14,{hc+22}" stroke="#9b3a2a" stroke-width="3" fill="none"/>')
    if head in ('crown', 'parvati'):
        hp.append(crown(hc))
    if head == 'parvati':
        hp.append(f'<circle cx="-46" cy="{hc+18}" r="6" fill="#f2c12e"/><circle cx="46" cy="{hc+18}" r="6" fill="#f2c12e"/>'
                  f'<circle cx="0" cy="{hc-22}" r="4" fill="#d0312d"/>')
    p.append(f'<g transform="translate(0,{hc}) scale({hs}) translate(0,{-hc})">{"".join(hp)}</g>')
    if head == 'shiva':
        p.append('<path d="M-60,-340 Q-30,-300 0,-305 Q30,-300 55,-335 Q70,-350 78,-372" stroke="#2e7d32" stroke-width="11" fill="none" stroke-linecap="round"/>'
                 '<ellipse cx="80" cy="-380" rx="13" ry="9" fill="#2e7d32"/>')
    p.append(front)
    sx = -s if flip else s
    return f'<g transform="translate({cx},{by}) scale({sx},{s})">{"".join(p)}</g>'

# ---------- characters ----------
def shiva(cx, by, s=1.0, **kw):
    hands = kw.pop('hands', ((-95, -200), (88, -230)))
    front = kw.pop('front', trident(-95, -200))
    stripes = ''.join(f'<path d="M{x},-190 q10,35 0,70" stroke="#5a2d0c" stroke-width="7" fill="none"/>' for x in (-60, -30, 0, 30, 60))
    return figure(cx, by, s, skin='#8fb3d9', robe='#e39b3b', trim='#7a4a1f', head='shiva',
                  hands=hands, front=stripes + front, **kw)

def parvati(cx, by, s=1.0, **kw):
    hands = kw.pop('hands', ((-70, -250), (70, -250)))
    return figure(cx, by, s, skin='#f2c094', robe='#1e8449', upper='#c0392b', trim='#f2c12e',
                  head='parvati', hands=hands, **kw)

def murugan(cx, by, s=0.62, **kw):
    hands = kw.pop('hands', ((-80, -230), (85, -215)))
    front = kw.pop('front', vel(85, -215))
    return figure(cx, by, s, skin='#f5c39a', robe='#d35400', upper='#f39c12', trim='#c0392b',
                  head='crown', hands=hands, hs=1.25, front=front, **kw)

def murugan_ascetic(cx, by, s=0.62, **kw):
    hands = kw.pop('hands', ((-75, -230), (85, -220)))
    front = kw.pop('front', staff(85, -220))
    return figure(cx, by, s, skin='#f5c39a', robe='#e67e22', head='shaven', ascetic=True,
                  hands=hands, hs=1.25, front=front, **kw)

def narada(cx, by, s=1.0, **kw):
    veena = ('<g><line x1="-120" y1="-90" x2="110" y2="-420" stroke="#7a4a1f" stroke-width="14" stroke-linecap="round"/>'
             '<circle cx="-110" cy="-105" r="48" fill="#d35400" stroke="#7a4a1f" stroke-width="5"/>'
             '<circle cx="95" cy="-395" r="30" fill="#d35400" stroke="#7a4a1f" stroke-width="4"/>'
             '<line x1="-100" y1="-110" x2="98" y2="-395" stroke="#f2c12e" stroke-width="2"/></g>')
    hands = kw.pop('hands', ((-40, -200), (40, -300)))
    return figure(cx, by, s, skin='#f1c39a', robe='#f0ead6', upper='#e67e22', trim='#e67e22',
                  head='bun', beard=True, hands=hands, front=veena + kw.pop('front', ''), **kw)

def ganesha(cx, by, s=1.0, expr='smile', hold='', flip=False, halo=True, hands=((-120, -250), (120, -250))):
    sk, ear = '#f0a77c', '#e48d63'
    hc = -405
    p = []
    if halo:
        p.append(f'<circle cx="0" cy="{hc-20}" r="140" fill="url(#halo)"/>')
    p.append(f'<ellipse cx="-30" cy="-6" rx="26" ry="11" fill="{sk}"/><ellipse cx="30" cy="-6" rx="26" ry="11" fill="{sk}"/>')
    p.append(f'<path d="M-102,-200 Q-115,-90 -108,-12 Q0,6 108,-12 Q115,-90 102,-200 Q0,-170 -102,-200 Z" fill="#f4c430"/>')
    p.append('<path d="M-106,-28 Q0,-10 106,-28" stroke="#c0392b" stroke-width="12" fill="none"/>')
    p.append(f'<ellipse cx="0" cy="-322" rx="80" ry="42" fill="{sk}"/>')
    p.append(f'<circle cx="0" cy="-245" r="102" fill="{sk}"/>')
    p.append('<path d="M-70,-330 Q-10,-250 60,-170" stroke="#c0392b" stroke-width="16" fill="none"/>')
    p.append('<rect x="-104" y="-205" width="208" height="20" rx="9" fill="url(#gold)"/>')
    p.append('<circle cx="0" cy="-225" r="6" fill="#c97a52"/>')
    for sx, (hx, hy) in ((-72, hands[0]), (72, hands[1])):
        ex = sx + (hx - sx) * 0.5 + (22 if sx > 0 else -22); ey = -330 + (hy + 330) * 0.5
        p.append(f'<path d="M{sx},-330 Q{ex},{ey} {hx},{hy}" stroke="{sk}" stroke-width="30" fill="none" stroke-linecap="round"/>')
        p.append(f'<circle cx="{hx}" cy="{hy}" r="17" fill="{sk}"/>')
    # head
    p.append(f'<ellipse cx="-82" cy="{hc+5}" rx="50" ry="64" fill="{ear}"/><ellipse cx="82" cy="{hc+5}" rx="50" ry="64" fill="{ear}"/>')
    p.append(f'<ellipse cx="-86" cy="{hc+8}" rx="30" ry="42" fill="#f4b6a0"/><ellipse cx="86" cy="{hc+8}" rx="30" ry="42" fill="#f4b6a0"/>')
    p.append(f'<circle cx="0" cy="{hc}" r="70" fill="{sk}"/>')
    p.append(f'<path d="M0,{hc+15} C6,{hc+80} -40,{hc+100} -36,{hc+140} C-33,{hc+165} -5,{hc+160} -12,{hc+142}" stroke="{sk}" stroke-width="32" fill="none" stroke-linecap="round"/>')
    for k in range(4):
        y = hc + 50 + k * 22
        p.append(f'<path d="M-14,{y} q10,6 20,0" stroke="#c97a52" stroke-width="3" fill="none" transform="translate({-k*8},0)"/>')
    p.append(f'<path d="M22,{hc+22} Q48,{hc+40} 44,{hc+62} Q32,{hc+44} 14,{hc+34} Z" fill="#fffdf3"/>')
    p.append(f'<path d="M-22,{hc+22} Q-32,{hc+30} -30,{hc+36} Q-24,{hc+32} -16,{hc+32} Z" fill="#fffdf3"/>')
    if expr == 'closed':
        p.append(f'<path d="M-36,{hc-8} Q-26,{hc} -16,{hc-8} M16,{hc-8} Q26,{hc} 36,{hc-8}" stroke="#3a2010" stroke-width="4" fill="none" stroke-linecap="round"/>')
    else:
        p.append(f'<ellipse cx="-26" cy="{hc-8}" rx="6" ry="8" fill="#20140c"/><ellipse cx="26" cy="{hc-8}" rx="6" ry="8" fill="#20140c"/>'
                 f'<circle cx="-24" cy="{hc-11}" r="2" fill="#fff"/><circle cx="28" cy="{hc-11}" r="2" fill="#fff"/>')
    p.append(f'<path d="M-30,{hc-40} H30 M-32,{hc-32} H32" stroke="#fff" stroke-width="4" opacity="0.9"/><circle cx="0" cy="{hc-36}" r="6" fill="#d0312d"/>')
    p.append(crown(hc - 14, 48))
    p.append(hold)
    sx = -s if flip else s
    return f'<g transform="translate({cx},{by}) scale({sx},{s})">{"".join(p)}</g>'

def mouse(cx, by, s=1.0, flip=False):
    sx = -s if flip else s
    return (f'<g transform="translate({cx},{by}) scale({sx},{s})">'
            '<path d="M-60,-20 Q-110,-10 -130,-40" stroke="#8d8d99" stroke-width="5" fill="none" stroke-linecap="round"/>'
            '<ellipse cx="0" cy="-35" rx="62" ry="38" fill="#9a9aa8"/>'
            '<circle cx="58" cy="-52" r="28" fill="#a8a8b6"/>'
            '<circle cx="48" cy="-80" r="14" fill="#a8a8b6"/><circle cx="48" cy="-80" r="8" fill="#f4b6c2"/>'
            '<circle cx="66" cy="-58" r="4" fill="#20140c"/><circle cx="86" cy="-48" r="5" fill="#e88a9a"/>'
            '<ellipse cx="-20" cy="-4" rx="10" ry="5" fill="#8d8d99"/><ellipse cx="25" cy="-4" rx="10" ry="5" fill="#8d8d99"/>'
            '<path d="M5,-45 Q20,-35 15,-15" stroke="#c0392b" stroke-width="6" fill="none"/></g>')

def _eye(x, y, s=1.0, rot=0):
    return (f'<g transform="translate({x:.1f},{y:.1f}) rotate({rot:.1f}) scale({s})">'
            '<ellipse rx="17" ry="24" fill="#d4ac0d"/><ellipse rx="12" ry="17" fill="#138d75"/>'
            '<ellipse rx="7" ry="10" fill="#1b4f72"/><ellipse rx="3.5" ry="5" fill="#0b1d33"/></g>')

def peacock_flying(cx, cy, s=1.0, rider='', flip=False):
    p = []
    # trailing tail
    p.append('<path d="M-40,-5 C-160,-60 -330,-50 -470,-10 C-330,40 -160,50 -40,15 Z" fill="#1e8449"/>')
    p.append('<path d="M-40,0 C-170,-30 -320,-25 -430,-6 C-320,15 -170,25 -40,8 Z" fill="#27ae60" opacity="0.8"/>')
    for i, t in enumerate([0.25, 0.42, 0.58, 0.72, 0.86, 0.98]):
        x = -40 - 430 * t
        for dy in ((-22, 22) if t < 0.95 else (0,)):
            p.append(_eye(x, dy * (0.6 + t), 0.8 + 0.3 * t, 90))
    # wing (behind rider)
    p.append('<g transform="translate(-55,10)"><path d="M-50,-10 C-90,-120 -60,-210 -10,-250 C0,-170 40,-90 60,-15 C20,5 -20,5 -50,-10 Z" fill="#b9770e"/>')
    p.append('<path d="M-30,-40 C-55,-120 -40,-180 -12,-215 C-5,-150 20,-90 35,-30 Z" fill="#d68910"/>')
    for k in range(5):
        p.append(f'<path d="M{-40+k*8},{-60-k*35} q30,10 50,0" stroke="#7e5109" stroke-width="3" fill="none"/>')
    p.append('</g>')
    p.append(rider)
    # body
    p.append('<ellipse cx="0" cy="0" rx="85" ry="42" fill="#1f5fbf"/>')
    p.append('<path d="M50,-15 C80,-40 85,-90 100,-120 L122,-112 C108,-80 112,-30 80,10 Z" fill="#1f5fbf"/>')
    p.append('<circle cx="112" cy="-125" r="20" fill="#2471d6"/>')
    p.append('<path d="M128,-128 L156,-120 L128,-114 Z" fill="#e67e22"/>')
    p.append('<ellipse cx="116" cy="-130" rx="6" ry="4" fill="#fff"/><circle cx="117" cy="-130" r="2.5" fill="#000"/>')
    for a in (-30, -10, 10):
        r = math.radians(a)
        x2, y2 = 108 + 40 * math.sin(r), -142 - 40 * math.cos(r)
        p.append(f'<line x1="108" y1="-142" x2="{x2:.0f}" y2="{y2:.0f}" stroke="#1f5fbf" stroke-width="3"/><circle cx="{x2:.0f}" cy="{y2:.0f}" r="6" fill="#2ecc71"/>')
    p.append('<path d="M10,40 L-10,80 M30,38 L20,80" stroke="#b9770e" stroke-width="6" stroke-linecap="round"/>')
    sx = -s if flip else s
    return f'<g transform="translate({cx},{cy}) scale({sx},{s})">{"".join(p)}</g>'

def tamil_text(x, y, txt, size=64, fill='#ffe27a', anchor='middle', weight='bold', stroke='#3b1a00', sw=0, extra=''):
    st = f' stroke="{stroke}" stroke-width="{sw}" paint-order="stroke"' if sw else ''
    return (f'<text x="{x}" y="{y}" font-family="{TAMIL_FONT}" font-size="{size}" font-weight="{weight}" '
            f'fill="{fill}" text-anchor="{anchor}"{st} {extra}>{txt}</text>')
