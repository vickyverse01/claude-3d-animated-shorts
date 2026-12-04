# Richer storybook style (v2): outlined, shaded characters, layered painterly backgrounds.
# Works in 1920x1080 space; rasterise with rsvg-convert -w 2208 -h 1242 (1.15x for camera moves).
import math, random, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../.claude/skills/tamil-mythology-video/scripts'))
from art import tamil_text, TAMIL_FONT
W, H = 1920, 1080
OUT = '#2b1a0e'
_id = [0]
def uid(p='g'):
    _id[0] += 1
    return f'{p}{_id[0]}'

DEFS = '''
<radialGradient id="glow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fffbe0"/><stop offset="0.35" stop-color="#ffe27a" stop-opacity="0.6"/><stop offset="1" stop-color="#ffb300" stop-opacity="0"/></radialGradient>
<radialGradient id="warm" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff2c0" stop-opacity="0.9"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>
<linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3a8"/><stop offset="0.45" stop-color="#f2c12e"/><stop offset="1" stop-color="#a8740a"/></linearGradient>
<linearGradient id="goldh" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a8740a"/><stop offset="0.5" stop-color="#ffe680"/><stop offset="1" stop-color="#a8740a"/></linearGradient>
<linearGradient id="stone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cdb894"/><stop offset="1" stop-color="#9c8664"/></linearGradient>
<linearGradient id="elephant" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8e8f99"/><stop offset="1" stop-color="#5f606b"/></linearGradient>
<linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4fa3d1"/><stop offset="1" stop-color="#1f5f8f"/></linearGradient>
<filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6"/></filter>
<filter id="blur2"><feGaussianBlur stdDeviation="2"/></filter>
<filter id="haze"><feGaussianBlur stdDeviation="3"/></filter>
'''

def doc(body, defs=''):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">'
            f'<defs>{DEFS}{defs}</defs>{body}</svg>')

def lin(stops, x2=0, y2=1):
    i = uid('lg')
    st = ''.join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in stops)
    return i, f'<defs><linearGradient id="{i}" x1="0" y1="0" x2="{x2}" y2="{y2}">{st}</linearGradient></defs>'

def sky(stops):
    i, d = lin(stops)
    return d + f'<rect width="{W}" height="{H}" fill="url(#{i})"/>'

def sun(x, y, r=90, col='#fff4c2', rays=True):
    s = f'<circle cx="{x}" cy="{y}" r="{r*4}" fill="url(#glow)" opacity="0.55"/>'
    if rays:
        s += ''.join(f'<path d="M{x},{y} L{x+900*math.cos(math.radians(a-2)):.0f},{y+900*math.sin(math.radians(a-2)):.0f} L{x+900*math.cos(math.radians(a+2)):.0f},{y+900*math.sin(math.radians(a+2)):.0f} Z" fill="#fff6d0" opacity="0.07"/>' for a in range(0, 360, 14))
    return s + f'<circle cx="{x}" cy="{y}" r="{r}" fill="{col}"/>'

def cloud(x, y, s=1.0, op=0.95, top='#ffffff', bot='#dfe6f2'):
    i, d = lin([(0, top), (1, bot)])
    parts = [(0, 0, 60), (60, -30, 75), (135, -5, 60), (70, 18, 62), (-50, 18, 45), (185, 20, 42), (110, 30, 50)]
    c = ''.join(f'<circle cx="{px}" cy="{py}" r="{pr}"/>' for px, py, pr in parts)
    return d + f'<g transform="translate({x},{y}) scale({s})" fill="url(#{i})" opacity="{op}">{c}</g>'

def hills(base, peak, col, seed, smooth=True, op=1):
    r = random.Random(seed)
    pts = [f'M0,{H} L0,{base}']
    x = 0
    while x < W + 100:
        w = r.uniform(220, 420); h = r.uniform(peak * 0.4, peak)
        pts.append(f'Q{x + w/2:.0f},{base - h*2:.0f} {x + w:.0f},{base - r.uniform(0, peak*0.15):.0f}')
        x += w
    pts.append(f'L{W},{H} Z')
    return f'<path d="{" ".join(pts)}" fill="{col}" opacity="{op}"/>'

def palm(x, by, h=300, s=1.0, lean=20, col='#2f7d32', col2='#1f5f24'):
    tx, ty = x + lean * s, by - h * s
    p = [f'<path d="M{x-9*s},{by} Q{x+lean*0.3*s},{by-h*0.5*s} {tx-5*s},{ty} L{tx+5*s},{ty} Q{x+lean*0.3*s+14*s},{by-h*0.5*s} {x+9*s},{by} Z" fill="#7a5230" stroke="{OUT}" stroke-width="2"/>']
    for k in range(int(h/22)):
        yy = by - k * 22 * s; xx = x + lean * s * (k * 22 / h) ** 1.3
        p.append(f'<path d="M{xx-8*s:.0f},{yy:.0f} q{8*s:.0f},{-5*s:.0f} {16*s:.0f},0" stroke="#5a3a1e" stroke-width="2" fill="none"/>')
    for a, ln in ((-170, 1), (-140, 1.1), (-110, 1), (-75, 1), (-40, 1.1), (-10, 1), (25, 0.85), (155, 0.85)):
        r = math.radians(a); L = 150 * s * ln
        ex, ey = tx + L * math.cos(r), ty + L * math.sin(r) + 45 * s
        mx, my = tx + L * 0.5 * math.cos(r), ty + L * 0.5 * math.sin(r) - 30 * s
        p.append(f'<path d="M{tx:.0f},{ty:.0f} Q{mx:.0f},{my:.0f} {ex:.0f},{ey:.0f} Q{mx+10*s:.0f},{my+14*s:.0f} {tx:.0f},{ty+6*s:.0f} Z" fill="{col}" stroke="{col2}" stroke-width="2"/>')
    p.append(f'<circle cx="{tx-8*s:.0f}" cy="{ty+12*s:.0f}" r="{9*s:.0f}" fill="#8d6e1f"/><circle cx="{tx+8*s:.0f}" cy="{ty+14*s:.0f}" r="{9*s:.0f}" fill="#7a5d18"/>')
    return ''.join(p)

def paddy(y0, y1, c1='#7cc04b', c2='#5ea23a', step=16):
    i, d = lin([(0, c1), (1, c2)])
    s = d + f'<rect x="0" y="{y0}" width="{W}" height="{y1-y0}" fill="url(#{i})"/>'
    r = random.Random(int(y0))
    y = y0 + 6; k = 0
    while y < y1:
        sp = 6 + (y - y0) / (y1 - y0) * 26
        s += f'<path d="M0,{y:.0f} ' + ' '.join(f'q{sp/2:.1f},{-sp*0.6:.1f} {sp:.1f},0' for _ in range(int(W/sp)+1)) + f'" stroke="{c2}" stroke-width="{1+ (y-y0)/(y1-y0)*3:.1f}" fill="none" opacity="0.7"/>'
        y += 6 + (y - y0) / (y1 - y0) * 22; k += 1
    return s

def river(path_top, path_bot, extra=''):
    return (f'<path d="{path_top} {path_bot} Z" fill="url(#water)" stroke="#e8f6ff" stroke-width="3"/>' + extra)

