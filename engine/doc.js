// doc.js — 3D animated DOCUMENTARY sample in the storybook style (2026-12-06): "The Feast of the Pheasant" (Lille, 17 Feb 1454).
// Facts (checked): Philip the Good, Duke of Burgundy, held the feast to rally a crusade after the fall of Constantinople (1453);
// musicians played from inside an enormous pie (24 per Wikipedia; some chronicles say 28); the nobles swore the "Oath of the Pheasant"; the
// crusade never took place. Documentary tools on top of story.js: FX.titleCard (place/date stamp), FX.mapCard (animated parchment map),
// FX.notes. Same frame API: doc.html?w=1080&h=1920 ; PAGE=doc.html node render.cjs out/doc.mp4 1080 1920 30
// (story.js header follows)
// What it shows off (all learned from references/STYLE-STUDY-2026-12.md):
//   big readable faces that change with the words · robe/tube bodies, hats and hair for identity · a FULL detailed set
//   (toon/sets.js) with painterly ink edges · broad acting (sit, sip, launch backwards off a bench, laugh-pounding)
//   · 2D action FX (speed lines, motion lines, impact burst, puffs, steam, "!" pops, flash, shake) · short dissolves between
//   shots · word-pop captions at y≈0.70 burned in · a cliffhanger last line that loops into the first.
// story.html?w=1080&h=1920 ; window.frame(t) → jpeg dataURL ; render: PAGE=story.html node render.cjs out/story.mp4 1080 1920 30
import * as THREE from 'three';
import { makeStickRig } from './stickrig.js';
import { makePost } from './post.js';
import { makeFaces } from './toon/faces.js';
import { makeFX, shake } from './toon/fx.js';
import { makeActing } from './toon/act.js';
import { greatHall } from './toon/sets.js';

const Q = new URLSearchParams(location.search);
const WW = +(Q.get('w') || 540), HH = +(Q.get('h') || 960);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const eio = x => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const lerp = (a, b, k) => a + (b - a) * k;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const vl = (a, b, k) => a.clone().lerp(b, k);

