// "The Man Who Jumped With $200,000" (2026-11-30): the D.B. Cooper hijacking, ~2 min, on this engine. Built from primitives
// like bus.js: a 1971 Portland ticket counter, a three-engine T-tail jet with a rear airstair (cabin, cockpit), the Seattle
// tarmac in the rain, the night forest, an FBI office, the 1980 riverbank.
// cooper.html?w=1080&h=1920 ; window.frame(t) → jpeg dataURL ; timing: films/cooper/timing.json (tools/tts_local.py).
import * as THREE from 'three';
import { makeStickRig } from './stickrig.js';
import { makePost } from './post.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const Q = new URLSearchParams(location.search);
const WW = +(Q.get('w') || 540), HH = +(Q.get('h') || 960);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const eio = x => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const lerp = (a, b, k) => a + (b - a) * k;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const vl = (a, b, k) => a.clone().lerp(b, k);
const u01 = (t, a, b) => clamp((t - a) / (b - a));
for (const [fam, url] of [['Anton', './film/Anton.ttf'], ['InterB', './film/Inter-Black.otf']]) { const f = new FontFace(fam, `url(${url})`); await f.load(); document.fonts.add(f); }

// ---------- timing ----------
const TM = await (await fetch('./films/cooper/timing.json')).json();
const FL = TM.lines.map(l => ({ ...l, words: l.words.map((w, i, a) => ({ w: w.w, t: w.t, e: a[i + 1] ? a[i + 1].t : l.end })) }));
const L = i => FL[i].start, E = i => FL[i].end;
const norm = s => s.toLowerCase().replace(/[^\p{L}\d-]/gu, '');
const wt = (li, word, nth = 0) => { const ws = FL[li].words.filter(x => norm(x.w).startsWith(word)); return ws[nth] ? ws[nth].t : FL[li].start; };
const talking = (li, t) => FL[li].words.some(w => t >= w.t && t < w.t + Math.max(0.1, (w.e - w.t) * 0.7));
const NL = FL.length;
const DUR = E(NL - 1) + 1.4;

// ---------- renderer, lights ----------
const canvas = document.createElement('canvas'); canvas.width = WW; canvas.height = HH; document.body.appendChild(canvas);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setSize(WW, HH, false); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(45, WW / HH, 0.03, 6000);
scene.fog = new THREE.Fog('#0b1326', 40, 260);
const hemi = new THREE.HemisphereLight('#5d74b8', '#1b1a22', 0.7); scene.add(hemi);
const key = new THREE.DirectionalLight('#a9bfff', 1.1); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03; scene.add(key, key.target);
let KEYDIR = V(-0.35, 0.8, -0.5).normalize();
const SR = await makeStickRig(scene, './assets/rigs/Xbot.glb'); SR.setInkRes(WW, HH); SR.setInk('#141216'); SR.setFaceRes(2048);   // near-black outlines + sharper faces (2026-11-30 quality pass)
const post = makePost({ renderer, scene, camera, W: WW, H: HH });
const U = post.grade.uniforms;
post.bloomPass.threshold = 0.95; post.bloomPass.strength = 0.45; post.bloomPass.radius = 0.7;
// a look = grade + lights + sky + fog for one kind of place
const LOOKS = {
  night:    { exp: 1.40, sat: 1.17, warm: 0.05, teal: 0.19, con: 1.07, vig: 0.75, mul: [0.97, 1.0, 1.07], rim: '#9fb8ff', hemi: ['#5d74b8', '#1b1a22', 1.05], key: ['#a9bfff', 1.1], fog: ['#0b1326', 40, 320], sky: [[0.10, 0.13, 0.24], [0.015, 0.025, 0.07]], stars: 1 },
  forest:   { exp: 1.90, sat: 1.12, warm: 0.04, teal: 0.19, con: 1.05, vig: 0.75, mul: [0.96, 1.0, 1.08], rim: '#a8c0ff', hemi: ['#7088c8', '#20242c', 1.95], key: ['#b8c8ff', 1.8], fog: ['#101a2c', 20, 160], sky: [[0.12, 0.15, 0.26], [0.02, 0.03, 0.08]], stars: 1 },
  storm:    { exp: 1.45, sat: 1.02, warm: 0.0, teal: 0.23, con: 1.10, vig: 0.75, mul: [0.95, 1.0, 1.08], rim: '#a8c0ff', hemi: ['#4c5e86', '#141619', 1.12], key: ['#9fb2d8', 0.7], fog: ['#0d1420', 30, 420], sky: [[0.09, 0.11, 0.16], [0.03, 0.04, 0.07]], stars: 0 },
  terminal: { exp: 1.40, sat: 1.20, warm: 0.14, teal: 0.06, con: 1.05, vig: 0.75, mul: [1.03, 1.0, 0.95], rim: '#ffe0b0', hemi: ['#e8dcc4', '#5a4a3a', 1.35], key: ['#ffe2b8', 1.3], fog: ['#a9b4bf', 60, 400], sky: [[0.62, 0.67, 0.72], [0.50, 0.56, 0.64]], stars: 0 },
  cabin:    { exp: 1.40, sat: 1.17, warm: 0.12, teal: 0.09, con: 1.05, vig: 0.75, mul: [1.02, 1.0, 0.97], rim: '#ffe0b0', hemi: ['#d8d0c0', '#3a3028', 1.12], key: ['#ffe8c8', 0.5], fog: ['#7d8794', 60, 500], sky: [[0.55, 0.6, 0.66], [0.42, 0.48, 0.56]], stars: 0 },
  nightcab: { exp: 1.40, sat: 1.14, warm: 0.12, teal: 0.12, con: 1.07, vig: 0.75, mul: [1.02, 1.0, 0.98], rim: '#ffd9a8', hemi: ['#b8ae9c', '#2a2420', 0.90], key: ['#ffe2c0', 0.35], fog: ['#0d1420', 60, 500], sky: [[0.06, 0.08, 0.14], [0.02, 0.03, 0.06]], stars: 0 },
  office:   { exp: 1.35, sat: 1.12, warm: 0.12, teal: 0.10, con: 1.09, vig: 0.75, mul: [1.02, 1.0, 0.96], rim: '#ffd9a8', hemi: ['#b8b0a0', '#2a2420', 0.98], key: ['#ffe2c0', 0.6], fog: ['#20242c', 30, 200], sky: [[0.1, 0.12, 0.16], [0.04, 0.05, 0.08]], stars: 0 },
  day:      { exp: 1.35, sat: 1.24, warm: 0.1, teal: 0.04, con: 1.05, vig: 0.75, mul: [1.02, 1.0, 0.96], rim: '#fff0d0', hemi: ['#bcd4f0', '#6a5c44', 1.50], key: ['#fff0d6', 2.4], fog: ['#b9c9d8', 80, 900], sky: [[0.72, 0.82, 0.92], [0.35, 0.55, 0.85]], stars: 0 },
  dusk:     { exp: 1.40, sat: 1.22, warm: 0.2, teal: 0.10, con: 1.07, vig: 0.75, mul: [1.04, 0.98, 0.96], rim: '#ffc890', hemi: ['#8a7aa0', '#2a2024', 1.05], key: ['#ffb070', 1.2], fog: ['#4a3a4a', 80, 900], sky: [[0.95, 0.55, 0.32], [0.16, 0.14, 0.3]], stars: 0 },
};
let SKY_U = null, STARS = null, MOONM = null, MOONH = null;
function setLook(n) { const l = LOOKS[n]; renderer.toneMappingExposure = l.exp; U.uSat.value = l.sat; U.uWarm.value = l.warm; U.uTeal.value = l.teal; U.uCon.value = l.con; U.uVig.value = l.vig; U.uMul.value.set(...l.mul); SR.RIM.col.value.set(l.rim);
  hemi.color.set(l.hemi[0]); hemi.groundColor.set(l.hemi[1]); hemi.intensity = l.hemi[2]; key.color.set(l.key[0]); key.intensity = l.key[1]; scene.fog.color.set(l.fog[0]); scene.fog.near = l.fog[1]; scene.fog.far = l.fog[2];
  SKY_U.lo.value.set(...l.sky[0]); SKY_U.hi.value.set(...l.sky[1]); STARS.visible = !!l.stars; MOONM.visible = MOONH.visible = !!l.stars; }

// ---------- faces (shared with bus.js: canvas decals drawn in ink on the white head) ----------
// ---------- faces (copied from main.js: canvas decals drawn in ink on the white head) ----------
const IK = '#17141a', WH = '#fbf7ef', PU = '#17141a';   // white heads like RicksClips (user 2026-11-10, after a black-head try)
const EX = 82, LW = 26;   // eyes close together like the RicksClips reference (2026-11-10 compare)   // eyes closer like RicksClips (was 200)
const dotsRing = (g, px = 0, py = 0, r = 1) => { for (const sd of [-1, 1]) { g.fillStyle = WH; g.strokeStyle = IK; g.lineWidth = 18; g.beginPath(); g.ellipse(sd * 150, -6, 72 * r, 80 * r, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = PU; g.beginPath(); g.arc(sd * 150 + px * 22, 4 + py * 22, 30 * r, 0, 7); g.fill(); } }; const dots = (g, px = 0, py = 0, r = 1) => { g.fillStyle = IK; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(sd * EX + px * 20, py * 20, 24 * r, 30 * r, 0, 0, 7); g.fill(); g.fillStyle = WH; g.beginPath(); g.arc(sd * EX + px * 20 + 7, py * 20 - 10, 0.1 * r, 0, 7); g.fill(); g.fillStyle = IK; } };
const ringEyes = (g, pr = 22) => { for (const sd of [-1, 1]) { g.fillStyle = WH; g.strokeStyle = IK; g.lineWidth = 20; g.beginPath(); g.ellipse(sd * EX, -6, 68, 82, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = PU; g.beginPath(); g.arc(sd * EX, 0, pr, 0, 7); g.fill(); } };
const brows = (g, tilt = 0, y = -112, lw = 40) => { lw *= 0.85; g.strokeStyle = IK; g.lineWidth = lw; g.lineCap = 'round'; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * 125, y + tilt * 34); g.quadraticCurveTo(sd * 200, y - 16 - tilt * 2, sd * 275, y - tilt * 34); g.stroke(); } };
const mSmile = (g, w = 70, y = 205, d = 0.5) => { g.strokeStyle = IK; g.lineWidth = LW; g.beginPath(); g.moveTo(-w, y); g.quadraticCurveTo(0, y + w * d * 2, w, y); g.stroke(); };
const mFlat = (g, w = 55, y = 215) => { g.strokeStyle = IK; g.lineWidth = LW; g.beginPath(); g.moveTo(-w, y); g.quadraticCurveTo(0, y - 8, w, y); g.stroke(); };
const mFrownS = g => { g.strokeStyle = IK; g.lineWidth = 15; g.beginPath(); g.moveTo(-22, 100); g.quadraticCurveTo(2, 84, 26, 102); g.stroke(); };   // small deadpan frown (ref image 1)
const mFrown = (g, w = 60, y = 225) => { g.strokeStyle = IK; g.lineWidth = LW; g.beginPath(); g.moveTo(-w, y); g.quadraticCurveTo(0, y - 45, w, y); g.stroke(); };
const mOpen = (g, w = 80, h = 95, y = 185, tongue = true) => { w *= 0.75; h *= 0.8; g.fillStyle = '#5c1212'; g.strokeStyle = IK; g.lineWidth = 14; g.beginPath(); g.moveTo(-w, y - 10); g.quadraticCurveTo(0, y - 24, w, y - 10); g.quadraticCurveTo(w * 0.8, y + h, 0, y + h); g.quadraticCurveTo(-w * 0.8, y + h, -w, y - 10); g.fill(); g.stroke(); tongue = true;
  if (tongue) { g.save(); g.clip(); g.fillStyle = '#ef3b3b'; g.beginPath(); g.ellipse(0, y + h, w * 0.55, h * 0.45, 0, 0, 7); g.fill(); g.restore(); } };
const mO = (g, r = 30, y = 225) => { g.strokeStyle = IK; g.lineWidth = 24; g.beginPath(); g.ellipse(0, y, r, r * 1.2, 0, 0, 7); g.stroke(); };
const mWavy = (g, y = 225) => { g.strokeStyle = IK; g.lineWidth = 24; g.beginPath(); for (let i = 0; i <= 6; i++) g.lineTo(-72 + i * 24, y + (i % 2 ? -13 : 13)); g.stroke(); };
const happyEyes = g => { g.strokeStyle = IK; g.lineWidth = 30; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * EX - 55, 12); g.quadraticCurveTo(sd * EX, -58, sd * EX + 55, 12); g.stroke(); } };
const lidEyes = g => { for (const sd of [-1, 1]) { g.save(); g.beginPath(); g.rect(sd * EX - 60, -78, 120, 120); g.clip(); g.fillStyle = IK; g.beginPath(); g.ellipse(sd * EX + 3, -70, 27, 32, 0, 0, 7); g.fill(); g.restore();
  g.strokeStyle = IK; g.lineWidth = 14; g.beginPath(); g.moveTo(sd * EX - 36, -78); g.quadraticCurveTo(sd * EX, -84, sd * EX + 38, -76); g.stroke(); } };   // black oval under a flat heavy lid (ref image 1)
const nose = g => {}; const noseOld = g => { g.strokeStyle = IK; g.lineWidth = 18; g.beginPath(); g.moveTo(-14, 95); g.quadraticCurveTo(10, 130, -18, 140); g.stroke(); };
const cheeks = (g, a = 0.32) => {}; const cheeksOld = (g, a = 0.32) => { a *= 0.8; const gr = (x) => { const rg = g.createRadialGradient(x, 115, 5, x, 115, 75); rg.addColorStop(0, `rgba(150,110,120,${a})`); rg.addColorStop(1, 'rgba(150,110,120,0)'); return rg; }; for (const sd of [-1, 1]) { g.fillStyle = gr(sd * 265); g.beginPath(); g.ellipse(sd * 265, 115, 80, 50, 0, 0, 7); g.fill(); } };
const sweat = g => { g.fillStyle = '#6cc3ff'; g.strokeStyle = IK; g.lineWidth = 8; g.beginPath(); g.moveTo(330, -200); g.quadraticCurveTo(372, -110, 330, -95); g.quadraticCurveTo(288, -110, 330, -200); g.fill(); g.stroke(); };
const FACES = {
  calm: g => { lidEyes(g); g.lineWidth = 0; mFrownS(g); },   // RicksClips deadpan (reference image 1)
  talk: g => { cheeks(g, 0.22); dots(g); brows(g, 0.05); nose(g); mOpen(g, 52, 62, 195, false); },
  wide: g => { cheeks(g, 0.15); ringEyes(g, 20); brows(g, -0.5, -150, 34); mO(g, 26, 235); },
  shout: g => { cheeks(g, 0.35); dots(g, 0, 0, 0.85); brows(g, 0.7, -108); mOpen(g, 95, 115, 175); },
  listen: g => { cheeks(g, 0.2); lidEyes(g); brows(g, 0.5, -84); nose(g); mFlat(g, 34); },
  serious: g => { cheeks(g, 0.18); lidEyes(g); brows(g, 0.45, -88); nose(g); mFlat(g, 50); },
  serioust: g => { cheeks(g, 0.18); lidEyes(g); brows(g, 0.45, -88); nose(g); mOpen(g, 45, 48, 200, false); },
  laugh: g => { cheeks(g, 0.45); happyEyes(g); brows(g, -0.25, -120, 34); mOpen(g, 90, 105, 165); },
  smug: g => { cheeks(g, 0.3); lidEyes(g); brows(g, 0.2, -86); g.strokeStyle = IK; g.lineWidth = LW; g.beginPath(); g.moveTo(-55, 205); g.quadraticCurveTo(10, 240, 75, 180); g.stroke(); },
  smugt: g => { cheeks(g, 0.3); lidEyes(g); brows(g, 0.2, -86); mOpen(g, 60, 70, 190, true); },
  flat: g => { cheeks(g, 0.15); dots(g, 0, 0.2, 0.9); brows(g, -0.15); mFlat(g, 40); },
  pale: g => { ringEyes(g, 18); brows(g, -0.55, -152, 32); mWavy(g); sweat(g); },
  palet: g => { ringEyes(g, 18); brows(g, -0.55, -152, 32); mOpen(g, 55, 80, 190, false); sweat(g); },
  squint: g => { cheeks(g, 0.2); g.strokeStyle = IK; g.lineWidth = 30; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * EX - 55, 6); g.lineTo(sd * EX + 55, 0); g.stroke(); } brows(g, 0.4, -70); nose(g); mFrown(g); },
  grin: g => { cheeks(g, 0.4); dots(g); brows(g, -0.2, -125); nose(g); mSmile(g, 85, 190, 0.6); },
};
const moust = g => { g.fillStyle = IK; g.beginPath(); g.moveTo(-10, 150); g.quadraticCurveTo(-90, 140, -130, 215); g.quadraticCurveTo(-80, 175, -10, 182); g.closePath(); g.fill(); g.beginPath(); g.moveTo(10, 150); g.quadraticCurveTo(90, 140, 130, 215); g.quadraticCurveTo(80, 175, 10, 182); g.closePath(); g.fill();
  g.strokeStyle = '#d8d0c4'; g.lineWidth = 26; g.beginPath(); g.moveTo(-40, 300); g.quadraticCurveTo(0, 360, 40, 300); g.stroke(); g.strokeStyle = IK; g.lineWidth = 10; g.beginPath(); g.moveTo(-58, 296); g.quadraticCurveTo(0, 385, 58, 296); g.stroke(); };
