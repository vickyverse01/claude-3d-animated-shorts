// "The Year the World Stopped: The COVID-19 Story" (2026-12-02), a 12 x 60 s series. covid.html?ep=1&w=1080&h=1920
// Episode 1, "The Strange Pneumonia": Wuhan in December 2019. Sets: a night street with New Year lanterns, a hospital ward,
// the Huanan seafood market, an office (Dr. Zhang / the health commission / WHO in Geneva), Dr. Li's flat, a police room,
// a memorial table, and a macro "virus" void for the cliff-hanger. Built on the 2026-12-01 defaults (detail.js, camera rules,
// black stick limbs and outlines, brighter grade). Timing: films/covid/ep01/timing.json (tools/tts_free.py + fit.py --max 1.0).
// Series rule (owner 2026-12-02): every episode ends with a "Like and subscribe, so you don't miss part N." line (last line of script.json) over the like/subscribe end card; the line before it is the next-episode cliff-hanger.
import * as THREE from 'three';
import { makeStickRig } from './stickrig.js';
import { makePost } from './post.js';
import { makeDetail } from './detail.js';

const Q = new URLSearchParams(location.search);
const EP = String(Q.get('ep') || 1).padStart(2, '0');
const WW = +(Q.get('w') || 540), HH = +(Q.get('h') || 960);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const vl = (a, b, k) => a.clone().lerp(b, k);
const u01 = (t, a, b) => clamp((t - a) / (b - a));
for (const [fam, url] of [['Anton', './film/Anton.ttf'], ['InterB', './film/Inter-Black.otf']]) { const f = new FontFace(fam, `url(${url})`); await f.load(); document.fonts.add(f); }

// ---------- timing ----------
const TM = await (await fetch(`./films/covid/ep${EP}/timing.json`)).json();
const FL = TM.lines.map(l => ({ ...l, words: l.words.map((w, i, a) => ({ w: w.w, t: w.t, e: a[i + 1] ? a[i + 1].t : l.end })) }));
const L = i => FL[i].start, E = i => FL[i].end;
const NL = FL.length;
const DUR = E(NL - 1) + 1.2;

// ---------- renderer, lights, post ----------
const canvas = document.createElement('canvas'); canvas.width = WW; canvas.height = HH; document.body.appendChild(canvas);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setSize(WW, HH, false); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(40, WW / HH, 0.05, 3000);
scene.fog = new THREE.Fog('#b9c9d8', 80, 900);
const hemi = new THREE.HemisphereLight('#bcd4f0', '#6a5c44', 1.5); scene.add(hemi);
const key = new THREE.DirectionalLight('#fff0d6', 2.4); key.castShadow = true; key.shadow.bias = -0.0005; key.shadow.normalBias = 0.03; scene.add(key, key.target);
const SR = await makeStickRig(scene, './assets/rigs/Xbot.glb'); SR.setInkRes(WW, HH); SR.setInk('#141216');
const post = makePost({ renderer, scene, camera, W: WW, H: HH }); const U = post.grade.uniforms;
post.bloomPass.threshold = 0.9; post.bloomPass.strength = 0.5; post.bloomPass.radius = 0.7;
const D = makeDetail({ scene, renderer, SR, seed: 23 });
D.hq({ key, post, shadow: +(Q.get('shadow') || 2048) });
const std = (c, r = 0.85, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
const glow = (c, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), fog: false, toneMapped: false });
function box(w, h, d, mat, x, y, z, parent = scene, ry = 0) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; parent.add(m); return m; }
function cyl(r1, r2, h, mat, x, y, z, parent = scene, seg = 16) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; }
function canvasTex(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.redraw = (...a) => { const g = cv.getContext('2d'); g.clearRect(0, 0, w, h); draw(g, w, h, ...a); t.needsUpdate = true; }; t.redraw(); return t; }
function screen(parent, w, h, tex, x, y, z, ry = 0, k = 1.1) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color('#ffffff').multiplyScalar(k), toneMapped: false, fog: false })); m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); return m; }
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

// ---------- sky (gradient), stars ----------
const SKY_U = { lo: { value: V(0.75, 0.84, 0.92) }, hi: { value: V(0.3, 0.52, 0.86) } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(2500, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: SKY_U,
  vertexShader: 'varying vec3 vp; void main(){ vp = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'uniform vec3 lo, hi; varying vec3 vp; void main(){ float h = clamp(vp.y, -0.1, 1.0); gl_FragColor = vec4(mix(lo, hi, pow(max(h, 0.0), 0.5)), 1.0); }' }));
sky.renderOrder = -10; scene.add(sky);
const STARS = (() => { const n = 900, pos = new Float32Array(n * 3), r = rng(5);
  for (let i = 0; i < n; i++) { const th = r() * 6.283, ph = 0.15 + r() * 1.3; pos.set([Math.cos(th) * Math.cos(ph) * 2300, Math.sin(ph) * 2300, Math.sin(th) * Math.cos(ph) * 2300], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ color: '#dfe6ff', size: 2.0, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.6 })); scene.add(p); return p; })();

// ---------- looks ----------
const LOOKS = {
  citynight: { exp: 1.5, sat: 1.18, warm: 0.12, teal: 0.14, con: 1.07, vig: 0.72, mul: [1.0, 0.99, 1.04], rim: '#ffb890', hemi: ['#7088c8', '#2a2028', 1.25], key: ['#a9bfff', 0.9], fog: ['#1c2440', 40, 260], sky: [[0.16, 0.18, 0.32], [0.02, 0.03, 0.08]], sun: [-0.3, 0.7, 0.6], stars: 1 },
  ward:      { exp: 1.35, sat: 1.08, warm: 0.02, teal: 0.12, con: 1.06, vig: 0.74, mul: [0.98, 1.01, 1.03], rim: '#e8f4ff', hemi: ['#e8f0f4', '#7a8078', 1.25], key: ['#f0f6ff', 1.0], fog: ['#20242c', 30, 200], sky: [[0.1, 0.12, 0.2], [0.02, 0.03, 0.07]], sun: [0.4, 0.8, 0.5] },
  market:    { exp: 1.32, sat: 1.12, warm: 0.04, teal: 0.08, con: 1.06, vig: 0.76, mul: [1.0, 1.0, 1.02], rim: '#f0f4ff', hemi: ['#c8d4e4', '#6a645a', 1.6], key: ['#eef2f8', 1.5], fog: ['#c4ccd4', 60, 400], sky: [[0.8, 0.83, 0.87], [0.6, 0.66, 0.74]], sun: [-0.4, 0.7, 0.5] },
  office:    { exp: 1.35, sat: 1.12, warm: 0.12, teal: 0.06, con: 1.06, vig: 0.74, mul: [1.03, 1.0, 0.97], rim: '#fff0d8', hemi: ['#e0dcd4', '#6a5c4c', 1.2], key: ['#fff2dc', 1.4], fog: ['#20242c', 30, 200], sky: [[0.7, 0.78, 0.86], [0.5, 0.6, 0.76]], sun: [-0.6, 0.6, 0.4] },
  night:     { exp: 1.45, sat: 1.1, warm: 0.1, teal: 0.16, con: 1.07, vig: 0.7, mul: [0.99, 1.0, 1.05], rim: '#ffc890', hemi: ['#6a78a8', '#2a2026', 0.85], key: ['#9fb4e8', 0.5], fog: ['#14182a', 30, 200], sky: [[0.1, 0.12, 0.22], [0.02, 0.02, 0.06]], sun: [0.5, 0.6, 0.5] },
  police:    { exp: 1.32, sat: 0.95, warm: 0.0, teal: 0.14, con: 1.08, vig: 0.68, mul: [0.97, 1.0, 1.04], rim: '#e0eaff', hemi: ['#d0d8e0', '#5a5a60', 1.1], key: ['#e8eef8', 1.1], fog: ['#20242c', 30, 200], sky: [[0.1, 0.12, 0.2], [0.02, 0.03, 0.07]], sun: [0.3, 0.8, 0.5] },
  memorial:  { exp: 1.4, sat: 1.05, warm: 0.2, teal: 0.08, con: 1.08, vig: 0.62, mul: [1.04, 0.99, 0.96], rim: '#ffc890', hemi: ['#5a5060', '#1a1416', 0.45], key: ['#ffd0a0', 0.35], fog: ['#100c0c', 20, 120], sky: [[0.05, 0.04, 0.05], [0.01, 0.01, 0.02]], sun: [0.3, 0.8, 0.6] },
  geneva:    { exp: 1.35, sat: 1.12, warm: 0.06, teal: 0.08, con: 1.06, vig: 0.74, mul: [1.0, 1.0, 1.02], rim: '#f0f4ff', hemi: ['#dfe4ec', '#5a5a5c', 1.2], key: ['#f4f6fa', 1.3], fog: ['#20242c', 30, 200], sky: [[0.7, 0.78, 0.86], [0.5, 0.6, 0.76]], sun: [-0.6, 0.6, 0.4] },
  lab:       { exp: 1.35, sat: 1.1, warm: 0.0, teal: 0.14, con: 1.06, vig: 0.74, mul: [0.98, 1.01, 1.04], rim: '#e8f4ff', hemi: ['#e8f0f6', '#7a8088', 1.3], key: ['#f0f6ff', 1.1], fog: ['#20242c', 30, 200], sky: [[0.1, 0.12, 0.2], [0.02, 0.03, 0.07]], sun: [0.4, 0.8, 0.5] },
  station:   { exp: 1.3, sat: 1.0, warm: 0.06, teal: 0.12, con: 1.08, vig: 0.68, mul: [1.0, 1.0, 1.03], rim: '#f0e8d8', hemi: ['#d8d4cc', '#5a5650', 1.2], key: ['#f4eee4', 1.1], fog: ['#2a2a30', 40, 220], sky: [[0.1, 0.12, 0.2], [0.02, 0.03, 0.07]], sun: [0.3, 0.8, 0.5] },
  kerala:    { exp: 1.3, sat: 1.18, warm: 0.14, teal: 0.04, con: 1.06, vig: 0.78, mul: [1.03, 1.0, 0.96], rim: '#fff0c8', hemi: ['#cfe0f0', '#5a6a3a', 1.4], key: ['#fff0d0', 2.2], fog: ['#c8d8e4', 60, 320], sky: [[0.78, 0.86, 0.92], [0.32, 0.56, 0.88]], sun: [-0.5, 0.75, 0.45] },
  sky:       { exp: 1.25, sat: 1.12, warm: 0.04, teal: 0.04, con: 1.05, vig: 0.8, mul: [1.0, 1.0, 1.02], rim: '#ffffff', hemi: ['#d8e6f8', '#8a96a8', 1.5], key: ['#fff6e8', 2.0], fog: ['#c8dcf0', 200, 1400], sky: [[0.74, 0.84, 0.94], [0.26, 0.48, 0.86]], sun: [0.3, 0.8, 0.4] },
  italy:     { exp: 1.3, sat: 1.15, warm: 0.14, teal: 0.04, con: 1.06, vig: 0.76, mul: [1.03, 1.0, 0.96], rim: '#fff0c8', hemi: ['#d0e0f0', '#7a6a50', 1.35], key: ['#fff0d4', 2.1], fog: ['#c8d4e0', 60, 300], sky: [[0.8, 0.86, 0.92], [0.34, 0.56, 0.86]], sun: [-0.45, 0.75, 0.5] },
  dusk:      { exp: 1.4, sat: 1.15, warm: 0.2, teal: 0.08, con: 1.07, vig: 0.7, mul: [1.04, 0.99, 0.97], rim: '#ffb070', hemi: ['#8a90c0', '#5a4038', 1.1], key: ['#ffb070', 1.4], fog: ['#3a3048', 50, 260], sky: [[0.95, 0.6, 0.4], [0.3, 0.32, 0.6]], sun: [-0.7, 0.35, 0.6] },
  virus:     { exp: 1.45, sat: 1.2, warm: 0.04, teal: 0.2, con: 1.1, vig: 0.62, mul: [0.98, 1.0, 1.06], rim: '#8fd8ff', hemi: ['#6a8ac8', '#140e1c', 1.1], key: ['#ffd8c0', 2.0], fog: ['#060a1a', 6, 46], sky: [[0.03, 0.05, 0.12], [0.0, 0.01, 0.04]], sun: [0.5, 0.6, 0.6] },
};
let LOOK = LOOKS.citynight, KEYDIR = V(0, 1, 0);
function setLook(n) { const l = LOOK = LOOKS[n]; renderer.toneMappingExposure = l.exp; U.uSat.value = l.sat; U.uWarm.value = l.warm; U.uTeal.value = l.teal; U.uCon.value = l.con; U.uVig.value = l.vig; U.uMul.value.set(...l.mul); SR.RIM.col.value.set(l.rim);
  hemi.color.set(l.hemi[0]); hemi.groundColor.set(l.hemi[1]); hemi.intensity = l.hemi[2]; key.color.set(l.key[0]); key.intensity = l.key[1]; scene.fog.color.set(l.fog[0]); scene.fog.near = l.fog[1]; scene.fog.far = l.fog[2];
  SKY_U.lo.value.set(...l.sky[0]); SKY_U.hi.value.set(...l.sky[1]); STARS.visible = !!l.stars; KEYDIR = V(...l.sun).normalize(); }

// ================= SETS =================
// ---------- 1. Wuhan night street, New Year lanterns (origin) ----------
const CITY = new THREE.Group(); scene.add(CITY);
{ const gnd = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), D.surf('asphalt', '#2e3034', 80, 80)); gnd.rotation.x = -Math.PI / 2; gnd.position.y = -0.01; gnd.receiveShadow = true; CITY.add(gnd);
  D.street(CITY, 0, 0, 120, { w: 8 });
  const SIG = ['NOODLES', 'PHARMACY', 'TEA HOUSE', 'HOTPOT', 'BAKERY', 'MOBILE', 'FRUIT', 'DUMPLINGS', 'BOOKS', 'HOTEL', 'BUBBLE TEA', 'SHOES', 'CLINIC', 'BAOZI'];
  const COLS = ['#8a5a4a', '#6a6a72', '#9a8a72', '#5a6a7a', '#7a5a5a', '#8a7a6a'], r = rng(41); let k = 0;
  for (const side of [-1, 1]) for (let x = -52; x <= 52; x += 7.6) { const h = 13 + r() * 12; D.building(CITY, x, side * 12, side > 0 ? Math.PI : 0, { w: 7.4, h, d: 7, floors: Math.round(h / 3.3), night: true, col: COLS[k % 6], sign: SIG[k % SIG.length], awningCol: ['#b3202a', '#2a5a8a', '#c8a030', '#3a6a4a'][k % 4] }); k++; }
  D.skyline(CITY, 0, 0, 150, { night: true, n: 60, a0: -Math.PI * 1.02, arc: Math.PI * 1.04 }); D.skyline(CITY, 0, 0, 170, { night: true, n: 40, a0: 0, arc: Math.PI });
  for (let x = -48; x <= 48; x += 12) for (const s of [-1, 1]) D.streetLamp(CITY, x + (s > 0 ? 6 : 0), s * 5.2, { ry: s > 0 ? Math.PI / 2 : -Math.PI / 2, power: 25 });
  D.car(CITY, -14, 2.2, 0, { col: '#c8c8cc', lights: true }); D.car(CITY, 9, -2.2, Math.PI, { col: '#a8302a', lights: true }); D.car(CITY, 26, 2.2, 0, { col: '#2a4a7a' }); D.car(CITY, -30, -2.2, Math.PI, { col: '#e8d8a8' });
  for (let x = -40; x <= 40; x += 16) { D.tree(CITY, x + 3, -6.5, 4.5, { greens: ['#3a5a30', '#2f4a28', '#4a6a38'] }); D.tree(CITY, x - 5, 6.5, 4.2, { greens: ['#3a5a30', '#2f4a28', '#4a6a38'] }); }
  // red lantern strings across the street (glowing; bloom picks them up)
  const lanM = glow('#ff3a22', 1.6), capM = std('#d8a030', 0.4, 0.7), wireM = std('#141414');
  const lb = D.batch({ r: 0.5, m: 0.5 });
  for (let x = -48; x <= 48; x += 6) { const pts = []; for (let i = 0; i <= 16; i++) { const u = i / 16; pts.push(V(x, 6.2 - Math.sin(u * Math.PI) * 0.7, -8.5 + u * 17)); }
    const w = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.015, 4), wireM); CITY.add(w);
    for (let j = 1; j < 6; j++) { const u = j / 6, y = 6.2 - Math.sin(u * Math.PI) * 0.7 - 0.45, z = -8.5 + u * 17; const m = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), lanM); m.scale.y = 0.82; m.position.set(x, y, z); CITY.add(m);
      lb.add(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 10), '#d8a030', x, y + 0.29, z); lb.add(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 10), '#d8a030', x, y - 0.29, z); lb.add(new THREE.CylinderGeometry(0.015, 0.015, 0.3, 4), '#e8b040', x, y - 0.48, z); } }
  CITY.add(lb.mesh());
  for (const x of [-12, 12]) { const p = new THREE.PointLight('#ff6a40', 10, 14, 1.6); p.position.set(x, 5.2, 0); CITY.add(p); }
  // "Happy New Year" banner (2020)
  const ban = canvasTex(1024, 160, (g, w, h) => { g.fillStyle = '#b3141c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f0c040'; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#f8d860'; g.font = '92px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('HAPPY NEW YEAR 2020', w / 2, h / 2 + 4); });
  const bm = new THREE.Mesh(new THREE.PlaneGeometry(7, 1.1), new THREE.MeshStandardMaterial({ map: ban, emissiveMap: ban, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.5, side: THREE.DoubleSide })); bm.position.set(-6, 7.4, 0); bm.rotation.y = -Math.PI / 2; CITY.add(bm);
  for (const z of [-3.5, 3.5]) cyl(0.05, 0.05, 7.4, std('#2a2a2e'), -6, 3.7, z, CITY);
}
const SHOPBAGS = []; { for (let i = 0; i < 8; i++) { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.08), std(['#c41c1c', '#e8e0d0', '#d8a030', '#2a5a8a'][i % 4], 0.8)); b.position.y = -0.16; b.castShadow = true; g.add(b); const h = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.006, 4, 10, Math.PI), std('#1a1a1a')); h.position.y = -0.06; g.add(h); scene.add(g); SHOPBAGS.push(g); } }

