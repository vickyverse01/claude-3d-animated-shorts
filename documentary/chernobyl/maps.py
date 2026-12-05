# Animated documentary maps (Europe / Chernobyl version of tamil/indus/maps.py) (owner, Dec 2026: "Include map explanation").
# Geography: Natural Earth 10m land / lakes / rivers (public domain), parquet copies from the HF dataset yuiseki/natural-earth.
#   GEO=<folder with ne_10m_land.parquet, ne_10m_lakes.parquet, ne_10m_rivers_lake_centerlines.parquet>
# Relief is approximate (hand-placed mountain ranges + noise + hillshade); markers, routes, areas and labels animate on top.
#   from maps import map_frame; map_frame('trade', u, dur) -> RGB float frame (1920x1080)
import os, math
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
W, H = 1920, 1080
GEO = os.environ.get('GEO', 'geo')
CACHE = os.environ.get('MAPCACHE', os.path.join(GEO, 'base.png'))
LON0, LON1, LAT0, LAT1 = 0.0, 50.0, 40.0, 66.0
PPD = 160.0; KX = math.cos(math.radians(53))
BW, BH = int((LON1 - LON0) * PPD * KX), int((LAT1 - LAT0) * PPD)
N = '/usr/share/fonts/truetype/noto/'; FB = N + 'NotoSerif-Bold.ttf'; FR = N + 'NotoSerif-Regular.ttf'
FI = N + 'NotoSerif-Italic.ttf'
GOLD = (240, 186, 60); CREAM = (255, 240, 212); WATER = (90, 190, 240); RED = (235, 70, 50)

def P(lon, lat): return ((lon - LON0) * PPD * KX, (LAT1 - lat) * PPD)

# ---------------- base map ----------------
RANGES = [  # (polyline lon/lat, width deg, height)  Europe (Chernobyl documentary)
 ([(5.8, 44.2), (7.0, 45.9), (9.0, 46.4), (11.5, 46.9), (14.0, 47.2), (16.0, 47.6)], 1.6, 0.95),
 ([(18.0, 49.5), (20.0, 49.3), (22.5, 49.0), (24.5, 48.0), (25.3, 47.2), (25.8, 45.7), (24.0, 45.4), (22.5, 45.2)], 1.3, 0.55),
 ([(5.5, 59.0), (7.5, 61.0), (9.5, 62.3), (12.0, 63.6), (14.0, 65.5), (16.0, 67.5)], 2.0, 0.6),
 ([(36.5, 44.8), (40.0, 43.6), (43.0, 42.8), (46.5, 41.8), (49.5, 40.6)], 1.4, 0.95),
 ([(13.5, 45.8), (16.5, 44.2), (19.0, 42.8), (21.5, 41.8), (23.0, 41.3)], 1.4, 0.45),
 ([(0.0, 42.6), (2.0, 42.5)], 1.0, 0.7), ([(2.5, 45.0), (3.5, 45.6)], 1.2, 0.3), ([(8.0, 44.3), (10.5, 44.0), (13.0, 42.5), (16.0, 39.5)], 1.0, 0.45),
 ([(33.8, 44.6), (34.8, 44.8)], 0.5, 0.25), ([(10.0, 50.5), (14.0, 50.5), (16.5, 50.2)], 1.0, 0.25),
]
def _geoms(name):
    import pyarrow.parquet as pq, shapely
    t = pq.read_table(os.path.join(GEO, name))
    return [shapely.from_wkb(g) for g in t.column('geometry').to_pylist()], t

def _rings(geom):
    if geom.geom_type == 'Polygon': return [geom]
    if geom.geom_type == 'MultiPolygon': return list(geom.geoms)
    return []

def _lines(geom):
    if geom.geom_type == 'LineString': return [geom]
    if geom.geom_type == 'MultiLineString': return list(geom.geoms)
    return []

def _pts(coords, sc=1.0):
    return np.array([[P(x, y)[0] * sc, P(x, y)[1] * sc] for x, y in coords], np.float32)

def _fill(mask, geoms, val, sc=1.0):
    import shapely
    box = shapely.box(LON0 - 2, LAT0 - 2, LON1 + 2, LAT1 + 2)
    for g in geoms:
        g = g.intersection(box)
        if g.geom_type == 'GeometryCollection': parts = [q for gg in g.geoms for q in _rings(gg)]
        else: parts = _rings(g)
        for p in parts:
            if p.is_empty or len(p.exterior.coords) < 3: continue
            cv2.fillPoly(mask, [np.round(_pts(p.exterior.coords, sc) * 4).astype(np.int32).reshape(-1, 1, 2)], val, cv2.LINE_AA, shift=2)
            for r in p.interiors:
                if len(r.coords) >= 3: cv2.fillPoly(mask, [np.round(_pts(r.coords, sc) * 4).astype(np.int32).reshape(-1, 1, 2)], 0 if val else 255, cv2.LINE_AA, shift=2)

