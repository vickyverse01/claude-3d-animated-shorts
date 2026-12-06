// story.js — storybook-style demo short "The Royal Taster" (2026-12-06). Original cast and set.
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

// ---------- cast (original characters) ----------
const base = { rick: true, head: 'ball', headCol: '#ffffff', headR: 0.34, flatHead: true, headShape: 'rround', inkPx: 5, headLift: 0.62, headFwd: 0.12,
  bodyW: 1.0, limbK: 0.62, noodle: true, mitten: true, flatCloth: true, armCol: '#2a1c18', legCol: '#2a1c18', shoeCol: '#2a1c18', shoe: '#111', sole: '#111', face: () => {} };
const taster = SR.build({ ...base, body: 'tube', jacket: '#f08a24', jacket2: '#b85f10', pattern: ['hstripes', '#ffe2b0'], details: ['belt'], beltCol: '#5a2e12', hair: 'bowl', hairCol: '#5c3620' });
const king = SR.build({ ...base, body: 'robe', jacket: '#5b2b8c', jacket2: '#3c1a60', details: ['buttons'], btn: '#f2c443', hat: 'crown', moust: true, headR: 0.36 });
const cook = SR.build({ ...base, body: 'tube', jacket: '#f4f1ea', jacket2: '#d8d2c4', details: ['buttons'], btn: '#c8352f', hat: 'chef', stubble: true });
const lady = SR.build({ ...base, body: 'robe', jacket: '#e2558f', jacket2: '#b03a6c', pattern: ['dots', '#f7b3cf'], hair: 'bun', hairCol: '#2a1a14', pinCol: '#f2c443' });
const noble = SR.build({ ...base, body: 'robe', jacket: '#2f8a5e', jacket2: '#1f6644', details: ['belt'], beltCol: '#e1b54a', hat: 'scholar', hatCol: '#1b2a24' });
const baker = SR.build({ ...base, body: 'tube', jacket: '#3d6fc4', jacket2: '#2a529a', pattern: ['plaid', '#7aa3e6'], hair: 'tuft', hairCol: '#8a8a8a', moust: true });
const guards = [0, 1].map(() => SR.build({ ...base, body: 'tube', jacket: '#8d939c', jacket2: '#666b73', pattern: ['hstripes', '#a7adb5'], details: ['belt'], beltCol: '#7a1f22', hat: 'helmet', plume: '#c8352f' }));
const CAST = [taster, king, cook, lady, noble, baker, ...guards];
CAST.forEach((c, i) => { c.phase = i * 0.37; c.root.scale.setScalar(1.0); });
// spears for the guards
const spearM = new THREE.MeshStandardMaterial({ color: '#6b4329', roughness: 0.8 }), tipM = new THREE.MeshStandardMaterial({ color: '#c9ced6', metalness: 0.8, roughness: 0.25 });
const spears = guards.map(() => { const g = new THREE.Group(); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.4, 6), spearM); s.position.y = 1.2; const tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.25, 6), tipM); tip.position.y = 2.5; g.add(s, tip); scene.add(g); return g; });
// props: spoon, chili bowl
const steel = new THREE.MeshStandardMaterial({ color: '#d9dde2', metalness: 0.85, roughness: 0.25 });
const spoon = new THREE.Group(); { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.2, 6), steel); h.rotation.x = Math.PI / 2; h.position.z = -0.1; const b = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), steel); b.scale.set(1, 0.35, 1.3); spoon.add(h, b); scene.add(spoon); }
const bowl = new THREE.Group(); { const g = new THREE.LatheGeometry([[0, 0], [0.09, 0], [0.12, 0.02], [0.17, 0.09], [0.18, 0.11], [0.165, 0.11], [0.15, 0.08], [0, 0.07]].map(([a, b]) => new THREE.Vector2(a, b)), 28);
  bowl.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#2f5fb8', roughness: 0.35 })));
  const soup = new THREE.Mesh(new THREE.CircleGeometry(0.155, 28), new THREE.MeshStandardMaterial({ color: '#e0261b', emissive: '#7a0a00', emissiveIntensity: 0.6, roughness: 0.3 })); soup.rotation.x = -Math.PI / 2; soup.position.y = 0.095; bowl.add(soup);
  for (let i = 0; i < 5; i++) { const p = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.07, 6), new THREE.MeshStandardMaterial({ color: '#ff3b1f', emissive: '#5a0000' })); p.rotation.z = 1.4 + i; p.position.set(Math.cos(i * 1.3) * 0.08, 0.1, Math.sin(i * 1.3) * 0.08); bowl.add(p); }
  bowl.traverse(m => { m.castShadow = true; }); scene.add(bowl); }