// every face stroke ×1.5 (owner 2026-11-10: "đường nét vẽ mặt nó to đậm hơn")
const thick = (g, k) => new Proxy(g, { set(t, p, v) { t[p] = p === 'lineWidth' ? v * k : v; return true; }, get(t, p) { const v = t[p]; return typeof v === 'function' ? v.bind(t) : v; } });
const FACE_K = 1.0;   // owner meant the head outline, not the features
const big = f => g => { g.translate(0, -24); g.scale(1.42, 1.22); f(thick(g, FACE_K)); };
// new moods for this story
const bindi = g => { g.fillStyle = '#c4161c'; g.beginPath(); g.arc(0, -150, 17, 0, 7); g.fill(); };
const tearDrops = (g, k = 1) => { g.fillStyle = '#8fd0ff'; g.strokeStyle = IK; g.lineWidth = 7; for (const sd of [-1, 1]) { const x = sd * EX + sd * 8, y = -8; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 26, y + 46 * k, x, y + 58 * k); g.quadraticCurveTo(x - 26, y + 46 * k, x, y); g.fill(); g.stroke(); } };
const sadBrows = g => { g.strokeStyle = IK; g.lineWidth = 22; g.lineCap = 'round'; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * (EX - 48), -118); g.lineTo(sd * (EX + 44), -100); g.stroke(); } };
const mSoft = g => { g.strokeStyle = IK; g.lineWidth = 15; g.lineCap = 'round'; g.beginPath(); g.moveTo(-30, 92); g.quadraticCurveTo(0, 116, 30, 92); g.stroke(); };
const mSoftOpen = g => { g.fillStyle = '#5c1212'; g.strokeStyle = IK; g.lineWidth = 12; g.beginPath(); g.moveTo(-28, 92); g.quadraticCurveTo(0, 88, 28, 92); g.quadraticCurveTo(0, 132, -28, 92); g.fill(); g.stroke(); };
const mWobble = g => { g.strokeStyle = IK; g.lineWidth = 14; g.lineCap = 'round'; g.beginPath(); g.moveTo(-30, 104); g.quadraticCurveTo(-15, 94, 0, 102); g.quadraticCurveTo(15, 110, 30, 100); g.stroke(); };
const stareEyes = g => { for (const sd of [-1, 1]) { g.fillStyle = WH; g.strokeStyle = IK; g.lineWidth = 16; g.beginPath(); g.ellipse(sd * EX, -40, 46, 52, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = IK; g.beginPath(); g.arc(sd * EX, -36, 14, 0, 7); g.fill(); } };
Object.assign(FACES, {
  soft: g => { lidEyes(g); mSoft(g); },
  softt: g => { lidEyes(g); mSoftOpen(g); },
  stare: g => { stareEyes(g); g.lineWidth = 0; mFrownS(g); },
  tears: g => { lidEyes(g); sadBrows(g); tearDrops(g); mWobble(g); },
  tearsmile: g => { lidEyes(g); sadBrows(g); tearDrops(g, 0.8); mSoft(g); },
  tearst: g => { lidEyes(g); sadBrows(g); tearDrops(g, 0.8); mSoftOpen(g); },
  sad: g => { lidEyes(g); sadBrows(g); mWobble(g); },
  shock: g => { ringEyes(g, 14); mO(g, 22, 150); },
});
const FSETS = { plain: {}, moust: {}, bindi: {} };
for (const k in FACES) { FSETS.plain[k] = SR.faceTex(big(FACES[k]), false, true); FSETS.moust[k] = SR.faceTex(big(g => { FACES[k](g); moust(g); }), false, true); FSETS.bindi[k] = SR.faceTex(big(g => { FACES[k](g); bindi(g); }), false, true); }
function face(c, mood) { const T = FSETS[c.fset || 'plain']; c.faceMesh.material.map = T[mood] || T.calm; }

// ---------- cast ----------
const base = { headCol: '#ffffff', headR: 0.3, bodyW: 0.82, headInk: 0.004, headInkClean: true, inkPx: 4.5, headLift: 0.78, headFwd: 0.55, flatHead: true, bodyInk: 0.02, headShape: 'rround', roundBottom: true, limbK: 0.6, head: 'ball', face: () => {}, rick: true, shoe: '#111', sole: '#111', armCol: '#17151a', legCol: '#17151a', shoeCol: '#141216', flatCloth: true, noodle: true, mitten: false, limbK: 0.5 };
const cooper = SR.build({ ...base, jacket: '#2a2b31', jacket2: '#1e1f24', style: 'tunic', civil: true, details: ['collar', 'tie', 'buttons'], collarCol: '#f2efe6', tieCol: '#0d0d10', btn: '#15151a', shoeCol: '#141414' });
const flo = SR.build({ ...base, bodyW: 0.74, jacket: '#2e6f8e', jacket2: '#245a74', style: 'tunic', civil: true, details: ['collar', 'buttons', 'belt'], collarCol: '#f4f0e6', btn: '#e4c36a', beltCol: '#1d3e52', shoeCol: '#1d2a36' });
const agent = SR.build({ ...base, jacket: '#f0ede4', jacket2: '#d9d4c6', style: 'tunic', civil: true, details: ['tie', 'collar'], tieCol: '#a3271f', collarCol: '#ffffff' });
const fbi = SR.build({ ...base, jacket: '#6c6a64', jacket2: '#55534e', style: 'tunic', civil: true, details: ['collar', 'tie', 'buttons'], collarCol: '#f2efe6', tieCol: '#2c3550', btn: '#2a2a2a' });
const pilot = SR.build({ ...base, jacket: '#f2f1ec', jacket2: '#dcdad2', style: 'tunic', civil: true, details: ['tie', 'collar'], tieCol: '#15182a', collarCol: '#ffffff' });
const copilot = SR.build({ ...base, jacket: '#f2f1ec', jacket2: '#dcdad2', style: 'tunic', civil: true, details: ['tie', 'collar'], tieCol: '#15182a', collarCol: '#ffffff' });
const boy = SR.build({ ...base, jacket: '#e3a33a', jacket2: '#c4862a', pattern: ['hstripes', '#a3271f'], style: 'tunic', civil: true, details: [], hat: 'cap', hatCol: '#2a5aa6', shoeCol: '#f0ede4' });
const PAX = [['#7a4a2a', '#5e3820', '#3b3a44'], ['#3f6a4a', '#2e5038', '#2b2b30'], ['#8a3a5a', '#6c2c46', '#2b2230'], ['#c7b28a', '#a8946e', '#4a4038'], ['#40507a', '#2f3c5e', '#2b2b30'], ['#9a6a3a', '#7c522a', '#3a3a3a']]
  .map(([j, j2, lg], i) => SR.build({ ...base, jacket: j, jacket2: j2, style: 'tunic', civil: true, details: i % 2 ? ['collar', 'buttons'] : ['collar'], collarCol: '#efe8d8', btn: '#2a2a2a' }));
const ALL = [cooper, flo, agent, fbi, pilot, copilot, boy, ...PAX];
cooper.root.scale.setScalar(0.8); flo.root.scale.setScalar(0.72); agent.root.scale.setScalar(0.78); fbi.root.scale.setScalar(0.8); pilot.root.scale.setScalar(0.78); copilot.root.scale.setScalar(0.76); boy.root.scale.setScalar(0.5);
PAX.forEach((c, i) => c.root.scale.setScalar(0.72 + (i % 3) * 0.04));
ALL.forEach((c, i) => { c.phase = i * 0.37; c.root.rotation.order = 'YXZ'; face(c, 'calm'); c.tint = c.hm.material.uniforms.base.value.clone(); });
const inkHull = () => new THREE.MeshBasicMaterial({ color: '#141216', side: THREE.BackSide });
function addTo(c, mesh, ink = 1.06) { c.head.add(mesh); if (ink) { const h = new THREE.Mesh(mesh.geometry, inkHull()); h.scale.setScalar(ink); mesh.add(h); } return mesh; }
function addHair(c, col, o = {}) { const r = 0.3, m = SR.toon(col, { rim: 0.35, kick: 0.15 });
  const cap = new THREE.Mesh(new THREE.SphereGeometry(r * 1.05, 40, 20, 0, Math.PI * 2, 0, o.theta || 1.35), m); cap.rotation.x = -(o.tilt ?? 0.55); cap.scale.set(1.04, 1.0, 1.0); addTo(c, cap, 1.03);
  if (o.bun) { const b = new THREE.Mesh(new THREE.SphereGeometry(r * 0.36, 24, 16), m); b.position.set(0, r * 0.25, -r * 1.05); addTo(c, b, 1.07); }
  if (o.part) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.01, r * 0.9), new THREE.MeshBasicMaterial({ color: '#f4efe8' })); p.position.set(0, r * 1.06, r * 0.1); p.rotation.x = 0.25; c.head.add(p); } }
addHair(cooper, '#1d1715', { theta: 1.3, tilt: 0.5 }); addHair(flo, '#6b4428', { theta: 1.5, tilt: 0.4, bun: true }); addHair(agent, '#4a3424', { theta: 1.3, tilt: 0.5 }); addHair(fbi, '#2a2420', { theta: 1.25, tilt: 0.5 });
addHair(pilot, '#8a8580', { theta: 1.4, tilt: 0.6 }); addHair(copilot, '#3a2a1e', { theta: 1.4, tilt: 0.6 });
PAX.forEach((c, i) => addHair(c, ['#3a2a1e', '#b8a070', '#1d1715', '#8a8580', '#5a3a22', '#2a2420'][i], { theta: 1.3 + (i % 2) * 0.2, tilt: 0.5, bun: i === 2 || i === 3 }));
// Cooper's dark wraparound glasses (he wore them on the flight)
{ const r = 0.3, gm = new THREE.MeshStandardMaterial({ color: '#0b0b0e', roughness: 0.15, metalness: 0.6 });
  const g = new THREE.Mesh(new THREE.SphereGeometry(r * 1.035, 40, 8, Math.PI / 2 - 0.8, 1.6, Math.PI / 2 - 0.3, 0.26), gm); g.material.side = THREE.DoubleSide; g.position.y = 0.0; addTo(cooper, g, 1.015); cooper.glasses = g; }
// hats built here: pilot's peaked cap, Florence's pillbox, the agent's fedora
function peakCap(c, col, band = '#d8b45a') { const r = 0.3, m = SR.toon(col, { rim: 0.4 }); const crown = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.12, r * 1.0, r * 0.42, 28), m); crown.position.y = r * 0.78; addTo(c, crown, 1.04);
  const vis = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r * 0.72, 0.014, 20, 1, false, -Math.PI / 2, Math.PI), SR.toon('#111', { rim: 0.3 })); vis.position.set(0, r * 0.6, r * 0.62); vis.rotation.x = 0.18; addTo(c, vis, 1.05);
  const b = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.015, r * 1.015, 0.03, 28, 1, true), SR.toon(band, { rim: 0.3 })); b.position.y = r * 0.64; c.head.add(b);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.12, r * 1.12, 0.01, 28), m); top.position.y = r * 0.99; c.head.add(top); }
peakCap(pilot, '#1e2233'); peakCap(copilot, '#1e2233');
{ const r = 0.3, m = SR.toon('#2e6f8e', { rim: 0.4 }); const pb = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.48, r * 0.5, r * 0.32, 24), m); pb.position.set(0, r * 0.98, r * 0.12); pb.rotation.x = -0.25; addTo(flo, pb, 1.06); }
function fedora(c, col) { const r = 0.3, m = SR.toon(col, { rim: 0.4 }); const crown = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.82, r * 0.98, r * 0.62, 24), m); crown.position.y = r * 0.95; crown.scale.z = 0.9; addTo(c, crown, 1.04);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.5, r * 1.5, 0.018, 32), m); brim.position.y = r * 0.68; brim.rotation.x = 0.08; addTo(c, brim, 1.03);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.985, r * 0.985, 0.05, 24, 1, true), SR.toon('#1a1a1a', { rim: 0 })); band.position.y = r * 0.74; band.scale.z = 0.9; c.head.add(band); }
fedora(fbi, '#3d3a36');
cooper.fset = 'plain'; fbi.fset = 'plain';

// ---------- pose helpers (from bus.js) ----------
const UP = V(0, 1, 0);
const Lw = (c, x, y, z) => { c.root.updateMatrixWorld(true); return c.root.localToWorld(V(x, y, z)); };
const dirW = (c, x, y, z) => V(x, y, z).applyQuaternion(c.root.quaternion).normalize();
const arm = (c, s, target, hint) => SR.limb(c, s + 'Arm', s + 'ForeArm', s + 'Hand', target, hint || dirW(c, (s === 'Left' ? 1 : -1) * 0.7, -0.6, -0.3));
const leg = (c, s, target, hint) => SR.limb(c, s + 'UpLeg', s + 'Leg', s + 'Foot', target, hint || dirW(c, 0, 0.25, 1));
const headC = c => c.head.getWorldPosition(new THREE.Vector3());
const LEFT = c => dirW(c, 1, 0, 0), FWD = c => dirW(c, 0, 0, 1);
function place(c, P, ry = 0) { c.root.visible = true; c.root.rotation.set(0, ry, 0); c.root.position.copy(P); c.root.updateMatrixWorld(true); }
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
function idle(c, t, clip = 'idle') { SR.clipAt(c, clip, t + c.phase * 3); const f = FWD(c); SR.rotWorld(c.bone('LeftArm'), f, 0.5); SR.rotWorld(c.bone('RightArm'), f, -0.5); c.root.updateMatrixWorld(true); }
function hips(c, dy = 0, fwd = 0) { const h = c.bone('Hips'); const p = SR.wp(h).add(V(0, dy, 0)).add(FWD(c).multiplyScalar(fwd)); h.position.copy(h.parent.worldToLocal(p)); h.updateMatrixWorld(true); }
function headTurn(c, yaw = 0, pitch = 0) { const hb = c.bone('Head'); if (yaw) SR.rotWorld(hb, UP, yaw); if (pitch) SR.rotWorld(hb, LEFT(c), pitch); }
function headLook(c, P, k = 1, max = 1.1) { const hc = headC(c), d = P.clone().sub(hc), f = FWD(c); const yaw = Math.atan2(d.x, d.z) - Math.atan2(f.x, f.z); let y = Math.atan2(Math.sin(yaw), Math.cos(yaw)); y = clamp(y, -max, max);
  const pitch = clamp(-Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.6, 0.7); headTurn(c, y * k, pitch * k); }
function sit(c, t, seatY, floorY, o = {}) { SR.reset(c); const hy = SR.wp(c.bone('Hips')).y; hips(c, seatY + 0.06 - hy, -0.08); SR.rotWorld(c.bone('Spine'), LEFT(c), -(o.lean ?? 0.06));
  const F = FWD(c), R = LEFT(c), O = c.root.position; const br = Math.sin(t * 1.3 + c.phase) * 0.006; SR.rotWorld(c.bone('Spine1'), LEFT(c), br);
  for (const [s, sd] of [['Left', 1], ['Right', -1]]) leg(c, s, O.clone().addScaledVector(F, 0.3).addScaledVector(R, sd * 0.1).setY(floorY + 0.05), F.clone().add(V(0, 0.4, 0)));
  if (!o.noArms) { const lap = SR.wp(c.bone('Hips')).addScaledVector(F, 0.2).add(V(0, 0.12, 0)); arm(c, 'Left', lap.clone().addScaledVector(R, 0.08), R.clone().add(V(0, -0.4, 0))); arm(c, 'Right', lap.clone().addScaledVector(R, -0.08), R.clone().negate().add(V(0, -0.4, 0))); } }
const handP = (c, s = 'Right') => SR.wp(c.bone(s + 'Hand'));
const WALKD = SR.CLIPS.walk.duration, STRIDE = c => 1.5 * c.root.scale.x;
function polyAt(P, s) { let acc = 0; for (let i = 0; i < P.length - 1; i++) { const d = P[i].distanceTo(P[i + 1]); if (s <= acc + d || i === P.length - 2) { const k = clamp((s - acc) / Math.max(d, 1e-4)); const dir = P[i + 1].clone().sub(P[i]).setY(0); return { p: vl(P[i], P[i + 1], k), dir: dir.lengthSq() > 1e-6 ? dir.normalize() : V(0, 0, 1) }; } acc += d; } }
const polyLen = P => P.reduce((a, p, i) => (i ? a + p.distanceTo(P[i - 1]) : 0), 0);
function walkAlong(c, P, s, o = {}) { const r = polyAt(P, s); place(c, r.p, o.ry ?? Math.atan2(r.dir.x, r.dir.z)); SR.clipAt(c, o.clip || 'walk', (s / STRIDE(c)) * WALKD + c.phase); return r; }
const flat = v => v.setY(0).normalize();
const cuOf = (A, B, d = 1.1, side = 0.35, up = 0.03) => { const f = flat(B.clone().sub(A)), p = V(-f.z, 0, f.x); return A.clone().addScaledVector(f, d).addScaledVector(p, side * d).add(V(0, up, 0)); };
const otsOf = (A, B, back = 0.95, side = 0.5, up = 0.22) => { const f = flat(A.clone().sub(B)), p = V(-f.z, 0, f.x); return B.clone().addScaledVector(f, -back).addScaledVector(p, side).add(V(0, up, 0)); };

// ---------- world helpers ----------
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: o.r ?? 0.85, metalness: o.m ?? 0, ...(o.extra || {}) });
const glow = (c, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), fog: false });
function box(w, h, d, mat, x, y, z, parent = scene, o = {}) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = o.cast ?? true; m.receiveShadow = true; parent.add(m); return m; }
function cyl(r1, r2, h, mat, x, y, z, parent = scene, seg = 16) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; }
function canvasTex(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const poolTex = canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 2, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
function pool(x, y, z, s, col, k = 1, parent = scene) { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: poolTex, color: new THREE.Color(col).multiplyScalar(k), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.renderOrder = 2; parent.add(m); return m; }
function halo(s, col, k = 1) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: poolTex, color: new THREE.Color(col).multiplyScalar(k), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.scale.setScalar(s); return m; }
const rng = (seed) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
function plane(w, h, mat, parent = scene) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); parent.add(m); return m; }
const texMat = (tex, o = {}) => new THREE.MeshStandardMaterial({ map: tex, roughness: o.r ?? 0.8, side: o.side ?? THREE.FrontSide, ...(o.extra || {}) });

// sky dome (gradient set by the look), stars, moon
{ SKY_U = { lo: { value: new THREE.Vector3(0.1, 0.13, 0.24) }, hi: { value: new THREE.Vector3(0.015, 0.025, 0.07) } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(2500, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: SKY_U,
    vertexShader: 'varying vec3 vp; void main(){ vp = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 lo, hi; varying vec3 vp; void main(){ float h = clamp(vp.y, -0.1, 1.0); vec3 c = mix(lo, hi, pow(max(h,0.0), 0.45)); gl_FragColor = vec4(c, 1.0); }' }));
  sky.renderOrder = -10; scene.add(sky); window.__sky = sky;
  const n = 1400, pos = new Float32Array(n * 3); const r = rng(7);
  for (let i = 0; i < n; i++) { const th = r() * Math.PI * 2, ph = 0.12 + r() * 1.3; pos.set([Math.cos(th) * Math.cos(ph) * 2300, Math.sin(ph) * 2300, Math.sin(th) * Math.cos(ph) * 2300], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  STARS = new THREE.Points(g, new THREE.PointsMaterial({ color: '#cfd8ff', size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.8 })); scene.add(STARS);
  MOONM = new THREE.Mesh(new THREE.CircleGeometry(60, 48), glow('#f4f1e2', 1.6)); scene.add(MOONM); MOONH = halo(420, '#5c6fa8', 0.55); scene.add(MOONH); }
const MOONDIR = V(-0.35, 0.55, -0.75).normalize();
function placeSky(cam) { const p = cam.clone().addScaledVector(MOONDIR, 2100); MOONM.position.copy(p); MOONM.lookAt(cam); MOONH.position.copy(p); window.__sky.position.copy(cam); STARS.position.copy(cam); }

// ---------- 1. Portland terminal, 1971 (x -12..12, z -8..8): ticket counter, departures board, clock ----------
const TERM = new THREE.Group(); scene.add(TERM);
const TM_ = { counter: V(0, 0, -3.2) };
{ const G = TERM, wall = std('#d9cdb2', { r: 0.9 }), wood = std('#6b4428', { r: 0.6 }), red = std('#b3202a', { r: 0.55 });
  const ft = canvasTex(512, 512, (g) => { const c = ['#c9b994', '#b7a37a', '#d6c8a6', '#a8936a']; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = c[(i * 3 + j * 5 + (i * j) % 3) % 4]; g.fillRect(i * 64, j * 64, 64, 64); } g.strokeStyle = 'rgba(60,40,20,0.35)'; g.lineWidth = 2; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(512, i * 64); g.stroke(); } });
  ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(6, 4);
  const fl = plane(26, 18, texMat(ft, { r: 0.35 }), G); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, 0); fl.receiveShadow = true;
  box(26, 6, 0.3, wall, 0, 3, -6.5, G); box(0.3, 6, 18, wall, -12, 3, 0, G); box(26, 0.3, 18, std('#e8e2d2'), 0, 6, 0, G, { cast: false });
  // big windows on the right wall (rainy grey afternoon outside)
  box(0.3, 1.2, 18, wall, 12, 0.6, 0, G); box(0.3, 1.0, 18, wall, 12, 5.5, 0, G); for (let z = -8.5; z <= 8.5; z += 2.4) box(0.32, 4, 0.18, std('#4a4a4e', { m: 0.5, r: 0.4 }), 12, 3, z, G);
  const win = plane(18, 4, glow('#c4ccd6', 1.25), G); win.position.set(12.2, 3.2, 0); win.rotation.y = -Math.PI / 2;
  // counter with the airline sign, a scale and ticket stacks
  box(7.5, 1.05, 0.9, wood, 0, 0.525, -3.6, G); box(7.7, 0.06, 1.1, std('#e9e3d3', { r: 0.4 }), 0, 1.08, -3.6, G); box(7.5, 0.12, 0.05, red, 0, 0.9, -3.13, G, { cast: false });
  const st = canvasTex(1024, 192, (g) => { g.fillStyle = '#b3202a'; g.fillRect(0, 0, 1024, 192); g.fillStyle = '#fff'; g.font = '120px Anton'; g.textAlign = 'center'; g.fillText('NORTHWEST ORIENT', 512, 150); });
  const sg = plane(6.4, 1.2, texMat(st, { r: 0.6 }), G); sg.position.set(0, 4.3, -6.33);
  const st2 = canvasTex(1024, 128, (g) => { g.fillStyle = '#2b2b2e'; g.fillRect(0, 0, 1024, 128); g.fillStyle = '#f2e6c0'; g.font = '84px InterB'; g.textAlign = 'center'; g.fillText('PORTLAND · TICKETS', 512, 98); });
  const sg2 = plane(4, 0.5, texMat(st2), G); sg2.position.set(0, 3.25, -6.33);
  // departures board (flip-board), FLIGHT 305 SEATTLE on line 2
  const DB = canvasTex(1024, 640, (g) => { g.fillStyle = '#121214'; g.fillRect(0, 0, 1024, 640); g.fillStyle = '#f2c94c'; g.font = '56px InterB'; g.fillText('DEPARTURES', 40, 70); g.font = '44px InterB';
    const rows = [['FLT', 'TO', 'TIME', 'GATE'], ['211', 'BOISE', '2:10', '6'], ['305', 'SEATTLE', '2:50', '12'], ['480', 'SPOKANE', '3:25', '4'], ['122', 'MINNEAPOLIS', '3:40', '9'], ['707', 'CHICAGO', '4:15', '2']];
    rows.forEach((r, i) => { const y = 150 + i * 88; if (i > 0) { g.fillStyle = '#1e1e22'; for (let k = 0; k < 4; k++) g.fillRect([30, 200, 640, 850][k], y - 52, [150, 420, 190, 130][k], 66); } g.fillStyle = i === 2 ? '#ffffff' : '#e8e2d0'; [40, 210, 650, 870].forEach((x, k) => g.fillText(r[k], x, y)); }); });
  const board = plane(3.4, 2.1, glow('#ffffff', 1.0), G); board.material.map = DB; board.position.set(-6.5, 3.6, -6.33); TM_.board = board;
  // wall clock 2:40
  const ct = canvasTex(256, 256, (g) => { g.fillStyle = '#f6f1e4'; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill(); g.lineWidth = 12; g.strokeStyle = '#222'; g.stroke(); g.lineWidth = 6; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.beginPath(); g.moveTo(128 + Math.sin(a) * 92, 128 - Math.cos(a) * 92); g.lineTo(128 + Math.sin(a) * 108, 128 - Math.cos(a) * 108); g.stroke(); }
    g.lineCap = 'round'; const hnd = (a, l, w) => { g.lineWidth = w; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(a) * l, 128 - Math.cos(a) * l); g.stroke(); }; hnd((2 + 40 / 60) / 12 * 6.283, 60, 12); hnd(40 / 60 * 6.283, 92, 8); });
  const clock = plane(0.8, 0.8, texMat(ct), G); clock.position.set(4.6, 4.0, -6.33);
  // ceiling light panels + lights, a row of benches, a potted plant, travel posters
  for (const x of [-7, 0, 7]) for (const z of [-3, 3]) box(2.2, 0.05, 0.9, glow('#fff4dc', 1.6), x, 5.84, z, G, { cast: false });
  const tl1 = new THREE.PointLight('#ffeacc', 26, 16, 1.2); tl1.position.set(0, 5.2, -2.5); G.add(tl1); const tl2 = new THREE.PointLight('#ffeacc', 18, 16, 1.2); tl2.position.set(-7, 5.2, 2); G.add(tl2); const tl3 = new THREE.PointLight('#dfe8ff', 14, 18, 1.2); tl3.position.set(9, 4, 2); G.add(tl3);
  const benchM = std('#c46a2a', { r: 0.6 }); for (const z of [2.2, 4.4]) { box(5, 0.08, 0.6, benchM, -5, 0.45, z, G); box(5, 0.5, 0.08, benchM, -5, 0.72, z + 0.3, G); for (const x of [-7.2, -2.8]) box(0.06, 0.45, 0.5, std('#3a3a3e', { m: 0.6 }), x, 0.22, z, G); }
  cyl(0.35, 0.28, 0.6, std('#8a5a3a'), 8.5, 0.3, -5.6, G); for (let i = 0; i < 7; i++) { const lf = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), std('#2f5a2a')); lf.scale.set(0.5, 1.4, 0.3); lf.position.set(8.5 + Math.sin(i) * 0.25, 1.1, -5.6 + Math.cos(i) * 0.25); lf.rotation.z = Math.sin(i * 2) * 0.5; G.add(lf); }
  const pt = canvasTex(256, 384, (g) => { const gr = g.createLinearGradient(0, 0, 0, 384); gr.addColorStop(0, '#f2a03a'); gr.addColorStop(1, '#c4402a'); g.fillStyle = gr; g.fillRect(0, 0, 256, 384); g.fillStyle = '#fff3d0'; g.beginPath(); g.arc(128, 150, 60, 0, 7); g.fill(); g.fillStyle = '#2a3a5a'; g.beginPath(); g.moveTo(0, 300); g.lineTo(90, 200); g.lineTo(170, 270); g.lineTo(256, 190); g.lineTo(256, 384); g.lineTo(0, 384); g.fill(); g.fillStyle = '#fff'; g.font = '44px Anton'; g.textAlign = 'center'; g.fillText('FLY TO HAWAII', 128, 60); });
  const pst = plane(1.2, 1.8, texMat(pt), G); pst.position.set(-11.83, 2.6, -2); pst.rotation.y = Math.PI / 2;
  const pt2 = canvasTex(256, 384, (g) => { g.fillStyle = '#2a4a7a'; g.fillRect(0, 0, 256, 384); g.fillStyle = '#e8f0ff'; g.beginPath(); g.moveTo(40, 300); g.lineTo(128, 120); g.lineTo(216, 300); g.fill(); g.fillStyle = '#fff'; g.font = '40px Anton'; g.textAlign = 'center'; g.fillText('SEE ALASKA', 128, 60); });
  const pst2 = plane(1.2, 1.8, texMat(pt2), G); pst2.position.set(-11.83, 2.6, 1); pst2.rotation.y = Math.PI / 2;
}
{ const cs = [['#7a3a22', -1.6, -2.9, 0.6], ['#2f5a7a', -2.2, -2.7, 0.5], ['#c9a46a', 2.2, -2.6, 0.45], ['#4a4a3a', -5.6, 1.6, 0.55], ['#8a2a3a', 6.5, -1.0, 0.5]];
  for (const [c, x, z, h] of cs) { const b = box(0.45, h, 0.2, std(c, { r: 0.6 }), x, h / 2, z, TERM); b.rotation.y = x * 0.7; box(0.14, 0.04, 0.03, std('#1a1a1a'), x, h + 0.03, z, TERM).rotation.y = x * 0.7; } }