def noise(h, w, seed, octaves=6, base=4):
    rng = np.random.default_rng(seed); n = np.zeros((h, w), np.float32); a = 1.0; tot = 0
    for o in range(octaves):
        g = base * 2 ** o
        n += a * cv2.resize(rng.normal(0, 1, (max(2, int(g * h / w)), g)).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC); tot += a; a *= 0.55
    return n / tot

def build_base():
    import shapely
    land_g, _ = _geoms('ne_10m_land.parquet'); lake_g, _ = _geoms('ne_10m_lakes.parquet')
    riv_g, rt = _geoms('ne_10m_rivers_lake_centerlines.parquet'); ranks = rt.column('scalerank').to_pylist(); names = rt.column('name').to_pylist()
    land = np.zeros((BH, BW), np.uint8); _fill(land, land_g, 255); _fill(land, lake_g, 0)
    L = land.astype(np.float32) / 255
    # elevation at 1/4 res
    h4, w4 = BH // 4, BW // 4; E = np.zeros((h4, w4), np.float32)
    for pts, wd, ht in RANGES:
        m = np.zeros((h4, w4), np.float32)
        cv2.polylines(m, [np.round(_pts(pts, 0.25)).astype(np.int32).reshape(-1, 1, 2)], False, 1.0, max(1, int(wd * PPD * 0.25 * 0.6)), cv2.LINE_AA)
        s = wd * PPD * 0.25 * 0.45
        m = cv2.GaussianBlur(m, (0, 0), s); m /= max(1e-6, m.max()); E = np.maximum(E, m * ht)
    rid = 1 - np.clip(np.abs(noise(h4, w4, 5, 8, 14)) * 2.6, 0, 1); rid2 = 1 - np.clip(np.abs(noise(h4, w4, 6, 7, 40)) * 2.6, 0, 1)
    E = E * (0.25 + 0.55 * rid + 0.45 * rid2) + 0.03 * noise(h4, w4, 9, 6, 8)
    E = cv2.resize(E, (BW, BH), interpolation=cv2.INTER_CUBIC) * L
    gy, gx = np.gradient(cv2.GaussianBlur(E, (0, 0), 2) * 220)
    shade = np.clip(1.0 + (-gx * 0.75 - gy * 0.75) * 0.55, 0.5, 1.4)[..., None]
    # rivers mask (for green plains + drawing)
    R = np.zeros((BH, BW), np.uint8)
    for g, rk, nm in zip(riv_g, ranks, names):
        for ln in _lines(g):
            c = list(ln.coords)
            if not any(LON0 - 1 < x < LON1 + 1 and LAT0 - 1 < y < LAT1 + 1 for x, y in c): continue
            wpx = 5 if nm in ('Dnipro', 'Dnepr', 'Danube', 'Volga', 'Pripyat', 'Vistula', 'Don') else max(2, 5 - rk)
            cv2.polylines(R, [np.round(_pts(c) * 4).astype(np.int32).reshape(-1, 1, 2)], False, 255, wpx, cv2.LINE_AA, shift=2)
    near = cv2.GaussianBlur((R > 0).astype(np.float32), (0, 0), 70); near = np.clip(near * 5, 0, 1)[..., None]
    tex = noise(BH // 2, BW // 2, 3, 7, 10); tex = cv2.resize(tex, (BW, BH))[..., None]
    low = np.array([120, 150, 84], np.float32); green = np.array([84, 132, 70], np.float32)
    mid = np.array([140, 128, 96], np.float32); snow = np.array([236, 234, 228], np.float32)
    e = E[..., None]
    col = low * (1 - near) + green * near
    col = col * (1 - np.clip(e * 1.8, 0, 1)) + mid * np.clip(e * 1.8, 0, 1)
    col = col * (1 - np.clip((e - 0.86) * 6, 0, 1)) + snow * np.clip((e - 0.86) * 6, 0, 1)
    col = col * shade * (1 + 0.07 * tex)
    # sea: deep with lighter shelf near coasts
    dist = cv2.distanceTransform((255 - land), cv2.DIST_L2, 5).astype(np.float32)
    shelf = np.exp(-dist / 90.0)[..., None]
    sea = np.array([12, 40, 78], np.float32) * (1 - shelf) + np.array([30, 96, 140], np.float32) * shelf
    sea = sea * (1 + 0.05 * tex)
    out = col * L[..., None] + sea * (1 - L[..., None])
    rv = (R.astype(np.float32) / 255)[..., None] * L[..., None]
    out = out * (1 - rv * 0.85) + np.array([60, 140, 190], np.float32) * rv * 0.85

    # coastline line
    edge = cv2.morphologyEx(land, cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8)).astype(np.float32)[..., None] / 255
    out = out * (1 - edge * 0.35) + np.array([230, 214, 170], np.float32) * edge * 0.35
    img = np.clip(out, 0, 255).astype(np.uint8)
    cv2.imwrite(CACHE, cv2.cvtColor(img, cv2.COLOR_RGB2BGR)); cv2.imwrite(CACHE.replace('.png', '_land.png'), land)
    return img

