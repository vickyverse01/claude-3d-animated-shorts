// detail-test.html — before/after check for the detail kit (2026-12-01). ?detail=0 builds a scene the way films did before
// (flat colours, a few props, cap hair, no sharpen); ?detail=1 builds the same scene with detail.js. ?cam=wide|two|street.
//   PAGE=detail-test.html XQ="&detail=1&cam=wide" node render.cjs out/dt/x.mp4 1080 1920 30 1
import * as THREE from 'three';
import { makeStickRig } from './stickrig.js';
import { makePost } from './post.js';
import { makeDetail } from './detail.js';
import * as CAMK from './camera.js';

const Q = new URLSearchParams(location.search);
const WW = +(Q.get('w') || 540), HH = +(Q.get('h') || 960), DET = Q.get('detail') !== '0', CAM = Q.get('cam') || 'wide';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
for (const [fam, url] of [['Anton', './film/Anton.ttf'], ['InterB', './film/Inter-Black.otf']]) { const f = new FontFace(fam, `url(${url})`); await f.load(); document.fonts.add(f); }

const canvas = document.createElement('canvas'); canvas.width = WW; canvas.height = HH; document.body.appendChild(canvas);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setSize(WW, HH, false); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(40, WW / HH, 0.03, 3000);
const street = CAM === 'street', hero = CAM === 'hero';
scene.fog = new THREE.Fog(street ? '#0b1326' : '#20242c', street ? 25 : 30, street ? 160 : 200);
scene.background = new THREE.Color(street ? '#0d1530' : '#101318');
const hemi = new THREE.HemisphereLight(street ? '#5d74b8' : '#b8b0a0', street ? '#1b1a22' : '#2a2420', street ? 1.1 : 0.95); scene.add(hemi);
const key = new THREE.DirectionalLight(street ? '#a9bfff' : '#ffe2c0', street ? 1.0 : 0.6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03; scene.add(key, key.target);
const SR = await makeStickRig(scene, './assets/rigs/Xbot.glb'); SR.setInkRes(WW, HH); SR.setInk('#141216'); SR.setFaceRes(2048);
const post = makePost({ renderer, scene, camera, W: WW, H: HH }); const U = post.grade.uniforms;
post.bloomPass.threshold = 0.95; post.bloomPass.strength = 0.45; post.bloomPass.radius = 0.7;
const LK = street ? { exp: 1.4, sat: 1.17, warm: 0.05, teal: 0.19, con: 1.07, vig: 0.75, mul: [0.97, 1.0, 1.07] } : { exp: 1.35, sat: 1.12, warm: 0.12, teal: 0.10, con: 1.09, vig: 0.75, mul: [1.02, 1.0, 0.96] };
renderer.toneMappingExposure = LK.exp; U.uSat.value = LK.sat; U.uWarm.value = LK.warm; U.uTeal.value = LK.teal; U.uCon.value = LK.con; U.uVig.value = LK.vig; U.uMul.value.set(...LK.mul);
const D = makeDetail({ scene, renderer, SR, seed: 7 });
if (DET) D.hq({ key, post });

// ---------- faces (the deadpan set from the films) ----------
const IK = '#17141a', WH = '#fbf7ef', EX = 82;
const lidEyes = g => { for (const sd of [-1, 1]) { g.save(); g.beginPath(); g.rect(sd * EX - 60, -78, 120, 120); g.clip(); g.fillStyle = IK; g.beginPath(); g.ellipse(sd * EX + 3, -70, 27, 32, 0, 0, 7); g.fill(); g.restore(); g.strokeStyle = IK; g.lineWidth = 14; g.beginPath(); g.moveTo(sd * EX - 36, -78); g.quadraticCurveTo(sd * EX, -84, sd * EX + 38, -76); g.stroke(); } };
const mFrownS = g => { g.strokeStyle = IK; g.lineWidth = 15; g.beginPath(); g.moveTo(-22, 100); g.quadraticCurveTo(2, 84, 26, 102); g.stroke(); };
const mSoftOpen = g => { g.fillStyle = '#5c1212'; g.strokeStyle = IK; g.lineWidth = 12; g.beginPath(); g.moveTo(-28, 92); g.quadraticCurveTo(0, 88, 28, 92); g.quadraticCurveTo(0, 132, -28, 92); g.fill(); g.stroke(); };
const brows = g => { g.strokeStyle = IK; g.lineWidth = 16; g.lineCap = 'round'; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * (EX - 40), -112); g.quadraticCurveTo(sd * EX, -124, sd * (EX + 42), -110); g.stroke(); } };
const big = f => g => { g.translate(0, -24); g.scale(1.42, 1.22); f(g); };
const calm = SR.faceTex(big(g => { lidEyes(g); mFrownS(g); }), false, true), talk = SR.faceTex(big(g => { lidEyes(g); brows(g); mSoftOpen(g); }), false, true);