def hut(x, by, s=1.0):
    return (f'<g transform="translate({x},{by}) scale({s})"><rect x="-60" y="-70" width="120" height="70" fill="#d9b382" stroke="{OUT}" stroke-width="3"/>'
            f'<path d="M-85,-62 L0,-140 L85,-62 Z" fill="#c89b4f" stroke="{OUT}" stroke-width="3"/>'
            '<path d="M-60,-80 L0,-130 L60,-80" stroke="#a87b33" stroke-width="3" fill="none"/>'
            f'<rect x="-15" y="-48" width="30" height="48" fill="#6d4423" stroke="{OUT}" stroke-width="2"/></g>')

def gopuram(x, base, s=1.0, col='#d9a441', col2='#b8862f'):
    g = [f'<g transform="translate({x},{base}) scale({s})">']
    for k in range(6):
        w = 150 - k * 22; y = -k * 48
        g.append(f'<path d="M{-w},{y} L{-w+14},{y-48} L{w-14},{y-48} L{w},{y} Z" fill="{col if k%2==0 else col2}" stroke="{OUT}" stroke-width="3"/>')
        for j in range(-2, 3):
            g.append(f'<rect x="{j*(w/3)-6:.0f}" y="{y-38}" width="12" height="20" rx="5" fill="#8a5a1a" opacity="0.6"/>')
    g.append(f'<path d="M-30,-288 Q0,-330 30,-288 Z" fill="url(#gold)" stroke="{OUT}" stroke-width="3"/>')
    for j in (-18, 0, 18):
        g.append(f'<circle cx="{j}" cy="-305" r="5" fill="url(#gold)"/>')
    return ''.join(g) + '</g>'

def tiger_flag(x, y, s=1.0, wave=0.0):
    # Chola tiger flag (புலிக்கொடி): saffron/red banner with a tiger
    w = 160; h = 100
    top = f'M0,0 C{w*0.3},{-12+wave} {w*0.6},{12-wave} {w},{0}'
    bot = f'L{w},{h} C{w*0.6},{h+12-wave} {w*0.3},{h-12+wave} 0,{h} Z'
    tig = ('<g transform="translate(80,52) scale(0.9)"><ellipse cx="0" cy="0" rx="42" ry="20" fill="#ffb020" stroke="#3a1f00" stroke-width="3"/>'
           '<circle cx="42" cy="-12" r="16" fill="#ffb020" stroke="#3a1f00" stroke-width="3"/>'
           '<path d="M-42,-4 q-25,-20 -18,-40" stroke="#ffb020" stroke-width="7" fill="none"/>'
           '<path d="M-20,-18 l4,14 M-5,-20 l3,16 M10,-19 l2,15 M24,-16 l1,12" stroke="#3a1f00" stroke-width="4"/>'
           '<path d="M-30,18 l-4,16 M-12,20 l-2,16 M18,19 l2,16 M34,15 l4,15" stroke="#ffb020" stroke-width="7" stroke-linecap="round"/>'
           '<circle cx="47" cy="-15" r="3" fill="#000"/></g>')
    return (f'<g transform="translate({x},{y}) scale({s})"><line x1="0" y1="-10" x2="0" y2="300" stroke="#5a3a1e" stroke-width="8"/>'
            f'<circle cx="0" cy="-14" r="8" fill="url(#gold)"/><path d="{top} {bot}" fill="#c0392b" stroke="{OUT}" stroke-width="3"/>{tig}</g>')

# ---------------- people ----------------
SKINS = {'fair': ('#f3c79e', '#d9a679'), 'wheat': ('#d9a070', '#b98055'), 'brown': ('#b77a4f', '#94603a'), 'dark': ('#8d5a37', '#6e4328')}

def _arm(sx, sy, hx, hy, skin, shade, w=22, bangle=True, sleeve=None):
    ex = sx + (hx - sx) * 0.45 + (16 if hx > sx else -16)
    ey = sy + (hy - sy) * 0.55 + 10
    s = (f'<path d="M{sx},{sy} Q{ex:.0f},{ey:.0f} {hx},{hy}" stroke="{OUT}" stroke-width="{w+7}" fill="none" stroke-linecap="round"/>'
         f'<path d="M{sx},{sy} Q{ex:.0f},{ey:.0f} {hx},{hy}" stroke="{skin}" stroke-width="{w}" fill="none" stroke-linecap="round"/>')
    if sleeve:
        s += f'<path d="M{sx},{sy} L{sx + (ex-sx)*0.55:.0f},{sy + (ey-sy)*0.55:.0f}" stroke="{sleeve}" stroke-width="{w+8}" stroke-linecap="round"/>'
    if bangle:
        ax = sx + (ex - sx) * 0.45; ay = sy + (ey - sy) * 0.45
        s += f'<circle cx="{ax:.0f}" cy="{ay:.0f}" r="{w*0.62:.0f}" fill="none" stroke="url(#gold)" stroke-width="6"/><circle cx="{ax:.0f}" cy="{ay - w*0.6:.0f}" r="4" fill="#c0392b"/>'
        bx = sx + (hx - sx) * 0.86; by = sy + (hy - sy) * 0.86
        s += f'<circle cx="{bx:.0f}" cy="{by:.0f}" r="{w*0.55:.0f}" fill="none" stroke="url(#gold)" stroke-width="5"/>'
    s += f'<circle cx="{hx}" cy="{hy}" r="{w*0.72:.0f}" fill="{skin}" stroke="{OUT}" stroke-width="3"/>'
    return s

def _eyes(cy, expr, closed, ex=17, ey=6, iris='#3b2412', brow='#2a1a10'):
    s = ''
    if closed:
        s += f'<path d="M{-ex-10},{cy} Q{-ex},{cy+6} {-ex+10},{cy} M{ex-10},{cy} Q{ex},{cy+6} {ex+10},{cy}" stroke="{brow}" stroke-width="3.5" fill="none" stroke-linecap="round"/>'
    else:
        for sx in (-1, 1):
            x = sx * ex
            look = 2 if expr != 'surprise' else 0
            s += (f'<path d="M{x-11},{cy} Q{x},{cy-ey-3} {x+11},{cy} Q{x},{cy+ey} {x-11},{cy} Z" fill="#fffaf0" stroke="{OUT}" stroke-width="2"/>'
                  f'<circle cx="{x+look}" cy="{cy}" r="{5.5 if expr!="surprise" else 4.5}" fill="{iris}"/><circle cx="{x+look+1.5}" cy="{cy-2}" r="1.6" fill="#fff"/>')
    if expr == 'angry':
        s += f'<path d="M{-ex-12},{cy-16} L{-ex+10},{cy-9} M{ex+12},{cy-16} L{ex-10},{cy-9}" stroke="{brow}" stroke-width="5" stroke-linecap="round"/>'
    elif expr == 'surprise':
        s += f'<path d="M{-ex-11},{cy-18} Q{-ex},{cy-26} {-ex+11},{cy-18} M{ex-11},{cy-18} Q{ex},{cy-26} {ex+11},{cy-18}" stroke="{brow}" stroke-width="4" fill="none" stroke-linecap="round"/>'
    elif expr == 'sad':
        s += f'<path d="M{-ex-11},{cy-11} L{-ex+10},{cy-17} M{ex+11},{cy-11} L{ex-10},{cy-17}" stroke="{brow}" stroke-width="4" stroke-linecap="round"/>'
    else:
        s += f'<path d="M{-ex-11},{cy-14} Q{-ex},{cy-20} {-ex+11},{cy-15} M{ex-11},{cy-15} Q{ex},{cy-20} {ex+11},{cy-14}" stroke="{brow}" stroke-width="4" fill="none" stroke-linecap="round"/>'
    return s