// cash on the counter + the ticket (DAN COOPER)
const CASH = new THREE.Group(); scene.add(CASH);
const billTex = canvasTex(512, 220, (g) => { g.fillStyle = '#cfdcc0'; g.fillRect(0, 0, 512, 220); g.strokeStyle = '#2f5a3a'; g.lineWidth = 10; g.strokeRect(10, 10, 492, 200); g.fillStyle = '#2f5a3a'; g.font = '64px Anton'; g.fillText('20', 30, 84); g.fillText('20', 420, 196); g.beginPath(); g.ellipse(256, 110, 62, 78, 0, 0, 7); g.fillStyle = '#9fb894'; g.fill(); g.strokeStyle = '#2f5a3a'; g.lineWidth = 5; g.stroke(); g.fillStyle = '#2f5a3a'; g.font = '30px InterB'; g.textAlign = 'center'; g.fillText('TWENTY DOLLARS', 256, 205); g.fillStyle = '#2a6a3a'; g.font = '30px InterB'; g.fillText('L 03311625 B', 120, 50); });
const billMat = texMat(billTex, { r: 0.9, side: THREE.DoubleSide });
for (let i = 0; i < 3; i++) { const b = plane(0.16, 0.07, billMat, CASH); b.rotation.x = -Math.PI / 2; b.rotation.z = (i - 1) * 0.25; b.position.set((i - 1) * 0.03, 0.001 * i, (i - 1) * 0.015); }
const TKT = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.09), texMat(canvasTex(600, 270, (g) => { g.fillStyle = '#f4eedc'; g.fillRect(0, 0, 600, 270); g.fillStyle = '#b3202a'; g.fillRect(0, 0, 600, 56); g.fillStyle = '#fff'; g.font = '40px Anton'; g.fillText('NORTHWEST ORIENT AIRLINES', 20, 44);
  g.fillStyle = '#5a4a3a'; g.font = '22px InterB'; g.fillText('PASSENGER NAME', 24, 96); g.fillText('FLIGHT', 24, 196); g.fillText('FROM / TO', 210, 196); g.fillStyle = '#1a1a1a'; g.font = '62px Anton'; g.fillText('DAN COOPER', 24, 160); g.font = '44px Anton'; g.fillText('305', 24, 244); g.fillText('PDX → SEA', 210, 244);
  g.fillStyle = '#5a4a3a'; g.font = '22px InterB'; g.fillText('ONE WAY · CASH · $20.00', 380, 96); }), { r: 0.9, side: THREE.DoubleSide }));
scene.add(TKT);