// ---------- 2. hospital ward (WARD) ----------
const WARD = V(300, 0, 0);
const WR = D.room({ w: 10, d: 7, h: 3.2, wall: 'plaster', wallCol: '#cfe0d6', floor: 'tiles', floorCol: '#cfd4d0', ceilCol: '#eef0ee', trim: '#e8ece8', lights: [[-3, -0.5], [0, -0.5], [3, -0.5], [0, 2]], lightKind: 'panel', lightPower: 6, windows: [{ x: 0, y: 1.75, w: 1.8, h: 1.2, view: 'citynight', blinds: 0.6 }] });
WR.g.position.copy(WARD);
const BEDS = [], MONS = [];
const heartTex = canvasTex(256, 160, (g, w, h, t = 0) => { g.fillStyle = '#06140e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#38ff8a'; g.lineWidth = 4; g.beginPath(); for (let x = 0; x < w; x++) { const p = ((x + t * 90) % 120) / 120; const y = h * 0.55 - (p > 0.4 && p < 0.44 ? 50 : p > 0.44 && p < 0.47 ? -30 : 0) - Math.sin(p * 30) * 2; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.fillStyle = '#38ff8a'; g.font = '34px InterB'; g.fillText('HR 104', 10, 36); g.fillStyle = '#ffd040'; g.fillText('SpO2 91', 130, 36); });
{ const G = WR.g;
  for (const [i, bx] of [-3.2, 0, 3.2].entries()) { const B = new THREE.Group(); B.position.set(bx, 0, -2.2); G.add(B); BEDS.push(B);
    const b = D.batch({ r: 0.4, m: 0.5 }); b.box(0.98, 0.08, 2.05, '#c8ccd0', 0, 0.5, 0); for (const [x, z] of [[-0.45, -0.98], [0.45, -0.98], [-0.45, 0.98], [0.45, 0.98]]) { b.box(0.05, 0.5, 0.05, '#b8bcc0', x, 0.25, z); b.add(new THREE.SphereGeometry(0.05, 8, 6), '#2a2a2a', x, 0.05, z); }
    b.box(1.02, 0.75, 0.06, '#d8dce0', 0, 0.82, -1.03); b.box(1.02, 0.45, 0.06, '#d8dce0', 0, 0.68, 1.03); for (const sx of [-1, 1]) b.box(0.04, 0.04, 1.2, '#a8acb0', sx * 0.5, 0.78, 0.2); B.add(b.mesh());
    box(0.92, 0.14, 1.98, D.surf('fabric', '#f4f4f2', 2, 3), 0, 0.61, 0, B); const pl = box(0.62, 0.12, 0.34, std('#ffffff', 0.9), 0, 0.73, -0.78, B); pl.rotation.x = -0.35; pl.position.y = 0.76;
    const bl = box(0.96, 0.08, 1.15, D.surf('fabric', ['#6a9ac8', '#88b4d4', '#6a9ac8'][i], 2, 2), 0, 0.71, 0.42, B); B.userData.blanket = bl;
    // IV stand, bag, monitor
    const iv = D.batch({ r: 0.3, m: 0.7 }); iv.add(new THREE.CylinderGeometry(0.015, 0.015, 1.9, 8), '#c8ccd0', 0.75, 0.95, -0.8); iv.add(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 5), '#8a8e92', 0.75, 0.05, -0.8); iv.box(0.3, 0.02, 0.02, '#c8ccd0', 0.75, 1.88, -0.8); B.add(iv.mesh());
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, 0.04), new THREE.MeshStandardMaterial({ color: '#e8f4ff', roughness: 0.1, transparent: true, opacity: 0.7 })); bag.position.set(0.85, 1.74, -0.8); B.add(bag);
    const mon = box(0.36, 0.26, 0.12, std('#d8dce0', 0.5), -0.78, 1.32, -0.9, B); cyl(0.02, 0.02, 1.2, std('#a8acb0', 0.4, 0.6), -0.78, 0.6, -0.9, B); MONS.push(screen(B, 0.3, 0.2, heartTex, -0.78, 1.32, -0.839, 0, 1.0));
    if (i < 2) { const rail = cyl(0.015, 0.015, 3.2, std('#c8ccd0', 0.3, 0.7), bx + 1.6, 3.0, -1.9, G); rail.rotation.x = Math.PI / 2; D.curtain(G, bx + 1.6, 1.85, -2.1, 2.2, 2.3, Math.PI / 2, { col: '#8fb8c4', folds: 11 }); } }
  // X-ray light box on the right wall
  const lungTex = canvasTex(1024, 768, (g, w, h) => { g.fillStyle = '#05070a'; g.fillRect(0, 0, w, h);
    const film = (ox) => { g.save(); g.translate(ox, 0); g.fillStyle = '#0e1216'; g.fillRect(14, 14, w / 2 - 28, h - 28);
      const cx = w / 4 - 14; g.fillStyle = 'rgba(200,210,220,0.85)'; g.fillRect(cx - 14, 60, 28, h - 120);  // spine
      for (let i = 0; i < 9; i++) { g.strokeStyle = 'rgba(210,220,230,0.55)'; g.lineWidth = 9; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(cx + sd * 18, 120 + i * 58); g.quadraticCurveTo(cx + sd * 190, 90 + i * 58, cx + sd * 200, 170 + i * 58); g.stroke(); } }
      for (const sd of [-1, 1]) { g.fillStyle = 'rgba(30,40,50,0.9)'; g.beginPath(); g.ellipse(cx + sd * 105, 360, 85, 230, sd * 0.08, 0, 7); g.fill();
        // ground-glass clouding
        for (let k = 0; k < 60; k++) { const x = cx + sd * (60 + Math.random() * 90), y = 280 + Math.random() * 280, r = 20 + Math.random() * 40; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(230,236,240,0.32)'); gr.addColorStop(1, 'rgba(230,236,240,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); } }
      g.fillStyle = 'rgba(220,226,230,0.8)'; g.beginPath(); g.ellipse(cx + 40, 470, 70, 60, 0, 0, 7); g.fill();  // heart shadow
      g.fillStyle = '#d8e0e8'; g.font = '30px InterB'; g.fillText('L', 40, 60); g.restore(); };
    film(0); film(w / 2); });
  const LB = new THREE.Group(); LB.position.set(4.96, 1.65, 0.6); LB.rotation.y = -Math.PI / 2; G.add(LB);
  box(1.5, 0.95, 0.08, std('#e8ecef', 0.5), 0, 0, -0.04, LB); const lbs = screen(LB, 1.4, 0.85, lungTex, 0, 0, 0.005, 0, 1.25); WR.lightbox = LB; WR.lungs = lbs;
  const lbL = new THREE.PointLight('#dfeaff', 1.5, 3, 1.5); lbL.position.set(0, 0, 0.5); LB.add(lbL);
  // lab counter on the left wall: microscope, tube rack, result sheet
  const LC = new THREE.Group(); LC.position.set(-4.65, 0, 0.4); LC.rotation.y = Math.PI / 2; G.add(LC); WR.lab = LC;
  { const b = D.batch({ r: 0.5 }); b.box(1.8, 0.9, 0.6, '#e4e6e4', 0, 0.45, 0); b.box(1.86, 0.05, 0.64, '#5a6a6a', 0, 0.92, 0); b.box(1.8, 0.6, 0.3, '#e4e6e4', 0, 1.95, -0.15);
    b.box(0.2, 0.03, 0.22, '#2a2a2e', -0.55, 0.96, 0.02); b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.32, 8), '#2a2a2e', -0.55, 1.12, -0.05); b.add(new THREE.CylinderGeometry(0.025, 0.02, 0.18, 8), '#e8e8ea', -0.55, 1.22, 0.04, 0.5, 0, 0); b.box(0.14, 0.03, 0.12, '#2a2a2e', -0.55, 1.07, 0.05);
    b.box(0.34, 0.08, 0.1, '#e0e0e4', 0.1, 0.98, -0.05); for (let i = 0; i < 6; i++) b.add(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 8), ['#d84a4a', '#e8c040', '#5a9ad8', '#d84a4a', '#8ad87a', '#e8e8f0'][i], -0.03 + i * 0.05, 1.05, -0.05);
    LC.add(b.mesh()); }
  var resTex = canvasTex(768, 1024, (g, w, h, stamp = 1) => { g.fillStyle = '#f6f4ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a3a6a'; g.fillRect(0, 0, w, 110); g.fillStyle = '#fff'; g.font = '54px InterB'; g.fillText('LAB REPORT', 40, 75);
    g.fillStyle = '#222'; g.font = '34px InterB'; g.fillText('Patient: #0412', 40, 180); g.fillText('Sample: throat swab', 40, 230); g.fillStyle = '#ccc'; g.fillRect(40, 260, w - 80, 4);
    const rows = [['Influenza A', 'NEGATIVE'], ['Influenza B', 'NEGATIVE'], ['RSV', 'NEGATIVE'], ['Adenovirus', 'NEGATIVE']];
    rows.forEach(([a, b], i) => { g.fillStyle = '#222'; g.font = '40px InterB'; g.fillText(a, 40, 340 + i * 110); if (i < Math.ceil(stamp * 4)) { g.fillStyle = '#c41c1c'; g.fillText(b, 420, 340 + i * 110); } });
    g.fillStyle = '#555'; g.font = '30px InterB'; g.fillText('Cause: unknown', 40, 830); });
  const RS = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.4), new THREE.MeshStandardMaterial({ map: resTex, roughness: 0.9 })); RS.rotation.x = -Math.PI / 2; RS.rotation.z = 0.1; RS.position.set(0.55, 0.951, 0.06); LC.add(RS); WR.res = RS;
  // whiteboard: patient cards with lines that meet at one place
  var wbTex = canvasTex(1280, 800, (g, w, h, k = 0) => { g.fillStyle = '#fbfbf8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#9a9a9a'; g.lineWidth = 16; g.strokeRect(0, 0, w, h);
    const cards = [[150, 120], [430, 90], [760, 110], [1080, 160], [170, 640], [520, 690], [1060, 640]];
    const mx = 640, my = 400;
    cards.forEach(([x, y], i) => { const kk = clamp(k * 1.4 - i * 0.08); if (kk > 0) { g.strokeStyle = '#c41c1c'; g.lineWidth = 7; g.beginPath(); g.moveTo(x, y); g.lineTo(lerp(x, mx, kk), lerp(y, my, kk)); g.stroke(); }
      g.save(); g.translate(x, y); g.rotate((i % 3 - 1) * 0.05); g.fillStyle = '#fff6a8'; g.fillRect(-90, -55, 180, 110); g.fillStyle = '#333'; g.font = '30px InterB'; g.textAlign = 'center'; g.fillText('PATIENT', 0, -8); g.font = '38px InterB'; g.fillText('#' + (401 + i * 3), 0, 36); g.restore(); });
    const a = clamp(k * 2 - 1); g.globalAlpha = a; g.fillStyle = '#fff'; g.strokeStyle = '#c41c1c'; g.lineWidth = 9; g.beginPath(); g.ellipse(mx, my, 210, 80, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#c41c1c'; g.font = '56px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SEAFOOD MARKET?', mx, my + 2); g.globalAlpha = 1; });
  const WB = new THREE.Group(); WB.position.set(-4.96, 1.75, 2.45); WB.rotation.y = Math.PI / 2; G.add(WB); box(1.66, 1.06, 0.04, std('#b8bcc0', 0.4, 0.6), 0, 0, -0.03, WB); const wbs = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), new THREE.MeshStandardMaterial({ map: wbTex, roughness: 0.4 })); wbs.position.z = 0.0; WB.add(wbs); WR.wb = WB;
  D.cabinet(G, 4.4, -3.0, 0); D.extinguisher(G, 4.97, 1.0, 2.6, -Math.PI / 2); D.bin(G, 1.6, -0.9); D.clock(G, -2.0, 2.6, -3.47, 0); D.plant(G, -4.4, -3.0, 1.0);
  const sign = canvasTex(512, 128, (g, w, h) => { g.fillStyle = '#1a5a8a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '60px InterB'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('WARD 3', w / 2, h / 2); });
  screen(G, 0.9, 0.22, sign, 2.2, 2.75, -3.47, 0, 0.9);
}

// ---------- 3. the Huanan seafood market (MKT) ----------
const MKT = V(-300, 0, 0);
const MK = new THREE.Group(); MK.position.copy(MKT); scene.add(MK);
{ const gnd = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), D.surf('concrete', '#8e8c86', 60, 60)); gnd.rotation.x = -Math.PI / 2; gnd.receiveShadow = true; MK.add(gnd);
  D.street(MK, 0, 9, 120, { w: 8 });
  // the market hall: long low block, stall openings with roller shutters, big sign on the roof edge
  const hallTex = canvasTex(2048, 512, (g, w, h) => { g.fillStyle = '#c8c4b8'; g.fillRect(0, 0, w, h); for (let i = 0; i < 10; i++) { const x = 30 + i * 202; g.fillStyle = '#3a3630'; g.fillRect(x, 170, 180, 342); g.fillStyle = i % 3 === 1 ? '#8a8e90' : '#ffe2a8'; g.fillRect(x + 8, 178, 164, 334);
      if (i % 3 === 1) for (let y = 180; y < 512; y += 12) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x + 8, y, 164, 3); } else { g.fillStyle = 'rgba(60,40,20,0.35)'; g.fillRect(x + 20, 360, 140, 150); }
      g.fillStyle = ['#b3202a', '#1a5a8a', '#2a6a4a'][i % 3]; g.fillRect(x, 120, 180, 44); g.fillStyle = '#fff'; g.font = '30px InterB'; g.textAlign = 'center'; g.fillText(['FISH', 'SHRIMP', 'CRAB', 'SEAFOOD', 'FROZEN', 'FISH', 'SHELLFISH', 'MEAT', 'FISH', 'POULTRY'][i], x + 90, 153); }
    g.fillStyle = 'rgba(0,0,0,0.15)'; for (let i = 0; i < 2000; i++) g.fillRect(Math.random() * w, Math.random() * 120, 2, 2); });
  const hall = new THREE.Mesh(new THREE.BoxGeometry(30, 6.5, 12), [std('#b8b4a8'), std('#b8b4a8'), std('#6a6a6e'), std('#6a6a6e'), new THREE.MeshStandardMaterial({ map: hallTex, roughness: 0.9 }), std('#b8b4a8')]); hall.position.set(0, 3.25, -8); hall.castShadow = hall.receiveShadow = true; MK.add(hall);
  const sgn = canvasTex(2048, 256, (g, w, h) => { g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b3202a'; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14); g.fillStyle = '#b3202a'; g.font = '150px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('HUANAN SEAFOOD WHOLESALE MARKET', w / 2, h / 2 + 6); });
  const sm = new THREE.Mesh(new THREE.BoxGeometry(22, 2.6, 0.2), [std('#ddd'), std('#ddd'), std('#ddd'), std('#ddd'), new THREE.MeshStandardMaterial({ map: sgn, roughness: 0.6, emissiveMap: sgn, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.15 }), std('#ddd')]); sm.position.set(0, 7.3, -1.95); sm.castShadow = true; MK.add(sm);
  // stalls in front: awnings, ice crates with fish, water tanks, buckets
  const r = rng(77);
  for (let i = 0; i < 6; i++) { const x = -12.5 + i * 5; const S = new THREE.Group(); S.position.set(x, 0, -0.4); MK.add(S);
    const b = D.batch({ r: 0.6 }); b.box(2.6, 0.8, 1.0, '#7a7e82', 0, 0.4, 0); b.box(2.7, 0.06, 1.1, '#9aa0a4', 0, 0.83, 0);
    for (let k = 0; k < 3; k++) { b.box(0.7, 0.12, 0.8, '#e8eef2', -0.85 + k * 0.85, 0.92, 0); for (let f = 0; f < 4; f++) b.add(new THREE.SphereGeometry(0.1, 10, 6), ['#c8ccd0', '#e08a4a', '#8a9aa8', '#d8b8a0'][(i + k + f) % 4], -1.05 + k * 0.85 + f * 0.13, 1.0, -0.2 + (f % 2) * 0.35, 0, r() * 3, 0, 2.2, 0.6, 0.8); }
    for (const sx of [-1.3, 1.3]) b.box(0.06, 2.4, 0.06, '#5a5a5e', sx, 1.2, 0.5); S.add(b.mesh());
    const aw = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.05, 1.6), new THREE.MeshStandardMaterial({ map: canvasTex(256, 64, (g) => { for (let s = 0; s < 8; s++) { g.fillStyle = s % 2 ? '#f4f0e8' : ['#b3202a', '#1a5a8a', '#2a7a5a'][i % 3]; g.fillRect(s * 32, 0, 32, 64); } }), roughness: 0.8 })); aw.position.set(0, 2.45, 0.1); aw.rotation.x = 0.22; aw.castShadow = true; S.add(aw);
    const tank = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.6, 0.6), new THREE.MeshStandardMaterial({ color: '#4a9ac8', roughness: 0.05, transparent: true, opacity: 0.55 })); tank.position.set(0.5, 0.3, 1.0); S.add(tank);
    const bu = cyl(0.2, 0.16, 0.35, std(['#2a6ab8', '#d84a3a'][i % 2], 0.6), -0.9, 0.18, 0.95, S); bu.castShadow = true;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), glow('#ffe0a0', 3)); bulb.position.set(0, 2.15, 0.2); S.add(bulb); }
  D.building(MK, -22, -9, 0, { w: 9, h: 16, floors: 5, col: '#8a7a6a', sign: 'HOTEL' }); D.building(MK, 22, -9, 0, { w: 9, h: 18, floors: 6, col: '#6a6a72', sign: 'PHARMACY' }); D.building(MK, -6, 40, Math.PI, { w: 12, h: 20, col: '#9a8a72', sign: 'BANK' }); D.building(MK, 10, 40, Math.PI, { w: 10, h: 15, col: '#7a5a5a', sign: 'NOODLES' });
  D.skyline(MK, 0, 0, 150, { n: 50, a0: -Math.PI, arc: Math.PI }); for (let x = -30; x <= 30; x += 10) D.streetLamp(MK, x, 4.6, { on: false, ry: Math.PI / 2 });
  for (let i = 0; i < 4; i++) D.car(MK, -24 + i * 15, 10.5 + (i % 2) * 0.0, i % 2 ? 0 : Math.PI, {}); D.trashCan(MK, 15.5, 3.6); D.trashCan(MK, -15.5, 3.6);
  // stacked foam boxes and crates by the stalls
  const cb = D.batch({ r: 0.9 }); for (let i = 0; i < 14; i++) cb.box(0.6, 0.35, 0.45, i % 3 ? '#f2f2ee' : '#3a6aa8', -14 + (i % 7) * 4.6 + (i > 6 ? 1.4 : 0), 0.18 + (i > 6 ? 0.35 : 0), 1.2 + (i % 2) * 0.1, r() * 0.3); MK.add(cb.mesh());
}

// ---------- 4. office (OFF): Dr. Zhang's room, the health commission, WHO in Geneva ----------
const OFF = V(0, 0, 300);
const OR = D.room({ w: 7, d: 6, h: 3, wall: 'plaster', wallCol: '#e6dfd0', floor: 'wood', floorCol: '#8a6444', lights: [[0, 0]], lightKind: 'panel', lightPower: 5, windows: [{ x: -1.6, y: 1.65, w: 1.6, h: 1.3, view: 'day', blinds: 0.5, light: 6, lightCol: '#fff4dc' }] });
OR.g.position.copy(OFF);
const SCR = {};
SCR.ct = canvasTex(1024, 640, (g, w, h) => { g.fillStyle = '#0a0c10'; g.fillRect(0, 0, w, h); for (const [cx, n] of [[w * 0.28, 'CT 1'], [w * 0.72, 'CT 2']]) { g.fillStyle = '#c8ccd0'; g.beginPath(); g.ellipse(cx, h / 2, 190, 150, 0, 0, 7); g.fill(); g.fillStyle = '#14181c'; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(cx + sd * 85, h / 2 - 5, 75, 115, sd * 0.2, 0, 7); g.fill(); }
    for (let k = 0; k < 70; k++) { const sd = k % 2 ? 1 : -1, x = cx + sd * (50 + Math.random() * 80), y = h / 2 - 80 + Math.random() * 170, r = 14 + Math.random() * 26; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(220,226,230,0.4)'); gr.addColorStop(1, 'rgba(220,226,230,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    g.fillStyle = '#e8eef4'; g.font = '30px InterB'; g.fillText(n, cx - 170, 70); } g.fillStyle = '#ffd040'; g.font = '30px InterB'; g.fillText('Hubei Provincial Hospital of Integrated Chinese & Western Medicine', 30, h - 30); });
SCR.notice = canvasTex(1024, 640, (g, w, h) => { g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, w, h); g.fillStyle = '#b3141c'; g.fillRect(0, 0, w, 90); g.fillStyle = '#fff'; g.font = '42px InterB'; g.fillText('Wuhan Municipal Health Commission', 30, 60);
  g.fillStyle = '#222'; g.font = '50px InterB'; g.fillText('PUBLIC NOTICE', 30, 170); g.font = '36px InterB'; ['Viral pneumonia cases: 27', 'Serious condition: 7', 'Cause: under investigation', 'Date: 31 December 2019'].forEach((s, i) => g.fillText(s, 30, 260 + i * 80)); });
SCR.who = canvasTex(1024, 640, (g, w, h) => { g.fillStyle = '#0d2a4a'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a6ab0'; g.fillRect(0, 0, w, 86); g.fillStyle = '#fff'; g.font = '40px InterB'; g.fillText('WORLD HEALTH ORGANIZATION', 30, 58);
  // simple world map dots
  g.fillStyle = 'rgba(160,200,240,0.45)'; const r = rng(9); for (let i = 0; i < 900; i++) { const x = 40 + r() * 600, y = 130 + r() * 300; const inLand = (x - 180) ** 2 / 9000 + (y - 230) ** 2 / 6000 < 1 || (x - 300) ** 2 / 4000 + (y - 330) ** 2 / 3000 < 1 || (x - 470) ** 2 / 16000 + (y - 220) ** 2 / 5000 < 1 || (x - 560) ** 2 / 2500 + (y - 370) ** 2 / 2000 < 1; if (inLand) g.fillRect(x, y, 5, 5); }
  g.fillStyle = '#ff3a2a'; g.beginPath(); g.arc(520, 245, 12, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,58,42,0.6)'; g.lineWidth = 4; g.beginPath(); g.arc(520, 245, 26, 0, 7); g.stroke();
  g.fillStyle = '#ffd040'; g.fillRect(660, 130, 340, 300); g.fillStyle = '#1a1a1a'; g.font = '40px Anton'; g.fillText('NEW REPORT', 680, 185); g.font = '28px InterB'; ['Wuhan, China', 'Pneumonia of', 'unknown cause', '27 cases', '31 Dec 2019'].forEach((s, i) => g.fillText(s, 680, 240 + i * 38)); });