def _mouth(cy, expr):
    if expr in ('smile', 'calm'):
        return f'<path d="M-12,{cy} Q0,{cy+10} 12,{cy}" stroke="#8a3a2a" stroke-width="3.5" fill="none" stroke-linecap="round"/>'
    if expr == 'laugh':
        return f'<path d="M-15,{cy-2} Q0,{cy+22} 15,{cy-2} Z" fill="#7a2a1e" stroke="{OUT}" stroke-width="2"/><path d="M-11,{cy} Q0,{cy+4} 11,{cy}" stroke="#fff" stroke-width="3"/>'
    if expr == 'surprise':
        return f'<ellipse cx="0" cy="{cy+4}" rx="7" ry="10" fill="#7a2a1e" stroke="{OUT}" stroke-width="2"/>'
    if expr in ('angry', 'sad'):
        return f'<path d="M-11,{cy+6} Q0,{cy-3} 11,{cy+6}" stroke="#8a3a2a" stroke-width="3.5" fill="none" stroke-linecap="round"/>'
    return f'<path d="M-10,{cy+2} L10,{cy+2}" stroke="#8a3a2a" stroke-width="3.5" stroke-linecap="round"/>'

def chola_crown(hc, w=50, h=112):
    top = hc - 40 - h
    tiers = ''.join(f'<path d="M{-w + k*w*0.16:.0f},{hc-40-k*h*0.2:.0f} L{w - k*w*0.16:.0f},{hc-40-k*h*0.2:.0f}" stroke="#8a5a0a" stroke-width="3"/>' for k in range(1, 5))
    gems = ''.join(f'<circle cx="{x}" cy="{y}" r="6" fill="{c}" stroke="#7a4a00" stroke-width="1.5"/>' for x, y, c in ((0, hc-62, '#c0392b'), (-28, hc-56, '#1e8449'), (28, hc-56, '#1e8449'), (0, hc-100, '#c0392b'), (0, hc-136, '#2471a3')))
    return (f'<path d="M{-w},{hc-30} L{-w+4},{hc-48} Q{-w*0.55},{top+40} 0,{top} Q{w*0.55},{top+40} {w-4},{hc-48} L{w},{hc-30} Q0,{hc-46} {-w},{hc-30} Z" fill="url(#gold)" stroke="{OUT}" stroke-width="3"/>'
            + tiers + gems +
            f'<path d="M{-w-4},{hc-28} Q0,{hc-46} {w+4},{hc-28}" stroke="#c0392b" stroke-width="8" fill="none"/>'
            f'<circle cx="0" cy="{top-8}" r="9" fill="url(#gold)" stroke="{OUT}" stroke-width="2"/>'
            f'<path d="M{-w-2},{hc-36} q-22,10 -16,36 M{w+2},{hc-36} q22,10 16,36" stroke="url(#gold)" stroke-width="6" fill="none"/>')