// ---------- 2. the jet (local: +x = nose, cabin floor y = 0, fuselage centre y = FC, left door side z < 0) ----------
const PLANE = new THREE.Group(); scene.add(PLANE); const PP = {};
const FC = 0.95, RO = 1.95, RI = 1.86, XF = 11, XA = -12, CL = XF - XA;   // cylinder section x -12..11
const ROWX = n => -9.6 + (19 - n) * 0.85;                                   // row 1 .. 19 (18 = second-last)
const SEATZ = { A: -1.36, B: -0.92, C: -0.48, D: 0.48, E: 0.92, F: 1.36 };
{ const P = PLANE;
  const uOf = (yrel, side, r) => side < 0 ? 0.25 + Math.asin(clamp(yrel / r, -1, 1)) / (2 * Math.PI) : 0.75 - Math.asin(clamp(yrel / r, -1, 1)) / (2 * Math.PI);
  const cy = x => (XF - x) / CL * 2048;
  // outer skin: white top, polished metal belly, red cheatline, NORTHWEST ORIENT titles, windows (+ a glow map for night)
  const skin = canvasTex(1024, 2048, (g) => { g.fillStyle = '#f2f1ec'; g.fillRect(0, 0, 1024, 2048);
    const mg = g.createLinearGradient(0, 0, 1024, 0); mg.addColorStop(0, '#9da3aa'); mg.addColorStop(0.2, '#b9bec4'); mg.addColorStop(0.21, '#f2f1ec'); mg.addColorStop(0.79, '#f2f1ec'); mg.addColorStop(0.8, '#b9bec4'); mg.addColorStop(1, '#9da3aa'); g.fillStyle = mg; g.fillRect(0, 0, 1024, 2048);
    for (const sd of [-1, 1]) { const u1 = uOf(-0.08, sd, RO) * 1024, u2 = uOf(-0.22, sd, RO) * 1024; g.fillStyle = '#b3202a'; g.fillRect(Math.min(u1, u2), 0, Math.abs(u2 - u1), 2048); const u3 = uOf(-0.26, sd, RO) * 1024; g.fillStyle = '#1a1a1e'; g.fillRect(u3 - 2, 0, 4, 2048);
      const uw = uOf(0.2, sd, RO) * 1024; g.fillStyle = '#1b2230'; for (let n = 1; n <= 19; n++) g.fillRect(uw - 13, cy(ROWX(n)) - 10, 26, 20);
      const ut = uOf(0.78, sd, RO) * 1024; g.save(); g.translate(ut, cy(2.0)); g.rotate(sd < 0 ? Math.PI / 2 : -Math.PI / 2); g.fillStyle = '#b3202a'; g.font = '50px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('NORTHWEST ORIENT', 0, 0); g.restore();
      if (sd < 0) { const ud = uOf(0.35, sd, RO) * 1024; g.strokeStyle = '#8a8d92'; g.lineWidth = 3; g.strokeRect(ud - 70, cy(9.9), 140, 70); } }
    g.strokeStyle = 'rgba(80,80,90,0.25)'; g.lineWidth = 2; for (let x = -11; x < 11; x += 2.5) { g.beginPath(); g.moveTo(0, cy(x)); g.lineTo(1024, cy(x)); g.stroke(); } });
  const skinE = canvasTex(1024, 2048, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 2048); g.fillStyle = '#ffffff'; for (const sd of [-1, 1]) { const uw = uOf(0.2, sd, RO) * 1024; for (let n = 1; n <= 19; n++) g.fillRect(uw - 11, cy(ROWX(n)) - 8, 22, 16); } });
  const skinM = new THREE.MeshStandardMaterial({ map: skin, emissiveMap: skinE, emissive: new THREE.Color('#000000'), roughness: 0.35, metalness: 0.15 }); PP.skinM = skinM;
  const cg = (r, len, open = true, t0 = Math.PI / 2, tl = Math.PI * 2) => { const g = new THREE.CylinderGeometry(r, r, len, 64, 1, open, t0, tl); g.rotateZ(-Math.PI / 2); return g; };
  const hull = new THREE.Mesh(cg(RO, CL), skinM); hull.position.set((XF + XA) / 2, FC, 0); P.add(hull); PP.hull = hull; hull.receiveShadow = true;
  // inner shell (cabin wall): beige panels, window reveals that glow with the sky
  const wallT = canvasTex(1024, 2048, (g) => { g.fillStyle = '#e4dccb'; g.fillRect(0, 0, 1024, 2048); g.fillStyle = '#cfc4ad'; g.fillRect(0, 0, 1024, 30);
    for (const sd of [-1, 1]) { const uw = uOf(0.22, sd, RI) * 1024; for (let n = 1; n <= 19; n++) { const y = cy(ROWX(n) + 0.05); g.fillStyle = '#b9ae96'; g.beginPath(); g.roundRect(uw - 26, y - 20, 52, 40, 12); g.fill(); g.fillStyle = '#7e8a96'; g.beginPath(); g.roundRect(uw - 18, y - 13, 36, 26, 9); g.fill(); } } });
  const wallE = canvasTex(1024, 2048, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 2048); g.fillStyle = '#fff'; for (const sd of [-1, 1]) { const uw = uOf(0.22, sd, RI) * 1024; for (let n = 1; n <= 19; n++) { const y = cy(ROWX(n) + 0.05); g.beginPath(); g.roundRect(uw - 18, y - 13, 36, 26, 9); g.fill(); } } });
  const wallM = new THREE.MeshStandardMaterial({ map: wallT, emissiveMap: wallE, emissive: new THREE.Color('#9aa6b4'), roughness: 0.8, side: THREE.BackSide }); PP.wallM = wallM;
  const inner = new THREE.Mesh(cg(RI, CL), wallM); inner.position.copy(hull.position); P.add(inner); inner.receiveShadow = true;
  // nose (cockpit) and windshield
  const noseG = new THREE.SphereGeometry(RO, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2); noseG.rotateZ(-Math.PI / 2); noseG.scale(2.3, 1, 1);
  const nose = new THREE.Mesh(noseG, std('#f2f1ec', { r: 0.35, m: 0.15 })); nose.position.set(XF, FC, 0); P.add(nose);
  const noseIn = new THREE.Mesh(noseG, std('#3a3c42', { r: 0.8, extra: { side: THREE.BackSide } })); noseIn.scale.setScalar(0.97); noseIn.position.copy(nose.position); P.add(noseIn);
  const wsG = new THREE.SphereGeometry(RO * 1.008, 40, 8, Math.PI / 2 + 0.2, Math.PI - 0.4, 0.55, 0.38); wsG.rotateZ(-Math.PI / 2); wsG.scale(2.3, 1, 1);
  // windshield band: dark glass seen from outside
  const ws = new THREE.Mesh(new THREE.SphereGeometry(RO * 1.01, 40, 6, -Math.PI * 0.42, Math.PI * 0.84, Math.PI * 0.22, Math.PI * 0.12), new THREE.MeshStandardMaterial({ color: '#10151e', roughness: 0.1, metalness: 0.7 }));
  ws.geometry.rotateZ(-Math.PI / 2); ws.geometry.scale(2.3, 1, 1); ws.position.copy(nose.position); P.add(ws);
  PP.windshield = ws;
  // tail cone (rises to the fin) with the airstair gap in its belly for the first 3 m
  const cone = (x0, x1, r0, r1, gap) => { const len = x0 - x1, g = gap ? new THREE.CylinderGeometry(r0, r1, len, 48, 6, true, Math.PI / 2 + 0.36, Math.PI * 2 - 0.72) : new THREE.CylinderGeometry(r0, r1, len, 48, 6, !!gap); g.rotateZ(-Math.PI / 2);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + (x0 + x1) / 2, f = (XA - x) / 6; p.setXYZ(i, x, p.getY(i) + FC + 0.85 * f, p.getZ(i)); } g.computeVertexNormals(); return g; };
  const rAt = x => lerp(RO, 0.55, (XA - x) / 6);
  for (const [a, b, gap] of [[XA, XA - 3, true], [XA - 3, XA - 6, false]]) { const g = cone(a, b, rAt(a), rAt(b), gap); const m = new THREE.Mesh(g, std('#f2f1ec', { r: 0.35, m: 0.15, extra: { side: THREE.DoubleSide } })); P.add(m); }
  const tailCap = new THREE.Mesh(new THREE.CircleGeometry(0.55, 24), std('#2a2a2e', { r: 0.5, m: 0.5 })); tailCap.position.set(XA - 6, FC + 0.85, 0); tailCap.rotation.y = -Math.PI / 2; P.add(tailCap);
  // fin (red) + T-tail, three engines
  const red = std('#b3202a', { r: 0.45, m: 0.1 }), silver = std('#c5c9cf', { r: 0.3, m: 0.7 }), white = std('#f2f1ec', { r: 0.35, m: 0.15 }), dark = std('#1d1e22', { r: 0.6 });
  const ext = (pts, depth, mat) => { const s = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b))); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }); return new THREE.Mesh(g, mat); };
  const fin = ext([[XA + 0.8, 0], [XA - 4.6, 0], [XA - 6.6, 5.0], [XA - 4.7, 5.0]], 0.26, red); fin.position.set(0, FC + 1.55, -0.13); P.add(fin); fin.castShadow = true;
  const finT = canvasTex(256, 256, (g) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 128, 70, 0, 7); g.fill(); g.fillStyle = '#b3202a'; g.font = '110px Anton'; g.textAlign = 'center'; g.fillText('NW', 128, 168); });
  for (const sd of [-1, 1]) { const lg = plane(1.6, 1.6, new THREE.MeshStandardMaterial({ map: finT, transparent: true, roughness: 0.5 }), P); lg.position.set(XA - 3.6, FC + 4.1, sd * 0.14); lg.rotation.y = sd < 0 ? Math.PI : 0; }
  for (const sd of [-1, 1]) { const st = ext([[0, 0], [-2.0, 0], [-3.2, sd * 4.8], [-2.4, sd * 4.8]].map(([a, b]) => [a, b]), 0.16, white); st.rotation.x = Math.PI / 2; st.position.set(XA - 4.6, FC + 6.6, 0); P.add(st); st.castShadow = true; }
  for (const sd of [-1, 1]) { const e = new THREE.Group(); e.position.set(XA - 1.8, FC + 1.05, sd * 2.45); P.add(e);
    const nac = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.48, 3.4, 28), silver); nac.rotation.z = Math.PI / 2; nac.castShadow = true; e.add(nac);
    const intake = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24), dark); intake.position.x = 1.71; intake.rotation.y = Math.PI / 2; e.add(intake);
    const pyl = box(1.6, 0.18, 0.9, white, 0, 0, -sd * 0.6, e); }
  { const e = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.6, 28, 1, false), silver); e.rotation.z = Math.PI / 2; e.position.set(XA - 0.2, FC + 1.85, 0); P.add(e); const lip = new THREE.Mesh(new THREE.CircleGeometry(0.55, 24), dark); lip.position.set(XA + 0.61, FC + 1.85, 0); lip.rotation.y = Math.PI / 2; P.add(lip); }
  // wings (swept, low), flap tracks, wing lights
  for (const sd of [-1, 1]) { const w = ext([[3.4, sd * 1.4], [-3.0, sd * 1.4], [-7.6, sd * 13.0], [-5.6, sd * 13.0]], 0.28, silver); w.rotation.x = Math.PI / 2; w.position.set(0, FC - 1.05 + (sd > 0 ? 0 : 0), 0); w.scale.z = sd > 0 ? 1 : 1; P.add(w); w.castShadow = true;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), glow(sd < 0 ? '#ff2a2a' : '#2aff5a', 3)); tip.position.set(-6.6, FC - 1.15, sd * 13.0); P.add(tip); const th = halo(1.6, sd < 0 ? '#ff4040' : '#40ff70', 0.9); th.position.copy(tip.position); P.add(th); (PP.navL ||= []).push(th); }
  // beacon (red, flashing), landing lights, cabin-window halo for night exteriors
  const bcn = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), glow('#ff2020', 3)); bcn.position.set(-1, FC + RO + 0.05, 0); P.add(bcn); PP.beacon = bcn; const bh = halo(0.9, '#ff3020', 0.8); bh.position.copy(bcn.position); P.add(bh); PP.beaconH = bh;
  const bcn2 = bcn.clone(); bcn2.position.set(2, FC - RO - 0.05, 0); P.add(bcn2); PP.beacon2 = bcn2;
  PP.belly = new THREE.PointLight('#9fb4e0', 0, 40, 1.2); PP.belly.position.set(-6, -6, 0); P.add(PP.belly);
  PP.land = []; for (const sd of [-1, 1]) { const sp = new THREE.SpotLight('#fff4dc', 0, 120, 0.3, 0.5, 1.0); sp.position.set(2.5, FC - 1.1, sd * 2.2); sp.target.position.set(40, -12, sd * 4); P.add(sp, sp.target); PP.land.push(sp); }
  // landing gear (always down in this story: Cooper ordered it down)
  const gearM = std('#7b7e84', { r: 0.4, m: 0.7 }), tyre = std('#141416', { r: 0.9 });
  const wheelPair = (x, z, n = 2) => { cyl(0.1, 0.1, 1.5, gearM, x, -1.0 - 0.0, z, P, 10).position.y = FC - RO - 0.4; for (let k = 0; k < n; k++) { const wz = z + (k - (n - 1) / 2) * 0.42; const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 20), tyre); w.rotation.x = Math.PI / 2; w.position.set(x, FC - RO - 0.95, wz); w.castShadow = true; P.add(w); } };
  wheelPair(13.0, 0, 2); wheelPair(-1.8, -2.7, 2); wheelPair(-1.8, 2.7, 2);
  PP.groundY = -(FC - RO - 1.45);   // plane.y so the tyres touch the ground
  // ---- cabin ----
  const carpet = canvasTex(256, 256, (g) => { g.fillStyle = '#3d4f6a'; g.fillRect(0, 0, 256, 256); const r = rng(5); for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${20 + r() * 40 | 0},${40 + r() * 40 | 0},${70 + r() * 40 | 0},0.6)`; g.fillRect(r() * 256, r() * 256, 2, 2); } }); carpet.wrapS = carpet.wrapT = THREE.RepeatWrapping; carpet.repeat.set(20, 3);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(CL + 2.0, 3.5), texMat(carpet, { r: 0.95 })); floor.rotation.x = -Math.PI / 2; floor.position.set((XF + XA) / 2 + 0.6, 0.001, 0); P.add(floor); floor.receiveShadow = true;
  box(CL + 1, 0.2, 3.5, dark, (XF + XA) / 2, -0.1, 0, P, { cast: false });
  const fab = std('#a8402a', { r: 0.9 }), fab2 = std('#c98a3a', { r: 0.9 }), cover = std('#f4f0e6', { r: 0.9 }), frame = std('#8a8d92', { r: 0.4, m: 0.6 }), pl = std('#d8d0be', { r: 0.6 });
  PP.seatPos = {}; const seat = (x, z, k) => { const g = new THREE.Group(); g.position.set(x, 0, z); P.add(g); const m = k % 3 === 1 ? fab2 : fab;
    box(0.5, 0.12, 0.44, m, 0, 0.42, 0, g); const bk = box(0.12, 0.72, 0.44, m, -0.25, 0.8, 0, g); bk.rotation.z = 0.1; box(0.13, 0.2, 0.36, cover, -0.27, 1.06, 0, g, { cast: false }).rotation.z = 0.1; box(0.05, 0.4, 0.05, frame, 0, 0.2, 0, g, { cast: false });
    for (const s of [-1, 1]) box(0.42, 0.04, 0.05, pl, 0.0, 0.62, s * 0.24, g, { cast: false }); return g; };
  PP.rowG = {}; for (let n = 1; n <= 19; n++) for (const [L_, z] of Object.entries(SEATZ)) { (PP.rowG[n] ||= []).push(seat(ROWX(n), z, n)); PP.seatPos[n + L_] = V(ROWX(n), 0, z); }
  // overhead bins with row numbers, ceiling light strip, reading lights
  const binM = std('#ece6d8', { r: 0.7, extra: { emissive: new THREE.Color('#3a342a') } });
  for (const sd of [-1, 1]) { const b = box(17.5, 0.36, 0.6, binM, -1.4, 2.0, sd * 1.12, P, { cast: false }); b.rotation.x = sd * 0.35; }
  box(17.5, 0.04, 0.22, glow('#fff3dc', 1.3), -1.4, 2.42, 0, P, { cast: false }); PP.strip = P.children[P.children.length - 1];
  const rowT = (s) => canvasTex(128, 64, (g) => { g.fillStyle = '#d8d0be'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#2a2a2a'; g.font = '44px InterB'; g.textAlign = 'center'; g.fillText(s, 64, 48); });
  for (const n of [16, 17, 18, 19]) { const m = plane(0.22, 0.11, texMat(rowT(n + ' ABC')), P); m.position.set(ROWX(n), 1.79, -0.75); m.rotation.set(-Math.PI / 2 + 0.95, 0, 0); m.rotation.order = 'YXZ'; m.rotation.y = Math.PI / 2; m.rotation.x = 0.6; }
  PP.cabL = []; for (const x of [6, 1, -4, -9]) { const l = new THREE.PointLight('#ffe6c4', 7, 7, 1.3); l.position.set(x, 2.25, 0); P.add(l); PP.cabL.push(l); }
  // forward bulkhead (galley curtain) and the cockpit; aft bulkhead with the door to the airstair
  box(0.1, 2.4, 3.6, std('#9a8a6a', { r: 0.9 }), 7.0, 1.2, -0.95, P).scale.z = 0.45; box(0.1, 2.4, 1.6, std('#9a8a6a', { r: 0.9 }), 7.0, 1.2, 1.2, P);
  for (const sd of [-1, 1]) box(0.1, 2.6, 1.3, std('#5a5048'), 10.6, 1.3, sd * 1.15, P); box(0.1, 0.6, 1.0, std('#5a5048'), 10.6, 2.3, 0, P);
  const panel = box(0.6, 0.7, 2.2, std('#2a2c30', { r: 0.6 }), 13.1, 0.95, 0, P); const gT = canvasTex(512, 256, (g) => { g.fillStyle = '#1a1b1e'; g.fillRect(0, 0, 512, 256); for (let i = 0; i < 14; i++) { const x = 40 + (i % 7) * 70, y = 70 + Math.floor(i / 7) * 110; g.strokeStyle = '#ddd'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 26, 0, 7); g.stroke(); g.strokeStyle = '#ffb040'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 18 * Math.cos(i), y + 18 * Math.sin(i)); g.stroke(); } });
  const gp = plane(2.1, 0.6, glow('#ffffff', 0.9), P); gp.material.map = gT; gp.position.set(12.79, 1.12, 0); gp.rotation.y = -Math.PI / 2;
  for (const sd of [-1, 1]) { const g = new THREE.Group(); g.position.set(12.0, 0, sd * 0.55); P.add(g); box(0.5, 0.12, 0.5, std('#3a3028'), 0, 0.45, 0, g); box(0.12, 0.8, 0.5, std('#3a3028'), -0.26, 0.85, 0, g); }
  for (const sd of [-1, 1]) { const y = new THREE.Group(); y.position.set(12.55, 0.95, sd * 0.55); P.add(y); box(0.04, 0.3, 0.04, dark, 0, 0, 0, y); box(0.04, 0.05, 0.32, dark, 0, 0.15, 0, y); }
  const wsIn = plane(3.2, 0.9, glow('#7b8794', 1.0), P); wsIn.position.set(14.1, 1.75, 0); wsIn.rotation.y = -Math.PI / 2; wsIn.rotation.order = 'YXZ'; wsIn.rotation.x = -0.5; PP.wsIn = wsIn; for (const z of [-1.1, -0.4, 0.4, 1.1]) { const bar = box(0.06, 1.0, 0.07, std('#1a1b1e'), 14.05, 1.75, z, P, { cast: false }); bar.rotation.z = 0.5; }
  const ckL = new THREE.PointLight('#ffc890', 3, 4, 1.4); ckL.position.set(12.4, 1.6, 0); P.add(ckL);
  // aft bulkhead: walls either side of an open doorway; behind it the stair well
  box(0.1, 2.6, 1.3, std('#c9bfa8'), -10.5, 1.3, -1.1, P); box(0.1, 2.6, 1.3, std('#c9bfa8'), -10.5, 1.3, 1.1, P); box(0.1, 0.7, 0.9, std('#c9bfa8'), -10.5, 2.25, 0, P);
  // Florence's jump seat on the bulkhead (faces forward), a flip-down
  { const g = new THREE.Group(); g.position.set(-10.2, 0, -1.05); P.add(g); box(0.4, 0.08, 0.4, std('#3a4a5a'), 0, 0.46, 0, g); box(0.06, 0.5, 0.4, std('#3a4a5a'), -0.22, 0.8, 0, g); PP.jump = V(-10.15, 0, -1.05); }
  box(1.7, 0.1, 1.4, dark, -11.3, -0.05, 0, P, { cast: false });
  const aftL = new THREE.PointLight('#ffd9a0', 2.5, 5, 1.4); aftL.position.set(-11.3, 1.8, 0); P.add(aftL); PP.aftL = aftL;
  // the aft airstair: hinged at the belly behind the bulkhead; PP.stair(k) 0 = shut (part of the tail cone), 1 = down
  const SG = new THREE.Group(); SG.position.set(XA + 0.1, FC - RO + 0.03, 0); P.add(SG); PP.stairG = SG;
  { const st = std('#9a9da2', { r: 0.5, m: 0.6 }); const len = 3.2; box(len, 0.06, 0.92, st, -len / 2, 0, 0, SG); for (let k = 0; k < 9; k++) box(0.06, 0.1, 0.92, std('#5a5d62', { m: 0.6 }), -0.2 - k * 0.34, 0.06, 0, SG, { cast: false });
    for (const sd of [-1, 1]) { box(len, 0.3, 0.05, st, -len / 2, 0.15, sd * 0.47, SG); box(len * 0.9, 0.04, 0.04, std('#2a2a2e', { m: 0.6 }), -len * 0.47, 0.85, sd * 0.47, SG); }
    const under = box(len, 0.04, 1.1, white, -len / 2, -0.06, 0, SG); }
  PP.stairLen = 3.2;
  PP.stair = (k) => { SG.rotation.z = lerp(-0.34, 0.62, k); };   // closed: angled up into the cone; open: hanging down behind
  PP.stair(0);
  // passenger door (front left) + a mobile stair for the ground scenes
  const doorOpen = plane(0.9, 1.85, glow('#ffd9a8', 0.9), P); doorOpen.position.set(9.5, 0.95, -RO - 0.02); doorOpen.rotation.y = Math.PI; PP.doorOpen = doorOpen;
  P.traverse(o => { if (o.isMesh && !o.material.isMeshBasicMaterial) { o.castShadow = o.castShadow ?? true; o.receiveShadow = true; } });
  hull.castShadow = false; inner.castShadow = false;
}
const PW = (x, y, z) => PLANE.localToWorld(V(x, y, z));
const PDIR = (x, y, z) => V(x, y, z).applyQuaternion(PLANE.quaternion);
function planeAt(P, yaw = 0, pitch = 0, roll = 0) { PLANE.position.copy(P); PLANE.rotation.set(roll, yaw, pitch, 'YZX'); PLANE.updateMatrixWorld(true); }
function planeNight(k = 1) { PP.skinM.emissive.setRGB(1.6 * k, 1.35 * k, 0.9 * k); }

// ---------- 3. the tarmac (Seattle-Tacoma, then Reno): x 150..650, plane parked at PARK facing +x ----------
const PARK = V(400, 0, 0); const TARMAC = new THREE.Group(); scene.add(TARMAC);
{ const G = TARMAC; const at = canvasTex(512, 512, (g) => { g.fillStyle = '#2a2b2f'; g.fillRect(0, 0, 512, 512); const r = rng(9); for (let i = 0; i < 9000; i++) { const v = 30 + r() * 28 | 0; g.fillStyle = `rgb(${v},${v},${v + 3})`; g.fillRect(r() * 512, r() * 512, 2, 2); } g.strokeStyle = 'rgba(15,15,18,0.6)'; g.lineWidth = 3; g.strokeRect(0, 0, 512, 512); });
  at.wrapS = at.wrapT = THREE.RepeatWrapping; at.repeat.set(40, 24);
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(600, 360), new THREE.MeshStandardMaterial({ map: at, roughness: 0.32, metalness: 0.25, color: '#cfd3da' })); gr.rotation.x = -Math.PI / 2; gr.position.set(PARK.x, 0, 0); gr.receiveShadow = true; G.add(gr);
  const yl = new THREE.Mesh(new THREE.PlaneGeometry(500, 0.3), glow('#c9a420', 0.55)); yl.rotation.x = -Math.PI / 2; yl.position.set(PARK.x, 0.01, 6); G.add(yl);
  // runway/taxi edge lights (blue) and a row of white runway lights far off
  for (let x = PARK.x - 240; x < PARK.x + 240; x += 12) for (const z of [-30, 30]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 4), glow('#4a7aff', 3)); b.position.set(x, 0.25, z); G.add(b); const h = halo(1.6, '#3a6aff', 0.8); h.position.copy(b.position); G.add(h); }
  for (let x = PARK.x - 280; x < PARK.x + 280; x += 18) { const h = halo(2.4, '#fff2d0', 0.9); h.position.set(x, 0.3, 70); G.add(h); }
  // terminal building far behind, lit windows; floodlight masts with real spot lights
  const tb = box(160, 14, 20, std('#4a4a50'), PARK.x - 20, 7, -95, G); for (let i = 0; i < 40; i++) box(2.2, 1.6, 0.1, glow('#ffd58a', 1.3), PARK.x - 95 + i * 3.8, 5 + (i % 3) * 3, -84.9, G, { cast: false });
  const tw = cyl(2.4, 3, 26, std('#5a5a60'), PARK.x + 70, 13, -88, G); const cab = cyl(4.5, 4.5, 3.5, glow('#9ad0ff', 0.9), PARK.x + 70, 27.5, -88, G);
  PP.flood = []; for (const [dx, dz] of [[-14, -22], [22, -24]]) { cyl(0.25, 0.3, 18, std('#3a3a3e', { m: 0.5 }), PARK.x + dx, 9, dz, G); const hd = box(2.2, 1.0, 0.6, glow('#fff1d0', 2.2), PARK.x + dx, 18.2, dz + 0.4, G, { cast: false }); const hh = halo(9, '#ffe8c0', 0.7); hh.position.set(PARK.x + dx, 18.2, dz + 1); G.add(hh);
    const sp = new THREE.SpotLight('#ffe8c8', 900, 90, 0.75, 0.6, 1.4); sp.position.set(PARK.x + dx, 18, dz + 1); sp.target.position.set(PARK.x + dx * 0.2, 0, 2); G.add(sp, sp.target); PP.flood.push(sp); }
  // fuel truck (by the right wing) and the FBI's sedan
  const tk = new THREE.Group(); tk.position.set(PARK.x - 3, 0, 9.5); G.add(tk); PP.truck = tk;
  { const y = std('#e3b62a', { r: 0.5 }), w = std('#ececec', { r: 0.4, m: 0.3 }), d = std('#1a1a1c', { r: 0.8 });
    box(2.6, 2.0, 2.3, y, 3.6, 1.6, 0, tk); box(0.05, 0.9, 2.0, std('#1b2230', { r: 0.1, m: 0.5 }), 4.92, 2.0, 0, tk, { cast: false }); const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 6.2, 24), w); tank.rotation.z = Math.PI / 2; tank.position.set(-0.9, 1.85, 0); tank.scale.z = 0.92; tank.castShadow = true; tk.add(tank);
    box(8.6, 0.4, 2.0, d, 0.3, 0.6, 0, tk); for (const x of [-2.6, -1.2, 3.6]) for (const sd of [-1, 1]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 16), d); wh.rotation.x = Math.PI / 2; wh.position.set(x, 0.5, sd * 1.0); tk.add(wh); }
    const lb = canvasTex(512, 128, (g) => { g.fillStyle = '#ececec'; g.fillRect(0, 0, 512, 128); g.fillStyle = '#b3202a'; g.font = '86px Anton'; g.textAlign = 'center'; g.fillText('FUEL', 256, 100); }); for (const sd of [-1, 1]) { const m = plane(2.6, 0.65, texMat(lb), tk); m.position.set(-0.9, 1.9, sd * 1.07); m.rotation.y = sd < 0 ? Math.PI : 0; }
    const amber = halo(1.4, '#ffaa30', 1.2); amber.position.set(3.6, 2.75, 0); tk.add(amber); PP.amber = amber; }
  const car = new THREE.Group(); car.position.set(PARK.x - 20, 0, -12); car.rotation.y = 0.5; G.add(car);
  { const b = std('#20232a', { r: 0.25, m: 0.6 }); box(5.2, 0.7, 1.9, b, 0, 0.6, 0, car); box(2.6, 0.55, 1.75, b, -0.3, 1.2, 0, car); box(2.5, 0.42, 1.78, std('#0d1118', { r: 0.1, m: 0.5 }), -0.3, 1.2, 0, car, { cast: false });
    for (const sd of [-1, 1]) { const hl = new THREE.Mesh(new THREE.CircleGeometry(0.14, 16), glow('#fff6dc', 3)); hl.position.set(2.61, 0.7, sd * 0.65); hl.rotation.y = Math.PI / 2; car.add(hl); const hh = halo(1.4, '#fff2cc', 0.7); hh.position.set(2.7, 0.7, sd * 0.65); car.add(hh); }
    for (const x of [-1.6, 1.6]) for (const sd of [-1, 1]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.25, 16), std('#111')); wh.rotation.x = Math.PI / 2; wh.position.set(x, 0.36, sd * 0.92); car.add(wh); } }
  // mobile stair for the passengers at the front door
  const ms = new THREE.Group(); ms.position.set(PARK.x + 9.5, 0, -3.4); G.add(ms); PP.mstair = ms;
  { const m = std('#d8d8d8', { r: 0.5, m: 0.3 }); const n = 12, h = 2.45; for (let k = 0; k < n; k++) box(0.32, 0.06, 1.1, m, 0, (k + 1) * h / n, -3.6 + k * 0.3, ms); for (const sd of [-1, 1]) { const r = box(0.05, 0.05, 4.3, m, sd * 0.0 + 0, 0, 0, ms); r.position.set(sd * 0.55, 1.9, -1.8); r.rotation.x = -0.52; }
    box(1.2, 0.08, 1.2, m, 0, h, 0.0, ms); box(1.4, 0.6, 4.8, std('#3a3a3e'), 0, 0.3, -1.8, ms); ms.rotation.y = 0; }
}

// ---------- 4. the night forest (x 1000..4000): hills of firs, a river (z ≈ 380), a logging road (z ≈ -600) ----------
const RIVZ = 380, ROADZ = -600, CLR = { x: 2000, z: 200 };
const noise2 = (x, z) => Math.sin(x * 0.011) * Math.cos(z * 0.013) * 1.0 + Math.sin(x * 0.027 + 1.3) * Math.sin(z * 0.021 + 0.7) * 0.5 + Math.sin(x * 0.061 + z * 0.043) * 0.18;
const hF = (x, z) => { let h = noise2(x, z) * 26 + 10; const dr = Math.abs(z - RIVZ), dd = Math.abs(z - ROADZ); h = lerp(-3, h, ease((dr - 10) / 70)); h = lerp(1.0 + noise2(x, ROADZ) * 4, h, ease((dd - 6) / 40)); return h; };
const FOREST = new THREE.Group(); scene.add(FOREST);
{ const G = FOREST, X0 = 1000, X1 = 4000, Z0 = -1500, Z1 = 1500, N = 150;
  const tg = new THREE.PlaneGeometry(X1 - X0, Z1 - Z0, N, N); tg.rotateX(-Math.PI / 2); const p = tg.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + (X0 + X1) / 2, z = p.getZ(i); p.setXYZ(i, x, hF(x, z), z); } tg.computeVertexNormals();
  const gt = canvasTex(256, 256, (g) => { g.fillStyle = '#1f2a1a'; g.fillRect(0, 0, 256, 256); const r = rng(3); for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${30 + r() * 30 | 0},${40 + r() * 30 | 0},${25 + r() * 20 | 0},0.6)`; g.fillRect(r() * 256, r() * 256, 3, 3); } }); gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(600, 600);
  const ter = new THREE.Mesh(tg, std('#ffffff', { r: 1, extra: { map: gt } })); ter.receiveShadow = true; G.add(ter);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, 60), new THREE.MeshStandardMaterial({ color: '#0e1a22', roughness: 0.12, metalness: 0.7 })); water.rotation.x = -Math.PI / 2; water.position.set((X0 + X1) / 2, -1.2, RIVZ); G.add(water);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, 7, 300, 1), std('#2c2c30', { r: 0.7 })); road.rotation.x = -Math.PI / 2; { const q = road.geometry.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i) + (X0 + X1) / 2; q.setZ(i, hF(x, ROADZ) + 0.06); } road.geometry.computeVertexNormals(); }
  road.position.set((X0 + X1) / 2, 0, ROADZ); G.add(road);
  const cl = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, 0.15, 300, 1), glow('#bfae6a', 0.5)); cl.rotation.x = -Math.PI / 2; { const q = cl.geometry.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i) + (X0 + X1) / 2; q.setZ(i, hF(x, ROADZ) + 0.08); } } cl.position.set((X0 + X1) / 2, 0, ROADZ); G.add(cl);
  // firs: an instanced cone stack + trunk, ~40k, denser near the search area
  const fir = mergeGeometries([new THREE.ConeGeometry(1.0, 2.0, 7).translate(0, 2.2, 0), new THREE.ConeGeometry(0.8, 1.8, 7).translate(0, 3.2, 0), new THREE.ConeGeometry(0.55, 1.5, 7).translate(0, 4.1, 0)]);
  const trunk = new THREE.CylinderGeometry(0.1, 0.16, 1.6, 6).translate(0, 0.8, 0);
  const M = 42000, firM = new THREE.InstancedMesh(fir, std('#1a2f1f', { r: 1 }), M), trM = new THREE.InstancedMesh(trunk, std('#2a1f16', { r: 1 }), M); const r = rng(17), dm = new THREE.Object3D(); let n = 0;
  const col = new THREE.Color(); 
  while (n < M) { const x = X0 + r() * (X1 - X0), z = Z0 + r() * (Z1 - Z0); if (Math.abs(z - RIVZ) < 40 || Math.abs(z - ROADZ) < 9 || Math.hypot(x - CLR.x, z - CLR.z) < 11) continue; const s = 3.2 + r() * 4.5; dm.position.set(x, hF(x, z) - 0.3, z); dm.rotation.set(0, r() * 6, 0); dm.scale.set(s * (0.8 + r() * 0.3), s, s * (0.8 + r() * 0.3)); dm.updateMatrix(); firM.setMatrixAt(n, dm.matrix); trM.setMatrixAt(n, dm.matrix);
    col.setHSL(0.36 + r() * 0.06, 0.35, 0.12 + r() * 0.08); firM.setColorAt(n, col); n++; }
  firM.castShadow = true; firM.receiveShadow = true; G.add(firM, trM); FOREST.firs = firM;
}
// the search party's flashlights (beams) and a drag boat on the river
const BEAMS = []; for (let i = 0; i < 3; i++) { const g = new THREE.ConeGeometry(1.6, 12, 20, 1, true); g.translate(0, -6, 0); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff2c8').multiplyScalar(0.12), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); scene.add(m); m.visible = false;
  const sp = new THREE.SpotLight('#fff0c8', 40, 30, 0.22, 0.5, 1.3); scene.add(sp, sp.target); sp.visible = false; BEAMS.push({ m, sp }); }
function beam(i, from, dir) { const b = BEAMS[i]; b.m.visible = b.sp.visible = true; b.m.position.copy(from); b.m.lookAt(from.clone().add(dir)); b.sp.position.copy(from); b.sp.target.position.copy(from.clone().addScaledVector(dir, 10)); b.sp.target.updateMatrixWorld(); }
const BOAT = new THREE.Group(); scene.add(BOAT);
{ const h = std('#5a6a5a', { r: 0.6 }); box(4.2, 0.6, 1.6, h, 0, 0.3, 0, BOAT); box(0.8, 0.8, 1.0, std('#d8d4c8'), -1.0, 0.9, 0, BOAT); const lamp = halo(2.2, '#fff0c0', 1.0); lamp.position.set(1.6, 1.4, 0); BOAT.add(lamp);
  const pole = cyl(0.03, 0.03, 3.2, std('#3a3a3a', { m: 0.5 }), -1.8, 1.0, 0.6, BOAT); pole.rotation.z = 1.0; const rope = cyl(0.01, 0.01, 2.2, std('#d8d0b8'), -3.0, -0.2, 0.6, BOAT); }
