// faces.js — big, readable cartoon faces for the storybook style (2026-12-06).
// The deadpan RicksClips faces in main.js read well up close but vanish on a phone at medium distance. This set is built to read
// from across a room: white eyes with an ink ring and a pupil, heavy brushed brows, big mouths, tears / blush / sweat as part of
// the decal. Every mood is a canvas drawn once and cached.
//
//   import { makeFaces } from './toon/faces.js';
//   const F = makeFaces(SR);
//   F.set(c, 'shock');                 // swap the decal
//   F.set(c, 'neutral', { look: [0.6, 0] })   // pupils look left/right (-1..1) and up/down
//   F.flush(c, 0.8)                    // red face (spicy, angry, embarrassed); 0 = back to white
//
// Moods: neutral, smug, savor, happy, shock, scream, laugh, cry_laugh, angry, stern, worried, dazed, sleepy, wink, sad, hot
// Decal space: the canvas is centred on the face; ~465 px ≈ 1 rad of the head, so x = ±135 puts the eyes at ±0.29 rad.

export const INK = '#1d1210';
const WHITE = '#fffdf8';
const EX = 132, EY = -18;            // eye centres
const ER = 70;                       // eye radius (the samples use eyes ~1/4 of the head width)
const LW = 18;                       // main line weight

function ring(g, x, y, rx, ry = rx, fill = WHITE) { g.fillStyle = fill; g.strokeStyle = INK; g.lineWidth = LW; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); g.stroke(); }
function dot(g, x, y, r) { g.fillStyle = INK; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
function shine(g, x, y, r) { g.fillStyle = WHITE; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
function stroke(g, w, pts, close = false) { g.strokeStyle = INK; g.lineWidth = w; g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) { const p = pts[i]; if (p.length === 4) g.quadraticCurveTo(p[0], p[1], p[2], p[3]); else g.lineTo(p[0], p[1]); } if (close) g.closePath(); g.stroke(); }

// eyes: open ring + pupil (size, look offset), optional upper lid (0 = open, 0.5 = half closed)
function eyesOpen(g, o = {}) { const r = o.r || ER, pr = o.pr ?? 24, lx = (o.look?.[0] || 0) * r * 0.42, ly = (o.look?.[1] || 0) * r * 0.42, ry = r * (o.tall || 1.08);
  for (const sd of [-1, 1]) { const x = sd * EX;
    ring(g, x, EY, r, ry);
    dot(g, x + lx, EY + ly + (o.lid ? r * o.lid * 0.5 : 0), pr); if (pr > 14) shine(g, x + lx - pr * 0.35, EY + ly - pr * 0.4 + (o.lid ? r * o.lid * 0.5 : 0), pr * 0.28);
    if (o.lid) { g.save(); g.beginPath(); g.ellipse(x, EY, r + 2, ry + 2, 0, 0, 7); g.clip(); g.fillStyle = o.lidCol || '#e9e3da'; g.fillRect(x - r - 10, EY - ry - 10, r * 2 + 20, ry * 2 * o.lid + 10); g.restore();
      stroke(g, LW, [[x - r, EY - ry + ry * 2 * o.lid], [x + r, EY - ry + ry * 2 * o.lid]]); ring(g, x, EY, r, ry, 'rgba(0,0,0,0)'); } } }
// closed eyes: ^ ^ arcs (happy/savor) or > < squeezes (laugh)
function eyesArc(g, up = true, w = 62) { for (const sd of [-1, 1]) { const x = sd * EX; stroke(g, 26, up ? [[x - w, EY + 16], [x, EY - 46, x + w, EY + 16]] : [[x - w, EY - 14], [x, EY + 40, x + w, EY - 14]]); } }
function eyesSqueeze(g) { for (const sd of [-1, 1]) { const x = sd * EX; stroke(g, 26, [[x - sd * 58, EY - 40], [x + sd * 34, EY], [x - sd * 58, EY + 40]]); } }
function eyesSpiral(g) { for (const sd of [-1, 1]) { const x = sd * EX; g.strokeStyle = INK; g.lineWidth = 14; g.beginPath(); for (let a = 0; a < 16; a += 0.2) g.lineTo(x + Math.cos(a) * a * 4.2, EY + Math.sin(a) * a * 4.2); g.stroke(); } }
function brows(g, o = {}) { const y = o.y ?? -128, tilt = o.tilt || 0, w = o.w || 70, lw = o.lw || 30, arch = o.arch ?? 10;
  // tilt > 0: inner ends down (angry), tilt < 0: inner ends up (worried)
  for (const sd of [-1, 1]) { const x = sd * EX; stroke(g, lw, [[x - sd * w, y - tilt * 22], [x, y - arch + 0, x + sd * w, y + tilt * 22]]); } }
const blush = (g, a = 0.45, col = '255,110,110') => { for (const sd of [-1, 1]) { const rg = g.createRadialGradient(sd * 205, 95, 4, sd * 205, 95, 72); rg.addColorStop(0, `rgba(${col},${a})`); rg.addColorStop(1, `rgba(${col},0)`); g.fillStyle = rg; g.fillRect(sd * 205 - 80, 15, 160, 160); }
  g.strokeStyle = `rgba(200,60,60,${a * 1.4})`; g.lineWidth = 7; for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(sd * 180 + i * 20 - 8, 112); g.lineTo(sd * 180 + i * 20 + 8, 80); g.stroke(); } };
