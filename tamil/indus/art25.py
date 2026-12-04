# 2.5D style helpers (yt-2-5d-story-channel skill): 3D-perspective sets + detailed cel-shaded 2D characters with rim light.
# SVG in 1920x1080 space, rasterised at 2208x1242 (1.15x) like the other Tamil-myth videos.
import math, random, os, sys, subprocess
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.append(os.path.join(HERE, '../karikalan'))
import art2
from art2 import doc, uid, lin, sky, sun, cloud, palm, OUT as _OUT
from PIL import Image, ImageChops, ImageFilter
W, H = 1920, 1080
INK = '#120c06'
GOLD = '#c99a2e'
BRICK = ('#b5683e', '#9a5532', '#c98256')   # baked brick: face, shade, light

def P(pts): return ' '.join(f'{x:.1f},{y:.1f}' for x, y in pts)
def poly(pts, fill, extra=''): return f'<polygon points="{P(pts)}" fill="{fill}" {extra}/>'
def L(a, b, t): return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
def pt(u, r):
    """perspective-correct parameter: u in 0..1 along a receding edge whose far end is r times the near size"""
    return u * r / (1 + u * (r - 1)) if r != 1 else u

def brick_quad(near_top, far_top, far_bot, near_bot, rows=18, face=BRICK[0], mortar='#6e3d22', seed=1, op=0.55, cols=None):
    """a brick wall seen in perspective. near edge first. Courses converge to the vanishing point."""
    rnd = random.Random(seed)
    hn = near_bot[1] - near_top[1]; hf = far_bot[1] - far_top[1]; r = hf / hn if hn else 1
    s = [poly([near_top, far_top, far_bot, near_bot], face, f'stroke="{INK}" stroke-width="2"')]
    lines = []
    for i in range(1, rows):
        v = i / rows
        lines.append(f'M{L(near_top, near_bot, v)[0]:.1f},{L(near_top, near_bot, v)[1]:.1f} L{L(far_top, far_bot, v)[0]:.1f},{L(far_top, far_bot, v)[1]:.1f}')
    cols = cols or max(6, int(abs(far_top[0] - near_top[0]) / 30))
    for i in range(rows):
        v0, v1 = i / rows, (i + 1) / rows
        off = 0.5 if i % 2 else 0
        for j in range(cols):
            u = pt((j + off) / cols, 1 / max(r, 1e-3)) if False else (j + off) / cols
            # perspective spacing: joints get closer towards the far end
            uu = (u * r) / (1 + u * (r - 1)) if r != 1 else u
            uu = 1 - pt(1 - u, 1 / r) if r < 1 else uu
            a = L(L(near_top, far_top, uu), L(near_bot, far_bot, uu), v0)
            b = L(L(near_top, far_top, uu), L(near_bot, far_bot, uu), v1)
            lines.append(f'M{a[0]:.1f},{a[1]:.1f} L{b[0]:.1f},{b[1]:.1f}')
            if rnd.random() < 0.10:
                c = L(L(near_top, far_top, min(1, uu + 0.6 / cols)), L(near_bot, far_bot, min(1, uu + 0.6 / cols)), (v0 + v1) / 2)
                s.append(f'<circle cx="{c[0]:.1f}" cy="{c[1]:.1f}" r="{max(1.5, 5 * (1 - uu * (1 - r))):.1f}" fill="{BRICK[2]}" opacity="0.5"/>')
    s.append(f'<path d="{" ".join(lines)}" stroke="{mortar}" stroke-width="1.6" opacity="{op}" fill="none"/>')
    return ''.join(s)

def floor_grid(vp, y0, x_left=-600, x_right=2520, n=18, col='#00000022', rows=10, y1=H):
    """lines on the ground converging at the vanishing point vp, plus horizontal rows spaced in perspective"""
    s = []
    for i in range(n + 1):
        x = x_left + (x_right - x_left) * i / n
        a = L(vp, (x, y1), (y0 - vp[1]) / (y1 - vp[1]))
        s.append(f'M{a[0]:.1f},{a[1]:.1f} L{x:.1f},{y1}')
    for k in range(1, rows):
        t = (k / rows) ** 2
        y = y0 + (y1 - y0) * t
        s.append(f'M-200,{y:.1f} H{W + 200}')
    return f'<path d="{" ".join(s)}" stroke="{col}" stroke-width="2" fill="none"/>'

