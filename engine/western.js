// "The Cowboy and the Wild Horse" (2026-12-01): Wyoming 1884, old Eli Turner and Smoke the black stallion, ~2 min.
// Sets: Eli's log cabin + round corral + windmill, the Callahan ranch (red barn, hitching post, bucking corral), the open plains,
// the blizzard, a cabin interior, the hill cemetery under the ridge. Smoke is the procedural horse rig in horse.js.
// Built on the 2026-12-01 defaults: detail.js (textured surfaces, props, trees, grass, hair and clothing), camera.js framing rules.
// western.html?w=1080&h=1920 ; window.frame(t) → jpeg dataURL ; timing: films/cowboy/timing.json (tools/tts_local.py + fit.py).
import * as THREE from 'three';
import { makeStickRig } from './stickrig.js';
import { makePost } from './post.js';
import { makeDetail } from './detail.js';
import { makeHorse } from './horse.js';
import * as CAMK from './camera.js';

const Q = new URLSearchParams(location.search);
const WW = +(Q.get('w') || 540), HH = +(Q.get('h') || 960);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const eio = x => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const lerp = (a, b, k) => a + (b - a) * k;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const vl = (a, b, k) => a.clone().lerp(b, k);
const u01 = (t, a, b) => clamp((t - a) / (b - a));
const sstep = (a, b, x) => ease((x - a) / (b - a));
for (const [fam, url] of [['Anton', './film/Anton.ttf'], ['InterB', './film/Inter-Black.otf']]) { const f = new FontFace(fam, `url(${url})`); await f.load(); document.fonts.add(f); }

// ---------- timing ----------
const TM = await (await fetch('./films/cowboy/timing.json')).json();
const FL = TM.lines.map(l => ({ ...l, words: l.words.map((w, i, a) => ({ w: w.w, t: w.t, e: a[i + 1] ? a[i + 1].t : l.end })) }));
const L = i => FL[i].start, E = i => FL[i].end;
const norm = s => s.toLowerCase().replace(/[^\p{L}\d-]/gu, '');
const wt = (li, word, nth = 0) => { const ws = FL[li].words.filter(x => norm(x.w).startsWith(word)); return ws[nth] ? ws[nth].t : FL[li].start; };
const talking = (li, t) => t >= L(li) && t <= E(li) && FL[li].words.some(w => t >= w.t && t < w.t + Math.max(0.1, (w.e - w.t) * 0.7));
const NL = FL.length;
const DUR = E(NL - 1) + 2.2;