SCR.tv = canvasTex(1024, 576, (g, w, h) => { g.fillStyle = '#1a2a48'; g.fillRect(0, 0, w, h); g.fillStyle = '#b3141c'; g.fillRect(0, h - 150, w, 90); g.fillStyle = '#fff'; g.font = '56px Anton'; g.fillText('WUHAN: 27 PNEUMONIA CASES, CAUSE UNKNOWN', 30, h - 85); g.fillStyle = '#f0c040'; g.fillRect(0, h - 60, w, 60); g.fillStyle = '#1a1a1a'; g.font = '34px InterB'; g.fillText('BREAKING NEWS  ·  31 DECEMBER 2019', 30, h - 18);
  g.fillStyle = '#d8e0e8'; g.beginPath(); g.ellipse(w / 2, 220, 120, 120, 0, 0, 7); g.fill(); g.fillStyle = '#2a3a5a'; g.beginPath(); g.ellipse(w / 2, 470, 200, 140, 0, Math.PI, 0); g.fill(); g.fillStyle = '#17141a'; for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(w / 2 + sx * 35, 205, 10, 14, 0, 0, 7); g.fill(); } g.fillRect(w / 2 - 20, 265, 40, 6); });
{ const G = OR.g; const desk = D.batch({ r: 0.55 }); desk.box(2.0, 0.06, 0.9, '#6a4a30', 0.4, 0.76, -1.6); for (const [x, z] of [[-0.55, -2.0], [1.35, -2.0], [-0.55, -1.2], [1.35, -1.2]]) desk.box(0.06, 0.76, 0.06, '#4a3424', x, 0.38, z); desk.box(0.5, 0.6, 0.8, '#5a3e28', 1.1, 0.4, -1.6); G.add(desk.mesh());
  box(0.7, 0.44, 0.04, std('#1a1a1e', 0.4), 0.2, 1.08, -1.85, G); cyl(0.02, 0.02, 0.24, std('#1a1a1e'), 0.2, 0.86, -1.87, G); box(0.24, 0.02, 0.16, std('#1a1a1e'), 0.2, 0.79, -1.87, G);
  OR.mon = screen(G, 0.66, 0.4, SCR.ct, 0.2, 1.08, -1.828, 0, 1.0);
  box(0.42, 0.02, 0.14, std('#2a2a2e', 0.5), 0.2, 0.795, -1.45, G);   // keyboard
  const ph = new THREE.Group(); ph.position.set(-0.3, 0.79, -1.5); G.add(ph); box(0.2, 0.06, 0.18, std('#e8e4dc', 0.5), 0, 0.03, 0, ph); OR.handset = box(0.22, 0.05, 0.06, std('#e8e4dc', 0.5), 0, 0.085, 0, ph);
  // files of scans on the desk
  const fs = D.batch({ r: 0.9 }); for (let i = 0; i < 5; i++) fs.box(0.32, 0.012, 0.42, ['#e8d8a8', '#d8c898', '#2a2e34'][i % 3], 0.95 + (i % 2) * 0.05, 0.8 + i * 0.013, -1.55, 0.1 * i); G.add(fs.mesh());
  D.bookshelf(G, -2.6, -2.75, 0); D.plant(G, 2.9, -2.6, 1.1); D.cabinet(G, 2.2, -2.75, 0); D.frame(G, 1.6, 2.0, -2.97, 0, {}); D.clock(G, -0.2, 2.45, -2.97, 0); D.coatRack(G, 3.0, 1.5);
  const gl = new THREE.Group(); gl.position.set(-0.45, 0.79, -1.85); G.add(gl); cyl(0.07, 0.08, 0.04, std('#5a3a22'), 0, 0.02, 0, gl); cyl(0.012, 0.012, 0.12, std('#c8a040', 0.3, 0.8), 0, 0.09, 0, gl);
  const gm = new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 16), new THREE.MeshStandardMaterial({ map: canvasTex(256, 128, (g) => { g.fillStyle = '#3a7ac0'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#7ab060'; for (const [x, y, rx, ry] of [[50, 50, 30, 25], [70, 90, 15, 20], [130, 45, 25, 20], [140, 80, 15, 22], [190, 50, 40, 22], [215, 95, 14, 9]]) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); } }), roughness: 0.5 })); gm.position.y = 0.3; gl.add(gm); OR.globe = gl; }
{ const G = OR.g; const fw = new THREE.Mesh(new THREE.PlaneGeometry(7, 3), D.surf('plaster', '#e6dfd0', 3, 1)); fw.position.set(0, 1.5, 3); fw.rotation.y = Math.PI; fw.receiveShadow = true; G.add(fw);
  box(0.95, 2.1, 0.06, D.surf('wood', '#6b4428', 1, 2), -2.2, 1.05, 2.97, G); D.bookshelf(G, 1.6, 2.75, Math.PI); D.frame(G, -0.4, 1.7, 2.97, Math.PI, {}); D.plant(G, 0.3, 2.6, 1.0); }
const WALLMATS = []; OR.g.traverse(m => { if (m.isMesh && m.geometry.type === 'PlaneGeometry' && m.material.map && m.material.color && Math.abs(m.position.y - 1.5) < 0.01) WALLMATS.push(m.material); });
function offStyle(kind) { const c = { zhang: '#ffffff', health: '#dfe6ff', who: '#e6f2ff' }[kind]; WALLMATS.forEach(m => m.color.set(c)); OR.mon.material.map = kind === 'zhang' ? SCR.ct : kind === 'health' ? SCR.notice : SCR.who; OR.globe.visible = kind === 'who'; }

// ---------- 5. Dr. Li's flat at night (APT), family TV corner ----------
const APT = V(300, 0, 300);
const AR = D.room({ w: 6.5, d: 5, h: 2.8, wall: 'wallpaper', wallCol: '#c8b89a', floor: 'wood', floorCol: '#7a5434', lights: [[1.6, 0.5]], lightPower: 3, windows: [{ x: -0.6, y: 1.5, w: 1.6, h: 1.4, view: 'citynight', curtains: '#7a4a3a' }] });
AR.g.position.copy(APT);
const phoneTex = canvasTex(360, 720, (g, w, h, k = 1) => { g.fillStyle = '#eef0f2'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a2e34'; g.fillRect(0, 0, w, 90); g.fillStyle = '#fff'; g.font = '30px InterB'; g.fillText('Class of 2004 (med)', 20, 58);
  const bub = (y, txt, me) => { g.font = '24px InterB'; const lines = txt; const bw = 270, bh = 22 + lines.length * 30, x = me ? w - bw - 16 : 16; g.fillStyle = me ? '#95ec69' : '#ffffff'; g.beginPath(); g.roundRect(x, y, bw, bh, 12); g.fill(); g.fillStyle = '#1a1a1a'; lines.forEach((s, i) => g.fillText(s, x + 14, y + 36 + i * 30)); return y + bh + 18; };
  let y = 120; y = bub(y, ['Anyone hear about the', 'pneumonia cases?'], false); if (k > 0.2) y = bub(y, ['Several patients at our', 'hospital, linked to the', 'seafood market. Looks', 'like SARS.'], true); if (k > 0.55) y = bub(y, ['Tell your families', 'to be careful.', 'Protect yourselves.'], true); });
{ const G = AR.g; const desk = D.batch({ r: 0.6 }); desk.box(1.3, 0.05, 0.6, '#5a3e28', 1.9, 0.74, -2.15); for (const [x, z] of [[1.3, -2.4], [2.5, -2.4], [1.3, -1.9], [2.5, -1.9]]) desk.box(0.05, 0.74, 0.05, '#3a2a1a', x, 0.37, z); G.add(desk.mesh());
  D.lamp(G, 2.3, -2.25, { y: 0.77, kind: 'desk' }); D.bookshelf(G, -2.6, -2.25, 0); D.frame(G, 1.9, 1.75, -2.47, 0, {}); D.rug(G, 0, 0, 2.6, 1.8, {});
  const books = D.batch({ r: 0.9 }); for (let i = 0; i < 4; i++) books.box(0.22, 0.04, 0.3, ['#7a2a22', '#2f4a6a', '#d8cfb8', '#3e5a34'][i], 1.6, 0.79 + i * 0.04, -2.15, 0.2 * i); G.add(books.mesh());
  // TV corner on the left wall + sofa facing it
  box(1.4, 0.5, 0.45, D.surf('wood', '#4a3424', 2, 1), -3.0, 0.25, 0.8, G, Math.PI / 2); box(1.1, 0.64, 0.05, std('#0e0e10', 0.3), -2.95, 0.95, 0.8, G, Math.PI / 2); AR.tv = screen(G, 1.02, 0.57, SCR.tv, -2.92, 0.95, 0.8, Math.PI / 2, 1.05);
  const sofa = D.batch({ r: 1 }); sofa.box(0.85, 0.42, 1.9, '#6a3a3a', -0.6, 0.21, 0.8); sofa.box(0.22, 0.85, 1.9, '#5a3030', -0.17, 0.42, 0.8); for (const z of [-0.15, 1.75]) sofa.box(0.85, 0.62, 0.18, '#5a3030', -0.6, 0.31, z); G.add(sofa.mesh());
  AR.tvL = new THREE.PointLight('#8ab0ff', 3, 4, 1.6); AR.tvL.position.set(-2.5, 1.0, 0.8); G.add(AR.tvL); }
const PHONE = new THREE.Group(); { box(0.075, 0.15, 0.01, std('#141416', 0.3), 0, 0, 0, PHONE); const s = screen(PHONE, 0.068, 0.138, phoneTex, 0, 0, 0.0055, 0, 1.0); PHONE.scr = s; scene.add(PHONE); }

// ---------- 6. police room (POL) ----------
const POL = V(300, 0, 420);
const PR = D.room({ w: 6, d: 5, h: 2.8, wall: 'plaster', wallCol: '#c4ccd0', floor: 'tiles', floorCol: '#b8bab4', lights: [[0, 0]], lightKind: 'panel', lightPower: 5, windows: [{ x: 1.6, y: 1.7, w: 1.0, h: 0.9, view: 'day', blinds: 0.7 }] });
PR.g.position.copy(POL);
const paperTex = canvasTex(600, 800, (g, w, h) => { g.fillStyle = '#f6f4ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#222'; g.font = '44px InterB'; g.textAlign = 'center'; g.fillText('LETTER OF', w / 2, 90); g.fillText('ADMONITION', w / 2, 145); g.textAlign = 'left'; g.fillStyle = '#888'; for (let i = 0; i < 12; i++) g.fillRect(50, 210 + i * 40, w - 100 - (i % 3) * 60, 10);
  g.strokeStyle = '#c41c1c'; g.lineWidth = 8; g.beginPath(); g.arc(w - 140, h - 130, 70, 0, 7); g.stroke(); g.fillStyle = '#c41c1c'; g.font = '30px InterB'; g.textAlign = 'center'; g.fillText('POLICE', w - 140, h - 120); });
{ const G = PR.g; const tb = D.batch({ r: 0.5 }); tb.box(1.8, 0.05, 0.9, '#8a8e92', 0, 0.75, -0.6); for (const [x, z] of [[-0.85, -1.0], [0.85, -1.0], [-0.85, -0.2], [0.85, -0.2]]) tb.box(0.05, 0.75, 0.05, '#5a5e62', x, 0.375, z); G.add(tb.mesh());
  PR.paper = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.28), new THREE.MeshStandardMaterial({ map: paperTex, roughness: 0.9 })); PR.paper.rotation.x = -Math.PI / 2; PR.paper.position.set(0, 0.777, -0.6); G.add(PR.paper);
  cyl(0.006, 0.006, 0.14, std('#1a1a1a'), 0.18, 0.782, -0.5, G).rotation.z = Math.PI / 2;
  D.cabinet(G, -2.4, -2.25, 0); D.cabinet(G, -1.6, -2.25, 0); D.clock(G, 0, 2.2, -2.47, 0); D.board(G, 1.4, 1.6, -2.47, 0, {}); }

// ---------- 7. memorial table (MEM) ----------
const MEM = V(300, 0, 540);
const MR = new THREE.Group(); MR.position.copy(MEM); scene.add(MR);
const LIPHOTO = canvasTex(512, 640, (g, w, h) => { g.fillStyle = '#d8d4cc'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a3a40'; g.beginPath(); g.ellipse(w / 2, h + 40, 220, 220, 0, Math.PI, 0); g.fill();
  g.fillStyle = '#f8f6f2'; g.strokeStyle = '#1a1a1a'; g.lineWidth = 12; g.beginPath(); g.ellipse(w / 2, 300, 150, 145, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#141214'; g.beginPath(); g.ellipse(w / 2, 220, 156, 90, 0, Math.PI, 0); g.fill();
  g.lineWidth = 9; for (const sx of [-1, 1]) { g.beginPath(); g.arc(w / 2 + sx * 55, 300, 38, 0, 7); g.stroke(); g.beginPath(); g.ellipse(w / 2 + sx * 55, 302, 9, 13, 0, 0, 7); g.fillStyle = '#141214'; g.fill(); } g.beginPath(); g.moveTo(w / 2 - 17, 300); g.lineTo(w / 2 + 17, 300); g.stroke(); g.beginPath(); g.moveTo(w / 2 - 25, 380); g.quadraticCurveTo(w / 2, 392, w / 2 + 25, 380); g.stroke();
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(40,30,20,0.15)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
const CANDLES = [];
{ const G = MR; const wall = new THREE.Mesh(new THREE.PlaneGeometry(12, 6), D.surf('plaster', '#4a4440', 4, 2)); wall.position.set(0, 3, -1.2); wall.receiveShadow = true; G.add(wall); const fl = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), D.surf('wood', '#3a2a1e', 4, 3)); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; G.add(fl);
  box(1.6, 0.8, 0.6, D.surf('fabric', '#f2f0ea', 2, 1), 0, 0.4, -0.6, G);
  const fr = new THREE.Group(); fr.position.set(0, 1.12, -0.75); fr.rotation.x = -0.12; G.add(fr); box(0.42, 0.52, 0.03, std('#141214', 0.4), 0, 0, -0.016, fr); screen(fr, 0.34, 0.43, LIPHOTO, 0, 0, 0.001, 0, 0.62);
  const rib = D.batch({ r: 0.6 }); rib.box(0.045, 0.2, 0.01, '#0a0a0a', -0.15, 0.2, 0.01, 0, 0.75); rib.box(0.045, 0.2, 0.01, '#0a0a0a', 0.15, 0.2, 0.01, 0, -0.75); fr.add(rib.mesh());
  const leg = cyl(0.01, 0.01, 0.35, std('#141214'), 0, -0.2, -0.12, fr); leg.rotation.x = 0.5;
  // white chrysanthemums
  const fb = D.batch({ r: 0.9 }); const r = rng(13); for (const sx of [-1, 1]) { fb.add(new THREE.CylinderGeometry(0.06, 0.05, 0.22, 12), '#d8dce0', sx * 0.55, 0.91, -0.65); for (let i = 0; i < 9; i++) { const a = r() * 6.28, rr = r() * 0.12; fb.add(new THREE.IcosahedronGeometry(0.055, 1), i % 4 ? '#f6f6f0' : '#f0e6a8', sx * 0.55 + Math.cos(a) * rr, 1.12 + r() * 0.12, -0.65 + Math.sin(a) * rr); fb.add(new THREE.CylinderGeometry(0.005, 0.005, 0.2, 4), '#4a6a3a', sx * 0.55 + Math.cos(a) * rr * 0.5, 1.0, -0.65 + Math.sin(a) * rr * 0.5); } }
  G.add(fb.mesh());
  for (const [x, z] of [[-0.3, -0.45], [0.3, -0.45], [-0.15, -0.38], [0.15, -0.38]]) { cyl(0.03, 0.03, 0.12 + Math.abs(x) * 0.2, std('#f4efe0', 0.6), x, 0.86 + Math.abs(x) * 0.1, z, G); const h = 0.12 + Math.abs(x) * 0.2; const fl2 = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), glow('#ffb850', 4)); fl2.scale.y = 1.8; fl2.position.set(x, 0.8 + h + 0.035, z); G.add(fl2); CANDLES.push(fl2); }
  const cL = new THREE.PointLight('#ffa850', 4, 4, 1.4); cL.position.set(0, 1.1, -0.2); G.add(cL); MR.cl = cL; }

// ---------- 8. the virus void (VOID) ----------
const VOID = V(0, 300, -400);
const VG = new THREE.Group(); VG.position.copy(VOID); scene.add(VG);
const VIRS = [];
{ const mk = (s) => { const b = D.batch({ r: 0.55 }); b.add(new THREE.IcosahedronGeometry(1, 3), '#b8bcc4', 0, 0, 0); const r = rng(s), n = 46;
    for (let i = 0; i < n; i++) { const y = 1 - (i + 0.5) / n * 2, rad = Math.sqrt(1 - y * y), th = i * 2.399; const d = V(Math.cos(th) * rad, y, Math.sin(th) * rad); const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d); const e = new THREE.Euler().setFromQuaternion(q);
      const st = new THREE.CylinderGeometry(0.05, 0.07, 0.36, 6); st.applyQuaternion(q); st.translate(d.x * 1.15, d.y * 1.15, d.z * 1.15); b.add(st, '#c8322a', 0, 0, 0);
      const tip = new THREE.SphereGeometry(0.13, 8, 6); tip.translate(d.x * 1.38, d.y * 1.38, d.z * 1.38); b.add(tip, '#e0483a', 0, 0, 0);
      if (i % 5 === 0) { const m = new THREE.SphereGeometry(0.07, 6, 4); m.translate(d.x * 1.02, d.y * 1.02, d.z * 1.02); b.add(m, '#e8b040', 0, 0, 0); } }
    const m = b.mesh(); const ink = new THREE.Mesh(m.geometry, new THREE.MeshBasicMaterial({ color: '#0a0810', side: THREE.BackSide })); ink.scale.setScalar(1.025); m.add(ink); return m; };
  const proto = mk(3), r = rng(99);
  for (let i = 0; i < 26; i++) { const m = proto.clone(); const s = i === 0 ? 1.4 : 0.35 + r() * 0.7; m.scale.setScalar(s); m.position.set(i === 0 ? 0 : (r() - 0.5) * 22, i === 0 ? 0 : (r() - 0.5) * 30, i === 0 ? 0 : -3 - r() * 24); m.userData = { s, ax: V(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), sp: 0.2 + r() * 0.3, p0: m.position.clone(), ph: r() * 6 }; VG.add(m); VIRS.push(m); }
  const motes = D.dust(VG, 0, 0, -8, 26, 34, 26, 700, { col: '#9fd0ff', size: 0.06, opacity: 0.5 }); VG.motes = motes; }

// ================= EPISODE 2 SETS =================
// ---------- lab (LAB): benches, microscope, sequencer screen ----------
const LAB = V(600, 0, 0);
const LBR = D.room({ w: 9, d: 7, h: 3.2, wall: 'plaster', wallCol: '#dfe8ee', floor: 'tiles', floorCol: '#d0d6da', ceilCol: '#eef2f4', trim: '#e4eaee', lights: [[-2.5, -0.5], [2.5, -0.5], [0, 1.8]], lightKind: 'panel', lightPower: 6, windows: [{ x: 2.6, y: 1.8, w: 1.4, h: 1.0, view: 'citynight', blinds: 0.6 }] });
LBR.g.position.copy(LAB);
const genomeTex = canvasTex(1024, 640, (g, w, h, k = 0) => { g.fillStyle = '#0a1420'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a6ab0'; g.fillRect(0, 0, w, 70); g.fillStyle = '#fff'; g.font = '36px InterB'; g.fillText('2019-nCoV  ·  GENOME SEQUENCE', 24, 48);
  const C = { A: '#5ad87a', C: '#5aa8ff', G: '#ffd040', T: '#ff6a5a' }, r = rng(17); g.font = '26px InterB';
  for (let row = 0; row < 15; row++) { let x = 24; const y = 110 + row * 34; for (let i = 0; i < 34; i++) { const ch = 'ACGT'[Math.floor(r() * 4)]; if (row * 34 + i < k * 520) { g.fillStyle = C[ch]; g.fillText(ch, x, y); } x += 28; } }
  if (k > 0.75) { const a = clamp((k - 0.75) / 0.2); g.globalAlpha = a; g.fillStyle = '#ffd400'; g.fillRect(0, h - 70, w, 70); g.fillStyle = '#111'; g.font = '38px Anton'; g.fillText('SHARED WITH SCIENTISTS WORLDWIDE', 24, h - 20); g.globalAlpha = 1; } });
const MICRO = {};
{ const G = LBR.g; const b = D.batch({ r: 0.45 });
  for (const z of [-0.6, 1.6]) { b.box(4.2, 0.9, 0.9, '#e8eaec', -0.2, 0.45, z); b.box(4.3, 0.05, 1.0, '#2a3a44', -0.2, 0.92, z); }
  b.box(4.2, 0.9, 0.7, '#e8eaec', -0.2, 0.45, -3.1); b.box(4.3, 0.05, 0.76, '#2a3a44', -0.2, 0.92, -3.1); b.box(1.6, 1.2, 0.7, '#cfd6da', 3.6, 1.55, -3.1); b.box(1.6, 0.9, 0.75, '#e8eaec', 3.6, 0.45, -3.1);   // fume hood
  // microscope on the front bench
  b.box(0.3, 0.04, 0.34, '#22262c', -0.8, 0.96, -0.6); b.add(new THREE.CylinderGeometry(0.035, 0.035, 0.42, 10), '#22262c', -0.8, 1.17, -0.72); b.box(0.2, 0.05, 0.18, '#22262c', -0.8, 1.06, -0.57);
  b.add(new THREE.CylinderGeometry(0.03, 0.025, 0.26, 10), '#e8e8ea', -0.8, 1.36, -0.6, 0.5, 0, 0); b.add(new THREE.CylinderGeometry(0.04, 0.04, 0.08, 10), '#22262c', -0.8, 1.2, -0.58);
  // centrifuge, tube racks, bottles, petri dishes
  b.add(new THREE.CylinderGeometry(0.18, 0.2, 0.22, 16), '#e4e4e8', 0.8, 1.06, -0.6); b.add(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 16), '#3a8ad8', 0.8, 1.18, -0.6);
  for (let i = 0; i < 8; i++) b.add(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 6), ['#d84a4a', '#e8c040', '#5a9ad8', '#8ad87a'][i % 4], 1.4 + (i % 4) * 0.04, 1.02, 1.5 + Math.floor(i / 4) * 0.05);
  for (let i = 0; i < 6; i++) b.add(new THREE.CylinderGeometry(0.05, 0.05, 0.12 + (i % 3) * 0.05, 10), ['#a8d8e8', '#e8d8a8', '#c8e8c8'][i % 3], -1.8 + i * 0.25, 1.0 + (i % 3) * 0.025, -3.1);
  for (let i = 0; i < 4; i++) b.add(new THREE.CylinderGeometry(0.06, 0.06, 0.015, 16), '#f0e8d0', 0.2 + i * 0.16, 0.955, 1.7);
  for (let y = 0; y < 3; y++) b.box(2.4, 0.03, 0.3, '#cfd6da', -2.6, 1.6 + y * 0.42, -3.35);
  G.add(b.mesh());
  const bot = D.batch({ r: 0.2 }); const r = rng(5); for (let y = 0; y < 3; y++) for (let i = 0; i < 10; i++) bot.add(new THREE.CylinderGeometry(0.04, 0.04, 0.16 + r() * 0.1, 8), ['#6ab0d8', '#d8a85a', '#e8e8e8', '#8ac87a', '#c86a5a'][Math.floor(r() * 5)], -3.7 + i * 0.22, 1.7 + y * 0.42, -3.35); G.add(bot.mesh());
  // computer with the genome on the middle bench
  box(0.7, 0.44, 0.04, std('#1a1a1e', 0.4), 1.2, 1.2, 1.25, G); cyl(0.02, 0.02, 0.24, std('#1a1a1e'), 1.2, 0.97, 1.22, G); MICRO.screen = screen(G, 0.66, 0.4, genomeTex, 1.2, 1.2, 1.273, 0, 1.0);
  D.extinguisher(G, 4.47, 1.0, 2.0, -Math.PI / 2); D.clock(G, 0, 2.6, -3.47, 0); D.cabinet(G, -4.0, 2.6, Math.PI / 2);
  const sign = canvasTex(512, 128, (g, w, h) => { g.fillStyle = '#c41c1c'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '52px InterB'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BIOHAZARD LAB', w / 2, h / 2); }); screen(G, 1.0, 0.25, sign, -1.6, 2.7, -3.47, 0, 0.9); }

// ---------- railway station (STA): departure board, gates ----------
const STA = V(600, 0, 300);
const STR = D.room({ w: 16, d: 10, h: 6, wall: 'plaster', wallCol: '#c8c4bc', floor: 'tiles', floorCol: '#b8b4ac', ceilCol: '#d8d4cc', lights: [[-5, 0], [0, 0], [5, 0], [-5, 3], [5, 3]], lightKind: 'panel', lightPower: 6 });
STR.g.position.copy(STA);
const boardTex = canvasTex(1536, 640, (g, w, h, kind = 'train', k = 1) => { g.fillStyle = '#0a0c10'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffb020'; g.font = '56px Anton'; g.fillText(kind === 'train' ? 'DEPARTURES · WUHAN STATION' : kind === 'air' ? 'DEPARTURES · WUHAN TIANHE AIRPORT' : 'INTERNATIONAL DEPARTURES', 30, 70);
  const rows = kind === 'train' ? [['08:05', 'BEIJING'], ['08:40', 'SHANGHAI'], ['09:12', 'GUANGZHOU'], ['09:30', 'CHONGQING'], ['10:05', 'CHANGSHA'], ['10:20', 'NANJING']] : kind === 'intl' ? [['07:50', 'ROME'], ['08:30', 'LONDON'], ['09:15', 'DUBAI'], ['10:00', 'NEW YORK'], ['10:45', 'DELHI'], ['11:20', 'MILAN']] : [['08:15', 'BANGKOK'], ['09:00', 'TOKYO'], ['09:40', 'SINGAPORE'], ['10:10', 'SEOUL'], ['11:25', 'PARIS'], ['12:00', 'SYDNEY']];
  rows.forEach(([tm, d], i) => { const y = 160 + i * 78; g.fillStyle = '#ffd860'; g.font = '50px InterB'; g.fillText(tm, 30, y); g.fillText(d, 230, y); if (i < k * 6.5) { g.fillStyle = '#ff2a20'; g.fillText('CANCELLED', 1100, y); } else { g.fillStyle = '#5ad87a'; g.fillText('ON TIME', 1100, y); } }); });
{ const G = STR.g; const bd = new THREE.Group(); bd.position.set(0, 3.6, -4.9); G.add(bd); box(7.4, 3.2, 0.2, std('#1a1a1e', 0.5), 0, 0, -0.1, bd); STR.board = screen(bd, 7.2, 3.0, boardTex, 0, 0, 0.01, 0, 1.15);
  const b = D.batch({ r: 0.4, m: 0.5 }); for (let i = 0; i < 7; i++) { b.box(0.25, 1.0, 1.4, '#8a8e94', -4.5 + i * 1.5, 0.5, 0.5); b.box(0.04, 0.5, 0.5, '#c41c1c', -4.5 + i * 1.5 + 0.4, 0.8, 0.5); }
  b.box(15.6, 0.06, 0.06, '#c8a020', 0, 0.9, 2.2); for (let i = -7; i <= 7; i += 1.5) b.box(0.08, 0.9, 0.08, '#2a2a2e', i, 0.45, 2.2); G.add(b.mesh());
  for (const x of [-6, 6]) { cyl(0.35, 0.35, 6, D.surf('concrete', '#d8d4cc', 1, 3), x, 3, -2, G); } D.bench(G, -6, 3.5, 0); D.bench(G, 6, 3.5, 0); D.trashCan(G, -4.5, 3.6); D.clock(G, 5.6, 4.6, -4.95, 0);
  const notice = canvasTex(600, 400, (g, w, h) => { g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, w, h); g.fillStyle = '#c41c1c'; g.fillRect(0, 0, w, 90); g.fillStyle = '#fff'; g.font = '56px Anton'; g.textAlign = 'center'; g.fillText('NOTICE', w / 2, 66); g.fillStyle = '#222'; g.font = '40px InterB'; g.fillText('All departures from', w / 2, 180); g.fillText('Wuhan suspended', w / 2, 235); g.fillText('from 10:00, 23 January', w / 2, 290); });
  STR.notice = screen(G, 1.2, 0.8, notice, -3.2, 1.7, -4.97, 0, 0.9); }

// ---------- press room (PRS): WHO briefing, Geneva ----------
const PRS = V(0, 0, 600);
const PRR = D.room({ w: 12, d: 9, h: 4, wall: 'plaster', wallCol: '#d8dce4', floor: 'carpet', floorCol: '#3a4a6a', lights: [[-3, 0], [3, 0], [0, 2.5]], lightKind: 'panel', lightPower: 7 });
PRR.g.position.copy(PRS);
{ const G = PRR.g; const bdT = canvasTex(2048, 768, (g, w, h) => { g.fillStyle = '#2a78c8'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.9)'; g.font = '64px Anton'; g.textAlign = 'center'; for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) g.fillText('WORLD HEALTH ORGANIZATION', 260 + c * 520 - (r % 2) * 260, 100 + r * 130); });
  const bk = new THREE.Mesh(new THREE.PlaneGeometry(9, 3.4), new THREE.MeshStandardMaterial({ map: bdT, roughness: 0.8 })); bk.position.set(0, 1.9, -4.45); G.add(bk);
  const b = D.batch({ r: 0.6 }); b.box(0.9, 0.92, 0.55, '#e8ecf0', 0, 0.46, -2.6); b.box(0.98, 0.06, 0.62, '#1a5a9a', 0, 0.94, -2.6);
  for (let i = 0; i < 5; i++) { b.add(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 5), '#1a1a1a', -0.16 + i * 0.08, 1.08, -2.5, -0.5, 0, 0); b.add(new THREE.SphereGeometry(0.03, 8, 6), ['#c41c1c', '#2a2a2a', '#1a5a9a', '#2a2a2a', '#e8a020'][i], -0.16 + i * 0.08, 1.21, -2.43); }
  for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { const x = -3.6 + i * 1.45, z = 0.6 + r * 1.3; b.box(0.5, 0.06, 0.5, '#1a1a22', x, 0.45, z); b.box(0.5, 0.55, 0.06, '#1a1a22', x, 0.75, z + 0.24); for (const sx of [-0.2, 0.2]) b.box(0.04, 0.45, 0.04, '#5a5a60', x + sx, 0.22, z); }
  for (const x of [-4.8, 4.8]) { b.add(new THREE.CylinderGeometry(0.02, 0.02, 1.5, 6), '#2a2a2a', x, 0.75, -0.6); b.box(0.36, 0.22, 0.5, '#1a1a1e', x, 1.6, -0.6); b.add(new THREE.CylinderGeometry(0.08, 0.08, 0.15, 12), '#0a0a0a', x, 1.6, -0.9, Math.PI / 2, 0, 0); }
  G.add(b.mesh()); D.plant(G, -4.2, -4.0, 1.2); D.plant(G, 4.2, -4.0, 1.2); }

// ---------- Kerala (KER): palms, a tiled-roof house, a lane ----------
const KER = V(-600, 0, 0);
const KG = new THREE.Group(); KG.position.copy(KER); scene.add(KG);
{ const gnd = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), D.surf('grass', '#5a8a3a', 60, 60)); gnd.rotation.x = -Math.PI / 2; gnd.receiveShadow = true; KG.add(gnd);
  const lane = new THREE.Mesh(new THREE.PlaneGeometry(3, 60), D.surf('concrete', '#b07a4a', 2, 30, { bump: 0.6 })); lane.rotation.x = -Math.PI / 2; lane.position.set(0, 0.01, 12); lane.receiveShadow = true; KG.add(lane);
  // house: cream walls, red clay tile roof, veranda pillars
  const H = new THREE.Group(); H.position.set(0, 0, -6); KG.add(H); const wall = D.surf('plaster', '#f0e2c0', 3, 1.5);
  box(8, 3, 5, wall, 0, 1.5, 0, H); box(8.4, 0.4, 5.4, std('#7a3a2a'), 0, 0.2, 0, H);
  const tile = canvasTex(256, 256, (g) => { g.fillStyle = '#b8482a'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 32) { g.fillStyle = 'rgba(60,10,0,0.35)'; g.fillRect(0, y, 256, 5); for (let x = (y / 32 % 2) * 16; x < 256; x += 32) { g.fillStyle = 'rgba(255,200,160,0.12)'; g.fillRect(x, y + 6, 14, 24); } } }); tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.repeat.set(6, 3);
  const tm = new THREE.MeshStandardMaterial({ map: tile, roughness: 0.8 }); for (const sz of [-1, 1]) { const r = box(9.6, 0.14, 4.2, tm, 0, 3.75, sz * 1.75, H); r.rotation.x = sz * 0.55; }
  box(9.6, 0.25, 0.3, std('#8a2a1a'), 0, 4.6, 0, H);
  const ver = box(8.6, 0.12, 2.6, tm, 0, 3.0, 3.6, H); ver.rotation.x = 0.28; for (const x of [-3.8, -1.3, 1.3, 3.8]) cyl(0.12, 0.12, 2.9, std('#f4ecd8'), x, 1.45, 4.6, H); box(8.4, 0.3, 2.4, std('#8a4a2a', 0.6), 0, 0.15, 3.6, H);
  box(1.1, 2.2, 0.08, D.surf('wood', '#6a3a1a', 1, 2), 0, 1.1, 2.52, H); for (const x of [-2.6, 2.6]) { box(1.2, 1.1, 0.06, std('#2a1a10', 0.5), x, 1.6, 2.52, H); for (let k = -2; k <= 2; k++) box(0.04, 1.1, 0.08, std('#6a3a1a'), x + k * 0.22, 1.6, 2.56, H); }
  KER.door = V(KER.x, 0, KER.z - 6 + 3.3);
  // coconut palms
  const palm = (x, z, h, lean) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.z = lean; KG.add(g); const b = D.batch({ r: 0.9 });
    for (let i = 0; i < 10; i++) { const y = i * h / 10; b.add(new THREE.CylinderGeometry(0.15 - i * 0.006, 0.17 - i * 0.006, h / 10 + 0.02, 8), i % 2 ? '#7a6248' : '#8a7058', Math.sin(i / 10 * 1.2) * 0.3, y + h / 20, 0); }
    const top = V(Math.sin(1.2) * 0.3, h, 0); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283; for (let s = 0; s < 6; s++) { const d = 0.45 + s * 0.45, droop = s * s * 0.07; b.add(new THREE.ConeGeometry(0.22 - s * 0.02, 0.6, 4), ['#3a7a2a', '#4a8a30', '#2f6a24'][(k + s) % 3], top.x + Math.cos(a) * d, top.y + 0.2 - droop, Math.sin(a) * d, 0, -a, Math.PI / 2 + 0.3 + s * 0.12); } }
    for (let k = 0; k < 4; k++) b.add(new THREE.SphereGeometry(0.14, 8, 6), '#7a8a2a', top.x + Math.cos(k * 1.6) * 0.2, top.y - 0.15, Math.sin(k * 1.6) * 0.2); g.add(b.mesh()); };
  const r = rng(61); for (let i = 0; i < 26; i++) { const a = r() * 6.283, R2 = 7 + r() * 30, x = Math.cos(a) * R2, z = Math.sin(a) * R2 - 4; if (Math.abs(x) < 2.6 && z > -1) continue; if (Math.abs(x) < 6 && Math.abs(z + 6) < 4.5) continue; if ((x > 2 && x < 16 && z > 2 && z < 18) || (Math.abs(x) < 6 && z > 10 && z < 26)) continue; palm(x, z, 7 + r() * 5, (r() - 0.5) * 0.25); }
  for (let i = 0; i < 18; i++) { const x = (r() - 0.5) * 40, z = (r() - 0.5) * 30 + 2; if (Math.abs(x) < 3) continue; D.bush(KG, x, z, 0.7 + r() * 0.5, { greens: ['#3a7a2a', '#4f8a34', '#2f6a24'] }); }
  D.grass(KG, -8, 6, 12, 14, 2500, { col: '#5a8a3a' }); D.grass(KG, 8, 6, 12, 14, 2500, { col: '#5a8a3a' }); }

