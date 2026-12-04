# Animated documentary maps for the realistic Indus video (owner, Dec 2026: "Include map explanation").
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
LON0, LON1, LAT0, LAT1 = 24.0, 92.0, 4.0, 42.0
PPD = 160.0; KX = math.cos(math.radians(27))
BW, BH = int((LON1 - LON0) * PPD * KX), int((LAT1 - LAT0) * PPD)
N = '/usr/share/fonts/truetype/noto/'; FB = N + 'NotoSerif-Bold.ttf'; FR = N + 'NotoSerif-Regular.ttf'
FI = N + 'NotoSerif-Italic.ttf'
GOLD = (232, 182, 72); CREAM = (255, 240, 212); WATER = (110, 190, 226)

def P(lon, lat): return ((lon - LON0) * PPD * KX, (LAT1 - lat) * PPD)

# ---------------- base map ----------------
RANGES = [  # (polyline lon/lat, width deg, height)
 ([(73.5, 35.6), (75, 34.2), (77, 32.6), (79, 31.0), (81, 30.0), (84, 28.6), (87, 27.9), (89, 27.7), (92, 27.6)], 1.6, 1.0),
 ([(78, 34.8), (82, 33.0), (86, 32.0), (91, 31.5)], 4.0, 0.75),
 ([(72.5, 37.0), (74.5, 36.3), (77, 35.6), (79, 35.4)], 1.7, 1.0),
 ([(67, 34.6), (69.5, 35.3), (71.5, 36.1), (73.5, 36.8)], 1.4, 0.85),
 ([(62, 34.0), (65, 34.6), (67.5, 34.4)], 2.4, 0.55),
 ([(70.2, 33.0), (69.9, 31.4), (69.4, 30.2), (68.4, 29.4)], 0.9, 0.45),
 ([(67.5, 28.6), (67.3, 27.0), (67.5, 26.0), (67.2, 25.3)], 0.6, 0.35),
 ([(61, 27.6), (64, 27.2), (66.3, 27.6), (66.6, 29.5)], 2.2, 0.4),
 ([(58, 26.2), (62, 25.9), (65.6, 25.9)], 0.7, 0.28),
 ([(45, 36.2), (47, 34.2), (49, 32.2), (51.5, 30.2), (54, 28.7), (56.8, 27.6)], 2.0, 0.65),
 ([(49, 36.6), (53, 36.1), (56, 36.9), (59, 37.2)], 0.8, 0.6),
 ([(52, 33.0), (55, 32.0), (59, 32.5)], 4.5, 0.28),
 ([(72.7, 24.5), (73.8, 25.8), (75, 27.0), (76.4, 28.3)], 0.55, 0.22),
 ([(74, 22.6), (78, 23.1), (82, 23.6)], 0.8, 0.18),
 ([(73.3, 21.0), (73.6, 18.0), (74.2, 15.0), (75.3, 12.0), (76.9, 9.0)], 0.65, 0.33),
 ([(78, 13.2), (80, 16.0), (83, 18.6), (85, 20.6)], 0.8, 0.2),
 ([(75, 17.0), (79, 17.0)], 4.0, 0.12),
 ([(36, 28.5), (39, 24.0), (42, 18.0), (44, 14.0)], 1.3, 0.42),
 ([(43.5, 15.5), (44.5, 13.5)], 1.5, 0.5),
 ([(56.2, 26.0), (57.5, 23.3), (59.5, 22.5)], 0.6, 0.32),
 ([(33, 27.5), (35, 24.0)], 0.8, 0.22),
 ([(36, 37.6), (40, 38.2), (44, 38.6)], 1.6, 0.6),
 ([(38, 9.0), (39.5, 12.0), (39.5, 14.0)], 2.5, 0.6),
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
            wpx = 9 if nm in ('Indus', 'Ganges', 'Euphrates', 'Tigris', 'Nile') else max(3, 8 - rk)
            cv2.polylines(R, [np.round(_pts(c) * 4).astype(np.int32).reshape(-1, 1, 2)], False, 255, wpx, cv2.LINE_AA, shift=2)
    near = cv2.GaussianBlur((R > 0).astype(np.float32), (0, 0), 70); near = np.clip(near * 5, 0, 1)[..., None]
    tex = noise(BH // 2, BW // 2, 3, 7, 10); tex = cv2.resize(tex, (BW, BH))[..., None]
    low = np.array([198, 168, 118], np.float32); green = np.array([150, 148, 98], np.float32)
    mid = np.array([150, 122, 92], np.float32); snow = np.array([236, 234, 228], np.float32)
    e = E[..., None]
    col = low * (1 - near) + green * near
    col = col * (1 - np.clip(e * 1.8, 0, 1)) + mid * np.clip(e * 1.8, 0, 1)
    col = col * (1 - np.clip((e - 0.86) * 6, 0, 1)) + snow * np.clip((e - 0.86) * 6, 0, 1)
    col = col * shade * (1 + 0.07 * tex)
    # sea: deep with lighter shelf near coasts
    dist = cv2.distanceTransform((255 - land), cv2.DIST_L2, 5).astype(np.float32)
    shelf = np.exp(-dist / 90.0)[..., None]
    sea = np.array([14, 36, 50], np.float32) * (1 - shelf) + np.array([42, 88, 102], np.float32) * shelf
    sea = sea * (1 + 0.05 * tex)
    out = col * L[..., None] + sea * (1 - L[..., None])
    rv = (R.astype(np.float32) / 255)[..., None] * L[..., None]
    out = out * (1 - rv * 0.85) + np.array([70, 130, 150], np.float32) * rv * 0.85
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
SITES = {'Harappa': (72.86, 30.63), 'Mohenjo-daro': (68.14, 27.33), 'Dholavira': (70.21, 23.89), 'Lothal': (72.25, 22.52),
         'Rakhigarhi': (76.11, 29.29), 'Kalibangan': (74.13, 29.47), 'Ganweriwala': (71.93, 28.57), 'Chanhu-daro': (68.32, 26.17),
         'Sutkagan Dor': (61.98, 25.52), 'Shortugai': (69.50, 37.35), 'Banawali': (75.40, 29.60), 'Daimabad': (74.70, 19.51),
         'Ur': (46.10, 30.96), 'Lahore': (74.34, 31.55), 'Multan': (71.47, 30.20)}
INDUS_AREA = [(61.5, 25.0), (63.5, 26.6), (66.3, 29.6), (67.3, 31.6), (69.4, 33.1), (71.5, 34.3), (73.6, 33.9), (75.6, 32.7), (77.6, 31.0),
              (78.4, 29.6), (77.8, 28.0), (75.6, 27.5), (74.3, 26.1), (73.3, 24.4), (73.6, 22.6), (73.2, 20.6), (71.0, 20.0), (68.0, 22.0), (66.5, 24.0), (62.0, 24.5)]
EGYPT = [(29.6, 31.6), (32.4, 31.4), (31.6, 30.0), (31.3, 28.0), (32.2, 26.0), (33.0, 24.0), (32.8, 23.6), (32.3, 24.2), (31.2, 26.5), (30.6, 28.3), (31.0, 29.9)]
MESO = [(38.5, 36.8), (42.5, 37.4), (45.0, 35.5), (46.5, 33.3), (48.6, 31.3), (48.4, 29.8), (46.0, 30.0), (44.0, 31.4), (41.5, 33.5), (39.0, 35.0), (37.8, 36.2)]
DRAVID = [(74.1, 14.9), (74.4, 16.1), (75.0, 17.1), (75.6, 18.3), (77.4, 18.5), (77.9, 19.3), (78.7, 19.9), (80.0, 19.6), (81.2, 18.4), (82.3, 18.9),
          (84.7, 19.2), (87.0, 17.0), (81.0, 7.0), (76.0, 6.5), (72.6, 9.0), (72.4, 14.9)]
BRAHUI = [(65.8, 27.6), (67.4, 27.7), (67.9, 29.0), (67.2, 30.3), (66.0, 30.0), (65.4, 28.8)]
GHAGGAR = [(77.05, 30.75), (76.55, 30.2), (75.75, 29.62), (75.03, 29.53), (74.32, 29.58), (73.6, 29.42), (72.85, 29.19), (72.2, 28.85), (71.55, 28.45), (70.9, 27.9), (70.2, 27.2), (69.6, 26.4), (69.3, 25.4), (69.2, 24.5)]
SEA_ROUTE = [(67.4, 24.0), (66.4, 24.6), (65.0, 24.9), (62.0, 24.9), (59.5, 25.1), (57.6, 25.4), (56.9, 26.2), (56.4, 26.75), (55.2, 26.5), (53.5, 26.7), (52.0, 27.35),
             (51.0, 26.6), (50.7, 26.4), (50.2, 27.4), (49.4, 28.6), (48.8, 29.6), (48.3, 30.2), (47.6, 30.6), (46.9, 30.8), (46.1, 30.96)]
LOTHAL_SEA = [(72.25, 22.52), (72.3, 21.8), (72.1, 21.1), (71.0, 20.5), (69.5, 21.6), (68.6, 22.6), (67.6, 23.6), (67.4, 24.0)]
RAIL = [(74.34, 31.55), (73.7, 31.0), (72.86, 30.63), (72.2, 30.4), (71.47, 30.20)]
SABARMATI = [(73.35, 24.45), (73.0, 23.7), (72.58, 23.03), (72.4, 22.6), (72.33, 22.25)]

# map shots: view0/view1 = (centre lon, centre lat, width in degrees of longitude); elements timed in fractions of the shot (a = appear)
MAPS = {
 'harappa': dict(v0=(71.0, 29.3, 16), v1=(72.9, 30.6, 6.5), cap='HARAPPA  ·  PUNJAB', els=[
     ('river', 'Indus', 0.0), ('label', 'Indus', (70.9, 29.2), 0.1, 'river'), ('label', 'Ravi', (73.6, 31.2), 0.2, 'river'),
     ('route', RAIL, 0.35, 0.85, 'rail'), ('label', 'Railway  ·  1850s', (73.8, 30.45), 0.7, 'small'),
     ('site', 'Harappa', 0.2, 'r')]),
 'mohenjo': dict(v0=(71.5, 29.6, 9), v1=(70.4, 28.9, 12.5), cap='TWO CITIES', els=[
     ('river', 'Indus', 0.0), ('site', 'Harappa', 0.05, 'r'), ('site', 'Mohenjo-daro', 0.35, 'l'),
     ('route', [SITES['Harappa'], SITES['Mohenjo-daro']], 0.35, 0.75, 'dist'), ('label', 'about 400 miles', (71.5, 28.6), 0.7, 'small')]),
 'extent': dict(v0=(70.0, 28.5, 18), v1=(69.5, 29.9, 33), cap='THE INDUS CIVILIZATION  ·  c. 2500 BCE', els=[
     ('river', 'Indus', 0.0), ('area', INDUS_AREA, 0.15, GOLD), ('scatter', INDUS_AREA, 0.1, 0.9, 260),
     ('site', 'Harappa', 0.05, 'r'), ('site', 'Mohenjo-daro', 0.1, 'l'), ('site', 'Shortugai', 0.6, 'r'),
     ('label', 'PAKISTAN', (66.0, 30.3), 0.45, 'country'), ('label', 'INDIA', (77.5, 24.0), 0.55, 'country'), ('label', 'AFGHANISTAN', (65.5, 34.0), 0.65, 'country'),
     ('label', 'ARABIAN SEA', (64.5, 20.0), 0.3, 'sea'), ('counter', 0.2, 0.9)]),
 'compare': dict(v0=(66.0, 27.5, 34), v1=(53.0, 28.0, 58), cap='THE BIGGEST CIVILIZATION OF ITS TIME', els=[
     ('area', INDUS_AREA, 0.0, GOLD, 0.45), ('label', 'INDUS', (69.0, 27.0), 0.05, 'region'),
     ('area', EGYPT, 0.35, (160, 200, 230)), ('label', 'EGYPT', (33.4, 26.6), 0.4, 'region'),
     ('area', MESO, 0.5, (160, 200, 230)), ('label', 'MESOPOTAMIA', (43.0, 35.6), 0.55, 'region')]),
 'same': dict(v0=(70.0, 27.0, 17), v1=(70.2, 26.8, 20), cap='ONE SYSTEM, HUNDREDS OF MILES APART', els=[
     ('river', 'Indus', 0.0), ('area', INDUS_AREA, 0.0, GOLD, 0.16),
     ('net', ['Harappa', 'Mohenjo-daro', 'Dholavira', 'Lothal', 'Rakhigarhi', 'Kalibangan', 'Ganweriwala', 'Chanhu-daro'], 0.1, 0.7),
     ('label', 'Same bricks  ·  Same weights', (70.4, 21.6), 0.65, 'region')]),
 'trade': dict(v0=(64.5, 25.5, 22), v1=(57.0, 26.5, 32), cap='SEA TRADE  ·  c. 2300 BCE', els=[
     ('river', 'Indus', 0.0), ('label', 'MELUHHA', (69.6, 27.6), 0.05, 'region'), ('route', LOTHAL_SEA + SEA_ROUTE[1:], 0.15, 0.85, 'sea'),
     ('label', 'MAGAN', (57.2, 22.3), 0.5, 'region'), ('label', 'DILMUN', (50.2, 25.3), 0.68, 'region'),
     ('label', 'MESOPOTAMIA', (44.2, 32.8), 0.78, 'region'), ('site', 'Ur', 0.82, 'l'),
     ('label', 'ARABIAN SEA', (63.0, 20.5), 0.2, 'sea'), ('label', 'Persian Gulf', (52.2, 27.5), 0.6, 'sea'), ('label', 'modern Iraq', (43.5, 31.6), 0.85, 'small')]),
 'dholavira': dict(v0=(70.0, 26.0, 16), v1=(70.4, 23.8, 6), cap='GUJARAT, INDIA', els=[
     ('river', 'Indus', 0.0), ('site', 'Mohenjo-daro', 0.0, 'l'), ('site', 'Dholavira', 0.3, 'r'), ('label', 'Rann of Kutch', (69.4, 24.3), 0.55, 'sea')]),
 'lothal': dict(v0=(70.5, 23.4, 9), v1=(72.0, 22.6, 4.2), cap='GUJARAT, INDIA', els=[
     ('site', 'Dholavira', 0.0, 'r'), ('line', SABARMATI, 0.1, WATER), ('label', 'Sabarmati', (72.9, 23.5), 0.3, 'river'),
     ('site', 'Lothal', 0.3, 'l'), ('label', 'Gulf of Khambhat', (72.4, 21.3), 0.5, 'sea')]),
 'dravidian': dict(v0=(72.0, 24.0, 30), v1=(73.0, 22.0, 34), cap='DRAVIDIAN LANGUAGES TODAY', els=[
     ('area', INDUS_AREA, 0.0, GOLD, 0.14), ('label', 'Indus region', (69.0, 27.6), 0.0, 'small'),
     ('area', DRAVID, 0.2, (220, 120, 80)), ('label', 'Tamil, Telugu, Kannada, Malayalam', (78.0, 12.6), 0.35, 'small'),
     ('area', BRAHUI, 0.55, (220, 120, 80)), ('label', 'Brahui', (64.9, 28.3), 0.6, 'small')]),
 'east': dict(v0=(71.0, 27.5, 16), v1=(74.0, 27.5, 20), cap='AFTER c. 1900 BCE', els=[
     ('river', 'Indus', 0.0), ('river', 'Ganges', 0.0), ('area', INDUS_AREA, 0.0, GOLD, 0.12), ('site', 'Mohenjo-daro', 0.0, 'l'), ('site', 'Harappa', 0.0, 'r'),
     ('arrow', [(72.5, 29.5), (75.5, 29.8), (78.5, 29.2)], 0.15, 0.6), ('arrow', [(69.5, 27.5), (72.5, 28.4), (76.0, 28.6)], 0.25, 0.7),
     ('scatter', [(76.0, 28.0), (80.0, 28.5), (79.5, 30.5), (76.5, 31.0)], 0.5, 0.95, 40), ('label', 'small villages', (78.3, 27.4), 0.6, 'small')]),
 'ghaggar': dict(v0=(73.3, 28.8, 14), v1=(73.6, 28.5, 12), cap='GHAGGAR-HAKRA RIVER', els=[
     ('river', 'Indus', 0.0), ('river', 'Sutlej', 0.0), ('river', 'Yamuna', 0.0), ('dry', GHAGGAR, 0.05, 0.4, 0.75),
     ('site', 'Rakhigarhi', 0.2, 'r'), ('site', 'Kalibangan', 0.25, 'r'), ('site', 'Ganweriwala', 0.3, 'r'),
     ('label', 'Saraswati?', (71.3, 27.75), 0.45, 'river')]),
 'spread': dict(v0=(73.0, 25.0, 22), v1=(74.0, 24.0, 24), cap='A SLOW FADE', els=[
     ('area', INDUS_AREA, 0.0, GOLD, 0.12), ('arrow', [(73.0, 29.5), (76.5, 29.5), (80.0, 28.5)], 0.1, 0.55), ('arrow', [(69.5, 26.0), (70.5, 23.5), (71.0, 21.8)], 0.2, 0.65),
     ('arrow', [(72.5, 23.2), (73.8, 21.0), (74.6, 19.7)], 0.3, 0.75), ('label', 'east', (80.0, 27.6), 0.55, 'small'), ('label', 'south', (75.2, 19.0), 0.75, 'small'),
     ('scatter', [(76.0, 28.0), (80.0, 28.0), (80.0, 30.5), (76.5, 31.0)], 0.45, 0.95, 30), ('scatter', [(69.5, 21.0), (72.5, 21.5), (75.5, 19.5), (73.5, 19.0), (70.5, 20.5)], 0.6, 0.95, 26)]),
 'today': dict(v0=(71.0, 26.6, 23), v1=(71.6, 26.4, 21), cap='INDUS SITES TODAY', els=[
     ('river', 'Indus', 0.0), ('label', 'PAKISTAN', (66.8, 29.8), 0.0, 'country'), ('label', 'INDIA', (76.5, 25.5), 0.0, 'country'),
     ('site', 'Mohenjo-daro', 0.05, 'l'), ('site', 'Harappa', 0.15, 'r'), ('site', 'Dholavira', 0.3, 'l'), ('site', 'Lothal', 0.4, 'r'), ('site', 'Rakhigarhi', 0.5, 'r')]),
}

# ---------------- drawing ----------------
SS = 2  # overlay supersampling
_riv = {}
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
            if a > 0: fills.append(([S(x, y) for x, y in el[1]], el[3], a, alpha, el[2]))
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
    m = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 1.5)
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
    ov = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    f = ImageFont.truetype(FB, 34); tw = d.textlength(text, font=f)
    for i in range(16): d.rectangle([40, 44, 120 + tw + 140 - i * 9, 134], fill=(8, 8, 10, int(9 * a)))
    d.rectangle([70, 64, 77, 112], fill=(201, 154, 46, int(255 * a)))
    d.text((96, 66), text, font=f, fill=(255, 240, 210, int(245 * a)), stroke_width=2, stroke_fill=(10, 8, 6, int(140 * a)))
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
