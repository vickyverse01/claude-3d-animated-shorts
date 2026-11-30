// "The Last Passenger on the Night Bus" (2026-11-30): a ~2 min ghost story on this engine. Night road, Route 47 bus (built
// here from primitives), banyan-tree stop, depot booth with a CCTV monitor, 1994 bridge flashback.
// bus.html?w=1080&h=1920 ; window.frame(t) → jpeg dataURL ; timing: films/night-bus/timing.json (tools/tts_local.py).
import * as THREE from 'three';
import { makeStickRig } from './stickrig.js';
import { makePost } from './post.js';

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
const TM = await (await fetch('./films/night-bus/timing.json')).json();
const FL = TM.lines.map(l => ({ ...l, words: l.words.map((w, i, a) => ({ w: w.w, t: w.t, e: a[i + 1] ? a[i + 1].t : l.end })) }));
const L = i => FL[i].start, E = i => FL[i].end;
const norm = s => s.toLowerCase().replace(/[^\p{L}\d-]/gu, '');
const wt = (li, word, nth = 0) => { const ws = FL[li].words.filter(x => norm(x.w).startsWith(word)); return ws[nth] ? ws[nth].t : FL[li].start; };
const talking = (li, t) => FL[li].words.some(w => t >= w.t && t < w.t + Math.max(0.1, (w.e - w.t) * 0.7));
const DUR = E(36) + 1.6;

// ---------- renderer, lights ----------
const canvas = document.createElement('canvas'); canvas.width = WW; canvas.height = HH; document.body.appendChild(canvas);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setSize(WW, HH, false); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(45, WW / HH, 0.03, 3000);
scene.fog = new THREE.Fog('#0b1326', 40, 260);
const hemi = new THREE.HemisphereLight('#7f95d6', '#3a3640', 1.25); scene.add(hemi);
const moon = new THREE.DirectionalLight('#b8caff', 1.6); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.03; scene.add(moon, moon.target);
const MOONDIR = V(-0.35, 0.8, -0.5).normalize();
const SR = await makeStickRig(scene, './assets/rigs/Xbot.glb'); SR.setInkRes(WW, HH); SR.setInk('#141216');   // near-black outlines like the 2026-11-30 reference videos
const post = makePost({ renderer, scene, camera, W: WW, H: HH });
const U = post.grade.uniforms;
post.bloomPass.threshold = 0.95; post.bloomPass.strength = 0.45; post.bloomPass.radius = 0.7;
const LOOKS = {
  night: { exp: 1.45, sat: 1.22, warm: 0.06, teal: 0.2, con: 1.08, vig: 0.75, mul: [0.98, 1.0, 1.06], rim: '#9fb8ff' },
  depot: { exp: 1.4, sat: 1.2, warm: 0.1, teal: 0.15, con: 1.08, vig: 0.75, mul: [1.0, 0.99, 1.02], rim: '#ffcf9a' },
  cctv: { exp: 1.55, sat: 0.0, warm: 0.0, teal: 0.0, con: 1.35, vig: 0.45, mul: [0.82, 1.04, 0.86], rim: '#ffffff' },
  sepia: { exp: 1.7, sat: 0.0, warm: 0.0, teal: 0.0, con: 1.2, vig: 0.42, mul: [1.08, 0.94, 0.74], rim: '#ffe2b0' },
  warm: { exp: 1.4, sat: 1.18, warm: 0.14, teal: 0.08, con: 1.06, vig: 0.78, mul: [1.04, 1.0, 0.96], rim: '#ffd9a8' },
};
function setLook(n) { const l = LOOKS[n]; renderer.toneMappingExposure = l.exp; U.uSat.value = l.sat; U.uWarm.value = l.warm; U.uTeal.value = l.teal; U.uCon.value = l.con; U.uVig.value = l.vig; U.uMul.value.set(...l.mul); SR.RIM.col.value.set(l.rim); }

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
const ramesh = SR.build({ ...base, jacket: '#9c8a5e', jacket2: '#7a6a44', style: 'tunic', civil: true, details: ['buttons', 'collar', 'belt'], btn: '#4a3b22', collarCol: '#c8ad74', beltCol: '#2a1e14' });
const kamala = SR.build({ ...base, bodyW: 0.72, jacket: '#e2ded6', jacket2: '#c9c2b4', style: 'tunic', civil: true, details: ['sash'], sashCol: '#d6b25c', shoeCol: '#4a3020' });
const shankar = SR.build({ ...base, jacket: '#33415f', jacket2: '#232d45', style: 'tunic', civil: true, details: ['buttons', 'belt', 'collar'], btn: '#d8c06a', collarCol: '#3d4c6e', beltCol: '#1a140e', hat: 'beret', hatCol: '#1e2538', glasses: true });
ramesh.fset = 'moust'; shankar.fset = 'moust'; kamala.fset = 'bindi';
const ALL = [ramesh, kamala, shankar];
ramesh.root.scale.setScalar(0.8); shankar.root.scale.setScalar(0.78); kamala.root.scale.setScalar(0.7);
ALL.forEach((c, i) => { c.phase = i * 0.37; c.root.rotation.order = 'YXZ'; face(c, 'calm'); c.tint = c.hm.material.uniforms.base.value.clone(); });
const inkHull = (k = 0.03) => new THREE.MeshBasicMaterial({ color: '#141216', side: THREE.BackSide });
function addTo(c, mesh, ink = 1.06) { c.head.add(mesh); if (ink) { const h = new THREE.Mesh(mesh.geometry, inkHull()); h.scale.setScalar(ink); mesh.add(h); } return mesh; }
// hair: a shell over the top/back of the head (+ a bun for Kamala)
function addHair(c, col, o = {}) { const r = 0.3, m = SR.toon(col, { rim: 0.35, kick: 0.15 });
  const cap = new THREE.Mesh(new THREE.SphereGeometry(r * 1.05, 40, 20, 0, Math.PI * 2, 0, o.theta || 1.35), m); cap.rotation.x = -(o.tilt ?? 0.55); cap.scale.set(1.04, 1.0, 1.0); cap.position.y = 0.0; addTo(c, cap, 1.03);
  if (o.bun) { const b = new THREE.Mesh(new THREE.SphereGeometry(r * 0.36, 24, 16), m); b.position.set(0, r * 0.25, -r * 1.05); addTo(c, b, 1.07); }
  if (o.part) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.01, r * 0.9), new THREE.MeshBasicMaterial({ color: '#f4efe8' })); p.position.set(0, r * 1.06, r * 0.1); p.rotation.x = 0.25; c.head.add(p); } }
addHair(ramesh, '#231c1c', { theta: 1.35, tilt: 0.45 }); addHair(kamala, '#77726d', { theta: 1.45, tilt: 0.42, bun: true, part: true }); addHair(shankar, '#d9d4cc', { theta: 1.9, tilt: 1.35 });
// Kamala's red shawl: an open sleeve of cloth around the shoulders (on Spine2), with ink
{ const c = kamala, sp = c.bone('Spine2'); c.root.updateMatrixWorld(true); const P = SR.wp(sp);
  const m = new THREE.MeshStandardMaterial({ color: '#b3202a', roughness: 0.85, side: THREE.DoubleSide });
  const g = new THREE.CylinderGeometry(0.15, 0.22, 0.2, 32, 1, true); const sh = new THREE.Mesh(g, m); sh.scale.z = 0.78; sh.position.copy(P).add(V(0, 0.16, 0.0)); sh.castShadow = true;
  const ink = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#141216', side: THREE.BackSide })); ink.scale.set(1.04, 1.02, 1.04); sh.add(ink);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.32, 0.015), m); tail.position.set(0.1, -0.2, 0.2); tail.rotation.set(0.1, 0, -0.15); sh.add(tail);
  sp.attach(sh); c.shawl = sh; }
// Ramesh's silver watch on the left wrist (ForeArm bone), a face we can read in close-up
const watchTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d');
  const gr = g.createRadialGradient(128, 110, 10, 128, 128, 128); gr.addColorStop(0, '#fbf6e8'); gr.addColorStop(1, '#d9cfb6'); g.fillStyle = gr; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill();
  g.strokeStyle = '#3a3a3a'; g.lineWidth = 5; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.beginPath(); g.moveTo(128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96); g.lineTo(128 + Math.sin(a) * 112, 128 - Math.cos(a) * 112); g.stroke(); }
  g.fillStyle = '#2b2b2b'; g.font = 'bold 26px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [n, a] of [['12', 0], ['3', 0.25], ['6', 0.5], ['9', 0.75]]) g.fillText(n, 128 + Math.sin(a * 6.283) * 80, 128 - Math.cos(a * 6.283) * 80);
  const hand = (ang, len, w) => { g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(ang) * len, 128 - Math.cos(ang) * len); g.stroke(); };
  hand((2 + 47 / 60) / 12 * 6.283, 58, 9); hand(47 / 60 * 6.283, 88, 6); g.strokeStyle = '#b3202a'; hand(13 / 60 * 6.283, 96, 2.5);
  g.fillStyle = '#2b2b2b'; g.beginPath(); g.arc(128, 128, 7, 0, 7); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(60, 50); g.lineTo(140, 140); g.lineTo(120, 210); g.moveTo(140, 140); g.lineTo(215, 120); g.moveTo(140, 140); g.lineTo(175, 60); g.stroke();   // cracked glass
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
{ const c = ramesh, fa = c.bone('LeftForeArm'), hd = c.bone('LeftHand'); c.root.updateMatrixWorld(true); const A = SR.wp(fa), B = SR.wp(hd), d = B.clone().sub(A).normalize();
  const W = new THREE.Group(); W.position.copy(B).addScaledVector(d, -0.07); W.quaternion.setFromUnitVectors(V(0, 1, 0), d);
  const silver = new THREE.MeshStandardMaterial({ color: '#d7dbe0', metalness: 0.9, roughness: 0.25 });
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.028, 24, 1, true), silver); band.material.side = THREE.DoubleSide; W.add(band);
  const caseM = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 32), silver); caseM.rotation.x = Math.PI / 2; caseM.position.set(0, 0, 0.036); W.add(caseM);
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.026, 32), new THREE.MeshBasicMaterial({ map: watchTex })); dial.position.set(0, 0, 0.0425); W.add(dial);
  fa.attach(W); c.watch = W; c.watchDial = dial; }
ramesh.hm.material.uniforms.base.value.set('#ffffff');
kamala.hm.material.uniforms.base.value.set('#f3f6ff'); kamala.tint = kamala.hm.material.uniforms.base.value.clone();

// ---------- pose helpers ----------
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
// look at a world point with the head (limited), pitch>0 = down
function headLook(c, P, k = 1, max = 1.1) { const hc = headC(c), d = P.clone().sub(hc), f = FWD(c); const yaw = Math.atan2(d.x, d.z) - Math.atan2(f.x, f.z); let y = Math.atan2(Math.sin(yaw), Math.cos(yaw)); y = clamp(y, -max, max);
  const pitch = clamp(-Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.6, 0.7); headTurn(c, y * k, pitch * k); }
// sitting on a seat (seatY world), feet on the floor (floorY), relaxed hands on the lap
function sit(c, t, seatY, floorY, o = {}) { SR.reset(c); const hy = SR.wp(c.bone('Hips')).y; hips(c, seatY + 0.06 - hy, -0.08); SR.rotWorld(c.bone('Spine'), LEFT(c), -(o.lean ?? 0.06));
  const F = FWD(c), R = LEFT(c), O = c.root.position; const br = Math.sin(t * 1.3 + c.phase) * 0.006; SR.rotWorld(c.bone('Spine1'), LEFT(c), br);
  for (const [s, sd] of [['Left', 1], ['Right', -1]]) leg(c, s, O.clone().addScaledVector(F, 0.3).addScaledVector(R, sd * 0.1).setY(floorY + 0.05), F.clone().add(V(0, 0.4, 0)));
  if (!o.noArms) { const lap = SR.wp(c.bone('Hips')).addScaledVector(F, 0.2).add(V(0, 0.12, 0)); arm(c, 'Left', lap.clone().addScaledVector(R, 0.08), R.clone().add(V(0, -0.4, 0))); arm(c, 'Right', lap.clone().addScaledVector(R, -0.08), R.clone().negate().add(V(0, -0.4, 0))); } }

// ---------- world ----------
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: o.r ?? 0.85, metalness: o.m ?? 0, ...(o.extra || {}) });
const glow = (c, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), fog: false });
function box(w, h, d, mat, x, y, z, parent = scene, o = {}) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = o.cast ?? true; m.receiveShadow = true; parent.add(m); return m; }
function cyl(r1, r2, h, mat, x, y, z, parent = scene, seg = 16) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; }
function canvasTex(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const poolTex = canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 2, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
function pool(x, y, z, s, col, k = 1, parent = scene) { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: poolTex, color: new THREE.Color(col).multiplyScalar(k), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.renderOrder = 2; parent.add(m); return m; }
function halo(s, col, k = 1) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: poolTex, color: new THREE.Color(col).multiplyScalar(k), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.scale.setScalar(s); return m; }