// ---------- plane in the sky (AIR) and the globe (GLB) ----------
const AIR = V(0, 900, -400);
const PLANE = new THREE.Group(); scene.add(PLANE);
{ const b = D.batch({ r: 0.4, m: 0.3 }); b.add(new THREE.CylinderGeometry(1.2, 1.2, 22, 20), '#f2f4f6', 0, 0, 0, 0, 0, Math.PI / 2); b.add(new THREE.SphereGeometry(1.2, 20, 12), '#f2f4f6', 11, 0, 0, 0, 0, 0, 1.6, 1, 1); b.add(new THREE.ConeGeometry(1.2, 4, 20), '#f2f4f6', -13, 0.3, 0, 0, 0, Math.PI / 2);
  b.box(6, 0.25, 26, '#e0e4e8', 1, -0.4, 0, 0, 0, 0); b.box(3, 0.2, 9, '#e0e4e8', -12, 0.4, 0); b.box(3.2, 5, 0.25, '#1a5a9a', -12.5, 2.8, 0, 0, 0.3); b.box(22, 0.35, 2.42, '#1a5a9a', 0, -0.2, 0);
  for (const z of [-5, 5]) b.add(new THREE.CylinderGeometry(0.55, 0.55, 2.6, 14), '#c8ccd0', 2.2, -1.2, z, 0, 0, Math.PI / 2); for (let i = 0; i < 14; i++) for (const z of [-1.21, 1.21]) b.box(0.3, 0.3, 0.02, '#2a3a4a', 8 - i * 1.3, 0.35, z);
  PLANE.add(b.mesh()); PLANE.visible = false; }
const CLOUDS = new THREE.Group(); scene.add(CLOUDS);
{ const b = D.batch({ r: 1.0 }); const r = rng(71); for (let i = 0; i < 40; i++) { const cx = (r() - 0.5) * 500, cy = AIR.y - 18 - r() * 30, cz = AIR.z - 60 - r() * 260; for (let k = 0; k < 6; k++) b.add(new THREE.SphereGeometry(6 + r() * 7, 12, 8), ['#ffffff', '#f2f4f8', '#e8ecf2'][k % 3], cx + (r() - 0.5) * 26, cy + r() * 5, cz + (r() - 0.5) * 14); }
  for (let i = 0; i < 14; i++) { const cx = (r() - 0.5) * 300, cy = AIR.y - 30 - r() * 20, cz = AIR.z + 20 + r() * 60; for (let k = 0; k < 5; k++) b.add(new THREE.SphereGeometry(5 + r() * 5, 12, 8), '#ffffff', cx + (r() - 0.5) * 20, cy + r() * 4, cz + (r() - 0.5) * 10); }
  CLOUDS.add(b.mesh()); }
const GLB = V(0, 600, -400);
const earthTex = canvasTex(2048, 1024, (g, w, h, k = 0) => { g.fillStyle = '#1e5a9a'; g.fillRect(0, 0, w, h); const land = '#5a9a4a';
  const P = (pts) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x * w, y * h) : g.moveTo(x * w, y * h)); g.closePath(); g.fill(); };
  g.fillStyle = land;
  P([[0.06, 0.18], [0.16, 0.12], [0.27, 0.14], [0.33, 0.2], [0.29, 0.3], [0.25, 0.36], [0.22, 0.45], [0.18, 0.42], [0.13, 0.33], [0.08, 0.28]]);   // N America
  P([[0.25, 0.5], [0.31, 0.52], [0.35, 0.6], [0.32, 0.72], [0.29, 0.82], [0.27, 0.74], [0.25, 0.62]]);   // S America
  P([[0.46, 0.16], [0.55, 0.14], [0.56, 0.24], [0.52, 0.3], [0.47, 0.3], [0.45, 0.24]]);   // Europe
  P([[0.45, 0.33], [0.55, 0.32], [0.6, 0.42], [0.58, 0.58], [0.54, 0.7], [0.5, 0.66], [0.47, 0.5], [0.44, 0.42]]);   // Africa
  P([[0.55, 0.12], [0.75, 0.1], [0.88, 0.16], [0.86, 0.28], [0.8, 0.36], [0.74, 0.4], [0.7, 0.36], [0.66, 0.44], [0.63, 0.36], [0.58, 0.32], [0.56, 0.22]]);   // Asia
  P([[0.66, 0.36], [0.7, 0.36], [0.68, 0.46]]);   // India
  P([[0.8, 0.6], [0.88, 0.6], [0.9, 0.7], [0.83, 0.72], [0.79, 0.66]]);   // Australia
  g.fillStyle = '#eef2f6'; g.fillRect(0, 0, w, h * 0.04); g.fillRect(0, h * 0.94, w, h * 0.06);
  // red dots spreading out from Wuhan with k
  const wu = [0.809, 0.33], r = rng(33); for (let i = 0; i < 260; i++) { const tx = r(), ty = r(), dly = r() * 0.9; const pts = [[0.2, 0.25], [0.22, 0.32], [0.5, 0.22], [0.52, 0.2], [0.78, 0.3], [0.82, 0.28], [0.68, 0.4], [0.3, 0.6], [0.52, 0.5], [0.85, 0.65], [0.15, 0.3], [0.48, 0.24], [0.74, 0.22]]; const p = pts[i % pts.length];
    if (k > dly) { const s = clamp((k - dly) / 0.2); const x = (p[0] + (tx - 0.5) * 0.06) * w, y = (p[1] + (ty - 0.5) * 0.06) * h; g.fillStyle = `rgba(255,40,30,${0.85 * s})`; g.beginPath(); g.arc(x, y, 6 + s * 8, 0, 7); g.fill(); } }
  g.fillStyle = '#ff2a20'; g.beginPath(); g.arc(wu[0] * w, wu[1] * h, 14, 0, 7); g.fill(); });
const EARTH = new THREE.Mesh(new THREE.SphereGeometry(4, 64, 40), new THREE.MeshStandardMaterial({ map: earthTex, roughness: 0.7 })); EARTH.position.copy(GLB); scene.add(EARTH);
{ const atm = new THREE.Mesh(new THREE.SphereGeometry(4.25, 48, 32), new THREE.MeshBasicMaterial({ color: '#6ab8ff', transparent: true, opacity: 0.14, side: THREE.BackSide })); atm.position.copy(GLB); scene.add(atm); }