def person(cx, by, s=1.0, skin='wheat', dhoti='#f5efe0', dhoti2='#d9cfb8', border='#b8860b', sash=None, top=None,
           head='hair', hair='#1d120a', beard=None, mustache=None, expr='smile', closed=False, hands=None,
           behind='', front='', jewel=True, flip=False, child=False, belly=0, stick=None, sacred=False, seated=False):
    sk, sh = SKINS.get(skin, (skin, skin))
    hands = hands or ((-95, -250), (95, -250))
    p = [f'<ellipse cx="0" cy="4" rx="{80 if not child else 60}" ry="14" fill="#000" opacity="0.22"/>', behind]
    if seated:
        # sitting: wide lap at the waist, shins hanging to the floor
        p.append(f'<path d="M-46,-4 q20,-14 40,0 q-20,8 -40,0 Z M6,-4 q20,-14 40,0 q-20,8 -40,0 Z" fill="{sk}" stroke="{OUT}" stroke-width="2.5"/>')
        p.append(f'<path d="M-62,-150 L-58,-12 L58,-12 L62,-150 Z" fill="{dhoti}" stroke="{OUT}" stroke-width="3.5"/>')
        p.append(f'<path d="M-2,-150 L-2,-12" stroke="{dhoti2}" stroke-width="4"/><path d="M-58,-22 h116" stroke="{border}" stroke-width="9"/>')
        p.append(f'<path d="M-84,-262 Q-110,-200 -100,-140 Q0,-120 100,-140 Q110,-200 84,-262 Z" fill="{dhoti}" stroke="{OUT}" stroke-width="3.5"/>')
        p.append(f'<path d="M-96,-150 Q0,-130 96,-150" stroke="{border}" stroke-width="8" fill="none"/><path d="M-40,-250 Q-30,-190 -50,-150 M40,-250 Q30,-190 50,-150" stroke="{dhoti2}" stroke-width="4" fill="none"/>')
    else:
        # feet
        p.append(f'<path d="M-46,-4 q20,-14 40,0 q-20,8 -40,0 Z M6,-4 q20,-14 40,0 q-20,8 -40,0 Z" fill="{sk}" stroke="{OUT}" stroke-width="2.5"/>')
        # dhoti (veshti) with folds and border
        p.append(f'<path d="M-72,-262 Q-80,-120 -64,-12 L64,-12 Q80,-120 72,-262 Z" fill="{dhoti}" stroke="{OUT}" stroke-width="3.5"/>')
        p.append(f'<path d="M-72,-262 Q-80,-120 -64,-12 L-30,-12 Q-46,-130 -36,-262 Z" fill="{dhoti2}" opacity="0.7"/>')
        p.append(f'<path d="M-14,-250 Q-6,-130 -12,-14 M10,-240 Q20,-140 16,-14 M34,-230 Q44,-120 40,-14" stroke="{dhoti2}" stroke-width="4" fill="none"/>')
        p.append(f'<path d="M-64,-22 L64,-22" stroke="{border}" stroke-width="10"/>')
        p.append(f'<path d="M-2,-262 Q12,-140 2,-14" stroke="{border}" stroke-width="6" fill="none"/>')
    # torso
    tor = top if top else sk
    bw = 64 + belly
    p.append(f'<path d="M-62,-402 Q-{bw+6},-330 -66,-258 L66,-258 Q{bw+6},-330 62,-402 Q0,-420 -62,-402 Z" fill="{tor}" stroke="{OUT}" stroke-width="3.5"/>')
    if not top:
        p.append(f'<path d="M-62,-402 Q-{bw+6},-330 -66,-258 L-40,-258 Q-50,-330 -40,-400 Z" fill="{sh}" opacity="0.55"/>')
        p.append('<path d="M-30,-350 Q-16,-342 -4,-350 M4,-350 Q16,-342 30,-350" stroke="#00000030" stroke-width="3" fill="none"/>')
    if sacred:
        p.append('<path d="M-50,-398 Q10,-330 60,-262" stroke="#fffaf0" stroke-width="3" fill="none"/>')
    # waist band
    p.append(f'<path d="M-70,-266 Q0,-252 70,-266 L70,-250 Q0,-238 -70,-250 Z" fill="{border}" stroke="{OUT}" stroke-width="2.5"/>')
    if sash:
        p.append(f'<path d="M-60,-404 Q-20,-380 40,-270 L66,-262 Q20,-360 -36,-410 Z" fill="{sash}" stroke="{OUT}" stroke-width="2.5"/>')
    if jewel:
        p.append('<path d="M-40,-404 Q0,-340 40,-404" stroke="url(#gold)" stroke-width="7" fill="none"/>'
                 '<path d="M-32,-404 Q0,-362 32,-404" stroke="url(#gold)" stroke-width="5" fill="none"/>'
                 '<circle cx="0" cy="-356" r="9" fill="#c0392b" stroke="url(#gold)" stroke-width="3"/>')
        p.append('<path d="M-62,-396 l-8,24 M62,-396 l8,24" stroke="url(#gold)" stroke-width="6"/>')
    # arms
    sleeve = top
    p.append(_arm(-60, -392, hands[0][0], hands[0][1], sk, sh, bangle=jewel, sleeve=sleeve))
    p.append(_arm(60, -392, hands[1][0], hands[1][1], sk, sh, bangle=jewel, sleeve=sleeve))
    if stick:
        p.append(f'<path d="M{hands[1][0]},{hands[1][1]-30} L{hands[1][0]+6},0" stroke="#6d4423" stroke-width="9" stroke-linecap="round"/>')
    # neck + head
    hc = -462
    hp = [f'<rect x="-15" y="-432" width="30" height="34" fill="{sk}" stroke="{OUT}" stroke-width="3"/>']
    if head in ('hair', 'crown'):
        hp.append(f'<path d="M-50,{hc+6} Q-56,{hc+60} -40,{hc+70} L-36,{hc} Z M50,{hc+6} Q56,{hc+60} 40,{hc+70} L36,{hc} Z" fill="{hair}" stroke="{OUT}" stroke-width="2"/>')
    if head == 'whitehair':
        hp.append(f'<path d="M-52,{hc} Q-62,{hc+64} -38,{hc+74} L-34,{hc+4} Z M52,{hc} Q62,{hc+64} 38,{hc+74} L34,{hc+4} Z" fill="#f2f0ea" stroke="{OUT}" stroke-width="2"/>')
    hp.append(f'<ellipse cx="-49" cy="{hc+4}" rx="9" ry="14" fill="{sk}" stroke="{OUT}" stroke-width="2.5"/><ellipse cx="49" cy="{hc+4}" rx="9" ry="14" fill="{sk}" stroke="{OUT}" stroke-width="2.5"/>')
    if jewel:
        hp.append(f'<circle cx="-50" cy="{hc+22}" r="8" fill="none" stroke="url(#gold)" stroke-width="5"/><circle cx="50" cy="{hc+22}" r="8" fill="none" stroke="url(#gold)" stroke-width="5"/>')
    hp.append(f'<path d="M-46,{hc-10} Q-48,{hc+44} -20,{hc+56} Q0,{hc+62} 20,{hc+56} Q48,{hc+44} 46,{hc-10} Q40,{hc-52} 0,{hc-54} Q-40,{hc-52} -46,{hc-10} Z" fill="{sk}" stroke="{OUT}" stroke-width="3.5"/>')
    hp.append(f'<path d="M-46,{hc-10} Q-48,{hc+44} -20,{hc+56} Q-36,{hc+20} -30,{hc-30} Z" fill="{sh}" opacity="0.4"/>')
    hp.append(f'<circle cx="-26" cy="{hc+22}" r="9" fill="#ff8a7a" opacity="0.22"/><circle cx="26" cy="{hc+22}" r="9" fill="#ff8a7a" opacity="0.22"/>')
    browc = '#e8e4da' if head == 'whitehair' else '#2a1a10'
    hp.append(_eyes(hc + 2, expr, closed, brow=browc))
    hp.append(f'<path d="M-2,{hc+6} Q-7,{hc+24} 2,{hc+26}" stroke="{sh}" stroke-width="3" fill="none" stroke-linecap="round"/>')
    if beard:
        bc = '#f4f2ec' if beard == 'white' else beard
        hp.append(f'<path d="M-46,{hc+8} Q-48,{hc+100} 0,{hc+128} Q48,{hc+100} 46,{hc+8} Q36,{hc+44} 0,{hc+46} Q-36,{hc+44} -46,{hc+8} Z" fill="{bc}" stroke="{OUT}" stroke-width="2.5"/>')
        hp.append(f'<path d="M-24,{hc+70} q4,20 0,36 M0,{hc+76} q4,22 0,40 M24,{hc+70} q-4,20 0,36" stroke="#cfcac0" stroke-width="2" fill="none"/>')
    hp.append(_mouth(hc + 36, expr))
    if mustache:
        mc = '#f4f2ec' if mustache == 'white' else mustache
        hp.append(f'<path d="M0,{hc+28} Q-16,{hc+22} -32,{hc+34} Q-38,{hc+24} -30,{hc+20} Q-14,{hc+16} 0,{hc+24} Q14,{hc+16} 30,{hc+20} Q38,{hc+24} 32,{hc+34} Q16,{hc+22} 0,{hc+28} Z" fill="{mc}" stroke="{OUT}" stroke-width="1.5"/>')
    # hair / headwear
    if head in ('hair', 'crown', 'kudumi', 'short'):
        hp.append(f'<path d="M-47,{hc-2} Q-50,{hc-56} 0,{hc-58} Q50,{hc-56} 47,{hc-2} Q36,{hc-34} 0,{hc-32} Q-36,{hc-34} -47,{hc-2} Z" fill="{hair}" stroke="{OUT}" stroke-width="2.5"/>')
    if head == 'kudumi':
        hp.append(f'<ellipse cx="-6" cy="{hc-66}" rx="24" ry="18" fill="{hair}" stroke="{OUT}" stroke-width="2.5"/>')
    if head == 'whitehair':
        hp.append(f'<path d="M-48,{hc} Q-52,{hc-58} 0,{hc-60} Q52,{hc-58} 48,{hc} Q38,{hc-30} 0,{hc-28} Q-38,{hc-30} -48,{hc} Z" fill="#f2f0ea" stroke="{OUT}" stroke-width="2.5"/>'
                  f'<ellipse cx="0" cy="{hc-70}" rx="26" ry="20" fill="#f2f0ea" stroke="{OUT}" stroke-width="2.5"/>')
    if head == 'bald':
        hp.append(f'<path d="M-46,{hc+4} Q-50,{hc-20} -40,{hc-24} M46,{hc+4} Q50,{hc-20} 40,{hc-24}" stroke="#e8e4da" stroke-width="10" fill="none" stroke-linecap="round"/>')
    if head == 'turban':
        hp.append(f'<path d="M-52,{hc-10} Q-56,{hc-70} 0,{hc-74} Q56,{hc-70} 52,{hc-10} Q0,{hc-26} -52,{hc-10} Z" fill="#f5efe0" stroke="{OUT}" stroke-width="3"/>'
                  f'<path d="M-50,{hc-24} Q0,{hc-60} 50,{hc-40} M-46,{hc-44} Q0,{hc-70} 46,{hc-54}" stroke="#d9cfb8" stroke-width="4" fill="none"/>')
    # tilak
    if head in ('whitehair', 'bald'):
        hp.append(f'<path d="M-20,{hc-22} H20 M-22,{hc-15} H22" stroke="#fff" stroke-width="3" opacity="0.9"/>')
    hp.append(f'<circle cx="0" cy="{hc-16}" r="4" fill="#c0392b"/>')
    if head == 'crown':
        hp.append(chola_crown(hc))
    hs = 1.18 if child else 1.0
    p.append(f'<g transform="translate(0,{hc}) scale({hs}) translate(0,{-hc})">{"".join(hp)}</g>')
    p.append(front)
    sx = -s if flip else s
    return f'<g transform="translate({cx},{by}) scale({sx},{s})">{"".join(p)}</g>'

