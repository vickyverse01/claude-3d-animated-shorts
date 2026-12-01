// camera.js — framing that keeps the camera back from the cast and the set (2026-12-01, owner: "camera goes too close to characters
// and other stuff in the main frame"). Three tools for every shot:
//   frame(cam, subjects, o)  → places the camera so every subject fits head to toe (or knees up for 'medium') with margins,
//                              from a direction/height you choose, never nearer than o.minDist; returns { pos, target, fov }.
//   clear(scene, pos, target, o) → if a prop/wall sits between the camera and the subjects, cranes the camera up and swings it
//                              round the target until the view is clean (it never pushes in closer to get past an obstacle).
//   move(t, t0, t1, A, B)    → eased camera move between two framings (A/B from frame()), with a speed cap so moves stay calm.
// Subjects are rig characters (SR.build) or any THREE.Object3D / THREE.Vector3.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ease = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

// world points that bound a subject: feet + head top (+ shoulders for width)
function pointsOf(s) {
  if (s.isVector3) return [s.clone()];
  if (s.root && s.head) { s.root.updateMatrixWorld(true); const k = s.root.scale.x, f = s.root.position.clone(), h = s.head.getWorldPosition(V(0, 0, 0)), r = (s.opts?.headR || 0.3) * k * 1.25;
    const side = V(1, 0, 0).applyQuaternion(s.root.quaternion).multiplyScalar(0.36 * k);
    return [f, h.clone().add(V(0, r, 0)), h.clone().add(side), h.clone().sub(side), f.clone().add(side), f.clone().sub(side)]; }
  const b = new THREE.Box3().setFromObject(s); const out = []; for (let i = 0; i < 8; i++) out.push(V(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z)); return out;
}

// size: 'full' (head to toe + headroom), 'wide' (full + lots of set), 'medium' (hips/knees up); dir: horizontal angle the camera looks FROM (radians,
// 0 = from +z), or a Vector3 position hint; height: camera height above the subjects' feet; fov: vertical degrees.
export function frame(cam, subjects, o = {}) {
  const pts = subjects.flatMap(pointsOf), box = new THREE.Box3().setFromPoints(pts), ctr = box.getCenter(V(0, 0, 0)), feet = box.min.y, top = box.max.y;
  const size = o.size || 'full', fov = o.fov || 40, aspect = o.aspect || cam.aspect || 9 / 16;
  const lowY = size === 'medium' ? feet + (top - feet) * 0.38 : feet;   // medium crops at the knees/hips, never mid-shin
  const vExt = (top - lowY) * ({ wide: 1.9, full: 1.35, medium: 1.3 }[size] || 1.35);
  let dir = typeof o.dir === 'number' ? V(Math.sin(o.dir), 0, Math.cos(o.dir)) : (o.dir ? o.dir.clone().sub(ctr).setY(0).normalize() : V(0, 0, 1));
  const side = V(-dir.z, 0, dir.x); let hExt = 0, depth = 0; for (const p of pts) { const d = p.clone().sub(ctr); hExt = Math.max(hExt, Math.abs(d.dot(side)) * 2); depth = Math.max(depth, d.dot(dir)); }
  hExt *= { wide: 1.8, full: 1.35, medium: 1.25 }[size] || 1.35;
  const vf = THREE.MathUtils.degToRad(fov), hf = 2 * Math.atan(Math.tan(vf / 2) * aspect);
  let dist = Math.max(vExt / 2 / Math.tan(vf / 2), hExt / 2 / Math.tan(hf / 2)) + depth;
  dist = Math.max(dist, o.minDist ?? (size === 'medium' ? 1.6 : 2.4));
  const target = V(ctr.x, lowY + (top - lowY) * (o.lookK ?? (size === 'wide' ? 0.45 : 0.5)), ctr.z).add(o.offset || V(0, 0, 0));
  const pos = target.clone().addScaledVector(dir, dist); pos.y = feet + (o.height ?? (top - feet) * 0.75);
  // o.bounds (THREE.Box3, e.g. the room's inside): the camera stays inside the set; if that is nearer than the framing needs,
  // it widens the lens (up to o.maxFov) instead of pushing through a wall or under the floor.
  if (o.bounds) { const b = o.bounds, p0 = pos.clone(); pos.clamp(b.min, b.max);
    if (!pos.equals(p0)) { const d = Math.max(0.5, Math.hypot(pos.x - target.x, pos.z - target.z) - depth); const need = Math.max(2 * Math.atan(vExt / 2 / d), 2 * Math.atan(Math.tan(Math.atan(hExt / 2 / d)) / aspect));
      return { pos, target, fov: Math.min(o.maxFov || 68, Math.max(fov, THREE.MathUtils.radToDeg(need))) }; } }
  return { pos, target, fov };
}

// keep the lens clean: ray from each subject point to the camera; anything in between (except o.ignore objects and the subjects) blocks.
export function clear(scene, shot, subjects = [], o = {}) {
  const ray = new THREE.Raycaster(), skip = new Set(); ray.camera = o.camera || new THREE.PerspectiveCamera();   /* sprites need a camera to raycast */ const mark = x => x && x.traverse && x.traverse(m => skip.add(m));
  subjects.forEach(s => mark(s.root || s)); (o.ignore || []).forEach(mark);
  const aims = subjects.length ? subjects.flatMap(pointsOf).filter((_, i) => i % 6 < 2) : [shot.target];
  const blocked = (pos) => { for (const a of aims) { const d = pos.clone().sub(a), L = d.length(); ray.set(a, d.normalize()); ray.far = L - 0.05; ray.near = 0.05;
      const hit = ray.intersectObjects(o.objects || scene.children, true).find(h => h.object.isMesh && h.object.visible && !skip.has(h.object) && !h.object.material?.transparent && !h.object.isPoints && !h.object.isSprite); if (hit) return true; } return false; };
  if (!blocked(shot.pos)) return shot;
  const base = shot.pos.clone().sub(shot.target), r = Math.hypot(base.x, base.z), a0 = Math.atan2(base.x, base.z);
  for (const up of [0.4, 0.8, 1.3]) for (const da of [0, 0.25, -0.25, 0.5, -0.5]) {
    const p = V(shot.target.x + Math.sin(a0 + da) * r, shot.pos.y + up, shot.target.z + Math.cos(a0 + da) * r); if (!blocked(p)) return { ...shot, pos: p }; }
  return shot;   // nothing clean: keep the planned spot (and fix the set dressing instead)
}

// eased move between framings; maxSpeed (m/s) slows a long move by trimming it toward the end framing, so motion never rushes.
export function move(t, t0, t1, A, B, o = {}) {
  const u = ease((t - t0) / Math.max(1e-3, t1 - t0)), len = A.pos.distanceTo(B.pos), cap = (o.maxSpeed ?? 0.35) * (t1 - t0), k = len > cap ? cap / len : 1;
  const a = len > cap ? A.pos.clone().lerp(B.pos, 1 - k) : A.pos;
  return { pos: a.clone().lerp(B.pos, u), target: A.target.clone().lerp(B.target, u), fov: A.fov + (B.fov - A.fov) * u };
}

export function apply(cam, s, sway = 0, t = 0) { cam.position.copy(s.pos).add(V(Math.sin(t * 0.5) * sway, Math.sin(t * 0.37) * sway * 0.5, 0)); cam.fov = s.fov; cam.updateProjectionMatrix(); cam.lookAt(s.target); }