// ================= EPISODE 3 SETS =================
// ---------- an Italian street (ITA): stucco houses, green shutters, balconies ----------
const ITA = V(-1000, 0, 0), ITB = [];   // ITB = balcony floor points (world), back row, facing +z
const rainbowTex = canvasTex(1024, 640, (g, w, h) => { g.fillStyle = '#fbf8ef'; g.fillRect(0, 0, w, h); const cs = ['#e8302a', '#f08a20', '#f4d020', '#4ab840', '#2a8ae0', '#5a3ab8', '#9a3ab0'];
  cs.forEach((c, i) => { g.strokeStyle = c; g.lineWidth = 34; g.lineCap = 'round'; g.beginPath(); g.arc(w / 2, h * 0.78, 400 - i * 34, Math.PI * 1.04, Math.PI * 1.96); g.stroke(); });
  g.fillStyle = '#1a2a6a'; g.font = '92px InterB'; g.textAlign = 'center'; g.fillText('ANDRÀ', w / 2, h * 0.62); g.fillText('TUTTO BENE', w / 2, h * 0.84);
  for (const [x, y] of [[90, 560], [930, 560]]) { g.fillStyle = '#f4c020'; g.beginPath(); g.arc(x, y, 44, 0, 7); g.fill(); } });
{ const G = new THREE.Group(); G.position.copy(ITA); scene.add(G); ITA.g = G;
  const gnd = new THREE.Mesh(new THREE.PlaneGeometry(240, 60), D.surf('concrete', '#a89a84', 60, 15, { bump: 0.8 })); gnd.rotation.x = -Math.PI / 2; gnd.receiveShadow = true; G.add(gnd);
  const COLS = ['#e0b070', '#d88a5a', '#e8c890', '#c8705a', '#e4a878', '#d8b8a0', '#e8d0a0'], r = rng(77);
  const fac = (col, shopCol) => canvasTex(512, 952, (g, W, H) => { g.fillStyle = col; g.fillRect(0, 0, W, H); const m = W / 7;
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${i % 2 ? '255,240,210' : '120,70,40'},0.05)`; g.beginPath(); g.arc(Math.random() * W, Math.random() * H, 10 + Math.random() * 40, 0, 7); g.fill(); }
    const fy = (f) => H - (3.4 + f * 3.1) * m;   // canvas y of the floor line of floor f (0 = first upper floor)
    g.fillStyle = 'rgba(255,248,230,0.8)'; for (let f = 0; f < 3; f++) g.fillRect(0, fy(f) - 6, W, 10); g.fillRect(0, 0, W, 14);
    for (let f = 0; f < 3; f++) for (const cx of [1.2, 3.5, 5.8]) { const door = cx === 3.5 && f < 2, x = cx * m, top = fy(f) - (door ? 2.4 : 2.1) * m, bot = fy(f) - (door ? 0.02 : 0.55) * m, ww = 0.95 * m;
      g.fillStyle = '#f4ecd8'; g.fillRect(x - ww / 2 - 7, top - 10, ww + 14, bot - top + 14); g.fillStyle = '#2a2420'; g.fillRect(x - ww / 2, top, ww, bot - top);
      g.fillStyle = 'rgba(255,230,180,0.25)'; g.fillRect(x - ww / 2 + 6, top + 6, ww - 12, (bot - top) * 0.45);
      for (const sd of [-1, 1]) { g.fillStyle = '#3a6a3a'; g.fillRect(x + sd * (ww / 2 + 6) - (sd < 0 ? ww * 0.5 : 0), top, ww * 0.5, bot - top); g.fillStyle = 'rgba(0,0,0,0.25)'; for (let k = top + 8; k < bot; k += 10) g.fillRect(x + sd * (ww / 2 + 6) - (sd < 0 ? ww * 0.5 : 0) + 4, k, ww * 0.5 - 8, 3); } }
    const sy = H - 3.4 * m; g.fillStyle = 'rgba(80,50,30,0.25)'; g.fillRect(0, sy, W, 3.4 * m);
    for (const cx of [1.6, 5.4]) { const x = cx * m, ww = 1.8 * m; g.fillStyle = shopCol; g.beginPath(); g.moveTo(x - ww / 2, H); g.lineTo(x - ww / 2, sy + 0.9 * m); g.arc(x, sy + 0.9 * m, ww / 2, Math.PI, 0); g.lineTo(x + ww / 2, H); g.fill();
      g.fillStyle = 'rgba(0,0,0,0.25)'; for (let k = sy + 1.0 * m; k < H; k += 9) g.fillRect(x - ww / 2 + 4, k, ww - 8, 3); }
    g.fillStyle = '#5a3a24'; g.fillRect(3.1 * m, H - 2.2 * m, 0.8 * m, 2.2 * m); });
  const facs = COLS.map((c, i) => fac(c, ['#8a8a86', '#7a7470', '#6a6a70'][i % 3]));
  const bal = D.batch({ r: 0.5, m: 0.4 }), rail = D.batch({ r: 0.4, m: 0.6 }); let k = 0;
  for (const side of [-1, 1]) for (let x = -32; x <= 32; x += 7.2, k++) { const h = 12.9, d = 8, cz = side * (3.5 + d / 2), side2 = D.surf('plaster', COLS[k % 7], 2, 4);
    const b = new THREE.Mesh(new THREE.BoxGeometry(7, h, d), [side2, side2, std('#8a4a2a'), std('#3a3a3e'), new THREE.MeshStandardMaterial({ map: facs[k % 7], roughness: 0.95 }), side2]); b.position.set(x, h / 2, cz); b.rotation.y = side < 0 ? 0 : Math.PI; b.castShadow = b.receiveShadow = true; G.add(b);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.3, d + 0.6), std('#a84a2a')); roof.position.set(x, h + 0.15, cz); G.add(roof);
    const fz = side * 3.5;   // facade plane
    for (let f = 0; f < 2; f++) { const y = 3.4 + f * 3.1, oz = fz - side * 0.45; bal.box(1.9, 0.14, 0.9, '#e8e0cc', x, y, oz);
      rail.box(1.9, 0.05, 0.05, '#2a3a30', x, y + 1.0, fz - side * 0.88); for (const sx of [-0.93, 0.93]) { rail.box(0.05, 0.05, 0.9, '#2a3a30', x + sx, y + 1.0, oz); rail.box(0.04, 1.0, 0.04, '#2a3a30', x + sx, y + 0.5, fz - side * 0.88); for (let j = 1; j < 4; j++) rail.box(0.02, 0.94, 0.02, '#2a3a30', x + sx, y + 0.53, fz - side * (0.88 - j * 0.22)); }
      for (let i = 1; i < 10; i++) rail.box(0.02, 0.94, 0.02, '#2a3a30', x - 0.93 + i * 0.186, y + 0.53, fz - side * 0.88);
      if (side < 0) ITB.push(V(ITA.x + x, y + 0.07, ITA.z + fz + 0.42)); } }
  G.add(bal.mesh()); G.add(rail.mesh());
  for (let i = 0; i < 6; i++) { const x = -20 + i * 8; for (const s of [-1, 1]) { const pl = D.batch({ r: 0.8 }); pl.add(new THREE.CylinderGeometry(0.22, 0.17, 0.32, 10), '#b8602a', x + 0.6 * s, 0.16, s * 3.15); G.add(pl.mesh()); D.bush(G, x + 0.6 * s, s * 3.15, 0.35, { greens: ['#3a6a2a', '#4a7a30'] }); } }
  // the rainbow banner on one balcony
  const RB = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.06), new THREE.MeshStandardMaterial({ map: rainbowTex, roughness: 0.9, side: THREE.DoubleSide })); const bp = ITB[9]; RB.position.set(bp.x - ITA.x, bp.y - 0.62, bp.z - ITA.z + 0.5); G.add(RB); ITA.banner = RB;
  D.skyline(G, 0, 0, 160, { n: 40 }); }
// ---------- a border checkpoint (BOR) ----------
const BOR = V(-1000, 0, 300);
{ const G = new THREE.Group(); G.position.copy(BOR); scene.add(G); BOR.g = G;
  const gnd = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), D.surf('grass', '#7a8a4a', 60, 60)); gnd.rotation.x = -Math.PI / 2; gnd.receiveShadow = true; G.add(gnd);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(7, 300), D.surf('asphalt', '#3a3b3e', 2, 60)); road.rotation.x = -Math.PI / 2; road.position.y = 0.01; road.receiveShadow = true; G.add(road);
  const b = D.batch({ r: 0.6 }); b.box(2.4, 2.6, 2.4, '#e8e4dc', 5.2, 1.3, -0.5); b.box(2.8, 0.2, 2.8, '#c41c1c', 5.2, 2.7, -0.5); b.box(2.42, 0.9, 1.6, '#4a6a8a', 5.2, 1.6, -0.5); b.box(0.6, 1.1, 0.6, '#d8d4cc', 3.9, 0.55, 0);
  for (let i = 0; i < 6; i++) b.box(0.6, 0.8, 0.6, i % 2 ? '#e8e8e8' : '#c41c1c', -4.4, 0.4, -6 + i * 0.7 - 4);
  for (const x of [-2.7, 2.7]) b.add(new THREE.CylinderGeometry(0.08, 0.08, 4.0, 8), '#5a5a60', x, 2.0, -3.05);
  G.add(b.mesh());
  const sgT = canvasTex(1024, 256, (g, w, h) => { g.fillStyle = '#c41c1c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 12; g.strokeRect(12, 12, w - 24, h - 24); g.fillStyle = '#fff'; g.font = '130px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BORDER CLOSED', w / 2, h / 2 + 6); });
  screen(G, 5.2, 1.3, sgT, 0, 3.3, -3, 0, 1.0);
  const arm = new THREE.Group(); arm.position.set(3.9, 1.0, 0); G.add(arm); const ab = D.batch({ r: 0.5 }); for (let i = 0; i < 8; i++) ab.box(0.9, 0.16, 0.12, i % 2 ? '#ffffff' : '#c41c1c', -0.45 - i * 0.9, 0, 0); arm.add(ab.mesh()); BOR.arm = arm;
  D.car(G, -1.7, 15, Math.PI / 2, { col: '#2a4a7a' }); D.car(G, -1.7, 21, Math.PI / 2, { col: '#e8d8a8' }); D.car(G, 1.7, 26, -Math.PI / 2, { col: '#a8302a' });
  const r = rng(13); for (let i = 0; i < 30; i++) { const x = (r() < 0.5 ? -1 : 1) * (8 + r() * 40), z = (r() - 0.5) * 120; D.tree(G, x, z, 3.5 + r() * 2, { greens: ['#3a5a30', '#4a6a38', '#2f4a28'] }); } }
// ward extras for the overflow: two trolleys in the aisle, and a stool at the lab counter
const GURNEYS = [];
for (const [x, z] of [[-1.55, 0.6], [1.65, 0.9]]) { const B = new THREE.Group(); B.position.set(WARD.x + x, 0, WARD.z + z); scene.add(B);
  const b = D.batch({ r: 0.4, m: 0.5 }); b.box(0.7, 0.06, 1.9, '#c8ccd0', 0, 0.5, 0); for (const [px, pz] of [[-0.3, -0.85], [0.3, -0.85], [-0.3, 0.85], [0.3, 0.85]]) { b.box(0.04, 0.48, 0.04, '#b8bcc0', px, 0.25, pz); b.add(new THREE.SphereGeometry(0.05, 8, 6), '#2a2a2a', px, 0.05, pz); } B.add(b.mesh());
  box(0.66, 0.1, 1.86, D.surf('fabric', '#f4f4f2', 2, 3), 0, 0.58, 0, B); box(0.68, 0.06, 1.0, D.surf('fabric', '#88b4d4', 2, 2), 0, 0.66, 0.4, B); B.visible = false; GURNEYS.push(B); }
const STOOL = new THREE.Group(); { const b = D.batch({ r: 0.5, m: 0.5 }); b.add(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 16), '#3a4a5a', 0, 0.52, 0); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; b.box(0.03, 0.5, 0.03, '#8a8e92', Math.cos(a) * 0.14, 0.25, Math.sin(a) * 0.14); } STOOL.add(b.mesh()); scene.add(STOOL); STOOL.visible = false; }

// ---------- faces ----------
const IK = '#17141a', WH = '#fbf7ef', PU = '#17141a', EX = 82;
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
const mCough = g => { g.fillStyle = '#5c1212'; g.strokeStyle = IK; g.lineWidth = 12; g.beginPath(); g.ellipse(0, 104, 26, 20, 0, 0, 7); g.fill(); g.stroke(); };
const sadBrows = g => { g.strokeStyle = IK; g.lineWidth = 18; g.lineCap = 'round'; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * (EX - 48), -122); g.lineTo(sd * (EX + 44), -104); g.stroke(); } };
const hardBrows = g => { g.strokeStyle = IK; g.lineWidth = 18; g.lineCap = 'round'; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * (EX - 46), -96); g.lineTo(sd * (EX + 44), -116); g.stroke(); } };
const upBrows = g => { g.strokeStyle = IK; g.lineWidth = 16; g.lineCap = 'round'; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * (EX - 40), -128); g.quadraticCurveTo(sd * EX, -146, sd * (EX + 42), -126); g.stroke(); } };
const sweat = g => { g.fillStyle = '#6cc3ff'; g.strokeStyle = IK; g.lineWidth = 8; g.beginPath(); g.moveTo(190, -150); g.quadraticCurveTo(222, -80, 190, -68); g.quadraticCurveTo(158, -80, 190, -150); g.fill(); g.stroke(); };
const flush = g => { g.fillStyle = 'rgba(230,90,80,0.35)'; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(sd * 120, 20, 46, 26, 0, 0, 7); g.fill(); } };
const FACES = {
  calm: g => { lidEyes(g); mFrownS(g); }, talk: g => { lidEyes(g); mSoftOpen(g); }, soft: g => { lidEyes(g); mSoft(g); },
  sad: g => { lidEyes(g); sadBrows(g); mWobble(g); }, worry: g => { openEyes(g); sadBrows(g); mWobble(g); }, wide: g => { ringEyes(g, 18); upBrows(g); mO(g); },
  pale: g => { ringEyes(g, 14); upBrows(g); mWobble(g); sweat(g); }, stern: g => { lidEyes(g); hardBrows(g); mFrownS(g); }, sternt: g => { lidEyes(g); hardBrows(g); mSoftOpen(g); },
  smile: g => { openEyes(g); mSoft(g); }, look: g => { openEyes(g); mFrownS(g); }, focus: g => { lidEyes(g); hardBrows(g); mWobble(g); },
  sick: g => { lidEyes(g); sadBrows(g); flush(g); sweat(g); mWobble(g); }, cough: g => { squintEyes(g); sadBrows(g); flush(g); mCough(g); }, sleep: g => { closedEyes(g); flush(g); mWobble(g); },
};
const big = f => g => { g.translate(0, -24); g.scale(1.42, 1.22); f(g); };
const FSETS = {}; const mkSet = (name, extra) => { FSETS[name] = {}; for (const k in FACES) FSETS[name][k] = SR.faceTex(big(g => { FACES[k](g); if (extra) extra(g); }), false, true); };
mkSet('plain');
function face(c, mood) { const T = FSETS[c.fset || 'plain']; c.faceMesh.material.map = T[mood] || T.calm; }

// ---------- cast ----------
const base = { headCol: '#ffffff', headR: 0.3, bodyW: 0.82, headInk: 0.004, headInkClean: true, inkPx: 4.5, headLift: 0.78, headFwd: 0.55, flatHead: true, bodyInk: 0.02, headShape: 'rround', roundBottom: true, head: 'ball', face: () => {}, rick: true, armCol: '#17151a', legCol: '#17151a', shoeCol: '#141216', flatCloth: true, noodle: true, mitten: false, limbK: 0.5, style: 'tunic', civil: true };
const B = (o) => SR.build({ ...base, ...o });
const COAT = { jacket: '#f2f3f2', jacket2: '#e2e4e4', details: ['collar', 'buttons'], collarCol: '#ffffff', btn: '#c8ccd0' };
const doc = B({ ...COAT }); const nurse = B({ jacket: '#6fa8c0', jacket2: '#5a94ac', bodyW: 0.86, details: ['collar'], collarCol: '#5a94ac' });
const pats = [['#a9c4d8', 'short', '#2a2420'], ['#b8cfe0', 'bun', '#3a2a20'], ['#a9c4d8', 'side', '#8a8580']].map(([c, h, hc], i) => { const p = B({ jacket: c, jacket2: c, pattern: ['pinstripe', '#7f9fb8'], details: ['collar'], collarCol: '#e8eef2', bodyW: h === 'bun' ? 0.86 : 0.82 }); p.hairSpec = [h, hc]; return p; });
const zhang = B({ ...COAT, bodyW: 0.86, glasses: true });
const li = B({ jacket: '#3a4a5a', jacket2: '#2e3c4a', details: ['collar'], collarCol: '#e8e4dc', glasses: true });
const cop = B({ jacket: '#1e2a44', jacket2: '#18223a', details: ['collar', 'buttons', 'belt'], collarCol: '#1e2a44', btn: '#d8b860', beltCol: '#0e0e10' });
const offi = B({ jacket: '#2a2a30', jacket2: '#1e1e24', details: ['collar', 'tie', 'buttons'], collarCol: '#f2efe6', tieCol: '#7a1e22', btn: '#2a2a2a' });
const whoW = B({ jacket: '#7a4a5a', jacket2: '#6a3e4c', bodyW: 0.86, details: ['collar', 'buttons'], collarCol: '#e8e0d8', btn: '#e8e0d8' });
const famA = B({ jacket: '#5a6a3a', jacket2: '#4a5a30', details: ['collar'], collarCol: '#d8d0c0' }), famB = B({ jacket: '#8a3a4a', jacket2: '#74303e', bodyW: 0.86, details: ['collar'], collarCol: '#e8e0d0' });
const WALK = [['#8a2a2a', 'short', '#1a1614'], ['#2a3a5a', 'long', '#1e1814'], ['#6a6a3a', 'side', '#2a2018'], ['#6a4a6a', 'bun', '#141010'], ['#2a4a4a', 'short', '#3a2a20'], ['#9a7a4a', 'pony', '#1a1412'], ['#3a3a40', 'short', '#8a8580'], ['#b84a2a', 'long', '#2a1a14']].map(([c, h, hc], i) => { const w = B({ jacket: c, jacket2: c, details: i % 2 ? ['collar', 'buttons'] : ['collar'], collarCol: '#e8e4dc', btn: '#2a2a2a', bodyW: ['bun', 'long', 'pony'].includes(h) ? 0.86 : 0.82 }); w.hairSpec = [h, hc]; return w; });
const vendor = B({ jacket: '#3a6a8a', jacket2: '#2e5a78', details: ['collar'], collarCol: '#e8e4dc' });
let ALL = [doc, nurse, ...pats, zhang, li, cop, offi, whoW, famA, famB, ...WALK, vendor];
ALL.forEach((c, i) => { c.root.scale.setScalar(0.8); c.phase = i * 0.37; c.root.rotation.order = 'YXZ'; });
D.dressChar(doc, { hair: { style: 'short', col: '#1e1a18' }, pocket: 'pen', lapels: '#dfe2e2' }); D.dressChar(nurse, { hair: { style: 'bun', col: '#1e1a18' }, watch: true });
pats.forEach(p => D.dressChar(p, { hair: { style: p.hairSpec[0], col: p.hairSpec[1] } }));
D.dressChar(zhang, { hair: { style: 'short', col: '#3a3432' }, pocket: 'pen', lapels: '#dfe2e2' }); D.dressChar(li, { hair: { style: 'short', col: '#141214' }, cuffs: '#e8e4dc' });
D.dressChar(cop, { hair: { style: 'short', col: '#141214' }, badge: 'POLICE' }); D.dressChar(offi, { hair: { style: 'side', col: '#1a1614' }, lapels: true, pocket: true, watch: true });
D.dressChar(whoW, { hair: { style: 'long', col: '#6a4428' }, scarf: '#d8b040' }); D.dressChar(famA, { hair: { style: 'short', col: '#2a2420' }, watch: true }); D.dressChar(famB, { hair: { style: 'bun', col: '#1a1412' }, scarf: '#d84a3a' });
WALK.forEach((w, i) => D.dressChar(w, { hair: { style: w.hairSpec[0], col: w.hairSpec[1] }, ...(i % 3 === 0 ? { scarf: ['#c41c1c', '#d8b040', '#e8e4dc'][i % 3] } : i % 3 === 1 ? { lapels: true } : { cuffs: true }) }));
D.dressChar(vendor, { hair: { style: 'short', col: '#2a2420' } });
// surgical masks (doctor, nurse, some shoppers on later shots) and a police cap
const inkMat = new THREE.MeshBasicMaterial({ color: '#141216', side: THREE.BackSide });
function addInk(mesh, k = 1.04) { const h = new THREE.Mesh(mesh.geometry, inkMat); h.scale.setScalar(k); mesh.add(h); mesh.castShadow = true; return mesh; }
function mask(c, colr = '#9fd0e4') { const r = 0.3; const m = new THREE.Mesh(new THREE.SphereGeometry(r * 1.045, 32, 12, Math.PI / 2 - 1.05 + Math.PI, 2.1, Math.PI * 0.53, Math.PI * 0.3), SR.toon(colr, { rim: 0.4, side: THREE.DoubleSide })); m.rotation.y = Math.PI; c.head.add(m);
  for (const sd of [-1, 1]) { const s = new THREE.Mesh(new THREE.TorusGeometry(r * 0.99, 0.008, 4, 24, 1.2), SR.toon('#e8f0f4', { rim: 0 })); s.rotation.set(Math.PI / 2, 0, sd > 0 ? -0.6 : Math.PI - 0.6); s.position.y = -r * 0.1; c.head.add(s); }
  c.mask = m; c.maskParts = [m, ...c.head.children.slice(-2)]; return m; }
const maskVis = (c, on) => c.maskParts && c.maskParts.forEach(m => (m.visible = on));
function cap(c, colr) { const r = 0.3, m = SR.toon(colr, { rim: 0.5 }), G = new THREE.Group(); c.head.add(G); const top = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.05, r * 0.9, r * 0.42, 28), m); top.position.y = r * 0.95; top.scale.z = 1.05; addInk(top);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.91, r * 0.91, r * 0.2, 28), SR.toon('#0e0e12', { rim: 0.2 })); band.position.y = r * 0.72; G.add(top, band);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.6, r * 0.6, 0.02, 24, 1, false, -Math.PI / 2, Math.PI), SR.toon('#0e0e12', { rim: 0.3 })); brim.position.set(0, r * 0.64, r * 0.62); brim.rotation.x = 0.2; G.add(brim);
  const bd = new THREE.Mesh(new THREE.CircleGeometry(0.05, 6), SR.toon('#d8b860', { rim: 0 })); bd.position.set(0, r * 0.98, r * 1.03); G.add(bd); return G; }
mask(doc); mask(nurse, '#a8dcc8');
for (const c of [zhang, li]) c.head.traverse(m => { if (m.isMesh && (m.geometry.type === 'TorusGeometry' || m.geometry.type === 'CylinderGeometry') && m.parent === c.head && !m.userData.keep) { m.scale.multiplyScalar(0.72); m.position.multiplyScalar(0.97); m.position.y -= 0.01; } }); cap(cop, '#1e2a44');

// ---------- episode 2 cast ----------
const sciA = B({ ...COAT }), sciB = B({ ...COAT, bodyW: 0.86 }), guard = B({ jacket: '#2a3a2a', jacket2: '#223022', details: ['collar', 'buttons', 'belt'], collarCol: '#2a3a2a', btn: '#d8b860', beltCol: '#0e0e10' });
const spk = B({ jacket: '#22242a', jacket2: '#1a1c22', details: ['collar', 'tie', 'buttons'], collarCol: '#f2efe6', tieCol: '#1a4a8a', btn: '#2a2a2a', glasses: true }), student = B({ jacket: '#d86a8a', jacket2: '#c45a78', bodyW: 0.86, details: ['collar'], collarCol: '#f4e8e0' });
const EP2 = [sciA, sciB, guard, spk, student]; EP2.forEach((c, i) => { c.root.scale.setScalar(0.8); c.phase = 3 + i * 0.41; c.root.rotation.order = 'YXZ'; ALL.push(c); });
D.dressChar(sciA, { hair: { style: 'short', col: '#1a1614' }, pocket: 'pen', lapels: '#dfe2e2' }); D.dressChar(sciB, { hair: { style: 'bun', col: '#1a1412' }, pocket: 'pen', lapels: '#dfe2e2' });
D.dressChar(guard, { hair: { style: 'short', col: '#141214' } }); D.dressChar(spk, { hair: { style: 'bald', col: '#3a3432' }, lapels: true, pocket: true }); D.dressChar(student, { hair: { style: 'pony', col: '#141010' }, watch: true });
mask(sciA); mask(sciB); mask(guard, '#e8eef2'); cap(guard, '#2a3a2a'); mask(student, '#e8eef2');
WALK.forEach(w => { mask(w, ['#e8eef2', '#9fd0e4', '#2a2a30'][w.phase * 10 % 3 | 0]); maskVis(w, false); });
const kid = B({ jacket: '#f0c030', jacket2: '#e0b020', details: ['collar'], collarCol: '#ffffff', bodyW: 0.86 }); kid.root.scale.setScalar(0.52); kid.phase = 5.1; kid.root.rotation.order = 'YXZ'; ALL.push(kid); D.dressChar(kid, { hair: { style: 'bun', col: '#4a2a18' } });
const BACKPACK = new THREE.Group(); { const m = SR.toon('#3a4a7a', { rim: 0.4 }); const b = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.14), m); addInk(b, 1.05); BACKPACK.add(b); student.torso.add(BACKPACK); BACKPACK.position.set(0, 0.3, -0.24); }
const SUITCASE = new THREE.Group(); { const b = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.44, 0.18), SR.toon('#c8a030', { rim: 0.3 })); b.position.y = -0.3; addInk(b, 1.04); SUITCASE.add(b); const h = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.5, 6), std('#2a2a2a')); h.position.y = 0.05; SUITCASE.add(h); scene.add(SUITCASE); }

// ---------- pose helpers ----------
const ROTF = c => V(0, 0, 1).applyQuaternion(c.root.quaternion).normalize(), ROTL = c => V(1, 0, 0).applyQuaternion(c.root.quaternion).normalize();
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
const WALKD = SR.CLIPS.walk.duration, STRIDE = c => 1.5 * c.root.scale.x;
function polyAt(P, s) { let acc = 0; for (let i = 0; i < P.length - 1; i++) { const d = P[i].distanceTo(P[i + 1]); if (s <= acc + d || i === P.length - 2) { const k = clamp((s - acc) / Math.max(d, 1e-4)); const dir = P[i + 1].clone().sub(P[i]).setY(0); return { p: vl(P[i], P[i + 1], k), dir: dir.lengthSq() > 1e-6 ? dir.normalize() : V(0, 0, 1) }; } acc += d; } }
function walkAlong(c, P, s, o = {}) { const r = polyAt(P, s); r.p.y = o.y ?? P[0].y; place(c, r.p, o.ry ?? Math.atan2(r.dir.x, r.dir.z)); SR.clipAt(c, o.clip || 'walk', (s / STRIDE(c)) * WALKD * (o.k || 1) + c.phase); return r; }
function onBone(obj, c, bone, off = V(0, 0, 0), rot = null) { c.root.updateMatrixWorld(true); const b = c.bone(bone); obj.visible = true; obj.position.copy(b.localToWorld(off.clone())); const q = b.getWorldQuaternion(new THREE.Quaternion()); obj.quaternion.copy(q); if (rot) obj.rotateX(rot[0]).rotateY(rot[1]).rotateZ(rot[2]); }
const handP = (c, s = 'Right') => SR.wp(c.bone(s + 'Hand'));
const chestP = (c) => SR.wp(c.bone('Spine2'));
// stand still, arms relaxed, a little breathing
function stand(c, P, ry, t, mood = 'calm') { place(c, P, ry); idle(c, t); face(c, mood); return c; }
// cough: lean in, hand up to the mouth in bursts
function cough(c, t, k = 1) { const p = Math.max(0, Math.sin(t * 9)) * (Math.sin(t * 1.7) > -0.2 ? 1 : 0.2) * k; lean(c, 0.12 * p + 0.04); headTurn(c, 0, 0.12 * p);
  c.root.updateMatrixWorld(true); const m = headC(c).addScaledVector(ROTF(c), 0.25).add(V(0, -0.14, 0)).addScaledVector(ROTL(c), -0.03); arm(c, 'Right', m); face(c, p > 0.3 ? 'cough' : 'sick'); }
// sitting up in bed: hips on the mattress, legs out along it, back against the raised pillow
function inBed(c, B, t, o = {}) { B.updateMatrixWorld(true); const P = B.localToWorld(V(0, 0, -0.45)); place(c, V(P.x, 0, P.z), B.rotation.y + (o.ry || 0)); sit(c, t, 0.68, 0.66, { legF: 0.72, lean: o.lean ?? 0.22, noArms: true });
  const R = ROTL(c), F = ROTF(c), hp = SR.wp(c.bone('Hips')); arm(c, 'Left', hp.clone().addScaledVector(R, 0.25).addScaledVector(F, 0.15).add(V(0, 0.02, 0))); arm(c, 'Right', hp.clone().addScaledVector(R, -0.25).addScaledVector(F, 0.15).add(V(0, 0.02, 0))); }

// ---------- camera, shots ----------
let focus = V(0, 1, 0), shadowR = 14;
function look(p, tg, fov = 40, roll = 0) { camera.position.copy(p); camera.up.set(0, 1, 0); camera.lookAt(tg); if (roll) camera.rotateZ(roll); camera.fov = fov; camera.aspect = WW / HH; camera.updateProjectionMatrix(); focus = tg.clone(); }
const hand = (t, a = 1) => V(Math.sin(t * 0.9) * 0.03 * a + Math.sin(t * 1.7 + 1) * 0.015 * a, Math.sin(t * 1.1 + 2) * 0.02 * a, 0);
const lookM = (p0, p1, tg0, tg1, u, fov0 = 40, fov1 = fov0, t = 0, a = 1) => look(vl(p0, p1, ease(u)).add(hand(t, a)), vl(tg0, tg1, ease(u)), lerp(fov0, fov1, ease(u)));
const SHOTS = []; const shot = (t0, fn, o = {}) => SHOTS.push({ t0, fn, look: 'citynight', ...o });
let OV = null;
const SUITS = [SUITCASE, ...['#2a4a7a', '#a8302a', '#3a3a40'].map(c => { const s = SUITCASE.clone(); s.children[0].material = SR.toon(c, { rim: 0.3 }); scene.add(s); return s; })];
const PROPS = [PHONE, ...SHOPBAGS, PLANE, ...SUITS, ...GURNEYS, STOOL];
function resetScene() { ALL.forEach(c => { c.root.visible = false; c.root.rotation.set(0, 0, 0); SR.rest(c); }); PROPS.forEach(p => (p.visible = false)); WALK.forEach(w => maskVis(w, false)); shadowR = 14; OV = null; U.uFade.value = 0; U.uLift.value.set(0, 0, 0); camera.up.set(0, 1, 0); }
// 2D overlays
const S2 = () => WW / 1080;
function cardOV(text, t0, t1, y = 0.13, size = 100, col = '#f4e6c4', font = 'Anton') { return (g, t) => { if (t < t0 || t > t1) return; const S = S2(), a = clamp((t - t0) / 0.25) * clamp((t1 - t) / 0.25), pop = 1 + 0.12 * (1 - ease((t - t0) / 0.25)); g.save(); g.globalAlpha = a; g.translate(WW / 2, HH * y); g.font = `${size * S}px ${font}`; const fit = Math.min(1, WW * 0.92 / g.measureText(text).width); g.scale(pop * fit, pop * fit); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = 14 * S; g.strokeStyle = 'rgba(0,0,0,0.85)'; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); }; }
const both = (...fs) => (g, t) => fs.forEach(f => f && f(g, t));
function flashOV(t0, d = 0.12, col = '#fff') { return (g, t) => { const a = clamp(1 - Math.abs(t - t0) / d); if (a <= 0) return; g.save(); g.globalAlpha = a * 0.8; g.fillStyle = col; g.fillRect(0, 0, WW, HH); g.restore(); }; }
const W0 = (P) => V(P.x, P.y, P.z);
const WD = (x, y, z) => V(WARD.x + x, y, WARD.z + z), OD = (x, y, z) => V(OFF.x + x, y, OFF.z + z), AD = (x, y, z) => V(APT.x + x, y, APT.z + z), PD = (x, y, z) => V(POL.x + x, y, POL.z + z), MD = (x, y, z) => V(MKT.x + x, y, MKT.z + z), ME = (x, y, z) => V(MEM.x + x, y, MEM.z + z);
const SERIES = 'THE YEAR THE WORLD STOPPED';
const NEXT_TITLE = ['', 'THE VIRUS GETS A NAME', 'THE WORLD DECLARES A PANDEMIC', 'JANATA CURFEW', '21 DAYS THAT BECAME 68', 'THE LONG WALK HOME', 'LIFE INSIDE THE LOCKDOWN', 'HEROES IN PPE KITS', 'UNLOCK AND THE RACE FOR A VACCINE', 'THE FIRST SHOT', 'THE SECOND WAVE', 'THE END OF THE EMERGENCY', ''][+EP];

// city walkers: two lanes each way on the sidewalks
const LANES = [[V(-40, 0, -5.6), V(40, 0, -5.6)], [V(40, 0, -6.4), V(-40, 0, -6.4)], [V(-40, 0, 5.6), V(40, 0, 5.6)], [V(40, 0, 6.3), V(-40, 0, 6.3)]];
function walkers(t, n = 8, o = {}) { WALK.slice(0, n).forEach((w, i) => { const ln = LANES[i % 4], s = 34 + (i * 5.3) % 14 - (i % 4 === 1 || i % 4 === 3 ? 2 : 0) + (o.off || 0) + t * 1.15; walkAlong(w, ln, s + (i > 3 ? -9 : 0)); face(w, i % 3 ? 'calm' : 'smile');
  if (i % 2 === 0) { const b = SHOPBAGS[i % 8]; w.root.updateMatrixWorld(true); onBone(b, w, 'RightHand', V(0, -0.04, 0)); b.quaternion.identity(); } }); }

function virusTick(t) { VIRS.forEach((m, i) => { const d = m.userData; m.rotation.set(0, 0, 0); m.rotateOnAxis(d.ax, t * d.sp + d.ph); if (i) m.position.copy(d.p0).add(V(Math.sin(t * 0.3 + d.ph) * 0.4, Math.sin(t * 0.25 + d.ph * 2) * 0.5, 0)); }); }
const CTA = NL - 1, NEXT = NL - 2;   // last line = like & subscribe call to action, the one before it = the cliff-hanger
if (EP === '01') {
// 0. December, 2019. Wuhan, China. : crane down over the lantern street at night, title cards
shot(0, (t) => { const u = u01(t, 0, L(1)); walkers(t); lookM(V(-46, 15, 1.5), V(-38, 5.2, 1.0), V(10, 5, -1), V(10, 3.2, -1), u, 44, 42, t, 0.5); shadowR = 30;
  OV = both(cardOV(SERIES, 0.1, L(1) - 0.05, 0.1, 64, '#ffffff'), cardOV('EPISODE 1', 0.1, L(1) - 0.05, 0.145, 54, '#ffd400'), cardOV('WUHAN, CHINA', L(0) + 0.9, L(1) - 0.05, 0.24, 110), cardOV('DECEMBER 2019', L(0) + 1.3, L(1) - 0.05, 0.3, 80, '#ffd400')); }, { look: 'citynight' });
// 1. A city of eleven million people, getting ready for the new year. : street level, people with shopping bags under the lanterns
shot(L(1), (t) => { const u = u01(t, L(1), L(2)); walkers(t, 8, { off: 4 }); lookM(V(-10, 1.6, 0.2), V(-7, 1.9, 0.8), V(4, 2.6, -5.6), V(5, 3.2, -4.5), u, 40, 38, t, 0.6); shadowR = 18;
  OV = cardOV('11 MILLION PEOPLE', L(1) + 0.3, L(2) - 0.1, 0.16, 96, '#ffd400'); }, { look: 'citynight' });
// 2. But inside its hospitals, doctors were seeing something strange. : the ward, the doctor walks the beds, patients sick
const BEDP = i => { const b = BEDS[i]; b.updateMatrixWorld(true); return b.getWorldPosition(V(0, 0, 0)); };
function patients(t, skip = -1) { pats.forEach((p, i) => { if (i === skip) return; inBed(p, BEDS[i], t, { lean: 0.2 }); face(p, i === 1 ? 'sleep' : 'sick'); }); }
shot(L(2), (t) => { const u = u01(t, L(2), L(3)); patients(t); walkAlong(doc, [WD(-4, 0, 0.4), WD(1.0, 0, 0.4)], u * 3.6); face(doc, 'worry'); headLook(doc, BEDP(0).add(V(0, 0.9, 0)), u < 0.5 ? 0.9 : 0.4);
  stand(nurse, WD(2.2, 0, -1.0), Math.PI * 0.75, t, 'worry'); arm(nurse, 'Right', MONS[2].getWorldPosition(V()).add(V(0.0, -0.05, 0.12)));
  MONS.forEach(m => (m.material.map = heartTex)); heartTex.redraw(t);
  lookM(WD(-1.8, 2.6, 6.6), WD(-1.2, 2.1, 5.8), WD(0, 1.0, -1.2), WD(0, 1.0, -1.4), u, 44, 42, t, 0.6); shadowR = 10; }, { look: 'ward' });
// 3. Patients came in with high fevers and dry coughs. : patient sits up and coughs; then another; doctor + nurse check
shot(L(3), (t) => { const u = u01(t, L(3), L(4)); patients(t, 0); inBed(pats[0], BEDS[0], t, { lean: 0.12 }); cough(pats[0], t - L(3));
  stand(doc, WD(-2.2, 0, -1.6), -Math.PI / 2 - 0.3, t, 'worry'); headLook(doc, headC(pats[0]), 0.8); heartTex.redraw(t);
  lookM(WD(-4.1, 1.7, 1.6), WD(-4.0, 1.6, 1.2), WD(-2.7, 1.0, -2.1), WD(-2.8, 1.0, -2.2), u, 42, 39, t, 0.4); shadowR = 8;
  OV = cardOV('HIGH FEVER + DRY COUGH', L(3) + 0.3, L(4) - 0.1, 0.16, 80, '#ffd400'); }, { look: 'ward' });
// 4. Their lung scans looked cloudy, like frosted glass. : the doctor puts the X-ray on the light box; insert of the clouded lungs
shot(L(4), (t) => { const u = u01(t, L(4), L(4) + 1.6); patients(t); stand(doc, WD(3.75, 0, 1.4), 2.1, t, 'focus'); const lb = WR.lightbox.getWorldPosition(V()); headLook(doc, lb, 1); arm(doc, 'Right', lb.clone().add(V(-0.06, 0.2, -0.25)));
  stand(nurse, WD(3.0, 0, 0.6), 1.2, t, 'worry'); headLook(nurse, lb, 0.8);
  lookM(WD(4.5, 1.75, 3.3), WD(4.4, 1.7, 3.0), WD(3.6, 1.3, 0.7), WD(3.8, 1.35, 0.6), u, 44, 42, t, 0.4); shadowR = 8; }, { look: 'ward' });
shot(L(4) + 1.6, (t) => { const u = u01(t, L(4) + 1.6, L(5)); const lb = WR.lightbox.getWorldPosition(V()); lookM(lb.clone().add(V(-1.9, 0.05, 0.25)), lb.clone().add(V(-1.45, 0.02, 0.15)), lb.clone().add(V(0, 0, 0.15)), lb.clone().add(V(0, -0.02, 0.12)), u, 34, 32, t, 0.3);
  OV = cardOV('"FROSTED GLASS"', L(4) + 1.9, L(5) - 0.05, 0.2, 90, '#ffffff'); }, { look: 'ward' });
// 5. Yet the usual tests for flu came back negative. : lab report insert (NEGATIVE stamps in), then the doctor's reaction
shot(L(5), (t) => { const u = u01(t, L(5), L(5) + 1.5); resTex.redraw(clamp((t - L(5) - 0.4) / 1.0)); const p = WR.res.getWorldPosition(V()); lookM(p.clone().add(V(0.55, 0.75, 0.1)), p.clone().add(V(0.42, 0.62, 0.06)), p.clone().add(V(0, 0, 0.0)), p, u, 36, 34, t, 0.25); }, { look: 'ward' });
shot(L(5) + 1.5, (t) => { const u = u01(t, L(5) + 1.5, L(6)); patients(t); resTex.redraw(1); stand(doc, WD(-3.75, 0, 1.0), 0.9, t, u > 0.2 ? 'pale' : 'look');
  lookM(WD(-1.3, 1.5, 3.0), WD(-1.6, 1.5, 2.6), WD(-3.9, 1.2, 0.8), WD(-3.9, 1.25, 0.8), u, 40, 36, t, 0.4); shadowR = 8; }, { look: 'ward' });
// 6. Many of the first patients were linked to one place: : doctor joins the patient cards on the whiteboard
shot(L(6), (t) => { const u = u01(t, L(6), L(7)); wbTex.redraw(clamp((t - L(6) - 0.2) / 2.0)); patients(t); const wb = WR.wb.getWorldPosition(V()); stand(doc, WD(-4.2, 0, 1.25), -Math.PI / 2 + 0.7, t, 'focus'); headLook(doc, wb, 1);
  const pen = wb.clone().add(V(0.1, lerp(0.35, 0.0, u), lerp(-0.5, 0.0, u))); arm(doc, 'Right', pen);
  lookM(WD(-1.6, 1.8, 3.2), WD(-1.9, 1.75, 3.0), WD(-4.6, 1.5, 2.0), WD(-4.8, 1.6, 2.3), u, 40, 34, t, 0.4); shadowR = 8; }, { look: 'ward' });
// 7. the busy Huanan seafood market. : crane down on the market, shoppers, vendor
function marketPeople(t) { WALK.slice(0, 7).forEach((w, i) => { const z = 1.6 + (i % 3) * 0.9, dir = i % 2 ? -1 : 1, x0 = -16 + (i * 6.3) % 30; walkAlong(w, [MD(x0 - dir * 4, 0, z), MD(x0 + dir * 40, 0, z)], t * 1.05); face(w, 'calm'); if (i % 2 === 0) { const b = SHOPBAGS[i]; onBone(b, w, 'RightHand', V(0, -0.04, 0)); b.quaternion.identity(); } });
  stand(vendor, MD(-2.5, 0, -1.4), 0.2, t, 'smile'); arm(vendor, 'Right', MD(-2.2, 1.0, -0.6)); }
shot(L(7), (t) => { const u = u01(t, L(7), L(8)); marketPeople(t - L(7)); lookM(MD(-3, 9, 32), MD(-2, 3.8, 25), MD(0, 6, -3), MD(0, 4.2, -3), u, 50, 48, t, 0.4); shadowR = 26; }, { look: 'market' });
// 8. On December 27th, Doctor Zhang Jixian reported the strange cases to health officials.
const T8 = L(8) + 2.6;
shot(L(8), (t) => { const u = u01(t, L(8), T8); offStyle('zhang'); stand(zhang, OD(0.25, 0, -0.85), Math.PI, t, 'focus'); headLook(zhang, OR.mon.getWorldPosition(V()), 1); arm(zhang, 'Right', OD(0.35, 0.82, -1.45)); lean(zhang, 0.12);
  lookM(OD(1.25, 1.42, -2.75), OD(1.15, 1.4, -2.7), OD(0.25, 1.15, -0.85), OD(0.25, 1.18, -0.85), u, 44, 40, t, 0.3); shadowR = 7;
  OV = both(cardOV('DECEMBER 27, 2019', L(8) + 0.1, T8 - 0.05, 0.14, 90, '#ffd400'), cardOV('DR. ZHANG JIXIAN', L(8) + 0.9, T8 - 0.05, 0.2, 70, '#ffffff')); }, { look: 'office' });
shot(T8, (t) => { const u = u01(t, T8, L(9)); offStyle('zhang'); stand(zhang, OD(-0.5, 0, -0.75), 0.45, t, Math.sin(t * 5) > 0 ? 'sternt' : 'stern'); OR.handset.visible = false;
  zhang.root.updateMatrixWorld(true); const ear = headC(zhang).addScaledVector(ROTL(zhang), -0.24).add(V(0, -0.02, 0)); arm(zhang, 'Right', ear); const hs = OR.handset; hs.visible = true;
  const hp = handP(zhang); const hsp = hs.parent.worldToLocal(hp.clone()); hs.position.copy(hsp); hs.rotation.set(0, 0, 1.2);
  const fileP = OD(0.95, 0.85, -1.55); 
  lookM(OD(1.0, 1.45, 1.6), OD(0.8, 1.45, 1.3), OD(-0.5, 1.15, -0.75), OD(-0.5, 1.2, -0.75), u, 42, 39, t, 0.4); shadowR = 7;
  OV = cardOV('REPORTED TO HEALTH OFFICIALS', T8 + 0.2, L(9) - 0.1, 0.16, 70, '#ffd400'); }, { look: 'office', after: () => { OR.handset.position.set(0, 0.085, 0); OR.handset.rotation.set(0, 0, 0); } });
// 9. Three days later, eye doctor Li Wenliang warned his friends to protect themselves. : at night in his flat, phone; insert of the chat
const T9 = L(9) + 2.4;
function liPhone(t, k = 1) { stand(li, AD(-0.5, 0, -1.55), 0.15, t, 'worry'); li.root.updateMatrixWorld(true); const F = ROTF(li), R = ROTL(li); const ph = chestP(li).addScaledVector(F, 0.3).add(V(0, 0.1, 0));
  arm(li, 'Right', ph.clone().addScaledVector(R, -0.05).add(V(0, -0.07, 0))); arm(li, 'Left', ph.clone().addScaledVector(R, 0.06).add(V(0, -0.08, 0))); headLook(li, ph, 1); PHONE.visible = true; PHONE.position.copy(ph).addScaledVector(F, 0.02); PHONE.lookAt(headC(li)); phoneTex.redraw(k); }
shot(L(9), (t) => { const u = u01(t, L(9), T9); liPhone(t, 0.3); lookM(AD(0.6, 1.4, 1.6), AD(0.45, 1.4, 1.2), AD(-0.5, 1.1, -1.55), AD(-0.5, 1.12, -1.55), u, 42, 38, t, 0.4); shadowR = 7;
  OV = both(cardOV('DECEMBER 30, 2019', L(9) + 0.1, T9 - 0.05, 0.14, 90, '#ffd400'), cardOV('DR. LI WENLIANG', L(9) + 0.7, T9 - 0.05, 0.2, 70, '#ffffff')); }, { look: 'night' });
shot(T9, (t) => { const u = u01(t, T9, L(10)); liPhone(t, 0.3 + u * 0.7); lookM(AD(0.45, 1.4, 1.2), AD(0.35, 1.4, 1.0), AD(-0.5, 1.1, -1.55), AD(-0.5, 1.12, -1.55), u, 38, 36, t, 0.4);
  OV = (g, tt) => { const S = S2(), a = clamp((tt - T9) / 0.25), pw = 560 * S, ph = 1120 * S, x = (WW - pw) / 2, y = HH * 0.14 + (1 - ease((tt - T9) / 0.3)) * 200 * S; g.save(); g.globalAlpha = 0.45 * a; g.fillStyle = '#000'; g.fillRect(0, 0, WW, HH); g.globalAlpha = a;
    g.fillStyle = '#141416'; g.beginPath(); g.roundRect(x - 22 * S, y - 22 * S, pw + 44 * S, ph + 44 * S, 60 * S); g.fill(); g.drawImage(phoneTex.image, x, y, pw, ph); g.restore(); }; }, { look: 'night' });
// 10. Police told him to stop spreading rumours. Weeks later, the same illness took his life.
const T10 = L(10) + 2.4;
shot(L(10), (t) => { const u = u01(t, L(10), T10); stand(cop, PD(0, 0, -1.4), 0, t, 'stern'); arm(cop, 'Right', PD(lerp(0.15, 0.05, u), 0.8, lerp(-0.85, -0.6, u))); stand(li, PD(0.15, 0, 0.25), Math.PI, t, 'sad'); headLook(li, PD(0, 0.78, -0.6), 0.8);
  PR.paper.position.set(0, 0.777, lerp(-0.85, -0.6, ease(u * 2)));
  lookM(PD(2.0, 1.7, 1.6), PD(1.8, 1.65, 1.3), PD(0, 1.05, -0.6), PD(0, 1.05, -0.6), u, 42, 39, t, 0.3); shadowR = 7;
  OV = cardOV('"STOP SPREADING RUMOURS"', L(10) + 0.1, T10 - 0.05, 0.15, 74, '#ffffff'); }, { look: 'police' });
shot(T10, (t) => { const u = u01(t, T10, L(11)); CANDLES.forEach((c, i) => { const f = 1 + Math.sin(t * 13 + i * 2) * 0.08 + Math.sin(t * 7.3 + i) * 0.06; c.scale.set(f, 1.8 * f, f); }); MR.cl.intensity = 4 + Math.sin(t * 11) * 0.3;
  lookM(ME(0, 1.2, 2.2), ME(0, 1.15, 1.5), ME(0, 1.05, -0.7), ME(0, 1.08, -0.7), u, 34, 32, t, 0.2); shadowR = 5;
  OV = cardOV('DR. LI WENLIANG  1986 – 2020', T10 + 0.4, L(11) - 0.05, 0.15, 66, '#ffffff'); }, { look: 'memorial' });
// 11. On December 31st, Wuhan announced twenty-seven cases of pneumonia with an unknown cause. : the health commission's notice, then the TV news at home
const T11 = L(11) + 2.8;
shot(L(11), (t) => { const u = u01(t, L(11), T11); offStyle('health'); stand(offi, OD(0.2, 0, -0.95), Math.PI, t, 'stern'); headLook(offi, OR.mon.getWorldPosition(V()), 1); arm(offi, 'Right', OD(0.3, 0.82, -1.45)); arm(offi, 'Left', OD(0.05, 0.82, -1.45)); lean(offi, 0.1);
  lookM(OD(-0.9, 1.45, 0.2), OD(-0.7, 1.4, -0.2), OD(0.2, 1.08, -1.83), OD(0.2, 1.08, -1.83), u, 40, 34, t, 0.25); shadowR = 7;
  OV = cardOV('DECEMBER 31, 2019', L(11) + 0.1, T11 - 0.05, 0.14, 90, '#ffd400'); }, { look: 'office' });
shot(T11, (t) => { const u = u01(t, T11, L(12)); for (const [c, z, m] of [[famA, 0.45, 'wide'], [famB, 1.2, 'worry']]) { place(c, AD(-0.62, 0, z), -Math.PI / 2); sit(c, t, 0.42, 0, { legF: 0.35 }); face(c, m); headLook(c, AR.tv.getWorldPosition(V()), 0.6); }
  lookM(AD(1.6, 1.35, 1.0), AD(1.3, 1.3, 0.9), AD(-2.9, 0.95, 0.8), AD(-2.9, 0.95, 0.8), u, 42, 36, t, 0.3); shadowR = 7; }, { look: 'night' });
// 12. That same day, the World Health Organization got its first warning. : an officer in Geneva reads the report
const T12 = L(12) + 1.7;
function whoPose(t, mood) { offStyle('who'); stand(whoW, OD(-0.15, 0, -0.85), Math.PI + 0.15, t, mood); headLook(whoW, OR.mon.getWorldPosition(V()), 1); arm(whoW, 'Right', OD(0.25, 0.82, -1.45)); lean(whoW, 0.1); }
shot(T12, (t) => { const u = u01(t, T12, L(13)); whoPose(t, 'wide'); lookM(OD(1.45, 1.6, -2.75), OD(1.4, 1.58, -2.7), OD(-0.15, 1.15, -0.85), OD(-0.15, 1.18, -0.85), u, 44, 40, t, 0.3); shadowR = 7;
  OV = cardOV('FIRST WARNING', L(12) + 0.1, L(13) - 0.05, 0.16, 96, '#ffd400'); }, { look: 'geneva' });
shot(L(12), (t) => { const u = u01(t, L(12), T12); whoPose(t, 'look');
  lookM(OD(1.3, 1.45, 0.3), OD(1.1, 1.4, -0.1), OD(0.2, 1.08, -1.83), OD(0.2, 1.08, -1.83), u, 40, 34, t, 0.3); shadowR = 7;
  OV = cardOV('GENEVA, SWITZERLAND', L(12) + 0.1, T12, 0.14, 80, '#ffffff'); }, { look: 'geneva' });
// 13. Nobody knew yet that this was a brand new virus. : drift through the floating particles
shot(L(13), (t) => { const u = u01(t, L(13), L(14)); virusTick(t); lookM(V(VOID.x + 4, VOID.y + 2, VOID.z + 16), V(VOID.x + 2, VOID.y + 0.8, VOID.z + 10), V(VOID.x, VOID.y, VOID.z), V(VOID.x, VOID.y, VOID.z), u, 40, 38, t, 0.2); shadowR = 12;
  OV = cardOV('A BRAND NEW VIRUS', L(13) + 0.4, L(14) - 0.05, 0.16, 96, '#ff5a4a'); }, { look: 'virus' });
// 14. But in a few weeks, it would have a name... : push in on the big particle, next-episode card, fade
shot(L(NEXT), (t) => { const u = u01(t, L(NEXT), L(CTA)); virusTick(t); lookM(V(VOID.x + 2, VOID.y + 0.8, VOID.z + 10), V(VOID.x + 0.6, VOID.y + 0.2, VOID.z + 5.4), V(VOID.x, VOID.y, VOID.z), V(VOID.x, VOID.y, VOID.z), u, 38, 36, t, 0.2); shadowR = 12;
  OV = both(cardOV('NEXT EPISODE', L(NEXT) + 0.3, L(CTA), 0.13, 60, '#ffffff'), cardOV(NEXT_TITLE, L(NEXT) + 0.5, L(CTA), 0.19, 92, '#ffd400')); }, { look: 'virus' });
}
if (EP === '02') {
const LD = (x, y, z) => V(LAB.x + x, y, LAB.z + z), SD = (x, y, z) => V(STA.x + x, y, STA.z + z), PS = (x, y, z) => V(PRS.x + x, y, PRS.z + z), KD = (x, y, z) => V(KER.x + x, y, KER.z + z), VD = (x, y, z) => V(VOID.x + x, VOID.y + y, VOID.z + z);
const W = (i) => FL[i].words, WT = (i, k) => FL[i].words[k].t;
const toScr = (P) => { const p = P.clone().project(camera); return [(p.x + 1) / 2 * WW, (1 - p.y) / 2 * HH]; };
function maskedWalkers(t, n = 8, o = {}) { walkers(t, n, o); WALK.slice(0, n).forEach((w, i) => { maskVis(w, i % 3 !== 2); face(w, i % 3 ? 'calm' : 'look'); }); }
// 0. January, 2020. The mystery illness in Wuhan was spreading. : crane down on the lantern street, more masks now
shot(0, (t) => { const u = u01(t, 0, L(1)); maskedWalkers(t); lookM(V(-46, 15, 1.5), V(-38, 5.2, 1.0), V(10, 5, -1), V(10, 3.2, -1), u, 44, 42, t, 0.5); shadowR = 30;
  OV = both(cardOV(SERIES, 0.1, L(1) - 0.05, 0.1, 64, '#ffffff'), cardOV('EPISODE 2', 0.1, L(1) - 0.05, 0.145, 54, '#ffd400'), cardOV('WUHAN, CHINA', L(0) + 0.9, L(1) - 0.05, 0.24, 110), cardOV('JANUARY 2020', L(0) + 1.3, L(1) - 0.05, 0.3, 80, '#ffd400')); }, { look: 'citynight' });
// 1. Chinese scientists looked closer, and found a brand-new coronavirus. : the lab, one at the microscope, the other with a sample tube
function labPair(t, moodA = 'focus', moodB = 'focus') { stand(sciA, LD(-0.8, 0, -1.5), 0, t, moodA); lean(sciA, 0.32); headLook(sciA, LD(-0.8, 1.3, -0.65), 1); arm(sciA, 'Right', LD(-0.68, 1.08, -0.72)); arm(sciA, 'Left', LD(-0.95, 1.2, -0.7));
  stand(sciB, LD(0.55, 0, -1.45), -0.35, t, moodB); headLook(sciB, LD(-0.8, 1.3, -0.65), 0.8); arm(sciB, 'Right', LD(0.3, 1.25, -1.05)); }
shot(L(1), (t) => { const u = u01(t, L(1), L(2)); labPair(t, u > 0.6 ? 'wide' : 'focus', u > 0.7 ? 'wide' : 'look'); genomeTex.redraw(0.2);
  lookM(LD(1.6, 1.75, 3.2), LD(1.1, 1.6, 2.5), LD(-0.3, 1.15, -1.1), LD(-0.4, 1.2, -1.2), u, 42, 38, t, 0.4); shadowR = 8;
  OV = cardOV('A NEW CORONAVIRUS', L(1) + 2.6, L(2) - 0.05, 0.16, 92, '#ffd400'); }, { look: 'lab' });
// 2. Under the microscope, it was covered in spikes, like a tiny crown. : through the eyepiece: round field of view, push in on the spikes
function scopeOV(t0, t1) { return (g, t) => { const S = S2(), a = clamp((t - t0) / 0.3), R = WW * 0.46, cx = WW / 2, cy = HH * 0.44; g.save(); g.globalAlpha = a; g.fillStyle = '#000'; g.beginPath(); g.rect(0, 0, WW, HH); g.arc(cx, cy, R, 0, Math.PI * 2, true); g.fill('evenodd');
  const gr = g.createRadialGradient(cx, cy, R * 0.75, cx, cy, R); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.85)'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
  g.strokeStyle = 'rgba(160,220,255,0.35)'; g.lineWidth = 3 * S; g.beginPath(); g.moveTo(cx - R * 0.9, cy); g.lineTo(cx + R * 0.9, cy); g.moveTo(cx, cy - R * 0.9); g.lineTo(cx, cy + R * 0.9); g.stroke();
  for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(cx + i * R * 0.18, cy - 12 * S); g.lineTo(cx + i * R * 0.18, cy + 12 * S); g.stroke(); } g.restore(); }; }
shot(L(2), (t) => { const u = u01(t, L(2), L(3)); virusTick(t); lookM(VD(1.2, 0.6, 9), VD(0.4, 0.2, 5.2), VD(0, 0, 0), VD(0, 0, 0), u, 36, 34, t, 0.15); shadowR = 12;
  OV = both(scopeOV(L(2), L(3)), cardOV('COVERED IN SPIKES', WT(2, 5), L(3) - 0.05, 0.11, 80, '#ffd400')); }, { look: 'virus' });
// 3. corona is Latin for crown : orbit the particle, a gold crown drawn over it
function crownOV(t0, t1) { return (g, t) => { if (t < t0) return; const S = S2(), a = clamp((t - t0) / 0.3) * clamp((t1 - t) / 0.25), pop = 0.7 + 0.3 * ease((t - t0) / 0.35); g.save(); g.globalAlpha = a; g.translate(WW / 2, HH * 0.27); g.scale(pop * S, pop * S);
  g.fillStyle = '#ffd400'; g.strokeStyle = '#141216'; g.lineWidth = 14; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-170, 70); g.lineTo(-190, -80); g.lineTo(-95, 0); g.lineTo(0, -110); g.lineTo(95, 0); g.lineTo(190, -80); g.lineTo(170, 70); g.closePath(); g.fill(); g.stroke();
  g.fillRect(-170, 70, 340, 44); g.strokeRect(-170, 70, 340, 44); for (const [x, y] of [[-190, -80], [0, -110], [190, -80]]) { g.beginPath(); g.arc(x, y, 18, 0, 7); g.fillStyle = '#e8141c'; g.fill(); g.stroke(); } g.restore(); }; }
shot(L(3), (t) => { const u = u01(t, L(3), L(4)); virusTick(t); const a = lerp(-0.5, 0.5, u); look(VD(Math.sin(a) * 6.2, 0.6, Math.cos(a) * 6.2).add(hand(t, 0.15)), VD(0, -0.6, 0), 38); shadowR = 12;
  OV = both(crownOV(WT(3, 6) - 0.1, L(4) - 0.05), cardOV('CORONA = CROWN', WT(3, 8), L(4) - 0.05, 0.4, 100, '#ffffff')); }, { look: 'virus' });
// 4. Within days, scientists shared its genetic code with the whole world. : the genome fills the screen, then the "shared" bar
shot(L(4), (t) => { const u = u01(t, L(4), L(5)); genomeTex.redraw(lerp(0.3, 1, clamp(u * 1.15)));
  stand(sciB, LD(0.35, 0, 2.55), 2.5, t, u > 0.75 ? 'smile' : 'focus'); headLook(sciB, LD(1.2, 1.2, 1.27), 1); arm(sciB, 'Right', LD(0.85, 0.96, 1.75)); lean(sciB, 0.08);
  stand(sciA, LD(-0.7, 0, -1.5), 0.3, t, 'look'); 
  lookM(LD(2.0, 1.45, 2.95), LD(1.75, 1.38, 2.45), LD(1.05, 1.15, 1.3), LD(1.15, 1.18, 1.27), u, 42, 36, t, 0.3); shadowR = 7;
  OV = cardOV('GENETIC CODE SHARED', L(4) + 0.3, L(5) - 0.05, 0.14, 84, '#ffd400'); }, { look: 'lab' });
// 5. it spread from person to person : two people on the street, one coughs, droplets drift across
const P5a = V(1.6, 0, -5.9), P5b = V(2.75, 0, -5.9);
shot(L(5), (t) => { const u = u01(t, L(5), L(6)); maskedWalkers(t, 8, { off: 12 }); WALK.slice(0, 8).forEach(w => { if (Math.abs(w.root.position.x - 2.2) < 3.5 && Math.abs(w.root.position.z + 6) < 1) w.root.visible = false; });
  stand(famA, P5a, Math.PI / 2 - 0.55, t, 'sick'); cough(famA, t - L(5) + 0.4); stand(famB, P5b, -Math.PI / 2 - 0.45, t, u > 0.5 ? 'worry' : 'calm');
  lookM(V(0.8, 1.6, -0.9), V(1.4, 1.5, -1.6), V(2.1, 0.95, -5.9), V(2.15, 1.0, -5.9), u, 42, 40, t, 0.4); shadowR = 10;
  const A = headC(famA).addScaledVector(ROTF(famA), 0.2), Bh = headC(famB); camera.updateMatrixWorld(true); const pa = toScr(A), pb = toScr(Bh);
  OV = both((g, tt) => { const S = S2(), r = rng(3); for (let i = 0; i < 40; i++) { const k = ((tt - L(5)) * 0.45 + r()) % 1, sp = (r() - 0.5) * 70 * S; const x = lerp(pa[0], pb[0], k), y = lerp(pa[1], pb[1], k) + Math.sin(k * Math.PI) * -30 * S + sp * k;
    g.globalAlpha = 0.75 * Math.sin(k * Math.PI) * clamp((tt - L(5) - 0.6) / 0.4); g.fillStyle = '#7fd4ff'; g.beginPath(); g.arc(x, y, (3 + r() * 4) * S, 0, 7); g.fill(); } g.globalAlpha = 1; },
    cardOV('PERSON TO PERSON', WT(5, 7), L(6) - 0.05, 0.16, 96, '#ff5a4a')); }, { look: 'citynight' });
// 6. On January 23rd, China did something the world had never seen. : the station hall, last travellers, a guard at the gates
function hall(t, n) { WALK.slice(4, 4 + n).forEach((w, i) => { const z = -2.2 - (i % 2) * 1.1, dir = i % 2 ? -1 : 1; walkAlong(w, [SD(-dir * 7, 0, z), SD(dir * 7, 0, z)], (t * 1.1 + i * 3.1) % 14); maskVis(w, true); face(w, 'worry'); if (i === 1) { SUITCASE.visible = true; onBone(SUITCASE, w, 'LeftHand', V(0, -0.04, 0)); SUITCASE.quaternion.identity(); SUITCASE.rotation.y = w.root.rotation.y; } }); }
shot(L(6), (t) => { const u = u01(t, L(6), L(7)); hall(t, 4); boardTex.redraw('train', clamp(u * 1.4)); stand(guard, SD(0.75, 0, 1.3), 0, t, 'stern');
  lookM(SD(-1.4, 2.0, 7.0), SD(-0.8, 1.8, 6.2), SD(0.2, 2.3, -3.5), SD(0.3, 2.2, -3.5), u, 48, 46, t, 0.4); shadowR = 14;
  OV = both(cardOV('JANUARY 23, 2020', L(6) + 0.1, L(7) - 0.05, 0.1, 96, '#ffd400'), cardOV('WUHAN LOCKED DOWN', WT(6, 3), L(7) - 0.05, 0.6, 84, '#ffffff')); }, { look: 'station' });
// 7. It locked down Wuhan, a city of eleven million people. : the hall now empty, the guard stays
shot(L(7), (t) => { const u = u01(t, L(7), L(8)); boardTex.redraw('train', 1); stand(guard, SD(0.75, 0, 1.3), -0.2, t, 'stern');
  lookM(SD(-2.6, 1.55, 4.4), SD(-2.0, 1.5, 3.9), SD(0.6, 1.4, 0.6), SD(0.7, 1.35, 0.8), u, 42, 38, t, 0.3); shadowR = 10;
  OV = cardOV('11 MILLION PEOPLE', WT(7, 7) - 0.1, L(8) - 0.05, 0.16, 96, '#ffd400'); }, { look: 'station' });
// 8. Trains stopped. Flights were cancelled. The streets went silent. : board inserts, then the empty street
const T8a = WT(8, 2) - 0.1, T8b = WT(8, 5) - 0.05;
const boardShot = (kind, t0, t1) => (t) => { const u = u01(t, t0, t1); boardTex.redraw(kind, clamp((t - t0 - 0.05) / 0.5)); stand(guard, SD(0.75, 0, 1.3), -0.2, t, 'stern');
  lookM(SD(-1.0, 1.9, 6.6), SD(-0.6, 1.85, 6.0), SD(0.2, 2.2, -3.5), SD(0.3, 2.2, -3.5), u, 48, 46, t, 0.3); shadowR = 12;
  OV = (g, tt) => { const S = S2(), a = clamp((tt - t0) / 0.2), pw = WW * 0.96, ph = pw * 640 / 1536, x = (WW - pw) / 2, y = HH * 0.3 + (1 - ease((tt - t0) / 0.25)) * 60 * S; g.save(); g.globalAlpha = 0.5 * a; g.fillStyle = '#000'; g.fillRect(0, 0, WW, HH); g.globalAlpha = a;
    g.fillStyle = '#2a2a30'; g.fillRect(x - 10 * S, y - 10 * S, pw + 20 * S, ph + 20 * S); g.drawImage(boardTex.image, x, y, pw, ph); g.restore();
    cardOV(kind === 'train' ? 'TRAINS STOPPED' : 'FLIGHTS CANCELLED', t0 + 0.1, t1, 0.2, 96, '#ff5a4a')(g, tt); }; };
shot(L(8), boardShot('train', L(8), T8a), { look: 'station' });
shot(T8a, boardShot('air', T8a, T8b), { look: 'station' });
shot(T8b, (t) => { const u = u01(t, T8b, L(9)); lookM(V(-14, 1.4, -1.0), V(-11, 1.5, -0.8), V(10, 3.0, 0.5), V(10, 3.2, 0.5), u, 44, 42, t, 0.3); shadowR = 24;
  OV = cardOV('SILENT STREETS', T8b + 0.3, L(9) - 0.05, 0.16, 96, '#ffffff'); }, { look: 'citynight' });
// 9. But the virus had already travelled. : a plane above the clouds
shot(L(9), (t) => { const u = u01(t, L(9), L(10)); PLANE.visible = true; PLANE.position.copy(AIR).add(V(lerp(-24, 8, u), 0, 0)); PLANE.rotation.set(0.04, 0, 0.03);
  look(AIR.clone().add(V(34, -9, 42)).add(hand(t, 0.4)), PLANE.position.clone().add(V(-2, 0, 0)), 40); shadowR = 30;
  OV = cardOV('ALREADY TRAVELLING', L(9) + 0.3, L(10) - 0.05, 0.16, 90, '#ff5a4a'); }, { look: 'sky' });
// 10. On January 30th, the WHO declared a global health emergency. : the briefing room, reporters, flashes
const T10 = WT(10, 7) - 0.15;
function press(t) { WALK.slice(0, 8).forEach((w, i) => { const x = -3.6 + (i % 4 === 3 ? 4 : i % 4) * 1.45 + (i > 3 ? 1.45 : 0), z = 0.6 + (i > 3 ? 1.3 : 0); place(w, PS(x, 0, z + 0.05), Math.PI); sit(w, t, 0.48, 0, { legF: 0.35 }); face(w, 'look'); headLook(w, PS(0, 1.6, -3.2), 0.5); });
  stand(spk, PS(0, 0, -3.25), 0, t, Math.sin(t * 5.3) > 0.1 ? 'sternt' : 'stern'); arm(spk, 'Right', PS(0.32, 0.96, -2.75)); arm(spk, 'Left', PS(-0.32, 0.96, -2.75)); }
const flashes = (t0, t1, n) => (g, t) => { const r = rng(9); for (let i = 0; i < n; i++) { const tf = t0 + r() * (t1 - t0), a = clamp(1 - Math.abs(t - tf) / 0.08); if (a <= 0) continue; const x = r() * WW, y = HH * (0.5 + r() * 0.3); const gr = g.createRadialGradient(x, y, 0, x, y, WW * 0.35); gr.addColorStop(0, `rgba(255,255,255,${0.9 * a})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, WW, HH); } };
shot(L(10), (t) => { const u = u01(t, L(10), T10); press(t); lookM(PS(0.6, 2.4, 6.2), PS(0.4, 2.2, 5.4), PS(0, 1.5, -2.8), PS(0, 1.55, -2.9), u, 42, 38, t, 0.3); shadowR = 10;
  OV = both(cardOV('JANUARY 30, 2020', L(10) + 0.1, T10 - 0.05, 0.14, 96, '#ffd400'), cardOV('WORLD HEALTH ORGANIZATION', WT(10, 4), T10 - 0.05, 0.2, 64, '#ffffff')); }, { look: 'geneva' });