// ---------- layout ----------
const T = HALL.table, SEAT = T.bench;                       // taster on the near bench facing +x, courtiers across
const TP = V(T.x - T.benchDx, 0, -2.3), TYAW = Math.PI / 2;
const CY = -Math.PI / 2, COURT = [[lady, -0.3], [noble, -3.1], [baker, -4.3]].map(([c, z]) => [c, V(T.x + T.benchDx, 0, z)]);
const KING = V(0, 0.66, -19.0), KP = V(0, 0.66 + 0.02, -18.9);
const GUARD = [V(-1.45, 0.66, -18.3), V(1.45, 0.66, -18.3)];
const COOK0 = V(T.x, 0, 1.9);
const PLATE = V(T.x - 0.48, 1.07, -2.3);

// ---------- script: lines → words with times (stand-in timings until the voice is generated: tools/tts.mjs gives real ones) ----------
const LINES = [[0.15, 2.5, 'The king hired one man to taste every meal.'], [2.7, 4.3, 'He loved his job.'], [4.5, 6.5, 'Then the cook made a new soup.'],
  [6.8, 7.8, 'One sip...'], [8.5, 10.0, 'and he went flying.'], [10.4, 12.3, 'The whole court laughed for a week.'], [12.6, 14.1, 'Then the king tried it...']];
const WORDS = []; for (const [a, b, txt] of LINES) { const ws = txt.split(' '), wl = ws.map(w => w.length + 2), tot = wl.reduce((x, y) => x + y, 0); let t = a; ws.forEach((w, i) => { WORDS.push({ w, t }); t += (b - a) * wl[i] / tot; }); }
const DUR = 14.6;
const wordAt = (t) => { let cur = null; for (const w of WORDS) if (t >= w.t) cur = w; return cur && t - cur.t < 1.0 ? cur : null; };

// ---------- shots ----------
let shakeOff = new THREE.Vector3();
function look(p, tg, fov = 40, roll = 0) { camera.position.copy(p).add(shakeOff); camera.up.set(0, 1, 0); camera.lookAt(tg.clone().add(shakeOff.clone().multiplyScalar(0.5))); if (roll) camera.rotateZ(roll); camera.fov = fov; camera.aspect = WW / HH; camera.updateProjectionMatrix(); }
const SHOTS = []; const shot = (t0, fn, o = {}) => SHOTS.push({ t0, fn, xf: 0.3, ...o });
let fxq = [];                                                 // per-frame 2D effects queued by the shot: [fn, ...args]
const fx = (name, ...a) => fxq.push([name, a]);
const headTop = (c, k = 1.1) => c.head.getWorldPosition(new THREE.Vector3()).add(V(0, (c.opts.headR || 0.3) * c.root.scale.x * k, 0));
const headC = c => c.head.getWorldPosition(new THREE.Vector3());

// common staging, called by every shot so cuts never show a stale pose
function stage(t, o = {}) {
  // taster on the bench
  if (!o.noTaster) { A.place(taster, TP.x, 0, TP.z, TYAW); A.base(taster, t); A.sit(taster, SEAT); F.set(taster, 'neutral'); }
  // courtiers across the table chatting
  for (const [c, P] of COURT) { A.place(c, P.x, 0, P.z, CY); A.base(c, t); A.sit(c, SEAT); A.head(c, Math.sin(t * 0.8 + c.phase * 5) * 0.25); F.set(c, 'neutral', { look: [Math.sin(t + c.phase) * 0.5, 0] }); }
  // king, guards
  A.place(king, KP.x, KP.y, KP.z, 0); A.base(king, t); A.sit(king, KP.y + 0.52); F.set(king, 'smug');
  GUARD.forEach((P, i) => { const g = guards[i]; A.place(g, P.x, P.y, P.z, 0); A.base(g, t); F.set(g, 'stern'); A.arm(g, i ? 'Left' : 'Right', A.Lw(g, i ? 0.32 : -0.32, 1.05, 0.12)); spears[i].position.set(P.x + (i ? 0.33 : -0.33), P.y, P.z + 0.13); });
  A.place(cook, COOK0.x, 0, COOK0.z, Math.PI); A.base(cook, t); F.set(cook, 'happy');
  bowl.visible = false; spoon.visible = false;
}
function spoonIn(c, side = 'Right') { const hd = c.bone(side + 'Hand'); hd.updateMatrixWorld(true); const p = SR.wp(hd); spoon.visible = true; spoon.position.copy(p).add(V(0, 0.02, 0)); spoon.lookAt(headC(c)); }