// ---------- renderer, set, post ----------
const canvas = document.createElement('canvas'); canvas.width = WW; canvas.height = HH;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setSize(WW, HH, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(40, WW / HH, 0.05, 200);
const SR = await makeStickRig(scene, './assets/rigs/Xbot.glb'); SR.setInkRes(WW, HH);
const F = makeFaces(SR), A = makeActing(SR);
const HALL = greatHall(scene);
const post = makePost({ renderer, scene, camera, W: WW, H: HH });
const U = post.grade.uniforms;
// storybook grade: brighter + more saturated than the office look (the references sit at luma 120–140)
renderer.toneMappingExposure = 1.15; U.uSat.value = 1.22; U.uCon.value = 1.08; U.uWarm.value = 0.08; U.uTeal.value = 0.12; U.uVig.value = 0.78; U.uMul.value.set(1.02, 1.0, 0.98);
post.bloomPass.threshold = 0.85; post.bloomPass.strength = 0.45;
if (!Q.has('noink')) post.addInk({ px: 1.6, thr: 0.03, amt: 0.8, far: 30 });

// ---------- cast ----------
const base = { rick: true, head: 'ball', headCol: '#ffffff', headR: 0.34, flatHead: true, headShape: 'rround', inkPx: 5, headLift: 0.62, headFwd: 0.12,
  bodyW: 1.0, limbK: 0.62, noodle: true, mitten: true, flatCloth: true, armCol: '#2a1c18', legCol: '#2a1c18', shoeCol: '#2a1c18', shoe: '#111', sole: '#111', face: () => {} };
// Philip the Good famously dressed in black: black robe, gold chain (buttons), ducal crown
const duke = SR.build({ ...base, body: 'robe', jacket: '#1d1b22', jacket2: '#0f0e13', details: ['buttons', 'belt'], btn: '#f2c443', beltCol: '#d9a83a', hat: 'crown', moust: true, headR: 0.36 });
const knightCols = [['#c8352f', '#7a1f22'], ['#2f5fb8', '#f2c443'], ['#e1b54a', '#2f8a5e']];
const knights = knightCols.map(([pl, belt]) => SR.build({ ...base, body: 'tube', jacket: '#8d939c', jacket2: '#666b73', pattern: ['hstripes', '#a7adb5'], details: ['belt'], beltCol: belt, hat: 'helmet', plume: pl, stubble: pl === '#2f5fb8' }));
const lady = SR.build({ ...base, body: 'robe', jacket: '#7a3fb0', jacket2: '#55287f', pattern: ['dots', '#c9a2ef'], hair: 'bun', hairCol: '#5a3015', pinCol: '#f2c443' });
const scholar = SR.build({ ...base, body: 'robe', jacket: '#2f8a5e', jacket2: '#1f6644', details: ['belt'], beltCol: '#e1b54a', hat: 'scholar', hatCol: '#1b2a24', moust: true });
const musicians = [['bowl', '#5c3620', '#e5483a'], ['tuft', '#2a1a14', '#f2cf2c'], ['quiff', '#8a4a20', '#2fb3a6']].map(([hair, hc, j]) => SR.build({ ...base, body: 'tube', jacket: j, jacket2: j, hair, hairCol: hc }));
const CAST = [duke, ...knights, lady, scholar, ...musicians];
CAST.forEach((c, i) => { c.phase = i * 0.41; c.root.scale.setScalar(1.0); }); musicians.forEach(m => m.root.scale.setScalar(0.34));
const gold = new THREE.MeshStandardMaterial({ color: '#e7b343', metalness: 0.75, roughness: 0.3, emissive: '#4a2e00', emissiveIntensity: 0.3 });
const trumpets = musicians.map(() => { const g = new THREE.Group(); const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 8), gold); tube.rotation.x = Math.PI / 2; tube.position.z = 0.11; const bell = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.07, 16, 1, true), gold); bell.rotation.x = -Math.PI / 2; bell.position.z = 0.24; g.add(tube, bell); scene.add(g); return g; });
// the giant pie: crust walls, crimped rim, lattice lid that blows off
const T = HALL.table, SEAT = T.bench, PIE = V(T.x, 1.05, -1.4);
const crustTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#d8913d'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${Math.random() > 0.5 ? '120,60,10' : '255,220,150'},0.18)`; g.beginPath(); g.arc(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 5, 0, 7); g.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
const crustM = new THREE.MeshStandardMaterial({ map: crustTex, roughness: 0.7, color: '#ffffff' });
const pie = new THREE.Group(); pie.position.copy(PIE); scene.add(pie);
{ const wall = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.44, 0.34, 40, 1, true), crustM); wall.material.side = THREE.DoubleSide; wall.position.y = 0.17; pie.add(wall);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.045, 10, 48), crustM); rim.rotation.x = Math.PI / 2; rim.position.y = 0.34; rim.scale.z = 1.4; pie.add(rim);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.58, 0.03, 40), gold); plate.position.y = 0.015; pie.add(plate);
  const inside = new THREE.Mesh(new THREE.CircleGeometry(0.46, 32), new THREE.MeshStandardMaterial({ color: '#4a2a12', roughness: 1 })); inside.rotation.x = -Math.PI / 2; inside.position.y = 0.12; pie.add(inside);
  pie.traverse(m => { m.castShadow = m.receiveShadow = true; }); }
const lid = new THREE.Group(); scene.add(lid);
{ const top = new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 10, 0, Math.PI * 2, 0, 0.5), crustM); top.scale.y = 0.6; top.position.y = -0.21; lid.add(top);
  for (let i = -3; i <= 3; i++) for (const r of [0, Math.PI / 2]) { const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.9 * Math.cos(Math.asin(Math.abs(i) / 4)), 0.025, 0.05), new THREE.MeshStandardMaterial({ color: '#b86a24', roughness: 0.7 })); s2.rotation.y = r; s2.position.set(r ? i * 0.11 : 0, 0.0, r ? 0 : i * 0.11); if (r) s2.position.set(i * 0.11, 0.0, 0); else s2.position.set(0, 0.0, i * 0.11); lid.add(s2); }
  lid.traverse(m => { m.castShadow = true; }); }
