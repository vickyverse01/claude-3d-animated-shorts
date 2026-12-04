# Indus Valley scenes in the 2.5D style. python3 scenes.py [s01,s02,...]  -> scenes/<sid>.png, layer PNGs, scenes/layers.json
import os, sys, json, math, subprocess
from art25 import *
from art2 import doc, TAMIL_FONT
import art2

SIL = '<filter id="sil"><feFlood flood-color="#2a1608"/><feComposite in2="SourceAlpha" operator="in"/></filter>'
SCN = {}
def scene(f): SCN[f.__name__] = f; return f

SD = os.environ.get('SD', 'scenes')   # scenes_doc for the documentary build (RS=2.3)
def build(sid):
    os.makedirs(SD, exist_ok=True)
    d = SCN[sid]()
    raster(doc(d['bg'], SIL), f'{SD}/{sid}.png')
    if d.get('post'): d['post'](f'{SD}/{sid}.png')
    meta = []; meta2 = []
    for ly in d.get('layers', []):
        name, svg, kind, pivot = ly[:4]; opt = ly[4] if len(ly) > 4 else {}
        p = f'{SD}/{sid}_{name}.png'
        raster(doc(svg, SIL), p)
        if opt.get('blink'): raster(doc(opt['blink'], SIL), p.replace('.png', '_blink.png'))
        for k, ps in enumerate(opt.get('poses', [])): raster(doc(ps, SIL), p.replace('.png', f'_p{k+1}.png'))
        if opt.get('rim', True) and d.get('rim'): celrim(p, light=d.get('light', (1, -0.4)), rim=d['rim'], shade_op=opt.get('shade', 0.36))
        meta.append([name, kind, list(pivot)])
        meta2.append({'name': name, 'kind': opt.get('doc_kind', kind), 'pivot': list(pivot), 'poses': len(opt.get('poses', [])),
                      'depth': opt.get('depth', 0.0 if not opt.get('rim', True) and kind == 'still' else 0.5), 'focus': opt.get('focus', opt.get('rim', True))})
    L = json.load(open(f'{SD}/layers.json')) if os.path.exists(f'{SD}/layers.json') else {}
    L[sid] = {'layers': meta, 'layers2': meta2, 'particles': d.get('particles'), 'nocap': d.get('nocap', False),
              'shots': d.get('shots'), 'lower': d.get('lower')}
    json.dump(L, open(f'{SD}/layers.json', 'w'), indent=1)
    print('built', sid, flush=True)

def walk_poses(f, swing=26, **k):
    """two arm-swing poses for walking (alternate them with the 'walk' motion)"""
    h = k.pop('hands', None) or ((-92, -250), (98, -258))
    a = ((h[0][0] - swing, h[0][1] + 6), (h[1][0] - swing, h[1][1] - 6)); b = ((h[0][0] + swing, h[0][1] - 6), (h[1][0] + swing, h[1][1] + 6))
    return [f(hands=a, **k), f(hands=b, **k)]

def P2(f, **k):
    """character + its blink twin"""
    return f(**k), f(**{**k, 'closed': True})

def street_set(vp=(960, 470), hl=760, sky_stops=None, ground=('#c9a06e', '#a7794d'), dusk=False, seed=1):
    """Mohenjo-daro street: two-storey baked-brick houses on both sides, covered drain, citadel mound at the far end"""
    b = [sky(sky_stops or [(0, '#3d2b4f'), (0.45, '#c9785a'), (0.8, '#f6b26b'), (1, '#ffd89a')])]
    b.append(glow(vp[0] + 40, vp[1] - 60, 520, '#ffd89a', 0.75))
    b.append(sun(vp[0] + 40, vp[1] - 50, 62, '#fff2c8', rays=False))
    # citadel mound and its buildings far away (hazy)
    b.append(f'<g opacity="0.75">{poly([(600, vp[1]+6), (700, vp[1]-60), (1250, vp[1]-66), (1340, vp[1]+6)], "#b98a5e")}'
             f'<rect x="760" y="{vp[1]-120}" width="160" height="60" fill="#a8774c"/><rect x="1040" y="{vp[1]-110}" width="120" height="50" fill="#a8774c"/>'
             f'<rect x="930" y="{vp[1]-146}" width="90" height="86" fill="#9c6c44"/></g>')
    gi, gd = lin([(0, ground[0]), (1, ground[1])])
    b.append(gd + f'<rect x="0" y="{vp[1]}" width="{W}" height="{H-vp[1]}" fill="url(#{gi})"/>')
    b.append(floor_grid(vp, vp[1] + 4, n=14, col='#5a361a18', rows=1))
    import random as _r
    rr = _r.Random(seed)
    for _ in range(260):   # earth texture: pebbles and ruts, smaller with distance
        t = rr.random() ** 0.6; x = rr.uniform(-400, W + 400); q = L((x, H + 40), vp, 1 - t)
        b.append(f'<ellipse cx="{q[0]:.0f}" cy="{q[1]:.0f}" rx="{1+7*t:.1f}" ry="{0.6+3*t:.1f}" fill="#7a5230" opacity="0.35"/>')
    b.append(drain(vp, H + 40, 900, 1020, depth_t=0.93))
    # houses: near block, lane gap, second block - both sides
    for side, xn in (('L', -180), ('R', W + 180)):
        g1, q1 = house_side(vp, xn, H + 40, hl, 0.42, seed=seed + (0 if side == 'L' else 5), door_at=(0.18, 0.62))
        a = L((xn, H + 40), vp, 0.5)
        g2, q2 = house_side(vp, a[0], a[1], hl * 0.5, 0.72, seed=seed + 9 + (0 if side == 'L' else 3), door_at=(0.3, 0.75))
        lane0 = L((xn, H + 40), vp, 0.42); lane1 = L((xn, H + 40), vp, 0.5)
        top0 = (lane0[0], lane0[1] - hl * 0.58); top1 = (lane1[0], lane1[1] - hl * 0.5)
        b.append(poly([top0, top1, lane1, lane0], '#3a2214'))                      # dark cross-lane opening
        b.append(beam([L(top0, lane0, 0.2), L(top1, lane1, 0.2), (lane1[0] + (300 if side == 'L' else -300), lane1[1] + 40), (lane0[0] + (360 if side == 'L' else -360), lane0[1] + 60)], '#ffd89a', 0.12))
        b.append(g2); b.append(g1)
    b.append(fog(vp[1] - 140, vp[1] + 120, '#ffd8a0', 0.45))
    return ''.join(b)

def man(cx=520, by=1035, s=0.92, closed=False, flip=False, robe=False, hands=None, front=''):
    f = front + (trefoil_robe() if robe else '') + bead_necklace(col='#c0392b')
    return person(cx, by, s, skin='brown', dhoti='#efe4cc', dhoti2='#d6c7a6', border='#9c5a2e', hair='#1d120a', beard='#24160c',
                  expr='smile', closed=closed, jewel=False, flip=flip, hands=hands or ((-92, -250), (98, -258)), front=f + headband(col='#e9dcc0', jewel='#c0392b'))

def woman(cx=1380, by=1010, s=0.86, closed=False, flip=False, pot_on_head=True, rhand=(96, -250)):
    hc = -462
    fr = bun(hc, side=-1) + bead_necklace(col='#d35400', n=15)
    fr += ''.join(f'<path d="M{L((60,-392),rhand,0.6+0.08*k)[0]-13:.0f},{L((60,-392),rhand,0.6+0.08*k)[1]:.0f} h26" stroke="#efe6d2" stroke-width="6" stroke-linecap="round"/>' for k in range(4))
    if pot_on_head:
        fr += pot(0, hc - 52, 0.62, pipal=True)
        fr += art2._arm(-60, -392, -62, -585, '#b77a4f', '#94603a', bangle=False)
        fr += ''.join(f'<path d="M{L((-60,-392),(-62,-585),0.5+0.08*k)[0]-14:.0f},{L((-60,-392),(-62,-585),0.5+0.08*k)[1]:.0f} h28" stroke="#efe6d2" stroke-width="6" stroke-linecap="round"/>' for k in range(4))
    return person(cx, by, s, skin='brown', dhoti='#c0603a', dhoti2='#a24a2a', border='#f0c060', top='#e8b04a', hair='#1d120a',
                  expr='smile', closed=closed, jewel=False, flip=flip, hands=((-62, -585), rhand) if pot_on_head else None, front=fr)

def child(cx=930, by=960, s=0.55, closed=False, flip=False, hands=None):
    return person(cx, by, s, skin='brown', dhoti='#efe4cc', dhoti2='#d6c7a6', border='#c0392b', head='kudumi', hair='#1d120a',
                  expr='smile', closed=closed, jewel=False, child=True, flip=flip, hands=hands or ((-92, -250), (150, -200)), front=bead_necklace(col='#e67e22', n=9))

def silhouettes(vp, n=5, seed=2):
    import random
    rnd = random.Random(seed); g = []
    for i in range(n):
        t = rnd.uniform(0.6, 0.82)
        x = L((rnd.uniform(700, 1220), H + 40), vp, t)
        g.append(f'<g filter="url(#sil)" opacity="0.8">{person(x[0], x[1], (1 - t) * 0.62, skin="brown", jewel=False, flip=rnd.random() < 0.5)}</g>')
    return ''.join(g)

# ---------------- scenes ----------------
@scene
def s01():
    vp = (960, 470)
    bg = street_set(vp) + silhouettes(vp, 6)
    m = P2(man, cx=470, by=1050, s=0.92)
    w = P2(woman, cx=1420, by=1030, s=0.86)
    c = P2(child, cx=860, by=985, s=0.5)
    cart = toy_cart(1030, 980, 0.62) + f'<path d="M{860+75*0.5*1.18:.0f},{985-200*0.5:.0f} Q960,960 {1030+120*0.62:.0f},{980-36*0.62:.0f}" stroke="#3b2412" stroke-width="2" fill="none"/>'
    if os.environ.get('SD') == 'scenes_doc':
        # documentary version: crowd walking in the distance, the woman walks along the street, the man points at the houses
        bg = street_set(vp) + vignette(0.5)
        crowd = silhouettes(vp, 6)
        wp = walk_poses(woman, cx=1420, by=1030, s=0.86) if False else [woman(cx=1420, by=1030, s=0.86), woman(cx=1420, by=1022, s=0.86)]
        mp = [man(cx=470, by=1050, s=0.92, hands=((-92, -250), (215, -470))), man(cx=470, by=1050, s=0.92, hands=((-92, -250), (205, -440)))]
        cp = walk_poses(child, cx=860, by=985, s=0.5, swing=16, hands=((-92, -250), (150, -200)))
        return dict(bg=bg, rim='#ffd89a', light=(0.75, -0.65), lower=('MOHENJO-DARO', 'Indus Valley  ·  c. 2500 BCE'),
                    shots=[(3.6, (1.0, 1.12, (0.5, 0.5), (0.5, 0.46))),          # wide: the whole street, push in
                           (3.2, (2.0, 2.1, (0.76, 0.66), (0.66, 0.66))),        # follow the woman with the pot
                           (3.4, (1.75, 1.95, (0.22, 0.62), (0.3, 0.6)))],        # the man points at the houses
                    layers=[('crowd', crowd, 'still', (960, 470), {'rim': False, 'doc_kind': 'walk:0,-40', 'depth': 0.15}),
                            ('cart', cart, 'still', (0, 0), {'rim': False, 'doc_kind': 'walk:-170,-20', 'depth': 0.45}),
                            ('child', c[0], 'breathe', (860, 985), {'blink': c[1], 'poses': cp, 'doc_kind': 'walk:-170,-20', 'depth': 0.45}),
                            ('man', m[0], 'breathe', (470, 1050), {'blink': m[1], 'poses': mp, 'doc_kind': 'gesture', 'depth': 0.7}),
                            ('woman', w[0], 'breathe', (1420, 1030), {'blink': w[1], 'poses': [woman(cx=1420, by=1030, s=0.86, rhand=(66, -256)), woman(cx=1420, by=1030, s=0.86, rhand=(128, -262))], 'doc_kind': 'walk:-260,-30', 'depth': 0.6})],
                    particles={'kind': 'dust', 'n': 140, 'col': '#ffe2a8', 'front': 0.35})
    return dict(bg=bg + vignette(0.5), rim='#ffd89a', light=(0.75, -0.65),
                layers=[('cart', cart, 'still', (0, 0), {'rim': False}),
                        ('child', c[0], 'breathe', (860, 985), {'blink': c[1]}),
                        ('man', m[0], 'breathe', (470, 1050), {'blink': m[1]}),
                        ('woman', w[0], 'breathe', (1420, 1030), {'blink': w[1]})],
                particles={'kind': 'dust', 'n': 110, 'col': '#ffe2a8', 'front': 0.3})