def sword(x, y, ang=-70, L=230):
    r = math.radians(ang); ex, ey = x + L * math.cos(r), y + L * math.sin(r)
    px, py = -math.sin(r) * 22, math.cos(r) * 22
    return (f'<path d="M{x},{y} L{ex:.0f},{ey:.0f}" stroke="{OUT}" stroke-width="15" stroke-linecap="round"/>'
            f'<path d="M{x},{y} L{ex:.0f},{ey:.0f}" stroke="#e6edf2" stroke-width="10" stroke-linecap="round"/>'
            f'<path d="M{x-px:.0f},{y-py:.0f} L{x+px:.0f},{y+py:.0f}" stroke="url(#gold)" stroke-width="9" stroke-linecap="round"/>'
            f'<path d="M{x},{y} L{x - 30*math.cos(r):.0f},{y - 30*math.sin(r):.0f}" stroke="#6d4423" stroke-width="10" stroke-linecap="round"/>')

def garland(cx, cy, w=120, h=150, col='#f39c12', col2='#fff3d6'):
    pts = []
    for k in range(19):
        t = k / 18; a = math.pi * t
        x = cx - w/2 * math.cos(a); y = cy + h * math.sin(a)
        pts.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="11" fill="{col if k%3 else col2}" stroke="#b9770e" stroke-width="1.5"/>')
    return ''.join(pts)

def elephant(cx, by, s=1.0, trunk='down', garland_in_trunk=False, flip=False, eye_closed=False):
    p = [f'<ellipse cx="0" cy="6" rx="270" ry="24" fill="#000" opacity="0.22"/>']
    leg = lambda x: f'<path d="M{x-34},-150 L{x-36},-6 Q{x},6 {x+36},-6 L{x+34},-150 Z" fill="url(#elephant)" stroke="{OUT}" stroke-width="3.5"/><path d="M{x-30},-14 h60" stroke="#e8e4da" stroke-width="6" stroke-dasharray="10 6"/>'
    p += [leg(-170), leg(110)]
    p.append(f'<path d="M-260,-200 Q-270,-360 -100,-390 Q80,-410 170,-330 Q200,-260 180,-150 Q0,-120 -240,-140 Q-262,-160 -260,-200 Z" fill="url(#elephant)" stroke="{OUT}" stroke-width="4"/>')
    p.append('<path d="M-262,-210 q-30,30 -24,80" stroke="#6e6f79" stroke-width="10" fill="none" stroke-linecap="round"/>')
    p += [leg(-110), leg(170)]
    # caparison
    p.append(f'<path d="M-170,-385 Q-40,-410 110,-380 L120,-200 Q-30,-180 -180,-200 Z" fill="#b0222b" stroke="{OUT}" stroke-width="3.5"/>'
             '<path d="M-180,-215 Q-30,-195 120,-215" stroke="url(#goldh)" stroke-width="16" fill="none"/>'
             '<path d="M-170,-372 Q-40,-396 110,-368" stroke="url(#goldh)" stroke-width="10" fill="none"/>')
    p.append(''.join(f'<circle cx="{x}" cy="{-195+abs(x+30)*0.03:.0f}" r="9" fill="url(#gold)" stroke="{OUT}" stroke-width="1.5"/>' for x in range(-160, 120, 34)))
    p.append(''.join(f'<circle cx="{x}" cy="-300" r="16" fill="none" stroke="url(#gold)" stroke-width="5"/>' for x in (-110, -30, 50)))
    # head
    p.append(f'<path d="M110,-400 Q270,-460 320,-310 Q340,-220 290,-170 Q230,-140 160,-190 Q100,-270 110,-400 Z" fill="url(#elephant)" stroke="{OUT}" stroke-width="4"/>')
    p.append(f'<path d="M160,-380 Q70,-350 80,-240 Q100,-160 190,-190 Q220,-280 160,-380 Z" fill="#7b7c87" stroke="{OUT}" stroke-width="3.5"/><path d="M150,-350 Q100,-320 108,-250" stroke="#9a9ba6" stroke-width="5" fill="none"/>')
    p.append(f'<path d="M235,-425 Q300,-420 318,-330 L292,-250 Q262,-300 232,-330 Q220,-380 235,-425 Z" fill="url(#gold)" stroke="{OUT}" stroke-width="3"/>'
             + ''.join(f'<circle cx="{x}" cy="{y}" r="7" fill="#c0392b" stroke="#7a4a00" stroke-width="1.5"/>' for x, y in ((265, -400), (290, -370), (275, -335), (300, -300))) + ''.join(f'<circle cx="{x}" cy="{y}" r="5" fill="url(#gold)"/>' for x, y in ((240,-250),(250,-232),(262,-218))))
    if eye_closed:
        p.append(f'<path d="M232,-290 q10,6 20,0" stroke="{OUT}" stroke-width="3" fill="none"/>')
    else:
        p.append(f'<ellipse cx="232" cy="-282" rx="9" ry="7" fill="#fffaf0" stroke="{OUT}" stroke-width="2"/><circle cx="234" cy="-282" r="4.5" fill="#2a1a10"/>')
    # tusk + trunk
    p.append(f'<path d="M262,-200 Q300,-170 330,-178 Q300,-190 280,-214 Z" fill="#fffaf0" stroke="{OUT}" stroke-width="2.5"/>')
    if trunk == 'up':
        tp = 'M285,-215 C330,-210 360,-260 380,-330 C392,-370 400,-400 380,-420'
    elif trunk == 'curl':
        tp = 'M285,-215 C320,-150 330,-100 360,-90 C385,-84 392,-110 376,-120'
    else:
        tp = 'M285,-215 C305,-140 300,-80 310,-20 C312,0 330,4 336,-10'
    p.append(f'<path d="{tp}" stroke="{OUT}" stroke-width="50" fill="none" stroke-linecap="round"/><path d="{tp}" stroke="#7d7e89" stroke-width="43" fill="none" stroke-linecap="round"/>')
    p.append(f'<path d="{tp}" stroke="#6a6b75" stroke-width="43" fill="none" stroke-linecap="round" stroke-dasharray="2 16" opacity="0.6"/>')
    if garland_in_trunk and trunk == 'up':
        p.append(garland(380, -425, 110, 120))
    sx = -s if flip else s
    return f'<g transform="translate({cx},{by}) scale({sx},{s})">{"".join(p)}</g>'