function tears(g, n = 2, len = 150) { for (const sd of [-1, 1]) for (let i = 0; i < n; i++) { const x = sd * (EX + 30 + i * 26), y0 = EY + 30;
  g.fillStyle = '#7fd3ff'; g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.moveTo(x - 9, y0); g.quadraticCurveTo(x + sd * 30, y0 + len * 0.55, x + sd * 14, y0 + len); g.quadraticCurveTo(x + sd * 46, y0 + len * 0.5, x + 9, y0); g.closePath(); g.fill(); g.stroke(); } }
function sweat(g) { g.fillStyle = '#8fdcff'; g.strokeStyle = INK; g.lineWidth = 8; for (const [x, y, s] of [[270, -170, 1], [310, -60, 0.7]]) { g.beginPath(); g.moveTo(x, y - 55 * s); g.quadraticCurveTo(x + 34 * s, y + 10 * s, x, y + 22 * s); g.quadraticCurveTo(x - 34 * s, y + 10 * s, x, y - 55 * s); g.fill(); g.stroke(); } }
// mouths
const mLine = (g, w = 46, y = 168) => stroke(g, LW, [[-w, y], [0, y + 6, w, y]]);
const mSmile = (g, w = 70, y = 150, d = 40) => stroke(g, LW + 2, [[-w, y], [0, y + d * 2, w, y]]);
const mSmirk = (g, y = 160) => stroke(g, LW + 2, [[-60, y + 6], [20, y + 26, 82, y - 26]]);
const mFrown = (g, w = 52, y = 190) => stroke(g, LW, [[-w, y], [0, y - 40, w, y]]);
const mWavy = (g, y = 175) => { g.strokeStyle = INK; g.lineWidth = LW; g.beginPath(); for (let i = 0; i <= 6; i++) g.lineTo(-72 + i * 24, y + (i % 2 ? -12 : 12)); g.stroke(); };
function mOpen(g, o = {}) { const w = o.w || 92, h = o.h || 110, y = o.y || 120;   // D-shaped open mouth: flat top (teeth) or round
  g.fillStyle = '#5a1618'; g.strokeStyle = INK; g.lineWidth = LW; g.beginPath();
  if (o.round) g.ellipse(0, y + h * 0.5, w * 0.55, h * 0.55, 0, 0, 7); else { g.moveTo(-w, y); g.quadraticCurveTo(0, y - 14, w, y); g.quadraticCurveTo(w * 0.9, y + h * 1.25, 0, y + h * 1.2); g.quadraticCurveTo(-w * 0.9, y + h * 1.25, -w, y); }
  g.fill(); g.save(); g.clip();
  if (o.tongue !== false) { g.fillStyle = '#e8606a'; g.beginPath(); g.ellipse(0, y + h * (o.round ? 0.95 : 1.1), w * 0.55, h * 0.42, 0, 0, 7); g.fill(); }
  if (o.teeth && !o.round) { g.fillStyle = WHITE; g.fillRect(-w, y - 20, w * 2, 44); g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(-w, y + 24); g.lineTo(w, y + 24); g.stroke(); }
  g.restore(); g.lineWidth = LW; g.strokeStyle = INK; g.stroke(); }