// sky dome (gradient), moon, stars
{ const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: {},
    vertexShader: 'varying vec3 vp; void main(){ vp = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec3 vp; void main(){ float h = clamp(vp.y, -0.1, 1.0); vec3 c = mix(vec3(0.10,0.13,0.24), vec3(0.015,0.025,0.07), pow(max(h,0.0), 0.45)); gl_FragColor = vec4(c, 1.0); }' }));
  sky.renderOrder = -10; scene.add(sky); window.__sky = sky;
  const n = 1400, pos = new Float32Array(n * 3); let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { const th = rnd() * Math.PI * 2, ph = 0.12 + rnd() * 1.3; pos.set([Math.cos(th) * Math.cos(ph) * 1400, Math.sin(ph) * 1400, Math.sin(th) * Math.cos(ph) * 1400], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const stars = new THREE.Points(g, new THREE.PointsMaterial({ color: '#cfd8ff', size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.8 })); scene.add(stars); window.__stars = stars;
  const moonM = new THREE.Mesh(new THREE.CircleGeometry(38, 48), glow('#f4f1e2', 1.6)); window.__moon = moonM; scene.add(moonM);
  const mh = halo(260, '#5c6fa8', 0.55); window.__moonHalo = mh; scene.add(mh); }
function placeMoon(cam) { const p = cam.clone().addScaledVector(MOONDIR, 1300); window.__moon.position.copy(p); window.__moon.lookAt(cam); window.__moonHalo.position.copy(p); window.__sky.position.copy(cam); window.__stars.position.copy(cam); }

// ground + road along +X (Indian traffic: buses keep left, lane centre z = -1.9, kerb-side footpath at z < -3.7)
const LANE = -1.9; const LAMPS_B = [];
{ const gt = canvasTex(256, 256, (g) => { g.fillStyle = '#1d2617'; g.fillRect(0, 0, 256, 256); let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${40 + r() * 30 | 0},${55 + r() * 30 | 0},${30 + r() * 20 | 0},0.6)`; g.fillRect(r() * 256, r() * 256, 2, 2); } });
  gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(300, 40);
  const gmat = std('#ffffff', { extra: { map: gt } }); for (const [x0, x1] of [[-1400, -746], [-654, 1000]]) { const gr = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, 400), gmat); gr.rotation.x = -Math.PI / 2; gr.position.set((x0 + x1) / 2, -0.01, 0); gr.receiveShadow = true; scene.add(gr); }
  const rt = canvasTex(256, 256, (g) => { g.fillStyle = '#2c2c31'; g.fillRect(0, 0, 256, 256); let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 4000; i++) { const v = 30 + r() * 30 | 0; g.fillStyle = `rgb(${v},${v},${v + 4})`; g.fillRect(r() * 256, r() * 256, 2, 1); }
    g.fillStyle = '#d8d2b8'; g.fillRect(0, 124, 120, 8); g.fillStyle = '#cfc9b0'; g.fillRect(0, 8, 256, 5); g.fillRect(0, 243, 256, 5); });
  rt.wrapS = rt.wrapT = THREE.RepeatWrapping; rt.repeat.set(160, 1);
  const rmat = std('#ffffff', { r: 0.6, extra: { map: rt } }), fpm = std('#55524c', { r: 0.95 }), km = std('#9a958a');
  for (const [x0, x1] of [[-1100, -746], [-654, 500]]) { const w = x1 - x0, cx = (x0 + x1) / 2; const t2 = rt.clone(); t2.repeat.set(w / 10, 1); t2.needsUpdate = true;
    const road = new THREE.Mesh(new THREE.PlaneGeometry(w, 7.4), std('#ffffff', { r: 0.6, extra: { map: t2 } })); road.rotation.x = -Math.PI / 2; road.position.set(cx, 0.0, 0); road.receiveShadow = true; scene.add(road);
    const fp = new THREE.Mesh(new THREE.BoxGeometry(w, 0.15, 1.6), fpm); fp.position.set(cx, 0.075, -4.5); fp.receiveShadow = true; scene.add(fp);
    const kerb = new THREE.Mesh(new THREE.BoxGeometry(w, 0.17, 0.12), km); kerb.position.set(cx, 0.085, -3.72); scene.add(kerb); } }
// the river bridge (x -746 .. -654), river 6 m below; railing posts can break (BRIDGE.rail)
const BRIDGE = { rail: [] };
{ const conc = std('#8d887d', { r: 0.9 }), deck = std('#3a3a3e', { r: 0.7 });
  box(96, 0.6, 8.6, deck, -700, -0.3, 0); for (const x of [-730, -700, -670]) box(2, 6, 3, conc, x, -3.3, 0);
  for (let x = -745; x <= -655; x += 2.5) for (const sd of [-1, 1]) { const p = box(0.25, 0.9, 0.25, conc, x, 0.45, sd * 4.1); if (sd < 0) BRIDGE.rail.push(p); }
  for (const sd of [-1, 1]) { const r = box(92, 0.15, 0.2, conc, -700, 0.85, sd * 4.1); if (sd < 0) BRIDGE.top = r; }
  const water = new THREE.Mesh(new THREE.PlaneGeometry(110, 500), new THREE.MeshStandardMaterial({ color: '#0d1a26', roughness: 0.15, metalness: 0.6 })); water.rotation.x = -Math.PI / 2; water.position.set(-700, -6, 0); scene.add(water); BRIDGE.water = water;
  for (const sd of [-1, 1]) { const bank = box(14, 8, 500, std('#22301c', { r: 1 }), -700 + sd * 52, -4, 0); bank.rotation.z = sd * 0.5; }
  for (const x of [-722, -678]) { cyl(0.07, 0.09, 6.2, std('#3b3d42'), x, 3.1, -4.4); const hd = box(0.5, 0.12, 0.3, glow('#ffc27a', 2.2), x, 6.05, -3.4, scene, { cast: false }); LAMPS_B.push(V(x, 5.9, -3.4)); } }
// street lamps (sodium) every 45 m on the kerb side, with fake light pools; one real light follows the lamp nearest the action
const LAMPS = [];
{ const pm = std('#3b3d42', { r: 0.6, m: 0.4 }), head = glow('#ffc27a', 2.2);
  for (let x = -1080; x <= 380; x += 45) { if (x > -760 && x < -630) continue;   // the bridge has its own lamps
    cyl(0.07, 0.09, 6.2, pm, x, 3.1, -5.0); box(0.08, 0.08, 1.7, pm, x, 6.15, -4.2); const hd = box(0.5, 0.12, 0.3, head, x, 6.05, -3.4, scene, { cast: false });
    pool(x, 0.03, -3.0, 11, '#ff9e3d', 0.22); const h = halo(2.0, '#ffb15c', 0.7); h.position.set(x, 5.95, -3.4); scene.add(h); LAMPS.push(V(x, 5.9, -3.4)); } }
const lampLight = new THREE.PointLight('#ffad55', 30, 18, 1.4); scene.add(lampLight);
const lampLight2 = new THREE.PointLight('#ffad55', 30, 18, 1.4); scene.add(lampLight2);
function nearLamps(P) { const s = [...LAMPS, ...LAMPS_B].sort((a, b) => a.distanceTo(P) - b.distanceTo(P)); lampLight.position.copy(s[0]); lampLight2.position.copy(s[1]); }

// tree line + a few houses with lit windows (cheap silhouettes)
{ let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; const tm = std('#13200f', { r: 1 }), tk = std('#20170f', { r: 1 });
  const crowns = [], trunks = [];
  for (let i = 0; i < 260; i++) { const x = -1050 + r() * 1480, z = (r() < 0.5 ? -1 : 1) * (14 + r() * 50); if (x > -770 && x < -620) continue; if (x > 385 && x < 430 && z > -20 && z < 14) continue; if (x > -18 && x < 22 && z < 0 && z > -26) continue;
    const h = 5 + r() * 7, cr = 2 + r() * 3; const g = new THREE.IcosahedronGeometry(cr, 0); g.scale(1, 0.9 + r() * 0.5, 1); g.translate(x, h, z); crowns.push(g); const tg = new THREE.CylinderGeometry(0.25, 0.35, h, 6); tg.translate(x, h / 2, z); trunks.push(tg); }
  const { mergeGeometries } = await import('three/addons/utils/BufferGeometryUtils.js');
  const cm = new THREE.Mesh(mergeGeometries(crowns), tm); cm.castShadow = true; scene.add(cm); const tr = new THREE.Mesh(mergeGeometries(trunks), tk); scene.add(tr);
  const hw = glow('#ffcf7a', 1.4), hb = std('#3a3530'), hr = std('#4a2a22');
  for (let i = 0; i < 26; i++) { const x = -1000 + r() * 1350, z = -(16 + r() * 30); if (x > -770 && x < -620) continue; if (x > -18 && x < 22) continue; if (x > 380 && x < 430) continue;
    const w = 4 + r() * 4, h = 3 + r() * 2.5; box(w, h, 4, hb, x, h / 2, z); const rf = box(w + 0.4, 0.3, 4.4, hr, x, h + 0.15, z); if (r() < 0.7) box(0.8, 0.9, 0.05, hw, x - w * 0.2, h * 0.55, z + 2.01, scene, { cast: false }); if (r() < 0.4) box(0.8, 0.9, 0.05, hw, x + w * 0.25, h * 0.55, z + 2.01, scene, { cast: false }); } }

// ---------- the banyan-tree stop (x ≈ 0, kerb side) ----------
const STOP = V(0.3, 0.15, -4.35);
{ const bark = std('#4a3b2e', { r: 1 }), leaf = std('#1b3320', { r: 1 }), leaf2 = std('#22402a', { r: 1 }); const T = new THREE.Group(); T.position.set(4, 0, -12); scene.add(T);
  let s = 23; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, m = cyl(0.55, 0.8, 7.5, bark, Math.cos(a) * 0.7, 3.75, Math.sin(a) * 0.7, T, 8); m.rotation.set(Math.sin(a) * 0.06, 0, Math.cos(a) * 0.06); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.3, len = 6 + r() * 3; const b = cyl(0.25, 0.45, len, bark, 0, 0, 0, T, 7); b.position.set(Math.cos(a) * len * 0.42, 6.6 + r() * 1.2, Math.sin(a) * len * 0.42); b.rotation.set(Math.sin(a) * 1.15, 0, -Math.cos(a) * 1.15);
    for (let k = 0; k < 4; k++) { const d = 1.5 + k * (len * 0.22), x = Math.cos(a) * d, z = Math.sin(a) * d, top = 6.8 + r() * 1.5 - k * 0.1; const rt = cyl(0.04 + r() * 0.05, 0.06 + r() * 0.06, top, bark, x, top / 2, z, T, 5); rt.rotation.z = (r() - 0.5) * 0.06; } }
  for (let i = 0; i < 34; i++) { const a = r() * Math.PI * 2, d = r() * 8.5, g = new THREE.IcosahedronGeometry(2.0 + r() * 1.8, 1); const m = new THREE.Mesh(g, r() < 0.5 ? leaf : leaf2); m.position.set(Math.cos(a) * d, 8.6 + r() * 3.2 - d * 0.12, Math.sin(a) * d); m.scale.set(1.3, 0.75, 1.3); m.castShadow = true; m.receiveShadow = true; T.add(m); }
  // a small platform round the trunk, a red-thread shrine stone, the stop sign
  const plat = cyl(2.6, 2.7, 0.45, std('#6e675c'), 0, 0.22, 0, T, 24);
  const stone = box(0.35, 0.5, 0.25, std('#7a3a20'), 1.3, 0.7, 2.3, T); 
  const pm = std('#3b3d42', { r: 0.6, m: 0.4 }); cyl(0.045, 0.045, 2.4, pm, 1.9, 1.35, -4.6);
  const signT = canvasTex(256, 192, (g) => { g.fillStyle = '#f1e9d2'; g.fillRect(0, 0, 256, 192); g.fillStyle = '#1c5aa6'; g.fillRect(0, 0, 256, 60); g.fillStyle = '#fff'; g.font = 'bold 40px InterB'; g.textAlign = 'center'; g.fillText('BUS STOP', 128, 44); g.fillStyle = '#b3202a'; g.font = '96px Anton'; g.fillText('47', 128, 170); g.strokeStyle = '#333'; g.lineWidth = 6; g.strokeRect(3, 3, 250, 186); });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.46), new THREE.MeshStandardMaterial({ map: signT, roughness: 0.7, side: THREE.DoubleSide })); sign.position.set(1.9, 2.35, -4.58); scene.add(sign);
  const sign2 = sign.clone(); sign2.position.x = -198; scene.add(sign2); cyl(0.045, 0.045, 2.4, pm, -198, 1.35, -4.6);
  const stopLamp = new THREE.PointLight('#ffb35c', 12, 16, 1.3); stopLamp.position.set(-1.5, 5.6, -3.7); scene.add(stopLamp); window.__stopLamp = stopLamp; }

// ---------- depot (x ≈ 400): open shed, guard desk with an old CRT, wall clock 3:30 ----------
const DEP = V(400, 0, 0);
const depotGroup = new THREE.Group(); scene.add(depotGroup);
{ const G = depotGroup, conc = std('#6d6a64', { r: 0.95 }), col = std('#8a8478'), steel = std('#5d6064', { r: 0.5, m: 0.5 });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(44, 34), std('#5a5853', { r: 0.95 })); fl.rotation.x = -Math.PI / 2; fl.position.set(405, 0.005, -2); fl.receiveShadow = true; G.add(fl);
  for (const x of [390, 398, 406, 414, 422]) { box(0.4, 5.6, 0.4, col, x, 2.8, -6.5, G); box(0.4, 5.6, 0.4, col, x, 2.8, 6.5, G); }
  const roof = box(36, 0.25, 14.4, std('#4a4c50', { r: 0.6, m: 0.3 }), 406, 5.7, 0, G); box(36, 5.6, 0.3, std('#6e6658'), 406, 2.8, 7.0, G);
  // sign on the back wall
  const st = canvasTex(1024, 160, (g) => { g.fillStyle = '#e8dcbc'; g.fillRect(0, 0, 1024, 160); g.fillStyle = '#9e2a22'; g.font = '110px Anton'; g.textAlign = 'center'; g.fillText('ROUTE 47 · BUS DEPOT', 512, 128); });
  const sm = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.4), new THREE.MeshStandardMaterial({ map: st, roughness: 0.8 })); sm.position.set(404, 4.4, 6.84); sm.rotation.y = Math.PI; G.add(sm);
  // tube light on the column by the desk + a hanging bulb over the desk
  box(0.08, 1.3, 0.08, glow('#e8fff4', 2.4), 406.2, 3.6, -6.25, G, { cast: false });
  const tl = new THREE.PointLight('#dff5ff', 14, 14, 1.3); tl.position.set(406.2, 3.6, -5.9); G.add(tl);
  const bulb = new THREE.PointLight('#ffcf8a', 10, 9, 1.4); bulb.position.set(405.6, 2.4, -3.6); G.add(bulb); window.__bulb = bulb;
  cyl(0.005, 0.005, 3.2, steel, 405.6, 4.1, -3.6, G); const bm = cyl(0.07, 0.07, 0.12, glow('#ffe2a8', 2.5), 405.6, 2.48, -3.6, G); bm.castShadow = false; const bh = halo(0.9, '#ffcf8a', 0.9); bh.position.set(405.6, 2.45, -3.6); G.add(bh);
  // guard desk, stool, register, tea glass
  const wood = std('#6b4a30', { r: 0.7 }); box(1.5, 0.05, 0.7, wood, 405.4, 0.66, -3.35, G); for (const [dx, dz] of [[-0.7, -0.3], [0.7, -0.3], [-0.7, 0.3], [0.7, 0.3]]) box(0.05, 0.66, 0.05, wood, 405.4 + dx, 0.33, -3.35 + dz, G);
  cyl(0.18, 0.2, 0.45, std('#3d3a36'), 405.5, 0.225, -4.0, G); box(0.32, 0.03, 0.24, std('#2a4a7a'), 405.0, 0.7, -3.45, G); cyl(0.03, 0.025, 0.08, glow('#c97a32', 0.9), 405.9, 0.73, -3.5, G);
  // wall clock on the column (3:30)
  const ct = canvasTex(256, 256, (g) => { g.fillStyle = '#f6f1e4'; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill(); g.lineWidth = 12; g.strokeStyle = '#222'; g.stroke(); g.lineWidth = 6; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.beginPath(); g.moveTo(128 + Math.sin(a) * 92, 128 - Math.cos(a) * 92); g.lineTo(128 + Math.sin(a) * 108, 128 - Math.cos(a) * 108); g.stroke(); }
    g.lineCap = 'round'; g.lineWidth = 12; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(3.5 / 12 * 6.283) * 60, 128 - Math.cos(3.5 / 12 * 6.283) * 60); g.stroke(); g.lineWidth = 8; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 128 + 92); g.stroke(); });
  const clock = new THREE.Mesh(new THREE.CircleGeometry(0.32, 40), new THREE.MeshStandardMaterial({ map: ct, roughness: 0.6 })); clock.position.set(398, 3.0, -6.72); clock.rotation.y = Math.PI; G.add(clock); window.__clock = clock; }
// the CRT on the desk: its screen shows a render target fed by the bus CCTV camera
const CCTV_RT = new THREE.WebGLRenderTarget(320, 240, { colorSpace: THREE.SRGBColorSpace });
const crt = new THREE.Group(); crt.position.set(405.75, 0.685, -3.25); depotGroup.add(crt);
{ const shell = std('#cfc6ad', { r: 0.6 }); box(0.44, 0.38, 0.42, shell, 0, 0.19, 0, crt); box(0.3, 0.26, 0.2, shell, 0, 0.17, 0.25, crt);
  const scrM = new THREE.ShaderMaterial({ uniforms: { map: { value: CCTV_RT.texture }, on: { value: 1 }, time: { value: 0 } }, fog: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D map; uniform float on, time; varying vec2 vUv; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
      void main(){ vec2 uv = vUv; vec2 c = uv - 0.5; uv = 0.5 + c * (1.0 + 0.08 * dot(c, c)); vec3 s = texture2D(map, uv).rgb; float l = dot(s, vec3(0.3,0.59,0.11)) * 1.5;
        vec3 col = vec3(l * 0.8, l * 1.05, l * 0.85) * (0.82 + 0.18 * sin(vUv.y * 480.0)) + (h(vUv * 300.0 + time) - 0.5) * 0.12; col *= smoothstep(0.75, 0.3, length(c));
        float st = h(floor(vUv * vec2(160.0, 120.0)) + floor(time * 24.0)); col = mix(col, vec3(st), 1.0 - on); gl_FragColor = vec4(col * 1.6, 1.0); }` });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.28), scrM); scr.position.set(0, 0.2, -0.212); scr.rotation.y = Math.PI; crt.add(scr); crt.userData.scr = scrM;
  const sl = new THREE.PointLight('#bfe8c8', 0.0, 1.6, 1.5); sl.position.set(0, 0.2, -0.45); crt.add(sl); crt.userData.light = sl; }
