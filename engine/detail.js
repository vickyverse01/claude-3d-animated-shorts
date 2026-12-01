// detail.js — the detail kit every film uses (2026-12-01 quality pass: "clearer videos, more detail in every background and character").
// One import gives a film:
//   • procedural surface textures (wood planks, tiles, plaster, wallpaper, brick, concrete, asphalt, grass, carpet, metal) with bump,
//   • a furnished room shell (baseboards, crown moulding, wainscot, outlets, door, windows with a lit view, ceiling fixtures),
//   • ~40 props built from primitives (shelves full of books, plants, frames, posters, lamps, boxes, desk clutter, outdoor street kit),
//   • city facades and skylines with lit windows, trees, grass, dust motes and light shafts,
//   • character dressing (hair styles with strands, fabric weave + seams on clothes, lapels, pockets, pens, badges, cuffs, watches),
//   • hq(): the sharper render defaults (4096 shadows, 2048 faces, max anisotropy, sharpen pass).
// Everything is CC0-free-of-assets: no downloads, so it works on any machine. See SKILL.md §3b for the density rules.
//
//   import { makeDetail } from './detail.js';
//   const D = makeDetail({ scene, renderer, SR });
//   D.hq({ key, post });
//   const R = D.room({ w: 8, d: 6, h: 3.2, wall: 'wallpaper', wallCol: '#5f7a6a', floor: 'wood', windows: [{ x: 1.5, view: 'citynight' }] });
//   D.bookshelf(R.g, -3.2, R.back + 0.25, 0);  D.plant(R.g, 3.4, R.back + 0.4, 1.1);  D.dressChar(c, { hair: { style: 'side', col: '#2a1d16' }, lapels: true, pocket: true, watch: true });
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function makeDetail({ scene, renderer, SR, seed = 11 }) {
  const ANISO = renderer ? renderer.capabilities.getMaxAnisotropy() : 8;
  let S = seed; const rnd = () => (S = (S * 16807) % 2147483647) / 2147483647; const rr = (a, b) => a + (b - a) * rnd(); const pick = a => a[Math.floor(rnd() * a.length)];
  const col = (c) => new THREE.Color(c);
  const shade = (c, k) => { const o = col(c); o.offsetHSL(rr(-0.012, 0.012), rr(-0.04, 0.04), k); return '#' + o.getHexString(); };
  const mul = (c, k) => '#' + col(c).multiplyScalar(k).getHexString();

  // ---------- canvas texture helpers ----------
  const CACHE = {};
  function ctex(key, w, h, draw, rep = [1, 1], srgb = true) {
    if (!CACHE[key]) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); CACHE[key] = cv; }
    const t = new THREE.CanvasTexture(CACHE[key]); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = ANISO; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }
  const speck = (g, w, h, n, c, a, s = 2) => { g.fillStyle = c; for (let i = 0; i < n; i++) { g.globalAlpha = a * rr(0.3, 1); g.fillRect(rnd() * w, rnd() * h, rr(0.6, s), rr(0.6, s)); } g.globalAlpha = 1; };
  const blotch = (g, w, h, n, c, a, rmax) => { for (let i = 0; i < n; i++) { const x = rnd() * w, y = rnd() * h, r = rr(rmax * 0.3, rmax); const gr = g.createRadialGradient(x, y, 0, x, y, r); const cc = col(c); const rgba = (al) => `rgba(${cc.r * 255 | 0},${cc.g * 255 | 0},${cc.b * 255 | 0},${al})`; gr.addColorStop(0, rgba(a * rr(0.4, 1))); gr.addColorStop(1, rgba(0)); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); } };
  const grime = (g, w, h, a = 0.22) => { const gr = g.createLinearGradient(0, h, 0, h * 0.72); gr.addColorStop(0, `rgba(30,20,12,${a})`); gr.addColorStop(1, 'rgba(30,20,12,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); };
  const crack = (g, x, y, len, a = 0.35) => { g.strokeStyle = `rgba(20,16,12,${a})`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); let ang = rr(0, 6.28); for (let i = 0; i < len; i++) { ang += rr(-0.6, 0.6); x += Math.cos(ang) * 6; y += Math.sin(ang) * 6; g.lineTo(x, y); } g.stroke(); };

  // ---------- surfaces: T.kind(colour) → draw fn; surf(kind, colour, rx, ry) → material ----------
  const T = {
    wood: (c) => (g, w, h) => { const rows = 8, ph = h / rows; for (let r = 0; r < rows; r++) { let x = -rr(0, w); while (x < w) { const L = rr(w * 0.35, w * 0.8); g.fillStyle = shade(c, rr(-0.06, 0.05)); g.fillRect(x, r * ph, L, ph);
          for (let k = 0; k < 9; k++) { g.strokeStyle = `rgba(40,22,10,${rr(0.06, 0.16)})`; g.lineWidth = rr(0.6, 1.6); g.beginPath(); const y0 = r * ph + rr(3, ph - 3), f = rr(0.01, 0.03), A = rr(0.6, 2.2); for (let xx = x; xx < x + L; xx += 6) g.lineTo(xx, y0 + Math.sin(xx * f + k) * A); g.stroke(); }
          if (rnd() < 0.25) { g.fillStyle = 'rgba(50,28,12,0.35)'; g.beginPath(); g.ellipse(x + rr(20, L - 20), r * ph + ph / 2, rr(4, 9), rr(2, 4), 0, 0, 7); g.fill(); }
          g.fillStyle = 'rgba(20,10,4,0.55)'; g.fillRect(x, r * ph, 2, ph); x += L; } g.fillStyle = 'rgba(20,10,4,0.6)'; g.fillRect(0, r * ph, w, 2); g.fillStyle = 'rgba(255,240,220,0.08)'; g.fillRect(0, r * ph + 2, w, 1.5); } speck(g, w, h, 3000, '#1a0e06', 0.08); },
    tiles: (c, c2) => (g, w, h) => { const n = 8, s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = shade(c2 && (i + j) % 2 ? c2 : c, rr(-0.035, 0.03)); g.fillRect(i * s, j * s, s, s); g.fillStyle = 'rgba(255,255,255,0.07)'; g.fillRect(i * s + 3, j * s + 3, s - 6, 3); }
      g.strokeStyle = 'rgba(40,34,28,0.55)'; g.lineWidth = 3; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); } blotch(g, w, h, 18, '#3a2a1a', 0.08, 70); speck(g, w, h, 2500, '#222', 0.08); },
    plaster: (c) => (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); blotch(g, w, h, 70, '#ffffff', 0.05, 90); blotch(g, w, h, 70, '#000000', 0.05, 90); speck(g, w, h, 9000, '#000', 0.05, 1.6); speck(g, w, h, 4000, '#fff', 0.05, 1.6); grime(g, w, h); },
    wallpaper: (c, c2) => (g, w, h) => { T.plaster(c)(g, w, h); const st = w / 8; for (let i = 0; i < 8; i++) { g.fillStyle = `rgba(255,255,255,${i % 2 ? 0.06 : 0})`; g.fillRect(i * st, 0, st, h); }
      g.fillStyle = c2 || mul(c, 0.78); for (let i = 0; i < 8; i++) for (let j = 0; j < 10; j++) { const x = i * st + st / 2, y = j * h / 10 + (i % 2) * h / 20; g.globalAlpha = 0.45; g.beginPath(); g.moveTo(x, y - 9); g.lineTo(x + 6, y); g.lineTo(x, y + 9); g.lineTo(x - 6, y); g.fill(); } g.globalAlpha = 1; grime(g, w, h, 0.18); },
    brick: (c) => (g, w, h) => { g.fillStyle = '#8f877c'; g.fillRect(0, 0, w, h); const bw = w / 6, bh = h / 16; for (let r = 0; r < 16; r++) for (let i = -1; i < 7; i++) { const x = i * bw + (r % 2) * bw / 2; g.fillStyle = shade(c, rr(-0.09, 0.06)); g.fillRect(x + 2, r * bh + 2, bw - 4, bh - 4); g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(x + 2, r * bh + 2, bw - 4, 2); }
      speck(g, w, h, 6000, '#000', 0.12); blotch(g, w, h, 20, '#000', 0.08, 80); grime(g, w, h, 0.25); },
    concrete: (c) => (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); blotch(g, w, h, 60, '#000', 0.06, 80); blotch(g, w, h, 40, '#fff', 0.05, 60); speck(g, w, h, 12000, '#000', 0.08, 1.8); for (let i = 0; i < 4; i++) crack(g, rnd() * w, rnd() * h, 14); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2); },
    asphalt: (c = '#3a3b3e') => (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); speck(g, w, h, 20000, '#000', 0.25, 2); speck(g, w, h, 9000, '#aaa', 0.12, 1.6); blotch(g, w, h, 14, '#000', 0.12, 90); for (let i = 0; i < 5; i++) crack(g, rnd() * w, rnd() * h, 20, 0.5); },
    grass: (c = '#4f7a34') => (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); blotch(g, w, h, 40, '#2a4a18', 0.2, 60); blotch(g, w, h, 30, '#9aa44a', 0.12, 50); g.lineWidth = 1.4; for (let i = 0; i < 9000; i++) { const x = rnd() * w, y = rnd() * h; g.strokeStyle = shade(c, rr(-0.12, 0.12)); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr(-2, 2), y - rr(3, 8)); g.stroke(); } },
    carpet: (c) => (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); speck(g, w, h, 30000, '#000', 0.12, 1.5); speck(g, w, h, 15000, '#fff', 0.08, 1.5); blotch(g, w, h, 20, '#000', 0.06, 70); },
    metal: (c) => (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 1) { g.fillStyle = `rgba(${rnd() < 0.5 ? '255,255,255' : '0,0,0'},${rr(0.01, 0.05)})`; g.fillRect(0, y, w, 1); } blotch(g, w, h, 10, '#000', 0.08, 60); },
    fabric: (c) => (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 3) { g.fillStyle = `rgba(0,0,0,${x % 6 ? 0.05 : 0.09})`; g.fillRect(x, 0, 1, h); } for (let y = 0; y < h; y += 3) { g.fillStyle = `rgba(255,255,255,${y % 6 ? 0.03 : 0.06})`; g.fillRect(0, y, w, 1); } speck(g, w, h, 2000, '#000', 0.06); },
  };
  function surf(kind, c, rx = 1, ry = 1, o = {}) { const key = kind + c + (o.c2 || ''); const map = ctex(key, 512, 512, T[kind](c, o.c2), [rx, ry]);
    const rough = { wood: 0.55, tiles: 0.35, plaster: 0.92, wallpaper: 0.9, brick: 0.95, concrete: 0.9, asphalt: 0.95, grass: 1, carpet: 1, metal: 0.4, fabric: 1 }[kind];
    return new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: o.bump ?? 1.2, roughness: o.r ?? rough, metalness: kind === 'metal' ? 0.6 : 0, side: o.side || THREE.FrontSide }); }
  const std = (c, r = 0.8, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const glow = (c, k = 1) => new THREE.MeshBasicMaterial({ color: col(c).multiplyScalar(k), fog: false, toneMapped: false });
  const add = (parent, m, x = 0, y = 0, z = 0, ry = 0) => { m.position.set(x, y, z); m.rotation.y = ry; m.traverse(o => { if (o.isMesh) { o.castShadow = o.userData.noCast ? false : true; o.receiveShadow = true; } }); parent.add(m); return m; };

  // ---------- batch: many small coloured primitives → one draw call (books, leaves, clutter) ----------
  function batch(mat = {}) { const parts = [];
    const api = { add(geo, c, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) { const g = geo.index ? geo.toNonIndexed() : geo.clone();   /* mixed indexed + polyhedron geometries merge only when all are non-indexed */ const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)); g.applyMatrix4(m);
        const cc = col(c), n = g.attributes.position.count, ca = new Float32Array(n * 3); for (let i = 0; i < n; i++) { ca[i * 3] = cc.r; ca[i * 3 + 1] = cc.g; ca[i * 3 + 2] = cc.b; } g.setAttribute('color', new THREE.BufferAttribute(ca, 3)); parts.push(g); return api; },
      box(w, h, d, c, x, y, z, ry = 0, rz = 0, rx = 0) { return api.add(new THREE.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz); },
      mesh() { const g = mergeGeometries(parts, false); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: mat.r ?? 0.75, metalness: mat.m ?? 0 })); m.castShadow = m.receiveShadow = true; return m; } };
    return api; }
  const BOOKC = ['#7a2a22', '#2f4a6a', '#3e5a34', '#b08a3a', '#5a3a5a', '#1f2a36', '#a8572c', '#d8cfb8', '#6a1e2a', '#2a5a5a', '#c4a35a', '#4a4a52'];
  function books(b, x0, x1, y, z, depth = 0.22, lean = true) { let x = x0; while (x < x1 - 0.03) { if (rnd() < 0.08) { x += rr(0.04, 0.12); continue; } const t = rr(0.025, 0.055), hh = rr(0.17, 0.29), c = pick(BOOKC);
      if (lean && rnd() < 0.07 && x + hh < x1) { b.box(hh, t, depth * rr(0.8, 1), c, x + hh / 2, y + t / 2, z); x += hh + 0.01; continue; }
      b.box(t, hh, depth * rr(0.8, 1), c, x + t / 2, y + hh / 2, z); b.box(t * 1.02, 0.012, depth * 0.82, mul(c, 1.5), x + t / 2, y + hh * 0.8, z + 0.004); x += t + 0.002; } }

  // ---------- props (each takes parent, x, z, ry [, opts]) ----------
  const P = {};
  P.bookshelf = (parent, x, z, ry = 0, o = {}) => { const w = o.w || 1.2, h = o.h || 2.0, d = o.d || 0.34, n = o.shelves || 5, wood = o.wood || '#5a3a24', g = new THREE.Group(), b = batch();
    b.box(w, h, 0.02, mul(wood, 0.7), 0, h / 2, -d / 2 + 0.01); for (const sx of [-1, 1]) b.box(0.03, h, d, wood, sx * (w / 2 - 0.015), h / 2, 0); for (let i = 0; i <= n; i++) b.box(w, 0.03, d, wood, 0, 0.06 + i * (h - 0.09) / n, 0);
    b.box(w + 0.04, 0.05, d + 0.03, mul(wood, 0.85), 0, h, 0.005);
    for (let i = 0; i < n; i++) { const y = 0.075 + i * (h - 0.09) / n; if (o.objects !== false && rnd() < 0.35) { books(b, -w / 2 + 0.04, rr(-0.1, 0.25), y, 0, d * 0.75); const cx = rr(0.3, w / 2 - 0.12); if (rnd() < 0.5) b.add(new THREE.CylinderGeometry(0.05, 0.04, 0.14, 12), pick(['#d8d0c0', '#3a6a8a', '#a8402a']), cx, y + 0.07, 0); else b.add(new THREE.SphereGeometry(0.06, 12, 8), pick(['#c4a35a', '#8a8a92']), cx, y + 0.06, 0); }
      else books(b, -w / 2 + 0.04, w / 2 - 0.04, y, 0, d * 0.75); }
    g.add(b.mesh()); return add(parent, g, x, 0, z, ry); };
  P.plant = (parent, x, z, h = 1.0, o = {}) => { const g = new THREE.Group(), b = batch({ r: 0.7 }), pr = h * 0.17, potC = o.pot || pick(['#b0623a', '#e8e2d4', '#3a4a5a', '#c9a46a']);
    b.add(new THREE.CylinderGeometry(pr, pr * 0.78, pr * 1.6, 20), potC, 0, pr * 0.8, 0).add(new THREE.CylinderGeometry(pr * 1.06, pr * 1.06, pr * 0.22, 20), mul(potC, 0.9), 0, pr * 1.55, 0).add(new THREE.CylinderGeometry(pr * 0.95, pr * 0.95, 0.02, 16), '#3a2618', 0, pr * 1.5, 0);
    const greens = ['#2f6a2a', '#3e7f32', '#4f8f3a', '#2a5a2a', '#5f9a44']; const N = o.leaves || 26;
    for (let i = 0; i < N; i++) { const a = rnd() * 6.283, el = rr(0.25, 1.2), L = rr(h * 0.28, h * 0.5), yy = pr * 1.5 + Math.sin(el) * L * 0.9 + h * 0.15;
      b.add(new THREE.SphereGeometry(0.5, 10, 6), pick(greens), Math.cos(a) * Math.cos(el) * L * 0.55, yy, Math.sin(a) * Math.cos(el) * L * 0.55, rr(-0.5, 0.5), -a, Math.PI / 2 - el, L * 0.16, L * 0.5, L * 0.05); }
    g.add(b.mesh()); return add(parent, g, x, o.y || 0, z, 0); };
  function artTex(kind, w = 256, h = 320) { return ctex('art' + kind + rnd(), w, h, (g) => {
    if (kind === 'landscape') { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, pick(['#f2b36a', '#8ab4e0', '#e88a6a'])); s.addColorStop(1, '#f8e8c8'); g.fillStyle = s; g.fillRect(0, 0, w, h); for (let k = 0; k < 3; k++) { g.fillStyle = ['#5a6a8a', '#3a5a4a', '#2a3a2a'][k]; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 16) g.lineTo(x, h * (0.5 + k * 0.13) - Math.sin(x * 0.03 + k * 2) * 18 - rnd() * 8); g.lineTo(w, h); g.fill(); } g.fillStyle = '#fff6dc'; g.beginPath(); g.arc(w * 0.7, h * 0.28, 18, 0, 7); g.fill(); }
    else if (kind === 'portrait') { g.fillStyle = pick(['#5a4a3a', '#2a3a4a', '#6a3a2a']); g.fillRect(0, 0, w, h); g.fillStyle = '#1a1412'; g.beginPath(); g.ellipse(w / 2, h * 0.42, w * 0.2, h * 0.17, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(w / 2, h * 0.95, w * 0.38, h * 0.32, 0, 0, 7); g.fill(); }
    else { g.fillStyle = '#efe6d2'; g.fillRect(0, 0, w, h); for (let k = 0; k < 7; k++) { g.fillStyle = pick(['#c4402a', '#2a5a8a', '#e8b83a', '#1a1a1a', '#3a7a5a']); g.globalAlpha = 0.85; if (rnd() < 0.5) g.fillRect(rnd() * w * 0.7, rnd() * h * 0.7, rr(30, 110), rr(30, 110)); else { g.beginPath(); g.arc(rnd() * w, rnd() * h, rr(15, 55), 0, 7); g.fill(); } } g.globalAlpha = 1; }
    speck(g, w, h, 1500, '#000', 0.06); }); }
  P.frame = (parent, x, y, z, ry = 0, o = {}) => { const w = o.w || 0.5, h = o.h || 0.62, g = new THREE.Group(), fc = o.col || pick(['#2a1d14', '#c9a24a', '#1a1a1a', '#e8e2d4']);
    const fr = new THREE.Mesh(new THREE.BoxGeometry(w + 0.07, h + 0.07, 0.035), std(fc, 0.5, fc === '#c9a24a' ? 0.6 : 0)); g.add(fr);
    const mat = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std('#f4efe4', 0.9)); mat.position.z = 0.019; g.add(mat);
    const art = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.8, h * 0.8), new THREE.MeshStandardMaterial({ map: o.tex || artTex(o.art || pick(['landscape', 'abstract', 'portrait'])), roughness: 0.6 })); art.position.z = 0.02; g.add(art);
    fr.userData.noCast = true; return add(parent, g, x, y, z, ry); };
  P.poster = (parent, x, y, z, ry = 0, o = {}) => { const w = o.w || 0.6, h = o.h || 0.85, c1 = o.c1 || pick(['#c4402a', '#2a4a7a', '#e8a83a', '#3a6a4a']), c2 = o.c2 || '#f4ead2';
    const tex = ctex('poster' + (o.title || '') + c1, 300, 420, (g, W, H) => { g.fillStyle = c1; g.fillRect(0, 0, W, H); g.fillStyle = c2; g.beginPath(); g.arc(W / 2, H * 0.48, W * 0.28, 0, 7); g.fill(); g.fillStyle = mul(c1, 0.6); g.fillRect(0, H * 0.7, W, H * 0.3);
      g.fillStyle = c2; g.font = `bold ${o.size || 48}px Anton, Impact, sans-serif`; g.textAlign = 'center'; g.fillText(o.title || pick(['VISIT', 'JAZZ NIGHT', 'SALE', 'OPEN', 'CIRCUS']), W / 2, H * 0.16); g.font = '20px sans-serif'; g.fillText(o.sub || 'EVERY FRIDAY · 8 PM', W / 2, H * 0.84);
      g.globalAlpha = 0.12; g.fillStyle = '#000'; g.fillRect(0, 0, W, 6); g.fillRect(W - 8, 0, 8, H); g.globalAlpha = 1; speck(g, W, H, 2000, '#000', 0.08); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 })); m.rotation.z = o.tilt ?? rr(-0.03, 0.03);
    const g = new THREE.Group(); g.add(m); for (const [px, py] of [[-1, 1], [1, 1]]) { const pin = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), std('#c4302a', 0.4)); pin.position.set(px * w * 0.44, py * h * 0.46, 0.01); g.add(pin); } return add(parent, g, x, y, z + 0.005, ry); };
  P.clock = (parent, x, y, z, ry = 0, o = {}) => { const r = o.r || 0.18, hh = o.h ?? 10, mm = o.m ?? 10; const tex = ctex('clock' + hh + mm, 256, 256, (g) => { g.fillStyle = '#f6f1e4'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#222'; g.lineCap = 'round';
      for (let i = 0; i < 60; i++) { const a = i / 60 * 6.283, L = i % 5 ? 6 : 16; g.lineWidth = i % 5 ? 2 : 6; g.beginPath(); g.moveTo(128 + Math.sin(a) * (118 - L), 128 - Math.cos(a) * (118 - L)); g.lineTo(128 + Math.sin(a) * 118, 128 - Math.cos(a) * 118); g.stroke(); }
      const hand = (a, l, w2, c = '#222') => { g.strokeStyle = c; g.lineWidth = w2; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(a) * l, 128 - Math.cos(a) * l); g.stroke(); }; hand((hh + mm / 60) / 12 * 6.283, 62, 10); hand(mm / 60 * 6.283, 94, 6); hand(0.7, 100, 2, '#c4302a'); g.fillStyle = '#222'; g.beginPath(); g.arc(128, 128, 8, 0, 7); g.fill(); });
    const g = new THREE.Group(); const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.1, r * 1.1, 0.05, 32), std(o.col || '#2a2a2e', 0.4, 0.5)); rim.rotation.x = Math.PI / 2; g.add(rim);
    const f = new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 })); f.position.z = 0.026; g.add(f); return add(parent, g, x, y, z, ry); };
  P.lamp = (parent, x, z, o = {}) => { const g = new THREE.Group(), y0 = o.y || 0, kind = o.kind || 'desk', shadeC = o.shade || '#e8dcc0', lightC = o.light || '#ffd9a0';
    const H = kind === 'floor' ? 1.55 : 0.42, base = std('#2a2622', 0.4, 0.6);
    const b1 = new THREE.Mesh(new THREE.CylinderGeometry(kind === 'floor' ? 0.16 : 0.08, kind === 'floor' ? 0.18 : 0.09, 0.03, 20), base); b1.position.y = 0.015; g.add(b1);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, H, 8), base); st.position.y = H / 2; g.add(st);
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(kind === 'floor' ? 0.16 : 0.09, kind === 'floor' ? 0.26 : 0.15, kind === 'floor' ? 0.3 : 0.17, 24, 1, true), new THREE.MeshStandardMaterial({ color: shadeC, roughness: 0.9, side: THREE.DoubleSide, emissive: col(lightC), emissiveIntensity: 0.55 })); sh.position.y = H; g.add(sh);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), glow(lightC, 2.5)); bulb.position.y = H - 0.03; g.add(bulb);
    if (o.on !== false) { const L = new THREE.PointLight(lightC, o.power ?? (kind === 'floor' ? 6 : 2.2), o.dist ?? (kind === 'floor' ? 7 : 3.5), 1.6); L.position.y = H - 0.08; g.add(L); g.userData.light = L; }
    return add(parent, g, x, y0, z, 0); };
  P.ceilingLight = (parent, x, y, z, o = {}) => { const g = new THREE.Group(), lc = o.light || '#fff1d6';
    if (o.kind === 'panel') { const p = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.04, 0.3), glow(lc, 1.6)); g.add(p); const fr = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.03, 0.36), std('#d8d4cc')); fr.position.y = 0.02; g.add(fr); }
    else { const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, o.drop ?? 0.5, 6), std('#1a1a1a')); cord.position.y = -(o.drop ?? 0.5) / 2; g.add(cord);
      const sh = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.2, 24, 1, true), new THREE.MeshStandardMaterial({ color: o.shade || '#2f4a3a', roughness: 0.5, metalness: 0.3, side: THREE.DoubleSide })); sh.position.y = -(o.drop ?? 0.5) - 0.08; g.add(sh);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), glow(lc, 3)); bulb.position.y = -(o.drop ?? 0.5) - 0.15; g.add(bulb); }
    if (o.on !== false) { const L = new THREE.PointLight(lc, o.power ?? 8, o.dist ?? 9, 1.4); L.position.y = -(o.drop ?? 0.5) - 0.3; g.add(L); g.userData.light = L; }
    g.traverse(m => { if (m.isMesh) m.userData.noCast = true; }); return add(parent, g, x, y, z, 0); };
  P.boxes = (parent, x, z, ry = 0, o = {}) => { const g = new THREE.Group(), b = batch({ r: 0.9 }); let y = 0; const n = o.n || 3;
    for (let i = 0; i < n; i++) { const w = rr(0.35, 0.55), h = rr(0.25, 0.4), d = rr(0.3, 0.45), c = shade('#b48a58', rr(-0.06, 0.04)), ox = rr(-0.05, 0.05), r2 = rr(-0.25, 0.25);
      b.box(w, h, d, c, ox, y + h / 2, 0, r2); b.box(w * 1.002, 0.012, 0.06, '#d8c89a', ox, y + h + 0.001, 0, r2); b.box(0.12, 0.08, 0.002, '#f4f0e6', ox + Math.cos(r2) * 0.05, y + h * 0.55, Math.cos(r2) * d / 2 + 0.002, r2); y += h; }
    g.add(b.mesh()); return add(parent, g, x, 0, z, ry); };
  P.desk = (parent, x, z, ry = 0, o = {}) => { const w = o.w || 1.6, d = o.d || 0.75, h = o.h || 0.76, wood = o.wood || '#6b4428', g = new THREE.Group();
    const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), surf('wood', wood, 1, 0.5)); top.position.y = h; g.add(top);
    for (const sx of [-1, 1]) { const ped = new THREE.Mesh(new THREE.BoxGeometry(0.42, h - 0.05, d * 0.92), std(mul(wood, 0.85), 0.6)); ped.position.set(sx * (w / 2 - 0.23), (h - 0.05) / 2, 0); g.add(ped);
      for (let k = 0; k < 3; k++) { const dr = new THREE.Mesh(new THREE.BoxGeometry(0.38, (h - 0.12) / 3 - 0.02, 0.012), std(mul(wood, 0.95), 0.55)); dr.position.set(sx * (w / 2 - 0.23), 0.06 + (k + 0.5) * (h - 0.12) / 3, d * 0.46 + 0.006); g.add(dr);
        const hd = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.015, 0.02), std('#c9a24a', 0.3, 0.8)); hd.position.set(sx * (w / 2 - 0.23), 0.06 + (k + 0.5) * (h - 0.12) / 3 + 0.03, d * 0.46 + 0.02); g.add(hd); } }
    if (o.clutter !== false) P.clutter(g, 0, h + 0.025, 0, w, d, o);
    return add(parent, g, x, 0, z, ry); };
  P.clutter = (parent, x, y, z, w = 1.4, d = 0.7, o = {}) => { const g = new THREE.Group(), b = batch({ r: 0.6 });
    for (let i = 0; i < 6; i++) { const px = rr(-w * 0.35, w * 0.1), pz = rr(-d * 0.2, d * 0.25), r2 = rr(-0.4, 0.4); b.box(0.21, 0.003 + i * 0.001, 0.297, i % 3 ? '#f4f0e6' : '#e8e0c8', px, 0.003 + i * 0.003, pz, r2); }
    b.box(0.21, 0.04, 0.297, '#2a4a7a', w * 0.3, 0.02, -d * 0.15, 0.2); b.box(0.2, 0.035, 0.28, '#7a2a22', w * 0.3, 0.06, -d * 0.15, 0.1);   // two books
    b.add(new THREE.CylinderGeometry(0.04, 0.035, 0.1, 16), o.mug || '#e8e2d4', w * 0.18, 0.05, d * 0.2).add(new THREE.TorusGeometry(0.025, 0.007, 6, 12), o.mug || '#e8e2d4', w * 0.18 + 0.045, 0.05, d * 0.2, 0, 0, 0);
    b.add(new THREE.CylinderGeometry(0.033, 0.033, 0.003, 16), '#3a2214', w * 0.18, 0.099, d * 0.2);   // coffee
    b.add(new THREE.CylinderGeometry(0.035, 0.035, 0.1, 12), '#2a2a2e', -w * 0.4, 0.05, -d * 0.25); for (let k = 0; k < 4; k++) b.add(new THREE.CylinderGeometry(0.004, 0.004, 0.15, 5), pick(['#c4302a', '#2a4a8a', '#1a1a1a', '#e8b83a']), -w * 0.4 + rr(-0.015, 0.015), 0.12, -d * 0.25 + rr(-0.015, 0.015), rr(-0.2, 0.2), 0, rr(-0.2, 0.2));
    b.box(0.14, 0.006, 0.02, '#2a2a2e', -w * 0.1, 0.004, d * 0.3, 0.6);   // pen
    g.add(b.mesh()); if (o.lamp !== false) P.lamp(g, -w * 0.38, d * 0.05, { y: 0, kind: 'desk', shade: o.lampShade || '#2f5a3a', power: 1.6 }); return add(parent, g, x, y, z, 0); };
  P.cabinet = (parent, x, z, ry = 0, o = {}) => { const g = new THREE.Group(), c = o.col || '#8a8d86', n = o.drawers || 4, h = n * 0.33; const m = surf('metal', c, 1, 1);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, h, 0.6), m); body.position.y = h / 2; g.add(body);
    for (let i = 0; i < n; i++) { const dr = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.012), std(mul(c, 1.05), 0.45, 0.5)); dr.position.set(0, 0.165 + i * 0.33, 0.305); g.add(dr); const hd = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 0.025), std('#d8d8dc', 0.25, 0.9)); hd.position.set(0, 0.24 + i * 0.33, 0.32); g.add(hd);
      const lb = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.04), std('#f4f0e6')); lb.position.set(0, 0.2 + i * 0.33, 0.312); g.add(lb); }
    if (o.top !== false) { P.plant(g, 0.08, 0, 0.45, { y: h }); }
    return add(parent, g, x, 0, z, ry); };
  P.bin = (parent, x, z, o = {}) => { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.34, 20, 1, true), std(o.col || '#3a3a3e', 0.5, 0.5)); m.material.side = THREE.DoubleSide; m.position.y = 0.17; g.add(m);
    for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(new THREE.IcosahedronGeometry(0.05, 0), std('#f4f0e6', 0.95)); p.position.set(rr(-0.06, 0.06), 0.3 + rr(0, 0.04), rr(-0.06, 0.06)); g.add(p); } return add(parent, g, x, 0, z, 0); };
  P.rug = (parent, x, z, w = 2.4, d = 1.6, o = {}) => { const c1 = o.c1 || '#8a2a2a', c2 = o.c2 || '#e8d8b0', tex = ctex('rug' + c1 + c2, 512, 340, (g, W, H) => { g.fillStyle = c1; g.fillRect(0, 0, W, H); g.strokeStyle = c2; g.lineWidth = 10; g.strokeRect(18, 18, W - 36, H - 36); g.lineWidth = 4; g.strokeRect(36, 36, W - 72, H - 72);
      g.fillStyle = c2; for (let i = 0; i < 5; i++) { g.save(); g.translate(W / 2, H / 2); g.rotate(i * 0.628); g.fillRect(-90, -6, 180, 12); g.restore(); } g.beginPath(); g.arc(W / 2, H / 2, 40, 0, 7); g.fillStyle = mul(c1, 0.7); g.fill(); speck(g, W, H, 14000, '#000', 0.12, 1.5); }, [1, 1]);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.012, d), new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 1.5, roughness: 1 })); m.userData.noCast = true; return add(parent, m, x, 0.006, z, o.ry || 0); };
  P.curtain = (parent, x, y, z, w, h, ry = 0, o = {}) => { const g = new THREE.PlaneGeometry(w, h, 48, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) / w * Math.PI * (o.folds || 9)) * 0.04); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: ctex('fab' + (o.col || '#8a2a2a'), 256, 256, T.fabric(o.col || '#8a2a2a'), [4, 4]), roughness: 1, side: THREE.DoubleSide })); return add(parent, m, x, y, z, ry); };
  P.blinds = (parent, x, y, z, w, h, ry = 0, o = {}) => { const g = new THREE.Group(), b = batch({ r: 0.6 }); for (let yy = 0; yy < h * (o.open ?? 0.55); yy += 0.04) b.box(w, 0.006, 0.035, o.col || '#e8e2d4', 0, h / 2 - yy, 0, 0, 0, -0.5); b.box(w + 0.02, 0.04, 0.05, '#d8d0c0', 0, h / 2 + 0.02, 0); g.add(b.mesh()); return add(parent, g, x, y, z, ry); };
  P.radiator = (parent, x, z, ry = 0) => { const g = new THREE.Group(), b = batch({ r: 0.4, m: 0.4 }); for (let i = 0; i < 12; i++) b.box(0.05, 0.55, 0.09, '#e8e4dc', -0.33 + i * 0.06, 0.4, 0); b.box(0.74, 0.03, 0.05, '#d8d4cc', 0, 0.13, 0); g.add(b.mesh()); return add(parent, g, x, 0, z, ry); };
  P.extinguisher = (parent, x, y, z, ry = 0) => { const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.42, 16), std('#c4161c', 0.35, 0.2)); g.add(c); const t = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.08, 10), std('#1a1a1a', 0.4, 0.5)); t.position.y = 0.25; g.add(t);
    const lb = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.14), std('#f4f0e6')); lb.position.set(0, 0, 0.071); g.add(lb); return add(parent, g, x, y, z, ry); };
  P.board = (parent, x, y, z, ry = 0, o = {}) => { const w = o.w || 1.2, h = o.h || 0.8, g = new THREE.Group(); const cork = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.03), new THREE.MeshStandardMaterial({ map: ctex('cork', 256, 256, (g2, W, H) => { g2.fillStyle = '#b8864a'; g2.fillRect(0, 0, W, H); speck(g2, W, H, 9000, '#5a3a1a', 0.35, 2.2); speck(g2, W, H, 4000, '#e8c88a', 0.3, 2); }, [2, 1.5]), roughness: 1 })); g.add(cork);
    const fr = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, h + 0.06, 0.02), std('#5a3a24', 0.6)); fr.position.z = -0.01; g.add(fr);
    const b = batch({ r: 0.9 }); for (let i = 0; i < (o.n || 9); i++) { const pw = rr(0.12, 0.22), ph = rr(0.14, 0.26); b.box(pw, ph, 0.002, pick(['#f4f0e6', '#f4f0e6', '#f2e27a', '#9ad0f0', '#f4b0b0']), rr(-w / 2 + 0.14, w / 2 - 0.14), rr(-h / 2 + 0.15, h / 2 - 0.15), 0.017 + i * 0.0005, 0, rr(-0.12, 0.12)); }
    const pm = b.mesh(); g.add(pm); return add(parent, g, x, y, z, ry); };
  P.coatRack = (parent, x, z, o = {}) => { const g = new THREE.Group(), w = std('#4a2e1c', 0.6); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.8, 10), w); pole.position.y = 0.9; g.add(pole);
    for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.4, 6), w); l.position.y = 0.08; l.rotation.set(0.5 * Math.cos(i * 2.1), 0, 0.5 * Math.sin(i * 2.1)); g.add(l); }
    if (o.coat !== false) { const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.2, 0.9, 12, 1, true), new THREE.MeshStandardMaterial({ map: ctex('fab' + (o.coatCol || '#6a5a44'), 256, 256, T.fabric(o.coatCol || '#6a5a44'), [3, 3]), roughness: 1, side: THREE.DoubleSide })); coat.position.set(0.12, 1.25, 0); coat.rotation.z = -0.12; g.add(coat);
      const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.1, 16), std('#2a2622', 0.8)); hat.position.set(-0.08, 1.78, 0.05); g.add(hat); const br = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.012, 20), std('#2a2622', 0.8)); br.position.set(-0.08, 1.735, 0.05); g.add(br); }
    return add(parent, g, x, 0, z, 0); };
  P.phone = (parent, x, y, z, ry = 0) => { const g = new THREE.Group(), m = std('#1a1a1c', 0.3, 0.2); const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.22), m); b.position.y = 0.04; g.add(b);
    const hs = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.16, 4, 8), m); hs.rotation.z = Math.PI / 2; hs.position.y = 0.105; g.add(hs); const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.01, 20), std('#e8e2d4', 0.5)); dial.rotation.x = 0.5; dial.position.set(0, 0.07, 0.08); g.add(dial); return add(parent, g, x, y, z, ry); };
  P.outlet = (parent, x, y, z, ry = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.012), std('#f2efe8', 0.5)); m.userData.noCast = true; return add(parent, m, x, y, z, ry); };

  // ---------- windows with a lit view behind them ----------
  function viewTex(kind) { return ctex('view' + kind, 512, 512, (g, W, H) => {
    const night = kind !== 'day' && kind !== 'trees', s = g.createLinearGradient(0, 0, 0, H);
    if (night) { s.addColorStop(0, '#0c1430'); s.addColorStop(0.7, '#25305a'); s.addColorStop(1, '#4a3a5a'); } else { s.addColorStop(0, '#7fb2e8'); s.addColorStop(1, '#dceaf6'); }
    g.fillStyle = s; g.fillRect(0, 0, W, H); if (night) speck(g, W, H * 0.4, 120, '#fff', 0.7, 2);
    if (kind === 'trees') { for (let i = 0; i < 26; i++) { g.fillStyle = shade('#4a7a3a', rr(-0.1, 0.06)); g.beginPath(); g.arc(rnd() * W, H * rr(0.45, 0.8), rr(40, 90), 0, 7); g.fill(); } g.fillStyle = '#6a8a4a'; g.fillRect(0, H * 0.82, W, H); return; }
    for (let layer = 0; layer < 2; layer++) { let x = -10; while (x < W) { const bw = rr(40, 110), bh = rr(H * 0.2, H * 0.6) * (layer ? 1 : 0.75), y = H - bh; g.fillStyle = night ? (layer ? '#141a2e' : '#222a46') : (layer ? '#8a94a4' : '#aab4c4'); g.fillRect(x, y, bw, bh);
        for (let wy = y + 8; wy < H - 6; wy += 14) for (let wx = x + 6; wx < x + bw - 8; wx += 12) { if (night ? rnd() < 0.35 : rnd() < 0.8) { g.fillStyle = night ? pick(['#ffd88a', '#ffe9b8', '#f4c46a', '#bcd8ff']) : '#cfdcea'; g.fillRect(wx, wy, 6, 8); } } x += bw + rr(2, 12); } } }, [1, 1]); }
  P.window = (parent, x, y, z, ry = 0, o = {}) => { const w = o.w || 1.3, h = o.h || 1.5, g = new THREE.Group(), fc = o.frame || '#efe9dc', fm = std(fc, 0.5);
    const view = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: viewTex(o.view || 'citynight'), color: col('#ffffff').multiplyScalar(o.bright ?? 1), fog: false, toneMapped: true })); view.position.z = -0.03; g.add(view); view.userData.noCast = true;
    for (const [bw, bh, bx, by] of [[w + 0.12, 0.07, 0, h / 2 + 0.03], [w + 0.12, 0.07, 0, -h / 2 - 0.03], [0.07, h, -w / 2 - 0.03, 0], [0.07, h, w / 2 + 0.03, 0], [0.04, h, 0, 0], [w, 0.04, 0, h * 0.1]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.06), fm); m.position.set(bx, by, 0); g.add(m); }
    const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.25, 0.04, 0.2), fm); sill.position.set(0, -h / 2 - 0.08, 0.07); g.add(sill);
    if (o.blinds) P.blinds(g, 0, 0, 0.05, w, h, 0, { open: o.blinds === true ? 0.45 : o.blinds });
    if (o.curtains) for (const sx of [-1, 1]) P.curtain(g, sx * (w / 2 + 0.18), 0.05, 0.09, 0.5, h + 0.35, 0, { col: o.curtains });
    if (o.sillPlant) P.plant(g, w * 0.3, 0.1, 0.32, { y: -h / 2 - 0.06 });
    if (o.light) { const L = new THREE.SpotLight(o.lightCol || (o.view === 'day' ? '#fff4dc' : '#7d95d8'), o.light, 12, 0.7, 0.8, 1.2); L.position.set(0, 0, -0.5); L.target.position.set(0, -1.6, 3); g.add(L, L.target); }
    return add(parent, g, x, y, z, ry); };

  // ---------- room shell: floor, walls, ceiling, trim, outlets, door, windows, fixtures (open at +z) ----------
  function room(o = {}) { const w = o.w || 8, d = o.d || 6, h = o.h || 3.2, g = new THREE.Group(); (o.parent || scene).add(g);
    const wallM = (len) => surf(o.wall || 'plaster', o.wallCol || '#cfc4ae', Math.max(1, Math.round(len / 2.5)), 1, { c2: o.wallCol2 });
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), surf(o.floor || 'wood', o.floorCol || '#8a5a34', w / 2.2, d / 2.2)); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; g.add(fl);
    const ce = new THREE.Mesh(new THREE.PlaneGeometry(w, d), surf('plaster', o.ceilCol || '#ece6da', w / 3, d / 3)); ce.rotation.x = Math.PI / 2; ce.position.y = h; g.add(ce);
    const walls = [[w, 0, -d / 2, 0], [d, -w / 2, 0, Math.PI / 2], [d, w / 2, 0, -Math.PI / 2]];
    const trim = std(o.trim || '#efe9dc', 0.5), wains = o.wainscot ? surf('wood', o.wainscot, 2, 1) : null;
    for (const [len, x, z, ry] of walls) { if (o.sides === false && ry) continue; const m = new THREE.Mesh(new THREE.PlaneGeometry(len, h), wallM(len)); m.position.set(x, h / 2, z); m.rotation.y = ry; m.receiveShadow = true; g.add(m);
      const along = (bw, bh, bd, yy, mat, off = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat); b.position.set(x + Math.sin(ry) * (bd / 2 + off), yy, z + Math.cos(ry) * (bd / 2 + off)); b.rotation.y = ry; b.receiveShadow = true; g.add(b); return b; };
      if (wains) { along(len, 1.0, 0.02, 0.5, wains); along(len, 0.05, 0.05, 1.02, trim); }
      along(len, 0.12, 0.025, 0.06, trim, wains ? 0.02 : 0); along(len, 0.08, 0.06, h - 0.04, trim);   // baseboard, crown moulding
      for (let k = -1; k <= 1; k += 2) { const ox = k * len * 0.3; P.outlet(g, x + Math.cos(ry) * ox + Math.sin(ry) * 0.006, 0.3, z - Math.sin(ry) * ox + Math.cos(ry) * 0.006, ry); } }
    for (const wo of o.windows || []) P.window(g, wo.x || 0, wo.y || 1.6, -d / 2 + 0.035, 0, { ...wo, frame: o.trim });
    if (o.door) { const dx = o.door.x ?? (w / 2 - 0.02), dz = o.door.z ?? -d / 4, dg = new THREE.Group(); const fr = std(o.trim || '#efe9dc', 0.5);
      for (const [bw, bh, bx, by] of [[0.08, 2.15, -0.5, 1.075], [0.08, 2.15, 0.5, 1.075], [1.08, 0.08, 0, 2.15]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.06), fr); b.position.set(bx, by, 0); dg.add(b); }
      const pnl = new THREE.Mesh(new THREE.BoxGeometry(0.92, 2.1, 0.04), surf('wood', o.door.col || '#6b4428', 1, 2)); pnl.position.set(0, 1.05, -0.01); dg.add(pnl);
      for (const yy of [0.55, 1.5]) { const in2 = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.7, 0.02), std(mul(o.door.col || '#6b4428', 0.9), 0.6)); in2.position.set(0, yy, 0.015); dg.add(in2); }
      const kn = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), std('#c9a24a', 0.25, 0.9)); kn.position.set(0.36, 1.0, 0.04); dg.add(kn);
      add(g, dg, dx, 0, dz, -Math.PI / 2); }
    for (const [lx, lz] of o.lights || [[0, 0]]) P.ceilingLight(g, lx, h, lz, { kind: o.lightKind, power: o.lightPower, shade: o.lampShade });
    return { g, w, d, h, back: -d / 2, left: -w / 2, right: w / 2 }; }

  // ---------- outdoors: facades, skyline, trees, grass, street kit ----------
  const SIGNS = ['DINER', 'BOOKS', 'HOTEL', 'PHARMACY', 'BAKERY', 'CAFE', 'TAILOR', 'RADIO', 'BARBER', 'GROCERY'];
  function facadeTex(o, night) { const key = 'fac' + o.col + o.floors + night + (o.sign || ''); return ctex(key, 512, 1024, (g, W, H) => {
    T.brick(o.col || '#8a4a3a')(g, W, H); const fl = o.floors || 4, fh = H / (fl + 0.6), shopH = fh * 1.2;
    for (let f = 1; f < fl + 1; f++) { const y = H - shopH - f * fh + fh * 0.2; g.fillStyle = '#d8d0c0'; g.fillRect(0, y + fh * 0.78, W, 8);
      for (let i = 0; i < 4; i++) { const x = 30 + i * (W - 60) / 4, ww = (W - 60) / 4 - 34; g.fillStyle = '#e8e0d0'; g.fillRect(x - 6, y - 6, ww + 12, fh * 0.62 + 12);
        const lit = night && rnd() < 0.5; g.fillStyle = lit ? pick(['#ffd88a', '#ffe7b0', '#f8c870']) : (night ? '#1a2238' : '#5a7090'); g.fillRect(x, y, ww, fh * 0.62);
        if (lit && rnd() < 0.5) { g.fillStyle = 'rgba(80,40,20,0.55)'; g.fillRect(x, y, ww * 0.3, fh * 0.62); g.fillRect(x + ww * 0.7, y, ww * 0.3, fh * 0.62); }
        if (!lit) { g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.moveTo(x, y + fh * 0.62); g.lineTo(x + ww * 0.6, y); g.lineTo(x + ww, y); g.lineTo(x + ww * 0.4, y + fh * 0.62); g.fill(); }
        g.fillStyle = '#efe9dc'; g.fillRect(x + ww / 2 - 2, y, 4, fh * 0.62); g.fillRect(x, y + fh * 0.3, ww, 4); } }
    const sy = H - shopH; g.fillStyle = o.shop || pick(['#2f4a3a', '#6a1e2a', '#1f3a5a', '#3a2a22']); g.fillRect(0, sy, W, shopH);
    g.fillStyle = night ? '#ffdca0' : '#7a90a8'; g.fillRect(30, sy + shopH * 0.32, W * 0.55, shopH * 0.6); g.fillStyle = night ? '#f8c070' : '#556a80'; g.fillRect(W * 0.7, sy + shopH * 0.3, W * 0.2, shopH * 0.7);
    if (night) { g.fillStyle = 'rgba(90,50,20,0.5)'; for (let k = 0; k < 4; k++) g.fillRect(50 + k * 60, sy + shopH * 0.62, 30, shopH * 0.3); }
    g.fillStyle = '#f4ead2'; g.font = 'bold 62px Anton, Impact, sans-serif'; g.textAlign = 'center'; g.fillText(o.sign || pick(SIGNS), W / 2, sy + shopH * 0.25);
    for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#f4ead2' : (o.awning || '#b3202a'); g.fillRect(i * W / 9, sy + shopH * 0.27, W / 9, 14); } }, [1, 1]); }
  P.building = (parent, x, z, ry = 0, o = {}) => { const w = o.w || 6, h = o.h || 12, dd = o.d || 6, night = !!o.night, tex = facadeTex(o, night), g = new THREE.Group();
    const em = night ? tex : null; const front = new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 0.8, roughness: 0.9, emissiveMap: em, emissive: night ? col('#ffffff') : col('#000000'), emissiveIntensity: night ? 0.35 : 0 });
    const side = surf('brick', o.col || '#8a4a3a', 2, 4); const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, dd), [side, side, std('#3a3a3e'), std('#3a3a3e'), front, side]); b.position.y = h / 2; g.add(b);
    const cor = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.35, dd + 0.3), std('#d8d0c0', 0.8)); cor.position.y = h; g.add(cor);
    if (o.awning !== false) { const aw = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, 0.06, 1.0), std(o.awningCol || '#b3202a', 0.8)); aw.position.set(0, h / (((o.floors || 4)) + 0.6) * 1.2 * 0.9, dd / 2 + 0.5); aw.rotation.x = 0.25; g.add(aw); }
    return add(parent, g, x, 0, z, ry); };
  P.street = (parent, x, z, len = 40, o = {}) => { const g = new THREE.Group(), wd = o.w || 8; const road = new THREE.Mesh(new THREE.PlaneGeometry(len, wd), surf('asphalt', '#3a3b3e', len / 6, wd / 6)); road.rotation.x = -Math.PI / 2; g.add(road);
    for (let xx = -len / 2 + 1; xx < len / 2; xx += 3) { const ln = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.12), std('#e8d070', 0.7)); ln.rotation.x = -Math.PI / 2; ln.position.set(xx, 0.005, 0); g.add(ln); }
    for (const sz of [-1, 1]) { const sw = new THREE.Mesh(new THREE.BoxGeometry(len, 0.15, 3), surf('concrete', '#a8a49a', len / 1.5, 2)); sw.position.set(0, 0.075, sz * (wd / 2 + 1.5)); g.add(sw);
      const curb = new THREE.Mesh(new THREE.BoxGeometry(len, 0.17, 0.15), std('#c8c4ba', 0.9)); curb.position.set(0, 0.085, sz * (wd / 2 + 0.07)); g.add(curb); }
    return add(parent, g, x, 0, z, o.ry || 0); };
  P.streetLamp = (parent, x, z, o = {}) => { const g = new THREE.Group(), m = std('#2a2c30', 0.4, 0.7), H = o.h || 4.2; const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, H, 10), m); pole.position.y = H / 2; g.add(pole);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.4, 10), m); base.position.y = 0.2; g.add(base); const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 8), m); arm.rotation.z = Math.PI / 2; arm.position.set(0.4, H - 0.05, 0); g.add(arm);
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.25, 16, 1, true), m); head.material.side = THREE.DoubleSide; head.position.set(0.8, H - 0.12, 0); g.add(head); const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), glow(o.light || '#ffcf8a', 3)); bulb.position.set(0.8, H - 0.22, 0); g.add(bulb);
    if (o.on !== false) { const L = new THREE.SpotLight(o.light || '#ffcf8a', o.power ?? 40, 14, 0.9, 0.6, 1.3); L.position.set(0.8, H - 0.25, 0); L.target.position.set(0.8, 0, 0); g.add(L, L.target); }
    return add(parent, g, x, 0, z, o.ry || 0); };
  P.tree = (parent, x, z, h = 5, o = {}) => { const g = new THREE.Group(), b = batch({ r: 0.85 }), tc = o.trunk || '#5a3e2a';
    b.add(new THREE.CylinderGeometry(h * 0.035, h * 0.06, h * 0.55, 10), tc, 0, h * 0.275, 0);
    for (let i = 0; i < 4; i++) { const a = rnd() * 6.28; b.add(new THREE.CylinderGeometry(h * 0.012, h * 0.025, h * 0.3, 6), tc, Math.cos(a) * h * 0.06, h * 0.55, Math.sin(a) * h * 0.06, Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7); }
    const greens = o.greens || ['#3e6a2e', '#4f7f36', '#2f5a28', '#5f8f40', '#6a9a48'];
    if (o.kind === 'pine') for (let k = 0; k < 5; k++) b.add(new THREE.ConeGeometry(h * (0.3 - k * 0.05), h * 0.32, 12), pick(greens), 0, h * (0.32 + k * 0.14), 0, 0, rnd() * 6, 0);
    else for (let i = 0; i < (o.clumps || 22); i++) { const a = rnd() * 6.28, rad = rr(0, h * 0.28), yy = h * rr(0.55, 0.95); b.add(new THREE.IcosahedronGeometry(h * rr(0.1, 0.17), 1), pick(greens), Math.cos(a) * rad, yy, Math.sin(a) * rad, rnd(), rnd(), rnd()); }
    g.add(b.mesh()); return add(parent, g, x, o.y || 0, z, 0); };
  P.bush = (parent, x, z, s = 0.8, o = {}) => P.tree(parent, x, z, s, { ...o, clumps: 9, trunk: '#3a2a1a', y: -s * 0.45 });
  P.grass = (parent, x, z, w = 10, d = 10, n = 1500, o = {}) => { const geo = new THREE.ConeGeometry(0.025, 0.22, 3); geo.translate(0, 0.11, 0); const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 1 }), n); const M = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    for (let i = 0; i < n; i++) { q.setFromEuler(new THREE.Euler(rr(-0.3, 0.3), rnd() * 6, rr(-0.3, 0.3))); const s = rr(0.6, 1.5); M.compose(new THREE.Vector3(rr(-w / 2, w / 2), 0, rr(-d / 2, d / 2)), q, new THREE.Vector3(s, s * rr(0.7, 1.4), s)); m.setMatrixAt(i, M); m.setColorAt(i, c.set(shade(o.col || '#4f7f36', rr(-0.1, 0.08)))); }
    m.receiveShadow = true; m.userData.noCast = true; return add(parent, m, x, o.y || 0, z, 0); };
  P.bench = (parent, x, z, ry = 0) => { const g = new THREE.Group(), b = batch({ r: 0.6 }); for (let i = 0; i < 3; i++) b.box(1.6, 0.04, 0.12, '#8a5a34', 0, 0.45, -0.15 + i * 0.14); for (let i = 0; i < 2; i++) b.box(1.6, 0.1, 0.03, '#8a5a34', 0, 0.62 + i * 0.13, -0.24, 0, 0, -0.15);
    for (const sx of [-0.7, 0.7]) { b.box(0.05, 0.45, 0.05, '#2a2c30', sx, 0.225, 0.12); b.box(0.05, 0.85, 0.05, '#2a2c30', sx, 0.42, -0.24); } g.add(b.mesh()); return add(parent, g, x, 0, z, ry); };
  P.hydrant = (parent, x, z) => { const g = new THREE.Group(), m = std('#c4241c', 0.45, 0.2); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.55, 14), m); b.position.y = 0.3; g.add(b); const t = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8, 0, 6.3, 0, 1.6), m); t.position.y = 0.57; g.add(t);
    for (const sx of [-1, 1]) { const n = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 10), m); n.rotation.z = Math.PI / 2; n.position.set(sx * 0.15, 0.4, 0); g.add(n); } return add(parent, g, x, 0, z, 0); };
  P.trashCan = (parent, x, z) => { const g = new THREE.Group(), m = surf('metal', '#5a6a5a', 2, 1); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.25, 0.9, 18), m); b.position.y = 0.45; g.add(b); const l = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 18), std('#4a5a4a', 0.5, 0.5)); l.position.y = 0.93; g.add(l); return add(parent, g, x, 0, z, 0); };
  P.car = (parent, x, z, ry = 0, o = {}) => { const g = new THREE.Group(), c = o.col || pick(['#a8302a', '#2a4a7a', '#e8d8a8', '#3a6a5a', '#1a1a1e']), paint = new THREE.MeshStandardMaterial({ color: c, roughness: 0.25, metalness: 0.5 }), glass = std('#1a2230', 0.1, 0.8), chrome = std('#d8dce0', 0.2, 1);
    const body = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.6, 1.75), paint); body.position.y = 0.55; g.add(body); const cab = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.55, 1.6), paint); cab.position.set(-0.2, 1.1, 0); g.add(cab);
    for (const [gx, gz, gw, gd, gry] of [[0.92, 0, 0.04, 1.5, 0], [-1.32, 0, 0.04, 1.5, 0]]) { const w2 = new THREE.Mesh(new THREE.BoxGeometry(gw, 0.45, gd), glass); w2.position.set(gx, 1.1, gz); g.add(w2); }
    for (const sz of [-1, 1]) { const sw = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.42, 0.02), glass); sw.position.set(-0.2, 1.12, sz * 0.805); g.add(sw); const tr = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.06, 0.02), chrome); tr.position.set(0, 0.6, sz * 0.885); g.add(tr); }
    for (const [wx, wz] of [[1.35, 0.8], [1.35, -0.8], [-1.35, 0.8], [-1.35, -0.8]]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 18), std('#141414', 0.9)); t.rotation.x = Math.PI / 2; t.position.set(wx, 0.34, wz); g.add(t); const h2 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.25, 14), chrome); h2.rotation.x = Math.PI / 2; h2.position.set(wx, 0.34, wz); g.add(h2); }
    for (const sz of [-1, 1]) { const hl = new THREE.Mesh(new THREE.CircleGeometry(0.11, 14), glow(o.lights ? '#fff4d0' : '#d8d8d0', o.lights ? 3 : 0.9)); hl.rotation.y = Math.PI / 2; hl.position.set(2.11, 0.62, sz * 0.6); g.add(hl); const tl = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.1, 0.25), glow('#c4161c', o.lights ? 2.5 : 0.7)); tl.position.set(-2.11, 0.65, sz * 0.62); g.add(tl); }
    const bp = new THREE.Mesh(new THREE.BoxGeometry(4.35, 0.12, 1.8), chrome); bp.position.y = 0.3; g.add(bp); return add(parent, g, x, 0, z, ry); };
  P.skyline = (parent, cx, cz, R = 120, o = {}) => { const g = new THREE.Group(), night = !!o.night; for (let i = 0; i < (o.n || 40); i++) { const a = (o.a0 ?? -Math.PI) + (i / (o.n || 40)) * (o.arc ?? Math.PI), h = rr(12, 55), w = rr(8, 18), r2 = R + rr(-10, 15);
      const t = facadeTex({ col: pick(['#6a5a5a', '#5a6070', '#7a6a5a', '#4a4a58']), floors: Math.round(h / 4), sign: ' ', awning: '#444' }, night); t.repeat.set(1, 1);
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), new THREE.MeshBasicMaterial({ map: t, color: night ? col('#c8c8d8') : col('#b8c4d4'), fog: true })); m.position.set(cx + Math.cos(a) * r2, h / 2, cz + Math.sin(a) * r2); m.lookAt(cx, h / 2, cz); g.add(m); }
    return add(parent, g, 0, 0, 0, 0); };
  P.powerLine = (parent, x0, z0, x1, z1, o = {}) => { const g = new THREE.Group(), m = std('#4a3a2a', 0.9), H = o.h || 7; for (const [px, pz] of [[x0, z0], [x1, z1]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, H, 8), m); p.position.set(px, H / 2, pz); g.add(p); const cb = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.1, 0.1), m); cb.position.set(px, H - 0.4, pz); cb.rotation.y = Math.atan2(x1 - x0, z1 - z0); g.add(cb); }
    for (let k = -1; k <= 1; k++) { const pts = []; const off = new THREE.Vector3(Math.cos(Math.atan2(x1 - x0, z1 - z0)) * k * 0.7, 0, -Math.sin(Math.atan2(x1 - x0, z1 - z0)) * k * 0.7); for (let i = 0; i <= 20; i++) { const u = i / 20; pts.push(new THREE.Vector3(x0 + (x1 - x0) * u, H - 0.35 - Math.sin(u * Math.PI) * 0.8, z0 + (z1 - z0) * u).add(off)); }
      const w2 = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.012, 4), std('#141414')); w2.userData.noCast = true; g.add(w2); } return add(parent, g, 0, 0, 0, 0); };

  // ---------- atmosphere: dust motes, light shafts ----------
  function dust(parent, cx, cy, cz, sx = 4, sy = 2.5, sz = 4, n = 400, o = {}) { const pos = new Float32Array(n * 3), base = []; for (let i = 0; i < n; i++) { base.push([rr(-sx / 2, sx / 2), rr(-sy / 2, sy / 2), rr(-sz / 2, sz / 2), rnd() * 6.28]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ color: o.col || '#fff2d8', size: o.size || 0.012, transparent: true, opacity: o.opacity ?? 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.position.set(cx, cy, cz); parent.add(m); m.update = (t) => { for (let i = 0; i < n; i++) { const [x, y, z, p] = base[i]; pos[i * 3] = x + Math.sin(t * 0.3 + p) * 0.08; pos[i * 3 + 1] = ((y + t * 0.03 + sy / 2) % sy + sy) % sy - sy / 2; pos[i * 3 + 2] = z + Math.cos(t * 0.25 + p * 1.3) * 0.08; } g.attributes.position.needsUpdate = true; }; m.update(0); return m; }
  function shaft(parent, from, to, w = 1.2, o = {}) { const len = from.distanceTo(to), geo = new THREE.CylinderGeometry(w * 0.35, w, len, 24, 1, true); geo.translate(0, -len / 2, 0);
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { c: { value: col(o.col || '#ffe2b0').multiplyScalar(o.k ?? 0.22) } },
      vertexShader: 'varying float vy; varying vec3 vn, vv; void main(){ vy = uv.y; vn = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); vv = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform vec3 c; varying float vy; varying vec3 vn, vv; void main(){ float e = pow(abs(dot(vn, vv)), 1.5); gl_FragColor = vec4(c * e * smoothstep(0.0, 0.6, vy), 1.0); }' }));
    m.position.copy(from); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), to.clone().sub(from).normalize()); m.userData.noCast = true; parent.add(m); return m; }

  // ---------- characters: hair, fabric, lapels, pockets, badges, cuffs, watches ----------
  const INKC = '#141216';
  const hairTex = (c) => ctex('hair' + c, 256, 256, (g, W, H) => { g.fillStyle = c; g.fillRect(0, 0, W, H); g.lineWidth = 2; for (let i = 0; i < 260; i++) { const x = rnd() * W; g.strokeStyle = rnd() < 0.5 ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.12)'; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + rr(-12, 12), H * 0.3, x + rr(-12, 12), H * 0.7, x + rr(-8, 8), H); g.stroke(); } }, [3, 1]);
  const hairMat = (c) => { const m = SR ? SR.toon(c, { rim: 0.35, kick: 0.12, map: hairTex(c) }) : std(c); return m; };
  const inkHull = (mesh, k = 1.04) => { const h = new THREE.Mesh(mesh.geometry, new THREE.MeshBasicMaterial({ color: INKC, side: THREE.BackSide })); h.scale.setScalar(k); mesh.add(h); return mesh; };
  function hair(c, style = 'short', hc = '#2a1d16', o = {}) { const r = c.opts.headR || 0.3, m = hairMat(hc), H = c.head, put = (geo, x, y, z, rx = 0, ry = 0, rz = 0, s = [1, 1, 1], ink = 1.04) => { const me = new THREE.Mesh(geo, m); me.position.set(x * r, y * r, z * r); me.rotation.set(rx, ry, rz); me.scale.set(...s); me.castShadow = true; inkHull(me, ink); H.add(me); return me; };
    const cap = (theta = 1.3, tilt = 0.5, sx = 1.04) => put(new THREE.SphereGeometry(r * 1.05, 44, 22, 0, Math.PI * 2, 0, theta), 0, 0, 0, -tilt, 0, 0, [sx, 1, 1.0], 1.03);
    if (style === 'bald') { for (const sx of [-1, 1]) put(new THREE.SphereGeometry(r * 0.5, 16, 12), sx * 0.78, -0.05, -0.35, 0, 0, 0, [0.35, 0.55, 0.9]); return; }
    if (style === 'short' || style === 'side' || style === 'slick') cap(style === 'slick' ? 1.25 : 1.3, style === 'slick' ? 0.62 : 0.5);
    if (style === 'side') { put(new THREE.SphereGeometry(r * 0.55, 20, 12), 0.38, 0.72, 0.42, 0.3, 0, -0.5, [1.2, 0.42, 0.75]); const pt = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.006, r * 0.75), new THREE.MeshBasicMaterial({ color: mul(hc, 1.7) })); pt.position.set(-0.28 * r, r * 1.04, r * 0.05); pt.rotation.set(0.2, 0, 0.26); H.add(pt); }
    if (style === 'slick') put(new THREE.SphereGeometry(r * 0.5, 20, 12), 0, 0.8, 0.38, 0.5, 0, 0, [1.5, 0.35, 0.7]);
    if (style === 'bun' || style === 'pony' || style === 'long') { cap(1.45, 0.38); }
    if (style === 'bun') put(new THREE.SphereGeometry(r * 0.38, 24, 16), 0, 0.55, -0.95, 0, 0, 0, [1, 1, 1], 1.07);
    if (style === 'pony') { put(new THREE.SphereGeometry(r * 0.16, 12, 8), 0, 0.35, -1.02); put(new THREE.CapsuleGeometry(r * 0.17, r * 0.8, 6, 12), 0, -0.25, -1.12, 0.25, 0, 0); }
    if (style === 'long') put(new THREE.SphereGeometry(r * 1.0, 32, 20), 0, -0.42, -0.38, 0.12, 0, 0, [1.06, 1.35, 0.7], 1.03);   // hair falling down the back
    if (style === 'long') for (const sx of [-1, 1]) put(new THREE.CapsuleGeometry(r * 0.2, r * 0.9, 6, 12), sx * 0.9, -0.4, -0.3, 0, 0, sx * -0.08, [1, 1, 0.75]);   // side locks sit behind the cheeks, never over the face
    if (style === 'curly' || style === 'afro') { const k = style === 'afro' ? 1.25 : 1.0; for (let i = 0; i < (style === 'afro' ? 34 : 24); i++) { const th = rr(0, 1.3), ph = rnd() * 6.283; if (Math.cos(ph) > 0.55 && th > 0.75) continue;
        put(new THREE.SphereGeometry(r * 0.25 * k, 12, 8), Math.sin(th) * Math.sin(ph) * 1.0 * k, Math.cos(th) * 1.0 * k - 0.05, Math.sin(th) * Math.cos(ph) * 0.95 * k - 0.05, 0, 0, 0, [1, 1, 1], 1.06); } }
    if (o.grey) H.traverse(m2 => { if (m2.material === m) m2.material.color.multiplyScalar(1.0); }); }
  function fabricTex(c) { return ctex('cloth' + c, 512, 512, (g, W, H) => { T.fabric(c)(g, W, H);
    g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 6; for (let i = 0; i < 7; i++) { g.beginPath(); const x = rr(0, W), y = rr(H * 0.4, H); g.moveTo(x, y); g.quadraticCurveTo(x + rr(-40, 40), y - 30, x + rr(-60, 60), y - rr(40, 90)); g.stroke(); }   // soft fold creases
    g.setLineDash([6, 6]); g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 2; for (const x of [W * 0.25, W * 0.75]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } g.beginPath(); g.moveTo(0, H - 18); g.lineTo(W, H - 18); g.stroke(); g.setLineDash([]); }, [1, 1]); }
  function frontPoint(c, x, y) { const T2 = c.torso; T2.updateMatrixWorld(true); const ray = new THREE.Raycaster(T2.localToWorld(new THREE.Vector3(x, y, 1)), T2.localToWorld(new THREE.Vector3(x, y, -1)).sub(T2.localToWorld(new THREE.Vector3(x, y, 1))).normalize());
    const hit = ray.intersectObject(c.body, false)[0]; if (!hit) return null; const p = T2.worldToLocal(hit.point.clone()); const n = hit.face.normal.clone().transformDirection(c.body.matrixWorld); const q = T2.getWorldQuaternion(new THREE.Quaternion()).invert(); n.applyQuaternion(q); return { p, n }; }
  function onFront(c, mesh, x, y, lift = 0.004) { const f = frontPoint(c, x, y); if (!f) return null; mesh.position.copy(f.p).addScaledVector(f.n, lift); mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), f.n); c.torso.add(mesh); return mesh; }
  const flatM = (cc) => SR ? SR.toon(cc, { rim: 0, kick: 0, flat2: true }) : std(cc);
  function wristRing(c, side, r, len, mat, at = 0.12) { const fa = c.bone(side + 'ForeArm'), hd = c.bone(side + 'Hand'); c.root.updateMatrixWorld(true); const a = new THREE.Vector3().setFromMatrixPosition(fa.matrixWorld), b = new THREE.Vector3().setFromMatrixPosition(hd.matrixWorld);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 16), mat); m.position.copy(b.clone().lerp(a, at)); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); m.castShadow = true; hd.attach(m); return m; }
  function dressChar(c, o = {}) { const sc = c.sc || 1;
    if (o.hair) hair(c, o.hair.style, o.hair.col, o.hair);
    if (o.fabric !== false && c.body && c.body.material && !c.body.material.map) { const base = '#' + c.body.material.color.getHexString(); c.body.material.map = fabricTex('#ffffff'); c.body.material.needsUpdate = true; c.body.material.color.set(base); }
    if (o.lapels) { const lc = o.lapels === true ? mul('#' + c.body.material.color.getHexString(), 0.72) : o.lapels; for (const sx of [-1, 1]) { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(sx * 0.075, -0.02); s.lineTo(sx * 0.03, -0.24); s.lineTo(0, -0.17); s.closePath();
        const m = new THREE.Mesh(new THREE.ShapeGeometry(s), flatM(lc)); m.material.side = THREE.DoubleSide; onFront(c, m, sx * 0.05, 0.47 * sc, 0.006); if (m.parent) { m.position.y = 0.47 * sc; m.position.z += 0.0; } } }
    if (o.pocket) { const pk = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.05), flatM(mul('#' + c.body.material.color.getHexString(), 0.8))); onFront(c, pk, 0.1, 0.33 * sc, 0.003);
      if (o.pocket === 'pen' || o.pen) { const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.06, 6), flatM('#1a3a8a')); onFront(c, pen, 0.088, 0.36 * sc, 0.008); }
      else { const hk = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.035, 3), flatM(o.hanky || '#f2f0ea')); hk.rotation.z = Math.PI; onFront(c, hk, 0.1, 0.355 * sc, 0.006); } }
    if (o.badge) { const tx = ctex('badge' + o.badge, 128, 64, (g) => { g.fillStyle = '#f4f0e6'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#b3202a'; g.fillRect(0, 0, 128, 16); g.fillStyle = '#1a1a1a'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.fillText(String(o.badge).slice(0, 8), 64, 52); }, [1, 1]);
      const bm = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.035), new THREE.MeshBasicMaterial({ map: tx })); onFront(c, bm, -0.1, 0.33 * sc, 0.006); }
    if (o.buttons2) for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.CircleGeometry(0.011, 12), flatM(o.buttons2)); onFront(c, b, 0.0, (0.12 + k * 0.08) * sc, 0.005); }
    if (o.cuffs) for (const sd of ['Left', 'Right']) wristRing(c, sd, 0.032, 0.035, flatM(o.cuffs === true ? '#cfc8b8' : o.cuffs), 0.1);
    if (o.watch) { wristRing(c, 'Left', 0.03, 0.022, flatM('#2a1a12'), 0.16); const f = wristRing(c, 'Left', 0.018, 0.012, std('#d8dce0', 0.2, 0.9), 0.16); f.scale.set(1.25, 1, 1.25); }
    if (o.scarf) { const sm = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.035, 10, 24), new THREE.MeshStandardMaterial({ map: fabricTex(o.scarf), roughness: 1 })); sm.rotation.x = Math.PI / 2 - 0.2; sm.position.set(0, 0.5 * sc, 0.01); sm.castShadow = true; c.torso.add(sm); inkHull(sm, 1.05); }
    return c; }

  // ---------- quality defaults ----------
  function hq({ key, post, faceRes = 2048, shadow = 4096, sharpen = 0.35, grain = 0.012 } = {}) {
    if (renderer) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; }
    if (key && key.shadow) { key.shadow.mapSize.set(shadow, shadow); if (key.shadow.map) { key.shadow.map.dispose(); key.shadow.map = null; } key.shadow.radius = 2; }
    if (SR && SR.setFaceRes) SR.setFaceRes(faceRes);
    if (post && post.sharpen) post.sharpen.value = sharpen; if (post && post.grade && post.grade.uniforms.uGrain) post.grade.uniforms.uGrain.value = grain; }

  return { T, surf, ctex, std, glow, batch, books, room, dust, shaft, hair, dressChar, fabricTex, hq, rnd, ...P, P };
}