def glow(x, y, r, col='#ffd27a', op=0.55):
    i = uid('gl')
    return (f'<defs><radialGradient id="{i}"><stop offset="0" stop-color="{col}" stop-opacity="{op}"/>'
            f'<stop offset="0.45" stop-color="{col}" stop-opacity="{op*0.35}"/><stop offset="1" stop-color="{col}" stop-opacity="0"/></radialGradient></defs>'
            f'<circle cx="{x}" cy="{y}" r="{r}" fill="url(#{i})"/>')

def beam(pts, col='#fff1c4', op=0.14):
    i = uid('bm')
    (x0, y0), (x1, y1) = pts[0], pts[len(pts) // 2]
    return (f'<defs><linearGradient id="{i}" gradientUnits="userSpaceOnUse" x1="{x0}" y1="{y0}" x2="{x1}" y2="{y1}">'
            f'<stop offset="0" stop-color="{col}" stop-opacity="{op*1.6}"/><stop offset="1" stop-color="{col}" stop-opacity="0"/></linearGradient></defs>'
            + poly(pts, f'url(#{i})'))

def fog(y0, y1, col='#f3d9a8', op=0.35):
    i = uid('fg')
    return (f'<defs><linearGradient id="{i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{col}" stop-opacity="0"/>'
            f'<stop offset="0.6" stop-color="{col}" stop-opacity="{op}"/><stop offset="1" stop-color="{col}" stop-opacity="0"/></linearGradient></defs>'
            f'<rect x="-50" y="{y0}" width="{W+100}" height="{y1-y0}" fill="url(#{i})"/>')

def vignette(op=0.55):
    i = uid('vg')
    return (f'<defs><radialGradient id="{i}" cx="50%" cy="48%" r="72%"><stop offset="0.55" stop-color="#000" stop-opacity="0"/>'
            f'<stop offset="1" stop-color="#000" stop-opacity="{op}"/></radialGradient></defs><rect width="{W}" height="{H}" fill="url(#{i})"/>')

def house_side(vp, x_near, y_ground, h_near, depth_t, facade=BRICK, storeys=2, seed=3, door_at=(0.25, 0.7)):
    """one block of houses along a street side, receding to vp. x_near: near edge x at ground. depth_t: 0..1 how far it goes"""
    nt = (x_near, y_ground - h_near); nb = (x_near, y_ground)
    ft = L(nt, vp, depth_t); fb = L(nb, vp, depth_t)
    s = [brick_quad(nt, ft, fb, nb, rows=int(h_near / 22), face=facade[0], seed=seed)]
    r = (fb[1] - ft[1]) / (nb[1] - nt[1])
    # doors
    for k, du in enumerate(door_at):
        u0 = 1 - pt(1 - du, 1 / r) if r < 1 else du
        u1 = 1 - pt(1 - (du + 0.06), 1 / r) if r < 1 else du + 0.06
        a0 = L(nb, fb, u0); a1 = L(nb, fb, u1)
        ht0 = (nb[1] - nt[1]) * (1 - u0 * (1 - r)) * 0.42; ht1 = (nb[1] - nt[1]) * (1 - u1 * (1 - r)) * 0.42
        s.append(poly([a0, (a0[0], a0[1] - ht0), (a1[0], a1[1] - ht1), a1], '#2a170c', f'stroke="{INK}" stroke-width="2"'))
        s.append(f'<path d="M{a0[0]:.1f},{a0[1]-ht0:.1f} L{a1[0]:.1f},{a1[1]-ht1:.1f}" stroke="#7b4a26" stroke-width="{max(2, 8*(1-u0*(1-r))):.1f}"/>')
    # small high windows on the upper storey
    if storeys > 1:
        for wu in (0.12, 0.42, 0.62, 0.85):
            u0 = 1 - pt(1 - wu, 1 / r) if r < 1 else wu
            u1 = 1 - pt(1 - (wu + 0.035), 1 / r) if r < 1 else wu + 0.035
            sc0 = 1 - u0 * (1 - r); sc1 = 1 - u1 * (1 - r)
            a0 = L(nb, fb, u0); a1 = L(nb, fb, u1)
            hh = nb[1] - nt[1]
            y00, y01 = a0[1] - hh * sc0 * 0.80, a0[1] - hh * sc0 * 0.68
            y10, y11 = a1[1] - hh * sc1 * 0.80, a1[1] - hh * sc1 * 0.68
            s.append(poly([(a0[0], y00), (a1[0], y10), (a1[0], y11), (a0[0], y01)], '#1d0f07', f'stroke="{INK}" stroke-width="1.5"'))
        # storey line (wooden beam)
        s.append(f'<path d="M{L(nt, nb, 0.5)[0]:.1f},{L(nt, nb, 0.5)[1]:.1f} L{L(ft, fb, 0.5)[0]:.1f},{L(ft, fb, 0.5)[1]:.1f}" stroke="#5a3418" stroke-width="{max(3, h_near/40):.1f}"/>')
    # flat roof parapet
    s.append(f'<path d="M{nt[0]:.1f},{nt[1]:.1f} L{ft[0]:.1f},{ft[1]:.1f}" stroke="{facade[2]}" stroke-width="{max(4, h_near/30):.1f}"/>')
    return ''.join(s), (nt, ft, fb, nb)

def drain(vp, y_ground, x0, x1, depth_t=0.85, open_=False):
    """covered brick drain along the middle of the street"""
    a = L((x0, y_ground), vp, 0); b = L((x1, y_ground), vp, 0)
    c = L((x1, y_ground), vp, depth_t); d = L((x0, y_ground), vp, depth_t)
    s = poly([a, b, c, d], '#7a4a2c' if not open_ else '#3a2617', f'stroke="{INK}" stroke-width="2"')
    for k in range(1, 14):
        t = 1 - (1 - k / 14) ** 0.5
        p0 = L(a, d, t); p1 = L(b, c, t)
        s += f'<path d="M{p0[0]:.1f},{p0[1]:.1f} L{p1[0]:.1f},{p1[1]:.1f}" stroke="#4d2e1a" stroke-width="2"/>'
    return s

def no_tilak(svg):
    return svg.replace('r="4" fill="#c0392b"/>', 'r="0" fill="none"/>')

def person(*a, **k):
    """art2.person without the Tamil tilak dot (Indus / modern figures)"""
    return no_tilak(art2.person(*a, **k))

def headband(hc=-462, col=GOLD, jewel='#c0392b'):
    return (f'<path d="M-48,{hc-22} Q0,{hc-38} 48,{hc-22}" stroke="{col}" stroke-width="9" fill="none" stroke-linecap="round"/>'
            f'<circle cx="0" cy="{hc-31}" r="10" fill="{col}" stroke="{INK}" stroke-width="2"/><circle cx="0" cy="{hc-31}" r="4.5" fill="{jewel}"/>')

def bun(hc=-462, col='#1d120a', side=1):
    return f'<ellipse cx="{34*side}" cy="{hc-40}" rx="26" ry="22" fill="{col}" stroke="{INK}" stroke-width="2.5"/>'

def trefoil_robe(col='#c84b31', pat='#f3d9a8', base='#7a2618'):
    """shawl over the left shoulder with the trefoil pattern of the 'Priest-King' (body coords)"""
    s = [f'<path d="M-70,-404 Q-20,-396 66,-300 L72,-250 Q-10,-230 -76,-262 Q-90,-340 -70,-404 Z" fill="{col}" stroke="{INK}" stroke-width="3"/>',
         f'<path d="M-76,-262 Q-10,-230 72,-250 L70,-238 Q-12,-218 -78,-250 Z" fill="{base}"/>']
    for (x, y) in [(-50, -370), (-20, -330), (10, -300), (-55, -300), (30, -270), (-25, -270), (-40, -340)]:
        s.append(''.join(f'<circle cx="{x+6*math.cos(a):.1f}" cy="{y+6*math.sin(a):.1f}" r="6" fill="none" stroke="{pat}" stroke-width="2.5"/>'
                         for a in (-math.pi/2, math.pi/6, 5*math.pi/6)))
    return ''.join(s)

def bead_necklace(y=-398, col='#c0392b', n=13):
    s = []
    for i in range(n):
        a = math.pi * (0.15 + 0.7 * i / (n - 1))
        s.append(f'<ellipse cx="{-44*math.cos(a):.1f}" cy="{y+40*math.sin(a):.1f}" rx="6" ry="4.5" fill="{col}" stroke="{INK}" stroke-width="1.2"/>')
    return ''.join(s)

def pith_helmet(hc=-462):
    return (f'<path d="M-78,{hc-14} Q0,{hc-2} 78,{hc-14} Q60,{hc-26} 48,{hc-28} Q44,{hc-94} 0,{hc-96} Q-44,{hc-94} -48,{hc-28} Q-60,{hc-26} -78,{hc-14} Z" '
            f'fill="#efe6cf" stroke="{INK}" stroke-width="3"/><path d="M-48,{hc-32} Q0,{hc-22} 48,{hc-32}" stroke="#8a7a58" stroke-width="5" fill="none"/>')

def brim_hat(hc=-462, col='#b99a6a'):
    return (f'<path d="M-82,{hc-18} Q0,{hc-4} 82,{hc-18} Q70,{hc-30} 46,{hc-32} Q42,{hc-80} 0,{hc-82} Q-42,{hc-80} -46,{hc-32} Q-70,{hc-30} -82,{hc-18} Z" '
            f'fill="{col}" stroke="{INK}" stroke-width="3"/><path d="M-46,{hc-36} Q0,{hc-26} 46,{hc-36}" stroke="#5b4426" stroke-width="7" fill="none"/>')

def coat(col='#3c4a5c', col2='#2a3442'):
    """long coat for 1850s / 1920s figures (body coords), drawn in front of the dhoti"""
    return (f'<path d="M-74,-404 Q-92,-250 -78,-110 L78,-110 Q92,-250 74,-404 Q0,-424 -74,-404 Z" fill="{col}" stroke="{INK}" stroke-width="3.5"/>'
            f'<path d="M-74,-404 Q-92,-250 -78,-110 L-40,-110 Q-56,-260 -44,-404 Z" fill="{col2}"/>'
            f'<path d="M0,-404 L0,-110" stroke="{col2}" stroke-width="4"/><circle cx="8" cy="-340" r="5" fill="{GOLD}"/><circle cx="8" cy="-290" r="5" fill="{GOLD}"/><circle cx="8" cy="-240" r="5" fill="{GOLD}"/>')

def trousers(col='#5b5040'):
    return f'<path d="M-62,-262 L-58,-8 L-10,-8 L0,-200 L10,-8 L58,-8 L62,-262 Z" fill="{col}" stroke="{INK}" stroke-width="3"/>'

def brick_stack(x, by, n=4, s=1.0):
    out = []
    for r in range(n):
        for c in range(n - r):
            bx = x + (c - (n - r) / 2) * 64 * s + r * 0; by_ = by - r * 26 * s
            out.append(f'<rect x="{bx:.1f}" y="{by_-26*s:.1f}" width="{60*s:.1f}" height="{24*s:.1f}" rx="2" fill="{BRICK[0]}" stroke="{INK}" stroke-width="2"/>'
                       f'<rect x="{bx:.1f}" y="{by_-26*s:.1f}" width="{60*s:.1f}" height="{7*s:.1f}" fill="{BRICK[2]}" opacity="0.7"/>')
    return ''.join(out)

# ---------- Indus objects ----------
def unicorn_seal(cx, cy, s=1.0, glow_=False, col='#e8dcc0', col2='#c7b48e'):
    """square steatite seal with the one-horned animal and a line of signs (stylised)"""
    k = s
    g = [glow(cx, cy, 260 * k, '#ffd27a', 0.5) if glow_ else '']
    g.append(f'<g transform="translate({cx},{cy}) scale({k})">')
    g.append(f'<rect x="-150" y="-150" width="300" height="300" rx="18" fill="{col2}" stroke="{INK}" stroke-width="5"/>'
             f'<rect x="-136" y="-136" width="272" height="272" rx="12" fill="{col}" stroke="#a8946c" stroke-width="3"/>')
    g.append(signs(-108, -100, 0.9, n=5, col='#6b5a3a'))
    # animal (facing left): body, neck, head, single long horn, legs, tail
    g.append('<path d="M-70,30 Q-60,-10 -10,-6 Q50,-10 78,10 Q92,40 80,64 L70,64 L66,40 Q30,52 -20,48 L-30,72 L-40,72 L-40,44 Q-66,46 -70,30 Z" fill="#b39c70" stroke="#5f4d2f" stroke-width="4"/>')
    g.append('<path d="M-60,22 Q-82,-10 -78,-34 Q-70,-50 -54,-44 Q-40,-20 -40,6 Z" fill="#b39c70" stroke="#5f4d2f" stroke-width="4"/>')
    g.append('<path d="M-74,-38 Q-90,-70 -60,-96" stroke="#5f4d2f" stroke-width="6" fill="none" stroke-linecap="round"/>')
    g.append('<path d="M80,20 Q104,4 98,-22" stroke="#5f4d2f" stroke-width="4" fill="none"/><path d="M60,64 L58,88 M72,62 L74,88 M-34,70 L-36,90 M-24,68 L-20,90" stroke="#5f4d2f" stroke-width="6"/>')
    g.append('<path d="M-58,-38 l4,4" stroke="#3b2e1a" stroke-width="5" stroke-linecap="round"/><path d="M-40,40 Q-10,30 20,40 Q50,30 70,40" stroke="#8a7550" stroke-width="3" fill="none"/>')
    # offering stand below the head
    g.append('<path d="M-104,96 L-86,40 L-78,96 Z M-110,36 h40" stroke="#5f4d2f" stroke-width="4" fill="#a8946c"/>')
    g.append('</g>')
    return ''.join(g)

GLYPHS = [
    'M0,-16 L0,16 M-10,-16 Q0,-4 10,-16',                        # fish-like
    'M-10,-16 L10,-16 L6,16 L-6,16 Z',                            # jar
    'M-12,16 L-12,-16 M-4,16 L-4,-16 M4,16 L4,-16 M12,16 L12,-16', # strokes
    'M-12,-12 L12,12 M12,-12 L-12,12',                            # cross
    'M0,-16 L12,10 L-12,10 Z',                                    # triangle
    'M-12,-16 Q0,0 -12,16 M12,-16 Q0,0 12,16',                    # brackets
    'M-12,0 H12 M0,-16 V16 M-8,-12 L8,-12',                       # man-like
    'M-12,-14 H12 M-12,-4 H12 M-12,6 H12 M-12,16 H12',            # comb
]
def signs(x, y, s=1.0, n=5, col='#4a3a20', seed=7, gap=46):
    rnd = random.Random(seed)
    return ''.join(f'<path transform="translate({x+i*gap*s:.1f},{y}) scale({s})" d="{GLYPHS[rnd.randrange(len(GLYPHS))]}" stroke="{col}" stroke-width="{5/s if s>1 else 5}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' for i in range(n))

def toy_cart(x, by, s=1.0):
    return (f'<g transform="translate({x},{by}) scale({s})"><path d="M-70,-40 L70,-40 L60,-10 L-60,-10 Z" fill="#c98256" stroke="{INK}" stroke-width="3"/>'
            f'<circle cx="-42" cy="-6" r="20" fill="#b5683e" stroke="{INK}" stroke-width="3"/><circle cx="42" cy="-6" r="20" fill="#b5683e" stroke="{INK}" stroke-width="3"/>'
            f'<circle cx="-42" cy="-6" r="5" fill="{INK}"/><circle cx="42" cy="-6" r="5" fill="{INK}"/><path d="M70,-30 L120,-36" stroke="{INK}" stroke-width="4"/></g>')

def clay_bull(x, by, s=1.0, head=True):
    b = (f'<g transform="translate({x},{by}) scale({s})"><path d="M-50,-30 Q-40,-62 0,-60 Q40,-62 50,-36 L46,-10 L36,-10 L34,-26 L-30,-26 L-34,-10 L-44,-10 Z" fill="#c98256" stroke="{INK}" stroke-width="3"/>'
         f'<path d="M-14,-62 q8,-14 20,-4" fill="#b5683e" stroke="{INK}" stroke-width="2.5"/>')
    if head:
        b += f'<path d="M44,-52 Q70,-62 78,-40 Q74,-28 56,-30 Z" fill="#c98256" stroke="{INK}" stroke-width="3"/><path d="M60,-58 l-6,-14 M70,-56 l4,-14" stroke="{INK}" stroke-width="3"/><circle cx="64" cy="-44" r="2.5" fill="{INK}"/>'
    return b + '</g>'

def bull_head(x, y, s=1.0):
    """separate nodding head for the toy bull (layer)"""
    return (f'<g transform="translate({x},{y}) scale({s})"><path d="M-6,-8 Q20,-18 28,4 Q24,16 6,14 Z" fill="#c98256" stroke="{INK}" stroke-width="3"/>'
            f'<path d="M10,-14 l-6,-14 M20,-12 l4,-14" stroke="{INK}" stroke-width="3"/><circle cx="14" cy="0" r="2.5" fill="{INK}"/></g>')

def pot(x, by, s=1.0, col='#a8452c', band='#2b1308', pipal=True):
    g = (f'<g transform="translate({x},{by}) scale({s})"><path d="M-30,-150 Q-34,-136 -24,-130 Q-74,-100 -66,-50 Q-58,-6 0,0 Q58,-6 66,-50 Q74,-100 24,-130 Q34,-136 30,-150 Z" '
         f'fill="{col}" stroke="{INK}" stroke-width="3"/><path d="M-60,-92 Q0,-80 60,-92 M-66,-56 Q0,-44 66,-56" stroke="{band}" stroke-width="5" fill="none"/>')
    if pipal:
        g += f'<path d="M0,-86 Q-16,-76 -12,-66 Q-6,-58 0,-56 Q6,-58 12,-66 Q16,-76 0,-86 Z M0,-56 v6" fill="{band}" stroke="{band}" stroke-width="2"/>'
    return g + '</g>'

def boat_sail(x, y, s=1.0, sail='#efe2c4', hull='#6b4423', flip=False):
    sx = -s if flip else s
    return (f'<g transform="translate({x},{y}) scale({sx},{s})">'
            f'<path d="M-180,-10 Q-150,40 0,44 Q150,40 190,-24 Q140,6 0,8 Q-120,8 -180,-10 Z" fill="{hull}" stroke="{INK}" stroke-width="4"/>'
            f'<path d="M-170,-6 Q0,14 186,-20" stroke="#8a5a30" stroke-width="5" fill="none"/>'
            f'<path d="M0,6 L0,-300" stroke="#3b2412" stroke-width="9"/><path d="M-120,-280 L120,-280" stroke="#3b2412" stroke-width="6"/>'
            f'<path d="M-112,-276 Q-130,-150 -96,-40 L100,-40 Q120,-150 112,-276 Z" fill="{sail}" stroke="{INK}" stroke-width="4"/>'
            f'<path d="M-104,-210 Q0,-196 108,-210 M-110,-140 Q0,-126 112,-140 M-100,-80 Q0,-66 104,-80" stroke="#c9b48a" stroke-width="3" fill="none"/>'
            f'<path d="M150,-24 L196,-60" stroke="#3b2412" stroke-width="7"/></g>')

def ziggurat(x, base, s=1.0, col='#c9a46a', col2='#9e7d4a'):
    g = [f'<g transform="translate({x},{base}) scale({s})">']
    for i, (w, h) in enumerate([(520, 90), (380, 80), (240, 70)]):
        y = -sum(hh for _, hh in [(520, 90), (380, 80), (240, 70)][:i])
        g.append(f'<rect x="{-w/2}" y="{y-h}" width="{w}" height="{h}" fill="{col}" stroke="{INK}" stroke-width="3"/><rect x="{w/2-w*0.18}" y="{y-h}" width="{w*0.18}" height="{h}" fill="{col2}"/>')
    g.append(f'<path d="M-20,0 L-20,-240 L20,-240 L20,0" fill="{col2}" stroke="{INK}" stroke-width="2"/><rect x="-60" y="-300" width="120" height="60" fill="{col}" stroke="{INK}" stroke-width="3"/></g>')
    return ''.join(g)

def pyramid(x, base, s=1.0, col='#e2c48a', col2='#b8955a'):
    return (f'<g transform="translate({x},{base}) scale({s})"><path d="M-300,0 L0,-260 L300,0 Z" fill="{col}" stroke="{INK}" stroke-width="3"/>'
            f'<path d="M0,-260 L300,0 L90,0 Z" fill="{col2}"/></g>')

def stupa(x, base, s=1.0):
    return (f'<g transform="translate({x},{base}) scale({s})"><rect x="-240" y="-90" width="480" height="90" fill="#a7744c" stroke="{INK}" stroke-width="3"/>'
            f'<path d="M-180,-90 Q-170,-250 0,-260 Q170,-250 180,-90 Z" fill="#b98258" stroke="{INK}" stroke-width="3"/>'
            f'<path d="M0,-260 Q120,-250 180,-90 L120,-90 Q100,-220 0,-260 Z" fill="#9a6a44"/>'
            f'<path d="M-200,-40 h400 M-200,-64 h400" stroke="#7d5436" stroke-width="3"/></g>')

def bullock_cart(x, by, s=1.0, flip=False):
    sx = -s if flip else s
    return (f'<g transform="translate({x},{by}) scale({sx},{s})">'
            f'<path d="M-160,-120 L80,-120 L70,-90 L-150,-90 Z" fill="#a8743f" stroke="{INK}" stroke-width="3"/>'
            f'<path d="M-150,-120 L-150,-170 M-100,-120 L-100,-170 M-50,-120 L-50,-170 M0,-120 L0,-170 M50,-120 L50,-170" stroke="#7a4f26" stroke-width="5"/>'
            f'<circle cx="-60" cy="-60" r="62" fill="none" stroke="#6b4423" stroke-width="10"/><circle cx="-60" cy="-60" r="10" fill="#6b4423"/>'
            f'<path d="M-60,-120 L-60,0 M-120,-60 L0,-60 M-102,-102 L-18,-18 M-18,-102 L-102,-18" stroke="#6b4423" stroke-width="5"/>'
            f'<path d="M80,-106 L240,-96" stroke="#6b4423" stroke-width="7"/>'
            f'<path d="M190,-120 Q200,-160 260,-160 Q330,-160 340,-120 L336,-70 L326,-70 L322,-100 L220,-100 L214,-70 L204,-70 Z" fill="#e8e2d6" stroke="{INK}" stroke-width="3"/>'
            f'<path d="M330,-150 Q362,-160 372,-136 Q366,-120 346,-122 Z" fill="#e8e2d6" stroke="{INK}" stroke-width="3"/><path d="M350,-156 q-6,-20 6,-26 M362,-154 q10,-16 0,-28" stroke="#8a7a68" stroke-width="5" fill="none"/>'
            f'<path d="M250,-160 q10,-22 26,-4" fill="#d8d0c2" stroke="{INK}" stroke-width="2"/></g>')

def ruins_wall(x0, x1, base, h, seed=4, col=BRICK[0]):
    rnd = random.Random(seed)
    pts = [(x0, base)]
    x = x0
    while x < x1:
        pts.append((x, base - h * rnd.uniform(0.35, 1.0))); x += rnd.uniform(30, 90)
    pts += [(x1, base - h * rnd.uniform(0.3, 0.8)), (x1, base)]
    s = poly(pts, col, f'stroke="{INK}" stroke-width="2.5"')
    s += ''.join(f'<path d="M{x0},{base-k*22} H{x1}" stroke="#6e3d22" stroke-width="1.5" opacity="0.5"/>' for k in range(1, int(h / 22)))
    return f'<g>{s}</g>'

# ---------- character post-process: 2-tone cel shading + rim light ----------
def celrim(path, light=(1, -0.4), rim='#ffd27a', shade_op=0.38, shade_col=(40, 18, 30), rim_w=None, band=0.28):
    """Darken the side of the figure away from the light (hard two-tone edge) and add a rim-light line on the lit edge.
    Works on a transparent character PNG in place (and on its _blink twin if present)."""
    rim_w = rim_w or max(4, int(round(4.4 * RS)))
    import glob
    for p in [path, path.replace('.png', '_blink.png')] + sorted(glob.glob(path.replace('.png', '_p*.png'))):
        if not os.path.exists(p): continue
        im = Image.open(p).convert('RGBA'); a = im.getchannel('A')
        bb = a.getbbox()
        if not bb: continue
        wdt = bb[2] - bb[0]
        lx, ly = light; n = math.hypot(lx, ly); lx, ly = lx / n, ly / n
        # shadow side = alpha minus alpha shifted toward the light by band*width (hard edge)
        d = int(wdt * band)
        sh = ImageChops.offset(a, int(-lx * d), int(-ly * d * 0.4))
        shadow = ImageChops.subtract(a, ImageChops.multiply(a, sh).point(lambda v: 255 if v > 128 else 0))
        shadow = shadow.point(lambda v: int(v * shade_op))
        dark = Image.new('RGBA', im.size, shade_col + (0,)); dark.putalpha(shadow)
        im = Image.alpha_composite(im, dark)
        # rim = alpha minus alpha shifted away from the light by rim_w px, restricted to the lit edge
        r2 = ImageChops.offset(a, int(lx * rim_w), int(ly * rim_w))
        rimm = ImageChops.subtract(a, r2).filter(ImageFilter.GaussianBlur(0.8))
        col = tuple(int(rim[i:i + 2], 16) for i in (1, 3, 5))
        rl = Image.new('RGBA', im.size, col + (0,)); rl.putalpha(rimm.point(lambda v: min(255, int(v * 0.95))))
        im = Image.alpha_composite(im, rl)
        im.save(p)

RS = float(os.environ.get('RS', '1.15'))      # raster scale: 1.15 = old picture style, 2.3 = documentary close-ups
def raster(svg, png, w=None, h=None):
    w = w or int(round(1920 * RS)); h = h or int(round(1080 * RS))
    open(png.replace('.png', '.svg'), 'w').write(svg)
    subprocess.run(['rsvg-convert', '-w', str(w), '-h', str(h), png.replace('.png', '.svg'), '-o', png], check=True)

# ---------- tiny 3D projector for sets (Great Bath, reservoir, dock, city grid) ----------
class Cam:
    """pinhole camera. World: x right, y up, z forward (metres). eye=(x,y,z); pitch in degrees (down is negative); f in px."""
    def __init__(self, eye=(0, 8, -20), pitch=-18, yaw=0, f=1100, cx=W / 2, cy=H / 2):
        self.e = eye; self.p = math.radians(pitch); self.yw = math.radians(yaw); self.f = f; self.cx = cx; self.cy = cy
    def cam(self, X, Y, Z):
        x, y, z = X - self.e[0], Y - self.e[1], Z - self.e[2]
        c, s = math.cos(self.yw), math.sin(self.yw); x, z = c * x - s * z, s * x + c * z
        c, s = math.cos(self.p), math.sin(self.p); y, z = c * y - s * z, s * y + c * z
        return x, y, z
    def __call__(self, X, Y, Z):
        x, y, z = self.cam(X, Y, Z); z = max(z, 0.05)
        return (self.cx + self.f * x / z, self.cy - self.f * y / z)
    def depth(self, X, Y, Z): return self.cam(X, Y, Z)[2]
    def scale(self, X, Y, Z): return self.f / max(self.cam(X, Y, Z)[2], 0.05)

def face(cam, pts3, fill, stroke=INK, sw=2, extra=''):
    return poly([cam(*p) for p in pts3], fill, f'stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round" {extra}')

def box(cam, x0, y0, z0, x1, y1, z1, top='#c98256', side='#a35e36', front='#b5683e', sw=2):
    """axis-aligned box; draws the faces that face the camera (back to front order handled by caller)"""
    e = cam.e; out = []
    if e[1] > y1: out.append(face(cam, [(x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)], top, sw=sw))
    if e[2] < z0: out.append(face(cam, [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0)], front, sw=sw))
    if e[0] < x0: out.append(face(cam, [(x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)], side, sw=sw))
    if e[0] > x1: out.append(face(cam, [(x1, y0, z0), (x1, y0, z1), (x1, y1, z1), (x1, y1, z0)], side, sw=sw))
    return ''.join(out)