def throne(cx, by, s=1.0):
    return (f'<g transform="translate({cx},{by}) scale({s})">'
            f'<path d="M-150,-560 Q0,-640 150,-560 L150,-180 L-150,-180 Z" fill="#8e1b1b" stroke="{OUT}" stroke-width="4"/>'
            '<path d="M-130,-545 Q0,-615 130,-545" stroke="url(#goldh)" stroke-width="14" fill="none"/>'
            '<path d="M-150,-560 Q0,-640 150,-560" stroke="url(#gold)" stroke-width="10" fill="none"/>'
            f'<rect x="-190" y="-200" width="380" height="60" rx="10" fill="url(#gold)" stroke="{OUT}" stroke-width="4"/>'
            f'<rect x="-170" y="-140" width="340" height="140" fill="#a8740a" stroke="{OUT}" stroke-width="4"/>'
            '<path d="M-150,-120 h300 M-150,-60 h300" stroke="#7a4a00" stroke-width="4"/>'
            f'<path d="M-200,-200 Q-230,-330 -170,-360 L-150,-360 L-150,-200 Z M200,-200 Q230,-330 170,-360 L150,-360 L150,-200 Z" fill="url(#gold)" stroke="{OUT}" stroke-width="4"/>'
            '<circle cx="0" cy="-590" r="16" fill="#c0392b" stroke="url(#gold)" stroke-width="5"/></g>')

def pillar(x, top, base, w=70, col='#d6b98a', col2='#b0905e'):
    return (f'<rect x="{x-w/2}" y="{top}" width="{w}" height="{base-top}" fill="{col}" stroke="{OUT}" stroke-width="3"/>'
            f'<rect x="{x-w/2}" y="{top}" width="{w*0.3}" height="{base-top}" fill="{col2}" opacity="0.6"/>'
            f'<rect x="{x-w/2-14}" y="{top-26}" width="{w+28}" height="30" fill="{col2}" stroke="{OUT}" stroke-width="3"/>'
            f'<rect x="{x-w/2-14}" y="{base-24}" width="{w+28}" height="26" fill="{col2}" stroke="{OUT}" stroke-width="3"/>'
            + ''.join(f'<path d="M{x-w/2},{y} h{w}" stroke="{col2}" stroke-width="4"/>' for y in range(int(top) + 80, int(base) - 30, 110)))

def lamp(x, y, s=1.0):
    return (f'<g transform="translate({x},{y}) scale({s})"><line x1="0" y1="-200" x2="0" y2="-20" stroke="#8a5a0a" stroke-width="3"/>'
            f'<path d="M-30,0 Q0,30 30,0 Z" fill="url(#gold)" stroke="{OUT}" stroke-width="2"/>'
            '<circle cx="0" cy="-10" r="60" fill="url(#warm)" opacity="0.8"/><path d="M0,-28 q10,14 0,22 q-10,-8 0,-22 Z" fill="#ffd34d"/></g>')

def vignette(strength=0.55):
    i = uid('vg')
    return (f'<defs><radialGradient id="{i}" cx="50%" cy="50%" r="75%"><stop offset="0.55" stop-color="#000" stop-opacity="0"/>'
            f'<stop offset="1" stop-color="#000" stop-opacity="{strength}"/></radialGradient></defs><rect width="{W}" height="{H}" fill="url(#{i})"/>')

def tamil_palace(x, base, s=1.0):
    g = [f'<g transform="translate({x},{base}) scale({s})">']
    g.append(f'<rect x="-260" y="-40" width="520" height="40" fill="url(#stone)" stroke="{OUT}" stroke-width="3"/>')
    g.append(f'<rect x="-230" y="-170" width="460" height="130" fill="#f0dcb4" stroke="{OUT}" stroke-width="3"/>')
    for k in range(-4, 5):
        g.append(f'<rect x="{k*50-9}" y="-170" width="18" height="130" fill="#9c5b2e" stroke="{OUT}" stroke-width="2"/>')
    g.append(f'<rect x="-40" y="-120" width="80" height="80" rx="38" fill="#5a3418" stroke="{OUT}" stroke-width="2"/>')
    g.append(f'<path d="M-300,-160 Q-260,-150 -240,-200 L240,-200 Q260,-150 300,-160 L250,-240 L-250,-240 Z" fill="#a94432" stroke="{OUT}" stroke-width="3"/>')
    g.append(f'<rect x="-170" y="-300" width="340" height="62" fill="#f0dcb4" stroke="{OUT}" stroke-width="3"/>')
    g.append(''.join(f'<rect x="{k*40-7}" y="-296" width="14" height="56" fill="#9c5b2e"/>' for k in range(-4, 5)))
    g.append(f'<path d="M-220,-290 Q-190,-284 -170,-320 L170,-320 Q190,-284 220,-290 L150,-380 L-150,-380 Z" fill="#b5543a" stroke="{OUT}" stroke-width="3"/>')
    g.append(''.join(f'<path d="M{k*30},-380 L{k*30+ (k*8)},-322" stroke="#8a3424" stroke-width="3"/>' for k in range(-5, 6)))
    g.append(''.join(f'<path d="M{xx-12},-380 Q{xx},-420 {xx+12},-380 Z" fill="url(#gold)" stroke="{OUT}" stroke-width="2"/>' for xx in (-100, 0, 100)))
    g.append(tiger_flag(-240, -420, 0.45) + tiger_flag(240, -420, 0.45))
    return ''.join(g) + '</g>'

def fields(y0, y1, seed=5):
    r = random.Random(seed)
    s = f'<rect x="0" y="{y0}" width="{W}" height="{y1-y0}" fill="#6bb441"/>'
    vx = 960
    rows = [y0]
    y = y0
    while y < y1:
        y += 18 + (y - y0) * 0.35; rows.append(min(y, y1))
    greens = ['#7cc04b', '#5ea23a', '#8fcf55', '#6bb441', '#a3d566', '#4f9431']
    for i in range(len(rows) - 1):
        ya, yb = rows[i], rows[i + 1]
        cols = 6 + i
        for j in range(-cols, cols + 1):
            def X(y, jj): return vx + jj * (80 + (y - y0) * 1.2)
            c = r.choice(greens)
            s += f'<path d="M{X(ya,j):.0f},{ya:.0f} L{X(ya,j+1):.0f},{ya:.0f} L{X(yb,j+1):.0f},{yb:.0f} L{X(yb,j):.0f},{yb:.0f} Z" fill="{c}" stroke="#c9b37a" stroke-width="{1 + i*0.6:.1f}"/>'
            if i > 1:
                for q in range(3):
                    t = (q + 0.5) / 3
                    yy = ya + (yb - ya) * t
                    s += f'<path d="M{X(yy,j)+6:.0f},{yy:.0f} L{X(yy,j+1)-6:.0f},{yy:.0f}" stroke="#3f7f27" stroke-width="{0.6+i*0.4:.1f}" stroke-dasharray="{2+i} {3+i}" opacity="0.6"/>'
    return s