// ---------- renderer, lights, post ----------
const canvas = document.createElement('canvas'); canvas.width = WW; canvas.height = HH; document.body.appendChild(canvas);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setSize(WW, HH, false); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(40, WW / HH, 0.05, 3000);
scene.fog = new THREE.Fog('#b9c9d8', 80, 900);
const hemi = new THREE.HemisphereLight('#bcd4f0', '#6a5c44', 1.5); scene.add(hemi);
const key = new THREE.DirectionalLight('#fff0d6', 2.4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.03; scene.add(key, key.target);
const SR = await makeStickRig(scene, './assets/rigs/Xbot.glb'); SR.setInkRes(WW, HH); SR.setInk('#141216');
const post = makePost({ renderer, scene, camera, W: WW, H: HH }); const U = post.grade.uniforms;
post.bloomPass.threshold = 0.95; post.bloomPass.strength = 0.45; post.bloomPass.radius = 0.7;
const D = makeDetail({ scene, renderer, SR, seed: 19 });
D.hq({ key, post, shadow: +(Q.get('shadow') || 4096) });

// ---------- sky (gradient + sun), clouds, stars ----------
const SKY_U = { lo: { value: V(0.75, 0.84, 0.92) }, hi: { value: V(0.3, 0.52, 0.86) }, sd: { value: V(0, 0.5, -1).normalize() }, sc: { value: V(1, 0.95, 0.8) }, sk: { value: 1 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(2500, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: SKY_U,
  vertexShader: 'varying vec3 vp; void main(){ vp = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform vec3 lo, hi, sd, sc; uniform float sk; varying vec3 vp; void main(){ float h = clamp(vp.y, -0.1, 1.0); vec3 c = mix(lo, hi, pow(max(h, 0.0), 0.5));
    float d = max(dot(normalize(vp), normalize(sd)), 0.0); c += sc * (pow(d, 900.0) * 6.0 + pow(d, 40.0) * 0.35 + pow(d, 6.0) * 0.12) * sk; gl_FragColor = vec4(c, 1.0); }` }));
sky.renderOrder = -10; scene.add(sky);
const STARS = (() => { const n = 1600, pos = new Float32Array(n * 3); let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { const th = r() * 6.283, ph = 0.08 + r() * 1.4; pos.set([Math.cos(th) * Math.cos(ph) * 2300, Math.sin(ph) * 2300, Math.sin(th) * Math.cos(ph) * 2300], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ color: '#dfe6ff', size: 2.4, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.9 })); scene.add(p); return p; })();
const cloudTex = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 26; i++) { const x = 90 + r() * 330, y = 110 + r() * 70 - (Math.abs(x - 256) < 120 ? 30 : 0), rr = 40 + r() * 50; const gr = g.createRadialGradient(x, y, 4, x, y, rr); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const CLOUDS = []; { let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 18; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, transparent: true, depthWrite: false, fog: false, opacity: 0.9 })); const a = r() * 6.283, el = 0.06 + r() * 0.3; m.userData.dir = V(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)); const w = 500 + r() * 500; m.scale.set(w, w * 0.45, 1); scene.add(m); CLOUDS.push(m); } }
function placeSky(cam) { sky.position.copy(cam); STARS.position.copy(cam); CLOUDS.forEach(c => c.position.copy(cam).addScaledVector(c.userData.dir, 2000)); }

// ---------- looks ----------
const LOOKS = {
  spring:  { exp: 1.3, sat: 1.22, warm: 0.1, teal: 0.04, con: 1.06, vig: 0.78, mul: [1.02, 1.0, 0.96], rim: '#fff0d0', hemi: ['#bcd4f0', '#6a5c44', 1.45], key: ['#fff0d6', 2.5], fog: ['#c4d2e0', 90, 1100], sky: [[0.78, 0.86, 0.94], [0.28, 0.5, 0.86]], sun: [-0.5, 0.6, -0.62], sunC: [1, 0.95, 0.8], cloud: '#ffffff', season: 'spring' },
  morning: { exp: 1.35, sat: 1.2, warm: 0.2, teal: 0.06, con: 1.06, vig: 0.78, mul: [1.04, 0.99, 0.94], rim: '#ffc890', hemi: ['#a8bce0', '#6a5040', 1.25], key: ['#ffc890', 2.6], fog: ['#e8c8a8', 80, 1000], sky: [[1.0, 0.8, 0.58], [0.34, 0.5, 0.8]], sun: [0.65, 0.2, -0.72], sunC: [1, 0.8, 0.5], cloud: '#ffe0c0', season: 'spring' },
  summer:  { exp: 1.3, sat: 1.2, warm: 0.12, teal: 0.04, con: 1.06, vig: 0.78, mul: [1.03, 1.0, 0.95], rim: '#fff0d0', hemi: ['#bcd4f0', '#7a6a44', 1.45], key: ['#fff2d8', 2.6], fog: ['#c8d4de', 90, 1100], sky: [[0.8, 0.86, 0.92], [0.26, 0.5, 0.88]], sun: [0.3, 0.75, -0.5], sunC: [1, 0.95, 0.85], cloud: '#ffffff', season: 'summer' },
  golden:  { exp: 1.38, sat: 1.25, warm: 0.24, teal: 0.08, con: 1.07, vig: 0.75, mul: [1.05, 0.98, 0.92], rim: '#ffb060', hemi: ['#a090b0', '#5a4030', 1.15], key: ['#ffaa58', 2.7], fog: ['#d8a070', 70, 900], sky: [[1.0, 0.62, 0.34], [0.28, 0.3, 0.55]], sun: [-0.72, 0.13, -0.62], sunC: [1, 0.7, 0.35], cloud: '#ffc890', season: 'autumn' },
  dusk:    { exp: 1.4, sat: 1.22, warm: 0.2, teal: 0.1, con: 1.07, vig: 0.75, mul: [1.04, 0.98, 0.96], rim: '#ffc890', hemi: ['#8a7aa0', '#2a2024', 1.1], key: ['#ffb070', 1.4], fog: ['#6a4a5a', 80, 900], sky: [[0.98, 0.52, 0.3], [0.14, 0.13, 0.3]], sun: [-0.7, 0.05, -0.7], sunC: [1, 0.6, 0.3], cloud: '#e09080', season: 'spring' },
  night:   { exp: 1.55, sat: 1.12, warm: 0.04, teal: 0.2, con: 1.06, vig: 0.72, mul: [0.96, 1.0, 1.08], rim: '#9fb8ff', hemi: ['#6a80c0', '#1b1a22', 1.3], key: ['#a9bfff', 1.2], fog: ['#0f1830', 60, 700], sky: [[0.12, 0.16, 0.3], [0.015, 0.025, 0.07]], sun: [-0.3, 0.6, -0.7], sunC: [0, 0, 0], cloud: '#3a4a6a', stars: 1, season: 'summer' },
  blizzard:{ exp: 1.3, sat: 0.85, warm: 0.0, teal: 0.18, con: 1.02, vig: 0.8, mul: [0.97, 1.0, 1.05], rim: '#e8f0ff', hemi: ['#e0e8f4', '#9aa4b4', 2.0], key: ['#e8eef8', 0.8], fog: ['#cdd6e0', 2, 30], sky: [[0.82, 0.85, 0.9], [0.72, 0.76, 0.84]], sun: [0, 0.5, -1], sunC: [0, 0, 0], cloud: '#ffffff', noCloud: 1, season: 'winter', snow: 1 },
  snowday: { exp: 1.3, sat: 0.95, warm: 0.02, teal: 0.14, con: 1.05, vig: 0.78, mul: [0.98, 1.0, 1.04], rim: '#e8f0ff', hemi: ['#d0dcec', '#8a94a4', 1.7], key: ['#eef2f8', 1.2], fog: ['#c4ceda', 20, 260], sky: [[0.78, 0.82, 0.88], [0.55, 0.62, 0.74]], sun: [0, 0.5, -1], sunC: [0, 0, 0], cloud: '#e8ecf0', noCloud: 1, season: 'winter', snow: 0.5 },
  snownight:{ exp: 1.6, sat: 1.0, warm: 0.0, teal: 0.24, con: 1.05, vig: 0.72, mul: [0.94, 1.0, 1.1], rim: '#a8c0ff', hemi: ['#7088c8', '#2a3040', 1.6], key: ['#b8c8ff', 1.0], fog: ['#1a2440', 15, 160], sky: [[0.14, 0.18, 0.32], [0.03, 0.04, 0.1]], sun: [0, 0.5, -1], sunC: [0, 0, 0], cloud: '#2a3450', noCloud: 1, season: 'winter', snow: 0.35 },
  dawnsnow:{ exp: 1.35, sat: 1.15, warm: 0.16, teal: 0.08, con: 1.06, vig: 0.76, mul: [1.04, 0.98, 1.0], rim: '#ffb8a0', hemi: ['#a8b0d8', '#6a6070', 1.4], key: ['#ffb898', 2.2], fog: ['#d8b8b8', 60, 700], sky: [[1.0, 0.7, 0.62], [0.3, 0.38, 0.66]], sun: [0.7, 0.1, -0.7], sunC: [1, 0.7, 0.5], cloud: '#ffc0b0', season: 'winter' },
  interior:{ exp: 1.4, sat: 1.15, warm: 0.18, teal: 0.08, con: 1.08, vig: 0.72, mul: [1.04, 0.99, 0.95], rim: '#ffc890', hemi: ['#8a7a6a', '#2a2018', 0.55], key: ['#9fb4e8', 0.25], fog: ['#20242c', 30, 200], sky: [[0.12, 0.16, 0.3], [0.02, 0.03, 0.07]], sun: [0, 0.5, -1], sunC: [0, 0, 0], cloud: '#3a4a6a', stars: 1, season: 'winter' },
  funeral: { exp: 1.32, sat: 1.05, warm: 0.14, teal: 0.1, con: 1.06, vig: 0.75, mul: [1.02, 0.99, 0.98], rim: '#ffd8a8', hemi: ['#b8c0d0', '#6a6050', 1.5], key: ['#ffd0a0', 1.8], fog: ['#d8ccc0', 60, 800], sky: [[0.98, 0.84, 0.68], [0.46, 0.55, 0.7]], sun: [-0.02, 0.16, -1], sunC: [1, 0.82, 0.6], cloud: '#f0e0d0', season: 'summer' },
};
let LOOK = LOOKS.spring;
function setLook(n) { const l = LOOK = LOOKS[n]; renderer.toneMappingExposure = l.exp; U.uSat.value = l.sat; U.uWarm.value = l.warm; U.uTeal.value = l.teal; U.uCon.value = l.con; U.uVig.value = l.vig; U.uMul.value.set(...l.mul); SR.RIM.col.value.set(l.rim);
  hemi.color.set(l.hemi[0]); hemi.groundColor.set(l.hemi[1]); hemi.intensity = l.hemi[2]; key.color.set(l.key[0]); key.intensity = l.key[1]; scene.fog.color.set(l.fog[0]); scene.fog.near = l.fog[1]; scene.fog.far = l.fog[2];
  SKY_U.lo.value.set(...l.sky[0]); SKY_U.hi.value.set(...l.sky[1]); SKY_U.sd.value.set(...l.sun).normalize(); SKY_U.sc.value.set(...l.sunC); STARS.visible = !!l.stars;
  CLOUDS.forEach(c => { c.visible = !l.noCloud; c.material.color.set(l.cloud); }); KEYDIR = V(...l.sun).normalize(); if (KEYDIR.y < 0.25) KEYDIR.y = 0.25; KEYDIR.normalize(); setSeason(l.season); SNOWK = l.snow || 0; }
let KEYDIR = V(-0.5, 0.6, -0.6).normalize(), SNOWK = 0;

// ---------- terrain ----------
const CAB = V(0, 0, 0), CORRAL = V(9, 0, 4), RAN = V(90, 0, 30), CEM = V(-80, 0, -60), RIDGE = V(-80, 0, -100), INT = V(400, 0, 0);
const gauss = (x, z, c, h, r) => h * Math.exp(-((x - c.x) ** 2 + (z - c.z) ** 2) / (r * r));
function hRaw(x, z) { let h = 0.9 * Math.sin(x * 0.031 + 0.5) * Math.cos(z * 0.027) + 1.8 * Math.sin(x * 0.012 + 1) * Math.sin(z * 0.014 + 0.3) + 0.25 * Math.sin(x * 0.11) * Math.sin(z * 0.09);
  h += 6 * sstep(120, 260, Math.hypot(x, z)) * (0.6 + 0.4 * Math.sin(x * 0.02 + z * 0.015));
  return h; }
const CEMH = 7.5;
function hT(x, z) { let h = hRaw(x, z);
  h *= sstep(20, 36, Math.hypot(x - CAB.x - 4, z - CAB.z - 2)) * sstep(18, 32, Math.hypot(x - RAN.x, z - RAN.z));
  h += gauss(x, z, CEM, CEMH, 30) + gauss(x, z, RIDGE, 17, 26) + gauss(x, z, V(-50, 0, -105), 9, 30) + gauss(x, z, V(-115, 0, -95), 11, 28);
  const dc = Math.hypot(x - CEM.x, z - CEM.z); h = lerp(CEMH + hRaw(CEM.x, CEM.z) * 0 + gauss(CEM.x, CEM.z, RIDGE, 17, 26), h, sstep(10, 18, dc));
  return h; }
const CEMY = hT(CEM.x, CEM.z);
const GP = (x, z, dy = 0) => V(x, hT(x, z) + dy, z);
const GM = { spring: D.surf('grass', '#74884a', 120, 120), summer: D.surf('grass', '#8c8a50', 120, 120), autumn: D.surf('grass', '#9a8250', 120, 120), winter: D.surf('plaster', '#eef2f6', 140, 140, { bump: 0.4 }) };
GM.winter.roughness = 0.85;
const ground = (() => { const g = new THREE.PlaneGeometry(900, 900, 300, 300); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, hT(p.getX(i), p.getZ(i))); g.computeVertexNormals();
  const m = new THREE.Mesh(g, GM.spring); m.receiveShadow = true; scene.add(m); return m; })();
// dirt patches (corral floor, ranch yard, paths)
const dirtM = D.surf('concrete', '#9a7a58', 6, 6, { bump: 0.8 }), dirtW = D.surf('plaster', '#e6eaee', 6, 6, { bump: 0.5 });
const DIRT = []; for (const [c, r] of [[CORRAL, 6.2], [V(RAN.x + 12, 0, RAN.z - 2), 7.6], [V(RAN.x + 1, 0, RAN.z + 6), 6]]) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 48), dirtM); m.rotation.x = -Math.PI / 2; m.position.set(c.x, 0.02, c.z); m.receiveShadow = true; scene.add(m); DIRT.push(m); }
// distant mountains (snow caps), always in the haze
{ const b = D.batch({ r: 1 }); let s = 4; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 46; i++) { const a = (i / 46) * 6.283 + r() * 0.1, R = 380 + r() * 120, h = 70 + r() * 110, w = 90 + r() * 90, x = Math.cos(a) * R, z = Math.sin(a) * R;
    b.add(new THREE.ConeGeometry(w, h, 10, 1), ['#5c6a84', '#66728a', '#56627a'][i % 3], x, h / 2 - 5, z, 0, r() * 6, 0);
    b.add(new THREE.ConeGeometry(w * 0.32, h * 0.32, 7, 1), '#eef2f8', x, h * 0.84 - 5, z, 0, r() * 6, 0); }
  scene.add(b.mesh()); }

// ---------- seasons: grass tufts, trees ----------
const SEAS = { spring: new THREE.Group(), summer: new THREE.Group(), autumn: new THREE.Group(), winter: new THREE.Group() }; Object.values(SEAS).forEach(g => scene.add(g));
const GREENS = { spring: ['#4f7f36', '#5f8f40', '#3e6a2e', '#6a9a48'], summer: ['#5a7a34', '#6a8a3a', '#4a6a2e', '#7a8a40'], autumn: ['#d8902a', '#c4642a', '#e8b03a', '#b8482a', '#d8a040'], winter: ['#eef2f6', '#dde4ec', '#5a4a3a'] };
const NOGRASS = () => [[CORRAL, 6.4], [V(RAN.x + 12, 0, RAN.z - 2), 7.8], [V(RAN.x + 1, 0, RAN.z + 6), 6.2], [V(CAB.x - 4, 0, CAB.z - 2.2), 5.2], [V(RAN.x - 6, 0, RAN.z - 9), 7]];
function tufts(parent, cx, cz, w, d, n, colr) { const geo = new THREE.ConeGeometry(0.018, 0.16, 3); geo.translate(0, 0.08, 0); const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 1 }), n); const M = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(); let s = 13 + n; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; const ex = NOGRASS(); let k = 0;
  for (let i = 0; i < n * 2 && k < n; i++) { const x = cx + (r() - 0.5) * w, z = cz + (r() - 0.5) * d; if (ex.some(([p, rr]) => Math.hypot(x - p.x, z - p.z) < rr)) continue; q.setFromEuler(new THREE.Euler((r() - 0.5) * 0.6, r() * 6, (r() - 0.5) * 0.6)); const sc = 0.6 + r() * 0.9;
    M.compose(V(x, hT(x, z), z), q, V(sc, sc * (0.7 + r() * 0.8), sc)); m.setMatrixAt(k, M); m.setColorAt(k, c.set(colr).offsetHSL((r() - 0.5) * 0.03, (r() - 0.5) * 0.1, (r() - 0.5) * 0.12)); k++; }
  m.count = k; m.receiveShadow = true; parent.add(m); return m; }
for (const sn of Object.keys(SEAS)) { const g = SEAS[sn];
  if (sn !== 'winter') { const gc = { spring: '#6a8a3a', summer: '#8a8a44', autumn: '#a88a48' }[sn];
    tufts(g, CAB.x + 4, CAB.z + 4, 50, 44, 16000, gc); tufts(g, RAN.x, RAN.z, 48, 44, 14000, gc); tufts(g, CEM.x, CEM.z, 30, 26, 7000, gc); }
  // cottonwoods round the cabin and down the creek: leaves change with the season, bare + snow in winter
  for (const [x, z, h] of [[-12, -9, 7], [-16, 2, 6], [19, -8, 6.5], [-9, 14, 5.5], [24, 10, 6], [-20, -14, 7.5], [5, -16, 6], [ -26, 6, 6]]) D.tree(g, CAB.x + x, CAB.z + z, h, sn === 'winter' ? { kind: 'pine', greens: ['#e8eef4', '#2f4a2a', '#dfe6ee'] } : { greens: GREENS[sn] });
  for (const [x, z, h] of [[-12, -10, 6], [14, -12, 6.5], [-8, 14, 5]]) D.tree(g, RAN.x + x, RAN.z + z, h, sn === 'winter' ? { kind: 'pine', greens: ['#e8eef4', '#2f4a2a', '#dfe6ee'] } : { greens: GREENS[sn] }); }
// pines (all year), rocks, sagebrush
{ let s = 21; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 46; i++) { const a = r() * 6.283, R = 30 + r() * 60, x = CAB.x + Math.cos(a) * R - 10, z = CAB.z - 20 - Math.abs(Math.sin(a)) * R; if (Math.hypot(x - CEM.x, z - CEM.z) < 22) continue; D.tree(scene, x, z, 6 + r() * 5, { kind: 'pine', y: hT(x, z) - 0.1, greens: ['#2f4a2a', '#3a5a30', '#284026'] }); }
  for (let i = 0; i < 22; i++) { const x = RIDGE.x - 50 + r() * 100, z = RIDGE.z - 10 - r() * 40; D.tree(scene, x, z, 6 + r() * 5, { kind: 'pine', y: hT(x, z) - 0.1, greens: ['#2f4a2a', '#3a5a30', '#284026'] }); }
  const rb = D.batch({ r: 0.95 }); for (let i = 0; i < 140; i++) { const a = r() * 6.283, R = 8 + r() * 120, x = Math.cos(a) * R + 20, z = Math.sin(a) * R; if (Math.hypot(x - CORRAL.x, z - CORRAL.z) < 12 || Math.hypot(x, z) < 8 || Math.hypot(x + 14, z - 35) < 12 || Math.hypot(x - 70, z + 55) < 14 || (z > 55 && z < 115 && x > -45 && x < 115)) continue; const s2 = 0.2 + r() * 0.7;
    rb.add(new THREE.DodecahedronGeometry(s2, 0), ['#8a8478', '#7a7268', '#9a9288'][i % 3], x, hT(x, z) + s2 * 0.3, z, r(), r(), r(), 1, 0.6, 1); }
  scene.add(rb.mesh());
  const sb = D.batch({ r: 1 }); for (let i = 0; i < 260; i++) { const a = r() * 6.283, R = 10 + r() * 140, x = Math.cos(a) * R + 30, z = Math.sin(a) * R + 10; if (Math.hypot(x - CORRAL.x, z - CORRAL.z) < 10 || Math.hypot(x, z) < 8 || Math.hypot(x - RAN.x, z - RAN.z) < 16 || Math.hypot(x + 14, z - 35) < 12 || (z > 55 && z < 115 && x > -45 && x < 115)) continue; const s2 = 0.25 + r() * 0.35;
    for (let k = 0; k < 3; k++) sb.add(new THREE.IcosahedronGeometry(s2, 0), ['#8a9a78', '#7a8a6a', '#9aa488'][k], x + (r() - 0.5) * s2, hT(x, z) + s2 * 0.6, z + (r() - 0.5) * s2, r(), r(), r(), 1, 0.75, 1); }
  const sbm = sb.mesh(); SEAS.spring.add(sbm); SEAS.summer.add(sbm.clone()); SEAS.autumn.add(sbm.clone()); }
// wildflowers in spring
{ const n = 2500, geo = new THREE.SphereGeometry(0.03, 6, 4), m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.8 }), n), M = new THREE.Matrix4(), c = new THREE.Color(); let s = 31; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { const x = -30 + r() * 140, z = -40 + r() * 90; M.makeTranslation(x, hT(x, z) + 0.05, z); m.setMatrixAt(i, M); m.setColorAt(i, c.set(['#f2e04a', '#e8e8f0', '#c45a8a', '#7a6ad8'][i % 4])); } SEAS.spring.add(m); }
let SEASON = 'spring';
function setSeason(sn) { SEASON = sn; for (const k in SEAS) SEAS[k].visible = k === sn; ground.material = GM[sn]; DIRT.forEach(d => (d.material = sn === 'winter' ? dirtW : dirtM)); WINTER.forEach(o => (o.visible = sn === 'winter')); }
const WINTER = [];

// ---------- builders ----------
const std = (c, r = 0.85, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
const glow = (c, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), fog: false, toneMapped: false });
function box(w, h, d, mat, x, y, z, parent = scene, ry = 0) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; parent.add(m); return m; }
function cyl(r1, r2, h, mat, x, y, z, parent = scene, seg = 16) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; }
function canvasTex(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const WOODC = ['#6a4e34', '#7a5a3c', '#5e4430', '#806248', '#70543a'];
// split-rail fence along a polyline: posts + three rails per span
function fence(pts, o = {}) { const b = D.batch({ r: 0.92 }); let k = 0; const H = o.h || 1.25, rails = o.rails || [0.42, 0.78, 1.12];
  for (let i = 0; i < pts.length; i++) { const p = pts[i], y = o.flat ? (o.y || 0) : hT(p.x, p.z); b.box(0.15, H + 0.1, 0.15, WOODC[k++ % 5], p.x, y + H / 2 - 0.05, p.z, (k * 0.7) % 0.4);
    const q = pts[i + 1]; if (!q || (o.skip && o.skip.includes(i))) continue; const dx = q.x - p.x, dz = q.z - p.z, len = Math.hypot(dx, dz), ry = Math.atan2(dx, dz), y2 = o.flat ? y : hT(q.x, q.z);
    for (const ry0 of rails) b.add(new THREE.BoxGeometry(0.08, 0.1, len + 0.12), WOODC[k++ % 5], (p.x + q.x) / 2, (y + y2) / 2 + ry0, (p.z + q.z) / 2, Math.atan2(y - y2, len) * 0 , ry, 0); }
  const m = b.mesh(); (o.parent || scene).add(m); return m; }
const ring = (c, r, n, a0 = 0) => Array.from({ length: n + 1 }, (_, i) => V(c.x + Math.cos(a0 + i / n * 6.283) * r, 0, c.z + Math.sin(a0 + i / n * 6.283) * r));
// round corral at Eli's place; the gate is the span between post 0 and post 1 (faces the cabin side, +z / -x)
const CN = 18, CR = 6, CA0 = 1.75;
const CPTS = ring(CORRAL, CR, CN, CA0); fence(CPTS, { skip: [0], flat: true });
const GATE = new THREE.Group(); { const p0 = CPTS[0], p1 = CPTS[1], len = p0.distanceTo(p1); GATE.position.copy(p0); GATE.rotation.y = Math.atan2(p1.x - p0.x, p1.z - p0.z); scene.add(GATE);
  const b = D.batch({ r: 0.9 }); for (const y of [0.35, 0.65, 0.95, 1.2]) b.box(0.06, 0.1, len - 0.1, '#8a6a48', 0, y, len / 2); b.add(new THREE.BoxGeometry(0.06, 0.1, Math.hypot(len, 0.9)), '#7a5a3c', 0, 0.78, len / 2, Math.atan2(0.85, len - 0.1), 0, 0); b.box(0.1, 1.3, 0.1, '#6a4e34', 0, 0.65, len - 0.12); GATE.add(b.mesh()); GATE.userData.len = len; }
const GATEMID = vl(CPTS[0], CPTS[1], 0.5);
// a fence line out on the range (Eli checks it in the blizzard) and the cabin yard fence
const RANGEF = Array.from({ length: 30 }, (_, i) => V(-6 - i * 2.4, 0, 30 + Math.sin(i * 0.4) * 1.5)); fence(RANGEF, { rails: [0.5, 0.95] });
fence([V(-9, 0, 9), V(-9, 0, 4), V(-9, 0, -1)], { flat: true });

// ---------- Eli's cabin (front faces +z), porch, chimney, windmill, yard props ----------
const CABIN = new THREE.Group(); CABIN.position.set(CAB.x - 4, 0, CAB.z - 4); scene.add(CABIN);
const LANTERN = {};
{ const G = CABIN, W = 6.4, Dp = 5, H = 2.6, R = 0.14, lb = D.batch({ r: 0.9 }); const lc = ['#7a5a3a', '#6a4c32', '#84623e', '#5e4430'];
  let k = 0; for (let y = R; y < H; y += R * 1.85) { k++;
    // front wall with a door (x -0.55..0.55, y < 2.05) and a window (x 1.3..2.3, 0.95 < y < 1.85)
    const segs = [[-W / 2 - 0.25, W / 2 + 0.25]]; const cut = (a, b) => { const out = []; for (const [s, e] of segs.splice(0)) { if (b <= s || a >= e) out.push([s, e]); else { if (a > s) out.push([s, a]); if (b < e) out.push([b, e]); } } segs.push(...out); };
    if (y < 2.05) cut(-0.55, 0.55); if (y > 0.95 && y < 1.85) { cut(1.3, 2.3); cut(-2.3, -1.3); }
    for (const [s, e] of segs) lb.add(new THREE.CylinderGeometry(R, R, e - s, 10), lc[(k + Math.round(s)) & 3], (s + e) / 2, y, Dp / 2, 0, 0, Math.PI / 2);
    lb.add(new THREE.CylinderGeometry(R, R, W + 0.5, 10), lc[(k + 1) & 3], 0, y, -Dp / 2, 0, 0, Math.PI / 2);
    for (const sx of [-1, 1]) lb.add(new THREE.CylinderGeometry(R, R, Dp + 0.5, 10), lc[(k + 2) & 3], sx * W / 2, y + R * 0.9, 0, Math.PI / 2, 0, 0); }
  // gable ends: shorter logs up to the ridge
  for (let i = 0, y = H; y < H + 1.6; y += R * 1.85, i++) { const len = (Dp + 0.3) * (1 - (y - H) / 1.7); for (const sx of [-1, 1]) lb.add(new THREE.CylinderGeometry(R, R, len, 10), lc[i & 3], sx * W / 2, y, 0, Math.PI / 2, 0, 0); }
  G.add(lb.mesh());
  // chinking (light mortar behind the logs)
  for (const [w, d, x, z] of [[W, 0.05, 0, Dp / 2 - 0.05], [W, 0.05, 0, -Dp / 2 + 0.05], [0.05, Dp, -W / 2 + 0.05, 0], [0.05, Dp, W / 2 - 0.05, 0]]) box(w, H, d, std('#cfc2a4', 0.95), x, H / 2, z, G);
  // roof: shingles both sides, ridge cap, snow caps for winter
  const roofM = D.surf('wood', '#5a4636', 3, 6), sl = Math.atan2(1.7, Dp / 2 + 0.6), rl = Math.hypot(1.7, Dp / 2 + 0.6) + 0.2;
  for (const sz of [-1, 1]) { const r = box(W + 1.4, 0.12, rl, roofM, 0, H + 0.85, sz * (Dp / 4 + 0.3), G); r.rotation.x = sz * sl; const sn = box(W + 1.42, 0.08, rl, std('#f4f6f8', 0.9), 0, H + 0.93, sz * (Dp / 4 + 0.3), G); sn.rotation.x = sz * sl; WINTER.push(sn); }
  box(W + 1.5, 0.16, 0.24, std('#4a382a'), 0, H + 1.72, 0, G);
  // chimney (stone) on the right gable
  const stone = D.surf('brick', '#8a8276', 2, 4); box(0.9, H + 2.6, 0.9, stone, W / 2 + 0.45, (H + 2.6) / 2, -0.6, G);
  // door, windows with warm lamplight (on at night), shutters, horseshoe
  box(1.1, 2.05, 0.08, D.surf('wood', '#5a3a22', 1, 2), 0, 1.03, Dp / 2 + 0.02, G); const kn = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), std('#2a2a2a', 0.4, 0.8)); kn.position.set(0.38, 1.0, Dp / 2 + 0.08); G.add(kn);
  const hs = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.022, 6, 16, Math.PI * 1.4), std('#5a5a5e', 0.4, 0.8)); hs.position.set(0, 2.25, Dp / 2 + 0.12); hs.rotation.z = -Math.PI * 0.2 + Math.PI; G.add(hs);
  LANTERN.win = []; for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.9), glow('#ffcf8a', 0.6)); w.position.set(sx * 1.8, 1.4, Dp / 2 + 0.01); G.add(w); LANTERN.win.push(w);
    for (const [bw, bh, bx, by] of [[1.1, 0.07, 0, 0.47], [1.1, 0.07, 0, -0.47], [0.07, 1.0, -0.52, 0], [0.07, 1.0, 0.52, 0], [0.05, 0.9, 0, 0], [1.0, 0.05, 0, 0]]) box(bw, bh, 0.06, std('#3a2a1e'), sx * 1.8 + bx, 1.4 + by, Dp / 2 + 0.04, G);
    for (const so of [-1, 1]) box(0.48, 1.0, 0.05, D.surf('wood', '#4a5a3a', 1, 2), sx * 1.8 + so * 0.82, 1.4, Dp / 2 + 0.06, G); }
  // porch: deck, posts, roof, rocking chair, bench, lantern
  const deckM = D.surf('wood', '#7a5a3c', 3, 1.5); box(W + 0.6, 0.18, 2.0, deckM, 0, 0.09, Dp / 2 + 1.0, G); box(1.2, 0.12, 0.4, deckM, 0, 0.06, Dp / 2 + 2.2, G);
  for (const sx of [-1, 1]) box(0.16, 2.35, 0.16, std('#5e4430'), sx * (W / 2 + 0.1), 1.3, Dp / 2 + 1.9, G);
  const pr = box(W + 1.0, 0.1, 2.4, roofM, 0, 2.5, Dp / 2 + 1.1, G); pr.rotation.x = 0.16; const prs = box(W + 1.02, 0.06, 2.4, std('#f4f6f8', 0.9), 0, 2.57, Dp / 2 + 1.1, G); prs.rotation.x = 0.16; WINTER.push(prs);
  LANTERN.lamp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), glow('#ffcf8a', 2)); LANTERN.lamp.position.set(0.95, 2.05, Dp / 2 + 1.75); G.add(LANTERN.lamp); cyl(0.07, 0.09, 0.05, std('#2a2a2a', 0.5, 0.6), 0.95, 2.16, Dp / 2 + 1.75, G);
  LANTERN.light = new THREE.PointLight('#ffc070', 0, 9, 1.6); LANTERN.light.position.set(0.95, 1.95, Dp / 2 + 1.6); G.add(LANTERN.light);
  LANTERN.inside = new THREE.PointLight('#ffb060', 0, 6, 1.6); LANTERN.inside.position.set(0, 1.6, Dp / 2 + 0.5); G.add(LANTERN.inside);
  // rocking chair
  const RC = new THREE.Group(); RC.position.set(-1.6, 0.18, Dp / 2 + 1.0); RC.rotation.y = 0.35; G.add(RC); CABIN.userData.rc = RC;
  { const b = D.batch({ r: 0.8 }); b.box(0.5, 0.05, 0.48, '#6a4428', 0, 0.42, 0); b.box(0.5, 0.7, 0.05, '#6a4428', 0, 0.8, -0.24, 0, 0, -0.12); for (const sx of [-0.23, 0.23]) { b.box(0.04, 0.42, 0.04, '#5a3a22', sx, 0.21, 0.2); b.box(0.04, 0.42, 0.04, '#5a3a22', sx, 0.21, -0.2); b.add(new THREE.TorusGeometry(0.6, 0.02, 4, 24, 0.9), '#5a3a22', sx, 0.6, 0.0, 0, Math.PI / 2, Math.PI + 1.12); b.box(0.04, 0.04, 0.44, '#5a3a22', sx, 0.6, 0); } RC.add(b.mesh()); }
  // barrels, bucket, washtub, firewood, axe in a stump, wagon wheel, saddle on a sawhorse
  const yb = D.batch({ r: 0.75 });
  for (const [x, z] of [[3.6, 3.0], [4.15, 2.75], [3.85, 3.55]]) { yb.add(new THREE.CylinderGeometry(0.3, 0.3, 0.85, 14), '#7a5634', x, 0.43, z); for (const y of [0.15, 0.7]) yb.add(new THREE.CylinderGeometry(0.315, 0.315, 0.05, 14), '#2a2a2a', x, y, z); }
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4 - (i % 2); j++) yb.add(new THREE.CylinderGeometry(0.11, 0.11, 0.9, 8), ['#8a6a48', '#7a5a3a', '#9a7a52'][(i + j) % 3], -W / 2 - 0.6, 0.12 + i * 0.2, -1.6 + j * 0.24 + (i % 2) * 0.12, Math.PI / 2, 0, 0);
  yb.add(new THREE.CylinderGeometry(0.32, 0.36, 0.5, 14), '#6a4a30', -4.6, 0.25, 3.4); yb.box(0.06, 0.5, 0.18, '#8a8a90', -4.6, 0.68, 3.38, 0.4, 0.35); yb.add(new THREE.CylinderGeometry(0.02, 0.02, 0.7, 6), '#5a3a22', -4.72, 0.8, 3.38, 0, 0, 0.5);
  yb.add(new THREE.TorusGeometry(0.55, 0.05, 6, 24), '#5a3a22', -W / 2 - 0.25, 0.6, 1.4, 0, Math.PI / 2, 0.2); for (let i = 0; i < 6; i++) yb.add(new THREE.CylinderGeometry(0.02, 0.02, 1.08, 5), '#6a4a30', -W / 2 - 0.25, 0.6, 1.4, i * 0.52, 0, 0);
  yb.add(new THREE.CylinderGeometry(0.17, 0.14, 0.32, 12), '#8a8a8a', 2.6, 0.34, Dp / 2 + 1.8);
  G.add(yb.mesh());
  // water trough and pump by the corral
  const tb = D.batch({ r: 0.7 }); tb.box(2.0, 0.55, 0.7, '#6a4e34', 0, 0.28, 0); tb.box(1.85, 0.03, 0.55, '#4a6a7a', 0, 0.5, 0); tb.box(0.12, 1.0, 0.12, '#3a3a3e', 1.1, 0.5, 0); tb.box(0.4, 0.06, 0.06, '#3a3a3e', 1.0, 0.98, 0, 0, 0.3);
  const tm = tb.mesh(); tm.position.set(CORRAL.x - 7.2, 0, CORRAL.z + 3.2); tm.rotation.y = 0.9; scene.add(tm);
  const ice = box(1.85, 0.04, 0.55, std('#dfe8f0', 0.2), 0, 0.52, 0, tm); WINTER.push(ice); }
// windmill behind the cabin
const WMILL = new THREE.Group(); WMILL.position.set(CAB.x + 12, 0, CAB.z - 10); scene.add(WMILL);
{ const b = D.batch({ r: 0.8 }); const Hh = 9; for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.add(new THREE.BoxGeometry(0.12, Hh + 0.2, 0.12), '#7a5a3c', sx * 0.8, Hh / 2, sz * 0.8, sz * 0.085, 0, -sx * 0.085);
  for (let y = 1.5; y < Hh; y += 2) b.box(1.7 - y * 0.16, 0.08, 0.08, '#6a4e34', 0, y, 0.8 - y * 0.08), b.box(1.7 - y * 0.16, 0.08, 0.08, '#6a4e34', 0, y, -0.8 + y * 0.08);
  b.box(0.5, 0.5, 1.2, '#5a5a5e', 0, Hh + 0.2, 0); b.box(0.04, 1.0, 1.4, '#a8302a', 0, Hh + 0.3, -1.2); WMILL.add(b.mesh());
  const rot = new THREE.Group(); rot.position.set(0, Hh + 0.2, 0.7); WMILL.add(rot); WMILL.userData.rot = rot; const bb = D.batch({ r: 0.6, m: 0.3 });
  for (let i = 0; i < 16; i++) bb.add(new THREE.BoxGeometry(0.22, 1.6, 0.02), i % 2 ? '#c8c8c0' : '#a8a8a0', Math.cos(i / 16 * 6.283) * 1.0, Math.sin(i / 16 * 6.283) * 1.0, 0, 0.3, 0, i / 16 * 6.283 - Math.PI / 2);
  rot.add(bb.mesh()); }

// ---------- the Callahan ranch: red barn, ranch house, hitching post, bucking corral, arch sign ----------
const RANCH = new THREE.Group(); RANCH.position.copy(RAN); scene.add(RANCH);
const POST = V(RAN.x + 2.2, 0, RAN.z + 6.5), RCORRAL = V(RAN.x + 12, 0, RAN.z - 2);
{ const G = RANCH, red = D.surf('wood', '#9a2e24', 4, 2), white = std('#ece6da', 0.7), roof = D.surf('wood', '#4a4038', 4, 6);
  // barn (x -10..-2, z -14..-4 relative), gable front
  const bx = -6, bz = -9, bw = 8, bd = 10, bh = 4.4; box(bw, bh, bd, red, bx, bh / 2, bz, G);
  const gab = new THREE.Shape([new THREE.Vector2(-bw / 2, 0), new THREE.Vector2(bw / 2, 0), new THREE.Vector2(0, 2.6)]); const gg = new THREE.ExtrudeGeometry(gab, { depth: bd, bevelEnabled: false }); const gm = new THREE.Mesh(gg, red); gm.position.set(bx, bh, bz - bd / 2); gm.castShadow = gm.receiveShadow = true; G.add(gm);
  const sl = Math.atan2(2.6, bw / 2), rl = Math.hypot(2.6, bw / 2) + 0.4; for (const sx of [-1, 1]) { const r = box(rl, 0.14, bd + 0.6, roof, bx + sx * (bw / 4 + 0.1), bh + 1.35, bz, G); r.rotation.z = -sx * sl; }
  // big doors with white X trim, hayloft door
  for (const sx of [-1, 1]) { const dx = bx + sx * 0.95; box(1.8, 3.0, 0.06, D.surf('wood', '#7a2620', 1, 2), dx, 1.5, bz + bd / 2 + 0.04, G); for (const [w, h, x, y] of [[1.8, 0.12, 0, 1.45], [1.8, 0.12, 0, -1.45], [0.12, 3.0, 0.85, 0], [0.12, 3.0, -0.85, 0]]) box(w, h, 0.05, white, dx + x, 1.5 + y, bz + bd / 2 + 0.08, G);
    for (const a of [1, -1]) { const x2 = box(0.12, 3.4, 0.05, white, dx, 1.5, bz + bd / 2 + 0.08, G); x2.rotation.z = a * 0.55; } }
  box(1.4, 1.3, 0.06, D.surf('wood', '#7a2620', 1, 1), bx, bh + 0.7, bz + bd / 2 + 0.04, G); for (const [w, h, x, y] of [[1.5, 0.1, 0, 0.65], [1.5, 0.1, 0, -0.65], [0.1, 1.4, 0.7, 0], [0.1, 1.4, -0.7, 0]]) box(w, h, 0.05, white, bx + x, bh + 0.7 + y, bz + bd / 2 + 0.08, G);
  // hay bales, pitchfork, wagon
  const hb = D.batch({ r: 1 }); for (const [x, y, z] of [[-1.2, 0.3, -4], [-1.2, 0.3, -5.1], [-1.2, 0.9, -4.5], [-0.2, 0.3, -4.4]]) hb.box(0.9, 0.55, 1.05, '#d8b860', x, y, z, 0.1); G.add(hb.mesh());
  const wb = D.batch({ r: 0.8 }); wb.box(3.0, 0.5, 1.5, '#7a5a3a', 0, 0.9, 0); for (const sx of [-1, 1]) wb.box(3.0, 0.4, 0.06, '#6a4a30', 0, 1.3, sx * 0.72); for (const [x, z] of [[1.1, 0.8], [1.1, -0.8], [-1.1, 0.8], [-1.1, -0.8]]) { wb.add(new THREE.TorusGeometry(0.5, 0.05, 6, 20), '#3a2a1e', x, 0.5, z); for (let i = 0; i < 6; i++) wb.add(new THREE.CylinderGeometry(0.018, 0.018, 0.98, 4), '#5a3a22', x, 0.5, z, 0, 0, i * 0.52); }
  wb.box(0.06, 0.06, 2.4, '#5a3a22', 2.6, 0.75, 0, Math.PI / 2); const wm = wb.mesh(); wm.position.set(-12.5, 0, 2); wm.rotation.y = 0.5; G.add(wm);
  // ranch house with porch (behind right)
  const hm = D.surf('wood', '#c4b090', 4, 2); box(7, 3.2, 5, hm, 6, 1.6, -13, G); const hr = box(7.8, 0.15, 3.4, roof, 6, 3.6, -14.3, G); hr.rotation.x = -0.5; const hr2 = box(7.8, 0.15, 3.4, roof, 6, 3.6, -11.7, G); hr2.rotation.x = 0.5;
  for (const sx of [-1, 1]) { box(1.0, 1.0, 0.05, glow('#ffd9a0', 0.35), 6 + sx * 2, 1.6, -10.47, G); } box(1.0, 2.0, 0.06, D.surf('wood', '#5a3a22', 1, 2), 6, 1.0, -10.47, G);
  // arch sign at the entrance (road comes from +x/+z)
  const ax = 8, az = 14; for (const sx of [-1, 1]) box(0.3, 5, 0.3, std('#5e4430'), ax + sx * 3.2, 2.5, az, G); box(7.2, 0.3, 0.3, std('#5e4430'), ax, 5.0, az, G);
  const st = canvasTex(1024, 220, (g) => { g.fillStyle = '#6a4a2c'; g.fillRect(0, 0, 1024, 220); g.strokeStyle = '#3a2614'; g.lineWidth = 3; for (let y = 0; y < 220; y += 44) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); } g.fillStyle = '#f2e4c0'; g.font = '128px Anton'; g.textAlign = 'center'; g.fillText('CALLAHAN RANCH', 512, 160); });
  const sg = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.1, 0.08), [std('#6a4a2c'), std('#6a4a2c'), std('#6a4a2c'), std('#6a4a2c'), new THREE.MeshStandardMaterial({ map: st, roughness: 0.8 }), new THREE.MeshStandardMaterial({ map: st, roughness: 0.8 })]); sg.position.set(ax, 4.2, az); sg.castShadow = true; G.add(sg);
  for (const sx of [-1, 1]) { const ch = cyl(0.015, 0.015, 0.55, std('#2a2a2a', 0.4, 0.8), ax + sx * 2.2, 4.85, az, G, 4); }
  // a cattle skull on the arch post, a water tower
  const tw = D.batch({ r: 0.85 }); for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) tw.box(0.14, 5, 0.14, '#5e4430', sx * 1.0, 2.5, sz * 1.0); tw.add(new THREE.CylinderGeometry(1.5, 1.5, 2.2, 18), '#7a5a3a', 0, 6.1, 0); tw.add(new THREE.ConeGeometry(1.7, 0.9, 18), '#4a4038', 0, 7.65, 0); for (const y of [5.3, 6.1, 6.9]) tw.add(new THREE.CylinderGeometry(1.52, 1.52, 0.06, 18), '#2a2a2a', 0, y, 0);
  const twm = tw.mesh(); twm.position.set(-14, 0, -2); G.add(twm); }
// the post Smoke is tied to (hitching post with a cross bar) and the bucking corral
{ const b = D.batch({ r: 0.9 }); b.box(0.22, 1.7, 0.22, '#5a4030', 0, 0.85, 0); b.add(new THREE.TorusGeometry(0.07, 0.015, 6, 12), '#3a3a3a', 0, 1.25, 0.12); const m = b.mesh(); m.position.copy(POST); scene.add(m); }
fence(ring(RCORRAL, 7.4, 22, 0.3), { flat: true });
fence([V(RAN.x + 4, 0, RAN.z + 14), V(RAN.x + 4, 0, RAN.z + 22), V(RAN.x - 10, 0, RAN.z + 22), V(RAN.x - 18, 0, RAN.z + 12)], { flat: true });

// ---------- cemetery on the hill under the ridge ----------
const CEMG = new THREE.Group(); CEMG.position.set(CEM.x, CEMY, CEM.z); scene.add(CEMG);
const GRAVE = V(CEM.x + 0.5, CEMY, CEM.z + 1.0);
const COFFIN = new THREE.Group(), MOUND = new THREE.Group(), SHOVEL = new THREE.Group();
{ const G = CEMG, b = D.batch({ r: 0.9 }); let s = 41; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  // white picket fence 16 x 12
  const pk = (x0, z0, x1, z1) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.32); for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), z = lerp(z0, z1, i / n); if (Math.abs(x) < 0.8 && z > 5) continue; b.box(0.07, 0.9, 0.04, '#e8e2d4', x, 0.45, z, Math.atan2(x1 - x0, z1 - z0)); b.add(new THREE.ConeGeometry(0.05, 0.1, 4), '#e8e2d4', x, 0.95, z); }
    for (const y of [0.3, 0.7]) b.add(new THREE.BoxGeometry(0.03, 0.07, Math.hypot(x1 - x0, z1 - z0)), '#ddd6c6', (x0 + x1) / 2, y, (z0 + z1) / 2, 0, Math.atan2(x1 - x0, z1 - z0), 0); };
  pk(-8, -6, 8, -6); pk(8, -6, 8, 6); pk(8, 6, -8, 6); pk(-8, 6, -8, -6);
  // old crosses and headstones
  for (let i = 0; i < 16; i++) { const x = -6.5 + (i % 6) * 2.4 + r() * 0.4, z = -4.6 + Math.floor(i / 6) * 2.2 + r() * 0.3; if (Math.abs(x - 0.5) < 1.8 && Math.abs(z - 1.0) < 2.2) continue;
    if (i % 3) { const lean = (r() - 0.5) * 0.2; b.add(new THREE.BoxGeometry(0.1, 1.1, 0.08), WOODC[i % 5], x, 0.5, z, 0, 0, lean); b.add(new THREE.BoxGeometry(0.6, 0.09, 0.08), WOODC[(i + 2) % 5], x - lean * 0.75, 0.8, z, 0, 0, lean); }
    else { b.add(new THREE.BoxGeometry(0.6, 0.8, 0.14), ['#8a8a86', '#9a9890', '#7a7a76'][i % 3], x, 0.38, z); b.add(new THREE.CylinderGeometry(0.3, 0.3, 0.14, 14, 1, false, 0, Math.PI), '#8a8a86', x, 0.78, z, Math.PI / 2, 0, Math.PI / 2); } }
  G.add(b.mesh());
  // dead tree
  const dt = D.batch({ r: 0.9 }); dt.add(new THREE.CylinderGeometry(0.12, 0.28, 4.5, 8), '#4a3a2c', 0, 2.25, 0); for (let i = 0; i < 6; i++) { const a = i * 1.1; dt.add(new THREE.CylinderGeometry(0.03, 0.08, 1.8, 5), '#4a3a2c', Math.cos(a) * 0.5, 3.4 + (i % 3) * 0.4, Math.sin(a) * 0.5, Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9); }
  const dtm = dt.mesh(); dtm.position.set(-6.5, 0, 4.5); G.add(dtm);
  // the open grave, mound, coffin with ropes, shovel
  const hole = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.02, 2.3), new THREE.MeshBasicMaterial({ color: '#1a120c' })); hole.position.set(GRAVE.x - CEM.x, 0.015, GRAVE.z - CEM.z); G.add(hole);
  const rim = D.batch({ r: 1 }); for (const [w, d, x, z] of [[1.3, 0.12, 0, 1.2], [1.3, 0.12, 0, -1.2], [0.12, 2.5, 0.6, 0], [0.12, 2.5, -0.6, 0]]) rim.box(w, 0.06, d, '#5a4030', x, 0.03, z); const rm = rim.mesh(); rm.position.copy(hole.position); G.add(rm);
  MOUND.position.set(GRAVE.x + 1.4, CEMY, GRAVE.z); scene.add(MOUND); const md = new THREE.Mesh(new THREE.SphereGeometry(0.8, 20, 12, 0, 6.3, 0, 1.4), D.surf('concrete', '#6a4a30', 2, 2)); md.scale.set(0.7, 0.45, 1.5); md.castShadow = md.receiveShadow = true; MOUND.add(md); MOUND.userData.m = md;
  const cw = D.surf('wood', '#6a4428', 1, 2); const cg = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.45, 2.0), cw); cg.castShadow = true; COFFIN.add(cg); const lid = box(0.66, 0.06, 2.04, std('#5a3a22', 0.6), 0, 0.25, 0, COFFIN); COFFIN.userData.ropes = [];
  for (const z of [-0.6, 0.6]) { const rp = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 5), std('#c8b088', 0.9)); COFFIN.add(rp); COFFIN.userData.ropes.push(rp); } scene.add(COFFIN);
  box(0.05, 1.0, 0.05, std('#7a5a3a'), 0, 0.5, 0, SHOVEL); const bl = box(0.24, 0.3, 0.03, std('#6a6a6e', 0.4, 0.7), 0, -0.1, 0, SHOVEL); const dirt = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), std('#5a3e28', 1)); dirt.position.set(0, -0.08, 0.06); dirt.scale.set(1, 0.6, 0.6); SHOVEL.add(dirt); SHOVEL.userData.dirt = dirt; scene.add(SHOVEL); }

// ---------- cabin interior (built far away; log walls, fireplace, bed, lamp, wife's photo) ----------
const INTG = new THREE.Group(); INTG.position.copy(INT); scene.add(INTG);
const INTL = {};
{ const G = INTG, W = 5.2, Dp = 4.2, H = 2.6, R = 0.13, lb = D.batch({ r: 0.9 }), lc = ['#8a6440', '#7a5634', '#946c46', '#6e4c30'];
  let k = 0; for (let y = R; y < H; y += R * 1.85) { k++; lb.add(new THREE.CylinderGeometry(R, R, W, 10), lc[k & 3], 0, y, -Dp / 2, 0, 0, Math.PI / 2); for (const sx of [-1, 1]) lb.add(new THREE.CylinderGeometry(R, R, Dp, 10), lc[(k + 1) & 3], sx * W / 2, y, 0, Math.PI / 2, 0, 0); }
  for (let x = -2; x <= 2; x += 1.3) lb.add(new THREE.BoxGeometry(0.18, 0.2, Dp), '#5a3e28', x, H, 0);
  G.add(lb.mesh()); const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, Dp + 2), D.surf('wood', '#6a4a30', 3, 3)); fl.rotation.x = -Math.PI / 2; fl.position.z = 1; fl.receiveShadow = true; G.add(fl);
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(W, Dp + 2), D.surf('wood', '#5a3e28', 3, 3)); ce.rotation.x = Math.PI / 2; ce.position.set(0, H + 0.1, 1); G.add(ce);
  // stone fireplace on the right wall with fire
  const stone = D.surf('brick', '#8a8276', 2, 2); box(0.6, H + 0.1, 1.6, stone, W / 2 - 0.3, H / 2, -0.6, G); box(0.62, 0.8, 0.9, new THREE.MeshBasicMaterial({ color: '#120c08' }), W / 2 - 0.3, 0.45, -0.6, G);
  INTL.fire = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.45, 8), glow('#ff9a3a', 2.2)); INTL.fire.position.set(W / 2 - 0.42, 0.3, -0.6); G.add(INTL.fire);
  INTL.fireL = new THREE.PointLight('#ff8a3a', 6, 7, 1.5); INTL.fireL.position.set(W / 2 - 0.9, 0.6, -0.6); G.add(INTL.fireL);
  box(0.8, 0.1, 1.9, std('#5a3e28'), W / 2 - 0.4, 1.3, -0.6, G);
  // bed against the back wall: frame, quilt (patchwork), pillow
  const quilt = canvasTex(512, 512, (g) => { const cs = ['#a3271f', '#e8d8b0', '#2f4a6a', '#c4862a', '#6a8a4a', '#8a5a7a']; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = cs[(i * 3 + j * 5) % 6]; g.fillRect(i * 64, j * 64, 64, 64); g.strokeStyle = 'rgba(40,20,10,0.5)'; g.lineWidth = 3; g.strokeRect(i * 64 + 2, j * 64 + 2, 60, 60); } });
  const bb = D.batch({ r: 0.7 }); bb.box(1.2, 0.35, 2.1, '#5a3a22', 0, 0.35, 0); bb.box(1.25, 1.1, 0.1, '#4a2e1a', 0, 0.55, -1.05); bb.box(1.25, 0.65, 0.1, '#4a2e1a', 0, 0.33, 1.05); for (const sx of [-0.6, 0.6]) for (const sz of [-1.05, 1.05]) bb.add(new THREE.CylinderGeometry(0.05, 0.05, sz < 0 ? 1.3 : 0.85, 8), '#4a2e1a', sx, sz < 0 ? 0.65 : 0.43, sz);
  const bm = bb.mesh(); const BED = new THREE.Group(); BED.position.set(-1.2, 0, -0.9); BED.add(bm); G.add(BED); INTL.bed = BED;
  const q = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.MeshStandardMaterial({ map: quilt, roughness: 1 })); q.scale.set(0.62, 0.3, 0.9); q.position.set(0, 0.7, 0.3); q.castShadow = q.receiveShadow = true; BED.add(q); INTL.quilt = q; box(0.8, 0.14, 0.4, std('#f0ead8', 1), 0, 0.62, -0.75, BED);
  // nightstand with an oil lamp (the light that dims), the wife's framed photo on the wall, rocking chair, hat on a peg, rug, window
  box(0.5, 0.6, 0.45, D.surf('wood', '#6a4428', 1, 1), -0.25, 0.3, -1.6, G); INTL.lampG = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), glow('#ffd08a', 2)); INTL.lampG.position.set(-0.25, 0.78, -1.6); G.add(INTL.lampG);
  cyl(0.09, 0.12, 0.1, std('#8a6a3a', 0.4, 0.6), -0.25, 0.65, -1.6, G); cyl(0.05, 0.08, 0.2, new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, roughness: 0.1 }), -0.25, 0.8, -1.6, G);
  INTL.lamp = new THREE.PointLight('#ffb868', 5, 8, 1.4); INTL.lamp.position.set(-0.25, 1.0, -1.4); INTL.lamp.castShadow = false; G.add(INTL.lamp);
  const photo = canvasTex(256, 320, (g) => { g.fillStyle = '#d8c8a0'; g.fillRect(0, 0, 256, 320); g.fillStyle = '#b8a47a'; g.fillRect(24, 24, 208, 272); g.fillStyle = '#5a4a3a'; g.beginPath(); g.ellipse(128, 300, 80, 110, 0, 0, 7); g.fill(); g.fillStyle = '#f4efe6'; g.strokeStyle = '#2a1e16'; g.lineWidth = 6; g.beginPath(); g.arc(128, 130, 62, 0, 7); g.fill(); g.stroke();
    g.fillStyle = '#4a3020'; g.beginPath(); g.arc(128, 112, 66, Math.PI, 0); g.fill(); g.beginPath(); g.arc(128, 54, 24, 0, 7); g.fill(); g.fillStyle = '#2a1e16'; for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(128 + sx * 22, 132, 7, 9, 0, 0, 7); g.fill(); } g.lineWidth = 5; g.beginPath(); g.arc(128, 150, 18, 0.3, Math.PI - 0.3); g.stroke(); });
  const fr = box(0.42, 0.52, 0.04, std('#4a2e1a', 0.6), -0.25, 1.65, -Dp / 2 + 0.16, G); const ph = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.44), new THREE.MeshStandardMaterial({ map: photo, roughness: 0.6 })); ph.position.set(-0.25, 1.65, -Dp / 2 + 0.185); G.add(ph);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.8), glow('#5a74b8', 0.55)); win.position.set(-W / 2 + 0.14, 1.5, 0.4); win.rotation.y = Math.PI / 2; G.add(win); for (const [w, h, z, y] of [[0.06, 0.9, 0.4, 0], [1.0, 0.06, 0.4, 0], [0.06, 0.9, -0.05, 0], [0.06, 0.9, 0.85, 0]]) { const m = box(0.05, h, w, std('#3a2a1e'), -W / 2 + 0.16, 1.5 + y, z, G); }
  INTL.moon = new THREE.SpotLight('#8aa0e0', 6, 8, 0.5, 0.6, 1.2); INTL.moon.position.set(-W / 2 - 0.5, 2.2, 0.4); INTL.moon.target.position.set(-1.2, 0.5, -0.4); G.add(INTL.moon, INTL.moon.target);
  D.rug(G, 0.6, 0.8, 1.8, 1.2, { c1: '#7a2a2a', c2: '#e0c890' });
  const rc = D.batch({ r: 0.8 }); rc.box(0.5, 0.05, 0.48, '#6a4428', 0, 0.42, 0); rc.box(0.5, 0.7, 0.05, '#6a4428', 0, 0.8, -0.24); for (const sx of [-0.23, 0.23]) { rc.box(0.04, 0.42, 0.04, '#5a3a22', sx, 0.21, 0.2); rc.box(0.04, 0.42, 0.04, '#5a3a22', sx, 0.21, -0.2); } const rcm = rc.mesh(); rcm.position.set(1.2, 0, 0.3); rcm.rotation.y = -0.6; G.add(rcm);
  const sh = D.batch({ r: 0.7 }); sh.box(1.2, 0.05, 0.25, '#5a3e28', 0, 0, 0); for (let i = 0; i < 5; i++) sh.add(new THREE.CylinderGeometry(0.06, 0.06, 0.18, 10), ['#a8c4c8', '#c8a060', '#8a4a3a', '#e8e0c8', '#6a7a4a'][i], -0.45 + i * 0.22, 0.12, 0); const shm = sh.mesh(); shm.position.set(1.0, 1.6, -Dp / 2 + 0.25); G.add(shm);
  INTL.hat = new THREE.Group(); INTL.hat.position.set(-2.05, 1.85, -Dp / 2 + 0.3); G.add(INTL.hat); }

// ---------- snow (particles round the camera) ----------
const SNOW = (() => { const n = 9000, pos = new Float32Array(n * 3), seed = []; let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n; i++) seed.push([r(), r(), r(), r()]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const flake = canvasTex(32, 32, (gg) => { const gr = gg.createRadialGradient(16, 16, 1, 16, 16, 15); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); gg.fillStyle = gr; gg.fillRect(0, 0, 32, 32); });
  const m = new THREE.Points(g, new THREE.PointsMaterial({ map: flake, color: '#ffffff', size: 0.07, transparent: true, depthWrite: false, opacity: 0.95, fog: false })); m.frustumCulled = false; scene.add(m);
  m.upd = (cam, t, k, wind = 4) => { m.visible = k > 0; if (!k) return; const N = Math.floor(n * k), B = 22; for (let i = 0; i < n; i++) { if (i >= N) { pos[i * 3 + 1] = -999; continue; } const [a, b, c, d] = seed[i];
      const x = ((a * B + t * wind * (0.8 + d * 0.4)) % B + B) % B - B / 2, y = ((b * B - t * (1.4 + d)) % B + B) % B - B / 2, z = ((c * B + Math.sin(t * 0.8 + d * 6) * 0.4) % B + B) % B - B / 2;
      pos[i * 3] = cam.x + x; pos[i * 3 + 1] = cam.y + y; pos[i * 3 + 2] = cam.z + z; } g.attributes.position.needsUpdate = true; }; return m; })();
const DUST = D.dust(scene, 0, 1.5, 0, 10, 3, 10, 500, { col: '#fff0d0', size: 0.02, opacity: 0.45 });

// ---------- faces ----------
const IK = '#17141a', WH = '#fbf7ef', PU = '#17141a', EX = 82, LW = 26;
const ringEyes = (g, pr = 22) => { for (const sd of [-1, 1]) { g.fillStyle = WH; g.strokeStyle = IK; g.lineWidth = 20; g.beginPath(); g.ellipse(sd * EX, -6, 68, 82, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = PU; g.beginPath(); g.arc(sd * EX, 0, pr, 0, 7); g.fill(); } };
const lidEyes = g => { for (const sd of [-1, 1]) { g.save(); g.beginPath(); g.rect(sd * EX - 60, -78, 120, 120); g.clip(); g.fillStyle = IK; g.beginPath(); g.ellipse(sd * EX + 3, -70, 27, 32, 0, 0, 7); g.fill(); g.restore();
  g.strokeStyle = IK; g.lineWidth = 14; g.beginPath(); g.moveTo(sd * EX - 36, -78); g.quadraticCurveTo(sd * EX, -84, sd * EX + 38, -76); g.stroke(); } };
const openEyes = g => { for (const sd of [-1, 1]) { g.fillStyle = IK; g.beginPath(); g.ellipse(sd * EX + 3, -56, 26, 34, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(sd * EX + 11, -66, 8, 0, 7); g.fill(); } };
const closedEyes = g => { g.strokeStyle = IK; g.lineWidth = 14; g.lineCap = 'round'; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * EX - 34, -64); g.quadraticCurveTo(sd * EX, -44, sd * EX + 36, -64); g.stroke(); } };
const squintEyes = g => { g.strokeStyle = IK; g.lineWidth = 16; g.lineCap = 'round'; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * EX - 36, -60); g.lineTo(sd * EX + 36, -64); g.stroke(); } };
const mFrownS = g => { g.strokeStyle = IK; g.lineWidth = 15; g.beginPath(); g.moveTo(-22, 100); g.quadraticCurveTo(2, 84, 26, 102); g.stroke(); };
const mSoft = g => { g.strokeStyle = IK; g.lineWidth = 15; g.lineCap = 'round'; g.beginPath(); g.moveTo(-30, 92); g.quadraticCurveTo(0, 116, 30, 92); g.stroke(); };
const mSoftOpen = g => { g.fillStyle = '#5c1212'; g.strokeStyle = IK; g.lineWidth = 12; g.beginPath(); g.moveTo(-28, 92); g.quadraticCurveTo(0, 88, 28, 92); g.quadraticCurveTo(0, 132, -28, 92); g.fill(); g.stroke(); };
const mWobble = g => { g.strokeStyle = IK; g.lineWidth = 14; g.lineCap = 'round'; g.beginPath(); g.moveTo(-30, 104); g.quadraticCurveTo(-15, 94, 0, 102); g.quadraticCurveTo(15, 110, 30, 100); g.stroke(); };
const mO = (g, r = 20, y = 108) => { g.strokeStyle = IK; g.lineWidth = 16; g.beginPath(); g.ellipse(0, y, r, r * 1.2, 0, 0, 7); g.stroke(); };
const mGrin = g => { g.fillStyle = '#5c1212'; g.strokeStyle = IK; g.lineWidth = 12; g.beginPath(); g.moveTo(-40, 88); g.quadraticCurveTo(0, 96, 40, 88); g.quadraticCurveTo(0, 140, -40, 88); g.fill(); g.stroke(); };
const sadBrows = g => { g.strokeStyle = IK; g.lineWidth = 18; g.lineCap = 'round'; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * (EX - 48), -122); g.lineTo(sd * (EX + 44), -104); g.stroke(); } };
const hardBrows = g => { g.strokeStyle = IK; g.lineWidth = 18; g.lineCap = 'round'; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * (EX - 46), -96); g.lineTo(sd * (EX + 44), -116); g.stroke(); } };
const upBrows = g => { g.strokeStyle = IK; g.lineWidth = 16; g.lineCap = 'round'; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * (EX - 40), -128); g.quadraticCurveTo(sd * EX, -146, sd * (EX + 42), -126); g.stroke(); } };
const tearDrops = (g, k = 1) => { g.fillStyle = '#8fd0ff'; g.strokeStyle = IK; g.lineWidth = 7; for (const sd of [-1, 1]) { const x = sd * EX + sd * 8, y = -30; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 22, y + 40 * k, x, y + 50 * k); g.quadraticCurveTo(x - 22, y + 40 * k, x, y); g.fill(); g.stroke(); } };
const sweat = g => { g.fillStyle = '#6cc3ff'; g.strokeStyle = IK; g.lineWidth = 8; g.beginPath(); g.moveTo(190, -150); g.quadraticCurveTo(222, -80, 190, -68); g.quadraticCurveTo(158, -80, 190, -150); g.fill(); g.stroke(); };
const FACES = {
  calm: g => { lidEyes(g); mFrownS(g); }, talk: g => { lidEyes(g); mSoftOpen(g); }, soft: g => { lidEyes(g); mSoft(g); }, softt: g => { lidEyes(g); mSoftOpen(g); },
  sad: g => { lidEyes(g); sadBrows(g); mWobble(g); }, sadt: g => { lidEyes(g); sadBrows(g); mSoftOpen(g); }, tears: g => { lidEyes(g); sadBrows(g); tearDrops(g); mWobble(g); }, tearsmile: g => { closedEyes(g); tearDrops(g, 0.8); mSoft(g); }, tearst: g => { lidEyes(g); sadBrows(g); tearDrops(g, 0.8); mSoftOpen(g); },
  wide: g => { ringEyes(g, 18); upBrows(g); mO(g); }, pale: g => { ringEyes(g, 14); upBrows(g); mWobble(g); sweat(g); }, stern: g => { lidEyes(g); hardBrows(g); mFrownS(g); }, sternt: g => { lidEyes(g); hardBrows(g); mSoftOpen(g); },
  grin: g => { openEyes(g); mGrin(g); }, smile: g => { openEyes(g); mSoft(g); }, look: g => { openEyes(g); mFrownS(g); }, sleep: g => { closedEyes(g); mSoft(g); }, pain: g => { squintEyes(g); sadBrows(g); mWobble(g); }, squint: g => { squintEyes(g); mFrownS(g); },
};
const moust = (colr) => g => { g.fillStyle = colr; g.strokeStyle = IK; g.lineWidth = 8; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(0, 60); g.quadraticCurveTo(sd * 46, 50, sd * 78, 98); g.quadraticCurveTo(sd * 50, 84, 0, 82); g.closePath(); g.fill(); g.stroke(); } };
const big = f => g => { g.translate(0, -24); g.scale(1.42, 1.22); f(g); };
const FSETS = {}; const mkSet = (name, extra) => { FSETS[name] = {}; for (const k in FACES) FSETS[name][k] = SR.faceTex(big(g => { FACES[k](g); if (extra) extra(g); }), false, true); };
mkSet('plain'); mkSet('grey', moust('#dcd8d0')); mkSet('dark', moust('#2a1e16'));
function face(c, mood) { const T = FSETS[c.fset || 'plain']; c.faceMesh.material.map = T[mood] || T.calm; }

// ---------- cast ----------
const base = { headCol: '#ffffff', headR: 0.3, bodyW: 0.82, headInk: 0.004, headInkClean: true, inkPx: 4.5, headLift: 0.78, headFwd: 0.55, flatHead: true, bodyInk: 0.02, headShape: 'rround', roundBottom: true, head: 'ball', face: () => {}, rick: true, armCol: '#17151a', legCol: '#17151a', shoeCol: '#141216', flatCloth: true, noodle: true, mitten: false, limbK: 0.5 };
const eli = SR.build({ ...base, jacket: '#6a4a30', jacket2: '#54392a', style: 'tunic', civil: true, details: ['collar', 'buttons', 'belt'], collarCol: '#d8ccb0', btn: '#c8b080', beltCol: '#2a1a10', shoeCol: '#3a2414' });
const eliW = SR.build({ ...base, bodyW: 0.86, jacket: '#5a4434', jacket2: '#463428', style: 'tunic', civil: true, details: ['collar', 'buttons'], collarCol: '#e8e0d0', btn: '#2a1a10', shoeCol: '#3a2414' });
const cal = SR.build({ ...base, jacket: '#8a2a22', jacket2: '#6e221c', style: 'tunic', civil: true, details: ['collar', 'buttons', 'belt'], collarCol: '#2a2a2a', btn: '#e8d8b0', beltCol: '#1a1a1a', shoeCol: '#2a1a10' });
const doc = SR.build({ ...base, jacket: '#2a2a30', jacket2: '#1e1e24', style: 'tunic', civil: true, details: ['collar', 'tie', 'buttons'], collarCol: '#f2efe6', tieCol: '#5a1e22', btn: '#c8b060' });
const hand1 = SR.build({ ...base, jacket: '#3a5a7a', jacket2: '#2e4a64', style: 'tunic', civil: true, details: ['collar', 'buttons'], collarCol: '#e8e0c8', btn: '#e8e0c8' });
const hand2 = SR.build({ ...base, jacket: '#b89a5a', jacket2: '#9a7e46', pattern: ['plaid', '#7a3a22'], style: 'tunic', civil: true, details: ['collar'], collarCol: '#e8e0c8' });
const MOURN = [['#1e1e22', 'side', '#3a2a1e'], ['#2a2228', 'bun', '#6a4428'], ['#22242a', 'short', '#8a8580'], ['#262022', 'bun', '#2a2420'], ['#1c1c20', 'short', '#4a3424']].map(([j, h, hc], i) => { const c = SR.build({ ...base, bodyW: h === 'bun' ? 0.88 : 0.82, jacket: j, jacket2: j, style: 'tunic', civil: true, details: h === 'bun' ? ['collar'] : ['collar', 'tie'], collarCol: '#e8e4dc', tieCol: '#0a0a0a' }); c.hairSpec = [h, hc]; return c; });
const preacher = SR.build({ ...base, jacket: '#141418', jacket2: '#101014', style: 'tunic', civil: true, details: ['collar'], collarCol: '#f4f2ec' });
const ALL = [eli, eliW, cal, doc, hand1, hand2, preacher, ...MOURN];
ALL.forEach((c, i) => { c.root.scale.setScalar(0.8); c.phase = i * 0.37; c.root.rotation.order = 'YXZ'; c.tint = c.hm.material.uniforms.base.value.clone(); });
MOURN.forEach((c, i) => c.root.scale.setScalar(0.74 + (i % 3) * 0.03));
eli.fset = eliW.fset = 'grey'; cal.fset = doc.fset = 'dark';
ALL.forEach(c => face(c, 'calm'));
D.dressChar(eli, { hair: { style: 'short', col: '#d4d0c8' }, scarf: '#a3271f', cuffs: '#e0d6c0' });
D.dressChar(eliW, { hair: { style: 'short', col: '#d4d0c8' }, scarf: '#a3271f', lapels: true, cuffs: '#c8b898' });
D.dressChar(cal, { hair: { style: 'short', col: '#2a1e16' }, watch: true, pocket: true });
D.dressChar(doc, { hair: { style: 'side', col: '#9a948c' }, lapels: true, pocket: 'pen', watch: true });
D.dressChar(hand1, { hair: { style: 'short', col: '#6a4428' }, scarf: '#d8b040' }); D.dressChar(hand2, { hair: { style: 'short', col: '#2a1e16' }, cuffs: true });
D.dressChar(preacher, { hair: { style: 'side', col: '#c8c4bc' }, buttons2: '#2a2a2a' });
MOURN.forEach(c => D.dressChar(c, { hair: { style: c.hairSpec[0], col: c.hairSpec[1] }, ...(c.hairSpec[0] === 'bun' ? { scarf: '#2a2a2e' } : { lapels: true }) }));
// hats: cowboy hats (curled brim), bowler, preacher's flat hat
const inkMat = new THREE.MeshBasicMaterial({ color: '#141216', side: THREE.BackSide });
function addTo(parent, mesh, ink = 1.05) { parent.add(mesh); if (ink) { const h = new THREE.Mesh(mesh.geometry, inkMat); h.scale.setScalar(ink); mesh.add(h); } mesh.castShadow = true; return mesh; }
const feltTex = (c) => canvasTex(256, 256, (g) => { g.fillStyle = c; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 3000; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.06)'; g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); } });
function cowboyHat(parent, colr, o = {}) { const r = 0.3, m = SR.toon('#ffffff', { rim: 0.5, map: feltTex(colr) }), G = new THREE.Group(); parent.add(G);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r * 0.9, r * 0.72, 28), m); crown.position.y = r * 1.02; crown.scale.z = 0.86; addTo(G, crown, 1.04);
  const dent = new THREE.Mesh(new THREE.SphereGeometry(r * 0.5, 20, 10), SR.toon(new THREE.Color(colr).multiplyScalar(0.7).getStyle(), { rim: 0.2 })); dent.scale.set(0.7, 0.18, 1.0); dent.position.y = r * 1.39; G.add(dent);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.905, r * 0.905, 0.05, 28, 1, true), SR.toon(o.band || '#2a1a10', { rim: 0.2 })); band.position.y = r * 0.76; band.scale.z = 0.86; G.add(band);
  const pts = [[r * 0.8, 0.0], [r * 1.25, 0.0], [r * 1.7, 0.012], [r * 1.95, 0.05]].map(([a, b]) => new THREE.Vector2(a, b)); const bg = new THREE.LatheGeometry(pts, 48);
  const p = bg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, p.getY(i) + r * 0.28 * Math.pow(Math.abs(x) / (r * 1.95), 3) - r * 0.08 * Math.pow(z / (r * 1.95), 2)); p.setZ(i, z * 1.08); } bg.computeVertexNormals();
  const brim = new THREE.Mesh(bg, SR.toon('#ffffff', { rim: 0.4, map: feltTex(colr), side: THREE.DoubleSide })); brim.position.y = r * 0.68; addTo(G, brim, 1.03); return G; }
function bowler(parent, colr) { const r = 0.3, m = SR.toon(colr, { rim: 0.5 }); const d = new THREE.Mesh(new THREE.SphereGeometry(r * 0.9, 28, 14, 0, 6.3, 0, Math.PI / 2), m); d.position.y = r * 0.72; addTo(parent, d, 1.04);
  const b = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.25, r * 1.25, 0.018, 28), m); b.position.y = r * 0.72; addTo(parent, b, 1.03); }
function flatHat(parent, colr) { const r = 0.3, m = SR.toon(colr, { rim: 0.5 }); const c = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.8, r * 0.88, r * 0.5, 24), m); c.position.y = r * 0.95; addTo(parent, c, 1.04); const b = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.6, r * 1.6, 0.018, 28), m); b.position.y = r * 0.72; addTo(parent, b, 1.03); }
cowboyHat(eli.head, '#9a7a52'); eliW.hatG = cowboyHat(eliW.head, '#9a7a52'); cowboyHat(cal.head, '#2a2420', { band: '#8a6a3a' }); cowboyHat(hand1.head, '#c8b088'); cowboyHat(hand2.head, '#6a5038');
bowler(doc.head, '#1e1e22'); flatHat(preacher.head, '#141418'); cowboyHat(INTL.hat, '#9a7a52').rotation.x = -0.3;
[MOURN[0], MOURN[2], MOURN[4]].forEach(c => flatHat(c.head, '#1a1a1e'));
// doctor's bag, coffee mug, coins, cane, whip, rope (halter / lead), arm slings
const PROP = {};
{ const bag = new THREE.Group(); const m = std('#1a1412', 0.5); const b = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.16), m); b.castShadow = true; bag.add(b); const h = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 12, Math.PI), std('#2a2a2a', 0.4)); h.position.y = 0.11; bag.add(h); scene.add(bag); PROP.bag = bag; }
{ const mug = new THREE.Group(); const m = std('#4a5a6a', 0.35, 0.4); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.1, 14), m); mug.add(c); const hh = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 6, 12), m); hh.position.x = 0.05; mug.add(hh); const cf = new THREE.Mesh(new THREE.CircleGeometry(0.04, 14), std('#2a1408', 0.3)); cf.rotation.x = -Math.PI / 2; cf.position.y = 0.045; mug.add(cf); scene.add(mug); PROP.mug = mug;
  const st = canvasTex(64, 128, (g) => { const gr = g.createLinearGradient(0, 128, 0, 0); gr.addColorStop(0, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(26, 128); g.bezierCurveTo(10, 90, 50, 60, 30, 0); g.lineTo(40, 0); g.bezierCurveTo(60, 60, 20, 90, 38, 128); g.fill(); });
  PROP.steam = new THREE.Sprite(new THREE.SpriteMaterial({ map: st, transparent: true, depthWrite: false })); PROP.steam.scale.set(0.12, 0.25, 1); scene.add(PROP.steam); }
{ const coins = new THREE.Group(); const gm = std('#c8a040', 0.3, 0.9); for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.005, 16), gm); c.position.set((i % 3 - 1) * 0.03, Math.floor(i / 3) * 0.006, (i % 2) * 0.02); c.rotation.z = (i % 2) * 0.2; coins.add(c); }
  const bill = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.065), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, map: canvasTex(300, 130, (g) => { g.fillStyle = '#c8d4b0'; g.fillRect(0, 0, 300, 130); g.strokeStyle = '#2f5a3a'; g.lineWidth = 8; g.strokeRect(6, 6, 288, 118); g.fillStyle = '#2f5a3a'; g.font = '56px Anton'; g.fillText('10', 18, 64); g.textAlign = 'center'; g.font = '26px InterB'; g.fillText('UNITED STATES', 150, 112); g.beginPath(); g.ellipse(150, 58, 30, 38, 0, 0, 7); g.stroke(); }) }));
  bill.rotation.x = -Math.PI / 2; bill.position.set(0, -0.004, 0); coins.add(bill); scene.add(coins); PROP.coins = coins; }
{ const cane = new THREE.Group(); const m = std('#5a3a22', 0.5); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.8, 8), m); s.position.y = -0.4; cane.add(s); const h = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.014, 6, 12, Math.PI), m); h.position.set(0.05, 0, 0); cane.add(h); scene.add(cane); PROP.cane = cane; }
{ const whip = new THREE.Group(); const m = std('#3a2414', 0.6); const pts = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * 6.283 * 2.2; pts.push(V(Math.cos(a) * 0.12, -i * 0.012 - 0.1, Math.sin(a) * 0.12)); } whip.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.008, 5), m)); const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.012, 0.28, 8), m); hd.position.y = 0.04; whip.add(hd); scene.add(whip); PROP.whip = whip; }
// a rope between two world points (halter, lead rope, coffin ropes)
const ROPES = []; function rope(a, b, i = 0, col = '#c8b088') { if (!ROPES[i]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 6), std(col, 0.9)); m.castShadow = true; scene.add(m); ROPES[i] = m; } const m = ROPES[i]; m.visible = true;
  const d = b.clone().sub(a), Lh = d.length(); m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(1, Lh, 1); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); }
const SLINGS = [hand1, hand2].map(c => { const s = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 3), std('#f4f0e8', 0.95)); s.rotation.set(Math.PI, 0, 0); s.scale.z = 0.3; c.torso.add(s); s.position.set(0.0, 0.18, 0.24); const st = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.012, 4, 20), std('#f4f0e8')); st.rotation.set(0.2, 0, 0.6); st.position.set(0, 0.35, 0.05); c.torso.add(st); return [s, st]; });

// ---------- Smoke (and Eli's old horse in the photo is not needed) ----------
const smoke = makeHorse({ SR, col: '#26242c', scale: 0.86, burns: true }); scene.add(smoke.root);
// rider IK: seat the person on the saddle, legs down the horse's sides, hands to the reins
const ROTF = c => V(0, 0, 1).applyQuaternion(c.root.quaternion).normalize(), ROTL = c => V(1, 0, 0).applyQuaternion(c.root.quaternion).normalize();
// armK: reach toward target by k (0..1) from wherever the pose put the hand, so a raised arm eases up instead of popping in one frame
const armK = (c, s, target, k = 1) => { if (k <= 0) return; arm(c, s, k >= 1 ? target : SR.wp(c.bone(s + 'Hand')).lerp(target, ease(k))); };
const win = (t, a, b, r = 0.3) => clamp(Math.min((t - a) / r, (b - t) / r));
const arm = (c, s, target, hint) => SR.limb(c, s + 'Arm', s + 'ForeArm', s + 'Hand', target, hint || V(0, 0, 0).addScaledVector(ROTL(c), (s === 'Left' ? 1 : -1) * 0.7).add(V(0, -0.6, 0)).addScaledVector(ROTF(c), -0.3).normalize());
const leg = (c, s, target, hint) => SR.limb(c, s + 'UpLeg', s + 'Leg', s + 'Foot', target, hint || ROTF(c).add(V(0, 0.25, 0)).normalize());
const headC = c => c.head.getWorldPosition(new THREE.Vector3());
const UP = V(0, 1, 0);
function place(c, P, ry = 0) { c.root.visible = true; c.root.rotation.set(0, ry, 0); c.root.position.copy(P); c.root.updateMatrixWorld(true); }
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
function idle(c, t, clip = 'idle', k = 1) { SR.clipAt(c, clip, t + c.phase * 3); const f = ROTF(c); SR.rotWorld(c.bone('LeftArm'), f, 0.5 * k); SR.rotWorld(c.bone('RightArm'), f, -0.5 * k); c.root.updateMatrixWorld(true); }
function hips(c, dy = 0, fwd = 0) { const h = c.bone('Hips'); const p = SR.wp(h).add(V(0, dy, 0)).add(ROTF(c).multiplyScalar(fwd)); h.position.copy(h.parent.worldToLocal(p)); h.updateMatrixWorld(true); }
function headTurn(c, yaw = 0, pitch = 0) { const hb = c.bone('Head'); if (yaw) SR.rotWorld(hb, UP, yaw); if (pitch) SR.rotWorld(hb, ROTL(c), pitch); }
function headLook(c, P, k = 1, max = 1.1) { const hc = headC(c), d = P.clone().sub(hc), f = ROTF(c); let y = Math.atan2(d.x, d.z) - Math.atan2(f.x, f.z); y = clamp(Math.atan2(Math.sin(y), Math.cos(y)), -max, max);
  const pitch = clamp(-Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.6, 0.7); headTurn(c, y * k, pitch * k); }
function lean(c, a) { SR.rotWorld(c.bone('Spine'), ROTL(c), a); }
function sit(c, t, seatY, floorY, o = {}) { SR.reset(c); const hy = SR.wp(c.bone('Hips')).y; hips(c, seatY + 0.06 - hy, -0.08); lean(c, -(o.lean ?? 0.06));
  const F = ROTF(c), R = ROTL(c), O = c.root.position; SR.rotWorld(c.bone('Spine1'), ROTL(c), Math.sin(t * 1.3 + c.phase) * 0.006);
  for (const [s, sd] of [['Left', 1], ['Right', -1]]) leg(c, s, O.clone().addScaledVector(F, o.legF ?? 0.3).addScaledVector(R, sd * 0.1).setY(floorY + 0.05), F.clone().add(V(0, 0.4, 0)));
  if (!o.noArms) { const lap = SR.wp(c.bone('Hips')).addScaledVector(F, 0.2).add(V(0, 0.12, 0)); arm(c, 'Left', lap.clone().addScaledVector(R, 0.08), R.clone().add(V(0, -0.4, 0))); arm(c, 'Right', lap.clone().addScaledVector(R, -0.08), R.clone().negate().add(V(0, -0.4, 0))); } }
function ride(c, H, t, o = {}) { const S = H.seat(); const fwd = V(0, 0, 1).applyQuaternion(H.root.quaternion); place(c, S.pos.clone().add(V(0, -0.5, 0)), Math.atan2(fwd.x, fwd.z)); SR.reset(c);
  const hy = SR.wp(c.bone('Hips')).y; hips(c, S.pos.y + 0.08 - hy, 0); lean(c, o.lean ?? 0.1); const F = ROTF(c), R = ROTL(c), hp = SR.wp(c.bone('Hips'));
  for (const [s, sd] of [['Left', 1], ['Right', -1]]) leg(c, s, hp.clone().addScaledVector(R, sd * 0.36).add(V(0, -0.5, 0)).addScaledVector(F, 0.12), F.clone().add(V(0, 0.2, 0)).addScaledVector(R, sd * 0.4));
  if (!o.noArms) { const rein = H.seat().pos.add(V(0, 0.3, 0)).addScaledVector(F, 0.35); arm(c, 'Left', rein.clone().addScaledVector(R, 0.07)); arm(c, 'Right', rein.clone().addScaledVector(R, -0.07)); }
  c.root.updateMatrixWorld(true); }
function lying(c, P, ry, o = {}) { place(c, P.clone().add(V(0, o.dy ?? 0.12, 0)), ry); SR.reset(c); c.root.rotation.x = -Math.PI / 2 + (o.tilt || 0); c.root.rotation.z = o.roll || 0; c.root.updateMatrixWorld(true);
  const F = ROTF(c), R = ROTL(c); const hp = SR.wp(c.bone('Hips')); for (const [s, sd] of [['Left', 1], ['Right', -1]]) leg(c, s, hp.clone().addScaledVector(F, -0.0).add(V(0, 0, 0)).addScaledVector(V(0, 1, 0).applyQuaternion(c.root.quaternion), -0.62).addScaledVector(R, sd * 0.1));
  const ch = SR.wp(c.bone('Spine2')); arm(c, 'Left', ch.clone().addScaledVector(R, 0.22).add(V(0, 0.05, 0)).addScaledVector(V(0, 1, 0).applyQuaternion(c.root.quaternion), -0.25)); arm(c, 'Right', ch.clone().addScaledVector(R, -0.22).add(V(0, 0.05, 0)).addScaledVector(V(0, 1, 0).applyQuaternion(c.root.quaternion), -0.25)); }
const WALKD = SR.CLIPS.walk.duration, STRIDE = c => 1.5 * c.root.scale.x;
function polyAt(P, s) { let acc = 0; for (let i = 0; i < P.length - 1; i++) { const d = P[i].distanceTo(P[i + 1]); if (s <= acc + d || i === P.length - 2) { const k = clamp((s - acc) / Math.max(d, 1e-4)); const dir = P[i + 1].clone().sub(P[i]).setY(0); return { p: vl(P[i], P[i + 1], k), dir: dir.lengthSq() > 1e-6 ? dir.normalize() : V(0, 0, 1) }; } acc += d; } }
const polyLen = P => P.reduce((a, p, i) => (i ? a + p.distanceTo(P[i - 1]) : 0), 0);
function walkAlong(c, P, s, o = {}) { const r = polyAt(P, s); r.p.y = o.y ?? hT(r.p.x, r.p.z); place(c, r.p, o.ry ?? Math.atan2(r.dir.x, r.dir.z)); SR.clipAt(c, o.clip || 'walk', (s / STRIDE(c)) * WALKD * (o.k || 1) + c.phase); return r; }
// horse along a path: gait cycle length on the ground (stance stroke / stance share × scale)
const CYC = { walk: 0.4 / 0.62, trot: 0.56 / 0.48, gallop: 0.84 / 0.36 };
function hPlace(H, P, ry, o = {}) { H.root.visible = true; H.root.position.set(P.x, o.y ?? hT(P.x, P.z), P.z); H.root.rotation.set(o.pitch || 0, ry, 0); }
function hAlong(H, P, s, gait, t, o = {}) { const r = polyAt(P, s); const ahead = polyAt(P, s + 1.2); const pitch = -Math.atan2(hT(ahead.p.x, ahead.p.z) - hT(r.p.x, r.p.z), 1.2) * 0.7;
  hPlace(H, r.p, Math.atan2(r.dir.x, r.dir.z), { pitch: o.flat ? 0 : pitch, y: o.y }); H.pose(t, { gait, phase: s / (CYC[gait] * H.root.scale.x), ...o.pose }); return r; }
function onBone(obj, c, bone, off = V(0, 0, 0), rot = null) { c.root.updateMatrixWorld(true); const b = c.bone(bone); obj.visible = true; obj.position.copy(b.localToWorld(off.clone())); const q = b.getWorldQuaternion(new THREE.Quaternion()); obj.quaternion.copy(q); if (rot) obj.rotateX(rot[0]).rotateY(rot[1]).rotateZ(rot[2]); }
const handP = (c, s = 'Right') => SR.wp(c.bone(s + 'Hand'));
const shakeHands = (c, t, k = 1) => { for (const s of ['Left', 'Right']) SR.rotWorld(c.bone(s + 'Hand'), ROTF(c), Math.sin(t * 13 + (s === 'Left' ? 1 : 0)) * 0.07 * k); };

// ---------- camera, shots ----------
let focus = V(0, 1, 0), shadowR = 14, dofOn = null;
function look(p, tg, fov = 40, roll = 0) { camera.position.copy(p); camera.up.set(0, 1, 0); camera.lookAt(tg); if (roll) camera.rotateZ(roll); camera.fov = fov; camera.aspect = WW / HH; camera.updateProjectionMatrix(); focus = tg.clone(); }
const lookS = (s, roll = 0) => look(s.pos, s.target, s.fov, roll);
const frm = (subs, o) => CAMK.frame(camera, subs, { aspect: WW / HH, ...o });
const mv = (t, t0, t1, A, B) => CAMK.move(t, t0, t1, A, B, { maxSpeed: 0.5 });
function two(subs, a, b, o = {}) { const pa = a.isVector3 ? a : a.root ? a.root.position : a.position, pb = b.isVector3 ? b : b.root ? b.root.position : b.position; const d = pb.clone().sub(pa).setY(0).normalize(); let p = V(-d.z, 0, d.x); if (o.toward && p.dot(o.toward) < 0) p.negate();
  return frm(subs, { size: o.size || 'full', dir: Math.atan2(p.x, p.z) + (o.turn || 0), height: o.height ?? 1.0, fov: o.fov || 38, minDist: o.minDist, offset: o.offset, lookK: o.lookK }); }
const dof = (dist, a = 0.01) => { dofOn = [dist, a]; }; const dofA = (a = 0.008) => dof(camera.position.distanceTo(focus), a);
const hand = (t, a = 1) => V(Math.sin(t * 0.9) * 0.03 * a + Math.sin(t * 1.7 + 1) * 0.015 * a, Math.sin(t * 1.1 + 2) * 0.02 * a, 0);
const SHOTS = []; const shot = (t0, fn, o = {}) => SHOTS.push({ t0, fn, look: 'spring', ...o });
let OV = null;
function resetScene() { ALL.forEach(c => { c.root.visible = false; c.root.rotation.set(0, 0, 0); SR.rest(c); }); eliW.hatG.visible = true;
  Object.values(PROP).forEach(o => (o.visible = false)); ROPES.forEach(r => (r.visible = false)); SLINGS.flat().forEach(s => (s.visible = false));
  smoke.root.visible = false; smoke.root.rotation.set(0, 0, 0); smoke.setBurns(false); COFFIN.visible = false; SHOVEL.visible = false; MOUND.userData.m.scale.set(0.7, 0.45, 1.5);
  GATE.rotation.y = Math.atan2(CPTS[1].x - CPTS[0].x, CPTS[1].z - CPTS[0].z); LANTERN.light.intensity = 0; LANTERN.inside.intensity = 0; LANTERN.win.forEach(w => w.material.color.set('#ffcf8a').multiplyScalar(0.35)); LANTERN.lamp.material.color.set('#ffcf8a').multiplyScalar(0.8);
  INTL.lamp.intensity = 5; INTL.lampG.visible = true; INTL.fireL.intensity = 6;
  dofOn = null; shadowR = 14; OV = null; U.uFade.value = 0; U.uLift.value.set(0, 0, 0); camera.up.set(0, 1, 0); DUST.visible = false; }
function nightLamps(k = 1) { LANTERN.light.intensity = 6 * k; LANTERN.inside.intensity = 3 * k; LANTERN.win.forEach(w => w.material.color.set('#ffcf8a').multiplyScalar(0.35 + 1.6 * k)); LANTERN.lamp.material.color.set('#ffcf8a').multiplyScalar(0.8 + 2.4 * k); }
// 2D overlays
const S2 = () => WW / 1080;
function cardOV(text, t0, t1, y = 0.13, size = 100, col = '#f4e6c4', font = 'Anton') { return (g, t) => { if (t < t0 || t > t1) return; const S = S2(), a = clamp((t - t0) / 0.25) * clamp((t1 - t) / 0.25), pop = 1 + 0.12 * (1 - ease((t - t0) / 0.25)); g.save(); g.globalAlpha = a; g.translate(WW / 2, HH * y); g.scale(pop, pop); g.font = `${size * S}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = 14 * S; g.strokeStyle = 'rgba(0,0,0,0.85)'; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); }; }
function flashOV(t0, d = 0.12, col = '#fff') { return (g, t) => { const a = clamp(1 - Math.abs(t - t0) / d); if (a <= 0) return; g.save(); g.globalAlpha = a * 0.85; g.fillStyle = col; g.fillRect(0, 0, WW, HH); g.restore(); }; }
function whiteOV(k) { return (g) => { if (k <= 0) return; g.save(); g.globalAlpha = k; g.fillStyle = '#e8eef4'; g.fillRect(0, 0, WW, HH); g.restore(); }; }
// thought bubbles for "his late wife / the old days / the stars": round bubble with a little ink drawing
function bubbleOV(t0, t1, x, y, draw) { return (g, t) => { if (t < t0 || t > t1) return; const S = S2(), a = clamp((t - t0) / 0.2) * clamp((t1 - t) / 0.2), pop = 0.7 + 0.3 * ease((t - t0) / 0.25); g.save(); g.globalAlpha = a; g.translate(WW * x, HH * y); g.scale(pop * S, pop * S);
  g.fillStyle = '#fbf7ef'; g.strokeStyle = '#17141a'; g.lineWidth = 9; for (const [cx, cy, r] of [[-120, 190, 18], [-90, 150, 28]]) { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); g.stroke(); }
  g.beginPath(); for (let i = 0; i < 12; i++) { const a2 = i / 12 * 6.283; g.arc(Math.cos(a2) * 125, Math.sin(a2) * 100, 42, a2 - 1.2, a2 + 1.2); } g.closePath(); g.fill(); g.stroke(); draw(g); g.restore(); }; }