_B = None
def base():
    global _B
    if _B is None:
        im = cv2.cvtColor(cv2.imread(CACHE), cv2.COLOR_BGR2RGB) if os.path.exists(CACHE) else build_base()
        land = cv2.imread(CACHE.replace('.png', '_land.png'), 0)
        lv, ll = [im], [land]
        for _ in range(3): lv.append(cv2.pyrDown(lv[-1])); ll.append(cv2.pyrDown(ll[-1]))
        _B = dict(lv=lv, land=land, ll=ll)
    return _B

# ---------------- geography of the story ----------------
SITES = {'Chernobyl NPP': (30.099, 51.389), 'Pripyat': (30.05, 51.405), 'Kyiv': (30.52, 50.45), 'Moscow': (37.62, 55.75), 'Minsk': (27.56, 53.90),
         'Forsmark': (18.17, 60.40), 'Stockholm': (18.07, 59.33), 'Chernobyl': (30.22, 51.27), 'Gomel': (30.98, 52.43), 'Warsaw': (21.01, 52.23)}
PLANT = SITES['Chernobyl NPP']
def circle(c, km, n=64):
    return [(c[0] + km / (111.3 * math.cos(math.radians(c[1]))) * math.cos(2 * math.pi * i / n), c[1] + km / 111.3 * math.sin(2 * math.pi * i / n)) for i in range(n)]