// A — establish: crane down the hall toward the table, the king far behind
shot(0.0, (t) => { stage(t); const u = eio(t / 1.5);
  A.toMouth(taster, 0.5 + 0.5 * Math.sin(t * 4), PLATE); spoonIn(taster); F.set(taster, 'savor');
  look(vl(V(-2.4, 6.5, 6.5), V(-0.6, 2.4, 2.2), u), vl(V(1.6, 0.6, -9), V(2.4, 1.0, -6), u), 46); }, { xf: 0 });
// A2 — king (deep background): smug on the throne, guards
shot(1.35, (t) => { stage(t); const u = (t - 1.35) / 1.3; A.toMouth(taster, 0.5, PLATE);
  look(vl(V(0.5, 2.0, -13.6), V(0.25, 1.85, -14.4), u), V(0, 1.75, -18.9), 36); });
// B — hero medium: the taster loves his job (savor, sparkle), slow push in
shot(2.6, (t) => { stage(t); const a = t - 2.6, k = 0.5 + 0.5 * Math.sin(a * 5);
  A.lean(taster, 0.05); A.toMouth(taster, k, PLATE); spoonIn(taster); F.set(taster, a > 0.3 ? 'savor' : 'happy'); A.head(taster, 0, -0.05, 0.08 * Math.sin(a * 3));
  if (a > 0.7) fx('sparkle', headTop(taster, 0.4).add(V(0, 0, 0.35)), (a - 0.7) % 0.8);
  const hc = headC(taster); look(vl(V(hc.x + 2.6, hc.y + 0.4, hc.z + 1.05), V(hc.x + 2.2, hc.y + 0.3, hc.z + 0.9), ease(a / 1.9)), hc.clone().add(V(0, -0.35, 0)), 40); });
// C — the cook slides a red bowl across the table; low angle; steam
shot(4.45, (t) => { stage(t); const a = t - 4.45, u = eio((a - 0.35) / 0.9);
  A.place(cook, T.x - 0.05, 0, 1.7, Math.PI); A.base(cook, t); A.arm(cook, 'Right', vl(V(T.x - 0.25, 1.1, 1.05), V(T.x - 0.25, 1.1, 0.75), u), A.dirW(cook, -1, -0.5, 0));
  bowl.visible = true; bowl.position.copy(vl(V(T.x - 0.25, 1.05, 1.0), V(T.x - 0.42, 1.05, -2.3), u)); bowl.rotation.y = a * 3 * (1 - u);
  F.set(cook, 'happy'); F.set(taster, a > 1.3 ? 'happy' : 'neutral', { look: [0.8, 0.3] }); A.head(taster, 0.5 * ease((a - 0.2) / 0.5) - 0.5 * ease((a - 1.2) / 0.4));
  if (u > 0.05 && u < 0.98) fx('motionLines', bowl.position.clone().add(V(0, 0.07, 0)), [0, 1], Math.sin(u * Math.PI) * 0.9, { n: 4, spread: 50, len: 200 });
  fx('steam', bowl.position.clone().add(V(0, 0.15, 0)), t, { k: 0.9 });
  look(vl(V(T.x + 0.2, 2.3, -4.6), V(T.x + 0.1, 2.2, -4.3), a / 2), vl(V(T.x - 0.3, 1.0, -0.6), V(T.x - 0.55, 1.0, -1.9), u), 44); });