// ---------- cast ----------
const base = { headCol: '#ffffff', headR: 0.3, bodyW: 0.82, headInk: 0.004, headInkClean: true, inkPx: 4.5, headLift: 0.78, headFwd: 0.55, flatHead: true, bodyInk: 0.02, headShape: 'rround', roundBottom: true, head: 'ball', face: () => {}, rick: true, armCol: '#17151a', legCol: '#17151a', shoeCol: '#141216', flatCloth: true, noodle: true, mitten: false, limbK: 0.5 };
const det = SR.build({ ...base, jacket: '#6a5a44', jacket2: '#54473a', style: 'tunic', civil: true, details: ['collar', 'tie', 'buttons'], collarCol: '#f2efe6', tieCol: '#7a1e22', btn: '#2a2a2a' });
const cli = SR.build({ ...base, bodyW: 0.76, jacket: '#2e6a8e', jacket2: '#245a74', style: 'tunic', civil: true, details: ['collar', 'belt'], collarCol: '#f4f0e6', beltCol: '#1d3e52' });
for (const c of [det, cli]) { c.root.scale.setScalar(0.8); c.root.rotation.order = 'YXZ'; c.faceMesh.material.map = calm; }
cli.root.scale.setScalar(0.74);
const capHair = (c, colr, o = {}) => { const r = 0.3, m = SR.toon(colr, { rim: 0.35, kick: 0.15 }); const cap = new THREE.Mesh(new THREE.SphereGeometry(r * 1.05, 40, 20, 0, Math.PI * 2, 0, o.theta || 1.35), m); cap.rotation.x = -(o.tilt ?? 0.55); cap.scale.set(1.04, 1, 1); c.head.add(cap);
  const h = new THREE.Mesh(cap.geometry, new THREE.MeshBasicMaterial({ color: '#141216', side: THREE.BackSide })); h.scale.setScalar(1.03); cap.add(h); if (o.bun) { const b = new THREE.Mesh(new THREE.SphereGeometry(r * 0.36, 24, 16), m); b.position.set(0, r * 0.25, -r * 1.05); c.head.add(b); } };
if (DET) { D.dressChar(det, { hair: { style: 'side', col: '#2a1d16' }, lapels: true, pocket: 'pen', watch: true, cuffs: true, badge: 'DET. 47' });
  D.dressChar(cli, { hair: { style: 'long', col: '#6b3a22' }, pocket: true, hanky: '#f4c0c8', scarf: '#c4402a', buttons2: '#f2e6c0' }); }
else { capHair(det, '#2a1d16', { theta: 1.3, tilt: 0.5 }); capHair(cli, '#6b3a22', { theta: 1.5, tilt: 0.4, bun: true }); }

const FWD = c => V(0, 0, 1).applyQuaternion(c.root.quaternion).normalize();
function place(c, P, ry) { c.root.position.copy(P); c.root.rotation.set(0, ry, 0); c.root.updateMatrixWorld(true); }
function idle(c, t, ph = 0) { SR.clipAt(c, 'idle', t + ph); const f = FWD(c); SR.rotWorld(c.bone('LeftArm'), f, 0.5); SR.rotWorld(c.bone('RightArm'), f, -0.5); c.root.updateMatrixWorld(true); }