# approximate Cs-137 contamination (>37 kBq/m2 core areas, simplified from published 1986 deposition maps)
HOT_A = [(28.5, 51.3), (29.2, 51.9), (30.0, 52.5), (31.0, 52.5), (31.4, 51.9), (31.0, 51.2), (30.4, 50.8), (29.4, 50.9)]
HOT_B = [(29.9, 52.8), (30.6, 53.6), (31.6, 53.8), (32.5, 53.2), (32.2, 52.5), (31.2, 52.6)]
HOT_C = [(35.4, 53.1), (36.3, 54.0), (37.7, 53.9), (37.8, 53.0), (36.6, 52.6)]
HOT_D = [(26.4, 51.3), (27.4, 51.7), (28.3, 51.4), (28.0, 50.9), (27.0, 50.8)]
PLUME = [(30.1, 51.4), (24.5, 55.0), (18.6, 60.0)]
MAPS = {
 'pripyat': dict(v0=(25.0, 52.0, 34), v1=(30.2, 51.0, 3.4), cap='SOVIET UKRAINE', els=[
     ('river', 'Dnipro', 0.0), ('river', 'Dnepr', 0.0), ('river', 'Pripyat', 0.0), ('label', 'UKRAINE', (32.0, 49.3), 0.1, 'country'),
     ('label', 'BELARUS', (28.0, 53.4), 0.15, 'country'), ('site', 'Kyiv', 0.3, 'r'), ('site', 'Pripyat', 0.55, 'l'),
     ('route', [SITES['Kyiv'], SITES['Pripyat']], 0.62, 0.9, 'dist'), ('label', 'about 100 km', (30.75, 50.95), 0.85, 'small'),
     ('label', 'Pripyat River', (29.35, 51.55), 0.7, 'river')]),
 'plant': dict(v0=(30.15, 51.0, 3.6), v1=(30.08, 51.39, 1.8), cap='PRIPYAT  ·  CHERNOBYL PLANT', els=[
     ('river', 'Pripyat', 0.0), ('site', 'Pripyat', 0.1, 'l'), ('site', 'Chernobyl NPP', 0.35, 'r'),
     ('route', [SITES['Pripyat'], SITES['Chernobyl NPP']], 0.5, 0.75, 'dist'), ('label', '3 km', (30.08, 51.375), 0.75, 'small')]),
 'moscow': dict(v0=(31.5, 52.5, 12), v1=(34.0, 53.6, 16), cap='FLOWN TO MOSCOW', els=[
     ('site', 'Chernobyl NPP', 0.0, 'l'), ('site', 'Kyiv', 0.0, 'r'), ('site', 'Moscow', 0.2, 'r'),
     ('arrow', [PLANT, (34.5, 54.5), SITES['Moscow']], 0.15, 0.75), ('label', 'RUSSIA', (36.0, 56.6), 0.3, 'country'), ('label', 'about 700 km', (33.0, 54.6), 0.7, 'small')]),
 'sweden': dict(v0=(28.0, 53.0, 14), v1=(24.5, 56.0, 34), cap='THE CLOUD DRIFTS NORTH-WEST', els=[
     ('river', 'Dnipro', 0.0), ('river', 'Pripyat', 0.0), ('site', 'Chernobyl NPP', 0.0, 'r'), ('plume', PLUME, 0.1, 0.85),
     ('site', 'Forsmark', 0.7, 'l'), ('label', 'SWEDEN', (15.0, 62.0), 0.5, 'country'), ('label', 'Baltic Sea', (19.5, 57.0), 0.4, 'sea'),
     ('label', 'more than 1,000 km', (25.3, 57.6), 0.8, 'small')]),
 'sweden2': dict(v0=(19.5, 59.5, 9), v1=(24.5, 56.0, 34), cap='WHERE WAS IT COMING FROM?', els=[
     ('site', 'Forsmark', 0.0, 'l'), ('site', 'Stockholm', 0.0, 'l'), ('route', [SITES['Forsmark'], (24.5, 55.5), PLANT], 0.2, 0.8, 'dist'),
     ('site', 'Chernobyl NPP', 0.75, 'r'), ('label', 'Baltic Sea', (19.5, 57.0), 0.0, 'sea')]),
 'fallout': dict(v0=(30.0, 52.0, 14), v1=(31.5, 52.6, 16), cap='FALLOUT  ·  1986', els=[
     ('river', 'Dnipro', 0.0), ('river', 'Pripyat', 0.0), ('site', 'Chernobyl NPP', 0.0, 'r'),
     ('area', HOT_A, 0.05, RED, 0.5), ('area', HOT_D, 0.2, RED, 0.38), ('area', HOT_B, 0.3, RED, 0.42), ('area', HOT_C, 0.45, RED, 0.38),
     ('label', 'UKRAINE', (32.6, 50.5), 0.1, 'country'), ('label', 'BELARUS', (27.8, 53.6), 0.2, 'country'), ('label', 'RUSSIA', (35.6, 54.7), 0.35, 'country'),
     ('label', 'main contaminated areas (simplified)', (28.6, 50.3), 0.6, 'small')]),
 'zone': dict(v0=(30.1, 51.3, 4.0), v1=(30.1, 51.35, 2.2), cap='30-KILOMETRE EXCLUSION ZONE', els=[
     ('river', 'Pripyat', 0.0), ('river', 'Dnipro', 0.0), ('area', circle(PLANT, 30), 0.1, RED, 0.3), ('site', 'Chernobyl NPP', 0.0, 'r'), ('site', 'Pripyat', 0.0, 'l'),
     ('site', 'Chernobyl', 0.3, 'r'), ('label', 'about 350,000 people resettled', (30.1, 50.92), 0.55, 'small')]),
 'war': dict(v0=(30.0, 51.6, 6), v1=(30.2, 51.1, 5), cap='FEBRUARY 2022', els=[
     ('river', 'Dnipro', 0.0), ('river', 'Pripyat', 0.0), ('area', circle(PLANT, 30), 0.0, RED, 0.22), ('site', 'Chernobyl NPP', 0.0, 'r'), ('site', 'Kyiv', 0.0, 'r'),
     ('label', 'BELARUS', (29.2, 52.25), 0.0, 'country'), ('label', 'UKRAINE', (31.2, 50.6), 0.0, 'country'),
     ('arrow', [(29.6, 52.2), (29.9, 51.8), (30.05, 51.45)], 0.15, 0.6), ('label', 'Russian troops occupy the site', (31.3, 51.9), 0.55, 'small')]),
}
# ---------------- drawing ----------------
SS = 2  # overlay supersampling
_riv = {}
_bd = []
def border_lines():
    if not _bd:
        g, t = _geoms('ne_10m_admin_0_boundary_lines_land.parquet')
        for gg in g:
            for l in _lines(gg):
                c = list(l.coords)
                if any(LON0 - 1 < x < LON1 + 1 and LAT0 - 1 < y < LAT1 + 1 for x, y in c): _bd.append(c)
    return _bd
def river_lines(name):
    if name not in _riv:
        g, t = _geoms('ne_10m_rivers_lake_centerlines.parquet'); nm = t.column('name').to_pylist()
        _riv[name] = [list(l.coords) for gg, n in zip(g, nm) if n == name for l in _lines(gg)]
    return _riv[name]