crt.rotation.y = 0;   // screen faces -z (towards Shankar on his stool); turned towards the bus door later

// ---------- the Route 47 bus (local: +x forward, +z = driver side / right, door front-left at z = -1.2) ----------
const BUS = new THREE.Group(); scene.add(BUS);
const BL = 10, BW = 2.4, FLOOR = 0.62, SILL = 1.42, WTOP = 2.2, ROOF = 2.62, DOOR0 = 3.55, DOOR1 = 4.55;
const busParts = {};
{ const red = std('#a3271f', { r: 0.55, m: 0.1 }), cream = std('#eadcbc', { r: 0.6 }), grey = std('#7b7d80', { r: 0.5, m: 0.3 }), inner = std('#8fb5a6', { r: 0.8 }), ceil = std('#b4b2a6', { r: 0.9 }),
    rubber = std('#34322f', { r: 0.95 }), chrome = std('#c9ccd0', { r: 0.25, m: 0.9 }), dark = std('#18181b', { r: 0.7 }), seatM = std('#2c6c8c', { r: 0.55 });
  const B = BUS, hx = BL / 2, hz = BW / 2;
  // floor (step well at the door), chassis skirt
  box(DOOR0 + hx - 0.05, 0.1, BW - 0.1, rubber, (DOOR0 - hx + 0.05) / 2, FLOOR - 0.05, 0, B, { cast: false }); box(hx - DOOR0 - 0.05, 0.1, BW - 0.6, rubber, (DOOR0 + hx - 0.05) / 2, FLOOR - 0.05, 0.25, B, { cast: false });
  box(1.0, 0.16, 0.25, grey, (DOOR0 + DOOR1) / 2, 0.30, -1.08, B); box(1.0, 0.16, 0.25, grey, (DOOR0 + DOOR1) / 2, 0.46, -0.85, B);
  box(BL, 0.35, BW - 0.2, dark, 0, 0.42, 0, B).scale.set(1, 1, 1);
  // side walls: lower panel, windows (open, with two bars), pillars, upper band; door gap on the left
  const winX = []; for (let x = -4.55; x < 3.3; x += 0.98) winX.push(x);
  for (const sd of [-1, 1]) { const z = sd * hz;
    const segs = sd < 0 ? [[-hx, DOOR0], [DOOR1, hx]] : [[-hx, hx]];
    for (const [a, b] of segs) { box(b - a, SILL - 0.3, 0.06, red, (a + b) / 2, (SILL + 0.3) / 2, z, B); box(b - a, 0.06, 0.03, cream, (a + b) / 2, 1.0, z + sd * 0.035, B, { cast: false }); box(b - a, SILL - FLOOR, 0.02, inner, (a + b) / 2, (SILL + FLOOR) / 2, z - sd * 0.04, B, { cast: false }); }
    box(BL, ROOF - WTOP + 0.1, 0.06, cream, 0, (ROOF + WTOP) / 2 + 0.05, z, B); box(BL, 0.07, 0.03, red, 0, WTOP + 0.12, z + sd * 0.035, B, { cast: false });
    for (const x of winX) { box(0.1, WTOP - SILL, 0.08, cream, x, (WTOP + SILL) / 2, z, B); for (const y of [1.75, 2.0]) box(0.98, 0.02, 0.02, chrome, x + 0.49, y, z, B, { cast: false }); }
    box(0.1, WTOP - SILL, 0.08, cream, 3.35, (WTOP + SILL) / 2, z, B);
    if (sd > 0) { box(0.1, WTOP - SILL, 0.08, cream, hx - 0.05, (WTOP + SILL) / 2, z, B); for (const y of [1.75, 2.0]) box(1.6, 0.02, 0.02, chrome, 4.2, y, z, B, { cast: false }); }
    else { box(0.1, WTOP - SILL, 0.08, cream, hx - 0.05, (WTOP + SILL) / 2, z, B); box(0.1, WTOP - SILL, 0.08, cream, DOOR1 + 0.02, (WTOP + SILL) / 2, z, B); } }
  box(DOOR1 - DOOR0, ROOF - WTOP + 0.1, 0.06, cream, (DOOR0 + DOOR1) / 2, (ROOF + WTOP) / 2 + 0.05, -hz, B);
  // door leaves (folding): busParts.door(k) 0 = shut, 1 = open
  const dl = [], dg = std('#9e2a22', { r: 0.5 }); for (let i = 0; i < 2; i++) { const g = new THREE.Group(); B.add(g); const lf = box(0.5, 1.95, 0.04, dg, 0.25, 0.98, 0, g); box(0.36, 0.75, 0.045, glow('#0a0f1c', 1), 0.25, 1.55, 0, g, { cast: false }); dl.push(g); }
  busParts.door = (k) => { const w = (DOOR1 - DOOR0) / 2; dl[0].position.set(DOOR0, 0.3, -hz - 0.01); dl[0].scale.x = lerp(1, 0.18, k); dl[1].position.set(DOOR1, 0.3, -hz - 0.01); dl[1].scale.x = -lerp(1, 0.18, k); };
  busParts.door(0);
  // front: lower panel, windscreen (open frame), header with the route board, headlights, grille
  box(0.06, SILL - 0.3 - 0.1, BW, red, hx, (SILL + 0.1) / 2 + 0.1, 0, B); box(0.04, 0.12, BW - 0.2, cream, hx + 0.02, 0.98, 0, B, { cast: false });
  box(0.07, 0.08, BW, cream, hx, 1.36, 0, B); box(0.08, WTOP + 0.15 - 1.36, 0.08, cream, hx, (WTOP + 0.15 + 1.36) / 2, 0, B);
  box(0.06, ROOF - WTOP - 0.05, BW, cream, hx, (ROOF + WTOP + 0.25) / 2, 0, B);
  const routeT = canvasTex(512, 96, (g) => { g.fillStyle = '#120c02'; g.fillRect(0, 0, 512, 96); g.fillStyle = '#ffb22e'; g.font = '78px Anton'; g.textAlign = 'left'; g.fillText('47', 18, 82); g.font = '54px Anton'; g.fillText('NIGHT · DEPOT', 120, 74); });
  const routeM = new THREE.MeshBasicMaterial({ map: routeT, color: new THREE.Color(1.6, 1.6, 1.6), fog: false }); const rb = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.3), routeM); rb.position.set(hx + 0.035, 2.42, 0); rb.rotation.y = Math.PI / 2; B.add(rb); busParts.routeM = routeM;
  const hlM = glow('#fff6dc', 3.0); busParts.hlM = hlM; for (const sd of [-1, 1]) { const h = new THREE.Mesh(new THREE.CircleGeometry(0.13, 24), hlM); h.position.set(hx + 0.04, 0.72, sd * 0.85); h.rotation.y = Math.PI / 2; B.add(h); const hh = halo(1.1, '#fff2cc', 0.7); hh.position.set(hx + 0.15, 0.72, sd * 0.85); B.add(hh); (busParts.hh ||= []).push(hh); }
  box(0.04, 0.3, 0.9, std('#2a2a2c', { r: 0.4, m: 0.6 }), hx + 0.03, 0.65, 0, B); box(0.2, 0.18, BW + 0.04, std('#2b2b2e', { r: 0.4, m: 0.4 }), hx + 0.06, 0.35, 0, B);
  // rear: panel, small window, tail lights
  box(0.06, ROOF - 0.3, BW, red, -hx, (ROOF + 0.3) / 2, 0, B); const tlM = glow('#ff2a1a', 2.2); busParts.tlM = tlM; for (const sd of [-1, 1]) box(0.03, 0.22, 0.14, tlM, -hx - 0.03, 0.8, sd * 0.95, B, { cast: false });
  box(0.07, 0.5, 1.6, glow('#060a14', 1), -hx, 1.9, 0, B, { cast: false }); box(0.02, ROOF - FLOOR, BW - 0.1, inner, -hx + 0.05, (ROOF + FLOOR) / 2, 0, B, { cast: false });
  // roof + ceiling, tube lights (busParts.lights(k) dims them), luggage rail
  box(BL + 0.04, 0.1, BW + 0.04, grey, 0, ROOF + 0.06, 0, B); box(BL - 0.1, 0.03, BW - 0.1, ceil, 0, ROOF - 0.02, 0, B, { cast: false });
  const tubeM = glow('#e4fff2', 2.6); busParts.tubeM = tubeM; for (const z of [-0.55, 0.55]) for (let x = -4.0; x < 4.0; x += 2.0) box(1.2, 0.04, 0.07, tubeM, x, ROOF - 0.05, z, B, { cast: false });
  const IL = []; for (const x of [-3.2, 0, 3.0]) { const l = new THREE.PointLight('#dcfff0', 5.5, 6.5, 1.3); l.position.set(x, ROOF - 0.25, 0); B.add(l); IL.push(l); }
  busParts.lights = (k) => { IL.forEach(l => (l.intensity = 5.5 * k)); tubeM.color.setRGB(1.6 * k, 1.85 * k, 1.75 * k); };
  // seats: 2 + 2 rows facing forward, last row a bench; seat 13 = last row, left window
  const rowX = []; for (let x = -4.45; x < 3.0; x += 0.9) rowX.push(x); busParts.rowX = rowX;
  const seat = (x, z, w) => { const g = new THREE.Group(); g.position.set(x, FLOOR, z); B.add(g); box(0.46, 0.09, w, seatM, 0.02, 0.4, 0, g); box(0.07, 0.36, w, seatM, -0.22, 0.62, 0, g).rotation.z = 0.12; box(0.06, 0.4, 0.05, chrome, -0.05, 0.2, 0, g, { cast: false });
    box(0.035, 0.035, w, chrome, -0.25, 0.82, 0, g, { cast: false }); return g; };
  for (const [i, x] of rowX.entries()) { if (i === 0) { seat(x, 0, BW - 0.24); continue; } seat(x, -0.72, 0.84); seat(x, 0.72, 0.84); }
  // seat number plates above the windows (13 = last row, left)
  const plate = (n, x, z, k = 1) => { const t = canvasTex(128, 80, (g) => { g.fillStyle = '#f3ecd6'; g.fillRect(0, 0, 128, 80); g.strokeStyle = '#3a2a1a'; g.lineWidth = 6; g.strokeRect(3, 3, 122, 74); g.fillStyle = '#9e2a22'; g.font = '64px Anton'; g.textAlign = 'center'; g.fillText(String(n), 64, 66); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.2 * k, 0.125 * k), new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 })); m.position.set(x, WTOP + 0.12, z); m.rotation.y = z < 0 ? 0 : Math.PI; B.add(m); return m; };
  busParts.plate13 = plate(13, -4.45, -hz + 0.07, 1.3); for (const [i, x] of rowX.entries()) if (i > 0) { plate(13 + i * 4 - 2, x, -hz + 0.07); plate(13 + i * 4, x, hz - 0.07); }
  // driver: seat, partition rail, dashboard, big near-flat steering wheel (busParts.wheel.rotation)
  { const g = new THREE.Group(); g.position.set(4.05, FLOOR, 0.72); B.add(g); box(0.46, 0.09, 0.5, std('#5a3a2a', { r: 0.6 }), 0, 0.46, 0, g); box(0.08, 0.36, 0.5, std('#5a3a2a', { r: 0.6 }), -0.24, 0.66, 0, g).rotation.z = 0.12; cyl(0.04, 0.04, 0.42, chrome, 0, 0.22, 0, g); busParts.driverSeat = g; }
  box(0.05, 1.0, 0.04, chrome, 3.65, FLOOR + 0.5, 0.25, B, { cast: false }); box(0.05, 0.04, 0.95, chrome, 3.65, FLOOR + 0.95, 0.72, B, { cast: false });
  box(0.4, 0.5, BW - 0.15, std('#2e2f33', { r: 0.6 }), 4.78, FLOOR + 0.48, 0.0, B); const gauge = canvasTex(256, 128, (g) => { g.fillStyle = '#111'; g.fillRect(0, 0, 256, 128); for (const cx of [64, 192]) { g.strokeStyle = '#9fd'; g.lineWidth = 4; g.beginPath(); g.arc(cx, 70, 46, Math.PI, 0); g.stroke(); g.strokeStyle = '#f84'; g.beginPath(); g.moveTo(cx, 70); g.lineTo(cx + 30, 40); g.stroke(); } });
  const gm = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.25), new THREE.MeshBasicMaterial({ map: gauge })); gm.position.set(4.57, FLOOR + 0.78, 0.72); gm.rotation.set(0, -Math.PI / 2, 0); gm.rotateX(-0.5); B.add(gm);
  const wheel = new THREE.Group(); wheel.position.set(4.45, FLOOR + 0.98, 0.72); wheel.rotation.z = 0.75; B.add(wheel);   // tilted towards the driver
  { const wm = std('#1f1f22', { r: 0.4 }); const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.022, 10, 40), wm); rim.rotation.x = Math.PI / 2; rim.castShadow = true;
    const spin = new THREE.Group(); spin.add(rim); for (let i = 0; i < 3; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.018, 0.03), wm); sp.position.x = 0.12; const h = new THREE.Group(); h.add(sp); h.rotation.y = i / 3 * Math.PI * 2 + Math.PI / 2; spin.add(h); }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 16), std('#b3202a')); spin.add(hub); wheel.add(spin); busParts.spin = spin;
    const col2 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 8), wm); col2.position.y = -0.3; wheel.add(col2); }
  busParts.wheel = wheel;
  // CCTV dome at the ceiling front-left, red LED
  cyl(0.07, 0.09, 0.05, std('#e8e8e4'), 4.6, ROOF - 0.05, -0.95, B); const dome = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 8, 0, 6.29, Math.PI / 2, Math.PI / 2), std('#1a1a1e', { r: 0.2, m: 0.3 })); dome.position.set(4.6, ROOF - 0.08, -0.95); B.add(dome);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), glow('#ff2020', 3)); led.position.set(4.52, ROOF - 0.09, -0.92); B.add(led); busParts.led = led;
  // hand rails along the aisle, a bell cord
  for (const z of [-0.32, 0.32]) box(BL - 2.0, 0.025, 0.025, chrome, -0.9, ROOF - 0.32, z, B, { cast: false });
  // wheels
  busParts.wheels = []; for (const x of [-3.0, 3.1]) for (const sd of [-1, 1]) { const g = new THREE.Group(); g.position.set(x, 0.5, sd * 1.08); B.add(g); const tyre = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.32, 24), std('#161618', { r: 0.9 })); tyre.rotation.x = Math.PI / 2; tyre.castShadow = true; g.add(tyre);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.34, 8), std('#8a8d92', { r: 0.35, m: 0.7 })); hub.rotation.x = Math.PI / 2; g.add(hub); busParts.wheels.push(g); }
  // headlight beams on the road + real spot lights
  const beam = pool(9.5, 0.04, 0, 14, '#fff1cf', 0.3, B); beam.scale.set(1.5, 0.75, 1); busParts.beam = beam;
  busParts.spots = []; for (const sd of [-1, 1]) { const sp = new THREE.SpotLight('#fff1d6', 60, 45, 0.42, 0.6, 1.2); sp.position.set(hx + 0.1, 0.8, sd * 0.85); sp.target.position.set(hx + 16, 0, sd * 0.85); B.add(sp, sp.target); busParts.spots.push(sp); }
  B.traverse(o => { if (o.isMesh && o.material === tubeM) o.castShadow = false; });
}
// bus helpers: bus-local → world, park/drive, outside lights on/off
const BW_ = (x, y, z) => BUS.localToWorld(V(x, y, z));
function busAt(x, z = LANE, ry = 0) { BUS.position.set(x, 0, z); BUS.rotation.set(0, ry, 0); BUS.updateMatrixWorld(true); busParts.wheels.forEach(w => (w.children[0].rotation.y = 0)); busParts.wheels.forEach(w => w.rotation.z = -x / 0.5); }
function busLights(k = 1, head = 1) { busParts.lights(k); busParts.routeM.color.setRGB(1.6 * k, 1.6 * k, 1.6 * k); busParts.hlM.color.setRGB(3 * head, 2.9 * head, 2.6 * head); busParts.hh.forEach(h => (h.visible = head > 0.1)); busParts.beam.visible = head > 0.1; busParts.beam.material.color.setRGB(0.3 * head, 0.28 * head, 0.24 * head); busParts.spots.forEach(s => (s.intensity = 60 * head)); busParts.tlM.color.setRGB(2.2 * Math.max(k, head), 0.25, 0.15); }
function steer(a) { busParts.spin.rotation.y = a; }