const both = (...fs) => (g, t) => fs.forEach(f => f && f(g, t));
const drawWife = g => { g.fillStyle = '#d8c8a0'; g.strokeStyle = '#5a3a22'; g.lineWidth = 8; g.beginPath(); g.ellipse(0, 0, 70, 84, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#4a3020'; g.beginPath(); g.arc(0, -8, 40, Math.PI, 0); g.fill(); g.beginPath(); g.arc(0, -46, 16, 0, 7); g.fill(); g.fillStyle = '#fbf7ef'; g.strokeStyle = '#17141a'; g.lineWidth = 5; g.beginPath(); g.arc(0, 2, 34, 0, 7); g.fill(); g.stroke();
  g.fillStyle = '#17141a'; for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(sx * 12, -2, 4, 6, 0, 0, 7); g.fill(); } g.beginPath(); g.arc(0, 12, 10, 0.3, Math.PI - 0.3); g.stroke(); g.fillStyle = '#5a2a3a'; g.beginPath(); g.ellipse(0, 62, 46, 22, 0, Math.PI, 0); g.fill(); g.fillStyle = '#c4161c'; g.beginPath(); g.moveTo(52, -60); g.bezierCurveTo(52, -78, 78, -78, 78, -60); g.bezierCurveTo(78, -48, 62, -40, 65, -34); g.bezierCurveTo(62, -40, 52, -48, 52, -60); g.fill(); };