function mGrit(g, y = 150) { g.fillStyle = WHITE; g.strokeStyle = INK; g.lineWidth = LW; g.beginPath(); g.roundRect(-82, y, 164, 58, 18); g.fill(); g.stroke(); g.lineWidth = 7; for (const x of [-41, 0, 41]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 58); g.stroke(); } g.beginPath(); g.moveTo(-82, y + 29); g.lineTo(82, y + 29); g.stroke(); }
export function moustache(g) { g.fillStyle = INK; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(0, 92); g.quadraticCurveTo(sd * 70, 62, sd * 118, 112); g.quadraticCurveTo(sd * 70, 96, 0, 120); g.closePath(); g.fill(); } }
export function stubble(g) { g.fillStyle = 'rgba(40,30,30,0.55)'; let s = 3; const R = () => (s = (s * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < 160; i++) { const a = R() * Math.PI, rr = 150 + R() * 70; g.fillRect(Math.cos(a) * rr * 0.9, 60 + Math.sin(a) * rr * 0.75, 5, 5); } }

export const MOODS = {
  neutral: (g, o) => { eyesOpen(g, o); brows(g, { y: -125, arch: 6 }); mLine(g); },
  smug: (g, o) => { eyesOpen(g, { ...o, lid: 0.5, look: o.look || [0.35, 0.1] }); brows(g, { y: -112, tilt: 0.25, arch: 0 }); mSmirk(g); },
  savor: (g) => { eyesArc(g, false); brows(g, { y: -120, tilt: -0.35 }); mSmile(g, 60, 150, 26); blush(g, 0.35); },
  happy: (g, o) => { eyesOpen(g, { ...o, pr: 26 }); brows(g, { y: -140, arch: 18 }); mOpen(g, { w: 80, h: 70, teeth: true, y: 130 }); },
  shock: (g, o) => { eyesOpen(g, { ...o, r: 82, pr: 13, tall: 1.12 }); brows(g, { y: -190, tilt: -0.3, arch: 24, lw: 26 }); mOpen(g, { round: true, w: 70, h: 80, y: 130, tongue: false }); },
  scream: (g, o) => { eyesOpen(g, { ...o, r: 86, pr: 11, tall: 1.15 }); brows(g, { y: -200, tilt: -0.45, arch: 20, lw: 26 }); mOpen(g, { w: 100, h: 140, y: 110, teeth: true }); sweat(g); },
  laugh: (g) => { eyesSqueeze(g); brows(g, { y: -150, tilt: -0.2, arch: 18 }); mOpen(g, { w: 118, h: 110, y: 110, teeth: true }); tears(g, 1, 110); },
  cry_laugh: (g) => { eyesSqueeze(g); brows(g, { y: -150, tilt: -0.35, arch: 18 }); mOpen(g, { w: 124, h: 120, y: 110, teeth: true }); tears(g, 2, 200); blush(g, 0.35); },
  angry: (g, o) => { eyesOpen(g, { ...o, pr: 22, lid: 0.22, lidCol: WHITE }); brows(g, { y: -112, tilt: 1.1, arch: -4, lw: 36 }); mGrit(g); },
  stern: (g, o) => { eyesOpen(g, { ...o, pr: 22, lid: 0.3, lidCol: WHITE }); brows(g, { y: -105, tilt: 0.55, arch: -4, lw: 38, w: 80 }); mFrown(g, 46, 195); },
  worried: (g, o) => { eyesOpen(g, { ...o, pr: 18 }); brows(g, { y: -140, tilt: -0.9, arch: 4 }); mWavy(g); sweat(g); },
  dazed: (g) => { eyesSpiral(g); brows(g, { y: -150, tilt: -0.5 }); mWavy(g, 170); },
  sleepy: (g) => { eyesArc(g, false, 50); mOpen(g, { round: true, w: 40, h: 46, y: 140, tongue: false }); },
  wink: (g, o) => { const look = o.look || [0, 0]; ring(g, EX, EY, ER, ER * 1.08); dot(g, EX + look[0] * 28, EY, 24); stroke(g, 26, [[-EX - 60, EY + 10], [-EX, EY - 40, -EX + 60, EY + 10]]); brows(g, { y: -135, arch: 16 }); mSmirk(g, 150); },
  sad: (g, o) => { eyesOpen(g, { ...o, pr: 22, look: [0, 0.5] }); brows(g, { y: -140, tilt: -0.8 }); mFrown(g); tears(g, 1, 70); },
  hot: (g, o) => { eyesOpen(g, { ...o, r: 84, pr: 11, tall: 1.15 }); brows(g, { y: -200, tilt: -0.4, arch: 20, lw: 26 }); mOpen(g, { w: 112, h: 150, y: 100, teeth: true }); sweat(g); tears(g, 2, 170); },
};

const FACE_K = 1.3;   // features ~30% bigger than first drawn: they must read on a phone at medium distance
export function makeFaces(SR) {
  const cache = new Map();
  function tex(mood, o = {}, c = null) { const key = mood + JSON.stringify(o) + (c?.opts?.moust ? 'm' : '') + (c?.opts?.stubble ? 's' : '');
    if (!cache.has(key)) cache.set(key, SR.faceTex(g => { g.lineCap = 'round'; g.lineJoin = 'round'; g.translate(0, 10); g.scale(FACE_K, FACE_K); if (c?.opts?.stubble) stubble(g); (MOODS[mood] || MOODS.neutral)(g, o); if (c?.opts?.moust && !['laugh', 'cry_laugh', 'scream', 'hot', 'happy'].includes(mood)) moustache(g); }, false, true));
    return cache.get(key); }
  function set(c, mood, o = {}) { c.faceMesh.material.map = tex(mood, o, c); c.mood = mood; }
  // flush the head toward red (spicy / angry / embarrassed); remembers the head's own colour the first time
  function flush(c, k = 1, col = '#ff4a3a') { const u = c.hm.material.uniforms?.base; if (!u) return; if (!c._base0) c._base0 = u.value.clone(); u.value.copy(c._base0).lerp(new (u.value.constructor)(col), Math.max(0, Math.min(1, k)) * 0.75); }
  return { tex, set, flush, MOODS };
}