// D — ECU: one sip... the face goes red, speed lines, steam, "!!"
shot(6.6, (t) => { stage(t); const a = t - 6.6, sip = eio(a / 0.45), hot = clamp((a - 0.75) / 0.4);
  bowl.visible = true; bowl.position.copy(V(T.x - 0.42, 1.05, -2.3)); F.set(taster, hot > 0 ? 'hot' : a > 0.45 ? 'savor' : 'neutral', { look: [0, 0.6] });
  if (hot <= 0) { A.toMouth(taster, sip, bowl.position.clone().add(V(0, 0.12, 0))); spoonIn(taster); } else { A.cheeks(taster, hot); A.lean(taster, -0.2 * hot); }
  F.flush(taster, hot); shakeOff = shake(t, 7.38, 0.035, 0.6);
  if (hot > 0) { fx('speedLines', a - 0.75, { life: 1.2, cy: 0.38 }); fx('steam', headTop(taster, 0.7), t, { k: hot }); fx('pop', headTop(taster, 1.6).add(V(0, 0.0, 0.25)), '!!', a - 0.8, { life: 1.0 }); }
  const hc = headC(taster); look(vl(V(hc.x + 2.3, hc.y + 0.1, hc.z + 0.95), V(hc.x + (hot > 0 ? 1.85 : 2.0), hc.y + 0.05, hc.z + (hot > 0 ? 0.78 : 0.85)), hot > 0 ? eio(hot * 2) : a / 0.7), hc.clone().add(V(0, -0.06, 0)), 36, hot * 0.06); });
// E — wide side: he launches backwards off the bench, arcs, lands: burst, puffs, shake, flash
const LAUNCH = 8.45, LAND = 9.35;
shot(8.4, (t) => { stage(t); const a = t - LAUNCH, u = clamp(a / (LAND - LAUNCH));
  bowl.visible = true; bowl.position.copy(V(T.x - 0.42, 1.05, -2.3));
  if (a < 0) { A.cheeks(taster, 1); F.set(taster, 'hot'); F.flush(taster, 1); }
  else { const x = TP.x - 1.8 * u, y = Math.sin(u * Math.PI) * 0.55 + (1 - u) * 0.0, pitch = -1.45 * eio(u) - (u < 1 ? 0.6 * Math.sin(u * Math.PI) : 0);
    A.place(taster, x, Math.max(0, y) + (u >= 1 ? 0.02 : 0), TP.z, TYAW, pitch); A.base(taster, t); if (u < 1) { A.flail(taster, t, 1); A.kick(taster, 0.4 + 0.6 * u); F.set(taster, 'scream'); F.flush(taster, 1 - u * 0.3); }
    else { A.kick(taster, 0.25); A.armsUp(taster, 0.3, 0); F.set(taster, 'dazed'); F.flush(taster, 0.6); }
    if (u > 0 && u < 1) fx('motionLines', headC(taster), [-1, -0.25 + u * 0.8], 1, { n: 6, spread: 90, len: 320 });
    fx('burst', V(TP.x - 2.0, 0.25, TP.z), t - LAND); fx('puffs', V(TP.x - 1.9, 0.05, TP.z), t - LAND); fx('flash', t - LAND);
    if (u >= 1) fx('pop', headTop(taster, 0.2).add(V(0, 0.25, 0)), '★', t - LAND - 0.15, { life: 1.0, col: '#fff3a0', size: 90 }); }
  for (const [c] of COURT) F.set(c, a > 0.25 ? 'shock' : 'neutral');
  shakeOff = shake(t, LAND, 0.08, 0.5);
  look(vl(V(TP.x - 1.6, 1.25, TP.z + 6.4), V(TP.x - 1.9, 1.15, TP.z + 5.8), clamp((t - 8.4) / 1.9)), V(TP.x - 1.6, 0.7, TP.z - 0.1), 44); }, { xf: 0 });
// F — the whole court laughs, pounding the table (handheld)
shot(10.3, (t) => { stage(t, { noTaster: true }); cook.root.visible = false; const a = t - 10.3;
  A.place(taster, TP.x - 1.8, 0.02, TP.z, TYAW, -1.45); A.base(taster, t); A.kick(taster, 0.25); F.set(taster, 'dazed');
  bowl.visible = true; bowl.position.copy(V(T.x - 0.42, 1.05, -2.3));
  for (const [c, P0] of COURT) { const P = V(P0.x, 0, { [lady.root.id]: -1.75, [noble.root.id]: -2.65, [baker.root.id]: -3.55 }[c.root.id]); A.place(c, P.x, 0, P.z, CY); A.base(c, t); A.sit(c, SEAT); A.laugh(c, t, { pound: V(T.x + 0.45, 1.12, P.z + 0.15) }); F.set(c, Math.sin(t * 3 + c.phase * 4) > -0.3 ? 'cry_laugh' : 'laugh'); }
  const hh = V(Math.sin(t * 2.1) * 0.03, Math.sin(t * 2.7) * 0.02, 0);
  look(vl(V(T.x - 2.1, 1.95, -2.2), V(T.x - 1.85, 1.85, -2.5), a / 2.2).add(hh), V(T.x + 1.15, 1.25, -2.65), 54); });