const drawOld = g => { g.fillStyle = '#e8b060'; g.beginPath(); g.arc(50, -30, 22, 0, 7); g.fill(); g.fillStyle = '#8a7a5a'; g.beginPath(); g.moveTo(-110, 40); g.lineTo(-40, -20); g.lineTo(10, 30); g.lineTo(60, -10); g.lineTo(110, 40); g.fill();
  g.fillStyle = '#17141a'; const cow = (x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.ellipse(0, 0, 26, 14, 0, 0, 7); g.fill(); g.fillRect(-20, 6, 5, 18); g.fillRect(14, 6, 5, 18); g.beginPath(); g.ellipse(28, -6, 9, 7, 0, 0, 7); g.fill(); g.lineWidth = 3; g.strokeStyle = '#17141a'; g.beginPath(); g.moveTo(30, -12); g.lineTo(42, -22); g.moveTo(26, -12); g.lineTo(18, -24); g.stroke(); g.restore(); };
  cow(-55, 45, 0.9); cow(-5, 55, 1.0); cow(45, 48, 0.8); g.fillStyle = '#6a4a2a'; g.beginPath(); g.ellipse(-80, 0, 30, 6, 0, 0, 7); g.fill(); g.fillRect(-92, -22, 24, 22); };
const drawStars = g => { g.fillStyle = '#1a2448'; g.beginPath(); g.ellipse(0, 0, 112, 86, 0, 0, 7); g.fill(); const star = (x, y, r) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); };
  g.fillStyle = '#ffe680'; star(-50, -30, 18); star(30, -45, 12); star(60, 10, 16); star(-10, 20, 10); star(-70, 30, 8); star(10, -10, 6); g.fillStyle = '#f4f0dc'; g.beginPath(); g.arc(70, -40, 18, 0, 7); g.fill(); g.fillStyle = '#1a2448'; g.beginPath(); g.arc(78, -46, 16, 0, 7); g.fill(); };