def ease(u): u = max(0.0, min(1.0, u)); return u * u * (3 - 2 * u)
def font(p, s): return ImageFont.truetype(p, int(s * SS))

def view_at(m, u):
    e = ease(u); v0, v1 = m['v0'], m['v1']
    # zoom eased in log space so a dolly feels constant
    w = math.exp(math.log(v0[2]) + (math.log(v1[2]) - math.log(v0[2])) * e)
    return v0[0] + (v1[0] - v0[0]) * e, v0[1] + (v1[1] - v0[1]) * e, w

def map_frame(key, u, dur):
    m = MAPS[key]; B = base(); cx, cy, wd = view_at(m, u)
    sc = W / (wd * PPD * KX)                      # screen px per base px
    lvl = 0
    while lvl < 3 and sc * 2 ** (lvl + 1) <= 1.15: lvl += 1
    src = B['lv'][lvl]; f = 2 ** lvl
    bx, by = P(cx, cy)
    s2 = sc * f
    M = np.float32([[s2, 0, W / 2 - bx / f * s2], [0, s2, H / 2 - by / f * s2]])
    img = cv2.warpAffine(src, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT).astype(np.float32)
    landv = cv2.warpAffine(B['ll'][lvl], M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT).astype(np.float32) / 255
    def S(lon, lat):
        x, y = P(lon, lat); return ((x - bx) * sc + W / 2) * SS, ((y - by) * sc + H / 2) * SS
    t = u * dur
    ov = Image.new('RGBA', (W * SS, H * SS), (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    glow = Image.new('RGBA', (W * SS, H * SS), (0, 0, 0, 0)); g = ImageDraw.Draw(glow)
    fills = []
    for ln in border_lines():
        pts = [S(x, y) for x, y in ln]
        d.line(pts, fill=(250, 240, 220, 150), width=int(1.8 * SS), joint='curve')
    def ap(a0, fade=0.5): return max(0.0, min(1.0, (t - a0 * dur) / fade))
    for el in m['els']:
        k = el[0]
        if k == 'river':
            for ln in river_lines(el[1]):
                pts = [S(x, y) for x, y in ln]
                g.line(pts, fill=WATER + (200,), width=int(7 * SS), joint='curve'); d.line(pts, fill=(150, 215, 240, 230), width=int(2.6 * SS), joint='curve')
        elif k == 'line':
            a = ap(el[2]); pts = [S(x, y) for x, y in el[1]]
            d.line(pts, fill=el[3] + (int(220 * a),), width=int(2.6 * SS), joint='curve')
        elif k == 'dry':
            pts_ll = el[1]; a0, a1, dry0 = el[2], el[3], el[4]
            pts = [S(x, y) for x, y in pts_ll]; n = _partial(pts, ease((u - a0) / max(1e-3, a1 - a0)))
            wet = 1 - ease((u - dry0) / 0.2)
            if len(n) > 1:
                g.line(n, fill=WATER + (int(230 * wet),), width=int(12 * SS), joint='curve')
                d.line(n, fill=tuple(int(c1 * wet + c2 * (1 - wet)) for c1, c2 in zip((150, 215, 240), (214, 190, 140))) + (240,), width=int(4 * SS), joint='curve')
            if u > a0: _label(d, 'GHAGGAR-HAKRA', S(*pts_ll[3]), ap(a0 + 0.08), 'riverbig', dy=-34)
        elif k == 'area':
            a = ap(el[2], 0.9); alpha = el[4] if len(el) > 4 else 0.3
            if a > 0: fills.append(([S(x, y) for x, y in _chaikin(el[1])], el[3], a, alpha, el[2]))
        elif k == 'scatter':
            poly, a0, a1, n = el[1], el[2], el[3], el[4]
            for i, (x, y) in enumerate(_scatter(poly, n, key)):
                ti = a0 + (a1 - a0) * i / n
                if u < ti: continue
                aa = min(1, (u - ti) * dur / 0.3); X, Y = S(x, y); r = 3.2 * SS
                d.ellipse([X - r, Y - r, X + r, Y + r], fill=(255, 214, 120, int(220 * aa)))
        elif k == 'route':
            pts = [S(x, y) for x, y in el[1]]; p = ease((u - el[2]) / max(1e-3, el[3] - el[2])); n = _partial(pts, p)
            if len(n) > 1:
                if el[4] == 'rail':
                    d.line(n, fill=(40, 30, 25, 230), width=int(5 * SS)); _dashes(d, n, (240, 230, 210, 240), int(2.6 * SS), 9 * SS)
                elif el[4] == 'dist':
                    _dashes(d, n, CREAM + (240,), int(3 * SS), 14 * SS)
                else:
                    g.line(n, fill=GOLD + (200,), width=int(9 * SS), joint='curve'); _dashes(d, n, (255, 226, 150, 255), int(3.5 * SS), 16 * SS)
                    if 0 < p < 1: _boat(d, n[-1], n[-2])
        elif k == 'arrow':
            pts = [S(x, y) for x, y in _smooth(el[1])]; p = ease((u - el[2]) / max(1e-3, el[3] - el[2])); n = _partial(pts, p)
            if len(n) > 1:
                g.line(n, fill=(255, 190, 90, 160), width=int(14 * SS), joint='curve'); d.line(n, fill=(255, 226, 160, 245), width=int(6 * SS), joint='curve')
                _head(d, n[-1], n[-2], (255, 226, 160, 245))
        elif k == 'plume':
            pts = _smooth(el[1]); p = ease((u - el[2]) / max(1e-3, el[3] - el[2])); m_ = int(p * (len(pts) - 1))
            for i in range(0, m_ + 1):
                X, Y = S(*pts[i]); r = (18 + 70 * i / len(pts)) * SS * min(1.0, W / (wd * PPD * KX) * 0.8 + 0.4)
                g.ellipse([X - r, Y - r * 0.8, X + r, Y + r * 0.8], fill=(240, 80, 50, 110))
            n = [S(x, y) for x, y in pts[:m_ + 1]]
            if len(n) > 1: d.line(n, fill=(255, 150, 110, 220), width=int(5 * SS), joint='curve'); _head(d, n[-1], n[-2], (255, 150, 110, 240), 22)
        elif k == 'net':
            names, a0, a1 = el[1], el[2], el[3]; pts = [S(*SITES[s]) for s in names]; L = len(pts)
            pairs = [(i, j) for i in range(L) for j in range(i + 1, L)]
            for q, (i, j) in enumerate(pairs):
                ti = a0 + (a1 - a0) * q / len(pairs); p = ease((u - ti) / 0.15)
                if p > 0:
                    x0, y0 = pts[i]; x1, y1 = pts[j]
                    d.line([(x0, y0), (x0 + (x1 - x0) * p, y0 + (y1 - y0) * p)], fill=(255, 226, 150, 120), width=int(1.6 * SS))
            for s_, (X, Y) in zip(names, pts): _dot(d, g, X, Y, ap(a0), t - a0 * dur)
    for poly, col, a, alpha, a0 in fills:   # areas below lines: draw onto the frame directly
        _area(img, landv, poly, col, a, alpha, (t - a0 * dur))
    # sites + labels last so they sit on top
    for el in m['els']:
        k = el[0]
        if k == 'site':
            nm, a0, side = el[1], el[2], el[3]; a = ap(a0)
            if a > 0:
                X, Y = S(*SITES[nm]); _dot(d, g, X, Y, a, t - a0 * dur, big=True)
                _label(d, nm.upper() if nm not in ('Lahore', 'Multan') else nm, (X, Y), a, 'site', side=side)
        elif k == 'label':
            a = ap(el[3], 0.6)
            if a > 0: _label(d, el[1], S(*el[2]), a, el[4])
        elif k == 'counter':
            a0, a1 = el[1], el[2]; p = ease((u - a0) / (a1 - a0)); a = ap(a0)
            if a > 0:
                n = int(round(p * 1000)); txt = f'{n:,}' + ('+' if p >= 1 else '');
                fb = font(FB, 64); fs = font(FR, 26); x, y = 110 * SS, (H - 250) * SS
                d.text((x, y), txt, font=fb, fill=CREAM + (int(255 * a),), stroke_width=int(3 * SS), stroke_fill=(10, 8, 6, int(150 * a)))
                d.text((x + 4 * SS, y + 80 * SS), 'known Indus sites', font=fs, fill=(240, 226, 196, int(235 * a)), stroke_width=int(2 * SS), stroke_fill=(10, 8, 6, int(140 * a)))
    gl = cv2.resize(np.asarray(glow), (W // 2, H // 2), interpolation=cv2.INTER_AREA).astype(np.float32)
    gl = cv2.resize(cv2.GaussianBlur(gl, (0, 0), 3), (W, H), interpolation=cv2.INTER_LINEAR)
    img = np.clip(img + gl[..., :3] * (gl[..., 3:4] / 255) * 0.45, 0, 255)   # soft additive glow
    o = cv2.resize(np.asarray(ov), (W, H), interpolation=cv2.INTER_AREA).astype(np.float32); oa = o[..., 3:4] / 255
    img = img * (1 - oa) + o[..., :3] * oa
    _caption(img, m.get('cap'), min(1, t / 0.6) * min(1, (dur - t) / 0.5))
    return img

def _partial(pts, p):
    if p <= 0: return []
    seg = [math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]) for i in range(len(pts) - 1)]
    tot = sum(seg) * min(1, p); out = [pts[0]]; acc = 0
    for i, s in enumerate(seg):
        if acc + s >= tot:
            r = (tot - acc) / s if s else 0; out.append((pts[i][0] + (pts[i + 1][0] - pts[i][0]) * r, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * r)); return out
        acc += s; out.append(pts[i + 1])
    return out

def _chaikin(poly, it=3):
    for _ in range(it):
        q = []
        for i in range(len(poly)):
            a, b = poly[i], poly[(i + 1) % len(poly)]
            q += [(0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]), (0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1])]
        poly = q
    return poly