// ---------- sets ----------
const std = (c, r = 0.85) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
function box(w, h, d, m, x, y, z, p = scene) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; p.add(b); return b; }
let DUST = null;
if (!street) {
  if (DET) { const R = D.room({ w: 7, d: 5.5, h: 3.2, wall: 'wallpaper', wallCol: '#4f6a5e', wainscot: '#5a3a24', floor: 'wood', floorCol: '#7a4a2a', trim: '#e8e0cc', lights: [[0.4, -0.6]], lightPower: 7, lampShade: '#2f4a3a',
      windows: [{ x: 1.3, y: 1.75, w: 1.4, h: 1.5, view: 'citynight', blinds: 0.4, light: 6 }], door: { x: -3.48, z: -0.6 } });
    const g = R.g, bk = R.back;
    D.bookshelf(g, -2.55, bk + 0.2, 0, { w: 1.3, h: 2.2 }); D.cabinet(g, 3.05, bk + 0.32, 0); D.desk(g, 0.3, -1.2, 0, { w: 1.7, mug: '#c4402a' }); D.phone(g, 0.85, 0.785, -1.25, -0.3);
    D.plant(g, -1.65, bk + 0.35, 1.25); D.plant(g, 3.2, 1.0, 0.9, { pot: '#3a4a5a' }); D.lamp(g, 2.9, -0.4, { kind: 'floor', shade: '#e8d8b0', power: 4 });
    D.frame(g, -0.55, 2.0, bk + 0.03, 0, { art: 'landscape', w: 0.7, h: 0.5 }); D.frame(g, 3.45, 1.9, -0.3, -Math.PI / 2, { art: 'portrait', w: 0.4, h: 0.52 }); D.clock(g, -1.35, 2.35, bk + 0.03, 0, { h: 2, m: 47 });
    D.board(g, -3.47, 1.6, -1.9, Math.PI / 2, { w: 1.0, h: 0.7 }); D.poster(g, 3.47, 1.55, 1.2, -Math.PI / 2, { title: 'MISSING', sub: 'REWARD $500', c1: '#f4ead2', c2: '#2a2a2a', w: 0.45, h: 0.62 });
    D.coatRack(g, -2.9, 1.1); D.rug(g, 0.3, 0.6, 2.6, 1.8, { c1: '#7a2a2a', c2: '#e0c890' }); D.bin(g, 1.35, -1.55); D.boxes(g, -3.05, bk + 1.15, 0.3, { n: 2 }); D.radiator(g, 1.3, bk + 0.1, 0); D.extinguisher(g, 3.45, 0.55, 2.0, -Math.PI / 2);
    D.chairBack = box(0.5, 0.9, 0.08, std('#3a2a1e', 0.6), 0.3, 0.95, -1.95);
    DUST = D.dust(scene, 0.5, 1.6, -0.8, 5, 2.6, 3.5, 500); D.shaft(scene, V(1.3, 2.4, -2.7), V(0.6, 0, -0.2), 1.3, { col: '#9fb4ff', k: 0.12 });
  } else {   // the old way: flat-colour walls, plain floor, a desk, one poster, one board
    box(7, 0.05, 5.5, std('#7a4a2a', 0.7), 0, -0.025, 0); box(7, 3.2, 0.1, std('#4f6a5e'), 0, 1.6, -2.75); box(0.1, 3.2, 5.5, std('#4f6a5e'), -3.5, 1.6, 0); box(0.1, 3.2, 5.5, std('#4f6a5e'), 3.5, 1.6, 0); box(7, 0.1, 5.5, std('#e8e2d2'), 0, 3.2, 0);
    box(1.7, 0.05, 0.75, std('#6b4428', 0.6), 0.3, 0.76, -1.2); box(0.4, 0.73, 0.7, std('#5a3a22', 0.6), -0.35, 0.37, -1.2); box(0.4, 0.73, 0.7, std('#5a3a22', 0.6), 0.95, 0.37, -1.2);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.5), new THREE.MeshBasicMaterial({ color: '#2a3a6a' })); win.position.set(1.3, 1.75, -2.69); scene.add(win);
    box(1.0, 0.7, 0.03, std('#b8864a'), -3.43, 1.6, -1.9).rotation.y = Math.PI / 2; box(0.45, 0.62, 0.01, std('#f4ead2'), 3.44, 1.55, 1.2).rotation.y = -Math.PI / 2;
    const L = new THREE.PointLight('#ffeacc', 10, 10, 1.4); L.position.set(0.4, 2.7, -0.6); scene.add(L); }
} else {
  if (DET) { D.street(scene, 0, 0, 80, { w: 8 }); const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), D.surf('grass', '#3a5a2a', 40, 40)); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; scene.add(ground);
    const sg = ['DINER', 'BOOKS', 'HOTEL', 'PHARMACY', 'BAKERY', 'RADIO']; const cols = ['#8a4a3a', '#6a5a4a', '#9a6a4a', '#5a4a5a', '#7a3a2a', '#8a6a5a'];
    for (let i = 0; i < 6; i++) D.building(scene, -15 + i * 6.2, -12, 0, { w: 6, h: 10 + (i % 3) * 3, floors: 3 + (i % 3), night: true, sign: sg[i], col: cols[i], awningCol: ['#b3202a', '#2f5a3a', '#1f3a5a'][i % 3] });
    for (let i = 0; i < 5; i++) D.building(scene, -13 + i * 6.5, 12, Math.PI, { w: 6, h: 9 + (i % 2) * 4, floors: 3 + (i % 2), night: true, col: cols[5 - i] });
    for (const x of [-12, 1.6, 12]) D.streetLamp(scene, x, -5.6, { ry: -Math.PI / 2, power: 45 }); for (const x of [-6, 6]) D.streetLamp(scene, x, 5.6, { ry: Math.PI / 2, power: 45 });
    D.car(scene, -4, -3.0, 0, { col: '#a8302a' }); D.car(scene, 7, 2.8, Math.PI, { col: '#e8d8a8', lights: true }); D.hydrant(scene, 2.4, -5.3); D.bench(scene, -8, -6.6, 0); D.trashCan(scene, 4.2, -5.4);
    for (const x of [-15, -3, 9]) { D.tree(scene, x, -6.4, 4.2); } D.bush(scene, -1, -6.6, 0.9); D.bush(scene, 5.5, -6.6, 0.8); D.poster(scene, -2.5, 1.6, -8.94, 0, { title: 'JAZZ', w: 0.7, h: 1.0 });
    D.skyline(scene, 0, 0, 120, { night: true, n: 36, a0: -Math.PI, arc: Math.PI }); D.powerLine(scene, -20, -7.5, 20, -7.5, { h: 8 });
    DUST = D.dust(scene, 0, 2.2, -3, 14, 4, 6, 600, { col: '#ffe0b0', size: 0.02, opacity: 0.4 });
  } else { box(80, 0.05, 8, std('#3a3b3e'), 0, -0.025, 0); box(80, 0.15, 3, std('#a8a49a'), 0, 0.07, -5.5); box(80, 0.15, 3, std('#a8a49a'), 0, 0.07, 5.5);
    for (let i = 0; i < 6; i++) box(6, 10 + (i % 3) * 3, 6, std(['#8a4a3a', '#6a5a4a', '#9a6a4a'][i % 3]), -15 + i * 6.2, (10 + (i % 3) * 3) / 2, -12);
    for (let i = 0; i < 5; i++) box(6, 10, 6, std('#5a4a5a'), -13 + i * 6.5, 5, 12);
    box(0.12, 4.2, 0.12, std('#2a2c30'), 0, 2.1, -5.6); const L = new THREE.SpotLight('#ffcf8a', 45, 14, 0.9, 0.6, 1.3); L.position.set(0, 4, -5); L.target.position.set(0, 0, -5); scene.add(L, L.target); box(4.2, 1.1, 1.75, std('#a8302a', 0.3), -4, 0.6, -3.0); }
}