// the pheasant: copper body, green-blue neck, white ring, red face, long barred tail, gold jewelled collar, on a gold platter
const pheasant = new THREE.Group(); scene.add(pheasant); const PH = V(T.x - 0.05, 1.07, -0.15);
const ph = {}; { const M = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55 }); const body = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14), M('#b5652a')); body.scale.set(0.9, 0.85, 1.4); body.position.y = 0.17; pheasant.add(body);
  for (const sd of [-1, 1]) { const w = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 10), M('#7a4220')); w.scale.set(0.35, 0.7, 1.35); w.position.set(sd * 0.1, 0.19, -0.03); w.rotation.x = 0.15; pheasant.add(w); }
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 10), M('#d9853a')); chest.position.set(0, 0.17, 0.1); pheasant.add(chest);
  const neck = new THREE.Group(); neck.position.set(0, 0.24, 0.12); pheasant.add(neck); ph.neck = neck;
  const nk = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.04, 0.16, 12), M('#1f6b5a')); nk.position.y = 0.07; neck.add(nk);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.014, 6, 16), M('#ffffff')); ring.rotation.x = Math.PI / 2; ring.position.y = 0.0; neck.add(ring);
  const hd = new THREE.Mesh(new THREE.SphereGeometry(0.038, 16, 12), M('#1d4d63')); hd.position.y = 0.17; neck.add(hd);
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 10), M('#d8261c')); face.position.set(0, 0.17, 0.035); face.scale.set(1.4, 1, 0.6); neck.add(face);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 6), M('#111')); for (const sd of [-1, 1]) { const e = eye.clone(); e.position.set(sd * 0.03, 0.185, 0.035); neck.add(e); }
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.05, 8), M('#e8c060')); beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.165, 0.07); neck.add(beak);
  const tailT = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#c7924e'; g.fillRect(0, 0, 64, 256); g.fillStyle = '#4a2a12'; for (let y = 0; y < 256; y += 22) g.fillRect(0, y, 64, 6); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.75, 4), new THREE.MeshStandardMaterial({ map: tailT, roughness: 0.6 })); tail.rotation.x = -Math.PI / 2 - 0.35; tail.position.set(0, 0.28, -0.48); tail.scale.set(1, 1, 0.3); pheasant.add(tail); ph.tail = tail;
  for (const sd of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.1, 6), M('#8a6a4a')); leg.position.set(sd * 0.05, 0.06, 0.02); pheasant.add(leg); }
  const col = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 8, 24), gold); col.rotation.x = Math.PI / 2 - 0.3; col.position.set(0, 0.24, 0.12); pheasant.add(col);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, gem = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), new THREE.MeshBasicMaterial({ color: ['#e2263a', '#2a6be2', '#20b060'][i % 3] })); gem.position.set(Math.cos(a) * 0.062, 0.24, 0.12 + Math.sin(a) * 0.062); pheasant.add(gem); }
  const platter = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.26, 0.03, 32), gold); platter.position.y = 0.015; pheasant.add(platter);
  pheasant.traverse(m => { m.castShadow = true; }); pheasant.position.copy(PH); pheasant.rotation.y = -Math.PI / 2 - 0.4; }

// ---------- script (stand-in timings; tools/tts.mjs gives real ones) ----------
const LINES = [[0.2, 3.0, 'In 1454, a duke hid 24 musicians inside a pie.'], [3.15, 4.8, 'And they played from inside it.'], [5.0, 7.6, 'This was the Feast of the Pheasant, in Lille.'],
  [7.8, 10.0, 'A year earlier, Constantinople had fallen.'], [10.2, 12.6, 'So Duke Philip wanted a crusade.'], [12.8, 15.0, 'Every knight swore an oath on a pheasant.'], [15.2, 17.7, 'But not one of them ever left Lille...']];
const WORDS = []; for (const [a, b, txt] of LINES) { const ws = txt.split(' '), wl = ws.map(w => w.length + 2), tot = wl.reduce((x, y) => x + y, 0); let t = a; ws.forEach((w, i) => { WORDS.push({ w, t }); t += (b - a) * wl[i] / tot; }); }
const DUR = 18.2;
const wordAt = (t) => { let cur = null; for (const w of WORDS) if (t >= w.t) cur = w; return cur && t - cur.t < 1.0 ? cur : null; };
// global documentary overlays (independent of shots, so they ride across dissolves)
const CARDS = [['titleCard', 0.3, 'LILLE · 1454', { life: 2.7, sub: 'DUCHY OF BURGUNDY' }], ['titleCard', 5.2, 'THE FEAST OF THE PHEASANT', { life: 2.4, size: 54, sub: '17 FEBRUARY 1454' }]];