def _smooth(pts, n=24):
    if len(pts) < 3: return pts
    out = []
    P0, P1, P2 = pts[0], pts[1], pts[2]
    for i in range(n + 1):
        t = i / n; out.append(((1 - t) ** 2 * P0[0] + 2 * (1 - t) * t * P1[0] + t * t * P2[0], (1 - t) ** 2 * P0[1] + 2 * (1 - t) * t * P1[1] + t * t * P2[1]))
    return out

def _dashes(d, pts, col, w, L):
    on, acc = True, 0.0
    for i in range(len(pts) - 1):
        x0, y0 = pts[i]; x1, y1 = pts[i + 1]; s = math.hypot(x1 - x0, y1 - y0); pos = 0.0
        while pos < s:
            step = min(L - acc, s - pos); a = pos / s if s else 0; b = (pos + step) / s if s else 0
            if on: d.line([(x0 + (x1 - x0) * a, y0 + (y1 - y0) * a), (x0 + (x1 - x0) * b, y0 + (y1 - y0) * b)], fill=col, width=w)
            pos += step; acc += step
            if acc >= L - 1e-6: acc = 0; on = not on

def _head(d, p, q, col, s=16):
    ang = math.atan2(p[1] - q[1], p[0] - q[0]); s *= SS
    pts = [(p[0] + math.cos(ang) * s * 0.6, p[1] + math.sin(ang) * s * 0.6), (p[0] + math.cos(ang + 2.5) * s, p[1] + math.sin(ang + 2.5) * s),
           (p[0] + math.cos(ang - 2.5) * s, p[1] + math.sin(ang - 2.5) * s)]
    d.polygon(pts, fill=col)

