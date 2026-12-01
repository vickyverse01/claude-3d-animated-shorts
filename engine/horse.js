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
  const coatTex = (withBurns) => tex(512, 256, (g, W, H) => { g.fillStyle = col; g.fillRect(0, 0, W, H); g.lineWidth = 1.5;
    for (let i = 0; i < 1600; i++) { const x = rnd() * W, y = rnd() * H; g.strokeStyle = rnd() < 0.55 ? 'rgba(0,0,0,0.28)' : 'rgba(150,165,200,0.16)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 2 + rnd() * 3, y + 6 + rnd() * 6); g.stroke(); }
    if (withBurns) { g.lineCap = 'round'; for (let i = 0; i < 9; i++) { const y0 = 30 + rnd() * 190, x0 = rnd() * W; g.strokeStyle = 'rgba(120,60,60,0.75)'; g.lineWidth = 4 + rnd() * 3; g.beginPath(); g.moveTo(x0, y0);
      g.bezierCurveTo(x0 + 40, y0 + rnd() * 40 - 20, x0 + 90, y0 + rnd() * 50 - 25, x0 + 140 + rnd() * 60, y0 + rnd() * 30 - 15); g.stroke(); g.strokeStyle = 'rgba(170,100,95,0.6)'; g.lineWidth = 1.5; g.stroke(); } } });
  const hairTex = tex(256, 256, (g, W, H) => { g.fillStyle = mane; g.fillRect(0, 0, W, H); g.lineWidth = 2; for (let i = 0; i < 240; i++) { const x = rnd() * W; g.strokeStyle = rnd() < 0.5 ? 'rgba(0,0,0,0.4)' : 'rgba(140,150,190,0.22)'; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 10, H * 0.3, x - 10, H * 0.7, x + 6, H); g.stroke(); } });
  const T0 = coatTex(false), TB = coatTex(true);
  const coatM = SR.toon('#ffffff', { rim: 0.28, kick: 0.0, map: burns ? TB : T0 }), maneM = SR.toon('#ffffff', { rim: 0.8, kick: 0.5, map: hairTex });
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
    gallop: { off: { HL: 0, HR: 0.1, FL: 0.42, FR: 0.52 }, st: 0.36, s: 0.42, lift: 0.28, bob: 0.07, pitch: 0.07 } };
  function footCycle(G, p) { p = ((p % 1) + 1) % 1; if (p < G.st) { const u = p / G.st; return { dz: lerp(G.s, -G.s, u), lift: 0, curl: 0 }; }
    const u = (p - G.st) / (1 - G.st); return { dz: lerp(-G.s, G.s, (1 - Math.cos(u * Math.PI)) / 2), lift: Math.sin(u * Math.PI) * G.lift, curl: Math.sin(u * Math.PI) * 0.9 }; }

  let tack = false;
  // o: gait, phase (cycles), rear 0..1, buck 0..1, lie 0..1, neck (extra pitch, + = lower), head (extra pitch), yaw (neck turn), eye, ears (0 up .. 1 pinned back), tail (swish amount), saddle
  function pose(t, o = {}) {
    const G = GAITS[o.gait], ph = o.phase || 0, rear = o.rear || 0, buck = o.buck || 0, lie = o.lie || 0;
    body.position.set(0, BODY_Y, 0); body.rotation.set(0, 0, 0);
    const breathe = Math.sin(t * 1.6) * 0.006; body.position.y += breathe;
    if (G) { body.position.y += Math.sin(ph * Math.PI * 4) * -G.bob; body.rotation.x = Math.sin(ph * Math.PI * 2 + (o.gait === 'gallop' ? 0.6 : 0)) * G.pitch; }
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
    const nod = G ? Math.sin(ph * Math.PI * (o.gait === 'walk' ? 4 : 2)) * (o.gait === 'gallop' ? 0.12 : 0.05) : Math.sin(t * 0.7) * 0.02;
    neck.rotation.set(0.62 + (o.neck || 0) + nod + (rear ? -0.5 * rear : 0) + lie * -0.15, 0, 0); neck.rotation.order = 'YXZ'; neck.rotation.y = o.yaw || 0;
    head.rotation.set(0.35 + (o.head || 0) - nod * 0.5 + rear * -0.2, (o.yaw || 0) * 0.4, 0);
    const ears = o.ears ?? 0; EARS.forEach((e, i) => { const sd = i ? 1 : -1; e.rotation.set(-0.9 - 0.25 + ears * -0.9 + (Math.sin(t * 0.9 + i * 2.1) > 0.93 ? 0.3 : 0), 0, sd * (0.18 + ears * 0.6)); });
    const em = EYE[o.eye || 'calm'] || EYE.calm; EYES.forEach(m => (m.material.map = em));
    // mane sways with motion, tail swishes (gallop: tail streams back)
    const sp = G ? (o.gait === 'gallop' ? 1 : 0.4) : 0.1; MANE.forEach((l, i) => { l.rotation.set(Math.sin(t * 3 + i * 0.6) * 0.08 * sp + sp * -0.25, 0, Math.sin(t * 2.2 + i) * 0.1 * sp); });
    const sw = o.tail ?? 0.3, tl = o.gait === 'gallop' ? 1.0 : o.gait === 'trot' ? 0.5 : rear ? 0.2 : 0;
    TAIL.forEach((g, i) => { g.rotation.set(i ? 0.08 + tl * 0.05 : 0.35 + tl * 0.9 - lie * 0.1, 0, Math.sin(t * 2.1 - i * 0.6) * 0.12 * sw * (i + 1) * 0.6); });
    TACK.visible = !!o.saddle; BRIDLE.visible = !!o.saddle || !!o.bridle; tack = !!o.saddle;
    root.updateMatrixWorld(true); }
  const W = (obj, x, y, z) => obj.localToWorld(V(x, y, z));
  return { root, body, neck, head, LEGS, TAIL, EYE, pose, setBurns: (b) => { coatM.map = b ? TB : T0; coatM.needsUpdate = true; },
    seat: () => ({ pos: W(body, 0, 0.44, 0.08), quat: body.getWorldQuaternion(new THREE.Quaternion()) }),
    muzzle: () => W(head, 0, -0.02, 0.56), chin: () => W(head, 0, -0.12, 0.36), forehead: () => W(head, 0, 0.1, 0.2), eyeW: (sd = 1) => W(head, sd * 0.15, 0.06, 0.07), hip: (k) => W(LEGS[k].hip, 0, 0, 0),
    side: (sd = 1, y = 0.0) => W(body, sd * 0.36, y, 0.1) };
}