// ---------- shots ----------
let shakeOff = new THREE.Vector3();
function look(p, tg, fov = 40, roll = 0) { camera.position.copy(p).add(shakeOff); camera.up.set(0, 1, 0); camera.lookAt(tg.clone().add(shakeOff.clone().multiplyScalar(0.5))); if (roll) camera.rotateZ(roll); camera.fov = fov; camera.aspect = WW / HH; camera.updateProjectionMatrix(); }
const SHOTS = []; const shot = (t0, fn, o = {}) => SHOTS.push({ t0, fn, xf: 0.3, ...o });
let fxq = []; const fx = (name, ...a) => fxq.push([name, a]);
const headTop = (c, k = 1.1) => c.head.getWorldPosition(new THREE.Vector3()).add(V(0, (c.opts.headR || 0.3) * c.root.scale.x * k, 0));
const headC = c => c.head.getWorldPosition(new THREE.Vector3());
const KN = [-2.9, -3.6, -4.3].map(z => V(T.x + T.benchDx, 0, z)), NEAR = [[lady, -2.6], [scholar, -4.7]];
const DUKE = V(T.x, 0, 1.75);
const BURST = 3.35;
function stage(t, o = {}) {
  knights.forEach((c, i) => { A.place(c, KN[i].x, 0, KN[i].z, -Math.PI / 2); A.base(c, t); A.sit(c, SEAT); A.head(c, Math.sin(t * 0.7 + i * 2) * 0.2); F.set(c, 'neutral', { look: [Math.sin(t + i) * 0.4, 0] }); });
  for (const [c, z] of NEAR) { A.place(c, T.x - T.benchDx, 0, z, Math.PI / 2); A.base(c, t); A.sit(c, SEAT); F.set(c, 'happy'); }
  A.place(duke, DUKE.x, 0, DUKE.z, Math.PI); A.base(duke, t); F.set(duke, 'smug');
  // pie + musicians: hidden inside until the burst, then up and playing
  const up = eio((t - BURST) / 0.3), a = t - BURST;
  if (a < 0) { lid.position.copy(PIE).add(V(0, 0.36, 0)); lid.rotation.set(0, 0, 0); } else { const u = Math.min(a, 0.9); lid.position.copy(PIE).add(V(-0.9 * u, 0.36 + 2.6 * u - 3.2 * u * u, 0.2 * u)); lid.rotation.set(u * 5, 0, u * 3); lid.visible = a < 0.9; }
  musicians.forEach((m, i) => { const ang = i / 3 * Math.PI * 2 + 0.4, P = PIE.clone().add(V(Math.cos(ang) * 0.2, 0, Math.sin(ang) * 0.2)); const yaw = Math.atan2(P.x - PIE.x, P.z - PIE.z);
    A.place(m, P.x, 0.5 + 0.55 * up + (a > 0.3 ? 0.02 * Math.abs(Math.sin(t * 8 + i)) : 0), P.z, yaw); A.base(m, t); m.root.visible = up > 0;
    const mouth = headC(m).add(A.dirW(m, 0, -0.03, 0.13)); A.arm(m, 'Right', mouth.clone().add(A.dirW(m, -0.03, -0.02, 0.12))); A.arm(m, 'Left', mouth.clone().add(A.dirW(m, 0.03, -0.03, 0.17)));
    F.set(m, a > 0.2 ? 'happy' : 'shock'); trumpets[i].visible = up > 0; trumpets[i].scale.setScalar(1.4); trumpets[i].position.copy(mouth); trumpets[i].quaternion.copy(m.root.quaternion); trumpets[i].rotateX(-0.25); });
  pheasant.visible = true; ph.neck.rotation.x = 0.15 * Math.sin(t * 3.1) + (Math.sin(t * 1.3) > 0.7 ? 0.35 : 0); ph.tail.rotation.z = 0.05 * Math.sin(t * 2);
}
// A — crane down the hall to the feast; date stamp
shot(0.0, (t) => { stage(t); const u = eio(t / 1.9); look(vl(V(-2.4, 6.2, 6.0), V(-0.4, 2.6, 2.0), u), vl(V(1.8, 0.6, -8), V(2.8, 1.0, -3.5), u), 46); }, { xf: 0 });
// A2 — push in on the giant pie, knights behind it
shot(1.9, (t) => { stage(t); const u = ease((t - 1.9) / 1.3); look(vl(V(T.x - 2.5, 2.35, 0.9), V(T.x - 2.0, 2.15, 0.3), u), PIE.clone().add(V(0.3, 0.35, -0.6)), 40); });
// B — the pie bursts: lid flies, burst + flash + shake, musicians pop up and play, everyone stunned then delighted
shot(3.15, (t) => { stage(t); const a = t - BURST; shakeOff = shake(t, BURST, 0.04, 0.4);
  if (a > 0 && a < 0.7) fx('motionLines', lid.position.clone(), [-0.5, -1], 1 - a / 0.7, { n: 5, spread: 70, len: 200 });
  fx('burst', PIE.clone().add(V(0, 0.4, 0)), a, { r: 150 }); fx('flash', a, { a: 0.5 }); if (a > 0.3) fx('notes', PIE.clone().add(V(0, 0.75, 0)), t, { n: 5 });
  knights.forEach(c => F.set(c, a < 0 ? 'neutral' : a < 0.7 ? 'shock' : 'happy')); if (a > 0 && a < 0.7) knights.forEach(c => A.armsUp(c, 0.6, t));
  look(vl(V(T.x - 2.6, 1.95, -0.5), V(T.x - 2.3, 1.9, -0.75), ease((t - 3.15) / 1.85)), PIE.clone().add(V(0.05, 0.5, -0.15)), 42); });