// ---------- shots ----------
function frame(t) {
  if (!street) { place(det, V(0.3, 0, -1.75), 0); place(cli, V(-0.25, 0, 0.15), Math.PI - 0.3); }
  else { place(det, V(-1.2, 0.15, -5.2), 0.5); place(cli, V(0.0, 0.15, -4.7), -0.6); }
  idle(det, t); idle(cli, t, 1.3); det.faceMesh.material.map = t % 2 < 1 ? talk : calm; SR.updateLimbs(det); SR.updateLimbs(cli);
  const sh = {
    wide: [V(2.4, 2.4, 3.9), V(-0.2, 1.15, -1.2), 46],
    two: [V(1.1, 1.25, 1.75), V(0.05, 0.85, -0.8), 40],
    street: [V(3.2, 1.7, 1.5), V(-0.8, 1.4, -6.5), 50],
    hero: [V(0.6, 1.25, -0.6), V(0.3, 1.15, -1.75), 40],
  }[CAM];
  let f = sh[1];
  if (DET) {   // camera.js: fit the cast head to toe with room around them, keep props out of the lens, ease the move
    const o = { wide: { size: 'wide', dir: 0.3, height: 1.6, maxFov: 58, bounds: new THREE.Box3(V(-2.9, 0.3, -2.3), V(2.9, 2.9, 2.75)) }, two: { size: 'full', dir: 0.45, height: 1.0 }, hero: { size: 'medium', dir: 0.35, height: 0.95, subj: [det], bounds: new THREE.Box3(V(-2.9, 0.3, -2.3), V(2.9, 2.9, 2.75)) }, street: { size: 'wide', dir: 0.55, height: 2.4, lookK: 1.1, minDist: 8.5 } }[CAM];
    const SB = o.subj || [det, cli], A = CAMK.clear(scene, CAMK.frame(camera, SB, { ...o, fov: 40 }), SB), B = CAMK.clear(scene, CAMK.frame(camera, SB, { ...o, fov: 38, dir: o.dir - 0.12 }), SB);
    const s2 = CAMK.move(t, 0, 4, A, B); CAMK.apply(camera, s2, 0.02, t); f = s2.target; }
  else { camera.position.copy(sh[0]).add(V(Math.sin(t * 0.5) * 0.05, 0, 0)); camera.fov = sh[2]; camera.updateProjectionMatrix(); camera.lookAt(sh[1]); } key.target.position.copy(f); key.position.copy(f).add(V(-0.35, 0.8, -0.5).normalize().multiplyScalar(40)); const sc = key.shadow.camera; const R = street ? 18 : 6; sc.left = sc.bottom = -R; sc.right = sc.top = R; sc.near = 1; sc.far = 100; sc.updateProjectionMatrix();
  if (DUST) DUST.update(t);
  U.uTime.value = t; post.render(); return canvas.toDataURL('image/jpeg', 0.97); }
window.DUR = 4; window.frame = frame; window.ready = true;