// common set-ups
const CABFRONT = V(CAB.x - 4, 0, CAB.z - 4 + 2.5 + 1.0);   // porch centre
const PORCHY = 0.18;
const RCH = () => { const rc = CABIN.userData.rc; rc.updateMatrixWorld(true); return rc.localToWorld(V(0, 0, 0)); };
function rocking(c, t, mood = 'calm', o = {}) { const rc = CABIN.userData.rc, a = Math.sin(t * 1.3) * 0.06 * (o.rock ?? 1); rc.rotation.x = a; rc.updateMatrixWorld(true); const P = rc.localToWorld(V(0, 0, 0.0)); place(c, V(P.x, PORCHY, P.z), CABIN.rotation.y + rc.rotation.y); sit(c, t, PORCHY + 0.42 + 0.18, PORCHY, { lean: -0.12 + a }); face(c, mood); }
function rcReset() { CABIN.userData.rc.rotation.x = 0; }
const FENCE_SEAT = (() => { const p = vl(CPTS[5], CPTS[6], 0.5); const d = p.clone().sub(CORRAL).setY(0).normalize(); return { p, out: d, ry: Math.atan2(-d.x, -d.z) }; })();   // Eli's morning spot, facing into the corral
function onFence(c, t, mood = 'calm') { const S = FENCE_SEAT; place(c, S.p.clone().addScaledVector(S.out, 0.12), S.ry); sit(c, t, 1.1, 0.55, { lean: 0.04, legF: 0.15 }); face(c, mood); return c; }
const corralP = (a, r) => V(CORRAL.x + Math.cos(a) * r, 0, CORRAL.z + Math.sin(a) * r);