// C — the host: Duke Philip at the head of the table, arms open, smug; title card
shot(5.0, (t) => { stage(t); const a = t - 5.0; A.arm(duke, 'Left', A.Lw(duke, 0.55, 1.45 + 0.05 * Math.sin(a * 2), 0.25)); A.arm(duke, 'Right', A.Lw(duke, -0.55, 1.45, 0.25)); F.set(duke, a > 1.4 ? 'happy' : 'smug');
  fx('notes', PIE.clone().add(V(0, 0.75, 0)), t, { n: 3 });
  const hc = headC(duke); look(vl(V(hc.x - 0.7, 1.55, hc.z - 3.4), V(hc.x - 0.5, 1.55, hc.z - 2.8), ease(a / 2.8)), hc.clone().add(V(0, -0.4, 0)), 40); });
// D — map insert: Lille → Constantinople, fire on Constantinople (1453), over a dimmed slow pan of the hall
shot(7.75, (t) => { stage(t); const a = t - 7.75; look(vl(V(-1.5, 3.4, 1.5), V(1.0, 3.2, 1.0), a / 2.4), V(1.5, 1.4, -10), 50);
  fx((g, W, H) => { g.fillStyle = 'rgba(20,10,5,0.5)'; g.fillRect(0, 0, W, H); });
  fx('mapCard', a - 0.1, { life: 2.3, title: '1453', y: 0.38, pins: [{ x: 0.25, y: 0.35, label: 'LILLE' }, { x: 0.74, y: 0.72, label: 'CONSTANTINOPLE' }], route: [0, 1], mark: { pin: 1, kind: 'fire', at: 0.85 } }); }, { xf: 0.25 });
// E — the call to crusade: the duke points to the sky; over the knights' shoulders
shot(10.1, (t) => { stage(t); const a = t - 10.1, k = eio(a / 0.5); A.arm(duke, 'Right', vl(A.Lw(duke, -0.35, 1.0, 0.2), A.Lw(duke, -0.25, 2.05, 0.3), k)); A.arm(duke, 'Left', A.Lw(duke, 0.3, 1.1, 0.25)); F.set(duke, 'stern');
  knights.forEach(c => { A.head(c, 0.5); F.set(c, 'neutral', { look: [0.6, -0.3] }); }); fx('notes', PIE.clone().add(V(0, 0.75, 0)), t, { n: 2 });
  look(vl(V(T.x + 0.35, 1.55, -3.4), V(T.x + 0.3, 1.5, -3.0), ease(a / 2.8)), headC(duke).add(V(0, -0.15, 0)), 40); });
// F — insert: the live pheasant in its jewelled collar
shot(12.75, (t) => { stage(t); const a = t - 12.75; fx('sparkle', PH.clone().add(V(0.05, 0.25, 0.05)), (a - 0.3) % 0.7, { r: 50 });
  look(vl(V(T.x - 2.0, 1.75, 0.55), V(T.x - 1.75, 1.7, 0.4), a / 1.4), PH.clone().add(V(0, 0.22, 0)), 36); }, { xf: 0 });