BOAT.position.set(2400, -1.1, RIVZ - 6);
// the parachute snagged in a fir (for the last question)
const CHUTE = new THREE.Group(); scene.add(CHUTE); CHUTE.visible = false;
{ const g = new THREE.SphereGeometry(3.2, 32, 12, 0, Math.PI * 2, 0, Math.PI * 0.42); const p = g.attributes.position; const r = rng(4); for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)); p.setY(i, p.getY(i) + Math.sin(a * 3) * 0.5 + (r() - 0.5) * 0.25); } g.computeVertexNormals();
  const ct = canvasTex(256, 64, (gg) => { for (let i = 0; i < 16; i++) { gg.fillStyle = i % 2 ? '#f0ece2' : '#d9772a'; gg.fillRect(i * 16, 0, 16, 64); } }); ct.wrapS = THREE.RepeatWrapping;
  const can = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: ct, roughness: 0.85, side: THREE.DoubleSide })); can.rotation.set(0.9, 0, 0.35); can.castShadow = true; CHUTE.add(can);
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; const ln = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 6, 3), new THREE.MeshBasicMaterial({ color: '#cfc8b4' })); ln.position.set(Math.cos(a) * 1.2, -2.6, Math.sin(a) * 1.2 + 1.2); ln.rotation.set(Math.sin(a) * 0.3 + 0.5, 0, Math.cos(a) * 0.3); CHUTE.add(ln); } }

// ---------- 5. the FBI office (x ≈ -60): desk, corkboard of suspects, the composite sketch, a copy camera ----------
const OFF = V(-60, 0, 0); const OFFICE = new THREE.Group(); scene.add(OFFICE);
const sketchTex = canvasTex(600, 800, (g) => { g.fillStyle = '#f2ecdc'; g.fillRect(0, 0, 600, 800); g.fillStyle = '#1a1a1a'; g.font = '64px Anton'; g.textAlign = 'center'; g.fillText('WANTED BY THE FBI', 300, 80); g.font = '30px InterB'; g.fillText('AIRCRAFT HIJACKING · NOV. 24, 1971', 300, 124);
  g.strokeStyle = '#2a2a2a'; g.lineWidth = 3; g.strokeRect(100, 150, 400, 440); g.fillStyle = '#e8e2d0'; g.fillRect(102, 152, 396, 436);
  const sk = (x0, y0, x1, y1) => { g.beginPath(); g.moveTo(x0 + (Math.random() - 0.5) * 3, y0); g.lineTo(x1, y1 + (Math.random() - 0.5) * 3); g.stroke(); };
  g.strokeStyle = 'rgba(30,30,30,0.85)'; g.lineWidth = 2; g.beginPath(); g.ellipse(300, 330, 130, 120, 0, 0, 7); g.stroke(); g.beginPath(); g.ellipse(300, 332, 128, 118, 0, 0, 7); g.stroke();
  for (let i = 0; i < 60; i++) sk(180 + i * 4, 260 - Math.sin(i / 60 * Math.PI) * 50, 186 + i * 4, 230 - Math.sin(i / 60 * Math.PI) * 56);
  g.fillStyle = '#1a1a1a'; g.beginPath(); g.ellipse(300, 315, 120, 26, 0, 0, 7); g.fill(); g.fillStyle = '#6a6a6a'; g.beginPath(); g.ellipse(250, 308, 22, 6, 0, 0, 7); g.fill();
  g.lineWidth = 5; g.beginPath(); g.moveTo(272, 400); g.quadraticCurveTo(300, 388, 328, 402); g.stroke();
  g.lineWidth = 2; for (let i = 0; i < 40; i++) sk(200 + i * 5, 460, 230 + i * 3.5, 590); g.fillStyle = '#1a1a1a'; g.beginPath(); g.moveTo(290, 470); g.lineTo(310, 470); g.lineTo(318, 588); g.lineTo(282, 588); g.fill();
  g.font = '26px InterB'; g.fillStyle = '#1a1a1a'; g.textAlign = 'left'; ['Alias: "Dan Cooper"', 'Age: mid 40s · Height: 5\'10"-6\'', 'Dark suit, black clip-on tie', 'Dark sunglasses · Smokes, bourbon'].forEach((s, i) => g.fillText(s, 90, 640 + i * 36)); });
{ const G = OFFICE, wall = std('#5e6a5e', { r: 0.9 }), wood = std('#5a3a24', { r: 0.6 });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(10, 8), std('#4a3a2c', { r: 0.7 })); fl.rotation.x = -Math.PI / 2; fl.position.set(OFF.x, 0, 0); fl.receiveShadow = true; G.add(fl);
  box(10, 3.4, 0.2, wall, OFF.x, 1.7, -3.5, G); box(0.2, 3.4, 8, wall, OFF.x - 4.5, 1.7, 0, G); box(0.2, 3.4, 8, wall, OFF.x + 4.5, 1.7, 0, G); box(10, 0.2, 8, std('#c8c2b2'), OFF.x, 3.4, 0, G, { cast: false });
  // desk, lamp, phone, typewriter, the case folder (PP.folder), the serial-number list, bills, the copy camera
  box(2.4, 0.06, 1.1, wood, OFF.x, 0.78, -1.6, G); for (const sd of [-1, 1]) box(0.5, 0.76, 1.0, wood, OFF.x + sd * 0.9, 0.38, -1.6, G);
  const lampG = new THREE.Group(); lampG.position.set(OFF.x - 0.85, 0.81, -1.85); G.add(lampG); cyl(0.12, 0.14, 0.04, std('#2a4a2a', { m: 0.4 }), 0, 0.02, 0, lampG); cyl(0.015, 0.015, 0.45, std('#c9a84a', { m: 0.8 }), 0, 0.25, 0, lampG); const shade = cyl(0.08, 0.2, 0.14, std('#2a5a2a', { r: 0.4 }), 0.1, 0.48, 0.05, lampG); shade.rotation.z = -0.4;
  const dl = new THREE.PointLight('#ffd9a0', 6, 5, 1.4); dl.position.set(OFF.x - 0.7, 1.15, -1.6); G.add(dl); const ol = new THREE.PointLight('#e8f0ff', 6, 10, 1.2); ol.position.set(OFF.x + 1, 3.0, 1.5); G.add(ol);
  box(0.42, 0.14, 0.34, std('#1e1e20', { r: 0.5 }), OFF.x + 0.75, 0.88, -1.95, G); box(0.24, 0.1, 0.18, std('#111'), OFF.x + 0.2, 0.86, -2.0, G);
  const fT = canvasTex(512, 384, (g) => { g.fillStyle = '#d9c08a'; g.fillRect(0, 0, 512, 384); g.fillStyle = '#3a2a14'; g.font = '40px InterB'; g.fillText('FEDERAL BUREAU OF INVESTIGATION', 20, 60); g.font = '72px Anton'; g.fillText('NORJAK', 20, 160); g.font = '34px InterB'; g.fillText('CASE FILE 164-81 · "D.B. COOPER"', 20, 220); g.fillText('OPENED 11-24-1971', 20, 270); });
  const folder = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.36), texMat(fT)); folder.rotation.x = -Math.PI / 2; folder.position.set(OFF.x - 0.05, 0.812, -1.45); G.add(folder); PP.folder = folder;
  const stT = canvasTex(512, 200, (g) => { g.strokeStyle = '#c4161c'; g.lineWidth = 14; g.strokeRect(10, 10, 492, 180); g.fillStyle = '#c4161c'; g.font = '108px Anton'; g.textAlign = 'center'; g.fillText('INACTIVE', 256, 140); g.font = '30px InterB'; g.fillText('JULY 2016', 256, 182); });
  const stamp = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.13), new THREE.MeshBasicMaterial({ map: stT, transparent: true, opacity: 0.92 })); stamp.rotation.x = -Math.PI / 2; stamp.rotation.z = 0.12; stamp.position.set(OFF.x - 0.02, 0.816, -1.42); G.add(stamp); PP.stamp = stamp;
  const lstT = canvasTex(400, 560, (g) => { g.fillStyle = '#f4f0e4'; g.fillRect(0, 0, 400, 560); g.fillStyle = '#222'; g.font = '22px InterB'; g.fillText('RANSOM SERIAL NUMBERS ($20)', 20, 40); const r = rng(31); for (let i = 0; i < 18; i++) { const s = i === 9 ? 'L 03311625 B' : `L ${String(10000000 + (r() * 89999999 | 0)).slice(0, 8)} ${'ABCDEFG'[i % 7]}`; g.font = '24px monospace'; g.fillText(s, 30, 90 + i * 26); } g.strokeStyle = '#c4161c'; g.lineWidth = 4; g.beginPath(); g.ellipse(110, 315, 100, 18, 0, 0, 7); g.stroke(); });
  const lst = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.36), texMat(lstT)); lst.rotation.x = -Math.PI / 2; lst.position.set(OFF.x + 0.45, 0.812, -1.45); G.add(lst); PP.list = lst;
  // corkboard: 800 suspects (little index cards) with red string
  const cbT = canvasTex(1024, 640, (g) => { g.fillStyle = '#a87a4a'; g.fillRect(0, 0, 1024, 640); const r = rng(77); const pts = []; for (let i = 0; i < 160; i++) { const x = 20 + (i % 20) * 50 + r() * 6, y = 20 + Math.floor(i / 20) * 76 + r() * 8; g.fillStyle = '#f2ecdc'; g.save(); g.translate(x + 20, y + 28); g.rotate((r() - 0.5) * 0.2); g.fillRect(-20, -28, 40, 56); g.fillStyle = '#ccc6b6'; g.beginPath(); g.arc(0, -8, 10, 0, 7); g.fill(); g.fillStyle = '#555'; g.fillRect(-14, 10, 28, 3); g.fillRect(-14, 16, 20, 3); g.restore(); if (r() < 0.12) pts.push([x + 20, y + 4]); g.fillStyle = '#c4161c'; g.beginPath(); g.arc(x + 20, y + 3, 3, 0, 7); g.fill(); }
    g.strokeStyle = '#c4161c'; g.lineWidth = 2; for (let i = 1; i < pts.length; i++) { g.beginPath(); g.moveTo(...pts[i - 1]); g.lineTo(...pts[(i * 7) % pts.length]); g.stroke(); } });
  const cb = plane(3.2, 2.0, texMat(cbT), G); cb.position.set(OFF.x + 0.6, 1.85, -3.38); PP.cork = cb; box(3.3, 2.1, 0.04, wood, OFF.x + 0.6, 1.85, -3.41, G);
  const sk = plane(0.6, 0.8, texMat(sketchTex), G); sk.position.set(OFF.x - 1.85, 1.9, -3.37); PP.sketch = sk;
  // blinds with night outside
  const wn = plane(1.6, 1.3, glow('#1a2438', 1), G); wn.position.set(OFF.x + 4.38, 1.9, -0.5); wn.rotation.y = -Math.PI / 2; for (let k = 0; k < 12; k++) box(0.02, 0.04, 1.6, std('#d8d0b8'), OFF.x + 4.35, 1.3 + k * 0.11, -0.5, G, { cast: false });
  // copy stand with a big camera over a spread of bills (PP.copy)
  const cs = new THREE.Group(); cs.position.set(OFF.x + 0.1, 0.81, -1.55); G.add(cs); PP.copy = cs; cs.visible = false;
  cyl(0.02, 0.02, 0.9, std('#2a2a2a', { m: 0.6 }), -0.42, 0.45, -0.2, cs); const cam = new THREE.Group(); cam.position.set(-0.05, 0.72, -0.08); cs.add(cam); box(0.2, 0.12, 0.14, std('#1a1a1a', { r: 0.4 }), 0, 0, 0, cam); cyl(0.05, 0.05, 0.12, std('#2a2a2a', { m: 0.6 }), 0, -0.1, 0, cam); box(0.38, 0.03, 0.03, std('#2a2a2a', { m: 0.6 }), -0.2, 0, -0.1, cam);
  const flashH = halo(1.2, '#ffffff', 2.0); flashH.position.set(0.08, 0.14, -0.08); cam.add(flashH); PP.flash = flashH; flashH.visible = false;
  for (let i = 0; i < 12; i++) { const b = plane(0.16, 0.07, billMat, cs); b.rotation.x = -Math.PI / 2; b.position.set(-0.24 + (i % 4) * 0.17, 0.004, -0.14 + Math.floor(i / 4) * 0.08); }
}

// ---------- 6. the Columbia riverbank, 1980 (x ≈ -400, day): sand, water, far shore ----------
const BANK = V(-400, 0, 0); const RIVER = new THREE.Group(); scene.add(RIVER);
{ const G = RIVER; const st = canvasTex(512, 512, (g) => { g.fillStyle = '#c9b48a'; g.fillRect(0, 0, 512, 512); const r = rng(12); for (let i = 0; i < 12000; i++) { const v = r(); g.fillStyle = `rgba(${150 + v * 70 | 0},${130 + v * 60 | 0},${95 + v * 50 | 0},0.7)`; g.fillRect(r() * 512, r() * 512, 2, 2); } }); st.wrapS = st.wrapT = THREE.RepeatWrapping; st.repeat.set(60, 30);
  const sg = new THREE.PlaneGeometry(240, 120, 60, 30); sg.rotateX(-Math.PI / 2); const p = sg.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), x = p.getX(i); p.setY(i, (z > 10 ? -(z - 10) * 0.08 : 0) + Math.sin(x * 0.3) * Math.cos(z * 0.4) * 0.06); } sg.computeVertexNormals();
  const sand = new THREE.Mesh(sg, std('#ffffff', { r: 0.95, extra: { map: st } })); sand.position.set(BANK.x, 0, 0); sand.receiveShadow = true; G.add(sand);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1200), new THREE.MeshStandardMaterial({ color: '#4a6e86', roughness: 0.18, metalness: 0.5 })); water.rotation.x = -Math.PI / 2; water.position.set(BANK.x, -0.45, 640); G.add(water);
  const far = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 3, 7).translate(0, 1.5, 0), std('#2f4a2e', { r: 1 }), 600); const r = rng(8), d = new THREE.Object3D(); for (let i = 0; i < 600; i++) { d.position.set(BANK.x - 700 + r() * 1400, -0.4, 600 + r() * 120); const s = 6 + r() * 8; d.scale.set(s * 0.6, s, s * 0.6); d.updateMatrix(); far.setMatrixAt(i, d.matrix); } G.add(far);
  const hills = new THREE.Mesh(new THREE.PlaneGeometry(2400, 300, 60, 1), std('#5e7a8a', { r: 1 })); { const q = hills.geometry.attributes.position; for (let i = 0; i < q.count; i++) if (q.getY(i) > 0) q.setY(i, 150 - 60 + Math.sin(q.getX(i) * 0.01) * 40 + Math.sin(q.getX(i) * 0.031) * 18); } hills.position.set(BANK.x, 0, 800); hills.rotation.y = Math.PI; G.add(hills);
  const drift = cyl(0.25, 0.3, 4.5, std('#8a7a62', { r: 1 }), BANK.x + 3.5, 0.18, -1.6, G); drift.rotation.z = Math.PI / 2; drift.rotation.y = 0.4;
  for (let i = 0; i < 40; i++) { const g2 = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.5, 4), std('#7a8a4a')); g2.position.set(BANK.x - 8 + r() * 16, 0.2, -6 - r() * 6); g2.rotation.z = (r() - 0.5) * 0.5; G.add(g2); }
}
// the three bundles of rotting twenties (half buried at the boy's feet), a little hole
const BUNDLES = new THREE.Group(); scene.add(BUNDLES); BUNDLES.position.set(BANK.x + 0.45, 0, 0.35);
{ const rot = canvasTex(512, 220, (g) => { g.drawImage(billTex.image, 0, 0); g.fillStyle = 'rgba(90,70,40,0.55)'; g.fillRect(0, 0, 512, 220); const r = rng(2); for (let i = 0; i < 200; i++) { g.fillStyle = `rgba(${60 + r() * 50 | 0},${50 + r() * 30 | 0},30,${0.3 + r() * 0.5})`; g.beginPath(); g.arc(r() * 512, r() * 220, 4 + r() * 18, 0, 7); g.fill(); } });
  const bm = [std('#7a6a4a'), std('#7a6a4a'), std('#7a6a4a'), std('#7a6a4a'), texMat(rot, { r: 1 }), std('#6a5a3a')];
  for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.07), bm); b.position.set(i * 0.12 - 0.12, 0.012 - i * 0.004, (i % 2) * 0.05); b.rotation.set((i - 1) * 0.12, i * 0.5, 0.05); b.castShadow = true; BUNDLES.add(b);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.038, 0.072), std('#5a3a2a')); band.position.copy(b.position); band.rotation.copy(b.rotation); BUNDLES.add(band); }
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.32, 24), std('#8a7450', { r: 1 })); hole.rotation.x = -Math.PI / 2; hole.position.set(-0.02, 0.004, 0.02); hole.scale.set(1.2, 0.8, 1); BUNDLES.add(hole); }