def egret(x, y, s=1.0, flip=False):
    sx = -s if flip else s
    return (f'<g transform="translate({x},{y}) scale({sx},{s})"><path d="M-20,0 Q-26,-30 0,-34 Q26,-30 24,-8 Q10,4 -20,0 Z" fill="#fff" stroke="{OUT}" stroke-width="2"/>'
            f'<path d="M14,-28 Q20,-56 28,-60" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M14,-28 Q20,-56 28,-60" stroke="{OUT}" stroke-width="1.5" fill="none" opacity="0.5"/>'
            f'<path d="M30,-62 l16,4 l-16,2 Z" fill="#f2c12e"/><path d="M-4,0 l-2,22 M6,0 l2,22" stroke="#333" stroke-width="2.5"/></g>')

def spear(x, y, L=420):
    return (f'<path d="M{x},{y+120} L{x},{y-L}" stroke="{OUT}" stroke-width="12" stroke-linecap="round"/><path d="M{x},{y+120} L{x},{y-L}" stroke="#7a4a24" stroke-width="7"/>'
            f'<path d="M{x},{y-L-70} Q{x+20},{y-L-20} {x},{y-L+5} Q{x-20},{y-L-20} {x},{y-L-70} Z" fill="#cfd8dc" stroke="{OUT}" stroke-width="3"/>')

def flame(x, by, h=200, w=None):
    w = w or h * 0.45
    return (f'<g transform="translate({x},{by})">'
            f'<path d="M{-w},0 Q{-w*1.1},{-h*0.45} {-w*0.2},{-h*0.7} Q{-w*0.4},{-h*0.95} 0,{-h} Q{w*0.25},{-h*0.7} {w*0.6},{-h*0.75} Q{w*1.1},{-h*0.4} {w},0 Z" fill="#e8481c" opacity="0.95"/>'
            f'<path d="M{-w*0.65},0 Q{-w*0.7},{-h*0.4} {-w*0.1},{-h*0.6} Q{-w*0.2},{-h*0.78} {w*0.1},{-h*0.82} Q{w*0.3},{-h*0.55} {w*0.55},{-h*0.5} Q{w*0.75},{-h*0.25} {w*0.65},0 Z" fill="#f7931e"/>'
            f'<path d="M{-w*0.35},0 Q{-w*0.4},{-h*0.3} 0,{-h*0.48} Q{w*0.35},{-h*0.3} {w*0.35},0 Z" fill="#ffd84d"/></g>')

def fire_row(y, x0, x1, h=220, seed=1):
    r = random.Random(seed); s = ''
    x = x0
    while x < x1:
        s += flame(x, y, h * r.uniform(0.6, 1.15)); x += r.uniform(60, 110)
    return f'<circle cx="{(x0+x1)/2}" cy="{y-h*0.4}" r="{(x1-x0)*0.7}" fill="url(#warm)" opacity="0.5"/>' + s

def smoke(x, y, s=1.0, op=0.5):
    return ''.join(f'<circle cx="{x+dx*s}" cy="{y+dy*s}" r="{r*s}" fill="#5b5560" opacity="{op}" filter="url(#soft)"/>' for dx, dy, r in ((0, 0, 70), (60, -50, 80), (-40, -110, 90), (50, -180, 100), (-20, -260, 110)))

def bars(x0, y0, x1, y1, n=7):
    s = f'<rect x="{x0}" y="{y0}" width="{x1-x0}" height="16" fill="#3d3d45" stroke="{OUT}" stroke-width="2"/><rect x="{x0}" y="{y1-16}" width="{x1-x0}" height="16" fill="#3d3d45" stroke="{OUT}" stroke-width="2"/>'
    for k in range(n + 1):
        x = x0 + (x1 - x0) * k / n
        s += f'<rect x="{x-7:.0f}" y="{y0}" width="14" height="{y1-y0}" fill="#55555f" stroke="{OUT}" stroke-width="2"/><rect x="{x-7:.0f}" y="{y0}" width="5" height="{y1-y0}" fill="#7d7d88"/>'
    return s

def stone_wall(y0, y1, col='#6f6658', col2='#5d554a', seed=2):
    r = random.Random(seed)
    s = f'<rect x="0" y="{y0}" width="{W}" height="{y1-y0}" fill="{col}"/>'
    y, row = y0, 0
    while y < y1:
        h = 70; x = -60 if row % 2 else 0
        while x < W:
            w = r.uniform(110, 170)
            s += f'<rect x="{x+3:.0f}" y="{y+3}" width="{w-6:.0f}" height="{h-6}" rx="8" fill="{r.choice([col, col2, "#776d5e"])}" stroke="#3b342b" stroke-width="2"/>'
            x += w
        y += h; row += 1
    return s

def target(x, by, s=1.0):
    return (f'<g transform="translate({x},{by}) scale({s})"><path d="M-8,0 L-8,-180 M8,0 L8,-180" stroke="#6d4423" stroke-width="10"/>'
            + ''.join(f'<circle cx="0" cy="-240" r="{r}" fill="{c}" stroke="{OUT}" stroke-width="2"/>' for r, c in ((80, '#f5efe0'), (62, '#c0392b'), (44, '#f5efe0'), (26, '#c0392b'), (10, '#f2c12e')))
            + '<path d="M-60,-300 L5,-245" stroke="#6d4423" stroke-width="5"/><path d="M-66,-306 l-12,-4 l4,12 Z" fill="#fff"/></g>')

def ola(x, by, s=1.0):
    return (f'<g transform="translate({x},{by}) scale({s})"><path d="M-60,0 L0,-150 L60,0" stroke="#6d4423" stroke-width="9" fill="none"/>'
            f'<path d="M-120,-150 L120,-150 L100,-200 L-100,-200 Z" fill="#8a5a2b" stroke="{OUT}" stroke-width="3"/>'
            + ''.join(f'<rect x="-110" y="{-232+k*9}" width="220" height="16" rx="7" fill="#e8d29a" stroke="#8a6a2a" stroke-width="1.5"/>' for k in range(3))
            + '<path d="M-90,-218 h180 M-90,-209 h150" stroke="#5a3a1e" stroke-width="1.5" stroke-dasharray="6 4"/></g>')

def kallanai(y, x0=0, x1=W):
    # ancient stone weir with sluice arches and water spilling over
    s = f'<rect x="{x0}" y="{y}" width="{x1-x0}" height="90" fill="url(#stone)" stroke="{OUT}" stroke-width="3"/>'
    s += ''.join(f'<path d="M{x},{y+90} L{x},{y+40} Q{x+40},{y+10} {x+80},{y+40} L{x+80},{y+90} Z" fill="#2f6f9c" stroke="{OUT}" stroke-width="2"/>' for x in range(x0 + 40, x1 - 80, 130))
    s += ''.join(f'<path d="M{x},{y} h120" stroke="#8c7654" stroke-width="3"/>' for x in range(x0, x1, 130))
    s += f'<rect x="{x0}" y="{y-14}" width="{x1-x0}" height="16" fill="#d8c49e" stroke="{OUT}" stroke-width="2"/>'
    return s