shot(T10, (t) => { const u = u01(t, T10, L(11)); press(t); lookM(PS(-2.2, 1.75, 0.6), PS(-1.9, 1.7, 0.2), PS(-0.1, 1.2, -3.0), PS(-0.1, 1.22, -3.0), u, 40, 37, t, 0.3); shadowR = 8;
  OV = both(flashes(T10, L(11), 10), cardOV('GLOBAL HEALTH', WT(10, 9) - 0.1, L(11) - 0.05, 0.14, 100, '#ff5a4a'), cardOV('EMERGENCY', WT(10, 9) + 0.1, L(11) - 0.05, 0.21, 120, '#ff5a4a')); }, { look: 'geneva' });
// 11. That same day, India confirmed its first case: a student back home in Kerala from Wuhan. : the lane to a tiled-roof house, palms
const T11 = WT(11, 9) - 0.1;
function student_(t, s) { const r = walkAlong(student, [KD(0, 0, 14), KD(0, 0, -0.6)], s); face(student, 'calm'); SUITCASE.visible = true; onBone(SUITCASE, student, 'RightHand', V(0, -0.04, 0)); SUITCASE.quaternion.identity(); SUITCASE.rotation.y = student.root.rotation.y; return r; }
shot(L(11), (t) => { const u = u01(t, L(11), T11); student_(t, 3.0 + (t - L(11)) * 1.05); stand(famB, KD(0.6, 0, -2.5), Math.PI * 0.05, t, 'smile');
  lookM(KD(2.6, 6.5, 21), KD(2.0, 3.4, 16), KD(0, 1.4, 1), KD(0, 1.2, 0), u, 44, 42, t, 0.4); shadowR = 18;
  OV = both(cardOV('INDIA’S FIRST CASE', L(11) + 0.2, T11 - 0.05, 0.13, 100, '#ffd400'), cardOV('JANUARY 30, 2020', WT(11, 3), T11 - 0.05, 0.19, 70, '#ffffff')); }, { look: 'kerala' });
