// sets.js — detailed procedural sets for the storybook style (2026-12-06). No downloads: every texture is painted on a canvas,
// so a set always loads (the Poly Haven fetch can fail behind proxies). The goal from the references: a background that is
// FULL — props, depth, warm fire light against cool stone, saturated reds and golds — behind simple characters.
//
//   import { greatHall } from './toon/sets.js';
//   const H = greatHall(scene);          // H.update(t) animates flames; H.spots = named world positions; H.lights
//
// Layout (metres): floor x −7..7, z +6..−22; red carpet along x = 0 to the throne dais at z ≈ −17; feast table on the right
// (x ≈ 3.2, z 1..−7) with benches; columns at x = ±4.6; banners, arched windows and candelabras along both walls.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
let seed = 11; const R = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
const canvasTex = (w, h, draw, rep = [1, 1], srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const shade = (hex, k) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return '#' + c.getHexString(); };

// ---- painted textures ----
function bricks(base = '#9a948c', mortar = '#5d5751', bw = 128, bh = 56) { return (g, w, h) => { g.fillStyle = mortar; g.fillRect(0, 0, w, h);
  for (let y = 0, row = 0; y < h; y += bh, row++) for (let x = -(row % 2) * bw / 2; x < w; x += bw) { const k = 0.82 + R() * 0.3; g.fillStyle = shade(base, k); g.fillRect(x + 3, y + 3, bw - 6, bh - 6);
    g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(x + 3, y + 3, bw - 6, 6); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x + 3, y + bh - 10, bw - 6, 7);
    for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(0,0,0,${0.05 + R() * 0.06})`; g.beginPath(); g.arc(x + R() * bw, y + R() * bh, 2 + R() * 6, 0, 7); g.fill(); } } }; }
function tiles(a = '#8f949c', b = '#7b8089', s = 128) { return (g, w, h) => { for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) { g.fillStyle = shade(((x + y) / s) % 2 ? a : b, 0.9 + R() * 0.18); g.fillRect(x, y, s, s);
  g.strokeStyle = 'rgba(40,36,40,0.55)'; g.lineWidth = 4; g.strokeRect(x + 2, y + 2, s - 4, s - 4); g.fillStyle = 'rgba(255,255,255,0.07)'; g.fillRect(x + 4, y + 4, s - 8, 8); } }; }
function carpet(g, w, h) { g.fillStyle = '#1d2f6e'; g.fillRect(0, 0, w, h);
  const bd = w * 0.12; g.fillStyle = '#a3222a'; g.fillRect(0, 0, bd, h); g.fillRect(w - bd, 0, bd, h); g.fillStyle = '#e1b54a'; g.fillRect(bd, 0, 10, h); g.fillRect(w - bd - 10, 0, 10, h); g.fillRect(bd * 0.45, 0, 6, h); g.fillRect(w - bd * 0.45 - 6, 0, 6, h);
  for (let y = 0; y < h; y += 64) { g.fillStyle = '#e1b54a'; g.beginPath(); g.moveTo(bd / 2, y + 8); g.lineTo(bd / 2 + 14, y + 32); g.lineTo(bd / 2, y + 56); g.lineTo(bd / 2 - 14, y + 32); g.fill(); g.beginPath(); g.moveTo(w - bd / 2, y + 8); g.lineTo(w - bd / 2 + 14, y + 32); g.lineTo(w - bd / 2, y + 56); g.lineTo(w - bd / 2 - 14, y + 32); g.fill(); }
  // big diamond medallions down the middle
  for (let y = 0; y < h; y += 512) { const cx = w / 2, cy = y + 256; g.fillStyle = '#a3222a'; g.beginPath(); g.moveTo(cx, cy - 200); g.lineTo(cx + 150, cy); g.lineTo(cx, cy + 200); g.lineTo(cx - 150, cy); g.fill();
    g.strokeStyle = '#e1b54a'; g.lineWidth = 10; g.stroke(); g.fillStyle = '#1d2f6e'; g.beginPath(); g.moveTo(cx, cy - 110); g.lineTo(cx + 80, cy); g.lineTo(cx, cy + 110); g.lineTo(cx - 80, cy); g.fill(); g.fillStyle = '#e1b54a'; g.beginPath(); g.arc(cx, cy, 26, 0, 7); g.fill(); } }
function damask(base = '#a01e28', fg = '#c8333a') { return (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); g.fillStyle = fg;
  for (let y = 0; y < h; y += 64) for (let x = ((y / 64) % 2) * 32; x < w; x += 64) { g.beginPath(); g.moveTo(x, y - 14); g.quadraticCurveTo(x + 12, y, x, y + 14); g.quadraticCurveTo(x - 12, y, x, y - 14); g.fill(); g.beginPath(); g.arc(x, y - 18, 4, 0, 7); g.fill(); }
  for (let x = 0; x < w; x += 22) { g.fillStyle = `rgba(0,0,0,${0.08 + 0.1 * Math.abs(Math.sin(x * 0.07))})`; g.fillRect(x, 0, 11, h); } }; }
function banner(col = '#b3242c') { return (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); g.fillStyle = '#e8bd4f'; g.fillRect(0, 0, w, 18); g.fillRect(12, 0, 8, h); g.fillRect(w - 20, 0, 8, h);
  // emblem: a gold tower under a sun (original)
  const cx = w / 2, cy = h * 0.42; g.fillStyle = '#e8bd4f'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * 46, cy - 70 + Math.sin(a) * 46); g.lineTo(cx + Math.cos(a + 0.18) * 82, cy - 70 + Math.sin(a + 0.18) * 82); g.lineTo(cx + Math.cos(a - 0.18) * 82, cy - 70 + Math.sin(a - 0.18) * 82); g.fill(); }
  g.beginPath(); g.arc(cx, cy - 70, 48, 0, 7); g.fill(); g.fillRect(cx - 40, cy - 10, 80, 150); for (let i = -2; i <= 2; i += 2) g.fillRect(cx + i * 18 - 9, cy - 30, 18, 24); g.fillStyle = col; g.fillRect(cx - 12, cy + 80, 24, 60);
  for (let i = 0; i < 3; i++) { g.fillStyle = '#e8bd4f'; g.beginPath(); g.moveTo(cx - 20, h * 0.78 + i * 34); g.lineTo(cx, h * 0.78 + i * 34 + 22); g.lineTo(cx + 20, h * 0.78 + i * 34); g.fill(); } }; }
function windowTex(g, w, h) { const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, '#fff3c8'); grd.addColorStop(1, '#a9d4ff'); g.fillStyle = grd; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,0.35)'; for (let i = 0; i < 6; i++) g.fillRect(R() * w, R() * h, 30, 60); g.strokeStyle = '#3b3438'; g.lineWidth = 10;
  for (let x = w / 4; x < w; x += w / 4) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = h / 6; y < h; y += h / 6) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }
function roseTex(g, w) { const c = w / 2; g.fillStyle = '#3b3438'; g.fillRect(0, 0, w, w); const cols = ['#e2564a', '#3f74d8', '#f2c64a', '#4ab36e'];
  for (let i = 0; i < 16; i++) { const a0 = i / 16 * Math.PI * 2, a1 = (i + 1) / 16 * Math.PI * 2; g.fillStyle = cols[i % 4]; g.beginPath(); g.moveTo(c, c); g.arc(c, c, w * 0.46, a0 + 0.03, a1 - 0.03); g.fill(); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; g.fillStyle = cols[(i + 1) % 4]; g.beginPath(); g.arc(c + Math.cos(a) * w * 0.22, c + Math.sin(a) * w * 0.22, w * 0.07, 0, 7); g.fill(); g.strokeStyle = '#3b3438'; g.lineWidth = 8; g.stroke(); }
  g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(c, c, w * 0.1, 0, 7); g.fill(); g.strokeStyle = '#3b3438'; g.lineWidth = 14; g.beginPath(); g.arc(c, c, w * 0.46, 0, 7); g.stroke(); }
function wood(g, w, h) { g.fillStyle = '#6b4329'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 4) { g.fillStyle = `rgba(${R() > 0.5 ? '255,220,180' : '30,15,5'},${0.04 + R() * 0.06})`; g.fillRect(0, y, w, 2 + R() * 3); } }
function cloth(g, w, h) { g.fillStyle = '#f3eee2'; g.fillRect(0, 0, w, h); g.fillStyle = '#b3242c'; g.fillRect(0, h - 40, w, 22); g.fillStyle = 'rgba(0,0,0,0.05)'; for (let x = 0; x < w; x += 40) g.fillRect(x, 0, 2, h); }

export function greatHall(scene, o = {}) {
  seed = 11;
  const G = new THREE.Group(); scene.add(G);
  const std = (p) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...p });
  const gold = new THREE.MeshStandardMaterial({ color: '#e7b343', metalness: 0.75, roughness: 0.32, emissive: '#4a2e00', emissiveIntensity: 0.35 });
  const add = (geo, mat, x, y, z, o2 = {}) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (o2.ry) m.rotation.y = o2.ry; if (o2.rx) m.rotation.x = o2.rx; if (o2.rz) m.rotation.z = o2.rz; m.castShadow = o2.cast ?? true; m.receiveShadow = true; (o2.parent || G).add(m); return m; };
  const stoneM = std({ map: canvasTex(512, 512, bricks(), [5, 3]) });
  const stoneMs = std({ map: canvasTex(512, 512, bricks('#a39d93', '#635d56', 128, 64), [1.5, 2]) });
  // floor + carpet
  add(new THREE.PlaneGeometry(16, 32), std({ map: canvasTex(512, 512, tiles(), [8, 16]), roughness: 0.6 }), 0, 0, -8, { rx: -Math.PI / 2, cast: false });
  add(new THREE.PlaneGeometry(2.8, 22), std({ map: canvasTex(512, 2048, carpet, [1, 2.2]), roughness: 0.95 }), 0, 0.01, -6, { rx: -Math.PI / 2, cast: false });
  // walls
  const wallH = 11;
  for (const sd of [-1, 1]) add(new THREE.PlaneGeometry(32, wallH), stoneM, sd * 7, wallH / 2, -8, { ry: -sd * Math.PI / 2, cast: false });
  add(new THREE.PlaneGeometry(14, wallH), std({ map: canvasTex(512, 512, bricks(), [2.4, 3]) }), 0, wallH / 2, -22, { cast: false });
  add(new THREE.PlaneGeometry(14, wallH), stoneM, 0, wallH / 2, 8, { ry: Math.PI, cast: false });
  // ceiling + beams
  add(new THREE.PlaneGeometry(14, 32), std({ color: '#3e2c22' }), 0, wallH, -8, { rx: Math.PI / 2, cast: false });
  const woodM = std({ map: canvasTex(256, 256, wood, [2, 1]) });
  for (let z = 6; z > -22; z -= 3) add(new THREE.BoxGeometry(14, 0.45, 0.4), woodM, 0, wallH - 0.3, z, { cast: false });
  // columns with arches between them
  const colProf = [[0, 0], [0.62, 0], [0.62, 0.25], [0.5, 0.35], [0.42, 0.5], [0.4, 5.6], [0.5, 5.8], [0.66, 6.0], [0.66, 6.25], [0, 6.25]].map(([r, y]) => new THREE.Vector2(r, y));
  const colG = new THREE.LatheGeometry(colProf, 24); const colZ = [3, -1.5, -6, -10.5, -15];
  for (const sd of [-1, 1]) { for (const z of colZ) add(colG, stoneMs, sd * 4.6, 0, z);
    for (let i = 0; i < colZ.length - 1; i++) { const zc = (colZ[i] + colZ[i + 1]) / 2, span = (colZ[i] - colZ[i + 1]) / 2; const arch = add(new THREE.TorusGeometry(span, 0.32, 8, 24, Math.PI), stoneMs, sd * 4.6, 6.25, zc, { ry: Math.PI / 2 }); arch.scale.set(1, 1.15, 1); }
    add(new THREE.BoxGeometry(0.8, 2.6, 22), stoneM, sd * 4.6, 6.25 + 2.4, -6, { cast: false }); }
  // windows (glowing, arched) on both side walls, and banners between them
  const winM = new THREE.MeshBasicMaterial({ map: canvasTex(256, 512, windowTex), toneMapped: true }); winM.color.setScalar(1.6);
  const banTexs = ['#b3242c', '#1f4f9a', '#b3242c'].map(c => canvasTex(256, 768, banner(c)));
  for (const sd of [-1, 1]) for (let i = 0; i < colZ.length - 1; i++) { const zc = (colZ[i] + colZ[i + 1]) / 2;
    const w = add(new THREE.PlaneGeometry(1.5, 3.2), winM, sd * 6.97, 4.2, zc, { ry: -sd * Math.PI / 2, cast: false }); const top = add(new THREE.CircleGeometry(0.75, 24, 0, Math.PI), winM, sd * 6.97, 5.8, zc, { ry: -sd * Math.PI / 2, cast: false });
    const fr = add(new THREE.TorusGeometry(0.8, 0.09, 6, 20, Math.PI), stoneMs, sd * 6.93, 5.8, zc, { ry: -sd * Math.PI / 2 });
    if (i % 2 === 0) { const b = add(new THREE.PlaneGeometry(1.3, 3.9), std({ map: banTexs[i % 3], side: THREE.DoubleSide, roughness: 0.95 }), sd * 6.85, 6.9, colZ[i] - 0.1, { ry: -sd * Math.PI / 2, cast: false }); add(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 8), gold, sd * 6.83, 8.9, colZ[i] - 0.1, { rx: Math.PI / 2 }); } }
  // back wall: rose window, curtains, valance, dais and throne
  const rose = add(new THREE.CircleGeometry(1.5, 48), new THREE.MeshBasicMaterial({ map: canvasTex(512, 512, roseTex), color: new THREE.Color(1.5, 1.5, 1.5) }), 0, 8.4, -21.95, { cast: false });
  add(new THREE.TorusGeometry(1.55, 0.18, 8, 40), stoneMs, 0, 8.4, -21.9);
  const curtM = std({ map: canvasTex(512, 512, damask(), [2, 3]), side: THREE.DoubleSide, roughness: 0.9 });
  for (const sd of [-1, 1]) { const cg = new THREE.PlaneGeometry(1.9, 6.2, 24, 1); const p = cg.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 9) * 0.12); cg.computeVertexNormals(); add(cg, curtM, sd * 2.25, 3.4, -21.6, { cast: false }); }
  add(new THREE.PlaneGeometry(2.6, 6.2), std({ map: canvasTex(256, 256, damask('#8c1a24', '#e1b54a'), [3, 6]) }), 0, 3.4, -21.8, { cast: false });
  const val = add(new THREE.BoxGeometry(6.6, 0.7, 0.3), std({ map: canvasTex(256, 64, damask('#a01e28', '#e1b54a'), [6, 1]) }), 0, 6.6, -21.5); add(new THREE.BoxGeometry(6.8, 0.12, 0.36), gold, 0, 6.95, -21.5);
  const blueM = std({ color: '#25386f' }); for (let i = 0; i < 3; i++) add(new THREE.BoxGeometry(5.6 - i * 0.9, 0.22, 1.6 - i * 0.35), i % 2 ? std({ color: '#7a7470' }) : blueM, 0, 0.11 + i * 0.22, -18.2 - i * 0.28);
  const thr = new THREE.Group(); thr.position.set(0, 0.66, -19.2); G.add(thr); const redM = std({ map: canvasTex(128, 128, damask('#b3242c', '#d6464c'), [2, 2]) });
  add(new THREE.BoxGeometry(1.5, 0.55, 1.1), gold, 0, 0.28, 0, { parent: thr }); add(new THREE.BoxGeometry(1.3, 0.16, 0.95), redM, 0, 0.62, 0.05, { parent: thr });
  add(new THREE.BoxGeometry(1.5, 2.8, 0.2), gold, 0, 1.6, -0.48, { parent: thr }); add(new THREE.BoxGeometry(1.15, 2.2, 0.06), redM, 0, 1.55, -0.36, { parent: thr });
  add(new THREE.ConeGeometry(0.42, 0.9, 4), gold, 0, 3.4, -0.48, { parent: thr, ry: Math.PI / 4 }); for (const sd of [-1, 1]) { add(new THREE.CylinderGeometry(0.08, 0.08, 3.2, 10), gold, sd * 0.78, 1.6, -0.45, { parent: thr }); add(new THREE.SphereGeometry(0.14, 12, 10), gold, sd * 0.78, 3.25, -0.45, { parent: thr }); add(new THREE.BoxGeometry(0.16, 0.5, 1.0), gold, sd * 0.72, 0.85, 0.02, { parent: thr }); }
  add(new THREE.CircleGeometry(0.26, 20), std({ color: '#2a5bd0', metalness: 0.2 }), 0, 2.35, -0.32, { parent: thr });
  // candelabras + braziers (flames are additive sprites, a few real point lights)
  const flameTex = canvasTex(64, 128, (g, w, h) => { const rg = g.createRadialGradient(w / 2, h * 0.7, 2, w / 2, h * 0.6, h * 0.5); rg.addColorStop(0, 'rgba(255,255,230,1)'); rg.addColorStop(0.3, 'rgba(255,200,80,0.95)'); rg.addColorStop(0.7, 'rgba(255,90,20,0.5)'); rg.addColorStop(1, 'rgba(255,60,0,0)'); g.fillStyle = rg; g.beginPath(); g.moveTo(w / 2, 0); g.quadraticCurveTo(w, h * 0.7, w / 2, h); g.quadraticCurveTo(0, h * 0.7, w / 2, 0); g.fill(); }, [1, 1]);
  const flames = [];
  const flame = (x, y, z, s = 0.12) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex, blending: THREE.AdditiveBlending, depthWrite: false, color: new THREE.Color(2.2, 1.8, 1.4) })); sp.position.set(x, y + s, z); sp.scale.set(s, s * 2, 1); G.add(sp); flames.push({ sp, s, y: y + s, ph: R() * 7 }); return sp; };
  const candleM = std({ color: '#f6efdc', emissive: '#3a2a10', emissiveIntensity: 0.2 });
  const candelabra = (x, z, h = 2.4) => { add(new THREE.CylinderGeometry(0.05, 0.05, h, 8), gold, x, h / 2, z); add(new THREE.CylinderGeometry(0.32, 0.4, 0.12, 16), gold, x, 0.06, z);
    for (const dx of [-0.42, -0.21, 0, 0.21, 0.42]) { const y = h + (dx === 0 ? 0.12 : 0); if (dx) add(new THREE.CylinderGeometry(0.02, 0.02, Math.abs(dx), 6), gold, x + dx / 2, h - 0.05, z, { rz: Math.PI / 2 }); add(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 10), gold, x + dx, y - 0.04, z); add(new THREE.CylinderGeometry(0.035, 0.035, 0.26, 8), candleM, x + dx, y + 0.13, z); flame(x + dx, y + 0.26, z, 0.11); } };
  for (const sd of [-1, 1]) { candelabra(sd * 3.4, -17.6); candelabra(sd * 5.6, -8.3); candelabra(sd * 5.6, 0.8); }
  const brazier = (x, z) => { for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; add(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 6), std({ color: '#2b2626', metalness: 0.6, roughness: 0.4 }), x + Math.cos(a) * 0.22, 0.55, z + Math.sin(a) * 0.22, { rz: Math.cos(a) * 0.25, rx: -Math.sin(a) * 0.25 }); }
    add(new THREE.SphereGeometry(0.42, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), std({ color: '#3a3332', metalness: 0.6, roughness: 0.4, side: THREE.DoubleSide }), x, 1.2, z);
    for (let i = 0; i < 5; i++) flame(x + (R() - 0.5) * 0.4, 1.1, z + (R() - 0.5) * 0.4, 0.3 + R() * 0.15); const L = new THREE.PointLight('#ff9a3c', 9, 9, 1.6); L.position.set(x, 1.9, z); G.add(L); return L; };
  const lights = [brazier(-2.6, -15.8), brazier(2.6, -15.8), brazier(-5.2, -4)];
  { const L = new THREE.PointLight('#ffb560', 6, 10, 1.6); L.position.set(3.4, 2.6, -3); G.add(L); lights.push(L); }
  // feast table on the right, benches, food
  const tx = 3.2, tz0 = 1.2, tz1 = -7.2, tl = tz0 - tz1, tzc = (tz0 + tz1) / 2;
  add(new THREE.BoxGeometry(1.5, 0.1, tl), std({ map: canvasTex(256, 256, cloth, [1, 1]) }), tx, 1.0, tzc); add(new THREE.BoxGeometry(1.52, 0.5, tl + 0.02), std({ color: '#f3eee2' }), tx, 0.72, tzc);
  for (const z of [tz0 - 0.3, tz1 + 0.3]) for (const dx of [-0.6, 0.6]) add(new THREE.BoxGeometry(0.12, 0.95, 0.12), woodM, tx + dx, 0.48, z);
  for (const dx of [-1.15, 1.15]) { add(new THREE.BoxGeometry(0.45, 0.1, tl), woodM, tx + dx, 0.55, tzc); for (const z of [tz0 - 0.4, tzc, tz1 + 0.4]) add(new THREE.BoxGeometry(0.36, 0.5, 0.1), woodM, tx + dx, 0.27, z); }
  const brownM = std({ color: '#b86a2c', roughness: 0.55 }), breadM = std({ color: '#d79a4e', roughness: 0.8 }), plateM = std({ color: '#d9dcdf', metalness: 0.6, roughness: 0.3 }), wineM = std({ color: '#5e0f1c', roughness: 0.2 });
  const gobletG = new THREE.LatheGeometry([[0, 0], [0.07, 0], [0.07, 0.015], [0.015, 0.03], [0.015, 0.14], [0.06, 0.17], [0.075, 0.28], [0.07, 0.28], [0.055, 0.18], [0, 0.17]].map(([a, b]) => new THREE.Vector2(a, b)), 16);
  for (let z = tz0 - 0.5; z > tz1 + 0.3; z -= 0.75) for (const dx of [-0.48, 0.48]) { add(new THREE.CylinderGeometry(0.17, 0.15, 0.02, 20), plateM, tx + dx, 1.06, z); add(gobletG, gold, tx + dx * 0.72, 1.05, z + 0.28); }
  for (const z of [0.2, -3.0, -6.0]) { const ch = new THREE.Group(); ch.position.set(tx, 1.08, z); G.add(ch); add(new THREE.CylinderGeometry(0.3, 0.26, 0.04, 24), plateM, 0, 0, 0, { parent: ch }); const b = add(new THREE.SphereGeometry(0.2, 18, 12), brownM, 0, 0.13, 0, { parent: ch }); b.scale.set(1.25, 0.8, 1); for (const sd of [-1, 1]) { const leg = add(new THREE.CapsuleGeometry(0.05, 0.16, 4, 8), brownM, sd * 0.16, 0.2, 0.12, { parent: ch, rz: sd * 0.9 }); add(new THREE.SphereGeometry(0.035, 8, 6), std({ color: '#fbf6ea' }), sd * 0.26, 0.28, 0.12, { parent: ch }); } }
  for (const z of [-1.4, -4.6]) { add(new THREE.CylinderGeometry(0.22, 0.14, 0.12, 18), gold, tx, 1.1, z); for (let i = 0; i < 6; i++) add(new THREE.SphereGeometry(0.075, 10, 8), std({ color: ['#d23a2a', '#e8a530', '#5aa832'][i % 3], roughness: 0.4 }), tx + (R() - 0.5) * 0.22, 1.2 + R() * 0.06, z + (R() - 0.5) * 0.22); }
  for (const z of [-0.6, -2.2, -5.2]) { const br = add(new THREE.CapsuleGeometry(0.07, 0.2, 4, 10), breadM, tx + 0.2, 1.12, z, { rx: Math.PI / 2 }); br.rotation.z = 0.5; }
  for (const z of [-0.2, -3.6, -6.6]) { add(new THREE.CylinderGeometry(0.06, 0.08, 0.06, 12), gold, tx, 1.08, z); add(new THREE.CylinderGeometry(0.035, 0.035, 0.32, 8), candleM, tx, 1.27, z); flame(tx, 1.43, z, 0.1); }
  // a wine jug and a big soup pot for the story
  const pot = new THREE.Group(); pot.position.set(tx - 0.25, 1.05, 2.0); G.add(pot);
  add(new THREE.CylinderGeometry(0.3, 0.24, 0.1, 24), plateM, 0, 0.02, 0, { parent: pot });
  // (an empty pedestal table in front of the throne, where the hero object of a story can go)
  const ped = add(new THREE.CylinderGeometry(0.5, 0.6, 0.95, 24), stoneMs, 0, 0.47, -12.5); add(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 24), gold, 0, 0.98, -12.5);
  // chandelier
  const ch = new THREE.Group(); ch.position.set(0, 7.2, -8); G.add(ch); add(new THREE.TorusGeometry(1.4, 0.06, 6, 40), gold, 0, 0, 0, { parent: ch, rx: Math.PI / 2 });
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; flame(Math.cos(a) * 1.4, 7.32, -8 + Math.sin(a) * 1.4, 0.12); }
  for (let i = 0; i < 4; i++) add(new THREE.CylinderGeometry(0.015, 0.015, 3.8, 4), std({ color: '#222' }), 0, 1.9, 0, { parent: ch, cast: false }).position.set(Math.cos(i * 1.57) * 1.4 * 0.5, 1.9, Math.sin(i * 1.57) * 0.7);
  // light: warm hemisphere + window sun (cool-gold) for shadows
  const hemi = new THREE.HemisphereLight('#ffe6c4', '#5a4a58', 1.6); G.add(hemi);
  const sun = new THREE.DirectionalLight('#fff0d0', 2.4); sun.position.set(-6, 9, 3); sun.target.position.set(0, 0, -6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = sc.bottom = -14; sc.right = sc.top = 14; sc.near = 1; sc.far = 40; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; G.add(sun, sun.target);
  scene.fog = new THREE.Fog('#4b3a3a', 22, 60); scene.background = new THREE.Color('#2a2022');
  function update(t) { for (const f of flames) { const k = 1 + 0.12 * Math.sin(t * 17 + f.ph) + 0.08 * Math.sin(t * 29 + f.ph * 2); f.sp.scale.set(f.s * (2 - k), f.s * 2 * k, 1); f.sp.position.y = f.y + f.s * (k - 1) * 0.5; }
    lights.forEach((L, i) => { L.intensity = (i < 3 ? 9 : 6) * (1 + 0.08 * Math.sin(t * 13 + i) + 0.05 * Math.sin(t * 23 + i * 2)); }); }
  const spots = { throne: V(0, 1.3, -19.1), dais: V(0, 0.66, -18.4), pedestal: V(0, 1.02, -12.5), tableTop: V(tx, 1.05, -2), benchL: V(tx - 1.15, 0.6, -2), benchR: V(tx + 1.15, 0.6, -2), door: V(0, 0, 6) };
  return { group: G, update, spots, lights, hemi, sun, table: { x: tx, z0: tz0, z1: tz1, top: 1.05, bench: 0.6, benchDx: 1.15 } };
}