// ---------- camera, shots ----------
let focus = V(0, 1, 0), shadowR = 12, dofOn = null;
function look(p, tg, fov = 45, roll = 0) { camera.position.copy(p); camera.up.set(0, 1, 0); camera.lookAt(tg); if (roll) camera.rotateZ(roll); camera.fov = fov; camera.aspect = WW / HH; camera.updateProjectionMatrix(); focus = tg.clone(); }
const dof = (dist, a = 0.01) => { dofOn = [dist, a]; };
const hand = (t, a = 1) => V(Math.sin(t * 0.9) * 0.02 * a + Math.sin(t * 1.7 + 1) * 0.01 * a, Math.sin(t * 1.1 + 2) * 0.015 * a, 0);
const SHOTS = []; const shot = (t0, fn, o = {}) => SHOTS.push({ t0, fn, look: 'night', ...o });
let OV = null;   // per-shot 2D overlay painter (cctv, title, rain)
function resetScene() { ALL.forEach(c => { c.root.visible = false; c.root.rotation.set(0, 0, 0); c.hm.material.uniforms.base.value.copy(c.tint); });
  dofOn = null; shadowR = 12; OV = null; busAt(0); busParts.door(0); busLights(1, 1); steer(0); crt.rotation.y = 0; crt.userData.scr.uniforms.on.value = 1; crt.userData.light.intensity = 0; U.uFade.value = 0; BUS.rotation.set(0, 0, 0); BRIDGE.rail.forEach(p => (p.visible = true)); BRIDGE.top.visible = true; window.__bulb.intensity = 10; busParts.led.material.color.setRGB(3, 0.2, 0.2); if (typeof TKT !== "undefined") TKT.visible = false; camera.up.set(0, 1, 0); }

// ---------- extra set dressing (2026-11-30 restyle after the reference videos: denser, brighter sets) ----------
{ const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'); const GL = new GLTFLoader(), C = {};
  const put = async (kit, name, x, y, z, ry, h, parent = scene) => { const src = kit === 'kenney' ? `./assets/props/kenney/${name}.glb` : `./assets/props/kaykit/${name}.gltf`; const g = await (C[src] ||= GL.loadAsync(src));
    const o = g.scene.clone(true); o.traverse(m => { if (m.isMesh) { const s0 = m.material; m.material = new THREE.MeshStandardMaterial({ color: s0.color ? s0.color.clone() : new THREE.Color('#fff'), map: s0.map || null, roughness: 0.7, metalness: 0.05 }); m.castShadow = m.receiveShadow = true; } });
    const bb = new THREE.Box3().setFromObject(o), k = h / Math.max(1e-3, bb.max.y - bb.min.y); o.scale.setScalar(k); o.rotation.y = ry; o.updateMatrixWorld(true); const b2 = new THREE.Box3().setFromObject(o), c = b2.getCenter(V(0, 0, 0));
    o.position.set(x - c.x, y - b2.min.y, z - c.z); parent.add(o); return o; };
  const G = depotGroup;
  // depot: boxes, cabinet, coat stand, radio, plant, bench, bin, drums, tyres, notice board, calendar
  for (const [x, z, h, r] of [[409.2, -5.6, 0.45, 0.2], [409.7, -5.4, 0.45, -0.3], [409.45, -5.5, 0.4, 0.5]]) await put('kenney', 'cardboardBoxClosed', x, 0, z, r, h, G);
  await put('kenney', 'cardboardBoxOpen', 410.4, 0, -5.9, 0.4, 0.42, G);
  await put('kaykit', 'cabinet_medium_decorated', 403.2, 0, -6.1, 0, 1.25, G); await put('kenney', 'coatRackStanding', 404.3, 0, -5.7, 0.4, 1.6, G);
  await put('kenney', 'radio', 404.95, 0.685, -3.15, 0.3, 0.16, G); await put('kenney', 'pottedPlant', 407.2, 0, -5.9, 0, 0.9, G); await put('kenney', 'trashcan', 406.9, 0, -4.4, 0, 0.45, G);
  await put('kenney', 'bench', 395.5, 0, -6.0, 0, 0.45, G); await put('kenney', 'lampWall', 406.2, 2.6, -6.25, Math.PI, 0.3, G);
  const drumM = std('#2f6d8a', { r: 0.5, m: 0.4 }), drumM2 = std('#b0442a', { r: 0.5, m: 0.4 }); for (const [x, z, m] of [[411.8, -5.8, drumM], [412.5, -5.5, drumM2], [412.2, -6.2, drumM]]) cyl(0.3, 0.3, 0.9, m, x, 0.45, z, G, 20);
  const tyreM = std('#1b1b1d', { r: 0.9 }); for (let i = 0; i < 4; i++) { const ty = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.16, 10, 24), tyreM); ty.rotation.x = Math.PI / 2; ty.position.set(392.8, 0.16 + i * 0.3, -5.6); ty.castShadow = true; G.add(ty); }
  const nb = canvasTex(512, 384, (g) => { g.fillStyle = '#b88a55'; g.fillRect(0, 0, 512, 384); g.fillStyle = '#5a3a1e'; g.fillRect(0, 0, 512, 14); g.fillRect(0, 370, 512, 14);
    const notes = [['#fff6d8', 30, 40, 'DUTY ROSTER', 'R-47 NIGHT  02:00'], ['#ffe0e0', 270, 30, 'NOTICE', 'NO SMOKING IN DEPOT'], ['#e2f0ff', 40, 210, 'LOST & FOUND', 'RED SHAWL - SEAT 13?'], ['#e8ffe0', 280, 200, 'ROUTE 47', 'LAST BUS 01:45']];
    for (const [c, x, y, a, b] of notes) { g.save(); g.translate(x + 95, y + 70); g.rotate((x % 7 - 3) * 0.02); g.fillStyle = c; g.fillRect(-95, -70, 190, 140); g.fillStyle = '#c4161c'; g.beginPath(); g.arc(0, -60, 7, 0, 7); g.fill(); g.fillStyle = '#222'; g.font = 'bold 22px InterB'; g.textAlign = 'center'; g.fillText(a, 0, -20); g.font = '17px InterB'; g.fillText(b, 0, 16); g.restore(); } });
  const nbm = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.2), new THREE.MeshStandardMaterial({ map: nb, roughness: 0.8 })); nbm.position.set(402.2, 1.9, -6.62); nbm.rotation.y = Math.PI; G.add(nbm); box(1.7, 1.3, 0.05, std('#4a3020'), 402.2, 1.9, -6.58, G);
  const cal = canvasTex(256, 360, (g) => { g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 256, 360); g.fillStyle = '#c4161c'; g.fillRect(0, 0, 256, 70); g.fillStyle = '#fff'; g.font = '40px Anton'; g.textAlign = 'center'; g.fillText('DECEMBER', 128, 52); g.fillStyle = '#333'; g.font = '18px InterB'; for (let d = 1; d <= 31; d++) g.fillText(d, 30 + ((d - 1) % 7) * 33, 110 + Math.floor((d - 1) / 7) * 48); });
  const calm = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.6), new THREE.MeshStandardMaterial({ map: cal, roughness: 0.8 })); calm.position.set(406.2, 1.8, -6.72); calm.rotation.y = Math.PI; G.add(calm);
  // bus interior: ad posters over the windows, a "LADIES" sign, garland on the windscreen, a sticker by the driver
  const ad = (txt, sub, bg, fg) => canvasTex(512, 160, (g) => { g.fillStyle = bg; g.fillRect(0, 0, 512, 160); g.fillStyle = fg; g.font = '64px Anton'; g.textAlign = 'center'; g.fillText(txt, 256, 82); g.font = '26px InterB'; g.fillText(sub, 256, 130); g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(6, 6, 500, 148); });
  const ads = [['SAFE JOURNEY', 'ROUTE 47 · NIGHT SERVICE', '#1c5aa6', '#ffffff'], ['LADIES SEATS', 'PLEASE GIVE YOUR SEAT', '#c4161c', '#fff6d0'], ['CHAI 5 RS', 'BANYAN TREE STALL', '#f2c53a', '#3a1a0a'], ['NO SMOKING', 'FINE RS 200', '#ffffff', '#c4161c'], ['KEEP CALM', 'DRIVER IS ALWAYS ON TIME', '#2f9e74', '#ffffff']];
  BUS.updateMatrixWorld(true); let ai = 0;
  for (const sd of [-1, 1]) for (const x of [-2.6, -0.8, 1.0, 2.6]) { const [a, b, bg, fg] = ads[ai++ % ads.length]; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.28), new THREE.MeshStandardMaterial({ map: ad(a, b, bg, fg), roughness: 0.7 })); m.position.set(x, WTOP + 0.24, sd * (BW / 2 - 0.08)); m.rotation.y = sd < 0 ? 0 : Math.PI; m.rotation.x = 0; BUS.add(m); }
  const gm = std('#ff8a1c', { r: 0.6 }), gy = std('#ffd23a', { r: 0.6 }); for (let i = 0; i < 26; i++) { const u = i / 25, z = lerp(-1.05, 1.05, u), y = WTOP + 0.05 - Math.sin(u * Math.PI) * 0.35; const b = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), i % 3 ? gm : gy); b.position.set(BL / 2 - 0.12, y, z); BUS.add(b); }
  const st = canvasTex(256, 256, (g) => { g.fillStyle = '#f2c53a'; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill(); g.fillStyle = '#c4161c'; g.font = '110px Anton'; g.textAlign = 'center'; g.fillText('ॐ', 128, 170); });
  const stm = new THREE.Mesh(new THREE.CircleGeometry(0.09, 24), new THREE.MeshStandardMaterial({ map: st, roughness: 0.6 })); stm.position.set(4.6, FLOOR + 1.6, 1.13); stm.rotation.y = Math.PI; BUS.add(stm);
  // the banyan stop: a closed tea stall and a medical shop with lit signs, a bench, a dog-eared poster wall
  const shop = (x, w, name, col, lit) => { box(w, 3.2, 3, std('#c9b89a', { r: 0.9 }), x, 1.6, -9.2); box(w + 0.2, 0.2, 3.3, std('#7a3a20'), x, 3.25, -9.1); const sh = canvasTex(256, 256, (g) => { g.fillStyle = '#8d9096'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 12) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, y, 256, 3); } });
    const s = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.6, 2.2), new THREE.MeshStandardMaterial({ map: sh, roughness: 0.6, metalness: 0.3 })); s.position.set(x, 1.1, -7.68); scene.add(s);
    const sg = canvasTex(512, 128, (g) => { g.fillStyle = col; g.fillRect(0, 0, 512, 128); g.fillStyle = '#fff'; g.font = '84px Anton'; g.textAlign = 'center'; g.fillText(name, 256, 102); });
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.4, 0.6), new THREE.MeshBasicMaterial({ map: sg, color: new THREE.Color(lit, lit, lit), fog: false })); sm.position.set(x, 2.75, -7.66); scene.add(sm); };
  shop(-9, 4.2, 'RAJU TEA STALL', '#c4161c', 1.3); shop(-14.5, 4.6, 'NIGHT MEDICALS', '#1c7a4a', 1.6); shop(-4.0, 3.6, 'XEROX · STD', '#1c5aa6', 0.9);
  await put('kenney', 'bench', -6.3, 0.15, -5.6, 0, 0.45); await put('kenney', 'trashcan', -2.6, 0.15, -5.4, 0, 0.5);
}