shot(T11, (t) => { const u = u01(t, T11, L(12)); student_(t, 3.0 + (t - L(11)) * 1.05); stand(famB, KD(0.6, 0, -2.5), Math.PI * 0.05, t, 'smile'); headLook(famB, headC(student), 0.7);
  lookM(KD(3.4, 1.6, 1.6), KD(3.0, 1.5, 1.2), KD(0, 1.0, 5.8), KD(0, 1.0, 4.6), u, 46, 44, t, 0.3); shadowR = 10;
  OV = both(cardOV('THRISSUR, KERALA', T11 + 0.1, L(12) - 0.05, 0.13, 96, '#ffd400'), cardOV('STUDENT BACK FROM WUHAN', T11 + 0.5, L(12) - 0.05, 0.19, 62, '#ffffff')); }, { look: 'kerala' });
// 12. On February 11th, the disease finally got its official name. : the particle, a name tag waiting to be filled
shot(L(12), (t) => { const u = u01(t, L(12), L(13)); virusTick(t); lookM(VD(-3, 1.6, 13), VD(-1.5, 1.0, 10), VD(0, 0, 0), VD(0, 0, 0), u, 40, 38, t, 0.2); shadowR = 12;
  OV = both(cardOV('FEBRUARY 11, 2020', L(12) + 0.1, L(13) - 0.05, 0.14, 96, '#ffd400'), cardOV('OFFICIAL NAME:', WT(12, 8) - 0.2, L(13) + 0.05, 0.22, 80, '#ffffff')); }, { look: 'virus' });
// 13. COVID-19. Corona, virus, disease, 2019. : the name stamps in, then its parts light up one by one
const NAME_T = [WT(13, 1), WT(13, 2), WT(13, 3), WT(13, 4)];
shot(L(13), (t) => { const u = u01(t, L(13), L(NEXT)); virusTick(t); lookM(VD(-1.5, 1.0, 10), VD(-0.6, 0.6, 8.2), VD(0, 0, 0), VD(0, 0, 0), u, 38, 36, t, 0.2); shadowR = 12;
  OV = (g, tt) => { const S = S2(), k = ease((tt - L(13)) / 0.25), pop = 1.6 - 0.6 * k; g.save(); g.globalAlpha = clamp((tt - L(13)) / 0.15); g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(0, 0, WW, HH);
    const parts = [['CO', 'CORONA'], ['VI', 'VIRUS'], ['D', 'DISEASE'], ['-19', '2019']]; g.font = `${170 * S}px Anton`; g.textBaseline = 'middle'; g.lineJoin = 'round'; const ws = parts.map(p => g.measureText(p[0]).width), tw = ws.reduce((a, b) => a + b, 0);
    g.translate(WW / 2, HH * 0.2); g.scale(pop, pop); let x = -tw / 2;
    parts.forEach((p, i) => { const on = tt >= NAME_T[i] - 0.05; g.textAlign = 'left'; g.lineWidth = 18 * S; g.strokeStyle = 'rgba(0,0,0,0.9)'; g.strokeText(p[0], x, 0); g.fillStyle = on ? '#ffd400' : '#ffffff'; g.fillText(p[0], x, 0);
      if (on) { const a = clamp((tt - NAME_T[i] + 0.05) / 0.2); g.save(); g.globalAlpha *= a; g.font = `${58 * S}px Anton`; g.textAlign = 'center'; g.lineWidth = 9 * S; const cx = x + ws[i] / 2, cy = 135 * S + (i % 2) * 70 * S;
        g.strokeStyle = '#ffd400'; g.lineWidth = 4 * S; g.beginPath(); g.moveTo(cx, 82 * S); g.lineTo(cx, cy - 26 * S); g.stroke(); g.lineWidth = 9 * S; g.strokeStyle = 'rgba(0,0,0,0.9)'; g.strokeText(p[1], cx, cy); g.fillStyle = '#ffffff'; g.fillText(p[1], cx, cy); g.restore(); }
      x += ws[i]; }); g.restore(); }; }, { look: 'virus' });
