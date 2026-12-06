// act.js — broad cartoon acting on the stickrig cast (storybook style, 2026-12-06). Each function poses one character for one
// frame from scratch (seek-safe): call base(c, t) first (idle clip), then any number of these, then SR.updateLimbs(c).
//   const A = makeActing(SR);
//   A.base(c, t); A.sit(c, 0.6); A.laugh(c, t); A.armsUp(c, k, t); A.reach(c, 'Right', P); A.fall(c, k); A.lean(c, a)
// "Left" is the character's own left. Local coordinates are character space (x = its left, z = forward, y = up, unscaled).
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export function makeActing(SR) {
  const UP = V(0, 1, 0);
  const Lw = (c, x, y, z) => { c.root.updateMatrixWorld(true); return c.root.localToWorld(V(x, y, z)); };
  const dirW = (c, x, y, z) => V(x, y, z).applyQuaternion(c.root.quaternion).normalize();
  const LEFT = c => dirW(c, 1, 0, 0), FWD = c => dirW(c, 0, 0, 1);
  const arm = (c, s, target, hint) => SR.limb(c, s + 'Arm', s + 'ForeArm', s + 'Hand', target, hint || dirW(c, (s === 'Left' ? 1 : -1) * 0.7, -0.6, -0.3));
  const leg = (c, s, target, hint) => SR.limb(c, s + 'UpLeg', s + 'Leg', s + 'Foot', target, hint || dirW(c, 0, 0.25, 1));
  const B = (c, n) => c.bone(n);
  function hips(c, dy = 0, fwd = 0) { const h = B(c, 'Hips'); const p = SR.wp(h).add(V(0, dy, 0)).addScaledVector(FWD(c), fwd); h.position.copy(h.parent.worldToLocal(p)); h.updateMatrixWorld(true); }
  // place + yaw (+ optional whole-body pitch back, used by fall) in one go, so nothing accumulates between frames
  function place(c, x, y, z, ry = 0, pitch = 0, roll = 0) { c.root.visible = true; c.root.position.set(x, y, z); c.root.quaternion.setFromEuler(new THREE.Euler(pitch, ry, roll, 'YXZ')); c.root.updateMatrixWorld(true); }
  function base(c, t, clip = 'idle') { SR.clipAt(c, clip, t + (c.phase || 0) * 3);
    if (clip === 'idle') { const f = FWD(c); SR.rotWorld(B(c, 'LeftArm'), f, 0.5); SR.rotWorld(B(c, 'RightArm'), f, -0.5); SR.rotWorld(B(c, 'LeftForeArm'), f, -0.3); SR.rotWorld(B(c, 'RightForeArm'), f, 0.3); } }
  const lean = (c, a, bone = 'Spine1') => SR.rotWorld(B(c, bone), LEFT(c), a);          // + forward, − back
  const tilt = (c, a) => SR.rotWorld(B(c, 'Spine1'), FWD(c), a);
  const head = (c, yaw = 0, pitch = 0, roll = 0) => { const hb = B(c, 'Head'); if (yaw) SR.rotWorld(hb, UP, yaw); if (pitch) SR.rotWorld(hb, LEFT(c), pitch); if (roll) SR.rotWorld(hb, FWD(c), roll); };
  // sit on a seat at world height seatY; feet planted forward
  function sit(c, seatY, o = {}) { const h = SR.wp(B(c, 'Hips')); hips(c, -(h.y - (seatY + 0.1 * c.root.scale.x)), -0.04);
    const gy = (0.06 - c.root.position.y) / c.root.scale.x, fz = o.feet ?? 0.5;
    leg(c, 'Left', Lw(c, 0.16, gy, fz), dirW(c, 0, 0.6, 1)); leg(c, 'Right', Lw(c, -0.16, gy, fz + 0.04), dirW(c, 0, 0.6, 1)); }
  // laugh: rock back, shake, one hand on the belly, the other pounding (or both on the belly)
  function laugh(c, t, o = {}) { const s = Math.abs(Math.sin((t + (c.phase || 0)) * 11)), w = o.wild ?? 1;
    lean(c, -0.18 - 0.12 * s * w); head(c, 0, -0.15 - 0.12 * s * w); tilt(c, 0.06 * Math.sin(t * 5.5 + (c.phase || 0)) * w);
    arm(c, 'Left', Lw(c, 0.12, 1.0, 0.24), dirW(c, 1, 0, -0.2));
    if (o.pound) { const p = o.pound.clone(); p.y += 0.22 * Math.max(0, Math.sin((t + (c.phase || 0)) * 9)); arm(c, 'Right', p, dirW(c, -1, 0.2, -0.2)); }
    else arm(c, 'Right', Lw(c, -0.1, 1.0 + 0.04 * s, 0.24), dirW(c, -1, 0, -0.2)); }
  // shock: arms fly up and out, with a little tremble
  function armsUp(c, k, t = 0) { k = clamp(k); const j = 0.03 * Math.sin(t * 40);
    arm(c, 'Left', Lw(c, 0.35 + 0.25 * k, 1.25 + 0.65 * k + j, 0.15), dirW(c, 1, -0.3, -0.4)); arm(c, 'Right', Lw(c, -0.35 - 0.25 * k, 1.25 + 0.65 * k - j, 0.15), dirW(c, -1, -0.3, -0.4)); }
  // hands to the face (scream / hot): palms on the cheeks
  function cheeks(c, k = 1) { const hc = c.head.getWorldPosition(new THREE.Vector3()), r = (c.opts.headR || 0.3) * c.root.scale.x;
    for (const [s, sd] of [['Left', 1], ['Right', -1]]) arm(c, s, hc.clone().addScaledVector(LEFT(c), sd * r * 0.95).addScaledVector(FWD(c), r * 0.3).add(V(0, -r * 0.35, 0)).lerp(Lw(c, sd * 0.3, 1.0, 0.1), 1 - k), dirW(c, sd, -0.6, -0.2)); }
  const reach = (c, s, P, hint) => arm(c, s, P, hint);
  function point(c, P, s = 'Right') { const sh = SR.wp(B(c, s + 'Arm')); arm(c, s, sh.clone().add(P.clone().sub(sh).normalize().multiplyScalar(0.62 * c.root.scale.x)), dirW(c, s === 'Left' ? 1 : -1, -0.3, 0)); }
  // spoon/cup to the mouth (k: 0 = at P, 1 = at the mouth)
  function toMouth(c, k, from, s = 'Right') { const hc = c.head.getWorldPosition(new THREE.Vector3()), r = (c.opts.headR || 0.3) * c.root.scale.x;
    const m = hc.clone().addScaledVector(FWD(c), r * 1.15).add(V(0, -r * 0.45, 0)); arm(c, s, from.clone().lerp(m, clamp(k)), dirW(c, s === 'Left' ? 1 : -1, -0.5, -0.2)); return m; }
  // legs kick up (a fall backwards): k 0..1
  function kick(c, k) { k = clamp(k); leg(c, 'Left', Lw(c, 0.16, 0.25 + 0.7 * k, 0.35 + 0.35 * k), dirW(c, 0, 0.3, 1)); leg(c, 'Right', Lw(c, -0.16, 0.35 + 0.8 * k, 0.3 + 0.4 * k), dirW(c, 0, 0.3, 1)); }
  function flail(c, t, k = 1) { const s = Math.sin(t * 22), s2 = Math.sin(t * 19 + 1);
    arm(c, 'Left', Lw(c, 0.55, 1.5 + 0.25 * s * k, 0.1 + 0.2 * s2), dirW(c, 1, -0.2, -0.3)); arm(c, 'Right', Lw(c, -0.55, 1.5 - 0.25 * s * k, 0.1 - 0.2 * s2), dirW(c, -1, -0.2, -0.3)); }
  // walk in place with the clip (move c.root yourself)
  const walk = (c, t, clip = 'walk') => SR.clipAt(c, clip, t * 1.1 + (c.phase || 0));
  return { place, base, hips, lean, tilt, head, sit, laugh, armsUp, cheeks, reach, point, toMouth, kick, flail, walk, Lw, dirW, arm, leg };
}