// ---------- story helpers ----------
const WALKD = SR.CLIPS.walk.duration, STRIDE = c => 1.5 * c.root.scale.x;
function polyAt(P, s) { let acc = 0; for (let i = 0; i < P.length - 1; i++) { const d = P[i].distanceTo(P[i + 1]); if (s <= acc + d || i === P.length - 2) { const k = clamp((s - acc) / Math.max(d, 1e-4)); const dir = P[i + 1].clone().sub(P[i]).setY(0); return { p: vl(P[i], P[i + 1], k), dir: dir.lengthSq() > 1e-6 ? dir.normalize() : V(0, 0, 1) }; } acc += d; } }
const polyLen = P => P.reduce((a, p, i) => (i ? a + p.distanceTo(P[i - 1]) : 0), 0);
function walkAlong(c, P, s, o = {}) { const r = polyAt(P, s); place(c, r.p, o.ry ?? Math.atan2(r.dir.x, r.dir.z)); SR.clipAt(c, 'walk', (s / STRIDE(c)) * WALKD + c.phase); return r; }
const BY = () => BUS.position.y;
// Kamala's way in: kerb → steps → aisle → seat 13 (bus-local)
const KPL = [[4.05, 0.15, -2.45], [4.05, 0.15, -1.5], [4.05, 0.3, -1.08], [4.05, 0.46, -0.85], [4.0, FLOOR, -0.42], [3.2, FLOOR, 0.0], [-3.85, FLOOR, 0.0], [-4.3, FLOOR, -0.62]];
const KP = () => KPL.map(p => BW_(...p)); const KLEN = polyLen(KPL.map(p => V(...p)));
const SEAT13 = () => BW_(-4.36, FLOOR, -0.72), DRIVERHEAD = () => BW_(4.1, FLOOR + 1.15, 0.72);
function kamalaSeat(t, mood = 'stare', lookAt = null) { const c = kamala; place(c, SEAT13(), Math.PI / 2 + BUS.rotation.y); sit(c, t, BY() + FLOOR + 0.445, BY() + FLOOR); headLook(c, lookAt || DRIVERHEAD(), 0.9); face(c, mood); }
// s = metres along the way in; past the end she sits down
function kamalaBoard(t, s, mood = 'calm') { if (s >= KLEN) return kamalaSeat(t, mood); walkAlong(kamala, KP(), s); face(kamala, mood); }
function rameshDrive(t, mood = 'calm', o = {}) { const c = ramesh; place(c, BW_(4.1, FLOOR, 0.72), Math.PI / 2 + BUS.rotation.y); sit(c, t, BY() + FLOOR + 0.505, BY() + FLOOR, { noArms: true, lean: 0.0 });
  const sp = busParts.spin; BUS.updateMatrixWorld(true); for (const [sd, ph] of [['Left', Math.PI + 0.35], ['Right', -0.35]]) { const a = ph; arm(c, sd, sp.localToWorld(V(0.24 * Math.sin(a), 0.03, 0.24 * Math.cos(a)))); }
  if (o.look) headLook(c, o.look, o.k ?? 1); face(c, mood); }
const drive = (x0, t, v = 9) => { busAt(x0 + v * t); nearLamps(BUS.position.clone().add(V(4, 0, 0))); };
const flick = (t, a = 0.25, rate = 7) => { const n = Math.sin(t * rate * 6.1) * Math.sin(t * rate * 2.3 + 1.3); return n > 0.82 ? 1 - a : 1; };
// CCTV cameras inside the bus: 1 = rear corner looking forward (door, driver), 2 = front corner looking back (aisle, seat 13)
const ccCam = new THREE.PerspectiveCamera(70, 4 / 3, 0.03, 600);
const CAMS = { 1: { p: [-4.55, ROOF - 0.16, -0.95], tg: [3.6, 1.15, 0.3], fov: 62 }, 3: { p: [-4.55, ROOF - 0.16, 0.95], tg: [4.05, 1.0, -1.2], fov: 40 }, 2: { p: [4.5, ROOF - 0.16, -0.95], tg: [-4.4, 0.95, -0.3], fov: 62 } };
function aimCC(cam, n, aspect, zoom = 1, tgt = null) { const C = CAMS[n]; cam.position.copy(BW_(...C.p)); cam.up.set(0, 1, 0); cam.lookAt(tgt || BW_(...C.tg)); cam.fov = C.fov / zoom; cam.aspect = aspect; cam.updateProjectionMatrix(); }
// the recorded night: bus at the banyan stop at 2 AM, driver's seat EMPTY, wheel turning on its own
function footage(tf, o = {}) { ramesh.root.visible = false; shankar.root.visible = false; busAt(-3.75); nearLamps(V(0, 0, -3)); busLights(1, 1);
  busParts.door(o.door ?? clamp(tf / 0.8)); if (o.ks != null) kamalaBoard(tf, o.ks, 'calm'); else kamala.root.visible = false; steer(o.steer ?? 0); }
function renderRT(fn, n = 1, zoom = 1, tgt = null) { fn(); ALL.forEach(c => SR.updateLimbs(c)); aimCC(ccCam, n, 4 / 3, zoom, tgt); renderer.setRenderTarget(CCTV_RT); renderer.render(scene, ccCam); renderer.setRenderTarget(null); }
// depot set-up: bus parked, Shankar on his stool, Ramesh standing on the top step of the open door
const R_STEP = () => BW_(4.05, 0.46, -0.92);
function depot(t, o = {}) { ALL.forEach(c => (c.root.visible = false)); busAt(DEP.x, DEP.z); busParts.door(1); busLights(o.lights ?? 1, 0); nearLamps(V(390, 0, 0)); crt.userData.light.intensity = 0.6;
  if (o.shankar !== false) { place(shankar, V(405.5, 0, -4.0), o.shRy ?? -0.4); sit(shankar, t, 0.47, 0, { noArms: !!o.shArms }); face(shankar, o.shMood || 'calm'); }
  if (o.ramesh !== false) { place(ramesh, o.rP || R_STEP(), o.rRy ?? Math.PI); idle(ramesh, t); face(ramesh, o.rMood || 'calm'); } }
const SHK_HEAD = () => headC(shankar), RAM_HEAD = () => headC(ramesh);
// 2D overlays
const S2 = () => WW / 1080;
function cctvOV(cam, clock, extra = '') { return (g, t) => { const S = S2(); g.save(); g.globalAlpha = 0.16; g.fillStyle = '#000'; for (let y = 0; y < HH; y += 4 * S) g.fillRect(0, y, WW, 2 * S); g.globalAlpha = 1;
  g.font = `${46 * S}px InterB`; g.fillStyle = '#e8ffe8'; g.textBaseline = 'top'; g.shadowColor = '#000'; g.shadowBlur = 6 * S; g.fillText(`CAM ${cam}  ·  ROUTE 47`, 60 * S, 120 * S);
  g.fillText(clock, 60 * S, 182 * S); if (Math.floor(t * 2) % 2 === 0) { g.fillStyle = '#ff3030'; g.beginPath(); g.arc(WW - 150 * S, 145 * S, 16 * S, 0, 7); g.fill(); } g.fillStyle = '#e8ffe8'; g.fillText('REC', WW - 120 * S, 120 * S);
  if (extra) g.fillText(extra, WW - 230 * S, 182 * S);
  g.strokeStyle = 'rgba(230,255,230,0.7)'; g.lineWidth = 5 * S; const m = 40 * S, l = 70 * S; for (const [x, y, dx, dy] of [[m, m + 60 * S, 1, 1], [WW - m, m + 60 * S, -1, 1], [m, HH - m - 60 * S, 1, -1], [WW - m, HH - m - 60 * S, -1, -1]]) { g.beginPath(); g.moveTo(x + dx * l, y); g.lineTo(x, y); g.lineTo(x, y + dy * l); g.stroke(); }
  g.restore(); }; }
const hms = (sec) => { const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s = Math.floor(sec) % 60; return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')} AM`; };
function rainOV(g, t) { const S = S2(); g.save(); g.strokeStyle = 'rgba(220,210,190,0.35)'; g.lineWidth = 2 * S; let s = 99; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 160; i++) { const x = r() * WW, y = ((r() * HH + t * 2600 * S * (0.8 + r() * 0.4)) % (HH + 80 * S)) - 40 * S; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 8 * S, y + 46 * S); g.stroke(); } g.restore(); }
function cardOV(text, t0, t1, y = 0.2, size = 92, col = '#f4e6c4') { return (g, t) => { if (t < t0 || t > t1) return; const S = S2(), a = clamp((t - t0) / 0.3) * clamp((t1 - t) / 0.3); g.save(); g.globalAlpha = a; g.font = `${size * S}px Anton`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = 14 * S; g.strokeStyle = 'rgba(0,0,0,0.85)'; g.strokeText(text, WW / 2, HH * y); g.fillStyle = col; g.fillText(text, WW / 2, HH * y); g.restore(); }; }
const both = (...fs) => (g, t) => fs.forEach(f => f && f(g, t));
function sepiaOV(g, t) { rainOV(g, t); const S = S2(); g.save(); g.globalAlpha = 0.07; let s = Math.floor(t * 24) * 7 + 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; g.fillStyle = '#fff'; for (let i = 0; i < 12; i++) g.fillRect(r() * WW, 0, 1.5 * S, HH); g.restore(); }