def bricks_on(cam, p0, p1, p2, p3, rows=6, col='#6e3d22', op=0.45):
    """mortar lines on a 3D quad (p0-p1 bottom edge, p3-p2 top edge)"""
    s = []
    for i in range(1, rows):
        t = i / rows
        a = tuple(p0[k] + (p3[k] - p0[k]) * t for k in range(3)); b = tuple(p1[k] + (p2[k] - p1[k]) * t for k in range(3))
        A, B = cam(*a), cam(*b); s.append(f'M{A[0]:.1f},{A[1]:.1f} L{B[0]:.1f},{B[1]:.1f}')
    return f'<path d="{" ".join(s)}" stroke="{col}" stroke-width="1.4" opacity="{op}" fill="none"/>'

def steps3d(cam, x0, x1, z_top, z_bot, y_top, y_bot, n=8, axis='z', tread='#c98256', riser='#9a5532'):
    """staircase going down from (z_top, y_top) to (z_bot, y_bot) between x0..x1 (axis z)"""
    out = []
    for i in range(n):
        za = z_top + (z_bot - z_top) * i / n; zb = z_top + (z_bot - z_top) * (i + 1) / n
        ya = y_top + (y_bot - y_top) * i / n; yb = y_top + (y_bot - y_top) * (i + 1) / n
        out.append(face(cam, [(x0, ya, za), (x1, ya, za), (x1, yb, za), (x0, yb, za)], riser, sw=1.5))
        out.append(face(cam, [(x0, yb, za), (x1, yb, za), (x1, yb, zb), (x0, yb, zb)], tread, sw=1.5))
    return ''.join(out)

def figure_at(cam, X, Z, fn, Y=0, base=1.0 / 520 * 1.7, **k):
    """place a 2D character (520 units tall at s=1) standing at world (X, Y, Z), ~1.7 m tall"""
    sx, sy = cam(X, Y, Z); s = cam.scale(X, Y, Z) * base
    return fn(cx=sx, by=sy, s=s, **k)

def clipped(cam, opening3, content):
    """draw content (walls/water/steps inside a pit) clipped to the pit's opening at ground level"""
    i = uid('cp')
    return f'<defs><clipPath id="{i}"><polygon points="{P([cam(*p) for p in opening3])}"/></clipPath></defs><g clip-path="url(#{i})">{content}</g>'