def engineer(cx=0, by=0, s=1.0, closed=False, flip=False, hands=None):
    hc = -462
    return person(cx, by, s, skin='fair', dhoti='#5b5040', dhoti2='#4a4034', border='#3a3228', top='#efe8d8', hair='#6b4a2a', mustache='#6b4a2a',
                  expr='smile', closed=closed, jewel=False, flip=flip, hands=hands or ((-92, -250), (150, -420)),
                  behind=trousers('#5b5040'), front=pith_helmet(hc))

def archaeologist(cx=0, by=0, s=1.0, closed=False, flip=False, hands=None):
    hc = -462
    brush = f'<path d="M{(hands or ((0,0),(120,-330)))[1][0]},{(hands or ((0,0),(120,-330)))[1][1]} l30,-40" stroke="#6b4423" stroke-width="7"/>'
    return person(cx, by, s, skin='wheat', dhoti='#8a7a5a', dhoti2='#76684c', border='#5a4c34', top='#d8c8a0', hair='#3a2a1a',
                  expr='smile', closed=closed, jewel=False, flip=flip, hands=hands or ((-92, -250), (120, -330)),
                  behind=trousers('#8a7a5a'), front=brim_hat(hc) + brush)

def worker(cx=0, by=0, s=1.0, closed=False, flip=False, load=True):
    hc = -462
    fr = ''
    if load:
        fr = (f'<path d="M-70,{hc-50} Q0,{hc-80} 70,{hc-50} L60,{hc-20} Q0,{hc-34} -60,{hc-20} Z" fill="#b38b4f" stroke="{INK}" stroke-width="3"/>'
              + brick_stack(0, hc - 52, 2, 0.7))
    return person(cx, by, s, skin='dark', dhoti='#efe4cc', dhoti2='#d6c7a6', border='#7a5a3a', head='turban', hair='#1d120a', mustache='#1d120a',
                  expr='smile', closed=closed, jewel=False, flip=flip, hands=((-70, -540), (70, -540)) if load else None, front=fr)

def priest(cx=0, by=0, s=1.0, closed=False, flip=False, hands=None):
    return man(cx=cx, by=by, s=s, closed=closed, flip=flip, robe=True, hands=hands or ((-60, -300), (60, -300)))

def ground_set(horizon=520, sky_stops=None, g=('#d9b27a', '#b98a55'), sun_at=None, haze='#fff0c8'):
    b = [sky(sky_stops or [(0, '#7fb3d9'), (0.7, '#cfe4ee'), (1, '#f3ead2')])]
    if sun_at: b.append(glow(sun_at[0], sun_at[1], 420, '#fff2c8', 0.7)); b.append(sun(sun_at[0], sun_at[1], 58, '#fffbe8', rays=False))
    gi, gd = lin([(0, g[0]), (1, g[1])])
    b.append(gd + f'<rect x="0" y="{horizon}" width="{W}" height="{H-horizon}" fill="url(#{gi})"/>')
    b.append(fog(horizon - 90, horizon + 90, haze, 0.5))
    return ''.join(b)

def title_text(x, y, txt, size, fill='#ffe28a', sw=8, stroke='#2a1206', weight='bold', spacing=6, font='DejaVu Serif'):
    return (f'<text x="{x}" y="{y}" text-anchor="middle" font-family="{font}" font-weight="{weight}" font-size="{size}" letter-spacing="{spacing}" '
            f'fill="{fill}" stroke="{stroke}" stroke-width="{sw}" paint-order="stroke" stroke-linejoin="round">{txt}</text>')

def corridor(vp=(960, 500), back=(800, 380, 1120, 640), wall='#7a4a2c', floor='#5a3420', ceil='#2a160c', seed=3, rows=24):
    x0, y0, x1, y1 = back
    b = [poly([(0, 0), (W, 0), (x1, y0), (x0, y0)], ceil),
         brick_quad((0, -60), (x0, y0), (x0, y1), (0, H + 60), rows=rows, face=wall, mortar='#3a2010', seed=seed, op=0.6),
         brick_quad((W, -60), (x1, y0), (x1, y1), (W, H + 60), rows=rows, face=wall, mortar='#3a2010', seed=seed + 1, op=0.6),
         poly([(0, H), (W, H), (x1, y1), (x0, y1)], floor), floor_grid(vp, y1, x_left=-1400, x_right=3320, n=22, col='#00000030', rows=10)]
    return ''.join(b)

def brazier(x, by, s=1.0):
    return (f'<g transform="translate({x},{by}) scale({s})"><path d="M-30,0 L-18,-120 L18,-120 L30,0 Z" fill="#4a2c18" stroke="{INK}" stroke-width="3"/>'
            f'<path d="M-60,-120 Q0,-90 60,-120 L50,-150 L-50,-150 Z" fill="#7a4a2a" stroke="{INK}" stroke-width="3"/></g>')

def flame_layer(x, by, s=1.0):
    return (glow(x, by - 190 * s, 210 * s, '#ffb347', 0.55) + f'<g transform="translate({x},{by}) scale({s})">'
            f'<path d="M-46,-150 Q-60,-220 -16,-280 Q-20,-230 6,-250 Q0,-300 30,-330 Q34,-270 52,-230 Q64,-180 46,-150 Z" fill="#ff8c1a"/>'
            f'<path d="M-26,-150 Q-30,-200 -4,-236 Q2,-200 16,-214 Q34,-180 26,-150 Z" fill="#ffd34d"/></g>')

@scene
def s02():
    vp = (960, 520)
    bg = corridor(vp, (790, 360, 1130, 660), wall='#6a3a22', floor='#3e2414', ceil='#1a0c06')
    bg += beam([(960, 380), (1130, 660), (1500, H), (420, H), (790, 660)], '#ffd27a', 0.10)
    bg += unicorn_seal(960, 500, 0.62, glow_=True)
    bg += brazier(420, 960, 1.2) + brazier(1500, 960, 1.2)
    bg += vignette(0.7)
    txt = (title_text(960, 230, 'THE INDUS VALLEY', 118, sw=10) +
           title_text(960, 300, 'The Civilization That Disappeared', 50, fill='#f6e7c8', sw=6, spacing=3, weight='normal'))
    return dict(bg=bg, layers=[('fire1', flame_layer(420, 960, 1.2), 'flicker', (420, 780), {'rim': False}),
                               ('fire2', flame_layer(1500, 960, 1.2), 'flicker', (1500, 780), {'rim': False}),
                               ('title', txt, 'still', (960, 260), {'rim': False})],
                particles={'kind': 'embers', 'n': 70, 'col': '#ffb347', 'front': 0.4}, nocap=True)

def rails(vp, y0, gauge=520, n=26):
    """railway track from the bottom of the frame to vp"""
    s = []
    lx, rx = W / 2 - gauge / 2 + 120, W / 2 + gauge / 2 + 120
    for k in range(n):
        t = 1 - (1 - k / n) ** 2.2
        a = L((lx - 160, H + 30), vp, t); b = L((rx + 160, H + 30), vp, t)
        th = max(2, 26 * (1 - t))
        s.append(f'<path d="M{a[0]:.1f},{a[1]:.1f} L{b[0]:.1f},{b[1]:.1f}" stroke="#5a3a22" stroke-width="{th:.1f}"/>')
    for x in (lx, rx):
        a = (x, H + 30)
        s.append(f'<path d="M{a[0]:.1f},{a[1]:.1f} L{vp[0]:.1f},{vp[1]:.1f}" stroke="#3a3a40" stroke-width="12"/><path d="M{a[0]:.1f},{a[1]-5:.1f} L{vp[0]:.1f},{vp[1]:.1f}" stroke="#a8a8b0" stroke-width="4"/>')
    return ''.join(s)

def locomotive(x, by, s=1.0):
    return (f'<g transform="translate({x},{by}) scale({s})"><rect x="-120" y="-120" width="200" height="90" rx="10" fill="#2e2e34" stroke="{INK}" stroke-width="4"/>'
            f'<rect x="60" y="-170" width="90" height="140" fill="#3a3a44" stroke="{INK}" stroke-width="4"/><rect x="-110" y="-190" width="34" height="70" fill="#2e2e34" stroke="{INK}" stroke-width="4"/>'
            f'<circle cx="-70" cy="-20" r="30" fill="#5a2a1a" stroke="{INK}" stroke-width="4"/><circle cx="10" cy="-20" r="30" fill="#5a2a1a" stroke="{INK}" stroke-width="4"/><circle cx="100" cy="-20" r="30" fill="#5a2a1a" stroke="{INK}" stroke-width="4"/>'
            f'<circle cx="-118" cy="-80" r="14" fill="#ffe9a8"/></g>')

@scene
def s03():
    vp = (1140, 470)
    bg = ground_set(470, [(0, '#8fbfe0'), (0.75, '#e6eef0'), (1, '#f5e6c8')], g=('#d8b37c', '#b48552'), sun_at=(1600, 170))
    bg += f'<g opacity="0.8">{poly([(0, 470), (200, 420), (520, 430), (760, 470)], "#c7a274")}</g>'
    # the brick mound of Harappa (left), dug open
    bg += poly([(-40, 760), (120, 560), (520, 520), (820, 600), (900, 780)], '#b98a5a', f'stroke="{INK}" stroke-width="3"')
    bg += ruins_wall(180, 640, 650, 120, seed=3) + ruins_wall(420, 820, 720, 90, seed=5)
    bg += rails(vp, 470)
    bg += locomotive(1140, 470, 0.32)
    bg += brick_stack(860, 900, 4, 1.0) + brick_stack(1720, 960, 3, 0.9)
    wk1 = P2(worker, cx=600, by=980, s=0.78); wk2 = P2(worker, cx=1450, by=940, s=0.7, flip=True)
    en = P2(engineer, cx=260, by=1040, s=0.9, hands=((-92, -250), (180, -430)))
    smoke = ''.join(f'<circle cx="{1110-40*k}" cy="{390-30*k}" r="{14+8*k}" fill="#e8e8ec" opacity="{0.55-0.05*k}"/>' for k in range(7))
    return dict(bg=bg + vignette(0.4), rim='#fff2c8', light=(0.9, -0.5),
                layers=[('smoke', smoke, 'slide:-60,-30', (1100, 380), {'rim': False}),
                        ('wk2', wk2[0], 'slide:-90,0', (1450, 940), {'blink': wk2[1]}),
                        ('wk1', wk1[0], 'slide:120,0', (600, 980), {'blink': wk1[1]}),
                        ('eng', en[0], 'breathe', (260, 1040), {'blink': en[1]})],
                particles={'kind': 'dust', 'n': 80, 'col': '#f3dcae', 'front': 0.3})