// ======================= SHOTS =======================
if (!Q.has('cam')) {
const lk = { look: 'spring' };
// 0. title: crane down over the plains at sunrise to the cabin and corral
shot(0, (t) => { const u = eio(t / L(2)); const T0 = V(CAB.x + 2, 2, CAB.z); look(V(lerp(40, 30, u), lerp(34, 9, u), lerp(70, 40, u)), V(lerp(-10, 2, u), lerp(14, 2.5, u), lerp(-60, 0, u)), 40); WMILL.userData.rot.rotation.z = t * 1.2; shadowR = 40;
  hPlace(smoke, corralP(-0.6, 3), 1.2); smoke.pose(t, { tail: 0.5 }); place(eli, V(CABFRONT.x + 1.5, PORCHY, CABFRONT.z + 0.4), 0.6); idle(eli, t, 'sad_pose'); face(eli, 'calm');
  OV = both(cardOV('THE COWBOY', 0.1, L(1) - 0.05, 0.12, 120, '#f4ead2'), cardOV('AND THE WILD HORSE', 0.25, L(1) - 0.05, 0.19, 90, '#ffcf3a'), cardOV('WYOMING, 1884', L(1), L(2) + 0.3, 0.13, 96, '#f4ead2')); }, { look: 'morning' });
// 2. Eli Turner, 64: on the porch in the rocking chair, slow push
shot(L(2), (t) => { const u = u01(t, L(2), L(3)); rocking(eli, t, 'calm'); const A = frm([eli], { size: 'full', dir: 0.25, height: 1.0, fov: 38 }), B = frm([eli], { size: 'full', dir: 0.1, height: 0.9, fov: 34 }); lookS(mv(t, L(2), L(3), A, B)); dofA(0.006);
  OV = cardOV('ELI TURNER, 64', L(2) + 0.2, L(3), 0.13, 92, '#f4ead2'); }, { look: 'morning' });
// 3. fifty years on horseback: an old worn saddle on the porch rail, Eli's hand on it; wide with the empty corral
shot(L(3), (t) => { const u = u01(t, L(3), L(4)); place(eli, V(CABFRONT.x + 2.6, PORCHY, CABFRONT.z + 0.6), 0.9); idle(eli, t); face(eli, 'soft'); headLook(eli, CORRAL.clone().add(V(0, 1, 0)), 0.8);
  const A = frm([eli], { size: 'wide', dir: -0.9, height: 1.6, fov: 40, offset: V(1.5, 0, 0) }); const B = frm([eli], { size: 'wide', dir: -0.75, height: 1.3, fov: 38, offset: V(1.5, 0, 0) }); lookS(mv(t, L(3), L(4), A, B)); shadowR = 20;
  OV = cardOV('50 YEARS IN THE SADDLE', L(3) + 0.3, L(4), 0.13, 84, '#ffcf3a'); }, { look: 'morning' });
// 4. hands shook, back ached: he lifts the bucket, hands shaking, a hand to his back
shot(L(4), (t) => { const u = u01(t, L(4), L(5)); const P = V(CABFRONT.x + 3.4, 0, CABFRONT.z + 2.2); place(eli, P, -0.3); SR.reset(eli); idle(eli, t, 'sad_pose'); lean(eli, 0.22); face(eli, t > wt(4, 'back') ? 'pain' : 'sad');
  const F = ROTF(eli), R = ROTL(eli); arm(eli, 'Right', P.clone().addScaledVector(F, 0.32).add(V(0, 0.72, 0)).addScaledVector(R, -0.15)); arm(eli, 'Left', vl(P.clone().addScaledVector(F, 0.3).add(V(0, 0.7, 0)).addScaledVector(R, 0.15), SR.wp(eli.bone('Hips')).addScaledVector(F, -0.2).addScaledVector(R, 0.12).add(V(0, 0.08, 0)), ease((t - wt(4, 'back')) / 0.45)));
  shakeHands(eli, t, 1.3); const A = frm([eli], { size: 'full', dir: 0.5, height: 0.9, fov: 38 }), B = frm([eli], { size: 'full', dir: 0.35, height: 0.8, fov: 36 }); lookS(mv(t, L(4), L(5), A, B)); dofA(0.006); }, { look: 'morning' });
// 5. the doctor: "his eyes were slowly going dark" (talks, Eli squints; the frame darkens at the edges)
shot(L(5), (t) => { const u = u01(t, L(5), L(6)); const P = V(CABFRONT.x + 1.6, PORCHY, CABFRONT.z + 0.4); place(eli, P, yawTo(P, P.clone().add(V(0.95, 0, 0.75)))); idle(eli, t); lean(eli, 0.08); face(eli, u > 0.5 ? 'squint' : 'sad');
  const Dp = P.clone().add(V(0.95, 0, 0.75)); place(doc, Dp, yawTo(Dp, P)); idle(doc, t); face(doc, talking(5, t) ? 'sternt' : 'stern'); headLook(eli, headC(doc), 0.7); onBone(PROP.bag, doc, 'RightHand', V(0, -0.12, 0.02));
  const A = two([eli, doc], eli, doc, { toward: V(0.3, 0, 1), turn: 0.25 }); lookS(mv(t, L(5), L(6), A, { ...A, fov: A.fov - 4 })); dofA(0.006); U.uVig.value = lerp(0.75, 0.25, ease(u01(t, L(5) + 1.2, L(6)))); }, { look: 'morning' });
// 6. most men his age had stopped riding: Eli alone at the empty corral, wide from above
shot(L(6), (t) => { const u = u01(t, L(6), L(7)); const P = vl(CPTS[4], CPTS[5], 0.5).add(V(0.3, 0, 0.6)); place(eli, P, yawTo(P, CORRAL)); idle(eli, t, 'sad_pose'); face(eli, 'sad');
  look(V(lerp(CORRAL.x + 12, CORRAL.x + 10, u), lerp(9, 7.5, u), CORRAL.z + 13), CORRAL.clone().add(V(-1, 0.5, 0)), 40); shadowR = 20; }, { look: 'morning' });
// 7. Eli wanted one last horse: he looks up, sets his hat, determined; slow low push
shot(L(7), (t) => { const u = u01(t, L(7), L(8)); const P = vl(CPTS[4], CPTS[5], 0.5).add(V(0.3, 0, 0.6)); place(eli, P, yawTo(P, CORRAL) + 2.2 * ease(u01(t, L(7), L(7) + 0.6))); idle(eli, t); face(eli, u > 0.3 ? 'stern' : 'sad');
  armK(eli, 'Right', headC(eli).add(V(0, 0.32, 0)).addScaledVector(ROTF(eli), 0.15).addScaledVector(ROTL(eli), -0.15), win(u, 0.25, 0.7, 0.07));
  const A = frm([eli], { size: 'full', dir: yawTo(P, CORRAL) + 2.2 + 0.2, height: 0.6, fov: 38 }), B = frm([eli], { size: 'medium', dir: yawTo(P, CORRAL) + 2.2 + 0.1, height: 0.7, fov: 36 }); lookS(mv(t, L(7), L(8), A, B)); dofA(0.008); }, { look: 'morning' });
// 8. That spring, he rode into the Callahan ranch: under the arch sign, Eli on a borrowed mule? no: Eli walks in, the barn ahead
const ARCH = V(RAN.x + 8, 0, RAN.z + 14);
shot(L(8), (t) => { const u = u01(t, L(8), L(9)); const path = [ARCH.clone().add(V(4, 0, 8)), ARCH.clone().add(V(0, 0, 1)), POST.clone().add(V(2.5, 0, 1.5))]; walkAlong(eli, path, (t - L(8)) * 1.05); face(eli, 'calm');
  hPlace(smoke, POST.clone().add(V(-1.2, 0, -0.6)), -0.6); smoke.setBurns(true); smoke.pose(t, { eye: 'fear', ears: 1, tail: 1, neck: -0.2 }); rope(smoke.chin(), POST.clone().add(V(0, 1.25, 0)));
  look(ARCH.clone().add(V(lerp(9, 7, u), lerp(2.6, 2.0, u), 17)), ARCH.clone().add(V(-2, 2.6, -6)), 44); shadowR = 30; }, { look: 'spring' });
// 9. a wild black stallion tied to a post, rope burns: he rears and pulls at the rope
shot(L(9), (t) => { const u = u01(t, L(9), L(10)); const H = smoke, P = POST.clone().add(V(-1.4, 0, -0.7)); smoke.setBurns(true); const rr = Math.max(0, Math.sin((t - L(9)) * 2.4)); hPlace(H, P, -0.7 + Math.sin(t * 1.7) * 0.15);
  H.pose(t, { rear: u < 0.62 ? rr * 0.9 : 0, eye: 'fear', ears: 1, tail: 1.2, neck: -0.1 + Math.sin(t * 5) * 0.08, yaw: Math.sin(t * 3) * 0.2 }); rope(H.chin(), POST.clone().add(V(0, 1.25, 0)));
  const A = frm([H.root], { size: 'wide', dir: -0.15, height: 1.2, fov: 38, minDist: 6.5 }); const B = frm([H.root], { size: 'wide', dir: -0.3, height: 1.0, fov: 35, minDist: 6.5 }); lookS(mv(t, L(9), L(10), A, B)); dofA(0.006); shadowR = 12;
  OV = t > wt(9, 'rope') ? cardOV('ROPE BURNS', wt(9, 'rope'), L(10), 0.13, 90, '#ff8a6a') : null; }, { look: 'spring' });
// 10. nobody stayed on more than three seconds: a ranch hand on Smoke in the corral, bucking, thrown off at 3
const T10T = L(10) + 1.75;
shot(L(10), (t) => { const H = smoke, P = RCORRAL.clone(); smoke.setBurns(true); const tt = t - L(10); hPlace(H, P, 0.5 + Math.sin(tt * 3) * 0.4);
  const bk = Math.max(0, Math.sin(tt * 6.5)), rr = Math.max(0, -Math.sin(tt * 6.5)); H.pose(t, { buck: bk, rear: rr * 0.55, eye: 'fear', ears: 1, tail: 1.3, saddle: true });
  if (t < T10T) { ride(hand1, H, t, { lean: -0.25 + Math.sin(tt * 13) * 0.25 }); face(hand1, 'wide'); arm(hand1, 'Right', headC(hand1).add(V(0, 0.4, 0)).addScaledVector(ROTL(hand1), -0.4)); }
  else { const k = clamp((t - T10T) / 0.75), S0 = H.seat().pos; const land = P.clone().add(V(-3.4, 0, 1.8)); const Pp = vl(S0, land, k); Pp.y = lerp(S0.y, 0, k) + Math.sin(k * Math.PI) * 1.6; if (k < 1) { place(hand1, Pp.add(V(0, -0.4, 0)), 1.5); SR.reset(hand1); hand1.root.rotation.x = -k * 2.6; face(hand1, 'wide'); }
    else { lying(hand1, land, 1.5, { dy: 0.14 }); face(hand1, 'pain'); } }
  look(P.clone().add(V(8.5, 2.2, 7.5)), P.clone().add(V(-0.8, 1.2, 0)), 38); shadowR = 14;
  OV = both(cardOV('3 SECONDS', L(10) + 0.1, L(11), 0.13, 104, '#ffcf3a'), cardOV(String(Math.min(3, 1 + Math.floor(clamp((t - L(10)) / (T10T - L(10)) * 3, 0, 2.999)))), L(10) + 0.1, T10T + 0.4, 0.21, 130, '#ffffff')); }, { look: 'spring' });
// 11. two men's arms broken: the two hands in slings leaning on the fence, deadpan
shot(L(11), (t) => { const u = u01(t, L(11), L(12)); const P = vl(ring(RCORRAL, 7.4, 22, 0.3)[7], ring(RCORRAL, 7.4, 22, 0.3)[8], 0.5); const out = P.clone().sub(RCORRAL).setY(0).normalize();
  [hand1, hand2].forEach((c, i) => { const Pc = P.clone().addScaledVector(out, 0.55).addScaledVector(V(-out.z, 0, out.x), (i - 0.5) * 1.0); place(c, Pc, Math.atan2(out.x, out.z)); idle(c, t); face(c, 'calm'); SLINGS[i].forEach(s => (s.visible = true));
    arm(c, 'Left', SR.wp(c.bone('Spine2')).addScaledVector(ROTF(c), 0.24).addScaledVector(ROTL(c), -0.05).add(V(0, -0.12, 0))); });
  const A = frm([hand1, hand2], { size: 'full', dir: Math.atan2(out.x, out.z) + 0.2, height: 0.9, fov: 38 }); lookS(mv(t, L(11), L(12), A, { ...A, fov: A.fov - 3 })); dofA(0.006);
  OV = cardOV('2 BROKEN ARMS', L(11) + 0.2, L(12), 0.13, 96, '#ff8a6a'); }, { look: 'spring' });
// 12-13. Callahan: "Taking him out back to shoot him tomorrow. He can't be tamed." (two-shot by the post, then medium on Callahan)
const CALP = POST.clone().add(V(1.6, 0, 1.9)), ELIP = POST.clone().add(V(2.9, 0, 1.0));
function postScene(t, o = {}) { const H = smoke; smoke.setBurns(true); hPlace(H, POST.clone().add(V(-1.4, 0, -0.7)), -0.7 + Math.sin(t * 0.9) * 0.1); H.pose(t, { eye: o.eye || 'fear', ears: o.ears ?? 0.9, tail: 0.9, neck: o.neck ?? -0.05, yaw: o.yaw ?? Math.sin(t * 2.3) * 0.15, head: o.head || 0 });
  rope(H.chin(), POST.clone().add(V(0, 1.25, 0))); place(cal, CALP, yawTo(CALP, ELIP)); idle(cal, t); place(eli, ELIP, yawTo(ELIP, o.eliLook || CALP)); idle(eli, t); }
shot(L(12), (t) => { postScene(t); face(cal, talking(12, t) ? 'sternt' : 'stern'); face(eli, 'calm'); arm(cal, 'Right', headC(cal).addScaledVector(ROTF(cal), 0.3).addScaledVector(ROTL(cal), -0.3).add(V(0, -0.35, 0)));
  const A = CAMK.clear(scene, two([cal, eli], cal, eli, { size: 'wide', toward: V(0.4, 0, 1), turn: -0.35, height: 1.2, fov: 40 }), [cal, eli], { camera }); lookS(mv(t, L(12), L(13), A, { ...A, fov: A.fov - 4 })); shadowR = 14; }, { look: 'spring' });
shot(L(13), (t) => { postScene(t); face(cal, talking(13, t) ? 'sternt' : 'stern'); face(eli, 'calm'); headTurn(cal, 0, 0.05); arm(cal, 'Right', smoke.forehead().add(V(0, -0.2, 0)), null);
  const A = frm([cal], { size: 'medium', dir: yawTo(CALP, ELIP) + 0.6, height: 0.75, fov: 36 }); lookS(mv(t, L(13), L(14), A, { ...A, fov: A.fov - 3 })); dofA(0.01); }, { look: 'spring' });
// 14. Eli looked into the horse's eyes: he steps close, profile two-shot, slow push
shot(L(14), (t) => { const u = u01(t, L(14), L(15)); postScene(t, { eye: 'fear', ears: 0.7, yaw: 0.0, neck: 0.1 }); const Hp = smoke.forehead(); const E2 = vl(ELIP, Hp.clone().setY(ELIP.y).add(V(0.9, 0, 0.75)), ease(u * 1.5)); place(eli, E2, yawTo(E2, Hp)); idle(eli, t); face(eli, 'look'); headLook(eli, Hp, 0.8);
  const A = two([eli, Hp, smoke.chin()], E2, Hp.clone().setY(E2.y), { size: 'medium', toward: V(0, 0, 1), height: 1.0, fov: 36, minDist: 2.6 }); lookS(mv(t, L(14), L(15), A, { ...A, fov: A.fov - 4 })); dofA(0.01); }, { look: 'spring' });
// 15. He didn't see anger. He saw fear.  over Eli's shoulder onto Smoke's head: the eye (fear), ears back, trembling
shot(L(15), (t) => { const u = u01(t, L(15), L(16)); postScene(t, { eye: t > wt(15, 'saw') ? 'fear' : 'calm', ears: t > wt(15, 'saw') ? 0.9 : 0.4, yaw: 0.25, neck: 0.12 + Math.sin(t * 22) * 0.012 }); const Hp = smoke.forehead(); const E2 = Hp.clone().setY(ELIP.y).add(V(0.9, 0, 0.75)); place(eli, E2, yawTo(E2, Hp)); idle(eli, t); face(eli, 'soft'); headLook(eli, Hp, 0.8);
  const ey = smoke.eyeW(1), back = E2.clone().sub(Hp).setY(0).normalize(); const A = two([eli, Hp, smoke.chin()], E2, Hp.clone().setY(E2.y), { size: 'medium', toward: V(0, 0, 1), height: 1.0, fov: 34, minDist: 2.6 }); const B = { ...A, fov: 26, target: vl(A.target, Hp.clone().add(V(0, -0.1, 0)), 0.5) }; lookS(mv(t, L(15), L(16), A, B)); dof(camera.position.distanceTo(ey), 0.014);
  OV = both(cardOV('ANGER?', wt(15, 'anger') - 0.1, wt(15, 'saw') - 0.05, 0.13, 100, '#d8d0c4'), cardOV('FEAR.', wt(15, 'saw'), L(16), 0.13, 120, '#8fd0ff')); }, { look: 'spring' });
// 16. the last twelve dollars: insert on the hands (coins + a ten-dollar bill into Callahan's palm)
shot(L(16), (t) => { const u = u01(t, L(16), L(17)); postScene(t, { eye: 'calm', ears: 0.4, eliLook: CALP }); face(cal, 'look'); face(eli, 'calm'); const mid = vl(CALP, ELIP, 0.5).add(V(0, 0.86, 0));
  arm(cal, 'Right', mid.clone().addScaledVector(ROTF(cal), -0.05).add(V(0, -0.04, 0))); arm(eli, 'Left', mid.clone().add(V(0, lerp(0.16, 0.06, ease(u01(t, L(16) + 0.4, L(16) + 1.4))), 0)));
  SR.updateLimbs(cal); SR.updateLimbs(eli); PROP.coins.visible = true; const ch = handP(cal, 'Right'), eh = handP(eli, 'Left'); PROP.coins.position.copy(vl(eh, ch, ease(u01(t, L(16) + 0.6, L(16) + 1.5))).add(V(0, 0.035, 0))); PROP.coins.rotation.set(0, 0.4, 0); PROP.coins.scale.setScalar(1.6);
  const A = two([cal, eli], cal, eli, { size: 'medium', toward: V(0, 0, 1), height: 0.9, fov: 34 }); lookS(mv(t, L(16), L(17), A, { ...A, fov: A.fov - 3 })); dofA(0.008);
  OV = cardOV('$12', L(16) + 0.4, L(17), 0.13, 150, '#8fe08a'); }, { look: 'spring' });
// 17. and named the horse Smoke: Eli leads him out under the arch at sunset
shot(L(17), (t) => { const u = u01(t, L(17), L(18)); const path = [POST.clone().add(V(1, 0, 2)), ARCH.clone().add(V(0, 0, 0)), ARCH.clone().add(V(4, 0, 10))]; const s = 2 + (t - L(17)) * 1.0; const r = walkAlong(eli, path, s, { k: 1 }); face(eli, 'soft');
  const hp = hAlong(smoke, path, s - 2.0, 'walk', t, { pose: { eye: 'calm', ears: 0.2, tail: 0.4, neck: 0.1 } }); smoke.setBurns(true); rope(handP(eli, 'Right'), smoke.chin()); arm(eli, 'Right', SR.wp(eli.bone('Hips')).addScaledVector(ROTF(eli), -0.1).addScaledVector(ROTL(eli), -0.3).add(V(0, 0.0, 0)));
  lookS(frm([eli, smoke.root], { size: 'wide', dir: 1.2, height: 1.4, fov: 40, minDist: 7 })); shadowR = 20;
  OV = cardOV('SMOKE', wt(17, 'smoke') - 0.05, L(18) + 0.2, 0.13, 140, '#f4ead2'); }, { look: 'golden' });
// 18. never a whip, never shouted: Eli hangs the whip on a nail at the corral and walks away; Smoke watches from the far side
shot(L(18), (t) => { const u = u01(t, L(18), L(19)); const Pp = vl(CPTS[2], CPTS[3], 0.5), out = Pp.clone().sub(CORRAL).setY(0).normalize(); const P = Pp.clone().addScaledVector(out, 0.6); place(eli, P, Math.atan2(-out.x, -out.z) + (u > 0.6 ? 3.0 * ease(u01(u, 0.6, 0.9)) : 0)); idle(eli, t); face(eli, 'calm');
  const nail = CPTS[2].clone().add(V(0, 1.15, 0)).addScaledVector(out, 0.1); if (u < 0.5) { arm(eli, 'Right', vl(SR.wp(eli.bone('Spine2')).addScaledVector(ROTF(eli), 0.3), nail, ease(u01(u, 0, 0.4)))); onBone(PROP.whip, eli, 'RightHand', V(0, -0.05, 0)); } else { PROP.whip.visible = true; PROP.whip.position.copy(nail); PROP.whip.rotation.set(0, 0, 0); }
  hPlace(smoke, corralP(CA0 + Math.PI + 0.6, 3.6), CA0 + 0.6); smoke.pose(t, { eye: 'fear', ears: 0.7, neck: -0.05, yaw: -0.3 });
  look(CORRAL.clone().addScaledVector(out, 12.5).add(V(0, 3.0, 0)).addScaledVector(V(-out.z, 0, out.x), lerp(1.5, 0.5, u)), CORRAL.clone().addScaledVector(out, 2.5).add(V(0, 0.8, 0)), 40); OV = both(cardOV('NO WHIP.', wt(18, 'whip') - 0.2, wt(18, 'never', 1), 0.13, 104), cardOV('NO SHOUTING.', wt(18, 'never', 1), L(19), 0.13, 104)); }, { look: 'summer' });
// 19-20. every morning, on the fence with coffee: sunrise wide, then closer two-shot (Smoke far across the corral)
function morning(t, mood, o = {}) { onFence(eli, t, mood); arm(eli, 'Right', SR.wp(eli.bone('Spine2')).addScaledVector(ROTF(eli), 0.28).addScaledVector(ROTL(eli), -0.14).add(V(0, o.sip ? 0.25 : -0.05, 0))); onBone(PROP.mug, eli, 'RightHand', V(0, 0.02, 0.04)); PROP.mug.rotation.set(0, 0, 0); PROP.steam.visible = true; PROP.steam.position.copy(PROP.mug.position).add(V(0, 0.16, 0));
  const a = o.a ?? (FENCE_SEAT.ry + Math.PI * 0); const far = CORRAL.clone().addScaledVector(FENCE_SEAT.out, -4.2); hPlace(smoke, o.hp || far, o.hry ?? yawTo(far, FENCE_SEAT.p) + 1.4); smoke.pose(t, { eye: o.eye || 'calm', ears: o.ears ?? 0.3, neck: o.neck ?? 0.15, yaw: o.yaw ?? -0.5, tail: 0.4 }); }
shot(L(19), (t) => { const u = u01(t, L(19), L(20)); morning(t, talking(19, t) ? 'softt' : 'soft'); const sd = V(-FENCE_SEAT.out.z, 0, FENCE_SEAT.out.x); look(CORRAL.clone().addScaledVector(FENCE_SEAT.out, lerp(-0.6, 0.2, u)).addScaledVector(sd, 1.6).add(V(0, 1.9, 0)), FENCE_SEAT.p.clone().add(V(0, 1.3, 0)), 42); shadowR = 18; WMILL.userData.rot.rotation.z = t * 1.2; }, { look: 'morning' });
shot(L(20), (t) => { const u = u01(t, L(20), L(21)); morning(t, talking(20, t) ? 'softt' : 'soft', { sip: u > 0.25 && u < 0.5 }); const A = frm([eli], { size: 'full', dir: FENCE_SEAT.ry + 0.5, height: 1.0, fov: 38 }); lookS(mv(t, L(20), L(21), A, { ...A, fov: A.fov - 3 })); dofA(0.005); }, { look: 'morning' });
// 21. about his late wife, the old days, the stars: dusk into night, thought bubbles over him
shot(L(21), (t) => { const u = u01(t, L(21), L(22)); morning(t, talking(21, t) ? 'softt' : 'soft', { ears: 0.0, neck: 0.05, yaw: -0.2 }); PROP.mug.visible = PROP.steam.visible = false; const st = wt(21, 'stars');
  armK(eli, 'Right', headC(eli).add(V(0, 0.5, 0)).addScaledVector(ROTF(eli), 0.4).addScaledVector(ROTL(eli), -0.25), clamp((t - st) / 0.35));
  const A = frm([eli], { size: 'wide', dir: FENCE_SEAT.ry + 0.7, height: 0.5, fov: 42, offset: V(0, 0.6, 0) }); lookS(mv(t, L(21), L(22), A, { ...A, fov: A.fov - 3 })); nightLamps(1);
  OV = both(bubbleOV(wt(21, 'late') - 0.2, wt(21, 'old') - 0.1, 0.62, 0.24, drawWife), bubbleOV(wt(21, 'old') - 0.1, st - 0.1, 0.62, 0.24, drawOld), bubbleOV(st - 0.1, L(22), 0.62, 0.24, drawStars)); }, { look: 'night' });
// 22. for months Smoke wouldn't come near: high wide, shadows sweep (time-lapse), seasons turn summer → autumn
shot(L(22), (t) => { const u = u01(t, L(22), L(23)); onFence(eli, t, 'calm'); const far = CORRAL.clone().addScaledVector(FENCE_SEAT.out, -4.3).add(V(Math.sin(t * 2) * 0.6, 0, 0)); hPlace(smoke, far, yawTo(far, FENCE_SEAT.p) + 1.8 + Math.sin(t * 1.5) * 0.5); smoke.pose(t, { eye: 'calm', ears: 0.5, neck: 0.5, tail: 0.6 });
  KEYDIR = V(Math.cos(u * 3), 0.6, Math.sin(u * 3)).normalize(); look(CORRAL.clone().add(V(lerp(10, 7, u), 12, 12)), CORRAL.clone().add(V(0, 0, 0)), 40); shadowR = 14;
  OV = cardOV('MONTHS PASSED', L(22) + 0.2, L(23), 0.13, 96, '#f4ead2'); }, { look: 'summer' });
// 23. one evening in autumn: Smoke walks slowly across the corral toward Eli (who now stands at the rail inside)
const ELI_IN = CORRAL.clone().addScaledVector(FENCE_SEAT.out, 4.6);
const SMK_FROM = CORRAL.clone().addScaledVector(FENCE_SEAT.out, -3.6), SMK_TO = CORRAL.clone().addScaledVector(FENCE_SEAT.out, 3.15);
shot(L(23), (t) => { const u = u01(t, L(23), L(24) + 0.3); place(eli, ELI_IN, Math.atan2(-FENCE_SEAT.out.x, -FENCE_SEAT.out.z)); idle(eli, t); face(eli, u > 0.4 ? 'look' : 'calm'); DUST.visible = true; DUST.position.copy(CORRAL).add(V(0, 1.4, 0)); DUST.update(t);
  const s = u * SMK_FROM.distanceTo(SMK_TO); hAlong(smoke, [SMK_FROM, SMK_TO], s, 'walk', t, { flat: true, pose: { eye: 'soft', ears: 0, neck: 0.2, tail: 0.3 } });
  const side = V(-FENCE_SEAT.out.z, 0, FENCE_SEAT.out.x); look(ELI_IN.clone().addScaledVector(FENCE_SEAT.out, lerp(2.6, 2.2, u)).addScaledVector(side, 1.0).add(V(0, 1.75, 0)), vl(SMK_FROM, SMK_TO, 0.45).add(V(0, 0.8, 0)), 40); dof(camera.position.distanceTo(smoke.root.position), 0.004); shadowR = 16; }, { look: 'golden' });
// 24. and pushed his head against Eli's chest: side profile, Eli's hand on the neck, leaves drifting
shot(L(24), (t) => { const u = u01(t, L(24), L(25)); place(eli, ELI_IN, Math.atan2(-FENCE_SEAT.out.x, -FENCE_SEAT.out.z)); SR.reset(eli); idle(eli, t); lean(eli, -0.06); face(eli, u > 0.25 ? 'tearsmile' : 'look');
  hPlace(smoke, SMK_TO, Math.atan2(FENCE_SEAT.out.x, FENCE_SEAT.out.z)); smoke.pose(t, { eye: 'closed', ears: 0, neck: lerp(0.2, 0.62, ease(u01(t, L(24), L(24) + 0.8))), head: lerp(0, -0.25, ease(u01(t, L(24), L(24) + 0.8))), tail: 0.2 });
  arm(eli, 'Left', smoke.forehead().add(V(0, 0.18, 0)).addScaledVector(FENCE_SEAT.out, 0.05)); arm(eli, 'Right', SR.wp(eli.bone('Spine2')).addScaledVector(FENCE_SEAT.out, -0.5).addScaledVector(V(-FENCE_SEAT.out.z, 0, FENCE_SEAT.out.x), -0.28).add(V(0, -0.05, 0)));
  DUST.visible = true; DUST.position.copy(ELI_IN).add(V(0, 1.4, 0)); DUST.update(t); const mid = vl(ELI_IN, SMK_TO, 0.45).add(V(0, 1.05, 0)), side = V(-FENCE_SEAT.out.z, 0, FENCE_SEAT.out.x);
  look(CORRAL.clone().addScaledVector(FENCE_SEAT.out, 3.9).addScaledVector(side, lerp(6.6, 6.0, eio(u))).add(V(0, 1.75, 0)), CORRAL.clone().addScaledVector(FENCE_SEAT.out, 3.9).add(V(0, 0.95, 0)), 34); dofA(0.006); }, { look: 'golden' });
// 25. riding across the open plains in spring: side tracking, canter, mountains behind
const PLAIN = [V(-30, 0, 72), V(100, 0, 98)];
shot(L(25), (t) => { const s = 10 + (t - L(25)) * 6.5; const r = hAlong(smoke, PLAIN, s, 'gallop', t, { pose: { eye: 'calm', ears: 0.1, saddle: true, tail: 0.5 } }); ride(eli, smoke, t, { lean: 0.15 }); face(eli, 'grin'); const P = smoke.root.position;
  const side = V(-r.dir.z, 0, r.dir.x); look(P.clone().addScaledVector(side, -9.5).addScaledVector(r.dir, 2).add(V(0, 1.6, 0)), P.clone().add(V(0, 1.3, 0)).addScaledVector(r.dir, 1.0), 40); dofA(0.004); shadowR = 12; }, { look: 'spring' });
// 26. the old cowboy and the horse nobody could tame: on a rise against the sunset, Smoke rears, Eli waves his hat
const RISE = V(55, 0, 80);
shot(L(26), (t) => { const u = u01(t, L(26), L(27)); hPlace(smoke, RISE, -1.2); const rr = Math.sin(clamp((t - L(26) - 0.5) / 1.4) * Math.PI); smoke.pose(t, { rear: rr * 0.75, eye: 'calm', ears: 0.0, saddle: true, tail: 0.7 }); ride(eli, smoke, t, { lean: -0.1 - rr * 0.3 }); face(eli, 'grin');
  arm(eli, 'Right', headC(eli).add(V(0, 0.55, 0)).addScaledVector(ROTL(eli), -0.35)); const P = GP(RISE.x, RISE.z); const cp = P.clone().add(V(lerp(9, 8, u), 0, lerp(12, 11, u))); cp.y = Math.max(P.y + 0.4, hT(cp.x, cp.z) + 0.7); look(cp, P.clone().add(V(0, 1.6, 0)), 38); shadowR = 12; }, { look: 'dusk' });
// 27. that winter, a blizzard hit: the cabin buried in snow, wind, windmill spinning
shot(L(27), (t) => { const u = u01(t, L(27), L(28)); look(V(CAB.x + lerp(16, 13, u), 3.2, CAB.z + 16), V(CAB.x - 2, 2.0, CAB.z - 3), 42); WMILL.userData.rot.rotation.z = t * 5; nightLamps(0.6); shadowR = 30;
  OV = cardOV('WINTER', L(27) + 0.1, L(28), 0.13, 110, '#e8f0ff'); }, { look: 'snowday' });
// 28. checking fences when the snow turned the world white: Eli along the range fence, whiteout builds
shot(L(28), (t) => { const u = u01(t, L(28), L(29)); const s = 3 + (t - L(28)) * 0.7; const r = walkAlong(eliW, RANGEF.map(p => p.clone().add(V(0, 0, 1.0))), s, { k: 0.8 }); face(eliW, 'squint'); arm(eliW, 'Left', vl(RANGEF[1], RANGEF[2], 0.5).add(V(0, 1.1, 0)).setX(eliW.root.position.x + 0.2).setZ(RANGEF[1].z + 0.15)); lean(eliW, 0.18);
  const A = frm([eliW], { size: 'full', dir: Math.atan2(r.dir.x, r.dir.z) + 0.8, height: 1.0, fov: 40 }); lookS(A); scene.fog.far = lerp(60, 14, ease(u)); scene.fog.near = lerp(4, 1, u); OV = whiteOV(lerp(0, 0.35, ease(u01(u, 0.5, 1)))); }, { look: 'blizzard' });
// 29. his failing eyes couldn't see anything: Eli turns round and round, lost in the white (blurred edges)
shot(L(29), (t) => { const u = u01(t, L(29), L(30)); const P = vl(RANGEF[3], RANGEF[4], 0.4).add(V(0, 0, 3.5)); place(eliW, GP(P.x, P.z), (t - L(29)) * 1.6); idle(eliW, t, 'sad_pose'); face(eliW, 'pale'); headTurn(eliW, Math.sin(t * 3) * 0.5, -0.1);
  const A = frm([eliW], { size: 'full', dir: 0.8, height: 1.0, fov: 38 }); lookS(A); scene.fog.near = 0.5; scene.fog.far = 11; dof(A.pos.distanceTo(A.target) * 0.55, 0.02); OV = whiteOV(0.32); U.uLift.value.set(0.04, 0.045, 0.05); }, { look: 'blizzard' });
// 30. slipped, fell, couldn't get up
const HEADF = V(0.825, 0, -0.565);
const FALLP = () => { const P = vl(RANGEF[3], RANGEF[4], 0.4).add(V(0, 0, 3.5)); return GP(P.x, P.z); };
const FALLT = wt(30, 'fell');
shot(L(30), (t) => { const P = FALLP(); if (t < FALLT) { place(eliW, P, -0.97); idle(eliW, t, 'sad_pose'); face(eliW, 'pale'); lean(eliW, Math.sin((t - L(30)) * 9) * 0.15); arm(eliW, 'Left', headC(eliW).add(V(0.4, 0.2, 0))); }
  else { const k = clamp((t - FALLT) / 0.45); if (k < 1) { place(eliW, P.clone().add(V(0, 0.1 * k, 0)), -0.97); SR.reset(eliW); eliW.root.rotation.x = -k * Math.PI / 2; face(eliW, 'wide'); } else { lying(eliW, P, -0.97, { dy: 0.24 }); face(eliW, 'pain'); arm(eliW, 'Right', headC(eliW).add(V(0.2, 0.25 + Math.max(0, Math.sin(t * 2)) * 0.15, 0.1))); } }
  look(P.clone().addScaledVector(HEADF, 0.6).add(V(3.0, 1.5, 3.8)), P.clone().addScaledVector(HEADF, 0.6).add(V(0, 0.45, 0)), 40); scene.fog.near = 1; scene.fog.far = 16; OV = both(whiteOV(0.2), flashOV(FALLT + 0.4, 0.1, '#ffffff')); }, { look: 'blizzard' });
// 31. Smoke lay down beside him in the snow: he comes out of the white and folds down
const SMK_LIE = () => FALLP().add(V(-0.35, 0, -1.05));
shot(L(31), (t) => { const u = u01(t, L(31), L(32)); const P = FALLP(); lying(eliW, P, -0.97, { dy: 0.24 }); face(eliW, 'sleep');
  const to = SMK_LIE(), from = to.clone().add(V(-7, 0, -3)); const kw = u01(t, L(31), L(31) + 1.0); if (kw < 1) hAlong(smoke, [from, to], kw * from.distanceTo(to), 'walk', t, { pose: { eye: 'soft', ears: 0.2 } }); else { hPlace(smoke, to, 0.6 + Math.PI / 2); smoke.pose(t, { lie: ease(u01(t, L(31) + 1.0, L(32))), eye: 'soft', ears: 0.3, neck: 0.25, yaw: -0.5 }); }
  look(P.clone().addScaledVector(HEADF, 0.6).add(V(4.0, 2.2, 5.0)), P.clone().addScaledVector(HEADF, 0.6).add(V(-0.2, 0.5, -0.4)), 40); scene.fog.near = 1; scene.fog.far = 20; OV = whiteOV(0.12); }, { look: 'blizzard' });
// 32. stayed all night, keeping him warm: snowy night, the horse curled round him, slow push
shot(L(32), (t) => { const u = u01(t, L(32), L(33)); const P = FALLP(); lying(eliW, P, -0.97, { dy: 0.24 }); face(eliW, 'sleep'); hPlace(smoke, SMK_LIE(), 0.6 + Math.PI / 2); smoke.pose(t, { lie: 1, eye: u > 0.5 ? 'closed' : 'soft', ears: 0.3, neck: 0.55, yaw: -0.75, head: 0.2, tail: 0.05 });
  const sv = V(0.57, 0, 0.83), mid = P.clone().addScaledVector(HEADF, 0.6).add(V(-0.1, 0.45, -0.4)); look(mid.clone().addScaledVector(sv, lerp(5.6, 4.9, eio(u))).add(V(0, lerp(1.5, 1.2, u), 0)), mid, 38); dofA(0.006);
  OV = cardOV('ALL NIGHT', L(32) + 0.4, L(33), 0.13, 104, '#cfe0ff'); }, { look: 'snownight' });
// 33. at dawn, Smoke carried him home: Eli slumped in the saddle-less back, the cabin smoke on the horizon
shot(L(33), (t) => { const u = u01(t, L(33), L(34)); const path = [V(-24, 0, 26), V(-10, 0, 14), V(CAB.x - 1, 0, CAB.z + 6)]; const s = (t - L(33)) * 1.3 + 2; hAlong(smoke, path, s, 'walk', t, { pose: { eye: 'soft', ears: 0.1, neck: 0.15 } }); ride(eliW, smoke, t, { lean: 0.65, noArms: true }); face(eliW, 'sleep');
  arm(eliW, 'Left', smoke.side(1, 0.1).add(V(0, -0.1, 0.2))); arm(eliW, 'Right', smoke.side(-1, 0.1).add(V(0, -0.1, 0.2))); headTurn(eliW, 0, 0.5);
  const P = smoke.root.position; look(P.clone().add(V(-6.5, 1.4, -4)), P.clone().add(V(0, 1.2, 0)), 40); dofA(0.004); shadowR = 14; }, { look: 'dawnsnow' });
// 34. the doctor said Eli could never ride again: inside the cabin, Eli in bed, the doctor shakes his head
const BEDP = () => { INTL.bed.updateMatrixWorld(true); return INTL.bed.localToWorld(V(0, 0.68, -0.35)); }, BEDFOOT = () => INTL.bed.localToWorld(V(0, 0.62, 0.72));
function inBed(t, mood) { eliW.hatG.visible = false; INTL.bed.updateMatrixWorld(true); lying(eliW, BEDFOOT(), 0, { dy: 0.15, tilt: 0.12 }); face(eliW, mood); INTL.quilt.position.set(0, 0.72, 0.32); INTL.quilt.scale.set(0.58, 0.36, 0.9); }
shot(L(34), (t) => { const u = u01(t, L(34), L(35)); inBed(t, 'sad'); const Dp = BEDP().add(V(-0.95, -0.68, 0.45)); place(doc, Dp, yawTo(Dp, BEDP())); idle(doc, t); face(doc, talking(34, t) ? 'sternt' : 'stern'); headTurn(doc, Math.sin(t * 6) * 0.25 * clamp(u * 2), 0.1); onBone(PROP.bag, doc, 'LeftHand', V(0, -0.12, 0.02));
  look(BEDP().add(V(lerp(2.9, 2.6, u), 1.2, lerp(2.4, 2.1, u))), BEDP().add(V(-0.5, -0.2, 0.2)), 46); dofA(0.006); shadowR = 6; }, { look: 'interior' });
// 35. next morning: Eli limps out to the corral with a cane and opens the gate
const GATE_OUT = (() => { const d = GATEMID.clone().sub(CORRAL).setY(0).normalize(); return d; })();
shot(L(35), (t) => { const u = u01(t, L(35), L(36)); const out = GATE_OUT, gp = GATEMID.clone().addScaledVector(out, 1.2); const from = gp.clone().addScaledVector(out, 5).add(V(1.5, 0, 0)); const kw = u01(t, L(35), wt(35, 'opened'));
  if (kw < 1) { walkAlong(eliW, [from, gp], kw * from.distanceTo(gp), { k: 0.7 }); hips(eliW, -Math.abs(Math.sin(t * 4.2)) * 0.03); } else { place(eliW, gp, Math.atan2(-out.x, -out.z)); idle(eliW, t, 'sad_pose'); arm(eliW, 'Right', CPTS[1].clone().add(V(0, 1.0, 0)).addScaledVector(out, 0.2)); }
  face(eliW, 'sad'); onBone(PROP.cane, eliW, 'LeftHand', V(0, 0, 0)); PROP.cane.rotation.set(0, 0, 0); PROP.cane.position.y = Math.max(PROP.cane.position.y, 0.8);
  GATE.rotation.y = Math.atan2(CPTS[1].x - CPTS[0].x, CPTS[1].z - CPTS[0].z) - 1.6 * ease(u01(t, wt(35, 'opened'), wt(35, 'opened') + 1.0));
  hPlace(smoke, CORRAL.clone().addScaledVector(out, 1.5), Math.atan2(out.x, out.z) + 0.3); smoke.pose(t, { eye: 'calm', ears: 0.0, neck: 0.1 });
  look(gp.clone().addScaledVector(out, 7.5).add(V(-3.5, 2.0, 0)), vl(gp, CORRAL, 0.3).add(V(0, 0.9, 0)), 40); shadowR = 14; }, { look: 'snowday' });
// 36. "You were never really mine, boy. Go on." medium two-shot at the open gate
shot(L(36), (t) => { const u = u01(t, L(36), L(37)); const out = GATE_OUT, gp = GATEMID.clone().addScaledVector(out, 0.6); place(eliW, gp, Math.atan2(-out.x, -out.z)); idle(eliW, t, 'sad_pose'); face(eliW, talking(36, t) ? 'tearst' : 'tears');
  const hpP = GATEMID.clone().addScaledVector(out, -0.85); hPlace(smoke, hpP, Math.atan2(out.x, out.z) + 0.5); smoke.pose(t, { eye: 'soft', ears: 0.0, neck: 0.35, yaw: -0.2 }); arm(eliW, 'Right', smoke.forehead().add(V(0, 0.15, 0))); onBone(PROP.cane, eliW, 'LeftHand'); PROP.cane.rotation.set(0, 0, 0);
  GATE.rotation.y = Math.atan2(CPTS[1].x - CPTS[0].x, CPTS[1].z - CPTS[0].z) - 1.6; const side = V(-out.z, 0, out.x); const mid = vl(gp, hpP, 0.5).add(V(0, 1.0, 0));
  const A = frm([eliW, smoke.root], { size: 'full', dir: Math.atan2(out.x, out.z) + 0.55, height: 1.1, fov: 38, minDist: 4.2 }); lookS(mv(t, L(36), L(37), A, { ...A, fov: A.fov - 4 })); dofA(0.006); }, { look: 'snowday' });
// 37. Smoke ran into the hills and disappeared: from behind Eli at the gate, the stallion gallops off and over the rise
shot(L(37), (t) => { const u = u01(t, L(37), L(38)); const out = GATE_OUT, gp = GATEMID.clone().addScaledVector(out, 1.3); place(eliW, gp, Math.atan2(out.x, out.z) - 0.4); idle(eliW, t, 'sad_pose'); face(eliW, 'tears'); onBone(PROP.cane, eliW, 'LeftHand'); PROP.cane.rotation.set(0, 0, 0);
  GATE.rotation.y = Math.atan2(CPTS[1].x - CPTS[0].x, CPTS[1].z - CPTS[0].z) - 1.6; const path = [GATEMID.clone().addScaledVector(out, -1), GATEMID.clone().addScaledVector(out, 3), GATEMID.clone().addScaledVector(out, 40).add(V(-6, 0, 0)), GATEMID.clone().addScaledVector(out, 90).add(V(-20, 0, 0))]; hAlong(smoke, path, (t - L(37)) * 7.5, 'gallop', t, { pose: { eye: 'calm', ears: 0.2, tail: 0.6 } });
  look(gp.clone().addScaledVector(out, -5.0).add(V(1.6, 2.4, 0)), gp.clone().addScaledVector(out, 18).add(V(0, 1.2, 0)), 40); shadowR = 20; }, { look: 'snowday' });
// 38. a year later, he passed away peacefully in his sleep: the bed, the lamp burns down
shot(L(38), (t) => { const u = u01(t, L(38), L(39)); inBed(t, 'sleep'); INTL.lamp.intensity = lerp(5, 0.4, ease(u01(u, 0.5, 1))); INTL.lampG.visible = u < 0.92; INTL.fireL.intensity = lerp(4, 1, u);
  look(BEDP().add(V(lerp(2.8, 2.2, eio(u)), lerp(1.2, 1.0, u), lerp(2.3, 1.8, eio(u)))), BEDP().add(V(-0.3, -0.15, 0.0)), 46); dofA(0.006); shadowR = 6; U.uFade.value = clamp((u - 0.88) / 0.12) * 0.7;
  OV = cardOV('A YEAR LATER', L(38) + 0.1, L(38) + 2.2, 0.13, 100, '#f4ead2'); }, { look: 'interior' });
// 39-40. the funeral: mourners round the grave, coffin lowered on ropes; then they go quiet and look up
const MP = [[-1.6, 0.4], [-1.5, 1.6], [2.4, 1.9], [2.3, 0.2], [-1.3, 2.8]];
function funeral(t, lowering = 0, lookUp = 0) { MOURN.forEach((c, i) => { const P = GRAVE.clone().add(V(MP[i][0], 0, MP[i][1])); const ry = yawTo(P, GRAVE); place(c, P, ry + lookUp * (Math.atan2(Math.sin(yawTo(P, RIDGE) - ry), Math.cos(yawTo(P, RIDGE) - ry)) * 0.7)); idle(c, t, 'sad_pose'); face(c, lookUp > 0.5 ? 'wide' : 'sad');
    if (lookUp) headLook(c, GP(RIDGE.x, RIDGE.z, 1.5), lookUp * 0.8); });
  const pp = GRAVE.clone().add(V(0.6, 0, -1.9)); place(preacher, pp, yawTo(pp, GRAVE) + lookUp * -2.6); idle(preacher, t); face(preacher, lookUp > 0.5 ? 'wide' : 'sad'); arm(preacher, 'Right', SR.wp(preacher.bone('Spine2')).addScaledVector(ROTF(preacher), 0.3).add(V(0, -0.05, 0)));
  [cal, hand2].forEach((c, i) => { const P = GRAVE.clone().add(V(i ? 0.9 : -0.9, 0, -0.2)); place(c, P, i ? -Math.PI / 2 : Math.PI / 2); idle(c, t); face(c, 'sad'); if (lookUp) headLook(c, GP(RIDGE.x, RIDGE.z, 1.5), lookUp * 0.8); });
  COFFIN.visible = true; COFFIN.position.copy(GRAVE).add(V(0, lerp(0.75, -0.9, lowering), 0)); COFFIN.userData.ropes.forEach((r, i) => { r.visible = lowering > 0 && lowering < 1; const hz = (i ? 0.6 : -0.6); const a = COFFIN.position.clone().add(V(-0.32, 0.2, hz)), b = GRAVE.clone().add(V(-0.75, 0.95, hz));
    rope(a, b, 4 + i); rope(COFFIN.position.clone().add(V(0.32, 0.2, hz)), GRAVE.clone().add(V(0.75, 0.95, hz)), 6 + i); if (!(lowering > 0 && lowering < 1)) { ROPES[4 + i].visible = ROPES[6 + i].visible = false; } r.visible = false; });
  [cal, hand2].forEach((c, i) => { arm(c, 'Left', GRAVE.clone().add(V(i ? 0.75 : -0.75, 0.95, -0.6))); arm(c, 'Right', GRAVE.clone().add(V(i ? 0.75 : -0.75, 0.95, 0.6))); }); }
shot(L(39), (t) => { const u = u01(t, L(39), L(40)); funeral(t, ease(u01(t, L(39) + 0.5, L(40) + 1.2))); hPlace(smoke, GP(RIDGE.x, RIDGE.z).add(V(0, 0, 0)), Math.PI * 0.1); smoke.pose(t, { eye: 'calm', ears: 0, tail: 0.4 });
  look(GRAVE.clone().add(V(lerp(8, 7, u), lerp(5.5, 4.6, u), lerp(9, 8, u))), GRAVE.clone().add(V(0, 0.4, 0)), 40); shadowR = 12; }, { look: 'funeral' });
shot(L(40), (t) => { const u = u01(t, L(40), L(41)); funeral(t, 1, ease(u01(t, L(40) + 0.3, L(41)))); const A = frm(MOURN.slice(0, 3), { size: 'full', dir: Math.PI - 0.3, height: 1.0, fov: 38 }); lookS(mv(t, L(40), L(41), A, { ...A, fov: A.fov - 3 })); dofA(0.006); }, { look: 'funeral' });
// 41. standing on the hill above the cemetery: a black stallion against the sky (low wide from behind the mourners, then a long lens)
shot(L(41), (t) => { const u = u01(t, L(41), L(42)); funeral(t, 1, 1); const RP = GP(RIDGE.x, RIDGE.z); hPlace(smoke, RP, Math.PI * 0.1 - 0.1); smoke.pose(t, { eye: 'calm', ears: 0.0, tail: 0.5, neck: -0.15, yaw: 0.2 });
  if (u < 0.55) look(GRAVE.clone().add(V(0.4, 1.4, lerp(7.2, 6.6, u))), vl(GRAVE.clone().add(V(0, 1.0, 0)), RP.clone().add(V(0, 1.3, 0)), 0.4), 44);
  else { const dir = GRAVE.clone().sub(RP).setY(0).normalize(); look(RP.clone().addScaledVector(dir, 16).add(V(2.5, -0.8, 0)), RP.clone().add(V(0, 1.15, 0)), 26); } shadowR = 14; }, { look: 'funeral' });
// 42. he stayed until the last shovel of dirt: shovel insert, then the horse still there
shot(L(42), (t) => { const u = u01(t, L(42), L(43) + 1.0); funeral(t, 1, 0.6); const RP = GP(RIDGE.x, RIDGE.z); hPlace(smoke, RP, Math.PI * 0.1 - 0.1); smoke.pose(t, { eye: 'calm', ears: 0.0, tail: 0.5, neck: -0.1, yaw: 0.15 }); MOUND.userData.m.scale.set(0.7, 0.3, 1.3);
  if (u < 0.5) { const k = u / 0.5, P = GRAVE.clone().add(V(0.55, 0.0, 0.6)); place(hand2, P.clone().add(V(0.6, 0, 0.1)), -Math.PI / 2); idle(hand2, t); face(hand2, 'sad'); SHOVEL.visible = true; SHOVEL.position.copy(P).add(V(0.15, 0.55 + Math.sin(k * Math.PI) * 0.15, 0)); SHOVEL.rotation.set(0, 0, -0.5 - ease(u01(k, 0.4, 0.8)) * 1.6); SHOVEL.userData.dirt.visible = k < 0.6;
    arm(hand2, 'Right', SHOVEL.position.clone().add(V(0.15, 0.25, 0))); arm(hand2, 'Left', SHOVEL.position.clone().add(V(0.05, 0.0, 0.05))); look(P.clone().add(V(-0.6, 1.3, 2.3)), P.clone().add(V(0.2, 0.25, 0)), 36); dofA(0.012); }
  else { const dir = GRAVE.clone().sub(RP).setY(0).normalize(); look(RP.clone().addScaledVector(dir, 14).add(V(-2.0, -0.6, 0)), RP.clone().add(V(0, 1.15, 0)), 28); } shadowR = 12; }, { look: 'funeral' });
// 43. then he turned, and ran back into the wild: he rears on the ridge and gallops away over it into the sunrise; fade
shot(L(43), (t) => { const u = u01(t, L(43), DUR); const RP = GP(RIDGE.x, RIDGE.z); const tt = t - L(43); const away = V(RIDGE.x - 4, 0, RIDGE.z - 40);
  if (tt < 1.3) { hPlace(smoke, RP, Math.PI * 0.1 - 0.1 + ease(tt / 0.6) * (Math.PI - 0.2)); smoke.pose(t, { rear: Math.sin(clamp((tt - 0.3) / 1.0) * Math.PI) * 0.85, eye: 'calm', ears: 0, tail: 0.8 }); }
  else hAlong(smoke, [RP, away], (tt - 1.3) * 7, 'gallop', t, { pose: { eye: 'calm', ears: 0.2, tail: 0.6 } });
  const dir = GRAVE.clone().sub(RP).setY(0).normalize(); look(RP.clone().addScaledVector(dir, 15).add(V(-1.5, -1.0, 0)), RP.clone().add(V(0, lerp(1.2, 2.0, u), 0)).addScaledVector(dir, -lerp(0, 6, u)), lerp(30, 36, u)); shadowR = 16; U.uFade.value = clamp((u - 0.7) / 0.28); }, { look: 'funeral' });
}