// 14. But a name couldn't stop it. Soon, it would be everywhere... : the globe turns, red dots spread out from Wuhan
shot(L(NEXT), (t) => { const u = u01(t, L(NEXT), L(CTA)); earthTex.redraw(lerp(0.05, 1.0, u)); EARTH.rotation.set(0.12, lerp(2.75, 3.9, ease(u)), 0);
  lookM(V(GLB.x + 2, GLB.y + 4, GLB.z + 18), V(GLB.x + 1, GLB.y + 3, GLB.z + 15.5), GLB.clone().add(V(0, 0.6, 0)), GLB.clone().add(V(0, 0.4, 0)), u, 44, 44, t, 0.15); shadowR = 8;
  OV = both(cardOV('NEXT EPISODE', L(NEXT) + 0.3, L(CTA), 0.13, 60, '#ffffff'), cardOV(NEXT_TITLE, L(NEXT) + 0.5, L(CTA), 0.19, 92, '#ffd400')); }, { look: 'virus' });
}
if (EP === '03') {
const IT = (x, y, z) => V(ITA.x + x, y, ITA.z + z), BD = (x, y, z) => V(BOR.x + x, y, BOR.z + z), SD = (x, y, z) => V(STA.x + x, y, STA.z + z), PS = (x, y, z) => V(PRS.x + x, y, PRS.z + z);
const WT = (i, k) => FL[i].words[k].t;
const toScr = (P) => { const p = P.clone().project(camera); return [(p.x + 1) / 2 * WW, (1 - p.y) / 2 * HH]; };
const earth = (k, ry, rx = 0.15) => { if (earthTex.k !== k) { earthTex.redraw(k); earthTex.k = k; } EARTH.rotation.set(rx, ry, 0); };
const globeCam = (u, t, d0 = 18, d1 = 15.5) => lookM(V(GLB.x + 2, GLB.y + 4, GLB.z + d0), V(GLB.x + 1, GLB.y + 3, GLB.z + d1), GLB.clone().add(V(0, 0.6, 0)), GLB.clone().add(V(0, 0.4, 0)), u, 44, 44, t, 0.15);
// 0. March, 2020. The virus had now reached more than a hundred countries. : the globe, red everywhere
shot(0, (t) => { const u = u01(t, 0, L(1)); earth(1, lerp(2.6, 3.6, u)); globeCam(u, t, 20, 17); shadowR = 8;
  OV = both(cardOV(SERIES, 0.1, L(1) - 0.05, 0.1, 64, '#ffffff'), cardOV('EPISODE 3', 0.1, L(1) - 0.05, 0.145, 54, '#ffd400'), cardOV('MARCH 2020', L(0) + 0.6, L(1) - 0.05, 0.24, 110, '#ffd400'), cardOV('100+ COUNTRIES', WT(0, 9) - 0.1, L(1) - 0.05, 0.3, 84, '#ff5a4a')); }, { look: 'virus' });
// 1. In Europe, Italy was hit first, and hit hardest. : an Italian street by day, a few masks
function itWalkers(t, n = 6) { WALK.slice(0, n).forEach((w, i) => { const z = i % 2 ? 2.0 : -2.0, dir = i % 2 ? -1 : 1, x0 = -14 + (i * 7.1) % 24; walkAlong(w, [IT(x0 - dir * 6, 0, z), IT(x0 + dir * 40, 0, z)], t * 1.05); face(w, 'calm'); maskVis(w, i % 3 === 0); }); }
shot(L(1), (t) => { const u = u01(t, L(1), L(2)); itWalkers(t); lookM(IT(-12, 1.8, 1.6), IT(-9, 1.7, 1.2), IT(6, 4.5, -2.5), IT(6, 3.6, -2.5), u, 46, 44, t, 0.4); shadowR = 20;
  OV = both(cardOV('ITALY', L(1) + 0.1, L(2) - 0.05, 0.15, 130, '#ffd400'), cardOV('HIT FIRST IN EUROPE', L(1) + 0.6, L(2) - 0.05, 0.22, 70, '#ffffff')); }, { look: 'italy' });
// 2. In the north, hospitals filled up faster than beds could be found. : the ward, trolleys in the aisle
const BEDP = i => BEDS[i].getWorldPosition(V());
function fullWard(t) { pats.forEach((p, i) => { inBed(p, BEDS[i], t, { lean: 0.2 }); face(p, i === 1 ? 'sleep' : 'sick'); });
  GURNEYS.forEach((B, i) => { B.visible = true; const c = WALK[6 + i]; inBed(c, B, t, { lean: 0.15 }); face(c, 'sick'); maskVis(c, true); }); heartTex.redraw(t); }
shot(L(2), (t) => { const u = u01(t, L(2), L(3)); fullWard(t); walkAlong(doc, [WD(-4, 0, 0.3), WD(1.0, 0, 0.3)], 1 + u * 3.2); face(doc, 'worry'); stand(nurse, WD(3.0, 0, 0.3), Math.PI * 0.85, t, 'worry'); arm(nurse, 'Right', MONS[2].getWorldPosition(V()).add(V(0, -0.05, 0.12)));
  lookM(WD(-1.6, 2.6, 6.8), WD(-1.0, 2.2, 6.0), WD(0, 1.0, -0.6), WD(0, 1.0, -0.8), u, 46, 44, t, 0.5); shadowR = 10;
  OV = both(cardOV('NORTHERN ITALY', L(2) + 0.1, L(3) - 0.05, 0.14, 84, '#ffffff'), cardOV('HOSPITALS FULL', WT(2, 3), L(3) - 0.05, 0.21, 100, '#ff5a4a')); }, { look: 'ward' });
// 3. Doctors and nurses worked shift after shift, until they could barely stand. : the nurse slumped at the counter, the doctor against the wall
shot(L(3), (t) => { const u = u01(t, L(3), L(4)); fullWard(t); STOOL.visible = true; STOOL.position.copy(WD(-3.8, 0, 0.35));
  place(nurse, WD(-3.75, 0, 0.35), -Math.PI / 2); sit(nurse, t, 0.55, 0, { legF: 0.3, lean: -0.55 }); face(nurse, 'sleep'); arm(nurse, 'Right', WD(-4.25, 0.99, 0.15)); arm(nurse, 'Left', WD(-4.25, 0.99, 0.6)); headTurn(nurse, 0, 0.35);
  stand(doc, WD(-3.3, 0, -1.3), 0.6, t, 'sad'); headTurn(doc, 0, 0.25);
  lookM(WD(-3.5, 1.35, 2.9), WD(-3.6, 1.3, 2.5), WD(-3.8, 0.85, -0.2), WD(-3.8, 0.85, -0.3), u, 44, 42, t, 0.3); shadowR = 8;
  OV = cardOV('SHIFT AFTER SHIFT', L(3) + 1.3, L(4) - 0.05, 0.15, 92, '#ffd400'); }, { look: 'ward' });
// 4. On March 9th, Italy locked down the entire country, the first nation to do so. : the same street, empty; a police officer
shot(L(4), (t) => { const u = u01(t, L(4), L(5)); stand(cop, IT(1.5, 0, 0.6), -0.25, t, 'stern');
  lookM(IT(-9, 9, 2.6), IT(-6, 2.2, 2.4), IT(4, 1.0, -1.5), IT(1.5, 1.2, 0.2), u, 46, 42, t, 0.4); shadowR = 20;
  OV = both(cardOV('MARCH 9, 2020', L(4) + 0.1, L(5) - 0.05, 0.13, 96, '#ffd400'), cardOV('ITALY LOCKS DOWN', WT(4, 3), L(5) - 0.05, 0.19, 90, '#ffffff'), cardOV('FIRST NATIONWIDE LOCKDOWN', WT(4, 10) - 0.1, L(5) - 0.05, 0.25, 64, '#ff5a4a')); }, { look: 'italy' });
// 5. Two days later, the World Health Organization made it official. : the briefing room
function press(t) { WALK.slice(0, 8).forEach((w, i) => { const x = -3.6 + (i % 4 === 3 ? 4 : i % 4) * 1.45 + (i > 3 ? 1.45 : 0), z = 0.6 + (i > 3 ? 1.3 : 0); place(w, PS(x, 0, z + 0.05), Math.PI); sit(w, t, 0.48, 0, { legF: 0.35 }); face(w, 'look'); headLook(w, PS(0, 1.6, -3.2), 0.5); });
  stand(spk, PS(0, 0, -3.25), 0, t, Math.sin(t * 5.3) > 0.1 ? 'sternt' : 'stern'); arm(spk, 'Right', PS(0.32, 0.96, -2.75)); arm(spk, 'Left', PS(-0.32, 0.96, -2.75)); }
const flashes = (t0, t1, n) => (g, t) => { const r = rng(9); for (let i = 0; i < n; i++) { const tf = t0 + r() * (t1 - t0), a = clamp(1 - Math.abs(t - tf) / 0.08); if (a <= 0) continue; const x = r() * WW, y = HH * (0.5 + r() * 0.3); const gr = g.createRadialGradient(x, y, 0, x, y, WW * 0.35); gr.addColorStop(0, `rgba(255,255,255,${0.9 * a})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, WW, HH); } };
shot(L(5), (t) => { const u = u01(t, L(5), L(6)); press(t); lookM(PS(0.6, 2.4, 6.2), PS(0.4, 2.2, 5.4), PS(0, 1.5, -2.8), PS(0, 1.55, -2.9), u, 42, 38, t, 0.3); shadowR = 10;
  OV = both(cardOV('MARCH 11, 2020', L(5) + 0.1, L(6) - 0.05, 0.14, 96, '#ffd400'), cardOV('WORLD HEALTH ORGANIZATION', WT(5, 4), L(6) - 0.05, 0.2, 64, '#ffffff')); }, { look: 'geneva' });
// 6. COVID-19 was now a pandemic. : closer on the speaker, flashes, the word stamps in
const TP = WT(6, 4) - 0.05;
shot(L(6), (t) => { const u = u01(t, L(6), L(7)); press(t); lookM(PS(-2.2, 1.75, 0.6), PS(-1.9, 1.7, 0.2), PS(-0.1, 1.2, -3.0), PS(-0.1, 1.22, -3.0), u, 40, 37, t, 0.3); shadowR = 8;
  OV = both(flashes(TP - 0.3, L(7), 12), cardOV('COVID-19', L(6) + 0.05, L(7) - 0.05, 0.13, 90, '#ffffff'), (g, tt) => { if (tt < TP) return; const S = S2(), k = ease((tt - TP) / 0.18), sc = 1.8 - 0.8 * k; g.save(); g.globalAlpha = clamp((tt - TP) / 0.1) * clamp((L(7) - tt) / 0.2); g.translate(WW / 2, HH * 0.24); g.rotate(-0.12); g.scale(sc * S, sc * S);
    g.strokeStyle = '#e8141c'; g.lineWidth = 16; g.strokeRect(-360, -95, 720, 190); g.lineWidth = 5; g.strokeRect(-336, -72, 672, 144); g.fillStyle = '#e8141c'; g.font = '150px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PANDEMIC', 0, 8); g.restore(); }); }, { look: 'geneva' });
// 7. More than 118,000 cases, in 114 countries. : the globe, numbers counting up
const count = (v0, t0, t1, fmt, y, size, col, label, ly) => (g, t) => { if (t < t0) return; const S = S2(), k = ease(clamp((t - t0) / 0.9)), a = clamp((t - t0) / 0.2); g.save(); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const s = fmt(Math.round(v0 * k)); g.font = `${size * S}px Anton`; g.lineWidth = 16 * S; g.strokeStyle = 'rgba(0,0,0,0.85)'; g.strokeText(s, WW / 2, HH * y); g.fillStyle = col; g.fillText(s, WW / 2, HH * y);
  g.font = `${60 * S}px Anton`; g.lineWidth = 12 * S; g.strokeText(label, WW / 2, HH * ly); g.fillStyle = '#ffffff'; g.fillText(label, WW / 2, HH * ly); g.restore(); };
shot(L(7), (t) => { const u = u01(t, L(7), L(8)); earth(1, lerp(3.6, 4.6, u)); globeCam(u, t, 17, 15); shadowR = 8;
  OV = both(count(118000, WT(7, 2) - 0.1, 0, n => n.toLocaleString('en-US') + (n >= 118000 ? '+' : ''), 0.13, 150, '#ff5a4a', 'CASES', 0.2), count(114, WT(7, 5) - 0.1, 0, n => String(n), 0.29, 150, '#ffd400', 'COUNTRIES', 0.36)); }, { look: 'virus' });
// 8. Almost overnight, borders began to close. : a checkpoint, the barrier comes down
const TB = WT(8, 2) - 0.1;
shot(L(8), (t) => { const u = u01(t, L(8), L(9)); BOR.arm.rotation.z = lerp(-Math.PI / 2 + 0.05, 0, ease(clamp((t - TB) / 0.9)));
  stand(guard, BD(1.3, 0, 1.4), -0.25, t, 'stern'); guard.root.updateMatrixWorld(true); if (t > TB) arm(guard, 'Right', headC(guard).addScaledVector(ROTF(guard), 0.45).add(V(0, 0.05, 0)).addScaledVector(ROTL(guard), -0.15)); maskVis(guard, true);
  lookM(BD(-1.6, 1.7, 11.5), BD(-1.2, 1.6, 10), BD(0.6, 1.7, -1), BD(0.6, 1.5, -1), u, 46, 44, t, 0.4); shadowR = 14;
  OV = cardOV('BORDERS CLOSE', TB, L(9) - 0.05, 0.15, 110, '#ffd400'); }, { look: 'market', after: () => { BOR.arm.rotation.z = 0; } });
// 9. Flights were grounded. Airports emptied. Travellers rushed to get home. : departures board, then the hall with people hurrying
const T9a = WT(9, 3) - 0.1;
const notice = { after: () => { STR.notice.visible = true; } };
shot(L(9), (t) => { const u = u01(t, L(9), T9a); STR.notice.visible = false; boardTex.redraw('intl', clamp((t - L(9) - 0.05) / 0.6));
  lookM(SD(-1.0, 1.9, 6.6), SD(-0.6, 1.85, 6.0), SD(0.2, 2.2, -3.5), SD(0.3, 2.2, -3.5), u, 48, 46, t, 0.3); shadowR = 12;
  OV = (g, tt) => { const S = S2(), a = clamp((tt - L(9)) / 0.2), pw = WW * 0.96, ph = pw * 640 / 1536, x = (WW - pw) / 2, y = HH * 0.3 + (1 - ease((tt - L(9)) / 0.25)) * 60 * S; g.save(); g.globalAlpha = 0.5 * a; g.fillStyle = '#000'; g.fillRect(0, 0, WW, HH); g.globalAlpha = a;
    g.fillStyle = '#2a2a30'; g.fillRect(x - 10 * S, y - 10 * S, pw + 20 * S, ph + 20 * S); g.drawImage(boardTex.image, x, y, pw, ph); g.restore(); cardOV('FLIGHTS GROUNDED', L(9) + 0.1, T9a, 0.2, 96, '#ff5a4a')(g, tt); }; }, { look: 'station', ...notice });
function rush(t) { WALK.slice(0, 4).forEach((w, i) => { const z = -1.6 - (i % 2) * 1.4, dir = i % 2 ? -1 : 1; walkAlong(w, [SD(-dir * 8, 0, z), SD(dir * 8, 0, z)], (t * 1.7 + i * 3.7) % 16, { k: 1.25 }); maskVis(w, true); face(w, 'worry');
  const s = SUITS[i]; s.visible = true; onBone(s, w, 'RightHand', V(0, -0.04, 0)); s.quaternion.identity(); s.rotation.y = w.root.rotation.y; }); }
shot(T9a, (t) => { const u = u01(t, T9a, L(10)); STR.notice.visible = false; boardTex.redraw('intl', 1); rush(t);
  lookM(SD(-3.5, 1.5, 4.4), SD(-2.6, 1.5, 4.0), SD(1.0, 1.4, -2.0), SD(1.6, 1.4, -2.0), u, 46, 44, t, 0.5); shadowR = 12;
  OV = both(cardOV('AIRPORTS EMPTIED', T9a + 0.05, WT(9, 4) - 0.05, 0.15, 96, '#ffffff'), cardOV('RUSHING HOME', WT(9, 4), L(10) - 0.05, 0.15, 100, '#ffd400')); }, { look: 'station', ...notice });
// 10. India suspended nearly all visas for foreign visitors. : a passport page, the stamp comes down
const TS = WT(10, 4) - 0.05;
shot(L(10), (t) => { const u = u01(t, L(10), L(11)); STR.notice.visible = false; boardTex.redraw('intl', 1); rush(t + 3);
  lookM(SD(2.5, 1.6, 4.2), SD(2.0, 1.6, 3.8), SD(-1.0, 1.4, -2.0), SD(-1.4, 1.4, -2.0), u, 46, 44, t, 0.4); shadowR = 12;
  OV = both((g, tt) => { const S = S2(), a = clamp((tt - L(10)) / 0.25), y0 = HH * 0.3 + (1 - ease((tt - L(10)) / 0.35)) * 120 * S, pw = 880 * S, ph = 600 * S, x0 = (WW - pw) / 2; g.save(); g.globalAlpha = 0.55 * a; g.fillStyle = '#000'; g.fillRect(0, 0, WW, HH); g.globalAlpha = a;
      g.fillStyle = '#1e2a4a'; g.beginPath(); g.roundRect(x0 - 18 * S, y0 - 18 * S, pw + 36 * S, ph + 36 * S, 24 * S); g.fill(); for (const [px, c] of [[x0, '#f4eedc'], [x0 + pw / 2, '#efe6d0']]) { g.fillStyle = c; g.fillRect(px, y0, pw / 2, ph); }
      g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(x0 + pw / 2 - 3 * S, y0, 6 * S, ph); g.fillStyle = '#2a3a6a'; g.font = `${58 * S}px Anton`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText('VISA', x0 + 34 * S, y0 + 82 * S);
      g.fillStyle = 'rgba(40,50,90,0.35)'; for (let i = 0; i < 7; i++) g.fillRect(x0 + 34 * S, y0 + (130 + i * 58) * S, pw / 2 - 80 * S, 6 * S); for (let i = 0; i < 5; i++) g.fillRect(x0 + pw / 2 + 34 * S, y0 + (80 + i * 58) * S, pw / 2 - 80 * S, 6 * S);
      if (tt > TS) { const k = ease((tt - TS) / 0.15), sc = 1.7 - 0.7 * k; g.save(); g.globalAlpha = a * clamp((tt - TS) / 0.08); g.translate(x0 + pw * 0.5, y0 + ph * 0.55); g.rotate(-0.16); g.scale(sc * S, sc * S); g.strokeStyle = '#d81c1c'; g.lineWidth = 12; g.strokeRect(-330, -110, 660, 220); g.fillStyle = '#d81c1c'; g.font = '96px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('VISA', 0, -42); g.fillText('SUSPENDED', 0, 52); g.restore(); }
      g.restore(); }, cardOV('INDIA', L(10) + 0.1, L(11) - 0.05, 0.14, 120, '#ffd400'), cardOV('MARCH 2020', L(10) + 0.4, L(11) - 0.05, 0.21, 70, '#ffffff')); }, { look: 'station', ...notice });
// 11. On March 12th, India confirmed its first death from the virus, in Karnataka. : a quiet ward at night, an empty bed
const darkTex = canvasTex(64, 40, (g, w, h) => { g.fillStyle = '#050607'; g.fillRect(0, 0, w, h); });
shot(L(11), (t) => { const u = u01(t, L(11), L(12)); MONS.forEach(m => (m.material.map = darkTex)); const b = BEDP(1);
  lookM(V(b.x + 0.8, 1.5, b.z + 5.2), V(b.x + 0.5, 1.3, b.z + 3.9), V(b.x, 0.9, b.z - 0.2), V(b.x, 0.85, b.z - 0.3), u, 42, 40, t, 0.15); shadowR = 8;
  OV = both(cardOV('MARCH 12, 2020', L(11) + 0.1, L(12) - 0.05, 0.13, 90, '#ffffff'), cardOV('INDIA’S FIRST COVID-19 DEATH', WT(11, 3), L(12) - 0.05, 0.19, 64, '#ffffff'), cardOV('KARNATAKA', WT(11, 12) - 0.1, L(12) - 0.05, 0.25, 70, '#ffd400')); }, { look: 'night', after: () => { MONS.forEach(m => (m.material.map = heartTex)); } });
// 12. In Italy, families stuck at home sang together from their balconies. : evening, people on the balconies singing, notes in the air
const SING = [[WALK[0], 6], [WALK[1], 7], [famA, 8], [WALK[2], 10], [WALK[3], 11], [famB, 13], [WALK[4], 14], [WALK[5], 12]];
function singers(t, n = 8) { SING.slice(0, n).forEach(([c, b], i) => { const p = ITB[b]; stand(c, p.clone().add(V((i % 2 ? 0.35 : -0.3), 0, -0.05)), 0, t, Math.sin(t * 4 + i) > 0 ? 'talk' : 'smile'); c.root.updateMatrixWorld(true);
  if (i % 3 !== 2) arm(c, i % 2 ? 'Left' : 'Right', headC(c).add(V((i % 2 ? 0.3 : -0.3) + Math.sin(t * 3 + i) * 0.12, 0.35, 0.15))); else { arm(c, 'Right', p.clone().add(V(0.2, 1.0, 0.42))); arm(c, 'Left', p.clone().add(V(-0.25, 1.0, 0.42))); } }); }
const notes = (t0, t1, heads) => (g, t) => { const S = S2(), r = rng(21); heads.forEach(([x, y], j) => { for (let i = 0; i < 3; i++) { const k = ((t - t0) * 0.35 + i / 3 + r() * 0.2) % 1, a = Math.sin(k * Math.PI) * clamp((t - t0) / 0.4) * clamp((t1 - t) / 0.3);
  const nx = x + Math.sin(k * 6 + j) * 30 * S + (r() - 0.5) * 40 * S, ny = y - 40 * S - k * 220 * S; g.save(); g.globalAlpha = a; g.fillStyle = ['#ffd400', '#ffffff', '#7fd4ff'][(i + j) % 3]; g.strokeStyle = '#141216'; g.lineWidth = 4 * S; g.translate(nx, ny); g.scale(S, S);
  g.beginPath(); g.ellipse(0, 0, 16, 12, -0.4, 0, 7); g.fill(); g.stroke(); g.fillRect(12, -52, 6, 52); g.strokeRect(12, -52, 6, 52); if ((i + j) % 2) { g.fillRect(12, -52, 26, 8); } g.restore(); } }); };
shot(L(12), (t) => { const u = u01(t, L(12), L(13)); singers(t);
  lookM(IT(-14, 1.7, 2.4), IT(-12.5, 1.9, 2.4), IT(2, 6.4, -3.2), IT(3, 5.8, -3.2), u, 50, 48, t, 0.4); shadowR = 16; camera.updateMatrixWorld(true);
  const H = SING.map(([c]) => toScr(headC(c)));
  OV = both(notes(L(12), L(13), H), cardOV('SINGING FROM BALCONIES', L(12) + 1.4, L(13) - 0.05, 0.13, 76, '#ffd400')); }, { look: 'dusk' });
// 13. Children painted rainbows, with a promise: everything will be alright. : the rainbow banner, a child waving above it
shot(L(13), (t) => { const u = u01(t, L(13), L(14)); singers(t); const p = ITB[9]; stand(kid, p.clone().add(V(-0.25, 0.28, 0)), 0, t, 'smile'); kid.root.updateMatrixWorld(true); arm(kid, 'Right', headC(kid).add(V(-0.2 + Math.sin(t * 6) * 0.08, 0.28, 0.12))); 
  stand(WALK[6], p.clone().add(V(0.45, 0, -0.1)), -0.1, t, 'smile'); WALK[6].root.updateMatrixWorld(true); arm(WALK[6], 'Left', headC(kid).add(V(0.12, 0.02, -0.05)));
  lookM(IT(-1.2, 3.4, 2.6), IT(-2.0, 4.6, 1.2), IT(-3.2, 6.6, -3.0), IT(-3.2, 6.8, -3.0), u, 46, 44, t, 0.3); shadowR = 10;
  OV = both(cardOV('ANDRÀ TUTTO BENE', WT(13, 2), L(14) - 0.05, 0.13, 96, '#ffd400'), cardOV('"EVERYTHING WILL BE ALRIGHT"', WT(13, 6) - 0.1, L(14) - 0.05, 0.2, 60, '#ffffff')); }, { look: 'dusk' });
// 14. Soon, India would find its own way to stand together, at five o'clock... : the globe turns to India, a clock at five
shot(L(NEXT), (t) => { const u = u01(t, L(NEXT), L(CTA)); earth(1, lerp(3.3, 3.8, ease(u)), 0.05); globeCam(u, t, 18, 15.5); shadowR = 8;
  OV = both(cardOV('NEXT EPISODE', L(NEXT) + 0.3, L(CTA), 0.13, 60, '#ffffff'), cardOV(NEXT_TITLE, L(NEXT) + 0.5, L(CTA), 0.19, 100, '#ffd400'), (g, tt) => { const t0 = WT(14, 11) - 0.2; if (tt < t0) return; const S = S2(), a = clamp((tt - t0) / 0.25), pop = 0.7 + 0.3 * ease((tt - t0) / 0.3); g.save(); g.globalAlpha = a; g.translate(WW / 2, HH * 0.31); g.scale(pop * S, pop * S);
    g.fillStyle = '#ffffff'; g.strokeStyle = '#141216'; g.lineWidth = 14; g.beginPath(); g.arc(0, 0, 90, 0, 7); g.fill(); g.stroke(); g.lineCap = 'round'; for (let i = 0; i < 12; i++) { const an = i / 12 * 6.283; g.lineWidth = 6; g.beginPath(); g.moveTo(Math.sin(an) * 72, -Math.cos(an) * 72); g.lineTo(Math.sin(an) * 82, -Math.cos(an) * 82); g.stroke(); }
    g.lineWidth = 12; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(5 / 12 * 6.283) * 44, -Math.cos(5 / 12 * 6.283) * 44); g.stroke(); g.lineWidth = 9; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -66); g.stroke(); g.fillStyle = '#e8141c'; g.beginPath(); g.arc(0, 0, 9, 0, 7); g.fill();
    g.font = '64px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 12; g.strokeStyle = 'rgba(0,0,0,0.85)'; g.strokeText('5 PM', 0, 140); g.fillStyle = '#ffd400'; g.fillText('5 PM', 0, 140); g.restore(); }); }, { look: 'virus' });
}
//__EP4__
// end card (every episode): like + subscribe over the dimmed virus scene, then fade
shot(L(CTA), (t) => { const u = u01(t, L(CTA), DUR); virusTick(t); lookM(V(VOID.x + 3, VOID.y + 1.0, VOID.z + 13), V(VOID.x + 3.5, VOID.y + 1.2, VOID.z + 15), V(VOID.x, VOID.y, VOID.z), V(VOID.x, VOID.y, VOID.z), u, 40, 40, t, 0.2); shadowR = 12; U.uFade.value = clamp((t - (DUR - 0.5)) / 0.45);
  OV = (g, tt) => { const S = S2(), k = ease((tt - L(CTA)) / 0.35); g.save(); g.globalAlpha = 0.7 * k; g.fillStyle = '#05070f'; g.fillRect(0, 0, WW, HH); g.restore();
    const pop = (d) => 0.6 + 0.4 * ease((tt - L(CTA) - d) / 0.3) + 0.06 * Math.sin(clamp((tt - L(CTA) - d - 0.3) / 0.4) * Math.PI);
    // thumbs-up
    g.save(); g.globalAlpha = clamp((tt - L(CTA)) / 0.25); g.translate(WW * 0.5, HH * 0.3); g.scale(pop(0) * S, pop(0) * S); g.fillStyle = '#ffffff'; g.strokeStyle = '#141216'; g.lineWidth = 14; g.lineJoin = 'round';
    g.beginPath(); g.roundRect(-150, -20, 60, 170, 14); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-70, -10); g.lineTo(-10, -100); g.quadraticCurveTo(10, -160, 40, -140); g.quadraticCurveTo(60, -120, 40, -40); g.lineTo(130, -40); g.quadraticCurveTo(170, -36, 160, 0); g.lineTo(140, 120); g.quadraticCurveTo(130, 150, 90, 150); g.lineTo(-70, 150); g.closePath(); g.fill(); g.stroke(); g.restore();
    // subscribe button + bell
    const a2 = clamp((tt - L(CTA) - 0.6) / 0.25); g.save(); g.globalAlpha = a2; g.translate(WW * 0.5, HH * 0.47); g.scale(pop(0.6) * S, pop(0.6) * S);
    g.fillStyle = '#e8141c'; g.strokeStyle = '#141216'; g.lineWidth = 10; g.beginPath(); g.roundRect(-300, -75, 600, 150, 30); g.fill(); g.stroke(); g.fillStyle = '#ffffff'; g.font = '84px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SUBSCRIBE', 0, 6);
    g.translate(370, 0); g.rotate(Math.sin(tt * 14) * 0.25 * clamp(1 - (tt - L(CTA) - 1.2) / 1.2)); g.fillStyle = '#ffd400'; g.beginPath(); g.moveTo(-45, 35); g.quadraticCurveTo(-40, -55, 0, -58); g.quadraticCurveTo(40, -55, 45, 35); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.arc(0, 48, 14, 0, 7); g.fill(); g.stroke(); g.restore();
    const a3 = clamp((tt - L(CTA) - 1.1) / 0.25); g.save(); g.globalAlpha = a3; g.font = `${78 * S}px Anton`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 14 * S; g.strokeStyle = 'rgba(0,0,0,0.85)';
    g.strokeText(`FOR PART ${+EP + 1}`, WW / 2, HH * 0.6); g.fillStyle = '#ffd400'; g.fillText(`FOR PART ${+EP + 1}`, WW / 2, HH * 0.6); g.restore(); }; }, { look: 'virus' });

// ---------- TEST shots (?cam=...) ----------
if (Q.has('cam')) { SHOTS.length = 0; const k = Q.get('cam');
  shot(0, (t) => {
    if (k === 'cast') { const P = WD(0, 0, 1.5); [doc, nurse, zhang, li, cop, offi, whoW, pats[0]].forEach((c, i) => { stand(c, P.clone().add(V(-3.5 + i * 1.0, 0, 0)), 0, t, 'calm'); }); look(WD(0, 1.3, 7.5), WD(0, 0.9, 1.5), 40); }
    if (k === 'city') look(V(-30, 6.5, 15), V(6, 3.2, -2), 42);
    if (k === 'mkt' && EP === '01') { marketPeople(1); look(MD(-4, 4.2, 15), MD(0, 3.6, -3), 44); }
  }, { look: Q.get('lk') || 'ward' });
}

SHOTS.sort((a, b) => a.t0 - b.t0);
// ---------- frame ----------
const out2 = document.createElement('canvas'); out2.width = WW; out2.height = HH; const og = out2.getContext('2d');
let lastAfter = null;
function renderShot(S, t) { if (lastAfter) { lastAfter(); lastAfter = null; } resetScene(); setLook(S.look); S.fn(t); lastAfter = S.after || null; ALL.forEach(c => { if (c.root.visible) SR.updateLimbs(c); });
  const f = focus.clone(); key.target.position.copy(f); key.position.copy(f).addScaledVector(KEYDIR, 80); const sc = key.shadow.camera; sc.left = sc.bottom = -shadowR; sc.right = sc.top = shadowR; sc.near = 1; sc.far = 220; sc.updateProjectionMatrix();
  sky.position.copy(camera.position); STARS.position.copy(camera.position);
  SR.RIM.dir.value.copy(KEYDIR).transformDirection(camera.matrixWorldInverse);
  post.bokeh.enabled = false;
  U.uTime.value = t; post.render(); }
function frame(t) { let i = 0; for (let k = 0; k < SHOTS.length; k++) if (t >= SHOTS[k].t0) i = k; const S = SHOTS[i];
  og.clearRect(0, 0, WW, HH); renderShot(S, t); og.drawImage(canvas, 0, 0); if (OV) OV(og, t);
  return out2.toDataURL('image/jpeg', 0.96); }
window.__SR = SR; window.__cam = camera; window.__T = THREE; window.__scene = scene; window.SHOTT = SHOTS.map(s => s.t0); window.DUR = Math.min(DUR, +(Q.get('dur') || 1e9)); window.frame = frame; window.FL = FL; window.ready = true;