@scene
def s04():
    cam = Cam(eye=(0.5, 3.6, -4.5), pitch=-26, f=1050)
    bg = ground_set(360, [(0, '#89b9dc'), (1, '#f0e8d0')], g=('#d2a970', '#b08049'), sun_at=(300, 150))
    # excavation pit: 10m x 14m, 2.2m deep, with buried brick walls and a street inside
    D = -2.2
    pit = [(-5, 0, 0), (5, 0, 0), (5, 0, 14), (-5, 0, 14)]
    bg += face(cam, pit, '#6e4a2c', sw=3)
    bg += face(cam, [(-5, D, 14), (5, D, 14), (5, 0, 14), (-5, 0, 14)], '#8a6038')       # far wall of pit
    bg += face(cam, [(-5, D, 0), (-5, D, 14), (-5, 0, 14), (-5, 0, 0)], '#7a5232')       # left wall
    bg += face(cam, [(5, D, 0), (5, D, 14), (5, 0, 14), (5, 0, 0)], '#7a5232')
    bg += face(cam, [(-5, D, 0), (5, D, 0), (5, D, 14), (-5, D, 14)], '#a07a52')       # pit floor
    for (x0, x1, z0, z1, h) in [(-4.6, -1.2, 2, 2.4, 1.6), (-4.6, -4.2, 2, 9, 1.4), (-4.6, -1.2, 9, 9.4, 1.5), (1.2, 4.6, 3, 3.4, 1.7), (4.2, 4.6, 3, 12, 1.5),
                                (1.2, 1.6, 3, 12, 1.2), (1.2, 4.6, 11.6, 12, 1.6), (-1.2, -0.8, 2, 9.4, 1.0)]:
        bg += box(cam, x0, D, z0, x1, D + h, z1, top=BRICK[2], side=BRICK[1], front=BRICK[0])
    bg += face(cam, [(-0.5, D + 0.01, 1), (0.5, D + 0.01, 1), (0.5, D + 0.01, 13), (-0.5, D + 0.01, 13)], '#7a4a2c')  # drain along the old street
    for z in (2, 6, 10):  # piles of dug earth along the rim
        a = cam(-6.5, 0, z); bg += f'<ellipse cx="{a[0]:.0f}" cy="{a[1]:.0f}" rx="{90*cam.scale(-6.5,0,z)/80:.0f}" ry="{30*cam.scale(-6.5,0,z)/80:.0f}" fill="#9c7448" stroke="{INK}" stroke-width="2"/>'
    tent = poly([cam(6.5, 0, 9), cam(9.5, 0, 9), cam(8, 2.6, 9)], '#efe4c8', f'stroke="{INK}" stroke-width="3"')
    ar = P2(archaeologist, cx=0, by=0, s=1)  # placeholder (re-placed below)
    a1 = (lambda **k: figure_at(cam, -2.6, 5, archaeologist, Y=D, **k))
    a2 = (lambda **k: figure_at(cam, 6.2, 2.5, archaeologist, flip=True, hands=((-92, -250), (150, -420)), **k))
    w1 = (lambda **k: figure_at(cam, 2.8, 7, worker, Y=D, **k))
    return dict(bg=bg + vignette(0.4), rim='#fff2c8', light=(-0.9, -0.5),
                layers=[('w1', w1(), 'breathe', cam(2.8, D, 7), {'blink': w1(closed=True)}),
                        ('a1', a1(), 'breathe', cam(-2.6, D, 5), {'blink': a1(closed=True)}),
                        ('a2', a2(), 'breathe', cam(6.2, 0, 2.5), {'blink': a2(closed=True)})],
                particles={'kind': 'dust', 'n': 70, 'col': '#f3dcae', 'front': 0.3})

# ---- map of the Indus world (s05): drawn flat, then laid on a table in perspective ----
def lonlat(lon, lat, box=(60, 81, 20, 38), size=(1600, 1300)):
    return ((lon - box[0]) / (box[1] - box[0]) * size[0], (box[3] - lat) / (box[3] - box[2]) * size[1])

COAST = [(58, 25.4), (61.5, 25.2), (64, 25.3), (66.4, 25.5), (67.0, 24.8), (67.4, 24.0), (68.2, 23.6), (68.6, 23.2), (69.2, 22.9), (70.2, 22.95),
         (69.6, 22.4), (69.0, 22.3), (69.6, 21.6), (70.6, 20.8), (71.6, 20.8), (72.2, 21.5), (72.6, 22.2), (72.8, 21.4), (72.9, 20.4), (72.8, 19.2), (73.0, 18.5)]
INDUS = [(75.3, 35.4), (74.0, 35.6), (73.0, 34.9), (72.3, 33.8), (71.6, 32.3), (71.0, 30.6), (70.2, 29.2), (69.0, 28.3), (68.3, 27.2), (68.1, 25.8), (67.7, 24.6), (67.5, 24.0)]
RAVI = [(76.2, 32.4), (74.9, 31.5), (73.9, 30.9), (72.6, 30.6), (71.9, 30.2), (71.2, 29.6)]
SUTLEJ = [(77.4, 31.4), (76.0, 31.2), (74.6, 30.9), (73.3, 30.0), (71.9, 29.3), (71.0, 28.9)]
GHAGGAR = [(77.0, 30.6), (75.8, 29.8), (74.4, 29.5), (73.0, 29.0), (71.8, 28.4), (70.6, 27.5)]
SITES = {'Harappa': (72.86, 30.63), 'Mohenjo-daro': (68.14, 27.33), 'Dholavira': (70.21, 23.89), 'Lothal': (72.25, 22.52), 'Rakhigarhi': (76.12, 29.29),
         'Kalibangan': (74.13, 29.47), 'Shortugai': (69.5, 37.3), 'Chanhudaro': (68.33, 26.17)}