def _boat(d, p, q):
    x, y = p; s = SS
    d.ellipse([x - 13 * s, y - 13 * s, x + 13 * s, y + 13 * s], fill=(20, 16, 12, 160))
    d.polygon([(x - 8 * s, y + 3 * s), (x + 8 * s, y + 3 * s), (x + 5 * s, y + 7 * s), (x - 5 * s, y + 7 * s)], fill=(255, 226, 150, 255))
    d.polygon([(x - 1 * s, y - 10 * s), (x - 1 * s, y + 2 * s), (x + 7 * s, y + 1 * s)], fill=(255, 244, 220, 255))

def _dot(d, g, X, Y, a, tt, big=False):
    r = (7 if big else 5) * SS
    if tt > 0:
        ph = (tt % 1.6) / 1.6; R = r + ph * 26 * SS
        d.ellipse([X - R, Y - R, X + R, Y + R], outline=GOLD + (int(200 * a * (1 - ph)),), width=int(2 * SS))
    g.ellipse([X - r * 2.4, Y - r * 2.4, X + r * 2.4, Y + r * 2.4], fill=GOLD + (int(160 * a),))
    d.ellipse([X - r - 2 * SS, Y - r - 2 * SS, X + r + 2 * SS, Y + r + 2 * SS], fill=(30, 20, 10, int(220 * a)))
    d.ellipse([X - r, Y - r, X + r, Y + r], fill=(255, 214, 110, int(255 * a)))

STY = {'site': (FB, 30, CREAM), 'country': (FB, 34, (250, 240, 220)), 'region': (FB, 34, (255, 226, 160)), 'sea': (FI, 30, (170, 214, 230)),
       'river': (FI, 26, (175, 222, 242)), 'riverbig': (FB, 30, (175, 222, 242)), 'small': (FI, 26, (250, 238, 214))}