// ---------- props ----------
const PROPS = new THREE.Group(); scene.add(PROPS);
// briefcase: PROP.case (group) with a hinged lid (PROP.lid) and the "bomb" inside
const PROP = {};
{ const c = new THREE.Group(); PROPS.add(c); PROP.case = c; const lth = std('#4a2e1c', { r: 0.55 }), brass = std('#c9a84a', { r: 0.3, m: 0.8 });
  box(0.44, 0.05, 0.3, lth, 0, 0.025, 0, c); for (const sd of [-1, 1]) { box(0.44, 0.09, 0.012, lth, 0, 0.07, sd * 0.144, c); box(0.012, 0.09, 0.3, lth, sd * 0.214, 0.07, 0, c); }
  box(0.42, 0.005, 0.28, std('#6a1a1a', { r: 0.9 }), 0, 0.052, 0, c, { cast: false });
  const lid = new THREE.Group(); lid.position.set(0, 0.115, -0.15); c.add(lid); PROP.lid = lid; box(0.44, 0.03, 0.3, lth, 0, 0.0, 0.15, lid); box(0.44, 0.05, 0.012, lth, 0, -0.02, 0.294, lid);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.008, 6, 16, Math.PI), lth); handle.position.set(0, 0.03, 0.31); handle.rotation.x = Math.PI / 2; handle.rotation.y = Math.PI; lid.add(handle); for (const sd of [-1, 1]) box(0.03, 0.025, 0.012, brass, sd * 0.12, -0.0, 0.302, lid);
  // eight red sticks, a battery, wires
  const redM = std('#c4221c', { r: 0.6 }); for (let i = 0; i < 8; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.2, 14), redM); s.rotation.z = Math.PI / 2; s.position.set(-0.07, 0.075, -0.115 + i * 0.033 + (i > 3 ? 0.012 : 0)); s.castShadow = true; c.add(s); }
  box(0.022, 0.05, 0.27, std('#1a1a1a'), -0.07, 0.07, 0, c, { cast: false });
  const bat = box(0.1, 0.06, 0.14, std('#2a2a2e', { r: 0.4 }), 0.12, 0.08, -0.04, c); const bl = plane(0.09, 0.05, texMat(canvasTex(128, 64, (g) => { g.fillStyle = '#e8d24a'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#111'; g.font = '30px Anton'; g.fillText('6 VOLT', 14, 44); })), c); bl.rotation.x = -Math.PI / 2; bl.position.set(0.12, 0.111, -0.04);
  for (const [col, pts] of [['#d82020', [[0.08, 0.1, -0.08], [0.03, 0.13, -0.06], [-0.02, 0.1, -0.1], [-0.07, 0.1, -0.09]]], ['#2050d8', [[0.15, 0.1, -0.08], [0.12, 0.14, 0.04], [0.0, 0.11, 0.1], [-0.07, 0.1, 0.09]]], ['#e8e020', [[0.1, 0.1, 0.0], [0.05, 0.12, 0.05], [-0.05, 0.1, 0.02]]]]) {
    const cu = new THREE.CatmullRomCurve3(pts.map(p => V(...p))); const tm = new THREE.Mesh(new THREE.TubeGeometry(cu, 24, 0.005, 6), std(col, { r: 0.5 })); c.add(tm); } }
PROP.openCase = (k) => { PROP.lid.rotation.x = -k * 1.75; };
// bourbon glass, cigarette + smoke, the note, the money bag, the parachute pack, the clip-on tie, a lighter flame
{ const gl = new THREE.Group(); PROPS.add(gl); PROP.glass = gl; const g = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.09, 16, 1, true), new THREE.MeshStandardMaterial({ color: '#dfe8f0', transparent: true, opacity: 0.45, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide })); gl.add(g);
  const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.05, 16), new THREE.MeshStandardMaterial({ color: '#b86a1a', transparent: true, opacity: 0.85, roughness: 0.1 })); liq.position.y = -0.018; gl.add(liq);
  for (let i = 0; i < 2; i++) { const ice = box(0.022, 0.022, 0.022, new THREE.MeshStandardMaterial({ color: '#eef6ff', transparent: true, opacity: 0.7, roughness: 0.1 }), (i - 0.5) * 0.02, 0.008, 0, gl, { cast: false }); ice.rotation.set(i, i * 2, 0); } }
{ const cg = new THREE.Group(); PROPS.add(cg); PROP.cig = cg; const s = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.07, 8), std('#f4f0e6')); s.rotation.z = Math.PI / 2; cg.add(s); const f = new THREE.Mesh(new THREE.CylinderGeometry(0.0058, 0.0058, 0.018, 8), std('#d8a050')); f.rotation.z = Math.PI / 2; f.position.x = -0.03; cg.add(f);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 6), glow('#ff6a20', 3)); tip.position.x = 0.036; cg.add(tip); const th = halo(0.05, '#ff7020', 1.2); th.position.x = 0.036; cg.add(th); PROP.cigTip = tip; }
const smokeTex = canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(230,230,235,0.55)'); gr.addColorStop(1, 'rgba(230,230,235,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
PROP.smoke = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, opacity: 0.5 })); PROPS.add(s); PROP.smoke.push(s); }
function smokeFrom(P, t, k = 1) { PROP.smoke.forEach((s, i) => { const a = ((t * 0.35 + i / PROP.smoke.length) % 1); s.visible = true; s.position.copy(P).add(V(Math.sin(i * 2.1 + t * 0.8) * 0.05 * a, a * 0.45, Math.cos(i * 1.3 + t) * 0.04 * a)); s.scale.setScalar(0.03 + a * 0.16); s.material.opacity = 0.5 * (1 - a) * k; }); }
{ const n = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.075), texMat(canvasTex(330, 225, (g) => { g.fillStyle = '#f8f6ee'; g.fillRect(0, 0, 330, 225); g.strokeStyle = '#a8c0e0'; g.lineWidth = 2; for (let y = 40; y < 225; y += 30) { g.beginPath(); g.moveTo(0, y); g.lineTo(330, y); g.stroke(); } g.fillStyle = '#1a2a6a'; g.font = 'italic 34px serif'; g.fillText('Miss —', 22, 60); g.fillText('I have a bomb in', 22, 120); g.fillText('my briefcase.', 22, 180); }), { side: THREE.DoubleSide }));
  PROPS.add(n); PROP.note = n; }
{ const b = new THREE.Group(); PROPS.add(b); PROP.bag = b; const m = std('#b8a682', { r: 0.95 }); const s = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 14), m); s.scale.set(1, 1.25, 0.85); s.position.y = 0.24; s.castShadow = true; b.add(s); const nk = cyl(0.05, 0.09, 0.14, m, 0, 0.55, 0, b); const tie = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 6, 16), std('#5a3a1a')); tie.rotation.x = Math.PI / 2; tie.position.y = 0.53; b.add(tie);
  const lb = plane(0.16, 0.1, texMat(canvasTex(160, 100, (g) => { g.fillStyle = '#b8a682'; g.fillRect(0, 0, 160, 100); g.fillStyle = '#3a2a1a'; g.font = '44px Anton'; g.textAlign = 'center'; g.fillText('$', 80, 70); })), b); lb.position.set(0, 0.26, 0.19); }
{ const p = new THREE.Group(); PROPS.add(p); PROP.chute = p; const m = std('#5a6040', { r: 0.9 }); const pk = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.42, 0.16), m); pk.castShadow = true; p.add(pk); for (const sd of [-1, 1]) box(0.04, 0.5, 0.18, std('#2a2a22'), sd * 0.1, 0.02, 0.04, p, { cast: false }); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 6, 12), std('#c9c9c9', { m: 0.8 })); ring.position.set(0.12, 0.1, 0.12); p.add(ring); }
{ const t = new THREE.Group(); PROPS.add(t); PROP.tie = t; const m = std('#0d0d10', { r: 0.6 }); const knot = box(0.05, 0.04, 0.012, m, 0, 0, 0, t); const blade = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.32, 4), m); blade.rotation.z = Math.PI; blade.position.y = -0.17; blade.scale.z = 0.15; t.add(blade); const clip = box(0.05, 0.01, 0.01, std('#c9c9c9', { m: 0.9 }), 0, 0.02, 0.008, t); }
{ const f = halo(0.08, '#ffb040', 2.2); PROPS.add(f); PROP.flame = f; }
BUNDLES.children.forEach(c => (c.userData.p0 = c.position.clone()));
const PROPLIST = [PROP.case, PROP.glass, PROP.cig, PROP.note, PROP.bag, PROP.chute, PROP.tie, PROP.flame, ...PROP.smoke, CASH, TKT, BUNDLES];
// attach a prop to a bone for the length of a shot (world-space copy, cheap)
function onBone(obj, c, bone, off = V(0, 0, 0), rot = null) { c.root.updateMatrixWorld(true); const b = c.bone(bone); obj.visible = true; obj.position.copy(b.localToWorld(off.clone())); const q = b.getWorldQuaternion(new THREE.Quaternion()); obj.quaternion.copy(q); if (rot) obj.rotateX(rot[0]).rotateY(rot[1]).rotateZ(rot[2]); }

// ---------- camera, shots ----------
let focus = V(0, 1, 0), shadowR = 12, dofOn = null;
function look(p, tg, fov = 45, roll = 0) { camera.position.copy(p); camera.up.set(0, 1, 0); camera.lookAt(tg); if (roll) camera.rotateZ(roll); camera.fov = fov; camera.aspect = WW / HH; camera.updateProjectionMatrix(); focus = tg.clone(); }
const dof = (dist, a = 0.01) => { dofOn = [dist, a]; }; const dofA = (a = 0.01) => dof(camera.position.distanceTo(focus), a);
const hand = (t, a = 1) => V(Math.sin(t * 0.9) * 0.02 * a + Math.sin(t * 1.7 + 1) * 0.01 * a, Math.sin(t * 1.1 + 2) * 0.015 * a, 0);
const shake = (t, a) => V(Math.sin(t * 37) * a + Math.sin(t * 23 + 1) * a * 0.6, Math.sin(t * 41 + 2) * a, Math.sin(t * 29 + 3) * a * 0.5);
const SHOTS = []; const shot = (t0, fn, o = {}) => SHOTS.push({ t0, fn, look: 'night', ...o });
let OV = null;
function resetScene() { ALL.forEach(c => { c.root.visible = false; c.root.rotation.set(0, 0, 0); c.hm.material.uniforms.base.value.copy(c.tint); });
  PROPLIST.forEach(o => (o.visible = false)); CHUTE.visible = false; PP.copy.visible = false; PP.flash.visible = false; PP.stamp.visible = false; BEAMS.forEach(b => (b.m.visible = b.sp.visible = false));
  PLANE.visible = true; planeAt(V(PARK.x, PP.groundY, 0)); PP.stair(0); planeNight(0); PP.doorOpen.visible = false; PP.land.forEach(l => (l.intensity = 0)); PP.belly.intensity = 0; PP.cabL.forEach(l => (l.intensity = 7)); PP.aftL.intensity = 2.5; PP.wallM.emissive.set('#9aa6b4'); PP.wsIn.material.color.set('#7b8794');
  PP.flood.forEach(f => (f.intensity = 900)); PROP.openCase(0); BOAT.visible = true; Object.values(PP.rowG).flat().forEach(g => (g.visible = true)); BUNDLES.children.forEach(c => { c.visible = true; c.position.copy(c.userData.p0); });
  dofOn = null; shadowR = 12; OV = null; U.uFade.value = 0; camera.up.set(0, 1, 0); KEYDIR = V(-0.35, 0.8, -0.5).normalize(); }
function beacon(t) { const on = (t * 1.1) % 1 < 0.12; PP.beacon.visible = PP.beaconH.visible = on; PP.beacon2.visible = (t * 1.1 + 0.5) % 1 < 0.12; }
// 2D overlays
const S2 = () => WW / 1080;
function rainOV(k = 1, slant = 8) { return (g, t) => { const S = S2(); g.save(); g.strokeStyle = `rgba(210,220,235,${0.33 * k})`; g.lineWidth = 2 * S; const r = rng(99);
  for (let i = 0; i < 170; i++) { const x = r() * WW, y = ((r() * HH + t * 2600 * S * (0.8 + r() * 0.4)) % (HH + 80 * S)) - 40 * S; g.beginPath(); g.moveTo(x, y); g.lineTo(x - slant * S, y + 46 * S); g.stroke(); } g.restore(); }; }