// ---------- shots ----------
if (!Q.has('cam')) {
const W0 = wt(0, 'the');
// 1 ESTABLISH: crane down over the banyan stop at 2 AM, the bus's lights far down the road; title
shot(0, (t) => { const u = eio(t / W0); busAt(lerp(-75, -40, t / W0)); nearLamps(V(0, 0, -4)); place(kamala, STOP, 0.1); idle(kamala, t); face(kamala, 'calm');
  look(V(lerp(14, 10, u), lerp(11, 4.2, u), lerp(10, 9, u)), V(lerp(-4, -3, u), lerp(1.5, 1.6, u), -5), 46); dof(14, 0.004); shadowR = 30;
  OV = both(cardOV('THE LAST PASSENGER', 0.0, W0 + 0.3, 0.13, 104, '#f4ead2'), cardOV('ON THE NIGHT BUS', 0.15, W0 + 0.3, 0.19, 84, '#ffb22e')); });
// 2 the bus pulls in, the door folds open, she steps forward (low angle from the kerb)
shot(W0, (t) => { const u = (t - W0) / (L(1) - W0); busAt(lerp(-20, -3.75, eio(clamp(u / 0.6)))); nearLamps(V(0, 0, -4)); busParts.door(u01(u, 0.62, 0.85)); busLights(1, 1);
  const s = Math.max(0, (u - 0.75)) * 2.2; if (s > 0) walkAlong(kamala, KP(), s); else { place(kamala, STOP, 0.0); idle(kamala, t); } face(kamala, 'calm');
  look(V(5.6, 0.6, -4.3), V(lerp(-1.0, 0.2, eio(u)), 1.3, -3.3), 46); dof(5.2, 0.006); });
// 3 inside, from the front: she sits in the last row and stares. "she never got off."
shot(L(1), (t) => { const u = u01(t, L(1), L(2)); drive(80, t - L(1)); kamalaSeat(t, 'stare', BW_(3, 1.5, 0.1)); busLights(flick(t, 0.35), 1); rameshDrive(t);
  look(BW_(lerp(3.0, 0.6, eio(u)), 1.62, 0.12), BW_(-4.4, 1.42, -0.55), 34); dof(BW_(lerp(3.0, 0.6, eio(u)), 1.62, 0.12).distanceTo(SEAT13()), 0.012); });
// 4 Ramesh at the wheel, seen through the windscreen from the bonnet; ROUTE 47 board above
shot(L(2), (t) => { const u = u01(t, L(2), L(3)); drive(150, t - L(2)); rameshDrive(t, 'calm'); steer(Math.sin(t * 0.8) * 0.12);
  look(BW_(lerp(7.2, 6.3, eio(u)), lerp(2.1, 1.85, u), 0.55), BW_(4.2, lerp(1.65, 1.6, u), 0.7), 34); dof(BW_(6.7, 2, 0.55).distanceTo(BW_(4.2, 1.6, 0.7)), 0.01); });
// 5 "Same road." POV over the wheel down the lit road
shot(L(3), (t) => { drive(260, t - L(3), 11); rameshDrive(t, 'calm'); steer(Math.sin(t * 1.1) * 0.1); const u = u01(t, L(3), wt(3, 'same', 1));
  look(BW_(3.45 + u * 0.1, 2.0, 1.0), BW_(20, 0.6, 0.2), 50); });
// 6 "Same stops." an empty stop sign whips past (static camera, bus rushes by)
shot(wt(3, 'same', 1), (t) => { const u = u01(t, wt(3, 'same', 1), wt(3, 'same', 2)); busAt(lerp(-222, -186, u)); nearLamps(V(-198, 0, -4)); rameshDrive(t);
  look(V(-195.2, 1.25, -6.6), V(lerp(-199.5, -199, u), 1.5, -3.2), 44); });
// 7 "Same empty seats." slow track along the empty rows, tubes flicker
shot(wt(3, 'same', 2), (t) => { const u = u01(t, wt(3, 'same', 2), L(4)); drive(330, t - wt(3, 'same', 2)); busLights(flick(t + 3, 0.4), 1);
  look(BW_(lerp(2.6, 1.6, u), 1.7, -0.05), BW_(lerp(-2.5, -3.5, u), 0.9, 0.55), 44); });
// 8 "At the old banyan tree stop, she was always waiting." wide, slow push
shot(L(4), (t) => { const u = eio(u01(t, L(4), L(5))); busAt(-300); nearLamps(V(0, 0, -4)); place(kamala, STOP, 0.15); idle(kamala, t); face(kamala, 'calm');
  look(V(lerp(9.5, 6.5, u), lerp(1.8, 1.5, u), lerp(7.5, 4.5, u)), V(lerp(2.5, 1.2, u), lerp(3.2, 2.0, u), -6), 44); dof(lerp(13, 9.5, u), 0.004); shadowR = 25; });
// 9 tilt up her white saree and red shawl, headlights washing over her
shot(L(5), (t) => { const u = eio(u01(t, L(5), L(6))); busAt(-12 + u * 2); busLights(1, 1); nearLamps(V(0, 0, -4)); place(kamala, STOP, 0.15); idle(kamala, t); face(kamala, 'calm');
  const h = headC(kamala); look(STOP.clone().add(V(0.55, lerp(0.45, 0.95, u), 1.75)), vl(STOP.clone().add(V(0, 0.25, 0)), h, u), 32); dof(1.8, 0.012); });
// 10 "She never said a word." close on her face
shot(L(6), (t) => { const u = u01(t, L(6), L(7)); busAt(-3.75); busParts.door(1); nearLamps(V(0, 0, -4)); place(kamala, STOP, 0.15); idle(kamala, t); face(kamala, 'calm');
  const h = headC(kamala); look(h.clone().add(V(0.12, -0.05, lerp(1.25, 0.95, u))), h.clone().add(V(0, -0.04, 0)), 30); dof(lerp(1.25, 0.95, u), 0.02); });
// 11 she climbs in slowly (outside, by the door)
const T11 = wt(7, 'held');
shot(L(7), (t) => { const u = u01(t, L(7), T11); busAt(-3.75); busParts.door(1); nearLamps(V(0, 0, -4)); kamalaBoard(t, lerp(0.2, polyLen(KP().slice(0, 5)), u), 'calm');
  rameshDrive(t, 'calm', { look: headC(kamala), k: 0.7 }); look(V(2.3, 1.05, -5.6), BW_(4.05, lerp(0.75, 1.35, u), -1.0), 42); dof(3.4, 0.006); });
// 12 OTS from behind Ramesh: she holds out an old faded ticket
const TKT = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.065), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.9, map: canvasTex(400, 260, (g) => { g.fillStyle = '#e6d49a'; g.fillRect(0, 0, 400, 260); let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(120,90,40,${r() * 0.12})`; g.fillRect(r() * 400, r() * 260, 3, 3); }
  g.strokeStyle = '#7a5a2a'; g.setLineDash([8, 6]); g.lineWidth = 4; g.strokeRect(12, 12, 376, 236); g.setLineDash([]); g.fillStyle = '#5a3a1a'; g.font = '30px InterB'; g.textAlign = 'center'; g.fillText('CITY TRANSPORT · NIGHT SERVICE', 200, 56);
  g.fillStyle = '#7a1a14'; g.font = '82px Anton'; g.fillText('ROUTE 47', 200, 146); g.fillStyle = '#2a1a0c'; g.font = '66px Anton'; g.fillText('SEAT 13', 200, 226); }) }));
scene.add(TKT); TKT.visible = false;
function holdTicket(t, k = 1) { const c = kamala, tgt = DRIVERHEAD().add(V(-0.05, -0.35, -0.25)); const sh = SR.wp(c.bone('RightArm')); const P = vl(Lw(c, -0.15, 0.95, 0.3), sh.clone().add(tgt.clone().sub(sh).normalize().multiplyScalar(0.42)), k);
  arm(c, 'Right', P.clone().add(hand(t, 0.4))); c.root.updateMatrixWorld(true); const hp = SR.wp(c.bone('RightHand')); TKT.visible = true; TKT.position.copy(hp).add(V(0, 0.05, 0)); TKT.lookAt(DRIVERHEAD()); return hp; }
const KTOP = () => BW_(4.0, FLOOR, -0.42);
shot(T11, (t) => { const u = u01(t, T11, wt(7, 'and', 0)); busAt(-3.75); busParts.door(1); nearLamps(V(0, 0, -4)); place(kamala, KTOP(), 0.15); idle(kamala, t); holdTicket(t, eio(u * 1.6)); face(kamala, 'calm');
  rameshDrive(t, 'calm', { look: headC(kamala), k: 0.85 }); look(BW_(3.5, 2.0, 1.05), BW_(4.0, 1.25, -0.45), 40); dof(BW_(3.5, 2.0, 1.05).distanceTo(BW_(4.0, 1.3, -0.45)), 0.012); });
// 13 "...and smiled at him." from Ramesh's eyes
shot(wt(7, 'and', 0), (t) => { const u = u01(t, wt(7, 'and', 0), L(8)); busAt(-3.75); busParts.door(1); nearLamps(V(0, 0, -4)); place(kamala, KTOP(), 0.1); idle(kamala, t); holdTicket(t); headLook(kamala, DRIVERHEAD(), 0.8); face(kamala, u > 0.25 ? 'soft' : 'calm');
  const h = headC(kamala); look(DRIVERHEAD().lerp(h, lerp(0.15, 0.3, u)), h, 34); dof(DRIVERHEAD().distanceTo(h) * 0.8, 0.02); });
// 14 the ticket: ROUTE 47 · SEAT 13
shot(L(8), (t) => { const u = u01(t, L(8), L(9)); busAt(-3.75); busParts.door(1); nearLamps(V(0, 0, -4)); place(kamala, KTOP(), 0.1); idle(kamala, t); holdTicket(t); face(kamala, 'soft'); rameshDrive(t, 'calm', { look: headC(kamala) });
  const n = V(0, 0, 1).applyQuaternion(TKT.quaternion); look(TKT.position.clone().addScaledVector(n, lerp(0.34, 0.22, eio(u))).add(V(0, 0.02, 0)), TKT.position, 30); dof(lerp(0.34, 0.22, eio(u)), 0.03); });
// 15 she walks down the aisle and sits in the last row, by the window
shot(L(9), (t) => { const u = u01(t, L(9), L(10)); drive(-3.75, Math.max(0, t - L(9) - 0.8) * 0.6, 4); const s0 = polyLen(KP().slice(0, 5)); kamalaBoard(t, lerp(s0, KLEN + 0.01, clamp(u * 1.12)), 'calm'); rameshDrive(t);
  look(BW_(3.35, 1.78, 0.32), BW_(lerp(0.5, -3.8, eio(u)), 1.15, -0.25), 40); dof(4, 0.004); });
// 16 outside, tracking the moving bus: she sits by the window but never looks out
shot(L(10), (t) => { const u = u01(t, L(10), L(11)); drive(420, t - L(10)); kamalaSeat(t, 'stare'); rameshDrive(t);
  look(BW_(lerp(-5.0, -3.6, u), 1.75, -4.3), BW_(-4.3, 1.55, -1.0), 36); dof(3.4, 0.006); });
// 17 "She only looked at him." long lens down the aisle from the driver
shot(L(11), (t) => { const u = u01(t, L(11), L(12)); drive(520, t - L(11)); kamalaSeat(t, 'stare', DRIVERHEAD()); busLights(flick(t, 0.3, 4), 1);
  const P = BW_(3.7, 1.6, 0.42), H = headC(kamala); look(P.clone().lerp(H, 0.12 * eio(u)), H, lerp(18, 13, u)); dof(P.distanceTo(H), 0.006); });
// 18 the depot, 3:30: the bus pulls in under the clock
const T18 = wt(12, 'seat');
shot(L(12), (t) => { const u = u01(t, L(12), T18); depot(t, { ramesh: false, shankar: false }); busAt(lerp(388, 400, eio(clamp(u * 1.15))), 0); busParts.door(0); busLights(1, 1 - u * 0.6);
  look(V(395.5, 1.4, -13.5), V(lerp(394, 400, u), 2.2, -3), 46); shadowR = 20; }, { look: 'depot' });
// 19 "seat thirteen was always empty." push in on the plate
shot(T18, (t) => { const u = u01(t, T18, L(13)); depot(t, { ramesh: false, shankar: false }); busParts.door(0); busLights(flick(t, 0.3), 0);
  look(BW_(lerp(-3.6, -3.9, eio(u)), 1.75, 0.15), BW_(-4.5, lerp(1.35, 1.75, u), -0.85), 46); dof(BW_(-2.8, 2.05, 0.15).distanceTo(BW_(-4.45, 1.4, -0.8)), 0.01); }, { look: 'depot' });
// 20-22 "No stop. No open door. No footsteps."
shot(L(13), (t) => { const u = u01(t, L(13), wt(13, 'no', 1)); busAt(lerp(-130, -90, u)); nearLamps(V(-112, 0, -4)); rameshDrive(t); look(V(-111, 0.35, -4.7), V(-111, 1.4, -1.0), 56); });
shot(wt(13, 'no', 1), (t) => { drive(600, t - wt(13, 'no', 1)); rameshDrive(t); busParts.door(0); look(BW_(2.3, 1.5, -4.4), BW_(4.05, 1.25, -1.2), 34); dof(3.6, 0.006); });
shot(wt(13, 'no', 2), (t) => { const u = u01(t, wt(13, 'no', 2), L(14)); drive(680, t - wt(13, 'no', 2)); busLights(flick(t, 0.4), 1); look(BW_(lerp(1.8, 1.4, u), FLOOR + 0.14, 0.0), BW_(-4, FLOOR + 0.6, 0.0), 52); dof(2.5, 0.006); });
// 23 "She was just gone." Ramesh turns from the wheel to look back
shot(L(14), (t) => { const u = u01(t, L(14), L(15)); depot(t, { ramesh: false, shankar: false }); busParts.door(0); busLights(0.9, 0); rameshDrive(t, u > 0.25 ? 'wide' : 'calm', { look: BW_(-4.4, 1.3, -0.7), k: eio(u * 2.5) });
  look(BW_(4.72, 1.8, -0.15), headC(ramesh), lerp(36, 31, u)); dof(BW_(4.72, 1.8, -0.15).distanceTo(headC(ramesh)), 0.012); }, { look: 'depot' });
// 24 One night: Ramesh at the bus door talks to Shankar, the old depot guard
const T24 = wt(15, 'to', 0);
shot(L(15), (t) => { const u = u01(t, L(15), T24); renderRT(() => footage(0, { door: 0 })); depot(t, { rMood: talking(15, t) ? 'talk' : 'calm', shMood: 'listen' }); crt.userData.scr.uniforms.on.value = 0;
  if (u > 0.5) { const hp = BW_(4.6, ROOF - 0.1, -0.95); arm(ramesh, 'Right', SR.wp(ramesh.bone('RightArm')).add(hp.clone().sub(SR.wp(ramesh.bone('RightArm'))).normalize().multiplyScalar(0.5))); }
  headLook(shankar, RAM_HEAD(), 0.8); headLook(ramesh, SHK_HEAD(), 0.7);
  look(V(lerp(409.4, 408.6, u), 1.9, lerp(-8.4, -7.8, u)), V(404.9, 1.05, -2.6), 40); dof(6.4, 0.005); }, { look: 'depot' });
// 25 "to check the bus camera." the dome camera, red light blinking
shot(T24, (t) => { const u = u01(t, T24, L(16)); depot(t); busLights(1, 0); busParts.led.material.color.setRGB(Math.floor(t * 2.5) % 2 ? 3 : 0.3, 0.1, 0.1);
  look(BW_(3.95, lerp(2.0, 2.1, u), -0.45), BW_(4.6, ROOF - 0.08, -0.95), lerp(38, 30, u)); dof(BW_(3.95, 2.05, -0.45).distanceTo(BW_(4.6, ROOF - 0.08, -0.95)), 0.02); }, { look: 'depot' });
// 26 "Shankar played the footage." static → picture
shot(L(16), (t) => { const u = u01(t, L(16), L(17)); renderRT(() => footage(0, { door: 0 })); depot(t, { shArms: true }); crt.userData.scr.uniforms.on.value = u01(u, 0.45, 0.6); crt.userData.scr.uniforms.time.value = t;
  arm(shankar, 'Right', V(405.62, 0.86, -3.08).add(V(0, -0.04 * Math.max(0, Math.sin(u * 9)), 0))); arm(shankar, 'Left', V(405.1, 0.72, -3.55)); headLook(shankar, V(405.75, 0.9, -3.25), 1);
  look(V(406.55, 1.2, -4.25), V(405.65, 0.86, -3.25), 40); dof(1.35, 0.015); }, { look: 'depot' });
// 27 CCTV CAM 1 full frame: 2 AM, the doors open at the banyan tree
shot(L(17), (t) => { const tf = t - L(17); footage(tf, { ks: Math.max(0, tf - 1.2) * 0.9, steer: 0 }); look(BW_(...CAMS[3].p), BW_(3.9, 1.0, -1.0), 34); OV = cctvOV(1, hms(2 * 3600 + 7 + tf)); }, { look: 'cctv' });
// 28 CCTV CAM 2: she walks down the aisle and sits in seat 13 (fast-forward)
const T28 = wt(18, 'exactly');
shot(L(18), (t) => { const tf = t - L(18); const s = polyLen(KP().slice(0, 5)) + tf * 2.6; footage(12 + tf, { door: 1, ks: s }); look(BW_(...CAMS[2].p), BW_(-4.2, 0.85, -0.35), 64); OV = cctvOV(2, hms(2 * 3600 + 19 + tf * 4), '▶▶ ×4'); }, { look: 'cctv' });
// 29 "...exactly as Ramesh remembered." Ramesh nods at the screen
shot(T28, (t) => { const u = u01(t, T28, L(19)); renderRT(() => footage(30, { door: 0, ks: 99 }), 2); depot(t, { rMood: 'smug' }); SR.clipAt(ramesh, 'agree', u * 2.2); headLook(ramesh, V(405.75, 0.9, -3.25), 0.5);
  look(V(lerp(404.9, 405.1, u), 1.32, -3.0), RAM_HEAD().add(V(0, -0.05, 0)), 34); dof(V(405, 1.32, -3).distanceTo(RAM_HEAD()), 0.012); }, { look: 'depot' });
// 30 Shankar slowly turns the screen toward him
const CRT_TURN = Math.atan2(404.05 - 405.75, -0.92 + 3.25) - Math.PI;
shot(L(19), (t) => { const u = u01(t, L(19), L(20)); renderRT(() => footage(50, { door: 0, ks: 99, steer: Math.sin(t * 1.6) * 0.9 }), 1); depot(t, { shArms: true, shMood: 'pale', rMood: 'calm' }); kamala.root.visible = false;
  crt.rotation.y = lerp(0, CRT_TURN, eio(u01(u, 0.15, 0.95))); crt.updateMatrixWorld(true); for (const [sd, x] of [['Left', -0.24], ['Right', 0.24]]) arm(shankar, sd, crt.localToWorld(V(x, 0.2, 0)).add(hand(t * 3, 0.3)));
  headLook(shankar, RAM_HEAD(), 0.6); headLook(ramesh, crt.position.clone().add(V(0, 0.9, 0)), 0.5);
  look(V(407.6, 1.45, -5.6), V(405.1, 1.0, -2.9), 40); dof(3.4, 0.006); }, { look: 'depot' });
// 31 his hands were shaking
shot(L(20), (t) => { const u = u01(t, L(20), L(21)); renderRT(() => footage(50, { door: 0, ks: 99, steer: Math.sin(t * 1.6) * 0.9 }), 1); depot(t, { shArms: true, shMood: 'pale' }); crt.rotation.y = CRT_TURN; crt.updateMatrixWorld(true);
  for (const [sd, x] of [['Left', 0.13], ['Right', -0.13]]) arm(shankar, sd, Lw(shankar, x, 1.0, 0.42).add(V(Math.sin(t * 47 + x * 9) * 0.014, Math.sin(t * 53 + x * 5) * 0.012, Math.sin(t * 41) * 0.012)));
  headLook(shankar, RAM_HEAD(), 0.5); const c0 = Lw(shankar, 0, 1.05, 0.3); const cp = Lw(shankar, -0.35, 1.25, 1.25); look(cp, c0, lerp(40, 34, u)); dof(cp.distanceTo(c0), 0.016); }, { look: 'depot' });
// 32 CCTV: the driver's seat was empty (slow digital zoom)
shot(L(21), (t) => { const u = u01(t, L(21), L(22)); drive(800, t - L(21)); footage(0, { door: 0 }); kamalaSeat(t, 'stare'); busAt(800 + 9 * (t - L(21))); kamalaSeat(t, 'stare'); steer(Math.sin(t * 1.4) * 0.8);
  look(BW_(...CAMS[1].p), BW_(4.1, 1.2, 0.6), lerp(50, 22, eio(u))); OV = cctvOV(1, hms(2 * 3600 + 14 * 60 + 33 + (t - L(21)))); }, { look: 'cctv' });
// 33 CCTV: the steering wheel turning on its own
shot(L(22), (t) => { const u = u01(t, L(22), L(23)); busAt(830 + 9 * (t - L(22))); nearLamps(BUS.position); kamalaSeat(t, 'stare'); steer(Math.sin((t - L(22)) * 2.1) * 1.4);
  look(BW_(...CAMS[1].p), BW_(4.45, FLOOR + 0.98, 0.72), lerp(11, 8, u)); OV = cctvOV(1, hms(2 * 3600 + 14 * 60 + 41 + (t - L(22))), 'ZOOM ×4'); }, { look: 'cctv' });
// 34 "Sir... who are you talking to?" Shankar, pale, whispering
shot(L(23), (t) => { const u = u01(t, L(23), L(24)); renderRT(() => footage(60, { door: 0, ks: 99, steer: Math.sin(t * 2) * 1.2 }), 1); depot(t, { shArms: false, shMood: talking(23, t) ? 'palet' : 'pale', shRy: -0.55 }); crt.rotation.y = CRT_TURN;
  headLook(shankar, RAM_HEAD().add(V(0.35, 0, 0.2)), 0.9); const H = SHK_HEAD(); const P = RAM_HEAD().add(V(0.25, -0.12, -0.35)); look(vl(P, H, 0.1 + 0.15 * u), H, 32); dof(P.distanceTo(H) * 0.85, 0.014); }, { look: 'depot' });
// 35 "Nobody has driven Route 47 since the accident." slow push on Ramesh
shot(L(24), (t) => { const u = u01(t, L(24), L(25)); depot(t, { rMood: u > 0.35 ? 'shock' : 'wide', shMood: 'pale' }); crt.rotation.y = CRT_TURN; renderRT(() => footage(60, { door: 0, ks: 99 }), 1); depot(t, { rMood: u > 0.35 ? 'shock' : 'wide', shMood: 'pale' }); crt.rotation.y = CRT_TURN;
  headLook(ramesh, SHK_HEAD(), 0.6); const H = RAM_HEAD(); look(H.clone().add(V(lerp(0.9, 0.55, eio(u)), -0.1, lerp(-1.8, -1.1, eio(u)))), H.clone().add(V(0, -0.04, 0)), 32); dof(lerp(2.0, 1.25, eio(u)), 0.014); }, { look: 'depot' });
// 36 FLASHBACK, December 1994: the bus on the river bridge in the rain
const T36 = wt(25, 'the');
shot(L(25), (t) => { const u = u01(t, L(25), T36); busAt(lerp(-770, -742, u)); nearLamps(V(-700, 0, 0)); rameshDrive(t, 'calm'); busLights(1, 1);
  look(V(-716, 1.2, -16), V(lerp(-748, -740, u), 1.4, -2), 44); OV = both(sepiaOV, cardOV('DECEMBER 1994', L(25), T36 + 0.5, 0.15, 112)); shadowR = 30; }, { look: 'sepia' });
// 37 the bus swerves, breaks through the railing and falls into the river
const RAILX = -712;
shot(T36, (t) => { const u = u01(t, T36, L(26)); const x = lerp(-738, -706, clamp(u / 0.55)), z = LANE - 2.8 * eio(u01(u, 0.2, 0.55)); const fall = u01(u, 0.5, 1);
  busAt(x, z, 0.35 * eio(u01(u, 0.2, 0.5))); BUS.position.x += fall * 3.2; BUS.position.z -= fall * 4.5; BUS.position.y = -Math.pow(fall, 1.6) * 6.5; BUS.rotation.x = -fall * 1.1; BUS.rotation.z = -fall * 0.25; BUS.updateMatrixWorld(true);
  BRIDGE.rail.forEach(p => { const hit = u > 0.48 && Math.abs(p.position.x - RAILX) < 4; p.visible = !hit; }); BRIDGE.top.visible = u < 0.48; nearLamps(V(-700, 0, 0)); rameshDrive(t, u > 0.3 ? 'shout' : 'wide'); busLights(1, 1);
  look(V(-694, -3.6, -26), V(lerp(-716, -706, u), lerp(0.8, -2.5, eio(fall)), -4), 46); OV = sepiaOV; shadowR = 30; }, { look: 'sepia' });
// 38 "The driver died." the river swallows the bus; the route board glows under the water
const T38 = wt(26, 'his');
shot(L(26), (t) => { const u = u01(t, L(26), T38); busAt(-702, -11); BUS.position.y = -6.6 - u * 0.5; BUS.rotation.set(-1.0, 0.3, -0.2); BUS.updateMatrixWorld(true); BRIDGE.rail.forEach(p => (p.visible = Math.abs(p.position.x - RAILX) >= 4)); BRIDGE.top.visible = false; nearLamps(V(-700, 0, 0)); busLights(lerp(0.8, 0.1, u), lerp(0.6, 0, u));
  look(V(-694, -3.2, -24), V(-702, -5.6, -11), lerp(40, 32, u)); OV = sepiaOV; }, { look: 'sepia' });
// 39 "His name was Ramesh." back in the depot: dolly-zoom on his face
shot(T38, (t) => { const u = eio(u01(t, T38, L(27))); renderRT(() => footage(60, { door: 0, ks: 99 }), 1); depot(t, { rMood: 'pale', shMood: 'pale' }); crt.rotation.y = CRT_TURN; const H = RAM_HEAD(), dz = lerp(1.3, 2.7, u), fov = 2 * Math.atan(0.2 / dz) * 180 / Math.PI;
  look(H.clone().add(V(0.05, -0.04, -dz)), H.clone().add(V(0, -0.04, 0)), fov, -0.07 * u); dof(dz, 0.015); }, { look: 'depot' });
// 40 he looks down at his hands
const lookHands = (c, t, k = 1) => { const F = FWD(c), R = LEFT(c), sh = SR.wp(c.bone('Spine2')); for (const [sd, x] of [['Left', 0.09], ['Right', -0.09]]) arm(c, sd, vl(sh.clone().addScaledVector(F, 0.15).add(V(0, -0.35, 0)).addScaledVector(R, x * 2), sh.clone().addScaledVector(F, 0.34).add(V(0, -0.12, 0)).addScaledVector(R, x), k).add(hand(t * 2, 0.3)), R.clone().multiplyScalar(sd === 'Left' ? 1 : -1).add(V(0, -1, 0))); headTurn(c, 0, 0.55 * k); };
shot(L(27), (t) => { const u = u01(t, L(27), L(28)); depot(t, { rMood: 'pale', shankar: false }); lookHands(ramesh, t, eio(u * 1.5)); const H = RAM_HEAD();
  look(H.clone().add(V(0.35, -0.05, -1.35)), H.clone().add(V(0, -0.35, 0)), 38); dof(1.4, 0.012); }, { look: 'depot' });
// 41 the old silver watch, stopped at 2:47
shot(L(28), (t) => { const u = u01(t, L(28), L(29)); depot(t, { rMood: 'pale', shankar: false }); lookHands(ramesh, 0, 1); ramesh.root.updateMatrixWorld(true);
  const D = ramesh.watchDial, P = D.getWorldPosition(V(0, 0, 0)), n = V(0, 0, 1).transformDirection(D.matrixWorld), up = V(0, 1, 0).transformDirection(D.matrixWorld); const d = lerp(0.2, 0.12, eio(u));
  camera.up.copy(up); camera.position.copy(P).addScaledVector(n, d); camera.lookAt(P); camera.fov = 30; camera.aspect = WW / HH; camera.updateProjectionMatrix(); focus = P.clone(); dof(d, 0.03); }, { look: 'depot' });
// 42 he turns around: the old woman is standing behind him
const KBEHIND = () => BW_(3.55, FLOOR, 0.3);
const flat = v => v.setY(0).normalize();
// camera on head A's face, seen from the side of B (A looks at B), d metres out, a little off-axis
const cuOf = (A, B, d = 1.1, side = 0.35, up = 0.03) => { const f = flat(B.clone().sub(A)), p = V(-f.z, 0, f.x); return A.clone().addScaledVector(f, d).addScaledVector(p, side * d).add(V(0, up, 0)); };
const otsOf = (A, B, back = 0.95, side = 0.5, up = 0.22) => { const f = flat(A.clone().sub(B)), p = V(-f.z, 0, f.x); return B.clone().addScaledVector(f, -back).addScaledVector(p, side).add(V(0, up, 0)); };
function reunion(t, o = {}) { depot(t, { rRy: o.rRy ?? yawTo(R_STEP(), KBEHIND()), rMood: o.rMood || 'wide', shankar: false }); const KP0 = vl(KBEHIND(), BW_(4.05, FLOOR, -0.92), o.near || 0); place(kamala, KP0, yawTo(KP0, R_STEP())); idle(kamala, t); face(kamala, o.kMood || 'sad');
  if (o.look !== false) { headLook(kamala, RAM_HEAD(), 0.8); headLook(ramesh, headC(kamala), 0.8); } }
const T42 = wt(29, 'the', 0);
shot(L(29), (t) => { const u = u01(t, L(29), T42 + 0.5); reunion(t, { rRy: lerp(Math.PI, yawTo(R_STEP(), KBEHIND()), eio(u01(u, 0.1, 0.8))), rMood: u > 0.8 ? 'wide' : 'pale', look: false }); kamala.root.visible = u > 0.5;
  look(R_STEP().add(V(0.75, 1.15, -2.6)), R_STEP().add(V(-0.25, 1.05, 0.6)), 40); dof(2.8, 0.008); }, { look: 'depot' });
shot(T42 + 0.5, (t) => { const u = u01(t, T42 + 0.5, L(30)); reunion(t); const H = headC(kamala), P = otsOf(H, RAM_HEAD()); look(P.lerp(H, 0.1 * u), H, 34); dof(P.distanceTo(H), 0.014); }, { look: 'warm' });
// 43 her eyes were full of tears
shot(L(30), (t) => { const u = u01(t, L(30), L(31)); reunion(t, { kMood: 'tears' }); const H = headC(kamala); look(cuOf(H, RAM_HEAD(), lerp(1.1, 0.92, eio(u)), -0.5), H.clone().add(V(0, -0.02, 0)), 30); dof(lerp(1.2, 1.02, eio(u)), 0.02); }, { look: 'warm' });
// 44 "I'm Kamala," she said softly.
const T44 = wt(31, 'your');
shot(L(31), (t) => { reunion(t, { kMood: talking(31, t) ? 'tearst' : 'tearsmile' }); const H = headC(kamala); look(cuOf(H, RAM_HEAD(), 1.3, -0.4), H.clone().add(V(0, -0.04, 0)), 32); dof(1.35, 0.016); }, { look: 'warm' });
// 45 "Your wife." Ramesh understands
shot(T44, (t) => { const u = u01(t, T44, L(32)); reunion(t, { rMood: u > 0.4 ? 'sad' : 'wide', kMood: 'tearsmile' }); const H = RAM_HEAD(); look(cuOf(H, headC(kamala), lerp(1.3, 1.1, u), 0.35), H.clone().add(V(0, -0.03, 0)), 32); dof(1.2, 0.016); }, { look: 'warm' });
// 46 "I've ridden this bus every night for thirty years" two-shot, slow arc
const T46 = wt(32, 'so');
shot(L(32), (t) => { const u = eio(u01(t, L(32), T46)); reunion(t, { rMood: 'sad', kMood: talking(32, t) ? 'tearst' : 'tearsmile' }); const A = RAM_HEAD(), B = headC(kamala), M = A.clone().lerp(B, 0.5), f = flat(B.clone().sub(A)), p = V(-f.z, 0, f.x);
  const a = lerp(0.6, 0.95, u), P = M.clone().addScaledVector(p, Math.cos(a) * 2.2).addScaledVector(f, Math.sin(a) * 2.2).add(V(0, 0.1, 0)); look(P, M.clone().add(V(0, -0.2, 0)), 48); dof(2.2, 0.008); }, { look: 'warm' });
// 47 "so you wouldn't have to drive alone."
shot(T46, (t) => { const u = u01(t, T46, L(33)); reunion(t, { rMood: 'sad', kMood: talking(32, t) ? 'tearst' : 'tearsmile' }); const H = headC(kamala), P = otsOf(H, RAM_HEAD()); look(P.lerp(H, 0.15 + 0.1 * u), H, 32); dof(P.distanceTo(H), 0.016); }, { look: 'warm' });
// 48 she takes his hand
const takeHand = (t, k) => { const A = SR.wp(ramesh.bone('Spine1')), B = SR.wp(kamala.bone('Spine1')), M = A.clone().lerp(B, 0.5).add(V(0, -0.1, 0)); arm(kamala, 'Right', vl(Lw(kamala, -0.2, 0.9, 0.2), M.clone().add(V(0, 0.02, 0)), k)); arm(ramesh, 'Left', vl(Lw(ramesh, 0.25, 0.85, 0.15), M, Math.min(1, k * 1.3))); return M; };
shot(L(33), (t) => { const u = u01(t, L(33), L(34)); reunion(t, { rMood: 'sad', kMood: 'tearsmile', near: 0.55 * eio(u * 2) }); const M = takeHand(t, eio(u01(u, 0.25, 0.85))); const f = flat(headC(kamala).sub(RAM_HEAD())), p = V(-f.z, 0, f.x);
  const P = M.clone().add(V(-0.85, 0.12, 0.12)); look(P, M, 38); dof(P.distanceTo(M), 0.02); }, { look: 'warm' });
// 49 "Ramesh... it's time to rest."
shot(L(34), (t) => { const u = u01(t, L(34), L(35)); reunion(t, { rMood: 'sad', kMood: talking(34, t) ? 'softt' : 'soft', near: 0 }); const H = headC(kamala), d = lerp(1.35, 1.2, u); look(cuOf(H, RAM_HEAD(), d, -0.4), H.clone().add(V(0, -0.03, 0)), 32); dof(d, 0.016); }, { look: 'warm' });
// 50 for the first time in thirty years, Ramesh got off the bus (low angle at the step)
const T50 = wt(35, 'ramesh');
const RPATH = () => [R_STEP(), BW_(4.05, 0.3, -1.12), BW_(4.05, 0.0, -1.6), BW_(4.2, 0.0, -3.4), BW_(4.6, 0.0, -9.0)];
const KPATH = () => [KBEHIND(), BW_(3.9, FLOOR, -0.4), BW_(3.9, 0.46, -0.85), BW_(3.9, 0.3, -1.12), BW_(3.75, 0.0, -1.7), BW_(3.75, 0.0, -3.5), BW_(4.0, 0.0, -9.1)];
function walkOff(t, s) { depot(t, { ramesh: false, shankar: false }); walkAlong(ramesh, RPATH(), s); walkAlong(kamala, KPATH(), Math.max(0, s - 0.15)); face(ramesh, 'soft'); face(kamala, 'soft');
  const A = SR.wp(ramesh.bone('Hips')), B = SR.wp(kamala.bone('Hips')), M = A.clone().lerp(B, 0.5).add(V(0, 0.08, 0)); arm(ramesh, 'Left', M.clone()); arm(kamala, 'Right', M.clone()); }
shot(L(35), (t) => { const u = u01(t, L(35), T50 + 0.6); walkOff(t, lerp(0, 1.0, u)); const F = BW_(4.05, 0.0, -1.5);
  look(F.clone().add(V(0.9, 0.22, -1.1)), BW_(4.05, 0.32, -1.1), 46); dof(1.5, 0.01); }, { look: 'warm' });
shot(T50 + 0.6, (t) => { const u = u01(t, T50 + 0.6, L(36)); walkOff(t, lerp(1.0, 5.5, u)); U.uFade.value = 0;
  const M = headC(ramesh).lerp(headC(kamala), 0.5); const P = BW_(lerp(3.0, 3.2, u), lerp(2.05, 2.2, u), 0.55); look(P, M.clone().add(V(0, -0.3, 0)), 40); dof(P.distanceTo(M), 0.006); }, { look: 'warm' });
// 51 "And the lights of Route 47 went dark forever."
shot(L(36), (t) => { const u = u01(t, L(36), DUR); depot(t, { ramesh: false, shankar: false }); busParts.door(1); const k = u < 0.35 ? flick(t, 0.8, 9) : clamp(1 - (u - 0.35) / 0.12); busLights(k, 0);
  window.__bulb.intensity = 10 * clamp(1 - (u - 0.5) / 0.15); look(V(lerp(411, 412, u), lerp(1.8, 2.3, u), lerp(-10.5, -11.5, u)), V(401, 1.4, 0), 42); U.uFade.value = clamp((u - 0.68) / 0.22); shadowR = 20; }, { look: 'depot' });
}

// ---------- TEST shots (?cam=...) ----------
if (Q.has('cam')) { const k = Q.get('cam');
  shot(0, (t) => {
    if (k === 'ext') { busAt(-8); place(kamala, STOP, 0); idle(kamala, t); face(kamala, 'calm'); nearLamps(V(0, 0, 0)); look(V(9, 3.5, 9), V(-2, 1.4, -3), 40); }
    if (k === 'int') { busAt(0); sit(kamala, t, BW_(-4.45, FLOOR + 0.42, -0.72).y, FLOOR, {}); place(kamala, BW_(-4.4, 0, -0.75), Math.PI / 2); sit(kamala, t, FLOOR + 0.45, FLOOR); face(kamala, 'stare');
      place(ramesh, BW_(4.0, FLOOR, 0.72), Math.PI / 2); sit(ramesh, t, FLOOR + 0.5, FLOOR); face(ramesh, 'calm'); nearLamps(V(0, 0, 0)); look(BW_(3.6, 1.75, 0.0), BW_(-4.4, 1.2, -0.6), 38); }
    if (k === 'cast') { busAt(-30); const P = V(0.3, 0.15, -4.4); place(ramesh, P.clone().add(V(-1.1, 0, 0)), 0); idle(ramesh, t); place(kamala, P, 0); idle(kamala, t); place(shankar, P.clone().add(V(1.1, 0, 0)), 0); idle(shankar, t);
      face(ramesh, 'calm'); face(kamala, Q.get('mood') || 'calm'); face(shankar, 'calm'); nearLamps(P); look(P.clone().add(V(0, 1.1, 4.2)), P.clone().add(V(0, 0.75, 0)), 32); }
    if (k === 'depot') { busAt(DEP.x, DEP.z); busLights(1, 0); place(shankar, V(405.5, 0, -4.0), 0); sit(shankar, t, 0.47, 0); face(shankar, 'calm');
      place(ramesh, BW_(4.05, FLOOR, -0.95), Math.PI); idle(ramesh, t); face(ramesh, 'calm'); look(V(408.5, 2.2, -8.5), V(404.8, 1.0, -2.5), 38); }
    if (k === 'head') { busAt(-30); const P = V(0.3, 0.15, -4.4); place(kamala, P, +(Q.get('ry') || 0.6)); idle(kamala, t); face(kamala, 'calm'); place(ramesh, P.clone().add(V(-0.9, 0, 0)), 0.5); idle(ramesh, t); face(ramesh, 'calm'); nearLamps(P); const h = headC(kamala).lerp(headC(ramesh), 0.5); look(h.clone().add(V(0, 0.3, 3.2)), h.clone().add(V(0, -0.1, 0)), 30); }
    if (k === 'top') { busAt(0); look(V(0, 25, 0.01), V(0, 0, 0), 40); }
  }, { look: Q.get('lk') || 'night' });
}

// ---------- frame ----------
const out2 = document.createElement('canvas'); out2.width = WW; out2.height = HH; const og = out2.getContext('2d');
function renderShot(S, t) { resetScene(); setLook(S.look); S.fn(t); ALL.forEach(c => SR.updateLimbs(c));
  const f = focus.clone(); moon.target.position.copy(f); moon.position.copy(f).addScaledVector(MOONDIR, 80); const sc = moon.shadow.camera; sc.left = sc.bottom = -shadowR; sc.right = sc.top = shadowR; sc.near = 1; sc.far = 200; sc.updateProjectionMatrix();
  placeMoon(camera.position);
  post.bokeh.enabled = !!dofOn; if (dofOn) { post.bokeh.uniforms.focus.value = dofOn[0]; post.bokeh.uniforms.aperture.value = dofOn[1]; }
  U.uTime.value = t; post.render(); }
function frame(t) { let i = 0; for (let k = 0; k < SHOTS.length; k++) if (t >= SHOTS[k].t0) i = k; const S = SHOTS[i];
  og.clearRect(0, 0, WW, HH); renderShot(S, t); og.drawImage(canvas, 0, 0); if (OV) OV(og, t);
  return out2.toDataURL('image/jpeg', 0.92); }
window.DUR = Math.min(DUR, +(Q.get('dur') || 1e9)); window.frame = frame; window.FL = FL; window.ready = true;