def _label(d, txt, pos, a, sty, side='c', dy=0):
    fp, sz, col = STY[sty]; f = font(fp, sz); X, Y = pos
    sp = {'country': 10, 'region': 6, 'sea': 4}.get(sty, 1)
    if sp > 1: txt = (' ' if sty in ('country',) else '').join(txt) if sty == 'country' else txt
    bb = d.textbbox((0, 0), txt, font=f, stroke_width=0); tw, th = bb[2] - bb[0], bb[3] - bb[1]
    if side == 'r': x, y = X + 20 * SS, Y - th / 2 - bb[1]
    elif side == 'l': x, y = X - 20 * SS - tw, Y - th / 2 - bb[1]
    else: x, y = X - tw / 2, Y - th / 2 - bb[1] + dy * SS
    d.text((x, y), txt, font=f, fill=col + (int(255 * a),), stroke_width=int(3 * SS), stroke_fill=(12, 10, 8, int(170 * a)))

def _area(img, land, poly, col, a, alpha, tt):
    h, w = H // 2, W // 2; land = cv2.resize(land, (w, h), interpolation=cv2.INTER_AREA)
    m = np.zeros((h, w), np.uint8)
    cv2.fillPoly(m, [np.round(np.array(poly) / SS / 2 * 4).astype(np.int32).reshape(-1, 1, 2)], 255, cv2.LINE_AA, shift=2)
    m = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 5)
    # reveal grows out from the centroid
    cy_, cx_ = np.mean([p[1] for p in poly]) / SS / 2, np.mean([p[0] for p in poly]) / SS / 2
    if tt < 1.6:
        R = ease(tt / 1.6) * 700
        yy, xx = np.ogrid[:h, :w]; rv = np.clip((R - np.sqrt((xx - cx_) ** 2 + (yy - cy_) ** 2)) / 60, 0, 1)
    else: rv = 1.0
    e = cv2.morphologyEx((m > 0.5).astype(np.uint8), cv2.MORPH_GRADIENT, np.ones((2, 2), np.uint8)).astype(np.float32)
    k = m * land * rv * a * alpha + cv2.GaussianBlur(e, (0, 0), 0.8) * land * rv * a * 0.6
    k = cv2.resize(np.clip(k, 0, 1), (W, H), interpolation=cv2.INTER_LINEAR)[..., None]
    img[:] = img * (1 - k) + np.array(col, np.float32) * k

_sc = {}
def _scatter(poly, n, key):
    k = (key, n, tuple(poly[0]))
    if k not in _sc:
        import shapely
        pg = shapely.Polygon(poly); rng = np.random.default_rng(len(_sc) + 7); pts = []
        x0, y0, x1, y1 = pg.bounds
        riv = [shapely.LineString(l) for nm in ('Indus', 'Sutlej', 'Chenab', 'Ravi', 'Jhelum', 'Ganges', 'Yamuna') for l in river_lines(nm)]
        rivers = shapely.unary_union(riv) if riv else None
        gh = shapely.LineString(GHAGGAR)
        land = base()['land']
        while len(pts) < n:
            x, y = rng.uniform(x0, x1), rng.uniform(y0, y1); pt = shapely.Point(x, y)
            if not pg.contains(pt): continue
            bx, by = P(x, y)
            if land[min(BH - 1, int(by)), min(BW - 1, int(bx))] < 128: continue
            dd = min(rivers.distance(pt) if rivers is not None else 9, gh.distance(pt))
            if rng.random() < math.exp(-dd / 1.2): pts.append((x, y))
        _sc[k] = pts
    return _sc[k]

_capc = {}
def _caption(img, text, a):
    if not text or a <= 0: return
    if text not in _capc: _capc[text] = _caption_ov(text)
    o, oa = _capc[text]; k = oa * a; img[:] = img * (1 - k) + o * k

def _caption_ov(text, a=1.0):
    from render_real import heading_panel
    ov = Image.new('RGBA', (W, H), (0, 0, 0, 0)); heading_panel(ImageDraw.Draw(ov), text, a, size=36)
    o = np.asarray(ov).astype(np.float32); return o[..., :3], o[..., 3:4] / 255

if __name__ == '__main__':
    import sys, time
    if len(sys.argv) > 1 and sys.argv[1] == 'base':
        t = time.time(); build_base(); print('base', BW, BH, round(time.time() - t), 's')
    else:
        out = sys.argv[1]; keys = sys.argv[2:] or list(MAPS)
        for k in keys:
            for u in [float(x) for x in os.environ.get('US', '0.15,0.95').split(',')]:
                t = time.time(); fr = map_frame(k, u, 5.0)
                cv2.imwrite(f'{out}/map_{k}_{int(u*100)}.jpg', cv2.cvtColor(np.clip(fr, 0, 255).astype(np.uint8), cv2.COLOR_RGB2BGR)); print(k, u, round(time.time() - t, 2))