function cardOV(text, t0, t1, y = 0.2, size = 92, col = '#f4e6c4', font = 'Anton') { return (g, t) => { if (t < t0 || t > t1) return; const S = S2(), a = clamp((t - t0) / 0.25) * clamp((t1 - t) / 0.25), pop = 1 + 0.12 * (1 - ease((t - t0) / 0.25)); g.save(); g.globalAlpha = a; g.translate(WW / 2, HH * y); g.scale(pop, pop); g.font = `${size * S}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = 14 * S; g.strokeStyle = 'rgba(0,0,0,0.85)'; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); }; }
function flashOV(t0, d = 0.12) { return (g, t) => { const a = clamp(1 - Math.abs(t - t0) / d); if (a <= 0) return; g.save(); g.globalAlpha = a * 0.85; g.fillStyle = '#fff'; g.fillRect(0, 0, WW, HH); g.restore(); }; }
const both = (...fs) => (g, t) => fs.forEach(f => f && f(g, t));
// common set-ups
const FLY = (t, x0 = 1400, alt = 150, v = 60) => V(x0 + v * t, alt, 0);
function flying(t, o = {}) { const P = FLY(t, o.x0, o.alt, o.v); planeAt(P, 0, (o.pitch || 0) + Math.sin(t * 0.7) * 0.01, Math.sin(t * 0.5) * 0.02); planeNight(o.night ?? 1); beacon(t); PP.stair(o.stair ?? 0); PP.belly.intensity = o.fill ?? 60; return P; }
function cabin(t, o = {}) { planeAt(V(-2000, 400, 0)); PP.wallM.emissive.set(o.win || '#9aa6b4'); PP.stair(0);
  if (o.pax !== false) [['13A', 0], ['14E', 1], ['15B', 2], ['16F', 3], ['17D', 4], ['12C', 5]].forEach(([s, i]) => { const c = PAX[i]; const P = PP.seatPos[s]; place(c, PW(P.x + 0.05, 0, P.z), Math.PI / 2); sit(c, t, PW(0, 0.48, 0).y, PW(0, 0, 0).y); face(c, i % 2 ? 'calm' : 'listen'); headTurn(c, Math.sin(t * 0.3 + i) * 0.15, 0.1); }); }
function seatCooper(t, mood = 'calm', o = {}) { const P = PP.seatPos['18C']; place(cooper, PW(P.x + 0.05, 0, P.z), Math.PI / 2); sit(cooper, t, PW(0, 0.48, 0).y, PW(0, 0, 0).y, { noArms: o.noArms, lean: o.lean }); face(cooper, mood); return cooper; }
function floStand(t, P, ry, mood = 'calm') { place(flo, P, ry); idle(flo, t); face(flo, mood); }
const AIS = (dx, h, dz = 0.08) => PW(ROWX(18) + dx, h, dz); const hideRow = n => PP.rowG[n].forEach(g => (g.visible = false));
const AISLE18 = () => PW(ROWX(18) + 0.15, 0, -0.05);
const COOPH = () => headC(cooper);

// ---------- shots ----------
// a big fir at the clearing edge (the parachute snags in it at the end)
const BIGFIR = new THREE.Group(); scene.add(BIGFIR);
{ const m = std('#1c3322', { r: 1 }); for (let k = 0; k < 6; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(4.2 - k * 0.6, 4.2, 9), m); c.position.y = 3.5 + k * 2.4; c.castShadow = true; BIGFIR.add(c); } cyl(0.35, 0.5, 6, std('#2a1f16'), 0, 3, 0, BIGFIR, 8);
  BIGFIR.position.set(CLR.x + 9, hF(CLR.x + 9, CLR.z + 8) - 0.3, CLR.z + 8); }
const STP = d => PW(XA + 0.1 - d * Math.cos(0.62), FC - RO + 0.03 - d * Math.sin(0.62) + 0.05, 0);
const GP = (x, z, dy = 0) => V(x, hF(x, z) + dy, z);   // ground point in the forest
if (!Q.has('cam')) {
// ===== 0. HOOK: the jet over the night forest, rear stairs down, a figure on them =====
shot(0, (t) => { const P = flying(t, { x0: 1700, stair: 1 }); const S = STP(1.9); place(cooper, S, -Math.PI / 2); idle(cooper, t, 'sneak_pose'); face(cooper, 'serious'); onBone(PROP.chute, cooper, 'Spine2', V(0, 0.05, -0.2)); onBone(PROP.bag, cooper, 'LeftHand', V(0, -0.1, 0.05));
  const u = eio(t / L(1)); look(PW(lerp(-34, -26, u), lerp(-9, -6, u), lerp(-20, -15, u)), PW(-12, -1, 0), 38); shadowR = 40;
  OV = both(rainOV(0.8, 14), cardOV('THE MAN WHO JUMPED', 0.0, L(1) - 0.1, 0.12, 104, '#f4ead2'), cardOV('WITH $200,000', 0.15, L(1) - 0.1, 0.185, 96, '#ffcf3a')); }, { look: 'storm' });
// ===== 1. Portland, Nov 24 1971: terminal wide, crane down =====
const T_COOP_IN = L(1) + 1.2;
const CPATH = [V(10.5, 0, 5.5), V(5, 0, 1.5), V(1.2, 0, -1.2), V(0.4, 0, -2.55)];
const CLEN = polyLen(CPATH);
function terminal(t, o = {}) { place(agent, V(0.4, 0, -4.4), 0); idle(agent, t); face(agent, o.aMood || 'calm');
  place(PAX[0], V(-5.2, 0, 2.2), 0); sit(PAX[0], t, 0.49, 0); face(PAX[0], 'listen'); place(PAX[3], V(-3.4, 0, 2.2), 0); sit(PAX[3], t, 0.49, 0); face(PAX[3], 'calm');
  const s = o.s ?? CLEN; if (s >= CLEN) { place(cooper, CPATH[3], Math.PI); idle(cooper, t); } else walkAlong(cooper, CPATH, s); face(cooper, o.cMood || 'calm');
  onBone(PROP.case, cooper, 'RightHand', V(0, -0.2, 0.0), [0, 0, Math.PI / 2]); if (o.noCase) PROP.case.visible = false; }
shot(L(1), (t) => { const u = eio(u01(t, L(1), L(2))); terminal(t, { s: Math.max(0, (t - L(1) - 0.6) * 1.0) }); place(PAX[1], V(lerp(-8, -4, u), 0, 0.5), Math.PI / 2); SR.clipAt(PAX[1], 'walk', t * 1.1); face(PAX[1], 'calm');
  look(V(lerp(9, 7, u), lerp(5.2, 2.6, u), lerp(9.5, 8, u)), V(lerp(-1, 0, u), lerp(2.2, 1.6, u), -3), 46); shadowR = 16;
  OV = both(cardOV('NOV. 24, 1971', L(1) + 0.1, L(2) - 0.1, 0.13, 112, '#f4ead2'), cardOV('THE DAY BEFORE THANKSGIVING', wt(1, 'the') - 0.1, L(2) - 0.1, 0.19, 56, '#ffcf3a', 'InterB')); }, { look: 'terminal' });
// a quiet man in a dark suit and black tie: low tilt up as he walks toward us
const T2B = wt(2, 'walked');
shot(L(2), (t) => { const u = u01(t, L(2), T2B); const s = lerp(2.0, 5.6, u); terminal(t, { s }); const H = headC(cooper), B = SR.wp(cooper.bone('Hips'));
  const P = cooper.root.position.clone().addScaledVector(FWD(cooper), 3.4).add(V(0.4, 0.6, 0)); look(P, vl(B.clone().add(V(0, -0.1, 0)), H.clone().add(V(0, -0.4, 0)), eio(u)), 42); dofA(0.008); }, { look: 'terminal' });
// walked up to an airline counter in Portland, Oregon
shot(T2B, (t) => { const u = u01(t, T2B, L(3)); terminal(t, { s: lerp(5.6, CLEN, eio(clamp(u * 1.3))) }); headLook(agent, headC(cooper), 0.7);
  look(V(lerp(-2.4, -2.0, u), 1.6, lerp(2.8, 2.3, u)), V(0.7, 1.2, -2.6), 42); dof(5, 0.004); OV = cardOV('PORTLAND, OREGON', T2B + 0.3, L(3) - 0.05, 0.14, 92, '#f4ead2'); }, { look: 'terminal' });
// paid cash for a one-way ticket to Seattle: hands and bills on the counter
shot(L(3), (t) => { const u = u01(t, L(3), L(4)); terminal(t, { aMood: 'listen' }); PROP.case.visible = false; const C = V(0.4, 1.115, -3.35);
  arm(cooper, 'Right', vl(Lw(cooper, -0.2, 0.9, 0.25), C.clone().add(V(0.05, 0.03, 0.05)), eio(clamp(u * 2.2)))); CASH.visible = true; CASH.position.copy(vl(handP(cooper).add(V(0, -0.02, 0)), C, clamp((u - 0.4) * 3))); CASH.position.y = Math.max(CASH.position.y, 1.113);
  arm(agent, 'Right', vl(Lw(agent, 0.2, 0.9, 0.25), C.clone().add(V(-0.12, 0.05, -0.1)), eio(u01(u, 0.55, 0.9)))); headLook(agent, C, 0.8); headLook(cooper, C, 0.6);
  look(V(lerp(3.0, 2.7, u), 1.7, -0.6), V(0.4, 1.0, -3.3), 44); OV = cardOV('ONE WAY · CASH', L(3) + 0.6, L(4) - 0.05, 0.14, 84); }, { look: 'terminal' });
// Northwest Orient, Flight 305: the departures board
shot(L(4), (t) => { const u = eio(u01(t, L(4), L(5))); terminal(t); const B = V(-6.5, 3.6, -6.33); look(B.clone().add(V(lerp(0.9, 0.3, u), lerp(-0.6, -0.2, u), lerp(3.6, 2.4, u))), B.clone().add(V(0.0, lerp(0.1, 0.17, u), 0)), 34); dof(lerp(3.7, 2.5, u), 0.01);
  OV = cardOV('FLIGHT 305 · SEATTLE', L(4) + 0.4, L(5) - 0.05, 0.8, 76, '#ffcf3a'); }, { look: 'terminal' });
// the name on his ticket was "Dan Cooper"
shot(L(5), (t) => { const u = u01(t, L(5), L(6)); terminal(t, { noCase: true }); const C = V(0.4, 1.12, -3.3); TKT.visible = true; TKT.rotation.set(-Math.PI / 2, 0, 0.1); TKT.position.copy(C.clone().add(V(0, 0, lerp(-0.25, 0, eio(clamp(u * 2))))));
  arm(agent, 'Right', TKT.position.clone().add(V(-0.08, 0.03, -0.03))); look(TKT.position.clone().add(V(0.02, lerp(0.6, 0.45, eio(u)), 0.2)), TKT.position, 34); dof(lerp(0.63, 0.49, eio(u)), 0.015); }, { look: 'terminal' });
// ===== 2. seat 18C =====
shot(L(6), (t) => { const u = u01(t, L(6), wt(6, 'at')); cabin(t); seatCooper(t, 'calm'); PROP.case.visible = true; PROP.case.position.copy(PW(ROWX(18) + 0.1, 0.02, -0.7)); PROP.case.rotation.set(Math.PI / 2, 0, Math.PI / 2); PROP.case.rotation.set(0, 0, 0);
  const H = COOPH(); hideRow(17); look(AIS(lerp(2.9, 2.5, u), 1.5), H.clone().add(V(0, -0.45, 0)), 44); dofA(0.008); OV = cardOV('SEAT 18C', L(6) + 0.4, wt(6, 'at'), 0.14, 104, '#ffcf3a'); }, { look: 'cabin' });
// at the back of the plane: long lens down the aisle from the front
shot(wt(6, 'at'), (t) => { const u = u01(t, wt(6, 'at'), L(7)); cabin(t); seatCooper(t); look(PW(lerp(6.4, 5.6, u), 1.55, 0.05), PW(-9, 1.1, -0.35), 28); dof(14, 0.003); }, { look: 'cabin' });
// ordered a bourbon and soda: Florence hands it over
const FLO18 = () => PW(ROWX(18) + 0.1, 0, 0.12);
shot(L(7), (t) => { const u = u01(t, L(7), wt(7, 'lit')); cabin(t); seatCooper(t, 'calm'); floStand(t, FLO18(), Math.PI - 0.3, 'soft'); const G = PW(ROWX(18) + 0.3, 1.05, -0.3);
  arm(flo, 'Left', vl(Lw(flo, 0.25, 0.9, 0.2), G, eio(clamp(u * 2.2)))); arm(cooper, 'Right', vl(Lw(cooper, -0.2, 0.5, 0.25), G.clone().add(V(0.0, 0.0, -0.05)), eio(u01(u, 0.35, 0.7))));
  PROP.glass.visible = true; PROP.glass.position.copy(handP(u > 0.55 ? cooper : flo, u > 0.55 ? 'Right' : 'Left').add(V(0, 0.05, 0))); headLook(cooper, headC(flo), 0.6); headLook(flo, COOPH(), 0.6);
  const M = COOPH().lerp(headC(flo), 0.5); hideRow(17); look(AIS(3.1, 1.55, 0.25), M.clone().add(V(0, -0.4, 0)), 46); dofA(0.008); OV = cardOV('BOURBON & SODA', L(7) + 0.3, wt(7, 'lit') - 0.1, 0.14, 84); }, { look: 'cabin' });
// and lit a cigarette: close, lighter flame, smoke
shot(wt(7, 'lit'), (t) => { const u = u01(t, wt(7, 'lit'), L(8)); cabin(t, { pax: false }); seatCooper(t, 'calm'); const H = COOPH(); const mouth = H.clone().add(PDIR(0.27, -0.12, 0.02));
  arm(cooper, 'Right', mouth.clone().add(PDIR(0.1, -0.05, 0.08))); onBone(PROP.cig, cooper, 'RightHand', V(0, 0.06, 0.05), [0, Math.PI / 2, 0]); PROP.cig.position.copy(mouth.clone().add(PDIR(0.035, 0, 0))); PROP.cig.quaternion.copy(PLANE.quaternion);
  if (u < 0.45) { arm(cooper, 'Left', mouth.clone().add(PDIR(0.12, -0.06, -0.05))); PROP.flame.visible = true; PROP.flame.position.copy(mouth.clone().add(PDIR(0.075, -0.01, 0))); PROP.flame.scale.setScalar(0.06 + Math.sin(t * 40) * 0.01); }
  PROP.glass.visible = true; PROP.glass.position.copy(PW(ROWX(18) + 0.05, 0.69, -0.24)); smokeFrom(PROP.cig.position.clone().add(PDIR(0.04, 0, 0)), t, u01(u, 0.3, 0.6));
  hideRow(17); look(AIS(lerp(2.3, 2.0, eio(u)), 1.5, 0.15), H.clone().add(V(0, -0.3, 0)), 40); dofA(0.01); }, { look: 'cabin' });
// nobody noticed him: over the passengers' heads, he's a small dark shape at the back
shot(L(8), (t) => { const u = u01(t, L(8), L(9)); cabin(t); seatCooper(t, 'calm'); PROP.cig.visible = true; PROP.cig.position.copy(COOPH().add(PDIR(0.3, -0.12, 0.02))); PROP.cig.quaternion.copy(PLANE.quaternion); smokeFrom(PROP.cig.position, t, 0.7);
  look(PW(lerp(-2.5, -4.5, eio(u)), 1.75, 0.9), PW(-8.7, 1.1, -0.45), 34); dof(PW(-3.5, 1.75, 0.9).distanceTo(PW(-8.7, 1.1, -0.45)), 0.008); }, { look: 'cabin' });
// ===== 3. the note =====
// shortly after takeoff: the jet lifts off the runway in the grey afternoon
const T9 = wt(9, 'he');
shot(L(9), (t) => { const u = u01(t, L(9), T9); const x = PARK.x - 140 + u * 120 + u * u * 40, lift = Math.pow(u01(u, 0.35, 1), 1.6); planeAt(V(x, PP.groundY + lift * 9, 30), 0, lift * 0.16); PP.flood.forEach(f => (f.intensity = 0));
  look(V(PARK.x - 30, 1.2, 62), V(x - 6, PP.groundY + 2 + lift * 6, 30), 40); OV = rainOV(0.4, 4); shadowR = 40; }, { look: 'cabin' });
// he handed a note to the flight attendant, Florence Schaffner
shot(T9, (t) => { const u = u01(t, T9, L(10)); cabin(t); seatCooper(t, 'calm'); floStand(t, FLO18(), Math.PI - 0.3, 'calm'); const N = vl(Lw(cooper, -0.15, 0.55, 0.3), headC(flo).add(V(0, -0.42, 0)).lerp(COOPH(), 0.45), eio(clamp(u * 1.8)));
  arm(cooper, 'Right', N); PROP.note.visible = true; PROP.note.position.copy(handP(cooper).add(V(0, 0.04, 0))); PROP.note.lookAt(headC(flo)); if (u > 0.6) arm(flo, 'Left', N.clone().add(V(0.02, 0.02, 0.03)));
  headLook(flo, PROP.note.position, 0.5); headLook(cooper, headC(flo), 0.7);
  hideRow(17); look(AIS(3.2, 1.7, 0.3), vl(COOPH(), headC(flo), 0.5).add(V(0, -0.45, 0)), 46); dofA(0.008); OV = both(cardOV('FLORENCE SCHAFFNER', wt(9, 'florence') - 0.1, L(10), 0.8, 70, '#f4ead2'), cardOV('FLIGHT ATTENDANT', wt(9, 'florence'), L(10), 0.845, 44, '#ffcf3a', 'InterB')); }, { look: 'cabin' });
// thinking it was just a passenger's phone number: she smiles
const T10 = wt(10, 'she');
shot(L(10), (t) => { const u = u01(t, L(10), T10); cabin(t); seatCooper(t, 'calm'); floStand(t, FLO18(), Math.PI - 0.3, u > 0.3 ? 'soft' : 'calm'); const H = headC(flo); arm(flo, 'Left', H.clone().add(V(0, -0.4, 0)).addScaledVector(FWD(flo), 0.3)); PROP.note.visible = true; PROP.note.position.copy(handP(flo, 'Left').add(V(0, 0.04, 0))); PROP.note.lookAt(H);
  headTurn(flo, -0.2, 0.15); hideRow(17); look(H.clone().add(PDIR(lerp(2.8, 2.4, eio(u)), 0.0, 0.0)), H.clone().add(V(0, -0.45, 0)), 42); dofA(0.01);
  OV = cardOV('"PROBABLY HIS PHONE NUMBER."', L(10) + 0.4, T10, 0.15, 58, '#f4ead2', 'InterB'); }, { look: 'cabin' });
// she put it in her pocket without reading it
shot(T10, (t) => { const u = u01(t, T10, L(11)); cabin(t); seatCooper(t, 'calm'); floStand(t, FLO18(), Math.PI - 0.3, 'soft'); const pk = Lw(flo, 0.18, 0.62, 0.18); arm(flo, 'Left', vl(Lw(flo, 0.15, 0.95, 0.35), pk, eio(clamp(u * 1.6)))); PROP.note.visible = u < 0.62; PROP.note.position.copy(handP(flo, 'Left').add(V(0, 0.03, 0))); PROP.note.lookAt(pk.clone().add(V(0, 1, 0)));
  const P = Lw(flo, 0.1, 0.75, 0); hideRow(17); look(P.clone().add(PDIR(2.8, 0.4, 0.05)), P.clone().add(V(0, 0.1, 0)), 42); dofA(0.008); }, { look: 'cabin' });
// he leaned closer and said quietly
shot(L(11), (t) => { const u = u01(t, L(11), L(12)); cabin(t); seatCooper(t, 'serious', { lean: -0.06 - 0.2 * eio(u) }); floStand(t, FLO18(), Math.PI - 0.3, 'calm'); headLook(cooper, headC(flo), 0.8); headLook(flo, COOPH(), 0.5);
  const M = vl(COOPH(), headC(flo), 0.5), P = M.clone().add(PDIR(lerp(1.7, 1.4, eio(u)), 0.15, 0.3)); hideRow(17); look(AIS(lerp(3.0, 2.6, eio(u)), 1.55, 0.25), M.clone().add(V(0, -0.4, 0)), 44); dofA(0.008); }, { look: 'cabin' });
// "Miss, you'd better look at that note." ECU Cooper, glasses
const T12 = wt(12, 'i');
shot(L(12), (t) => { const u = u01(t, L(12), T12); cabin(t, { pax: false }); seatCooper(t, talking(12, t) ? 'serioust' : 'serious', { lean: -0.26 }); floStand(t, FLO18(), Math.PI - 0.3, 'calm'); headLook(cooper, headC(flo), 0.8);
  const H = COOPH(); hideRow(17); look(AIS(lerp(2.2, 1.9, u), 1.45, 0.2), H.clone().add(V(0, -0.3, 0)), 40); dofA(0.01); }, { look: 'cabin' });
// "I have a bomb." Florence: snap zoom + dutch
shot(T12, (t) => { const u = u01(t, T12, L(13)); cabin(t, { pax: false }); seatCooper(t, 'serious', { lean: -0.26 }); floStand(t, FLO18(), Math.PI - 0.3, u > 0.35 ? 'shock' : 'wide'); headLook(flo, COOPH(), 0.5); const H = headC(flo);
  const z = eio(clamp(u * 5)); hideRow(17); look(H.clone().add(PDIR(lerp(3.2, 2.1, z), -0.05, -0.05)), H.clone().add(V(0, lerp(-0.5, -0.3, z), 0)), lerp(44, 38, z), lerp(0, -0.1, z)); dofA(0.01); OV = cardOV('"I HAVE A BOMB."', T12 + 0.1, L(13) - 0.05, 0.16, 92, '#ff4a3a'); }, { look: 'cabin' });
// he opened his briefcase: top-down on his lap
const LAP = () => Lw(cooper, 0, 0.52, 0.3);
function caseOnLap(k) { PROP.case.visible = true; const P = LAP(); PROP.case.position.copy(P); PROP.case.quaternion.copy(cooper.root.quaternion); PROP.case.rotateY(Math.PI); PROP.openCase(k);
  arm(cooper, 'Left', PROP.case.localToWorld(V(-0.18, 0.12, 0.2))); arm(cooper, 'Right', PROP.case.localToWorld(V(0.18, 0.12 + k * 0.2, 0.18 - k * 0.25))); }
shot(L(13), (t) => { const u = u01(t, L(13), L(14)); cabin(t, { pax: false }); seatCooper(t, 'serious'); caseOnLap(eio(u01(u, 0.15, 0.8))); headTurn(cooper, 0, 0.5); const P = PROP.case.position.clone();
  look(P.clone().add(PDIR(0.2, 0.85, 0.6)), P.clone().add(V(0, 0.05, 0)), 42); dof(1.05, 0.012); }, { look: 'cabin' });
// inside: red cylinders, wires, a battery
shot(L(14), (t) => { const u = u01(t, L(14), L(15)); cabin(t, { pax: false }); seatCooper(t, 'serious'); caseOnLap(1); const C = PROP.case; const at = C.localToWorld(V(lerp(-0.08, 0.1, eio(u)), 0.08, 0.0));
  look(C.localToWorld(V(lerp(-0.02, 0.16, eio(u)), 0.38, -0.12)), at, 34); dof(0.4, 0.03); OV = both(cardOV('RED CYLINDERS', wt(14, 'red'), L(15), 0.13, 74, '#ff4a3a'), cardOV('WIRES · A BATTERY', wt(14, 'wires'), L(15), 0.185, 60, '#f4ead2', 'InterB')); }, { look: 'cabin' });
// his demands were simple: Cooper calm, close; the demands stack up as cards
shot(L(15), (t) => { const u = u01(t, L(15), L(17)); cabin(t, { pax: false }); seatCooper(t, 'calm'); caseOnLap(1); floStand(t, FLO18(), Math.PI - 0.3, 'pale'); headLook(cooper, headC(flo), 0.6);
  const H = COOPH(), dz = lerp(1.6, 1.3, eio(u)); hideRow(17); look(AIS(dz * 1.6, 1.5, 0.2), H.clone().add(V(0, -0.35, 0)), 42); dofA(0.01);
  OV = both(cardOV('$200,000 CASH', wt(16, 'two'), L(17), 0.11, 96, '#7dff7a'), cardOV('4 PARACHUTES', wt(16, 'four'), L(17), 0.18, 84, '#f4ead2'), cardOV('A FUEL TRUCK', wt(16, 'fuel'), L(17), 0.245, 84, '#ffcf3a')); }, { look: 'cabin' });
// ===== 4. Seattle: the money, the passengers =====
function seattle(t) { planeAt(V(PARK.x, PP.groundY, 0)); planeNight(1); beacon(t); }
const T17 = wt(17, 'the', 1);
shot(L(17), (t) => { const u = u01(t, L(17), T17); const x = lerp(PARK.x - 40, PARK.x, eio(clamp(u * 1.1))); planeAt(V(x, PP.groundY, 0)); planeNight(1); beacon(t); PP.land.forEach(l => (l.intensity = 300));
  look(V(PARK.x + 22, 2.0, -26), V(x - 4, 3, 0), 44); OV = both(rainOV(0.7, 6), cardOV('SEATTLE', L(17) + 0.2, T17, 0.13, 104, '#f4ead2')); shadowR = 40; }, { look: 'night' });
// the FBI handed over ten thousand twenty-dollar bills: an agent carries the bag to the open rear stairs
const BAGPATH = [V(PARK.x - 26, 0, -9), V(PARK.x - 18, 0, -2.5), V(PARK.x - 15.6, 0, -0.2)];
shot(T17, (t) => { const u = u01(t, T17, L(18)); seattle(t); PP.stair(0.85); walkAlong(fbi, BAGPATH, lerp(2, polyLen(BAGPATH) - 0.3, u)); face(fbi, 'serious'); onBone(PROP.bag, fbi, 'RightHand', V(0, -0.3, 0.05)); PROP.bag.rotation.set(0, 0, 0);
  place(flo, PW(-13.4, -1.45, 0), -Math.PI / 2); idle(flo, t); face(flo, 'pale');
  look(V(PARK.x - 31, 1.5, -12), V(PARK.x - 17, 1.6, -2), 40); OV = both(rainOV(0.7, 6), cardOV('10,000 × $20', wt(17, 'ten') - 0.1, L(18), 0.14, 104, '#7dff7a')); shadowR = 30; }, { look: 'night' });
// and they secretly photographed every serial number first: copy camera, flashes
shot(L(18), (t) => { const u = u01(t, L(18), L(19)); PP.copy.visible = true; const C = PP.copy.localToWorld(V(0, 0, 0)); place(fbi, V(OFF.x - 0.55, 0, -0.85), Math.PI); idle(fbi, t); face(fbi, 'serious'); headLook(fbi, C, 0.9);
  const fl = [wt(18, 'secretly'), wt(18, 'every'), wt(18, 'first')]; const on = fl.some(f => t >= f && t < f + 0.1); PP.flash.visible = on;
  look(C.clone().add(V(lerp(0.45, 0.3, eio(u)), 0.55, 0.32)), C.clone().add(V(0.02, 0.0, -0.05)), 36); dof(0.72, 0.02); OV = both(...fl.map(f => flashOV(f, 0.1)), cardOV('L 03311625 B', wt(18, 'serial') - 0.1, L(19), 0.82, 80, '#7dff7a', 'InterB')); }, { look: 'office' });
// Cooper let all 36 passengers go: down the mobile stair in the rain
const PXPATH = (i) => [V(PARK.x + 9.5, 2.45, -2.3), V(PARK.x + 9.5, 2.45, -2.9), V(PARK.x + 9.5, 0.0, -6.4), V(PARK.x + 6 - i, 0, -13)];
shot(L(19), (t) => { const u = u01(t, L(19), L(20)); seattle(t); PP.doorOpen.visible = true; PP.mstair.position.z = -2.6 + 0.8;
  PAX.forEach((c, i) => { const s = (t - L(19)) * 1.3 - i * 0.9 + 1.2; if (s < 0) return; walkAlong(c, PXPATH(i), s); face(c, i % 2 ? 'calm' : 'pale'); });
  look(V(PARK.x + 17, 1.4, -13), V(PARK.x + 9.5, 1.8, -4), 42); OV = both(rainOV(0.7, 6), cardOV('36 PASSENGERS FREED', L(19) + 0.5, L(20), 0.14, 84, '#f4ead2')); shadowR = 30; }, { look: 'night' });
// ===== 5. back in the air =====
function cockpit(t, mood = 'serious', o = {}) { planeAt(V(-2000, 400, 0), 0, o.pitch || 0); PP.wsIn.material.color.set(o.ws || '#141c2c'); PP.wallM.emissive.set('#141820'); PP.cabL.forEach(l => (l.intensity = 2.5));
  for (const [c, z] of [[pilot, -0.55], [copilot, 0.55]]) { place(c, PW(12.05, 0, z), Math.PI / 2); sit(c, t, PW(0, 0.51, 0).y, PW(0, 0, 0).y, { noArms: true }); for (const s of ['Left', 'Right']) arm(c, s, PW(12.55, 1.05 + (s === 'Left' ? 0.05 : 0), z + (s === 'Left' ? -0.12 : 0.12))); face(c, mood); } }
shot(L(20), (t) => { const u = u01(t, L(20), wt(20, 'fly')); cockpit(t, 'pale'); headTurn(pilot, -0.9 * eio(clamp(u * 2)), 0); headTurn(copilot, 0.7 * eio(clamp(u * 2 - 0.3)), 0); 
  look(PW(lerp(10.2, 10.5, u), 1.75, 0.15), PW(12.3, 1.25, 0), 50); dof(1.6, 0.008); }, { look: 'nightcab' });
// ... and fly toward Mexico: the jet climbs out of Seattle into the dark
shot(wt(20, 'fly'), (t) => { const t0 = wt(20, 'fly'), u = u01(t, t0, L(21)); const x = PARK.x - 60 + u * 140 + u * u * 40, lift = Math.pow(u01(u, 0.2, 1), 1.5); planeAt(V(x, PP.groundY + lift * 14, 30), 0, lift * 0.17); planeNight(1); beacon(t); PP.land.forEach(l => (l.intensity = 400));
  look(V(PARK.x + 40, 1.5, 70), V(x, PP.groundY + 2 + lift * 10, 30), 42); OV = both(rainOV(0.6, 5), cardOV('→ MEXICO', t0 + 0.2, L(21), 0.14, 110, '#ffcf3a')); shadowR = 40; }, { look: 'night' });
// low, slow: side tracking over the treetops
shot(L(21), (t) => { const t0 = L(21), u = u01(t, t0, wt(21, 'with')); flying(t - t0, { x0: 2100, alt: 140 }); look(PW(-2, -5, -46), PW(lerp(-2, 2, u), -2, 0), 34); OV = both(rainOV(0.6, 12), cardOV('LOW · SLOW', t0 + 0.1, wt(21, 'with'), 0.14, 104)); shadowR = 40; }, { look: 'storm' });
// with the landing gear down: under the wing, the wheels hanging over the forest
shot(wt(21, 'with'), (t) => { const t0 = wt(21, 'with'), u = u01(t, t0, wt(21, 'and', 0)); flying(t - t0 + 3, { x0: 2100, alt: 140 }); look(PW(lerp(2.5, 1.5, u), -4.2, -6.5), PW(-1.8, -2.4, -2.7), 44); OV = rainOV(0.6, 12); shadowR = 20; }, { look: 'storm' });
// and the rear stairs unlocked: the belly under the tail, the stair seam
shot(wt(21, 'and', 0), (t) => { const t0 = wt(21, 'and', 0), u = u01(t, t0, L(22)); flying(t - t0 + 6, { x0: 2100, alt: 140, stair: 0.06 + Math.sin(t * 9) * 0.015 }); look(PW(lerp(-10.5, -11.5, u), -3.6, -3.2), PW(-13.6, -0.4, 0), 36); OV = rainOV(0.6, 12); shadowR = 20; }, { look: 'storm' });
// ===== 6. 8 PM over the forest, freezing rain, the jolt =====
const T22 = wt(22, 'in', 0);
shot(L(22), (t) => { const t0 = L(22), u = u01(t, t0, T22); flying(t - t0, { x0: 1600, alt: 150 }); look(V(1600 + (t - t0) * 60 - 120 + u * 40, 260, -170), PW(0, 0, 0), 30); OV = both(rainOV(0.8, 14), cardOV('8:00 PM', t0 + 0.2, T22, 0.12, 120, '#f4ead2'), cardOV('WASHINGTON STATE', wt(22, 'somewhere'), T22, 0.185, 60, '#ffcf3a', 'InterB')); shadowR = 60; }, { look: 'storm' });
// in freezing rain: Cooper on the open stairs, parachute on, the bag tied to him
shot(T22, (t) => { const u = u01(t, T22, L(23)); flying(t - T22, { x0: 1900, alt: 150, stair: 1 }); PP.aftL.intensity = 9; const S = STP(1.2); place(cooper, S, -Math.PI / 2); idle(cooper, t, 'sneak_pose'); face(cooper, 'serious'); headTurn(cooper, Math.sin(t * 0.8) * 0.2, 0.35);
  onBone(PROP.chute, cooper, 'Spine2', V(0, 0.05, -0.2)); onBone(PROP.bag, cooper, 'LeftHand', V(0, -0.15, 0.05)); const H = COOPH();
  look(STP(1.2).add(PDIR(lerp(-3.6, -3.2, u), -1.2, -1.7)).add(shake(t, 0.02)), H.clone().add(V(0, -0.3, 0)), 40); OV = rainOV(1.0, 22); }, { look: 'storm' });
// the crew felt the tail jolt upward: the cockpit shakes
shot(L(23), (t) => { const u = u01(t, L(23), L(24)); const j = wt(23, 'jolt'); const k = Math.exp(-Math.max(0, t - j) * 3) * (t > j ? 1 : 0); cockpit(t, t > j ? 'wide' : 'serious', { pitch: -0.05 * k }); if (t > j) { headTurn(pilot, -1.0, -0.2); headTurn(copilot, 1.0, -0.2); }
  look(PW(10.4, 1.75, -0.3).add(shake(t, 0.06 * k)), PW(12.3, 1.3, 0), 48, 0.05 * k); OV = cardOV('JOLT!', j, L(24), 0.15, 120, '#ff4a3a'); }, { look: 'nightcab' });
// the rear stairs had opened: under the tail, the stair hangs down, empty
shot(L(24), (t) => { const u = u01(t, L(24), L(25)); flying(t - L(24), { x0: 2400, alt: 150, stair: 1 }); PP.aftL.intensity = 4; look(PW(lerp(-19, -20.5, u), -5.5, lerp(-4.5, -5.5, u)), PW(-13.8, -1.6, 0), 40); OV = rainOV(1.0, 18); shadowR = 20; }, { look: 'storm' });
// ===== 7. Reno: the empty cabin =====
const T25 = wt(25, 'the', 1);
shot(L(25), (t) => { const u = u01(t, L(25), T25); const x = lerp(PARK.x - 90, PARK.x - 10, eio(u)); planeAt(V(x, PP.groundY + Math.max(0, 1 - u * 2.5) * 4, 0), 0, Math.max(0, 0.6 - u) * 0.1); planeNight(0.4); beacon(t); PP.stair(0.75); PP.land.forEach(l => (l.intensity = 400)); PP.truck.visible = false;
  look(V(PARK.x + 14, 1.4, -30), V(x - 6, 2.5, 0), 40); OV = cardOV('RENO, NEVADA', L(25) + 0.2, T25 + 0.2, 0.13, 100, '#f4ead2'); shadowR = 40; }, { look: 'night' });
shot(T25, (t) => { const u = u01(t, T25, L(26)); cabin(t, { pax: false, win: '#141a26' }); PP.cabL.forEach((l, i) => (l.intensity = 7 * (0.8 + 0.2 * Math.sin(t * 13 + i * 2)))); look(PW(lerp(5.5, 3.5, eio(u)), 1.6, 0.05), PW(-10, 0.9, -0.1), 42); }, { look: 'nightcab' });
// Dan Cooper was gone, along with the money: seat 18C, his black tie left on it
shot(L(26), (t) => { const u = u01(t, L(26), L(27)); cabin(t, { pax: false, win: '#141a26' }); PROP.tie.visible = true; PROP.tie.position.copy(PW(ROWX(18) + 0.05, 0.495, -0.5)); PROP.tie.quaternion.copy(PLANE.quaternion); PROP.tie.rotateX(-Math.PI / 2); PROP.tie.rotateZ(0.6);
  const P = PROP.tie.position; look(P.clone().add(PDIR(lerp(0.5, 0.3, eio(u)), lerp(1.0, 0.6, eio(u)), 0.7)), P, 36); dof(lerp(1.3, 0.95, eio(u)), 0.016); OV = cardOV('HIS TIE WAS ALL HE LEFT', wt(26, 'along'), L(27), 0.15, 60, '#f4ead2', 'InterB'); }, { look: 'nightcab' });
// ===== 8. the manhunt =====
// the FBI launched one of the biggest manhunts in its history: the sketch on the wall
shot(L(27), (t) => { const u = u01(t, L(27), L(28)); const S = V(OFF.x - 1.85, 1.9, -3.37); place(fbi, V(OFF.x - 2.7, 0, -2.4), Math.PI - 0.6); idle(fbi, t); face(fbi, 'serious'); headLook(fbi, S, 0.8);
  look(S.clone().add(V(lerp(1.2, 0.5, eio(u)), lerp(-0.5, -0.3, u), lerp(3.6, 2.4, eio(u)))), S.clone().add(V(0, -0.4, 0)), 40); dofA(0.01); OV = cardOV('THE MANHUNT', L(27) + 0.2, L(28), 0.13, 104); }, { look: 'office' });
// more than 800 suspects: pan across the corkboard
shot(L(28), (t) => { const u = u01(t, L(28), L(29)); const C = V(OFF.x + 0.6, 1.85, -3.38); look(C.clone().add(V(lerp(-1.1, 1.0, eio(u)), 0.15, 1.55)), C.clone().add(V(lerp(-0.9, 0.9, eio(u)), 0.05, 0)), 40); dof(1.55, 0.014); OV = cardOV('800+ SUSPECTS', L(28) + 0.3, L(29), 0.14, 110, '#ffcf3a'); }, { look: 'office' });
// forests were searched: flashlights through the firs
const T29R = wt(29, 'rivers'), T29N = wt(29, 'nothing');
const SEARCH = (i, t) => { const z0 = CLR.z - 6 + i * 4, x = CLR.x - 8 + (t - L(29)) * 1.1 + i * 1.5; return GP(x, z0 + Math.sin(t * 0.7 + i) * 0.5); };
shot(L(29), (t) => { const u = u01(t, L(29), T29R); [fbi, agent, PAX[1]].forEach((c, i) => { const P = SEARCH(i, t), P2 = SEARCH(i, t + 0.2); walkAlong(c, [P, P2.clone().add(V(0.01, 0, 0))], 0.0001); SR.clipAt(c, 'walk', t * 1.1 + i); face(c, 'serious'); const H = headC(c); beam(i, H.clone().add(V(0.25, -0.45, 0)).addScaledVector(FWD(c), 0.2), FWD(c).add(V(Math.sin(t * 1.3 + i * 2) * 0.4, -0.35, Math.cos(t * 0.9 + i) * 0.3)).normalize()); });
  const M = SEARCH(1, t); look(M.clone().add(V(6, 2.0, -5)), M.clone().add(V(0, 1.0, 0)), 42); OV = both(rainOV(0.5, 6), cardOV('FORESTS SEARCHED', L(29) + 0.1, T29R, 0.14, 92)); shadowR = 25; }, { look: 'forest' });
// rivers were dragged: the boat with its lamp, the pole in the black water
shot(T29R, (t) => { const u = u01(t, T29R, T29N); BOAT.position.set(2400 + u * 3, -1.1, RIVZ - 6); BOAT.rotation.y = 0.1; look(V(2392 + u * 2, 2.5, RIVZ - 22), V(2400, -0.5, RIVZ - 6), 40); OV = both(rainOV(0.5, 6), cardOV('RIVERS DRAGGED', T29R, T29N, 0.14, 92)); shadowR = 25; }, { look: 'forest' });
// nothing.
shot(T29N, (t) => { const u = u01(t, T29N, L(30)); const P = GP(CLR.x + 2, CLR.z - 3); look(P.clone().add(V(-6 + u, 1.6, -6)), P.clone().add(V(4, 2, 6)), 50); OV = cardOV('NOTHING.', T29N + 0.2, L(30), 0.5, 120, '#f4ead2'); shadowR = 25; }, { look: 'forest' });
// ===== 9. 1980, the riverbank =====
function day() { KEYDIR = V(-0.5, 0.75, -0.45).normalize(); }
const BOYP = () => V(BANK.x + 0.2, 0, 0.05);
function boyDig(t, k = 1) { const c = boy; place(c, BOYP(), 0.7); sit(c, t, 0.16, 0.0, { noArms: true, lean: 0.35 }); const B = BUNDLES.position; for (const [s, dz] of [['Left', 0.08], ['Right', -0.08]]) arm(c, s, B.clone().add(V(-0.05 + Math.sin(t * 9 + dz * 40) * 0.05 * k, 0.03 + Math.abs(Math.sin(t * 9 + dz * 40)) * 0.05 * k, dz))); headLook(c, B, 0.9); }
const T30 = wt(30, 'digging');
shot(L(30), (t) => { day(); const u = u01(t, L(30), T30); const s = lerp(0, 3.0, u); walkAlong(boy, [V(BANK.x - 4, 0, -1.5), BOYP()], s); face(boy, 'calm'); BUNDLES.visible = true;
  const bp = boy.root.position; look(bp.clone().add(V(-1.2, 1.0, -3.2)), bp.clone().add(V(0.3, 0.4, 0.6)), 40); OV = both(cardOV('1980', L(30) + 0.1, T30 + 0.4, 0.13, 150, '#f4ead2'), cardOV('8-YEAR-OLD BOY', wt(30, 'an'), T30 + 0.4, 0.21, 64, '#ffcf3a', 'InterB')); shadowR = 8; }, { look: 'day' });
shot(T30, (t) => { day(); const u = u01(t, T30, L(31)); boyDig(t); face(boy, 'calm'); BUNDLES.visible = true;
  const H = headC(boy); look(H.clone().addScaledVector(FWD(boy), 2.8).add(V(lerp(-1.3, -1.0, u), 0.6, 0)), H.clone().add(V(0.1, -0.4, 0.1)), 42); dofA(0.006); OV = cardOV('COLUMBIA RIVER', T30 + 0.2, L(31), 0.13, 84, '#f4ead2'); shadowR = 6; }, { look: 'day' });
// found three bundles of rotting twenty-dollar bills
const T31 = wt(31, 'five');
shot(L(31), (t) => { day(); const u = u01(t, L(31), T31); boyDig(t, 0.3); face(boy, 'wide'); BUNDLES.visible = true; const B = BUNDLES.position.clone();
  look(B.clone().add(V(lerp(0.4, 0.28, u), lerp(0.55, 0.4, eio(u)), 0.3)), B.clone().add(V(-0.04, 0, 0.02)), 34); dof(0.55, 0.03); OV = cardOV('3 BUNDLES OF $20s', wt(31, 'three'), T31, 0.14, 84, '#7dff7a'); shadowR = 4; }, { look: 'day' });
// $5,800 in all: he holds one up, wide-eyed
shot(T31, (t) => { day(); const u = u01(t, T31, L(32)); const c = boy; place(c, BOYP(), 0.7); sit(c, t, 0.16, 0.0, { noArms: true, lean: 0.1 }); face(c, 'wide'); const H = headC(c); const hp = H.clone().add(V(0.12, -0.08, 0)).addScaledVector(FWD(c), 0.3);
  arm(c, 'Right', vl(BUNDLES.position, hp, eio(clamp(u * 2)))); arm(c, 'Left', vl(BUNDLES.position, hp.clone().add(V(-0.1, 0, 0)), eio(clamp(u * 2)))); BUNDLES.visible = true; const b0 = BUNDLES.children[0]; b0.position.copy(BUNDLES.worldToLocal(handP(c).add(V(-0.03, 0.03, 0)))); BUNDLES.children[1].position.copy(b0.position);
  look(cuOf(H, hp.clone().add(FWD(c)), 2.1, 0.25, 0.05), H.clone().add(V(0, -0.25, 0)), 40); dofA(0.008); OV = cardOV('$5,800', T31 + 0.1, L(32), 0.14, 150, '#7dff7a'); shadowR = 4; }, { look: 'day' });
// the serial numbers matched Cooper's ransom
shot(L(32), (t) => { const u = u01(t, L(32), L(33)); const Lp = PP.list.position.clone(); CASH.visible = true; CASH.position.copy(Lp.clone().add(V(-0.25, 0.003, 0.02))); CASH.rotation.set(0, 0.1, 0);
  look(Lp.clone().add(V(lerp(-0.12, -0.05, eio(u)), lerp(0.62, 0.42, eio(u)), 0.22)), Lp.clone().add(V(-0.08, 0, 0.01)), 34); dof(lerp(0.66, 0.47, eio(u)), 0.03); OV = cardOV('MATCH', wt(32, 'matched'), L(33), 0.16, 150, '#ff4a3a'); }, { look: 'office' });
// ===== 10. never found =====
shot(L(33), (t) => { const u = eio(u01(t, L(33), L(34))); const P = GP(CLR.x, CLR.z); look(P.clone().add(V(lerp(-14, -8, u), lerp(22, 5, u), lerp(-14, -8, u))), P.clone().add(V(4, 2, 4)), 46); OV = rainOV(0.5, 6); shadowR = 30; }, { look: 'forest' });
const T34a = wt(34, 'no', 1), T34b = wt(34, 'no', 2);
shot(L(34), (t) => { const u = u01(t, L(34), T34a); const P = GP(CLR.x + 3, CLR.z + 1); look(P.clone().add(V(-1.6 + u * 0.4, 0.55, -1.2)), P.clone().add(V(1.5, 0.1, 1.2)), 44); OV = both(rainOV(0.4, 6), cardOV('NO BODY.', L(34), T34a, 0.5, 110)); shadowR = 10; }, { look: 'forest' });
shot(T34a, (t) => { const u = u01(t, T34a, T34b); const P = GP(CLR.x + 9, CLR.z + 8); look(P.clone().add(V(-5, 1.6, -5)), P.clone().add(V(0, 12 + u * 3, 0)), 50); OV = both(rainOV(0.6, 6), cardOV('NO PARACHUTE.', T34a, T34b, 0.5, 110)); shadowR = 20; }, { look: 'forest' });
shot(T34b, (t) => { const u = u01(t, T34b, L(35)); const S = V(OFF.x - 1.85, 1.9, -3.37); look(S.clone().add(V(0, -0.02, lerp(1.3, 1.15, u))), S.clone().add(V(0, -0.02, 0)), 42); dofA(0.015); OV = both(cardOV('NO NAME.', T34b, L(35), 0.17, 110), cardOV('?', T34b + 0.2, L(35), 0.47, 260, '#ff4a3a')); }, { look: 'office' });
// 2016: the case folder, the INACTIVE stamp comes down
const T35 = wt(35, 'stopped');
shot(L(35), (t) => { const u = u01(t, L(35), L(36)); const F = PP.folder.position.clone(); PP.stamp.visible = t > T35 + 0.08; const k = t > T35 ? Math.exp(-(t - T35) * 6) : 0;
  place(fbi, V(OFF.x - 0.5, 0, -0.75), Math.PI + 0.4); idle(fbi, t); face(fbi, 'sad'); headLook(fbi, F, 0.9); arm(fbi, 'Right', F.clone().add(V(0.0, t < T35 ? lerp(0.35, 0.08, u01(t, T35 - 0.3, T35)) : 0.05 + (1 - k) * 0.25, 0.05)));
  look(F.clone().add(V(lerp(0.8, 0.65, eio(u)), lerp(0.8, 0.65, eio(u)), 0.3)).add(shake(t, 0.02 * k)), F, 36); dof(1.05, 0.016); OV = both(cardOV('2016', L(35) + 0.1, L(36), 0.13, 150, '#f4ead2'), cardOV('AFTER 45 YEARS', wt(35, 'after'), L(36), 0.21, 64, '#ffcf3a', 'InterB')); }, { look: 'office' });
// the only unsolved hijacking in US commercial aviation: a slow orbit round the jet in flight, stairs down
shot(L(36), (t) => { const t0 = L(36), u = u01(t, t0, L(37)); flying(t - t0, { x0: 2000, alt: 170, stair: 1 }); const a = lerp(-2.4, -1.2, eio(u)); look(PW(Math.cos(a) * 34 - 4, -5 + u * 3, Math.sin(a) * 34), PW(-4, 0, 0), 40); OV = both(rainOV(0.5, 12), cardOV('UNSOLVED', wt(36, 'unsolved') - 0.2, L(37), 0.14, 130, '#ff4a3a')); shadowR = 50; }, { look: 'storm' });
// did he die in the forest that night... the canopy snagged in the big fir
shot(L(37), (t) => { const u = u01(t, L(37), L(38)); CHUTE.visible = true; CHUTE.position.copy(BIGFIR.position).add(V(-1.0, 12.5, -1.2)); const P = BIGFIR.position; look(P.clone().add(V(-15, lerp(15, 10, eio(u)), -15)), P.clone().add(V(-1, lerp(12, 9, eio(u)), -1)), 40); OV = rainOV(0.6, 6); shadowR = 25; }, { look: 'forest' });
// ...or did he walk away a rich man? the logging road, the bag over his shoulder; he glances back
shot(L(38), (t) => { const u = u01(t, L(38), DUR); const x0 = 2200, s = (t - L(38)) * 1.1; const P0 = GP(x0, ROADZ), P1 = GP(x0 + 40, ROADZ); walkAlong(cooper, [P0, P1], s); face(cooper, u > 0.35 ? 'smug' : 'calm'); if (u > 0.3) headTurn(cooper, -1.2 * eio(u01(u, 0.3, 0.55)), 0);
  onBone(PROP.bag, cooper, 'RightHand', V(0, -0.28, 0.05)); onBone(PROP.chute, cooper, 'Spine2', V(0, 0.05, -0.2)); PROP.chute.visible = false; const H = COOPH();
  look(H.clone().add(V(-3.4 + s * 0.4, 0.3, -1.4)), H.clone().add(V(0.4, -0.4, 0)), 38); dof(3.6, 0.008); U.uFade.value = clamp((u - 0.86) / 0.12); shadowR = 12; }, { look: 'forest' });
}

// ---------- TEST shots (?cam=...) ----------
if (Q.has('cam')) { const k = Q.get('cam');
  shot(0, (t) => {
    if (k === 'cast') { const P = V(0, 0, 0); [cooper, flo, agent, fbi, pilot, boy, PAX[0], PAX[2]].forEach((c, i) => { place(c, P.clone().add(V(-3.5 + i * 1.0, 0, 0)), 0); idle(c, t); face(c, 'calm'); }); look(V(0, 1.2, 6.5), V(0, 0.8, 0), 40); }
    if (k === 'term') { place(cooper, V(0, 0, -2.6), Math.PI); idle(cooper, t); place(agent, V(0, 0, -4.4), 0); idle(agent, t); look(V(7, 2.6, 6), V(-1, 1.6, -3.5), 44); }
    if (k === 'plane') { planeAt(V(PARK.x, PP.groundY, 0)); PP.stair(+(Q.get('st') || 0)); look(V(PARK.x - 18, 5, -22), V(PARK.x - 2, 3, 0), 50); shadowR = 40; }
    if (k === 'plane2') { planeAt(V(PARK.x, PP.groundY, 0)); PP.stair(1); look(V(PARK.x - 22, 1.6, -9), V(PARK.x - 13, 2.5, 0), 44); shadowR = 40; }
    if (k === 'cab') { cabin(t); seatCooper(t); look(PW(-3, 1.5, 0.1), PW(-9, 0.9, -0.4), 50); }
    if (k === 'cab2') { cabin(t); seatCooper(t); look(PW(6.5, 1.6, 0.0), PW(-6, 1.0, -0.2), 50); }
    if (k === 'cock') { planeAt(V(-2000, 400, 0)); place(pilot, PW(12.05, 0, -0.55), Math.PI / 2); sit(pilot, t, PW(0, 0.51, 0).y, PW(0, 0, 0).y); place(copilot, PW(12.05, 0, 0.55), Math.PI / 2); sit(copilot, t, PW(0, 0.51, 0).y, PW(0, 0, 0).y); look(PW(10.9, 1.7, 0.1), PW(13.5, 1.2, 0), 55); }
    if (k === 'fly') { flying(t, { stair: 1 }); look(PW(-30, -6, -20), PW(-6, 0, 0), 40); shadowR = 40; }
    if (k === 'forest') { const P = V(2000, hF(2000, 200), 200); place(fbi, P, 0.5); idle(fbi, t); beam(0, headC(fbi).add(V(0.2, -0.4, 0.2)), V(0.3, -0.3, 1)); look(P.clone().add(V(-3, 1.8, -4)), P.clone().add(V(0, 1, 2)), 50); }
    if (k === 'office') { place(fbi, V(OFF.x - 0.2, 0, -0.6), Math.PI); idle(fbi, t); look(V(OFF.x + 2.5, 1.8, 2.8), V(OFF.x - 0.4, 1.2, -2), 46); }
    if (k === 'river') { place(boy, V(BANK.x, 0, 0), 0.4); idle(boy, t); BUNDLES.visible = true; look(V(BANK.x - 2.5, 1.2, -3), V(BANK.x + 0.3, 0.4, 0.4), 40); }
    if (k === 'tarmac') { planeAt(V(PARK.x, PP.groundY, 0)); look(V(PARK.x + 30, 6, -30), V(PARK.x, 3, 0), 50); shadowR = 40; }
  }, { look: Q.get('lk') || 'night' });
}

// ---------- frame ----------
const out2 = document.createElement('canvas'); out2.width = WW; out2.height = HH; const og = out2.getContext('2d');
function renderShot(S, t) { resetScene(); setLook(S.look); S.fn(t); ALL.forEach(c => SR.updateLimbs(c));
  const f = focus.clone(); key.target.position.copy(f); key.position.copy(f).addScaledVector(KEYDIR, 80); const sc = key.shadow.camera; sc.left = sc.bottom = -shadowR; sc.right = sc.top = shadowR; sc.near = 1; sc.far = 200; sc.updateProjectionMatrix();
  placeSky(camera.position);
  post.bokeh.enabled = !!dofOn; if (dofOn) { post.bokeh.uniforms.focus.value = dofOn[0]; post.bokeh.uniforms.aperture.value = dofOn[1]; }
  U.uTime.value = t; post.render(); }
function frame(t) { let i = 0; for (let k = 0; k < SHOTS.length; k++) if (t >= SHOTS[k].t0) i = k; const S = SHOTS[i];
  og.clearRect(0, 0, WW, HH); renderShot(S, t); og.drawImage(canvas, 0, 0); if (OV) OV(og, t);
  return out2.toDataURL('image/jpeg', 0.95); }
window.SHOTT = SHOTS.map(s => s.t0); window.DUR = Math.min(DUR, +(Q.get('dur') || 1e9)); window.frame = frame; window.FL = FL; window.ready = true;
