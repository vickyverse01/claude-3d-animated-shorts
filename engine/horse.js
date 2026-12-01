// horse.js — a cartoon horse rig in the house style (2026-12-01, "The Cowboy and the Wild Horse"). Built from primitives with the same
// toon shading, rim lights and ink hulls as the people, so a horse can be a lead character (the skill's rig is humans only).
//   const H = makeHorse({ SR, col: '#26242c' });  scene.add(H.root);
//   H.pose(t, { gait: 'stand'|'walk'|'trot'|'gallop', phase, rear, buck, lie, neck, head, yaw, eye: 'calm'|'fear'|'soft'|'closed', ears, tail, saddle });
//   H.seat() → { pos, quat } for a rider; H.muzzle() / H.chin() world points (halter rope, nuzzles).
// Local frame: faces +z, hooves on y = 0. Legs are planar two-bone IK (front knees point forward, hind hocks point back).
import * as THREE from 'three';

export function makeHorse({ SR, col = '#2a2830', mane = '#121116', hoof = '#3b3532', ink = '#141216', scale = 0.85, burns = false, seed = 3 } = {}) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  let S = seed; const rnd = () => (S = (S * 16807) % 2147483647) / 2147483647;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
  const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  // coat: short hair strokes with a blue-grey sheen; optional rope burns (pink welts crossing the barrel and neck)
  const coatTex = (withBurns) => tex(1024, 512, (g, W, H) => { g.fillStyle = col; g.fillRect(0, 0, W, H);
    // 2026-12-01 "add more details to the horse": topline sheen, darker belly, soft dapples and muscle highlights before the hair strokes
    const sh = g.createLinearGradient(0, 0, 0, H); sh.addColorStop(0, 'rgba(160,175,215,0.20)'); sh.addColorStop(0.3, 'rgba(120,135,175,0.08)'); sh.addColorStop(0.62, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.35)'); g.fillStyle = sh; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) { const x = rnd() * W, y = H * (0.15 + rnd() * 0.4), r = 14 + rnd() * 26, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(150,165,205,0.10)'); gr.addColorStop(1, 'rgba(150,165,205,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    for (let i = 0; i < 10; i++) { const x = rnd() * W, y = H * (0.25 + rnd() * 0.3); g.strokeStyle = 'rgba(170,185,225,0.10)'; g.lineWidth = 10 + rnd() * 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 40, y + 50, x + 10, y + 120); g.stroke(); }
    g.lineWidth = 1.5; for (let i = 0; i < 5200; i++) { const x = rnd() * W, y = rnd() * H; g.strokeStyle = rnd() < 0.55 ? 'rgba(0,0,0,0.28)' : 'rgba(150,165,200,0.16)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 2 + rnd() * 3, y + 6 + rnd() * 6); g.stroke(); }
    if (withBurns) { g.lineCap = 'round'; for (let i = 0; i < 9; i++) { const y0 = 60 + rnd() * 380, x0 = rnd() * W; g.strokeStyle = 'rgba(105,58,58,0.55)'; g.lineWidth = 6 + rnd() * 4; g.beginPath(); g.moveTo(x0, y0);
      g.bezierCurveTo(x0 + 80, y0 + rnd() * 80 - 40, x0 + 180, y0 + rnd() * 100 - 50, x0 + 280 + rnd() * 120, y0 + rnd() * 60 - 30); g.stroke(); g.strokeStyle = 'rgba(150,95,90,0.4)'; g.lineWidth = 2; g.stroke(); } } });
  const hairTex = tex(512, 512, (g, W, H) => { g.fillStyle = mane; g.fillRect(0, 0, W, H); g.lineWidth = 2; for (let i = 0; i < 900; i++) { const x = rnd() * W; g.strokeStyle = rnd() < 0.5 ? 'rgba(0,0,0,0.4)' : 'rgba(140,150,190,0.22)'; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 10, H * 0.3, x - 10, H * 0.7, x + 6, H); g.stroke(); } });
  const T0 = coatTex(false), TB = coatTex(true);
  const coatM = SR.toon('#ffffff', { rim: 0.28, kick: 0.0, map: burns ? TB : T0 }), maneM = SR.toon('#ffffff', { rim: 0.4, kick: 0.0, map: hairTex });
  const hoofM = SR.toon(hoof, { rim: 0.5 }), inkM = new THREE.MeshBasicMaterial({ color: ink, side: THREE.BackSide });
  const darkM = new THREE.MeshBasicMaterial({ color: '#0a090c' });
  function part(geo, m, parent, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, inkK = 1.035) {
    const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.rotation.set(rx, ry, rz); me.scale.set(sx, sy, sz); me.castShadow = true; me.receiveShadow = true; parent.add(me);
    if (inkK) { const h = new THREE.Mesh(geo, inkM); h.scale.setScalar(inkK); me.add(h); } return me; }
  const sph = (r, a = 28, b = 18) => new THREE.SphereGeometry(r, a, b), cyl = (r1, r2, h, n = 18) => new THREE.CylinderGeometry(r1, r2, h, n);

  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); root.scale.setScalar(scale); root.rotation.order = 'YXZ';
  const BODY_Y = 1.13;
  // barrel, chest, rump, withers, belly
  part(sph(0.37, 36, 22), coatM, body, 0, 0, 0, 0, 0, 0, 0.95, 1, 2.0);
  part(sph(0.36), coatM, body, 0, 0.03, 0.52, 0, 0, 0, 1.0, 1.08, 1.05);
  part(sph(0.38), coatM, body, 0, 0.07, -0.55, 0, 0, 0, 1.04, 1.0, 1.05);
  part(sph(0.2), coatM, body, 0, 0.3, 0.4, 0, 0, 0, 0.7, 0.55, 1.3);
  // legs: hip group → upper → knee group → lower → hoof group
  const LEGS = {};
  for (const [k, x, y, z, front] of [['FL', 0.17, -0.17, 0.56, true], ['FR', -0.17, -0.17, 0.56, true], ['HL', 0.19, -0.1, -0.6, false], ['HR', -0.19, -0.1, -0.6, false]]) {
    const hip = new THREE.Group(); hip.position.set(x, y, z); body.add(hip); const a = front ? 0.44 : 0.47, b = 0.4;
    if (front) { part(sph(0.12), coatM, hip, 0, -0.06, 0, 0, 0, 0, 0.8, 1.4, 1.0); part(cyl(0.07, 0.095, a), coatM, hip, 0, -a / 2, 0); }
    else { part(sph(0.17), coatM, hip, 0, -0.1, 0.02, 0, 0, 0, 0.75, 1.45, 1.15); part(cyl(0.07, 0.11, a), coatM, hip, 0, -a / 2, 0); }
    const knee = new THREE.Group(); knee.position.y = -a; hip.add(knee); part(sph(0.062), coatM, knee); part(cyl(0.043, 0.052, b), coatM, knee, 0, -b / 2, 0);
    const foot = new THREE.Group(); foot.position.y = -b; knee.add(foot); part(sph(0.056), coatM, foot); part(cyl(0.058, 0.074, 0.09, 16), hoofM, foot, 0, -0.06, 0.008);
    LEGS[k] = { hip, knee, foot, a, b, front, x, y, z, side: x > 0 ? 1 : -1 }; }
  // neck, head, ears, eyes, mane, forelock
  const neck = new THREE.Group(); neck.position.set(0, 0.2, 0.66); body.add(neck);
  part(cyl(0.135, 0.24, 0.84, 24), coatM, neck, 0, 0.38, 0);
  part(sph(0.2), coatM, neck, 0, 0.02, 0.02, 0, 0, 0, 1.0, 1.0, 1.15);
  const head = new THREE.Group(); head.position.set(0, 0.8, 0.02); neck.add(head);
  part(sph(0.16), coatM, head, 0, 0.02, 0.0, 0, 0, 0, 0.92, 1.0, 1.1);
  part(sph(0.13), coatM, head, 0, -0.07, 0.04, 0, 0, 0, 0.95, 0.9, 1.0);
  part(cyl(0.095, 0.13, 0.42, 20), coatM, head, 0, -0.005, 0.25, Math.PI / 2, 0, 0);
  part(sph(0.112), coatM, head, 0, -0.015, 0.46, 0, 0, 0, 1.0, 0.92, 1.12);
  for (const sd of [-1, 1]) { const n = new THREE.Mesh(sph(0.026, 12, 8), darkM); n.position.set(sd * 0.055, 0.005, 0.565); n.scale.set(0.7, 1.2, 0.5); head.add(n); }
  { const m = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.008, 6, 20, Math.PI), darkM); m.position.set(0, -0.06, 0.53); m.rotation.set(Math.PI / 2 + 0.3, 0, Math.PI); m.scale.set(0.8, 1, 1); head.add(m); }
  const EARS = []; for (const sd of [-1, 1]) { const e = new THREE.Group(); e.position.set(sd * 0.075, 0.15, -0.05); head.add(e); part(new THREE.ConeGeometry(0.048, 0.18, 10), coatM, e, 0, 0.08, 0, 0, 0, 0, 0.8, 1, 0.55); EARS.push(e); }
  // eyes: canvas decals in the house style (ink outline, dark eye, highlight); moods swap the texture
  const IK = '#17141a';
  const eyeTex = (draw) => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.translate(128, 128); draw(g); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const EYE = {
    calm: eyeTex(g => { g.fillStyle = '#f4efe6'; g.strokeStyle = IK; g.lineWidth = 12; g.beginPath(); g.ellipse(0, 6, 70, 52, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#100e12'; g.beginPath(); g.ellipse(4, 10, 50, 44, 0, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(22, -6, 11, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.rect(-90, -80, 180, 70); g.fill(); g.strokeStyle = IK; g.lineWidth = 16; g.beginPath(); g.moveTo(-76, -6); g.quadraticCurveTo(0, -18, 78, -4); g.stroke(); }),
    soft: eyeTex(g => { g.fillStyle = '#f4efe6'; g.strokeStyle = IK; g.lineWidth = 12; g.beginPath(); g.ellipse(0, 10, 66, 46, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#100e12'; g.beginPath(); g.ellipse(4, 16, 48, 40, 0, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(20, 8, 12, 0, 7); g.fill(); g.beginPath(); g.arc(-8, 30, 5, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.rect(-90, -80, 180, 84); g.fill(); g.strokeStyle = IK; g.lineWidth = 16; g.beginPath(); g.moveTo(-72, 6); g.quadraticCurveTo(0, 16, 74, 4); g.stroke(); }),
    fear: eyeTex(g => { g.fillStyle = '#fbf7ef'; g.strokeStyle = IK; g.lineWidth = 12; g.beginPath(); g.ellipse(0, 0, 76, 70, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#100e12'; g.beginPath(); g.arc(22, 4, 26, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(30, -4, 7, 0, 7); g.fill(); g.strokeStyle = IK; g.lineWidth = 14; g.lineCap = 'round'; g.beginPath(); g.moveTo(-60, -100); g.quadraticCurveTo(0, -122, 66, -96); g.stroke(); }),
    closed: eyeTex(g => { g.strokeStyle = IK; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); g.moveTo(-64, 0); g.quadraticCurveTo(0, 34, 66, 0); g.stroke(); g.lineWidth = 8; for (const x of [-40, 0, 40]) { g.beginPath(); g.moveTo(x, 18); g.lineTo(x * 1.2, 40); g.stroke(); } }),
  };
  const EYES = []; for (const sd of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.12), new THREE.MeshBasicMaterial({ map: EYE.calm, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
    m.position.set(sd * 0.148, 0.06, 0.07); m.rotation.set(0, sd * (Math.PI / 2 - 0.25), 0); m.renderOrder = 3; head.add(m); EYES.push(m); }
  // mane: a crest along the top of the neck plus hanging locks (one side), forelock between the ears
  const MANE = []; for (let i = 0; i < 11; i++) { const u = i / 10, y = 0.06 + u * 0.78, r = lerp(0.24, 0.135, (y - 0.0) / 0.84);
    const lock = new THREE.Group(); lock.position.set(0.02, y, -r * 0.92); neck.add(lock); part(new THREE.CapsuleGeometry(0.045, 0.12 + (1 - u) * 0.06, 4, 10), maneM, lock, 0.05, -0.07, -0.01, 0.3, 0, 0.55, 1, 1, 0.7, 1.05); MANE.push(lock); }
  part(new THREE.BoxGeometry(0.06, 0.84, 0.08), maneM, neck, 0, 0.42, -0.2, 0.0, 0, 0, 1, 1, 1, 1.06).rotation.x = -0.0;
  { const fl = new THREE.Group(); fl.position.set(0, 0.16, 0.02); head.add(fl); part(new THREE.CapsuleGeometry(0.04, 0.1, 4, 10), maneM, fl, 0.01, 0.0, 0.07, 1.2, 0, 0.2, 1, 1, 0.6, 1.05); }
  // tail: four segments, the hair flares toward the end
  const TAIL = []; { let p = body; for (let i = 0; i < 4; i++) { const g = new THREE.Group(); g.position.copy(i ? V(0, -0.2, 0) : V(0, 0.27, -0.9)); p.add(g); const r = 0.05 + i * 0.022; part(new THREE.CapsuleGeometry(r, 0.14, 4, 12), i ? maneM : coatM, g, 0, -0.1, 0, 0, 0, 0, 1, 1, 0.8, 1.05); TAIL.push(g); p = g; } }
  // tack: saddle blanket, saddle with horn and cantle, stirrups (hidden unless pose.saddle); bridle straps
  const TACK = new THREE.Group(); body.add(TACK);
  { const blanket = part(new THREE.CylinderGeometry(0.4, 0.4, 0.66, 28, 1, true, -1.15, 2.3), SR.toon('#8a2a26', { rim: 0.5, side: THREE.DoubleSide }), TACK, 0, 0, 0.08, Math.PI / 2, 0, 0, 1.0, 1, 1.0, 0);
    blanket.rotation.set(Math.PI / 2, Math.PI / 2, 0); blanket.scale.set(1, 1, 1);
    const leather = SR.toon('#6a3e1e', { rim: 0.6 }); part(new THREE.CylinderGeometry(0.405, 0.405, 0.46, 24, 1, true, -0.75, 1.5), new THREE.MeshToonMaterial({ color: '#6a3e1e', side: THREE.DoubleSide }), TACK, 0, 0, 0.1, 0, 0, 0, 1, 1, 1, 0).rotation.set(Math.PI / 2, Math.PI / 2, 0);
    part(new THREE.BoxGeometry(0.3, 0.06, 0.36), leather, TACK, 0, 0.4, 0.1); part(new THREE.BoxGeometry(0.3, 0.14, 0.06), leather, TACK, 0, 0.44, -0.08, -0.2, 0, 0);
    part(cyl(0.035, 0.03, 0.12, 10), leather, TACK, 0, 0.47, 0.3); part(sph(0.045, 12, 8), leather, TACK, 0, 0.53, 0.3);
    for (const sd of [-1, 1]) { part(new THREE.BoxGeometry(0.02, 0.42, 0.04), SR.toon('#4a2a14'), TACK, sd * 0.36, 0.14, 0.1, 0, 0, sd * 0.12, 1, 1, 1, 0); part(new THREE.TorusGeometry(0.05, 0.012, 6, 14), SR.toon('#b8a070', { rim: 0.4 }), TACK, sd * 0.4, -0.1, 0.1, 0, Math.PI / 2, 0, 1, 1, 1, 0); } }
  const BRIDLE = new THREE.Group(); head.add(BRIDLE);
  { const st = SR.toon('#3a2414', { rim: 0.3 }); const nb = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.012, 6, 24), st); nb.position.set(0, -0.01, 0.38); BRIDLE.add(nb);
    for (const sd of [-1, 1]) { const ch = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.26, 0.025), st); ch.position.set(sd * 0.14, 0.02, 0.18); ch.rotation.x = -0.9; BRIDLE.add(ch); } const brow = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.011, 6, 20, Math.PI), st); brow.position.set(0, 0.1, 0.06); brow.rotation.set(-0.5, 0, 0); BRIDLE.add(brow); }

  /* ---- detail pass (2026-12-01, owner: "add more details to the horse") ----
     muscles: shoulder blades, chest pair, forearm and gaskin bulges, croup, jowls, brow, nostril flares; hair: fuller mane, forelock,
     multi-strand tail, fetlock feathers; hooves get coronet bands; tack gets reins, breast collar, cinch, fenders, saddlebags and a lariat. */
  for (const sd of [-1, 1]) {
    part(sph(0.2, 24, 16), coatM, body, sd * 0.19, 0.06, 0.5, 0.35, 0, sd * 0.12, 0.42, 1.25, 0.8);
    part(sph(0.13, 20, 14), coatM, body, sd * 0.1, -0.12, 0.74, 0, 0, 0, 0.75, 1.0, 0.7);
    part(sph(0.2, 24, 16), coatM, body, sd * 0.2, 0.0, -0.66, 0, 0, 0, 0.45, 1.05, 1.0);
    part(sph(0.16, 20, 14), coatM, head, sd * 0.085, -0.06, 0.0, 0, 0, 0, 0.55, 0.85, 0.95);
    part(sph(0.04, 12, 8), coatM, head, sd * 0.07, 0.115, 0.07, 0, 0, 0, 1.2, 0.6, 1.2, 0);
    part(sph(0.04, 12, 8), coatM, head, sd * 0.06, 0.03, 0.55, 0, 0, 0, 0.9, 0.9, 0.8, 0);
  }
  part(sph(0.26, 24, 16), coatM, body, 0, 0.27, -0.5, 0, 0, 0, 1.0, 0.45, 1.25);
  for (const k in LEGS) { const L = LEGS[k];
    if (L.front) part(sph(0.075, 16, 12), coatM, L.hip, 0, -0.2, 0.012, 0, 0, 0, 1.0, 1.9, 1.05);
    else part(sph(0.09, 16, 12), coatM, L.hip, 0, -0.24, -0.02, 0, 0, 0, 0.85, 1.7, 1.0);
    part(new THREE.TorusGeometry(0.066, 0.016, 8, 20), hoofM, L.foot, 0, -0.018, 0.006, Math.PI / 2, 0, 0, 1, 1, 1, 0);
    for (let j = 0; j < 5; j++) { const a = j / 5 * Math.PI * 2; part(new THREE.ConeGeometry(0.03, 0.09, 6), maneM, L.foot, Math.sin(a) * 0.045, 0.0, Math.cos(a) * 0.045 - 0.02, Math.PI - Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4, 1, 1, 1, 0); } }
  for (let i = 0; i < 16; i++) { const u = i / 15, y = 0.04 + u * 0.8, r = lerp(0.24, 0.135, y / 0.84);
    const lock = new THREE.Group(); lock.position.set(0.05, y, -r * 0.85); neck.add(lock);
    part(new THREE.CapsuleGeometry(0.032, 0.16 + (1 - u) * 0.1, 4, 8), maneM, lock, 0.075, -0.1, 0.0, 0.25 + (i % 3) * 0.08, 0, 0.75 + (i % 2) * 0.12, 1, 1, 0.6, 1.05); MANE.push(lock); }
  { const fl = new THREE.Group(); fl.position.set(0, 0.17, 0.0); head.add(fl); for (const [x, rz] of [[-0.035, 0.35], [0.035, -0.3], [0, 0.05]]) part(new THREE.CapsuleGeometry(0.026, 0.14, 4, 8), maneM, fl, x, 0.0, 0.09, 1.35, 0, rz, 1, 1, 0.6, 1.05); }
  TAIL.forEach((g, i) => { if (!i) return; for (const [x, rz] of [[-0.04, 0.22], [0.04, -0.22], [0, 0.0]]) part(new THREE.CapsuleGeometry(0.03 + i * 0.008, 0.2 + i * 0.04, 4, 8), maneM, g, x, -0.14, -0.02, 0.1, 0, rz * (0.5 + i * 0.3), 1, 1, 0.7, 1.05); });
  const leatherTex = tex(256, 256, (g, W, H) => { g.fillStyle = '#7a4622'; g.fillRect(0, 0, W, H); for (let i = 0; i < 900; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,0.10)' : 'rgba(255,220,170,0.06)'; g.fillRect(rnd() * W, rnd() * H, 2 + rnd() * 4, 1 + rnd() * 2); }
    g.strokeStyle = 'rgba(240,210,160,0.55)'; g.setLineDash([6, 5]); g.lineWidth = 2; g.strokeRect(10, 10, W - 20, H - 20); g.strokeStyle = 'rgba(60,30,10,0.5)'; g.setLineDash([]); g.lineWidth = 3; g.strokeRect(4, 4, W - 8, H - 8);
    g.strokeStyle = 'rgba(60,30,10,0.35)'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(W / 2, H / 2, 20 + i * 16, 0.3 + i, 2.4 + i); g.stroke(); } });
  const leatherD = SR.toon('#ffffff', { rim: 0.4, map: leatherTex }), strap = SR.toon('#3e2412', { rim: 0.3 }), brass = SR.toon('#c9a25a', { rim: 0.6 });
  for (const sd of [-1, 1]) {
    part(new THREE.BoxGeometry(0.03, 0.36, 0.2), leatherD, TACK, sd * 0.4, 0.06, 0.1, 0, 0, sd * 0.18, 1, 1, 1, 1.04);
    part(new THREE.BoxGeometry(0.1, 0.15, 0.16), leatherD, TACK, sd * 0.33, 0.24, -0.3, 0, 0, sd * 0.35, 1, 1, 1, 1.05);
    part(sph(0.012, 8, 6), brass, TACK, sd * 0.39, 0.25, -0.22, 0, 0, 0, 1, 1, 1, 0);
    part(new THREE.TorusGeometry(0.03, 0.008, 6, 12), brass, TACK, sd * 0.33, -0.22, 0.12, 0, Math.PI / 2, 0, 1, 1, 1, 0); }
  part(new THREE.TorusGeometry(0.38, 0.03, 6, 32, Math.PI), strap, TACK, 0, -0.05, 0.12, 0, Math.PI / 2, Math.PI, 1.02, 0.95, 1, 0);
  part(new THREE.TorusGeometry(0.36, 0.028, 6, 32, Math.PI * 1.1), strap, TACK, 0, -0.02, 0.62, Math.PI / 2 - 0.25, 0, 0, 1.0, 1.0, 1, 0).rotation.z = Math.PI * -0.05;
  part(sph(0.03, 10, 8), brass, TACK, 0, -0.08, 0.95, 0, 0, 0, 1, 1, 0.6, 0);
  part(new THREE.TorusGeometry(0.07, 0.016, 6, 18), SR.toon('#c8b48a', { rim: 0.5 }), TACK, -0.12, 0.5, 0.26, 0.2, Math.PI / 2, 0, 1, 1, 0.55, 0);
  part(new THREE.TorusGeometry(0.06, 0.014, 6, 18), SR.toon('#c8b48a', { rim: 0.5 }), TACK, -0.13, 0.49, 0.26, 0.25, Math.PI / 2, 0, 1, 1, 0.55, 0);
  part(new THREE.BoxGeometry(0.32, 0.05, 0.12), leatherD, TACK, 0, 0.43, -0.13, -0.35, 0, 0, 1, 1, 1, 1.05);
  { for (const sd of [-1, 1]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.007, 6, 14), brass); ring.position.set(sd * 0.105, -0.06, 0.42); ring.rotation.y = Math.PI / 2; BRIDLE.add(ring);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.22, 0.02), strap); tl.position.set(sd * 0.11, -0.05, -0.04); tl.rotation.set(0.5, 0, sd * 0.25); BRIDLE.add(tl);
      const rs = new THREE.Mesh(sph(0.016, 8, 6), brass); rs.position.set(sd * 0.145, 0.09, 0.06); BRIDLE.add(rs); } }
  const REINS = []; for (const sd of [-1, 1]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 1, 6), SR.toon('#3e2412', { rim: 0.2 })); m.castShadow = true; root.add(m); REINS.push([m, sd]); }
  const _ra = V(0, 0, 0), _rb = V(0, 0, 0), _up = V(0, 1, 0);
  function reins(on) { for (const [m, sd] of REINS) { m.visible = on; if (!on) continue; root.updateMatrixWorld(true);
      head.localToWorld(_ra.set(sd * 0.105, -0.06, 0.42)); body.localToWorld(_rb.set(sd * 0.1, 0.5, 0.36)); root.worldToLocal(_ra); root.worldToLocal(_rb);
      const mid = _ra.clone().add(_rb).multiplyScalar(0.5); mid.y -= 0.06; m.position.copy(mid); const d = _rb.clone().sub(_ra); m.scale.set(1, d.length(), 1); m.quaternion.setFromUnitVectors(_up, d.normalize()); } }

  // ---- planar two-bone IK: target (y, z) in the BODY frame relative to the hip; sets hip/knee/foot rotations ----
  function ikBody(L, dy, dz, curl = 0, bodyPitch = 0) { const a = L.a, b = L.b; let d = Math.hypot(dy, dz); d = clamp(d, Math.abs(a - b) + 0.02, a + b - 0.001);
    const phi = Math.atan2(dz, -dy), s = L.front ? 1 : -1;
    const al = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), be = Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
    const tu = phi + s * al, tl = tu - s * (Math.PI - be);
    L.hip.rotation.x = -tu; L.knee.rotation.x = -(tl - tu); L.foot.rotation.x = tl - bodyPitch + curl; }
  // target in the ROOT frame (ground y = 0): hoof bottom → fetlock point, then into the body frame
  const FOOTH = 0.105;
  function ikRoot(L, ty, tz, curl = 0) { const pb = body.rotation.x, c = Math.cos(pb), s = Math.sin(pb);
    const hy = body.position.y + L.y * c - L.z * s, hz = body.position.z + L.y * s + L.z * c;   // hip in root frame (rotation about x)
    const ry = ty + FOOTH - hy, rz = tz - hz; const by = ry * c + rz * s, bz = -ry * s + rz * c;   // rotate by -pitch
    ikBody(L, by, bz, curl, pb); }

  // ---- gaits: per-leg phase offsets, stance share, half-stroke, lift ----
  const GAITS = { walk: { off: { HL: 0, FL: 0.25, HR: 0.5, FR: 0.75 }, st: 0.62, s: 0.2, lift: 0.12, bob: 0.015, pitch: 0.01 },
    trot: { off: { FL: 0, HR: 0, FR: 0.5, HL: 0.5 }, st: 0.48, s: 0.28, lift: 0.17, bob: 0.03, pitch: 0.015 },
    gallop: { off: { HL: 0, HR: 0.1, FL: 0.42, FR: 0.52 }, st: 0.36, s: 0.42, lift: 0.28, bob: 0.035, pitch: 0.045 } };
  function footCycle(G, p) { p = ((p % 1) + 1) % 1; if (p < G.st) { const u = p / G.st; return { dz: lerp(G.s, -G.s, u), lift: 0, curl: 0 }; }
    const u = (p - G.st) / (1 - G.st); return { dz: lerp(-G.s, G.s, (1 - Math.cos(u * Math.PI)) / 2), lift: Math.sin(u * Math.PI) * G.lift, curl: Math.sin(u * Math.PI) * 0.9 }; }

  let tack = false;
  // o: gait, phase (cycles), rear 0..1, buck 0..1, lie 0..1, neck (extra pitch, + = lower), head (extra pitch), yaw (neck turn), eye, ears (0 up .. 1 pinned back), tail (swish amount), saddle
  function pose(t, o = {}) {
    const G = GAITS[o.gait], ph = o.phase || 0, rear = o.rear || 0, buck = o.buck || 0, lie = o.lie || 0;
    body.position.set(0, BODY_Y, 0); body.rotation.set(0, 0, 0);
    const breathe = Math.sin(t * 1.6) * 0.006; body.position.y += breathe;
    if (G) { body.position.y += Math.sin(ph * Math.PI * (o.gait === 'gallop' ? 2 : 4)) * -G.bob;   /* a gallop has one lift per stride; two read as a 7 Hz judder (2026-12-01) */ body.rotation.x = Math.sin(ph * Math.PI * 2 + (o.gait === 'gallop' ? 0.6 : 0)) * G.pitch; }
    // rear: pivot round the hind hips
    if (rear > 0) { const pb = -0.78 * rear, hl = LEGS.HL, c = Math.cos(pb), s = Math.sin(pb), y0 = BODY_Y + hl.y, z0 = hl.z;
      body.rotation.x = pb; body.position.y = y0 - (hl.y * c - hl.z * s); body.position.z = z0 - (hl.y * s + hl.z * c); }
    if (buck > 0) { const pb = 0.32 * buck, fl = LEGS.FL, c = Math.cos(pb), s = Math.sin(pb), y0 = BODY_Y + fl.y - 0.05 * buck, z0 = fl.z;
      body.rotation.x = pb; body.position.y = y0 - (fl.y * c - fl.z * s); body.position.z = z0 - (fl.y * s + fl.z * c); }
    if (lie > 0) { body.position.y = lerp(body.position.y, 0.5, lie); body.rotation.z = 0.12 * lie; }
    for (const k in LEGS) { const L = LEGS[k];
      let tz = L.z + (L.front ? 0.0 : 0.06), ty = 0, curl = 0;
      if (G) { const f = footCycle(G, ph + G.off[k]); tz += f.dz; ty += f.lift; curl = f.curl; }
      if (rear > 0 && L.front) { const tuck = rear; ikBody(L, lerp(-0.84, -0.42, tuck), lerp(0.0, 0.32, tuck) + Math.sin(t * 9 + L.side) * 0.08 * tuck, 0.9 * tuck, body.rotation.x); continue; }
      if (buck > 0 && !L.front) { ikBody(L, lerp(-0.86, -0.55, buck), lerp(0.04, -0.55, buck), 0.4 * buck, body.rotation.x); continue; }
      if (lie > 0) { if (L.front) ikBody(L, lerp(-0.84, -0.1, lie), lerp(0.0, 0.15, lie), 1.4 * lie, body.rotation.x);
        else ikBody(L, lerp(-0.86, -0.12, lie), lerp(0.04, 0.45, lie), 0.6 * lie, body.rotation.x); continue; }
      ikRoot(L, ty, tz, curl); }
    // neck + head: base carriage, gait nod, extra pitch, turn
    const nod = G ? Math.sin(ph * Math.PI * (o.gait === 'walk' ? 4 : 2)) * (o.gait === 'gallop' ? 0.07 : 0.04) : Math.sin(t * 0.7) * 0.02;
    neck.rotation.set(0.62 + (o.neck || 0) + nod + (rear ? -0.5 * rear : 0) + lie * -0.15, 0, 0); neck.rotation.order = 'YXZ'; neck.rotation.y = o.yaw || 0;
    head.rotation.set(0.35 + (o.head || 0) - nod * 0.5 + rear * -0.2, (o.yaw || 0) * 0.4, 0);
    const ears = o.ears ?? 0; EARS.forEach((e, i) => { const sd = i ? 1 : -1; e.rotation.set(-0.9 - 0.25 + ears * -0.9 + Math.max(0, Math.sin(t * 0.9 + i * 2.1) - 0.85) * 2, 0, sd * (0.18 + ears * 0.6)); });
    const em = EYE[o.eye || 'calm'] || EYE.calm; EYES.forEach(m => (m.material.map = em));
    // mane sways with motion, tail swishes (gallop: tail streams back)
    const sp = G ? (o.gait === 'gallop' ? 1 : 0.4) : 0.1; MANE.forEach((l, i) => { l.rotation.set(Math.sin(t * 3 + i * 0.6) * 0.08 * sp + sp * -0.25, 0, Math.sin(t * 2.2 + i) * 0.1 * sp); });
    const sw = o.tail ?? 0.3, tl = o.gait === 'gallop' ? 1.0 : o.gait === 'trot' ? 0.5 : rear ? 0.2 : 0;
    TAIL.forEach((g, i) => { g.rotation.set(i ? 0.08 + tl * 0.05 : 0.35 + tl * 0.9 - lie * 0.1, 0, Math.sin(t * 2.1 - i * 0.6) * 0.12 * sw * (i + 1) * 0.6); });
    TACK.visible = !!o.saddle; BRIDLE.visible = !!o.saddle || !!o.bridle; tack = !!o.saddle; reins(!!o.saddle && !o.noReins);
    root.updateMatrixWorld(true); }
  const W = (obj, x, y, z) => obj.localToWorld(V(x, y, z));
  return { root, body, neck, head, LEGS, TAIL, EYE, pose, setBurns: (b) => { coatM.map = b ? TB : T0; coatM.needsUpdate = true; },
    seat: () => ({ pos: W(body, 0, 0.44, 0.08), quat: body.getWorldQuaternion(new THREE.Quaternion()) }),
    muzzle: () => W(head, 0, -0.02, 0.56), chin: () => W(head, 0, -0.12, 0.36), forehead: () => W(head, 0, 0.1, 0.2), eyeW: (sd = 1) => W(head, sd * 0.15, 0.06, 0.07), hip: (k) => W(LEGS[k].hip, 0, 0, 0),
    side: (sd = 1, y = 0.0) => W(body, sd * 0.36, y, 0.1) };
}