// ---------- TEST shots (?cam=...) ----------
if (Q.has('cam')) { const k = Q.get('cam');
  shot(0, (t) => {
    if (k === 'horse' || k === 'horse2') { const P = V(CORRAL.x, 0, CORRAL.z); hPlace(smoke, P, 0.9); smoke.pose(t, { gait: Q.get('gait') || undefined, phase: t * 1.2, rear: +(Q.get('rear') || 0), lie: +(Q.get('lie') || 0), buck: +(Q.get('buck') || 0), eye: Q.get('eye') || 'calm', saddle: Q.has('saddle') });
      if (Q.has('ride')) ride(eli, smoke, t); else { place(eli, P.clone().add(V(1.6, 0, 1.4)), -2.2); idle(eli, t); face(eli, 'look'); }
      const d = k === 'horse' ? V(1, 0.35, 1.2) : V(-1.4, 0.3, 0.5); look(P.clone().add(d.multiplyScalar(4.2)).add(V(0, 0.6, 0)), P.clone().add(V(0, 0.9, 0)), 40); }
    if (k === 'cast') { const P = V(CABFRONT.x, 0, CABFRONT.z + 3); [eli, eliW, cal, doc, hand1, hand2, preacher, MOURN[1]].forEach((c, i) => { place(c, P.clone().add(V(-3.5 + i * 1.0, 0, 0)), 0); idle(c, t); face(c, 'calm'); }); look(P.clone().add(V(0, 1.2, 6.5)), P.clone().add(V(0, 0.8, 0)), 40); }
    if (k === 'cabin') { look(V(CAB.x + 10, 3, CAB.z + 14), V(CAB.x - 1, 1.5, CAB.z - 1), 44); }
    if (k === 'ranch') { look(V(RAN.x + 14, 4, RAN.z + 24), V(RAN.x - 2, 2, RAN.z - 2), 46); }
    if (k === 'cem') { look(GRAVE.clone().add(V(4, 2.5, 9)), GP(RIDGE.x, RIDGE.z, 2), 44); }
    if (k === 'int') { inBed(t, 'sleep'); look(INT.clone().add(V(1.6, 1.7, 1.9)), BEDP(), 46); }
  }, { look: Q.get('lk') || 'spring' });
}