// G — the king laughs... then tries it: red, steam, cut (loops back to the start)
shot(12.4, (t) => { stage(t); const a = t - 12.4, hot = clamp((a - 1.25) / 0.35);
  bowl.visible = true; bowl.position.copy(V(KP.x + 0.32, KP.y + 0.98, KP.z + 0.5)); A.arm(king, 'Left', V(KP.x + 0.3, KP.y + 1.0, KP.z + 0.5));
  if (a < 1.2) { A.laugh(king, t, { wild: 0.6 }); F.set(king, 'laugh'); } else { A.cheeks(king, hot); F.set(king, 'hot'); F.flush(king, hot); fx('steam', headTop(king, 1.2), t, { k: hot }); fx('speedLines', a - 1.25, { life: 1.0, cy: 0.36 }); }
  shakeOff = shake(t, 13.65, 0.03, 0.5);
  const hc = headC(king); look(vl(V(hc.x + 0.7, hc.y + 0.1, hc.z + 3.6), V(hc.x + 0.45, hc.y + 0.05, hc.z + (hot > 0 ? 2.3 : 3.0)), hot > 0 ? eio(hot) : a / 1.2 * 0.3), hc.clone().add(V(0, hot > 0 ? -0.1 : -0.2, 0)), 40); });

// cast review: story.html?lineup=1[&mood=laugh] → everyone in a row on the carpet (check proportions, hats, faces before a render)
if (Q.has('lineup')) { SHOTS.length = 0; shot(0, (t) => { stage(t); const L = [taster, king, cook, lady, noble, baker, guards[0]], m = Q.get('mood') || 'neutral';
  L.forEach((c, i) => { const x = (i - (L.length - 1) / 2) * 0.95; A.place(c, x, 0, -6, 0); A.base(c, t); F.set(c, m); });
  look(V(0, 1.3, 0.2), V(0, 1.05, -6), 48); }, { xf: 0 }); }

// ---------- frame ----------
const out = document.createElement('canvas'); out.width = WW; out.height = HH; document.body.appendChild(out); const og = out.getContext('2d');
const FXR = makeFX(og, WW, HH, camera);
function renderShot(S, t) { shakeOff = new THREE.Vector3(); fxq = []; CAST.forEach(c => F.flush(c, 0)); S.fn(t); CAST.forEach(c => SR.updateLimbs(c)); HALL.update(t);
  U.uTime.value = t; post.render(); const q = fxq; return q; }
function drawFX(q) { for (const [n, a] of q) FXR[n](...a); }
function frame(t) {
  let i = 0; for (let k = 0; k < SHOTS.length; k++) if (t >= SHOTS[k].t0) i = k; const S = SHOTS[i];
  og.clearRect(0, 0, WW, HH);
  if (i > 0 && S.xf > 0 && t < S.t0 + S.xf) { const q0 = renderShot(SHOTS[i - 1], t); og.drawImage(canvas, 0, 0); drawFX(q0); const q1 = renderShot(S, t); og.globalAlpha = ease((t - S.t0) / S.xf); og.drawImage(canvas, 0, 0); og.globalAlpha = 1; drawFX(q1); }
  else { const q = renderShot(S, t); og.drawImage(canvas, 0, 0); drawFX(q); }
  if (!Q.has('nocap')) { const w = wordAt(t); if (w) FXR.caption(w.w, t - w.t, { y: 0.7 }); }
  return out.toDataURL('image/jpeg', 0.92);
}
await document.fonts.load('900 64px Inter').catch(() => {});
window.DUR = Math.min(DUR, +(Q.get('dur') || 1e9)); window.frame = frame; window.WORDS = WORDS; window.ready = true;