def map_svg():
    w, h = 1600, 1300
    def path(pts): return 'M' + ' L'.join(f'{lonlat(*p)[0]:.1f},{lonlat(*p)[1]:.1f}' for p in pts)
    land = path(COAST) + f' L{w},{lonlat(73.0, 18.5)[1]:.1f} L{w},0 L0,0 L0,{lonlat(58, 25.4)[1]:.1f} Z'
    s = [f'<rect width="{w}" height="{h}" fill="#2f6f8f"/>', f'<path d="{land}" fill="#d9c08a" stroke="#5a4020" stroke-width="5"/>']
    # mountains to the north and west
    import random as _r
    rr = _r.Random(4)
    for _ in range(90):
        lon, lat = rr.uniform(60, 81), rr.uniform(33, 38)
        if lat < 34.5 and lon > 76: continue
        x, y = lonlat(lon, lat); s.append(f'<path d="M{x-22:.0f},{y+14:.0f} L{x:.0f},{y-18:.0f} L{x+22:.0f},{y+14:.0f} Z" fill="#a88a5a" stroke="#6a5030" stroke-width="2"/>')
    for _ in range(40):
        lon, lat = rr.uniform(61, 66.5), rr.uniform(26.5, 33)
        x, y = lonlat(lon, lat); s.append(f'<path d="M{x-18:.0f},{y+12:.0f} L{x:.0f},{y-14:.0f} L{x+18:.0f},{y+12:.0f} Z" fill="#b8996a" stroke="#6a5030" stroke-width="2"/>')
    # the Indus region glow
    cx, cy = lonlat(71, 28.5)
    s.append(f'<ellipse cx="{cx:.0f}" cy="{cy:.0f}" rx="520" ry="470" fill="#ffd27a" opacity="0.28"/>')
    for r, wdt, col in ((INDUS, 12, '#2f7fb0'), (RAVI, 7, '#2f7fb0'), (SUTLEJ, 7, '#2f7fb0'), (GHAGGAR, 7, '#6aa3c8')):
        s.append(f'<path d="{path(r)}" fill="none" stroke="{col}" stroke-width="{wdt}" stroke-linecap="round" stroke-linejoin="round"' + (' stroke-dasharray="18 12"' if r is GHAGGAR else '') + '/>')
    for name, (lon, lat) in SITES.items():
        x, y = lonlat(lon, lat)
        s.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="16" fill="#c0392b" stroke="#fff3d6" stroke-width="5"/>')
        dx = 26 if name not in ('Mohenjo-daro', 'Chanhudaro', 'Dholavira', 'Kalibangan') else -26
        s.append(f'<text x="{x+dx:.0f}" y="{y+12:.0f}" text-anchor="{"start" if dx > 0 else "end"}" font-family="DejaVu Serif" font-weight="bold" font-size="40" fill="#2a1206" stroke="#f6e7c8" stroke-width="7" paint-order="stroke">{name}</text>')
    for txt, lon, lat in (('INDUS', 69.6, 30.3), ('Arabian Sea', 63.5, 22.5), ('AFGHANISTAN', 65.5, 34.2), ('PAKISTAN', 66.2, 29.8), ('INDIA', 77.5, 25.5)):
        x, y = lonlat(lon, lat)
        s.append(f'<text x="{x:.0f}" y="{y:.0f}" text-anchor="middle" font-family="DejaVu Serif" font-style="italic" font-size="{46 if txt != "INDUS" else 54}" fill="#3a2a14" opacity="0.75" letter-spacing="6">{txt}</text>')
    s.append(f'<rect x="10" y="10" width="{w-20}" height="{h-20}" fill="none" stroke="#5a4020" stroke-width="10"/>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">{"".join(s)}</svg>'

def warp_onto(bg_png, src_png, quad):
    """paste src image onto the background, mapped to quad = [tl, tr, br, bl] in 2208x1242 pixels"""
    from PIL import Image
    import numpy as np
    B = Image.open(bg_png).convert('RGBA'); S = Image.open(src_png).convert('RGBA'); w, h = S.size
    src = [(0, 0), (w, 0), (w, h), (0, h)]
    A = []; bb = []
    for (x, y), (u, v) in zip(quad, src):
        A.append([x, y, 1, 0, 0, 0, -u * x, -u * y]); A.append([0, 0, 0, x, y, 1, -v * x, -v * y]); bb += [u, v]
    coef = np.linalg.solve(np.array(A, float), np.array(bb, float))
    T = S.transform(B.size, Image.PERSPECTIVE, tuple(coef), Image.BICUBIC)
    B.alpha_composite(T); B.save(bg_png)

@scene
def s05():
    # a lamp-lit table with the map laid on it, seen at an angle
    bg = sky([(0, '#1c120c'), (1, '#3a2416')])
    bg += poly([(0, 520), (W, 520), (W, H), (0, H)], '#5a3a22') + floor_grid((960, 300), 520, n=30, col='#00000025', rows=1)
    bg += glow(960, 380, 900, '#ffcf7a', 0.35)
    d = dict(bg=bg, rim=None, particles={'kind': 'dust', 'n': 50, 'col': '#ffd9a0', 'front': 0.3},
             layers=[('lamp', lamp_svg(1700, 400), 'flicker', (1700, 330), {'rim': False})])
    def post(png):
        open('scenes/s05_map.svg', 'w').write(map_svg())
        subprocess.run(['rsvg-convert', 'scenes/s05_map.svg', '-o', 'scenes/s05_map.png'], check=True)
        k = 1.15
        warp_onto(png, 'scenes/s05_map.png', [(430 * k, 160 * k), (1490 * k, 160 * k), (1830 * k, 1040 * k), (90 * k, 1040 * k)])
        # vignette over it
        from PIL import Image
        v = Image.open(png).convert('RGBA'); vg = Image.open(_vig()).convert('RGBA'); v.alpha_composite(vg); v.save(png)
    d['post'] = post
    return d

def _vig():
    raster(doc(vignette(0.6)), 'scenes/_vig.png'); return 'scenes/_vig.png'

def lamp_svg(x, y):
    return (glow(x, y - 90, 260, '#ffb347', 0.6) + f'<g transform="translate({x},{y})"><path d="M-60,0 Q0,40 60,0 Q50,-30 0,-34 Q-50,-30 -60,0 Z" fill="#a8452c" stroke="{INK}" stroke-width="3"/>'
            f'<path d="M50,-14 Q74,-26 80,-40" stroke="#a8452c" stroke-width="10" fill="none"/>'
            f'<path d="M78,-44 Q66,-90 88,-130 Q104,-92 92,-46 Z" fill="#ffb347"/><path d="M82,-48 Q78,-76 88,-98 Q96,-74 90,-50 Z" fill="#ffe08a"/></g>')

@scene
def s06():
    cam = Cam(eye=(0, 34, -40), pitch=-34, f=1150)
    bg = ground_set(140, [(0, '#e9a86a'), (1, '#f8dcae')], g=('#c79a66', '#a7794a'), haze='#ffe0b0')
    blocks = []
    import random as _r
    rr = _r.Random(6)
    for i in range(-4, 5):
        for j in range(0, 9):
            x0 = i * 12 - 4.5; z0 = j * 12
            if i == 0: continue                      # main north-south street
            for (dx, dz) in ((0, 0), (5, 0), (0, 5), (5, 5)):
                h = rr.choice([3.2, 3.2, 6, 6.4])
                blocks.append((cam.depth(x0 + dx + 2, 0, z0 + dz + 2), x0 + dx, z0 + dz, h))
    for _, x0, z0, h in sorted(blocks, reverse=True):
        bg += box(cam, x0, 0, z0, x0 + 4.4, h, z0 + 4.4, top='#d39668', side='#9a5532', front='#b5683e', sw=1.6)
        # courtyard hole on the roof
        bg += face(cam, [(x0 + 1.5, h + 0.01, z0 + 1.5), (x0 + 2.9, h + 0.01, z0 + 1.5), (x0 + 2.9, h + 0.01, z0 + 2.9), (x0 + 1.5, h + 0.01, z0 + 2.9)], '#5a3420', sw=1)
    bg += vignette(0.4)
    walkers = ''.join(figure_at(cam, rr.uniform(-1.5, 1.5), z, man, s_=None) if False else '' for z in ())
    fig = lambda **k: figure_at(cam, 0.6, 6, man, base=1 / 520 * 1.8, **k)
    fig2 = lambda **k: figure_at(cam, -0.8, 10, woman, base=1 / 520 * 1.7, **k)
    return dict(bg=bg, rim='#ffe0b0', light=(0.8, -0.6),
                layers=[('w', fig2(), 'slide:0,-30', cam(-0.8, 0, 10), {'blink': fig2(closed=True)}),
                        ('m', fig(), 'slide:0,-50', cam(0.6, 0, 6), {'blink': fig(closed=True)})],
                particles={'kind': 'dust', 'n': 60, 'col': '#ffe2b0', 'front': 0.25})

def balance(x, by, s=1.0, tilt=0):
    return (f'<g transform="translate({x},{by}) scale({s})"><path d="M0,0 L0,-260" stroke="#6b4423" stroke-width="10"/><path d="M-40,0 h80" stroke="#6b4423" stroke-width="12"/>'
            f'<g transform="translate(0,-260) rotate({tilt})"><path d="M-170,0 H170" stroke="#6b4423" stroke-width="9"/>'
            f'<path d="M-170,0 L-210,110 M-170,0 L-130,110 M170,0 L130,110 M170,0 L210,110" stroke="#3b2412" stroke-width="3"/>'
            f'<path d="M-220,110 Q-170,140 -120,110 Z M120,110 Q170,140 220,110 Z" fill="#c99a2e" stroke="{INK}" stroke-width="3"/>'
            f'<rect x="-190" y="78" width="36" height="32" fill="#d8c7a0" stroke="{INK}" stroke-width="2"/><rect x="-150" y="88" width="24" height="22" fill="#d8c7a0" stroke="{INK}" stroke-width="2"/>'
            f'<rect x="150" y="70" width="44" height="40" fill="#c8b48a" stroke="{INK}" stroke-width="2"/></g></g>')

@scene
def s07():
    bg = ground_set(500, [(0, '#f0b070'), (1, '#fde3b8')], g=('#c99e6c', '#a8784a'), sun_at=(1500, 260))
    # kiln dome with fire, brick yard
    bg += f'<path d="M1180,520 Q1180,330 1380,320 Q1580,330 1580,520 Z" fill="#9a5532" stroke="{INK}" stroke-width="4"/><path d="M1320,520 Q1320,440 1380,436 Q1440,440 1440,520 Z" fill="#2a1408"/>'
    bg += glow(1380, 490, 120, '#ff8c1a', 0.8)
    for k in range(6): bg += brick_stack(200 + k * 110, 600 + k * 6, 3, 0.55)
    # three bricks with the 1:2:4 ratio (thickness : width : length)
    cam = Cam(eye=(0.5, 1.7, -1.5), pitch=-46, f=1000, cx=820, cy=700)
    bk = box(cam, -0.6, 0, 0, 0.6, 0.3, 0.6, top=BRICK[2], side=BRICK[1], front=BRICK[0], sw=3)
    bg += bk + ''
    lab = (title_text(380, 960, '1', 120, sw=10) + title_text(600, 960, ':', 120, sw=10) + title_text(820, 960, '2', 120, sw=10)
           + title_text(1040, 960, ':', 120, sw=10) + title_text(1260, 960, '4', 120, sw=10))
    lab += (title_text(380, 1010, 'thick', 40, fill='#f6e7c8', sw=5, spacing=2, weight='normal') + title_text(820, 1010, 'wide', 40, fill='#f6e7c8', sw=5, spacing=2, weight='normal')
            + title_text(1260, 1010, 'long', 40, fill='#f6e7c8', sw=5, spacing=2, weight='normal'))
    bg += balance(1640, 1000, 1.0, tilt=-4)
    mk = P2(man, cx=180, by=1060, s=0.85, hands=((-92, -250), (140, -300)))
    return dict(bg=bg + vignette(0.45), rim='#ffe0b0', light=(0.9, -0.5),
                layers=[('lab', lab, 'still', (820, 860), {'rim': False}),
                        ('mk', mk[0], 'breathe', (180, 1060), {'blink': mk[1]})],
                particles={'kind': 'dust', 'n': 60, 'col': '#ffe2b0', 'front': 0.3})


@scene
def s08():
    # cut-away: a house bathroom on the left drains into the covered street drain; one cover lifted to show the water
    vp = (1180, 430)
    bg = sky([(0, '#c9e0ee'), (1, '#f3e6c8')])
    gi, gd = lin([(0, '#c9a06e'), (1, '#a7794d')])
    bg += gd + f'<rect x="0" y="{vp[1]}" width="{W}" height="{H-vp[1]}" fill="url(#{gi})"/>'
    g2, _ = house_side(vp, W + 160, H + 40, 700, 0.8, seed=21, door_at=(0.25, 0.65))
    bg += g2
    # open drain channel with water, receding
    a, b = (900, H + 40), (1160, H + 40)
    bg += poly([a, b, L(b, vp, 0.9), L(a, vp, 0.9)], '#4a2c18', f'stroke="{INK}" stroke-width="3"')
    wa, wb = (930, H + 40), (1130, H + 40)
    bg += poly([wa, wb, L(wb, vp, 0.9), L(wa, vp, 0.9)], '#4f8fb5')
    for k in range(1, 12):     # brick covers on the far half
        t0 = 0.45 + 0.04 * k; t1 = t0 + 0.035
        bg += poly([L(a, vp, t0), L(b, vp, t0), L(b, vp, t1), L(a, vp, t1)], '#9a5532', f'stroke="{INK}" stroke-width="1.5"')
    # cut-away house on the left: a room with a brick bathing platform and a chute through the wall
    bg += poly([(0, 180), (640, 230), (640, 1080), (0, 1080)], '#c98256', f'stroke="{INK}" stroke-width="4"')
    bg += poly([(40, 260), (600, 300), (600, 820), (40, 820)], '#7a4a2c')                         # room interior (back wall)
    bg += brick_quad((40, 260), (600, 300), (600, 820), (40, 820), rows=20, face='#8a5634', mortar='#4a2a14', seed=8)
    bg += poly([(40, 820), (600, 820), (640, 1080), (0, 1080)], '#a8744a')                         # floor
    bg += poly([(120, 760), (460, 760), (500, 860), (80, 860)], '#c98256', f'stroke="{INK}" stroke-width="3"')  # bathing platform
    bg += poly([(470, 830), (640, 900), (900, 990), (900, 1010), (640, 930), (470, 850)], '#6e4a2c', f'stroke="{INK}" stroke-width="2"')  # chute
    bg += vignette(0.4)
    bather = P2(man, cx=290, by=800, s=0.78, hands=((-60, -560), (96, -250)), front=pot(-40, -560, 0.55, pipal=False))
    pour = ''.join(f'<path d="M{262+6*k},{390+40*k} q-6,20 0,40" stroke="#8fc3e0" stroke-width="5" fill="none" opacity="0.8"/>' for k in range(6))
    wl = ''.join(f'<path d="M{L((960 + 30*j, H + 40), vp, t)[0]:.0f},{L((960 + 30*j, H + 40), vp, t)[1]:.0f} l{30*(1-t):.0f},0" stroke="#d7f0ff" stroke-width="{max(1.5, 6*(1-t)):.1f}" opacity="0.8"/>'
                 for j in range(6) for t in (0.05, 0.15, 0.27, 0.38))
    sweeper = P2(worker, cx=1450, by=900, s=0.62, flip=True, load=False)
    return dict(bg=bg, rim='#fff2c8', light=(0.8, -0.6),
                layers=[('water', wl, 'slide:40,-28', (1000, 1000), {'rim': False}),
                        ('pour', pour, 'flicker', (280, 500), {'rim': False}),
                        ('bather', bather[0], 'breathe', (290, 800), {'blink': bather[1]}),
                        ('sweeper', sweeper[0], 'breathe', (1450, 900), {'blink': sweeper[1]})],
                particles={'kind': 'dust', 'n': 40, 'col': '#ffe9c0', 'front': 0.3})

def great_bath(cam, water='#3f86a8'):
    """the Great Bath of Mohenjo-daro: pool 12 x 7 m, 2.4 m deep, steps at both short ends, brick court and cells around"""
    s = []
    s.append(face(cam, [(-14, 0, -6), (14, 0, -6), (14, 0, 24), (-14, 0, 24)], '#c48a5c', sw=2))               # brick court
    for z in range(-6, 25, 2): s.append(f'<path d="M{cam(-14,0,z)[0]:.0f},{cam(-14,0,z)[1]:.0f} L{cam(14,0,z)[0]:.0f},{cam(14,0,z)[1]:.0f}" stroke="#8a5632" stroke-width="1.2" opacity="0.5"/>')
    D = -2.4
    inner = []
    s_outer = s; s = inner
    s.append(face(cam, [(-3.5, D, 18), (3.5, D, 18), (3.5, 0, 18), (-3.5, 0, 18)], '#9a5532'))                    # far wall
    s.append(face(cam, [(-3.5, D, 6), (-3.5, D, 18), (-3.5, 0, 18), (-3.5, 0, 6)], '#a8643a'))                   # left wall
    s.append(face(cam, [(3.5, D, 6), (3.5, D, 18), (3.5, 0, 18), (3.5, 0, 6)], '#8e4e2c'))                       # right wall
    s.append(steps3d(cam, -1.5, 1.5, 18, 15.8, 0, D, n=9))                                                    # far steps (north)
    s.append(face(cam, [(-3.5, -1.0, 6), (3.5, -1.0, 6), (3.5, -1.0, 18), (-3.5, -1.0, 18)], water, sw=0, extra='opacity="0.92"'))
    s.append(steps3d(cam, -1.5, 1.5, 6, 8.2, 0, -1.0, n=4))                                                   # near steps (south) to the water
    s = s_outer
    s.append(clipped(cam, [(-3.5, 0, 6), (3.5, 0, 6), (3.5, 0, 18), (-3.5, 0, 18)], ''.join(inner)))
    s.append(f'<polygon points="{P([cam(-3.5,0,6), cam(3.5,0,6), cam(3.5,0,18), cam(-3.5,0,18)])}" fill="none" stroke="{INK}" stroke-width="3"/>')
    # verandah pillars around the court
    for x in (-11, -7, 7, 11):
        for z in (-2, 4, 10, 16, 22):
            pass
    return ''.join(s)

@scene
def s09():
    cam = Cam(eye=(0, 4.2, -2), pitch=-17, f=1050)
    bg = sky([(0, '#f5c08a'), (0.6, '#fbe0b8'), (1, '#fff3dc')])
    bg += glow(960, 220, 600, '#fff2c8', 0.6)
    # colonnade and cells behind the bath
    walls = []
    for z in (26,):
        walls.append(box(cam, -14, 0, z, 14, 3.6, z + 1, top='#c98256', side='#9a5532', front='#b5683e'))
    bg += ''.join(walls)
    for x in (-12, -8, -4, 4, 8, 12):
        bg += box(cam, x - 0.4, 0, 22, x + 0.4, 3.4, 22.8, top='#d39668', side='#9a5532', front='#c07448')
    bg += face(cam, [(-14, 3.4, 22), (14, 3.4, 22), (14, 3.8, 22), (-14, 3.8, 22)], '#8a4e2c')
    bg += great_bath(cam)
    for x in (-13, 13):
        bg += box(cam, x - 1, 0, -4, x + 1, 3.4, 24, top='#c98256', side='#a35e36', front='#b5683e')
    bg += beam([cam(-6, 6, 30), cam(6, 6, 30), cam(8, 0, 4), cam(-8, 0, 4)], '#fff2c8', 0.12)
    bg += vignette(0.45)
    pr = lambda **k: figure_at(cam, -4.6, 9, priest, base=1 / 520 * 1.75, **k)
    p2 = lambda **k: figure_at(cam, 4.8, 13, man, base=1 / 520 * 1.7, flip=True, **k)
    shimmer = ''.join(f'<path d="M{cam(x, -0.99, z)[0]:.0f},{cam(x, -0.99, z)[1]:.0f} l{30*cam.scale(x,-1,z)/120:.0f},0" stroke="#d7f0ff" stroke-width="3" opacity="0.7"/>'
                      for x in (-2.6, -1, 0.6, 2.2) for z in (9, 11, 13.5, 16))
    return dict(bg=bg, rim='#fff2c8', light=(0.2, -1),
                layers=[('shim', shimmer, 'flicker', cam(0, -1, 12), {'rim': False}),
                        ('p2', p2(), 'breathe', cam(4.8, 0, 13), {'blink': p2(closed=True)}),
                        ('pr', pr(), 'breathe', cam(-4.6, 0, 9), {'blink': pr(closed=True)})],
                particles={'kind': 'mist', 'n': 14, 'col': '#fff6e4', 'front': 0.3, 'y0': 0.45, 'y1': 0.8})

def interior(back=(560, 260, 1360, 700), wall='#b0784c', wall2='#9a6440', floor='#8a6040', ceil='#5a3a24', seed=11):
    x0, y0, x1, y1 = back
    s = [poly([(0, 0), (W, 0), (x1, y0), (x0, y0)], ceil),
         brick_quad((0, -40), (x0, y0), (x0, y1), (0, H + 40), rows=22, face=wall2, mortar='#5a3418', seed=seed, op=0.5),
         brick_quad((W, -40), (x1, y0), (x1, y1), (W, H + 40), rows=22, face=wall2, mortar='#5a3418', seed=seed + 1, op=0.5),
         poly([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], wall), brick_quad((x0, y0), (x1, y0), (x1, y1), (x0, y1), rows=16, face=wall, mortar='#6a3c1e', seed=seed + 2, op=0.45),
         poly([(0, H), (W, H), (x1, y1), (x0, y1)], floor)]
    return ''.join(s)

def potter_wheel(x, by, s=1.0):
    return (f'<g transform="translate({x},{by}) scale({s})"><ellipse cx="0" cy="0" rx="120" ry="30" fill="#6b4423" stroke="{INK}" stroke-width="3"/>'
            f'<path d="M-120,0 v18 a120,30 0 0 0 240,0 v-18" fill="#5a3418" stroke="{INK}" stroke-width="3"/></g>')

@scene
def s10():
    bg = interior()
    bg += f'<rect x="860" y="300" width="200" height="200" fill="#ffe6b0" stroke="{INK}" stroke-width="4"/>'      # window on the back wall
    bg += beam([(860, 300), (1060, 300), (1300, 1080), (700, 1080)], '#fff1c4', 0.14)
    # shelves with pots, beads and bangles
    bg += f'<rect x="1400" y="430" width="420" height="16" fill="#6b4423"/><rect x="1400" y="620" width="420" height="16" fill="#6b4423"/>'
    for k, x in enumerate((1440, 1540, 1650, 1750)): bg += pot(x, 430, 0.45 + 0.05 * (k % 2), pipal=k % 2 == 0)
    for k in range(18): bg += f'<ellipse cx="{1430+k*21}" cy="{606 - (k%3)*3}" rx="9" ry="7" fill="#d2452a" stroke="{INK}" stroke-width="1.5"/>'
    # cotton bundle and loom corner
    bg += f'<ellipse cx="240" cy="880" rx="150" ry="70" fill="#f4f1ea" stroke="{INK}" stroke-width="3"/><ellipse cx="200" cy="860" rx="60" ry="30" fill="#fff"/>'
    bg += potter_wheel(700, 900, 1.0) + pot(700, 880, 0.55, col='#b5683e', pipal=False)
    potter = P2(man, cx=520, by=1000, s=0.8, hands=((60, -250), (150, -280)))
    beadm = P2(woman, cx=1260, by=1010, s=0.78, pot_on_head=False)
    kid = P2(child, cx=1000, by=1050, s=0.48, flip=True)
    toy = clay_bull(880, 1060, 0.9, head=False) + toy_cart(1120, 1070, 0.5)
    head = bull_head(880 + 44 * 0.9, 1060 - 46 * 0.9, 0.9)
    return dict(bg=bg + vignette(0.5), rim='#ffe6b0', light=(0.1, -1),
                layers=[('potter', potter[0], 'breathe', (520, 1000), {'blink': potter[1]}),
                        ('beadm', beadm[0], 'breathe', (1260, 1010), {'blink': beadm[1]}),
                        ('kid', kid[0], 'breathe', (1000, 1050), {'blink': kid[1]}),
                        ('toy', toy, 'still', (0, 0), {'rim': False}),
                        ('head', head, 'bob', (920, 1018), {'rim': False})],
                particles={'kind': 'dust', 'n': 70, 'col': '#ffe9c0', 'front': 0.3})

def waves(horizon, col='#ffffff', n=40, seed=3):
    import random as _r
    rr = _r.Random(seed); s = []
    for _ in range(n):
        t = rr.random() ** 1.6; y = horizon + (H - horizon) * t; x = rr.uniform(0, W); w = 20 + 140 * t
        s.append(f'<path d="M{x:.0f},{y:.0f} q{w/2:.0f},{-6*t-2:.1f} {w:.0f},0" stroke="{col}" stroke-width="{1+3*t:.1f}" fill="none" opacity="0.55"/>')
    return ''.join(s)

@scene
def s11():
    hz = 560
    bg = sky([(0, '#3a3a6a'), (0.5, '#d87a5a'), (1, '#ffcf8a')])
    bg += glow(1400, hz - 40, 520, '#ffd08a', 0.7) + sun(1400, hz - 30, 70, '#fff0c8', rays=False)
    bg += f'<g opacity="0.7">{poly([(1100, hz), (1220, hz-40), (1700, hz-46), (1900, hz)], "#7a5a6a")}{ziggurat(1500, hz - 30, 0.32, "#a87a6a", "#8a5a5a")}</g>'
    gi, gd = lin([(0, '#e09a6a'), (0.3, '#5a7aa0'), (1, '#1f3f66')])
    bg += gd + f'<rect x="0" y="{hz}" width="{W}" height="{H-hz}" fill="url(#{gi})"/>'
    bg += poly([(1300, hz), (1500, hz), (1700, H), (1100, H)], '#ffd08a', 'opacity="0.18"')   # sun path on the water
    bg += waves(hz, n=70)
    bg += title_text(560, 260, 'Meluhha', 70, fill='#ffe9b8', sw=6, spacing=8, weight='normal')
    bg += vignette(0.45)
    boat1 = boat_sail(620, 860, 1.25) + figure_like_sailor(620, 850)
    boat2 = boat_sail(1180, 640, 0.45, flip=True)
    return dict(bg=bg, rim='#ffd08a', light=(0.9, -0.3),
                layers=[('b2', boat2, 'slide:60,0', (1180, 640), {'rim': False}),
                        ('b1', boat1, 'slide:110,-6', (620, 860), {'rim': True, 'shade': 0.25}),
                        ('waves', waves(hz + 120, n=30, seed=9), 'slide:-40,0', (960, 900), {'rim': False})],
                particles={'kind': 'spark', 'n': 50, 'col': '#ffe2a8', 'front': 0.3})

def figure_like_sailor(x, y):
    return person(x - 90, y + 10, 0.34, skin='brown', dhoti='#efe4cc', dhoti2='#d6c7a6', border='#9c5a2e', jewel=False, hands=((-92, -250), (100, -400)))

def reservoir(cam, x0, x1, z0, z1, D=-6, water_y=None, stone='#a8957a', stone2='#8a7a62', top='#c2b08e'):
    return clipped(cam, [(x0, 0, z0), (x1, 0, z0), (x1, 0, z1), (x0, 0, z1)], _reservoir(cam, x0, x1, z0, z1, D, water_y, stone, stone2, top)) + \
        f'<polygon points="{P([cam(x0,0,z0), cam(x1,0,z0), cam(x1,0,z1), cam(x0,0,z1)])}" fill="none" stroke="{INK}" stroke-width="3"/>'

def _reservoir(cam, x0, x1, z0, z1, D=-6, water_y=None, stone='#a8957a', stone2='#8a7a62', top='#c2b08e'):
    s = [face(cam, [(x0, D, z1), (x1, D, z1), (x1, 0, z1), (x0, 0, z1)], stone2),
         face(cam, [(x0, D, z0), (x0, D, z1), (x0, 0, z1), (x0, 0, z0)], stone),
         face(cam, [(x1, D, z0), (x1, D, z1), (x1, 0, z1), (x1, 0, z0)], stone2),
         face(cam, [(x0, D, z0), (x1, D, z0), (x1, D, z1), (x0, D, z1)], '#7d6c55')]
    s.append(bricks_on(cam, (x0, D, z1), (x1, D, z1), (x1, 0, z1), (x0, 0, z1), rows=10, col='#5f523e'))
    s.append(bricks_on(cam, (x0, D, z0), (x0, D, z1), (x0, 0, z1), (x0, 0, z0), rows=10, col='#5f523e'))
    if water_y is not None:
        s.append(face(cam, [(x0, water_y, z0), (x1, water_y, z0), (x1, water_y, z1), (x0, water_y, z1)], '#3f7f9a', sw=0, extra='opacity="0.9"'))
    s.append(steps3d(cam, x0 + 2, x0 + 6, z1, z1 - 5, 0, D, n=12, tread=top, riser=stone2))
    return ''.join(s)

@scene
def s12():
    cam = Cam(eye=(-4, 9, -14), pitch=-24, yaw=8, f=1000)
    bg = sky([(0, '#4a5466'), (0.55, '#8a95a5'), (1, '#d8cdb0')])
    for (x, y, sc) in ((300, 170, 1.6), (900, 120, 2.0), (1500, 190, 1.7)): bg += cloud(x, y, sc, 0.95, '#9aa3b2', '#6a7486')
    gi, gd = lin([(0, '#c9b08a'), (1, '#a88d64')])
    bg += gd + f'<rect x="0" y="380" width="{W}" height="{H-380}" fill="url(#{gi})"/>'
    bg += fog(300, 460, '#d8cdb0', 0.6)
    bg += face(cam, [(-30, 0, -6), (30, 0, -6), (30, 0, 60), (-30, 0, 60)], '#c2a77e', sw=0)
    bg += reservoir(cam, -12, 12, 4, 30, D=-7, water_y=-5.6)
    # channel bringing water from the seasonal stream
    bg += face(cam, [(12, 0, 16), (30, 0, 18), (30, 0, 20), (12, 0, 18)], '#6a8aa0', sw=1.5)
    bg += box(cam, 14, 0, 36, 20, 2.4, 42, top='#c2b08e', side='#8a7a62', front='#a8957a')     # stone citadel corner
    bg += vignette(0.5)
    w1 = lambda **k: figure_at(cam, -14, 6, woman, base=1 / 520 * 1.7, **k)
    m1 = lambda **k: figure_at(cam, -9, 2, man, base=1 / 520 * 1.75, **k)
    return dict(bg=bg, rim='#e8eef5', light=(-0.6, -0.8),
                layers=[('w1', w1(), 'breathe', cam(-14, 0, 6), {'blink': w1(closed=True)}),
                        ('m1', m1(), 'breathe', cam(-9, 0, 2), {'blink': m1(closed=True)})],
                particles={'kind': 'rain', 'n': 120, 'col': '#dfe8f2', 'front': 0.4})

@scene
def s13():
    cam = Cam(eye=(-10, 10, -18), pitch=-22, yaw=14, f=1050)
    bg = sky([(0, '#7eb0d6'), (1, '#e9e2cc')])
    gi, gd = lin([(0, '#bfa47a'), (1, '#9c8058')])
    bg += gd + f'<rect x="0" y="330" width="{W}" height="{H-330}" fill="url(#{gi})"/>'
    # river on the right, the dock basin in the middle, warehouse platform on the left
    bg += face(cam, [(16, 0, -10), (40, 0, -10), (40, 0, 80), (22, 0, 80)], '#4f86a8', sw=0)
    bg += face(cam, [(-12, 0, 0), (12, 0, 0), (12, 0, 40), (-12, 0, 40)], '#c48a5c', sw=0)
    D = -3.5
    x0, x1, z0, z1 = -9, 9, 4, 36
    bg0 = bg; bg = ''
    bg += face(cam, [(x0, D, z1), (x1, D, z1), (x1, 0, z1), (x0, 0, z1)], '#9a5532')
    bg += face(cam, [(x0, D, z0), (x0, D, z1), (x0, 0, z1), (x0, 0, z0)], '#a8643a')
    bg += face(cam, [(x1, D, z0), (x1, D, z1), (x1, 0, z1), (x1, 0, z0)], '#8e4e2c')
    bg += bricks_on(cam, (x0, D, z1), (x1, D, z1), (x1, 0, z1), (x0, 0, z1), rows=10)
    bg += bricks_on(cam, (x0, D, z0), (x0, D, z1), (x0, 0, z1), (x0, 0, z0), rows=10)
    bg += face(cam, [(x0, -1.6, z0), (x1, -1.6, z0), (x1, -1.6, z1), (x0, -1.6, z1)], '#3f7f9a', sw=0, extra='opacity="0.92"')
    bg = bg0 + clipped(cam, [(x0, 0, z0), (x1, 0, z0), (x1, 0, z1), (x0, 0, z1)], bg) + f'<polygon points="{P([cam(x0,0,z0), cam(x1,0,z0), cam(x1,0,z1), cam(x0,0,z1)])}" fill="none" stroke="{INK}" stroke-width="3"/>'
    bg += face(cam, [(9, 0.01, 24), (22, 0.01, 26), (22, 0.01, 30), (9, 0.01, 28)], '#3f7f9a', sw=1.5)   # inlet channel to the river
    bg += box(cam, -22, 0, 10, -13, 3.2, 30, top='#d39668', side='#9a5532', front='#b5683e')          # warehouse platform
    for z in (14, 19, 24): bg += box(cam, -21, 3.2, z, -15, 4.4, z + 3, top='#c98256', side='#9a5532', front='#b5683e')
    bg += vignette(0.4)
    boats = ''
    for (x, z, s_) in ((-3, 14, 1), (4, 24, 1)):
        p = cam(x, -1.6, z); sc = cam.scale(x, -1.6, z) / 110
        boats += boat_sail(p[0], p[1], sc)
    m1 = lambda **k: figure_at(cam, -11, 8, worker, base=1 / 520 * 1.75, **k)
    m2 = lambda **k: figure_at(cam, -10.4, 16, worker, base=1 / 520 * 1.75, flip=True, **k)
    return dict(bg=bg, rim='#fff2c8', light=(0.9, -0.5),
                layers=[('boats', boats, 'bob', (960, 600), {'rim': False}),
                        ('m2', m2(), 'breathe', cam(-10.4, 0, 16), {'blink': m2(closed=True)}),
                        ('m1', m1(), 'breathe', cam(-11, 0, 8), {'blink': m1(closed=True)})],
                particles={'kind': 'dust', 'n': 40, 'col': '#fff2d8', 'front': 0.3})


def seal_animal(cx, cy, s, kind, col='#e0d2b2'):
    g = [f'<g transform="translate({cx},{cy}) scale({s})"><rect x="-150" y="-150" width="300" height="300" rx="18" fill="#c7b48e" stroke="{INK}" stroke-width="5"/>'
         f'<rect x="-136" y="-136" width="272" height="272" rx="12" fill="{col}" stroke="#a8946c" stroke-width="3"/>', signs(-100, -100, 0.8, n=4, col='#6b5a3a', seed=hash(kind) % 50)]
    if kind == 'bull':
        g.append('<g transform="translate(0,60) scale(1.6)"><path d="M-60,-30 Q-50,-62 0,-60 Q40,-62 56,-36 L50,0 L40,0 L36,-22 L-30,-22 L-36,0 L-46,0 Z" fill="#b39c70" stroke="#5f4d2f" stroke-width="3"/>'
                 '<path d="M-58,-40 Q-80,-50 -84,-30 Q-80,-16 -60,-20 Z" fill="#b39c70" stroke="#5f4d2f" stroke-width="3"/><path d="M-76,-46 q-20,-20 -6,-34 M-66,-48 q10,-24 26,-24" stroke="#5f4d2f" stroke-width="4" fill="none"/>'
                 '<path d="M-20,-60 q8,-18 24,-4" fill="#a8946c" stroke="#5f4d2f" stroke-width="3"/></g>')
    elif kind == 'elephant':
        g.append('<g transform="translate(0,70) scale(1.5)"><path d="M-60,-20 Q-60,-80 0,-80 Q56,-80 60,-30 L58,0 L44,0 L42,-20 L-30,-20 L-34,0 L-48,0 Z" fill="#b39c70" stroke="#5f4d2f" stroke-width="3"/>'
                 '<path d="M-56,-50 Q-90,-40 -86,0 Q-84,10 -76,6 Q-80,-30 -54,-30 Z" fill="#b39c70" stroke="#5f4d2f" stroke-width="3"/><path d="M-30,-70 q-20,10 -10,34 q16,-6 22,-26 Z" fill="#a8946c" stroke="#5f4d2f" stroke-width="3"/></g>')
    elif kind == 'tiger':
        g.append('<g transform="translate(0,64) scale(1.55)"><path d="M-60,-24 Q-50,-56 0,-52 Q50,-56 60,-28 L56,0 L46,0 L42,-20 L-34,-20 L-40,0 L-50,0 Z" fill="#b39c70" stroke="#5f4d2f" stroke-width="3"/>'
                 '<circle cx="-64" cy="-44" r="18" fill="#b39c70" stroke="#5f4d2f" stroke-width="3"/><path d="M60,-30 Q86,-50 80,-74" stroke="#5f4d2f" stroke-width="4" fill="none"/>'
                 '<path d="M-30,-50 l6,26 M-10,-52 l4,28 M10,-52 l-2,28 M30,-50 l-6,26" stroke="#5f4d2f" stroke-width="4"/></g>')
    g.append('</g>')
    return ''.join(g)

def table_scene(light_x=1500):
    bg = sky([(0, '#140c08'), (1, '#2e1c12')])
    bg += poly([(0, 560), (W, 560), (W, H), (0, H)], '#6b4423') + floor_grid((960, 200), 560, n=24, col='#00000030', rows=1)
    bg += glow(light_x, 420, 900, '#ffb860', 0.35)
    return bg

@scene
def s14():
    bg = table_scene()
    bg += seal_animal(420, 820, 0.62, 'bull') + seal_animal(1500, 840, 0.6, 'elephant') + seal_animal(1720, 600, 0.45, 'tiger')
    bg += seal_animal(220, 600, 0.45, 'tiger')
    bg += vignette(0.6)
    big = unicorn_seal(960, 560, 1.25, glow_=True)
    sp = ''.join(f'<circle cx="{960+300*math.cos(a):.0f}" cy="{560+300*math.sin(a):.0f}" r="5" fill="#ffe2a8"/>' for a in [k * 0.7 for k in range(9)])
    return dict(bg=bg, rim='#ffcf8a', light=(0.8, -0.6),
                layers=[('lamp', lamp_svg(1750, 300), 'flicker', (1840, 200), {'rim': False}),
                        ('seal', big, 'breathe', (960, 560), {'rim': False})],
                particles={'kind': 'dust', 'n': 60, 'col': '#ffd9a0', 'front': 0.3})

@scene
def s15():
    bg = table_scene(400)
    # scholar's desk: books, papers with signs, a magnifying glass
    for k in range(5):
        bg += f'<rect x="{120+k*36}" y="{520-k*4}" width="34" height="200" fill="{["#6a2a1a","#2a4a6a","#5a5a2a","#3a2a4a","#7a4a1a"][k]}" stroke="{INK}" stroke-width="2"/>'
    for (x, y, r) in ((560, 860, -6), (900, 900, 4), (1260, 860, -3)):
        bg += f'<g transform="translate({x},{y}) rotate({r})"><rect x="-180" y="-110" width="360" height="220" fill="#efe4c8" stroke="{INK}" stroke-width="3"/>{signs(-140, -50, 1.0, n=7, seed=x)}{signs(-140, 30, 1.0, n=6, seed=x+1)}</g>'
    bg += f'<circle cx="1540" cy="900" r="80" fill="#cfe8f0" opacity="0.4" stroke="#6b4423" stroke-width="12"/><path d="M1600,960 L1700,1060" stroke="#6b4423" stroke-width="22" stroke-linecap="round"/>'
    bg += vignette(0.6)
    floating = ''.join(f'<path transform="translate({x},{y}) scale(3)" d="{GLYPHS[k % len(GLYPHS)]}" stroke="#ffd27a" stroke-width="2.4" fill="none" stroke-linecap="round" opacity="0.9"/>'
                       for k, (x, y) in enumerate([(500, 300), (720, 220), (960, 280), (1200, 210), (1420, 300), (840, 420), (1100, 420)]))
    q = title_text(1700, 330, '?', 220, fill='#ffd27a', sw=8)
    return dict(bg=bg, light=(-0.8, -0.6), rim='#ffcf8a',
                layers=[('lamp', lamp_svg(380, 500), 'flicker', (460, 400), {'rim': False}),
                        ('glyphs', glow(960, 300, 520, '#ffd27a', 0.25) + floating, 'bob', (960, 300), {'rim': False}),
                        ('q', q, 'breathe', (1700, 260), {'rim': False})],
                particles={'kind': 'spark', 'n': 60, 'col': '#ffd27a', 'front': 0.3})

def tamil_word(x, y, txt, size, fill='#ffe28a'):
    return f'<text x="{x}" y="{y}" text-anchor="middle" font-family="{TAMIL_FONT}" font-weight="bold" font-size="{size}" fill="{fill}" stroke="#2a1206" stroke-width="8" paint-order="stroke">{txt}</text>'

@scene
def s16():
    bg = sky([(0, '#1a1030'), (0.6, '#3a2050'), (1, '#6a3a40')])
    bg += glow(500, 520, 520, '#ffd27a', 0.3) + glow(1420, 520, 520, '#ff9a6a', 0.3)
    bg += unicorn_seal(500, 520, 0.95, glow_=False)
    bg += f'<rect x="1180" y="300" width="480" height="440" rx="20" fill="#3a2418" stroke="#c99a2e" stroke-width="6"/>'
    bg += tamil_word(1420, 470, 'அ ஆ இ', 110) + tamil_word(1420, 640, 'தமிழ்', 130, '#ffd0a0')
    bg += title_text(960, 200, 'An early Dravidian language?', 64, fill='#f6e7c8', sw=6, spacing=2, weight='normal')
    bg += vignette(0.55)
    bridge = ''.join(f'<circle cx="{700+k*48}" cy="{520 - 60*math.sin(math.pi*k/9):.0f}" r="8" fill="#ffd27a"/>' for k in range(10))
    q = title_text(960, 470, '?', 160, fill='#ffd27a', sw=8)
    return dict(bg=bg, layers=[('bridge', bridge, 'flicker', (960, 470), {'rim': False}), ('q', q, 'breathe', (960, 420), {'rim': False})],
                particles={'kind': 'spark', 'n': 70, 'col': '#ffd27a', 'front': 0.3})

@scene
def s17():
    bg = ground_set(640, [(0, '#e9a86a'), (1, '#fbe0b0')], g=('#d8b07a', '#b48552'), sun_at=(960, 300))
    bg += pyramid(330, 660, 0.9) + ziggurat(960, 660, 0.75)
    # Indus city on the right: low houses, an empty square
    for k in range(6): bg += f'<rect x="{1380+k*80}" y="{560 - (k%3)*20}" width="76" height="{100+(k%3)*20}" fill="#b5683e" stroke="{INK}" stroke-width="2"/>'
    bg += poly([(1380, 660), (1860, 660), (1900, 700), (1340, 700)], '#c98256', f'stroke="{INK}" stroke-width="2"')
    bg += title_text(330, 790, 'Pharaohs', 50, fill='#fff3d6', sw=6, spacing=2, weight='normal') + title_text(960, 790, 'Kings', 50, fill='#fff3d6', sw=6, spacing=2, weight='normal')
    bg += title_text(1620, 790, 'Indus: ???', 50, fill='#fff3d6', sw=6, spacing=2, weight='normal')
    bg += vignette(0.4)
    q = glow(1620, 470, 200, '#ffd27a', 0.5) + title_text(1620, 520, '?', 200, fill='#ffd27a', sw=8)
    return dict(bg=bg, layers=[('q', q, 'breathe', (1620, 450), {'rim': False})], particles={'kind': 'dust', 'n': 50, 'col': '#ffe2b0', 'front': 0.3})

def priest_king_bust(cx, cy, s=1.0):
    return (f'<g transform="translate({cx},{cy}) scale({s})">'
            f'<path d="M-160,200 Q-170,40 -90,10 L90,10 Q170,40 160,200 Z" fill="#d8ccb0" stroke="{INK}" stroke-width="4"/>'
            + ''.join(f'<g fill="none" stroke="#a83a2a" stroke-width="5">' + ''.join(f'<circle cx="{x+9*math.cos(a):.1f}" cy="{y+9*math.sin(a):.1f}" r="9"/>' for a in (-math.pi/2, math.pi/6, 5*math.pi/6)) + '</g>'
                      for (x, y) in [(-110, 80), (-60, 130), (-10, 90), (40, 150), (90, 100), (-100, 170), (130, 170), (0, 170)])
            + f'<path d="M-160,200 Q-30,60 120,10" stroke="#bfb293" stroke-width="10" fill="none"/>'
            f'<rect x="-30" y="-30" width="60" height="50" fill="#d8ccb0" stroke="{INK}" stroke-width="3"/>'
            f'<path d="M-70,-120 Q-74,-20 -40,10 Q0,40 40,10 Q74,-20 70,-120 Q60,-190 0,-192 Q-60,-190 -70,-120 Z" fill="#e4d8bc" stroke="{INK}" stroke-width="4"/>'
            f'<path d="M-68,-70 Q-60,40 0,56 Q60,40 68,-70 Q50,-20 0,-18 Q-50,-20 -68,-70 Z" fill="#cfc2a2" stroke="{INK}" stroke-width="3"/>'
            + ''.join(f'<path d="M{x},-10 l0,{30+abs(x)//6}" stroke="#a89a7c" stroke-width="3"/>' for x in range(-50, 51, 14))
            + f'<path d="M-40,-92 Q-24,-100 -10,-92 M10,-92 Q24,-100 40,-92" stroke="{INK}" stroke-width="4" fill="none"/><path d="M-20,-30 Q0,-24 20,-30" stroke="{INK}" stroke-width="3" fill="none"/>'
            f'<path d="M-72,-140 Q0,-160 72,-140" stroke="#c9b48a" stroke-width="12" fill="none"/><circle cx="0" cy="-150" r="16" fill="#e4d8bc" stroke="{INK}" stroke-width="3"/><circle cx="0" cy="-150" r="7" fill="none" stroke="#a83a2a" stroke-width="3"/>'
            f'</g>')

def bronze_figure(cx, by, s=1.0):
    """a small stylised bronze statuette with a bangled arm (simplified silhouette)"""
    b = '#5a3a24'; hl = '#a8744a'
    return (f'<g transform="translate({cx},{by}) scale({s})">'
            f'<path d="M-14,0 L-10,-160 Q-30,-200 -24,-260 Q-20,-300 0,-304 Q22,-300 24,-262 Q30,-200 12,-160 L16,0 Z" fill="{b}" stroke="{INK}" stroke-width="3"/>'
            f'<path d="M-20,-260 Q-60,-220 -36,-170" stroke="{b}" stroke-width="14" fill="none" stroke-linecap="round"/>'
            f'<path d="M22,-262 Q60,-200 46,-130" stroke="{b}" stroke-width="13" fill="none" stroke-linecap="round"/>'
            + ''.join(f'<path d="M{24+1.6*k-9},{-252+9*k} h18" stroke="{hl}" stroke-width="3.5"/>' for k in range(11))
            + f'<circle cx="0" cy="-330" r="26" fill="{b}" stroke="{INK}" stroke-width="3"/><path d="M-26,-340 Q-30,-370 0,-372 Q30,-370 26,-340" fill="{b}" stroke="{INK}" stroke-width="3"/>'
            f'<ellipse cx="-24" cy="-370" rx="14" ry="12" fill="{b}" stroke="{INK}" stroke-width="2"/><path d="M-8,-300 Q0,-290 8,-300" stroke="{hl}" stroke-width="3" fill="none"/></g>')

@scene
def s18():
    vp = (960, 470)
    bg = corridor(vp, (700, 300, 1220, 640), wall='#3a3440', floor='#2a2430', ceil='#16121a', rows=1)
    for x, y0 in ((520, 980), (1400, 980)):
        bg += f'<path d="M{x-150},{y0} L{x+150},{y0} L{x+120},{y0-260} L{x-120},{y0-260} Z" fill="#4a4450" stroke="{INK}" stroke-width="3"/><path d="M{x-130},{y0-260} h260 v-20 h-260 Z" fill="#5a5460"/>'
        bg += beam([(x - 30, 0), (x + 30, 0), (x + 200, y0 - 280), (x - 200, y0 - 280)], '#fff6dc', 0.22)
    bg += title_text(520, 1040, '"Priest-King"', 44, fill='#f6e7c8', sw=5, spacing=2, weight='normal') + title_text(1400, 1040, '"Dancing Girl"', 44, fill='#f6e7c8', sw=5, spacing=2, weight='normal')
    bg += poly([(700, 300), (1220, 300), (1220, 640), (700, 640)], '#1e1a24') + glow(960, 470, 200, '#8a7aa0', 0.25)
    bg += glow(520, 520, 300, '#fff6dc', 0.25) + glow(1400, 520, 260, '#fff6dc', 0.25)
    bg += vignette(0.6)
    pk = priest_king_bust(520, 520, 0.95)
    dg = bronze_figure(1400, 720, 1.05)
    return dict(bg=bg, rim='#fff6dc', light=(0, -1),
                layers=[('pk', pk, 'still', (520, 520), {'shade': 0.2}), ('dg', dg, 'still', (1400, 600), {'shade': 0.2})],
                particles={'kind': 'dust', 'n': 60, 'col': '#fff6dc', 'front': 0.3})

@scene
def s19():
    vp = (960, 470)
    bg = street_set(vp, sky_stops=[(0, '#20243a'), (0.5, '#5a4a62'), (0.85, '#a86a5a'), (1, '#c9866a')], ground=('#a88a66', '#86694a'), seed=4)
    bg += ruins_wall(60, 420, 1080, 120, seed=8) + ruins_wall(1560, 1900, 1080, 140, seed=9)
    for k in range(8): bg += f'<rect x="{300+k*170}" y="{1000+(k%3)*18}" width="58" height="22" rx="2" fill="#8a5634" stroke="{INK}" stroke-width="2" transform="rotate({(k*23)%40-20} {300+k*170} {1000})"/>'
    bg += vignette(0.65)
    fam = (person(900, 700, 0.42, skin='brown', jewel=False, flip=True, hands=((-92, -250), (98, -258)), front='<path d="M60,-560 q60,-20 80,30 l-70,40 Z" fill="#c0a070" stroke="#120c06" stroke-width="3"/>')
           + woman(cx=1000, by=690, s=0.4, flip=True) + child(cx=950, by=705, s=0.24))
    return dict(bg=bg, rim='#c9866a', light=(0, -1),
                layers=[('fam', fam, 'slide:30,-50', (960, 700), {'shade': 0.3})],
                particles={'kind': 'ash', 'n': 90, 'col': '#d8c8b8', 'front': 0.3})


def dead_tree(x, by, s=1.0):
    return (f'<g transform="translate({x},{by}) scale({s})" stroke="#4a3220" fill="none" stroke-linecap="round"><path d="M0,0 Q-6,-120 4,-240" stroke-width="22"/>'
            f'<path d="M2,-160 Q-50,-200 -80,-260 M4,-200 Q50,-240 70,-300 M4,-240 Q-10,-290 10,-330 M-50,-210 l-30,-10 M50,-260 l26,-6" stroke-width="10"/></g>')

def cracks(horizon, seed=5, n=120):
    import random as _r
    rr = _r.Random(seed); s = []
    for _ in range(n):
        t = rr.random() ** 1.5; y = horizon + (H - horizon) * t; x = rr.uniform(-100, W + 100); w = 30 + 200 * t
        pts = [(x, y)]
        for k in range(4): pts.append((pts[-1][0] + rr.uniform(0.15, 0.35) * w, pts[-1][1] + rr.uniform(-8, 8) * t))
        s.append('<path d="M' + ' L'.join(f'{a:.0f},{b:.0f}' for a, b in pts) + f'" stroke="#6a4a2a" stroke-width="{1+2.5*t:.1f}" fill="none" opacity="0.6"/>')
    return ''.join(s)

@scene
def s20():
    hz = 520
    bg = sky([(0, '#d8b080'), (0.7, '#f3d8a8'), (1, '#fff0d0')])
    bg += glow(1500, 200, 500, '#fff2c8', 0.7) + sun(1500, 200, 80, '#fffbe8', rays=True)
    bg += cloud(400, 160, 0.9, 0.5, '#f5ead8', '#e0d0b8')
    gi, gd = lin([(0, '#d6b07a'), (1, '#b48450')])
    bg += gd + f'<rect x="0" y="{hz}" width="{W}" height="{H-hz}" fill="url(#{gi})"/>'
    # dried riverbed winding to the horizon
    bed = 'M820,520 Q900,600 760,700 Q560,820 700,960 Q800,1060 760,1100 L1260,1100 Q1180,1040 1100,960 Q960,840 1060,720 Q1140,620 880,520 Z'
    bg += f'<path d="{bed}" fill="#c9a774" stroke="#8a6a44" stroke-width="4"/>' + cracks(hz)
    bg += f'<path d="M840,530 Q900,600 800,690" stroke="#7aa0b8" stroke-width="5" fill="none" opacity="0.6"/>'
    bg += boat_sail(1320, 880, 0.55).replace('#efe2c4', '#d8c8a0') + dead_tree(380, 900, 1.2) + dead_tree(1700, 760, 0.7)
    bg += title_text(1500, 420, 'Ghaggar-Hakra', 46, fill='#4a2a14', sw=0, spacing=4, weight='normal')
    bg += vignette(0.45)
    farmer = P2(man, cx=560, by=1060, s=0.88, hands=((-60, -440), (98, -258)))
    return dict(bg=bg, rim='#fff2c8', light=(0.9, -0.5),
                layers=[('farmer', farmer[0], 'breathe', (560, 1060), {'blink': farmer[1]}),
                        ('heat', fog(hz - 40, hz + 60, '#fff6e0', 0.35), 'flicker', (960, hz), {'rim': False})],
                particles={'kind': 'dust', 'n': 70, 'col': '#f6e2b8', 'front': 0.3})

@scene
def s21():
    bg = ground_set(560, [(0, '#5a6a9a'), (0.55, '#e8a07a'), (1, '#ffe0b0')], g=('#9aa860', '#6f7f40'), sun_at=(1620, 520), haze='#ffd8b0')
    from art2 import fields, hut
    bg += fields(600, 820, seed=7)
    for x in (1300, 1460, 1620, 1760): bg += hut(x, 640, 0.55)
    bg += palm(1180, 640, 260, 0.8) + palm(1880, 650, 300, 0.9)
    bg += vignette(0.45)
    fam = (man(cx=360, by=1010, s=0.8, hands=((-92, -250), (98, -258)), front='<path d="M60,-560 q60,-20 80,30 l-70,40 Z" fill="#c0a070" stroke="#120c06" stroke-width="3"/>')
           + woman(cx=560, by=1000, s=0.76) + child(cx=470, by=1020, s=0.45))
    cow = clay_bull(780, 1020, 1.6).replace('#c98256', '#e8e2d6').replace('#b5683e', '#d8d0c2')
    return dict(bg=bg, rim='#ffd8b0', light=(0.9, -0.4),
                layers=[('cow', cow, 'slide:140,-20', (780, 1000), {'shade': 0.25}),
                        ('fam', fam, 'slide:150,-20', (460, 1000))],
                particles={'kind': 'dust', 'n': 60, 'col': '#ffe2c0', 'front': 0.3})

def pipal_tree(x, by, s=1.0):
    leaves = ''
    import random as _r
    rr = _r.Random(3)
    for _ in range(60):
        lx, ly = rr.uniform(-260, 260), rr.uniform(-560, -260)
        if (lx / 260) ** 2 + ((ly + 410) / 160) ** 2 > 1: continue
        leaves += f'<path transform="translate({lx:.0f},{ly:.0f}) rotate({rr.uniform(-40,40):.0f})" d="M0,-30 Q-18,-18 -14,0 Q-6,10 0,24 Q6,10 14,0 Q18,-18 0,-30 Z" fill="{rr.choice(["#3f7f32","#4f9a3a","#2f6a28"])}" stroke="#1f4a18" stroke-width="1.5"/>'
    return (f'<g transform="translate({x},{by}) scale({s})"><path d="M-30,0 Q-20,-200 -60,-320 M30,0 Q20,-220 60,-330 M0,0 L0,-360" stroke="#5a3a22" stroke-width="40" fill="none" stroke-linecap="round"/>'
            f'<ellipse cx="0" cy="-420" rx="300" ry="190" fill="#3a7a30"/>{leaves}</g>')

@scene
def s22():
    bg = ground_set(600, [(0, '#8fc0e0'), (1, '#f3e8d0')], g=('#c9a46e', '#a8804c'), sun_at=(300, 160))
    bg += pipal_tree(1650, 700, 1.0)
    for x in (120, 300): bg += f'<rect x="{x}" y="470" width="160" height="140" fill="#d8c0a0" stroke="{INK}" stroke-width="3"/><path d="M{x-14},474 L{x+80},410 L{x+174},474 Z" fill="#a8743f" stroke="{INK}" stroke-width="3"/>'
    bg += vignette(0.4)
    cart = bullock_cart(900, 960, 1.15)
    farmer = P2(man, cx=520, by=1030, s=0.82)
    vw = P2(woman, cx=1420, by=1020, s=0.8, pot_on_head=False)
    ghost = (glow(860, 470, 260, '#ffe9a8', 0.45) + f'<g opacity="0.85">{toy_cart(860, 520, 1.5)}{clay_bull(860, 420, 1.2)}</g>'
             + title_text(860, 300, '4,500 years ago', 44, fill='#fff3d6', sw=5, spacing=2, weight='normal'))
    leaf = f'<g transform="translate(1250,420) scale(2.2)"><path d="M0,-40 Q-30,-22 -24,4 Q-12,22 0,40 Q12,22 24,4 Q30,-22 0,-40 Z M0,40 v18" fill="#4f9a3a" stroke="#1f4a18" stroke-width="2.5"/></g>'
    return dict(bg=bg, rim='#fff2c8', light=(-0.9, -0.5),
                layers=[('cart', cart, 'slide:60,0', (900, 960), {'shade': 0.25}),
                        ('farmer', farmer[0], 'breathe', (520, 1030), {'blink': farmer[1]}),
                        ('vw', vw[0], 'breathe', (1420, 1020), {'blink': vw[1]}),
                        ('ghost', ghost, 'bob', (860, 470), {'rim': False}),
                        ('leaf', leaf, 'bob', (1250, 420), {'rim': False})],
                particles={'kind': 'spark', 'n': 40, 'col': '#fff2c8', 'front': 0.3})

@scene
def s23():
    cam = Cam(eye=(0, 9, -16), pitch=-20, f=1050)
    bg = sky([(0, '#5d9ed6'), (0.7, '#bcdcf0'), (1, '#efe8d8')])
    for (x, y, sc) in ((400, 170, 1.0), (1300, 120, 1.3)): bg += cloud(x, y, sc)
    bg += face(cam, [(-60, 0, -10), (60, 0, -10), (60, 0, 120), (-60, 0, 120)], '#c9a878', sw=0)
    # citadel mound with the later stupa on top
    bg += face(cam, [(-26, 0, 70), (26, 0, 70), (20, 9, 80), (-20, 9, 80)], '#b8946a') + face(cam, [(-20, 9, 80), (20, 9, 80), (20, 9, 100), (-20, 9, 100)], '#c4a07a')
    p = cam(0, 9, 88); bg += stupa(p[0], p[1], cam.scale(0, 9, 88) / 70)
    # low excavated walls in a grid
    import random as _r
    rr = _r.Random(11)
    walls = []
    for i in range(-5, 6):
        for j in range(0, 8):
            x0 = i * 7 - 3; z0 = j * 7 + 2
            if abs(i) == 0: continue
            h = rr.uniform(0.6, 1.8)
            walls.append((cam.depth(x0, 0, z0), x0, z0, h))
    for _, x0, z0, h in sorted(walls, reverse=True):
        bg += box(cam, x0, 0, z0, x0 + 5.6, h, z0 + 0.6, top='#c98256', side='#9a5532', front='#b5683e', sw=1.4)
        bg += box(cam, x0, 0, z0, x0 + 0.6, h * 0.8, z0 + 5.6, top='#c98256', side='#9a5532', front='#b5683e', sw=1.4)
    bg += vignette(0.35)
    tourists = ''.join(figure_at(cam, x, z, f, base=1 / 520 * 1.7) for x, z, f in ((-1.2, 6, man), (1.0, 9, woman), (0.2, 4, child)))
    return dict(bg=bg, rim='#ffffff', light=(0.8, -0.6),
                layers=[('tour', tourists, 'slide:0,-30', cam(0, 0, 6))],
                particles={'kind': 'dust', 'n': 40, 'col': '#fff6e0', 'front': 0.3})

@scene
def s24():
    bg = sky([(0, '#05060f'), (0.6, '#141a36'), (1, '#2a2a4a')])
    import random as _r
    rr = _r.Random(2)
    bg += ''.join(f'<circle cx="{rr.uniform(0, W):.0f}" cy="{rr.uniform(0, 620):.0f}" r="{rr.uniform(0.8, 2.6):.1f}" fill="#fff" opacity="{rr.uniform(0.4, 1):.2f}"/>' for _ in range(260))
    bg += poly([(0, 760), (W, 760), (W, H), (0, H)], '#2a2030') + floor_grid((960, 300), 760, n=26, col='#00000040', rows=1)
    bg += ruins_wall(0, 520, 780, 160, seed=12, col='#5a3a30') + ruins_wall(1400, W, 780, 180, seed=13, col='#5a3a30')
    bg += glow(960, 760, 420, '#ffd27a', 0.5)
    bg += vignette(0.6)
    seal = unicorn_seal(960, 800, 0.62, glow_=True)
    rise = ''.join(f'<path transform="translate({x},{y}) scale(2.6)" d="{GLYPHS[k % len(GLYPHS)]}" stroke="#ffd27a" stroke-width="2.6" fill="none" stroke-linecap="round" opacity="{0.9-0.1*k:.2f}"/>'
                   for k, (x, y) in enumerate([(900, 560), (1040, 470), (930, 380), (1060, 300), (960, 220), (1020, 140)]))
    kid = P2(child, cx=560, by=1010, s=0.6, flip=False)
    return dict(bg=bg, rim='#ffd27a', light=(0.9, 0.1),
                layers=[('seal', seal, 'breathe', (960, 800), {'rim': False}),
                        ('rise', rise, 'slide:0,-80', (960, 400), {'rim': False}),
                        ('kid', kid[0], 'breathe', (560, 1010), {'blink': kid[1]})],
                particles={'kind': 'spark', 'n': 80, 'col': '#ffd27a', 'front': 0.35})

@scene
def s25():
    vp = (960, 520)
    bg = corridor(vp, (790, 360, 1130, 660), wall='#6a3a22', floor='#3e2414', ceil='#1a0c06')
    bg += unicorn_seal(960, 510, 0.62, glow_=True) + brazier(420, 960, 1.2) + brazier(1500, 960, 1.2) + vignette(0.7)
    txt = (title_text(960, 210, 'SUBSCRIBE', 110, sw=10) + title_text(960, 290, 'for more forgotten histories', 50, fill='#f6e7c8', sw=6, spacing=3, weight='normal')
           + title_text(960, 860, 'Thanks for watching', 56, fill='#ffe9b8', sw=6, spacing=3, weight='normal'))
    return dict(bg=bg, layers=[('fire1', flame_layer(420, 960, 1.2), 'flicker', (420, 780), {'rim': False}),
                               ('fire2', flame_layer(1500, 960, 1.2), 'flicker', (1500, 780), {'rim': False}),
                               ('title', txt, 'still', (960, 260), {'rim': False})],
                particles={'kind': 'embers', 'n': 70, 'col': '#ffb347', 'front': 0.4}, nocap=True)

if __name__ == '__main__':
    ids = sys.argv[1].split(',') if len(sys.argv) > 1 else sorted(SCN)
    for sid in ids: build(sid)