// G — the oath: three knights raise their hands, low hero angle, the band still playing in the pie
shot(14.1, (t) => { stage(t); const a = t - 14.1, k = eio(a / 0.35);
  knights.forEach((c, i) => { const s = clamp(k - i * 0.15) / (1 - i * 0.15); A.arm(c, 'Right', vl(A.Lw(c, -0.25, 1.0, 0.25), A.Lw(c, -0.45, 2.2, 0.1), s), A.dirW(c, -1, -0.2, -0.3)); A.arm(c, 'Left', A.Lw(c, 0.18, 1.3, 0.3)); F.set(c, 'stern'); });
  fx('notes', PIE.clone().add(V(0, 0.75, 0)), t, { n: 3 });
  look(vl(V(T.x - 2.5, 1.35, -3.6), V(T.x - 2.3, 1.35, -3.6), a / 1.1), V(T.x + 1.15, 1.95, -3.6), 58); }, { xf: 0 });
// H — "but not one of them ever left Lille": hands drop, sweat, worried glances; slow push; hard cut (loops)
shot(15.2, (t) => { stage(t); const a = t - 15.2, d = eio((a - 0.6) / 0.6);
  knights.forEach((c, i) => { A.arm(c, 'Right', vl(A.Lw(c, -0.45, 2.2, 0.1), A.Lw(c, -0.3, 1.25, 0.35), d), A.dirW(c, -1, -0.2, -0.3)); A.head(c, (i - 1) * 0.5 * d); F.set(c, d > 0.3 ? 'worried' : 'stern', { look: [(1 - i) * 0.8, 0] }); if (d > 0.3) fx('sweat', headTop(c, 0.5), t + i * 0.3); });
  look(vl(V(T.x - 2.6, 1.75, -3.6), V(T.x - 2.1, 1.7, -3.6), ease(a / 3)), V(T.x + 1.15, 1.7, -3.6), 52); });

if (Q.has('lineup')) { SHOTS.length = 0; shot(0, (t) => { stage(t); const L = [duke, ...knights, lady, scholar], m = Q.get('mood') || 'neutral';
  L.forEach((c, i) => { const x = (i - (L.length - 1) / 2) * 0.95; A.place(c, x, 0, -6, 0); A.base(c, t); F.set(c, m); }); look(V(0, 1.3, 0.2), V(0, 1.05, -6), 48); }, { xf: 0 }); }

// ---------- frame ----------
const out = document.createElement('canvas'); out.width = WW; out.height = HH; document.body.appendChild(out); const og = out.getContext('2d');
const FXR = makeFX(og, WW, HH, camera);
function renderShot(S, t) { shakeOff = new THREE.Vector3(); fxq = []; CAST.forEach(c => F.flush(c, 0)); S.fn(t); CAST.forEach(c => SR.updateLimbs(c)); HALL.update(t);
  U.uTime.value = t; post.render(); return fxq; }
function drawFX(q) { for (const [n, a] of q) typeof n === 'function' ? n(og, WW, HH, ...a) : FXR[n](...a); }
function frame(t) {
  let i = 0; for (let k = 0; k < SHOTS.length; k++) if (t >= SHOTS[k].t0) i = k; const S = SHOTS[i];
  og.clearRect(0, 0, WW, HH);
  if (i > 0 && S.xf > 0 && t < S.t0 + S.xf) { const q0 = renderShot(SHOTS[i - 1], t); og.drawImage(canvas, 0, 0); drawFX(q0); const q1 = renderShot(S, t); og.globalAlpha = ease((t - S.t0) / S.xf); og.drawImage(canvas, 0, 0); drawFX(q1); og.globalAlpha = 1; }
  else { const q = renderShot(S, t); og.drawImage(canvas, 0, 0); drawFX(q); }
  if (!Q.has('nocap')) { for (const [n, t0, txt, o] of CARDS) FXR[n](txt, t - t0, o); const w = wordAt(t); if (w) FXR.caption(w.w, t - w.t, { y: 0.7 }); }
  return out.toDataURL('image/jpeg', 0.92);
}
await document.fonts.load('900 64px Inter').catch(() => {});
window.DUR = Math.min(DUR, +(Q.get('dur') || 1e9)); window.frame = frame; window.WORDS = WORDS; window.ready = true;