// ---------- frame ----------
const out2 = document.createElement('canvas'); out2.width = WW; out2.height = HH; const og = out2.getContext('2d');
function renderShot(S, t) { resetScene(); setLook(S.look); S.fn(t); ALL.forEach(c => { if (c.root.visible) SR.updateLimbs(c); });
  const f = focus.clone(); key.target.position.copy(f); key.position.copy(f).addScaledVector(KEYDIR, 80); const sc = key.shadow.camera; sc.left = sc.bottom = -shadowR; sc.right = sc.top = shadowR; sc.near = 1; sc.far = 220; sc.updateProjectionMatrix();
  placeSky(camera.position); SNOW.upd(camera.position, t, SNOWK, LOOK.snow >= 1 ? 7 : 2.5);
  // the rim light follows the key (view space)
  SR.RIM.dir.value.copy(KEYDIR).transformDirection(camera.matrixWorldInverse);
  post.bokeh.enabled = !!dofOn; if (dofOn) { post.bokeh.uniforms.focus.value = dofOn[0]; post.bokeh.uniforms.aperture.value = dofOn[1]; }
  U.uTime.value = t; post.render(); }
function frame(t) { let i = 0; for (let k = 0; k < SHOTS.length; k++) if (t >= SHOTS[k].t0) i = k; const S = SHOTS[i];
  og.clearRect(0, 0, WW, HH); renderShot(S, t); og.drawImage(canvas, 0, 0); if (OV) OV(og, t);
  return out2.toDataURL('image/jpeg', 0.96); }
window.__SR = SR; window.__cam = camera; window.__eli = eli; window.__smoke = smoke; window.__T = THREE; window.__r = renderer; window.__scene = scene; window.SHOTT = SHOTS.map(s => s.t0); window.DUR = Math.min(DUR, +(Q.get('dur') || 1e9)); window.frame = frame; window.FL = FL; window.ready = true;
// jitter probe: camera + key screen points for time t without rendering (used by tools to find shaky frames)
window.probe = (t) => { let i = 0; for (let k = 0; k < SHOTS.length; k++) if (t >= SHOTS[k].t0) i = k; const S = SHOTS[i]; resetScene(); setLook(S.look); S.fn(t); ALL.forEach(c => { if (c.root.visible) SR.updateLimbs(c); });
  camera.updateMatrixWorld(true); const scr = (o) => { if (!o) return null; const p = o.isVector3 ? o.clone() : o.getWorldPosition(new THREE.Vector3()); p.project(camera); return p.z < 1 && Math.abs(p.x) < 1.2 && Math.abs(p.y) < 1.2 ? [+(p.x * WW / 2).toFixed(2), +(p.y * HH / 2).toFixed(2)] : null; };
  const out = { s: i, cam: [camera.position.x, camera.position.y, camera.position.z].map(v => +v.toFixed(4)), bg: scr(camera.position.clone().add(new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).multiplyScalar(500).add(new THREE.Vector3(30, 20, 0)))) };
  for (const [n, c] of Object.entries({ eli, eliW, cal, doc })) if (c.root.visible) { out[n + 'H'] = scr(c.head); out[n + 'LH'] = scr(c.bone('LeftHand')); out[n + 'RH'] = scr(c.bone('RightHand')); out[n + 'LF'] = scr(c.bone('LeftFoot')); out[n + 'R'] = scr(c.root); }
  if (smoke.root.visible) { out.hH = scr(smoke.head); out.hB = scr(smoke.body); }
  return out; };