def umbrella(x, y, s=1.0):
    # வெண்கொற்றக்குடை – the royal white parasol
    sc = ''.join(f'<path d="M{-150+k*30},0 q15,22 30,0" fill="#fffaf0" stroke="#c9a24f" stroke-width="2"/>' for k in range(10))
    return (f'<g transform="translate({x},{y}) scale({s})"><line x1="0" y1="0" x2="0" y2="330" stroke="url(#goldh)" stroke-width="10"/>'
            f'<path d="M-160,0 Q-150,-90 0,-110 Q150,-90 160,0 Z" fill="#fffaf0" stroke="{OUT}" stroke-width="3"/>'
            f'<path d="M-110,-4 Q-100,-70 0,-86 M110,-4 Q100,-70 0,-86 M0,-110 V0" stroke="#e0d6c0" stroke-width="3" fill="none"/>'
            f'<path d="M-160,0 Q0,-14 160,0" stroke="url(#goldh)" stroke-width="10" fill="none"/>{sc}'
            f'<circle cx="0" cy="-116" r="12" fill="url(#gold)" stroke="{OUT}" stroke-width="2"/></g>')

def chamara(x, y, s=1.0, ang=-20):
    return (f'<g transform="translate({x},{y}) rotate({ang}) scale({s})"><line x1="0" y1="0" x2="0" y2="-170" stroke="url(#goldh)" stroke-width="8"/>'
            f'<path d="M0,-160 Q-40,-230 -10,-300 Q0,-250 10,-300 Q40,-230 0,-160 Z" fill="#fffaf0" stroke="#c9c2b0" stroke-width="2"/></g>')

def tiger_head(x, y, s=1.0):
    return (f'<g transform="translate({x},{y}) scale({s})"><circle r="34" fill="#f39c12" stroke="{OUT}" stroke-width="3"/>'
            f'<circle cx="-24" cy="-26" r="10" fill="#f39c12" stroke="{OUT}" stroke-width="2.5"/><circle cx="24" cy="-26" r="10" fill="#f39c12" stroke="{OUT}" stroke-width="2.5"/>'
            '<path d="M-20,-18 l8,10 M20,-18 l-8,10 M0,-30 v10 M-30,0 h10 M30,0 h-10" stroke="#3a1f00" stroke-width="4"/>'
            '<ellipse cx="0" cy="12" rx="14" ry="10" fill="#fff3d6"/><circle cx="-11" cy="-4" r="4" fill="#000"/><circle cx="11" cy="-4" r="4" fill="#000"/><path d="M-5,6 h10 l-5,6 Z" fill="#3a1f00"/></g>')

def niche(x, y, w=150, h=240):
    return (f'<rect x="{x-w/2}" y="{y}" width="{w}" height="{h}" fill="#6a3418" stroke="#3d1c0c" stroke-width="4"/>'
            f'<path d="M{x-w/2+14},{y+h} L{x-w/2+14},{y+60} Q{x},{y+10} {x+w/2-14},{y+60} L{x+w/2-14},{y+h} Z" fill="#4a220e" stroke="#c9a24f" stroke-width="3"/>'
            f'<path d="M{x},{y+90} q-30,40 0,80 q30,-40 0,-80 Z M{x-30},{y+150} q30,-10 60,0" fill="#c9a24f" stroke="#c9a24f" stroke-width="3" opacity="0.8"/>'
            f'<path d="M{x-w/2-10},{y} h{w+20}" stroke="#c9a24f" stroke-width="8"/>')

def drape(x, top, h, flip=False):
    sx = -1 if flip else 1
    return (f'<g transform="translate({x},{top}) scale({sx},1)"><path d="M0,0 L220,0 Q160,{h*0.35} 120,{h*0.55} Q90,{h*0.8} 110,{h} L0,{h} Z" fill="#9e1f24" stroke="{OUT}" stroke-width="3"/>'
            f'<path d="M40,0 Q60,{h*0.5} 40,{h} M90,0 Q100,{h*0.4} 80,{h*0.7}" stroke="#7a161a" stroke-width="6" fill="none"/>'
            f'<path d="M0,{h*0.55} Q70,{h*0.5} 125,{h*0.56}" stroke="url(#goldh)" stroke-width="12" fill="none"/><circle cx="128" cy="{h*0.6}" r="12" fill="url(#gold)"/>'
            f'<path d="M128,{h*0.62} v40" stroke="url(#gold)" stroke-width="6"/></g>')

def tufts(y0, y1, n=60, seed=1, col='#4f8a2f'):
    r = random.Random(seed); s = ''
    for _ in range(n):
        x, y = r.uniform(0, W), r.uniform(y0, y1); k = 0.5 + (y - y0) / max(1, y1 - y0)
        s += f'<path d="M{x:.0f},{y:.0f} l{-8*k:.0f},{-22*k:.0f} M{x:.0f},{y:.0f} l0,{-28*k:.0f} M{x:.0f},{y:.0f} l{8*k:.0f},{-22*k:.0f}" stroke="{col}" stroke-width="{2.5*k:.1f}" stroke-linecap="round"/>'
    return s

def flowers(y0, y1, n=30, seed=2):
    r = random.Random(seed); s = ''
    for _ in range(n):
        x, y = r.uniform(0, W), r.uniform(y0, y1); c = r.choice(['#f39c12', '#e74c3c', '#fff3d6', '#f1c40f'])
        s += ''.join(f'<circle cx="{x + 6*math.cos(a):.0f}" cy="{y + 6*math.sin(a):.0f}" r="4" fill="{c}"/>' for a in (0, 1.57, 3.14, 4.71)) + f'<circle cx="{x:.0f}" cy="{y:.0f}" r="3" fill="#7a4a00"/>'
    return s

def banana(x, by, s=1.0):
    p = [f'<g transform="translate({x},{by}) scale({s})"><path d="M-10,0 L-8,-200 L8,-200 L10,0 Z" fill="#6f8f3a" stroke="{OUT}" stroke-width="2"/>']
    for a, L in ((-150, 170), (-115, 190), (-75, 190), (-35, 170), (-95, 150)):
        r = math.radians(a); ex, ey = 170 * math.cos(r) * L / 170, -200 + L * math.sin(r)
        p.append(f'<path d="M0,-200 Q{ex*0.5 - 20:.0f},{-200 + (ey + 200) * 0.5 - 30:.0f} {ex:.0f},{ey:.0f} Q{ex*0.5 + 20:.0f},{-200 + (ey + 200) * 0.5 + 10:.0f} 0,-200 Z" fill="#5fa03a" stroke="#3d7a22" stroke-width="2"/>')
    return ''.join(p) + '</g>'

def boat(x, y, s=1.0):
    # பரிசல் coracle with a boatman
    return (f'<g transform="translate({x},{y}) scale({s})"><ellipse cx="0" cy="0" rx="70" ry="24" fill="#8a5a2b" stroke="{OUT}" stroke-width="3"/>'
            f'<ellipse cx="0" cy="-6" rx="60" ry="14" fill="#6d4423"/><path d="M-60,0 q60,14 120,0" stroke="#a87b4f" stroke-width="3" fill="none"/>'
            f'<line x1="20" y1="-90" x2="80" y2="40" stroke="#6d4423" stroke-width="6"/>'
            f'<path d="M-12,-10 L-10,-60 L12,-60 L14,-10 Z" fill="#f5efe0" stroke="{OUT}" stroke-width="2"/><circle cx="0" cy="-74" r="14" fill="#94603a" stroke="{OUT}" stroke-width="2"/></g>')
