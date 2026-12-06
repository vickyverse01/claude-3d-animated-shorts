// fx.js — 2D action effects drawn over the rendered frame (storybook style, 2026-12-06).
// Everything is a pure function of time, so any frame can be rendered in any order (render.cjs seeks).
//
//   import { makeFX, shake } from './toon/fx.js';
//   const FX = makeFX(ctx, W, H, camera);           // ctx = the 2D canvas the GL frame was drawn into
//   FX.motionLines(worldPos, [dx, dy], k)           // streaks trailing a moving thing (dx, dy = screen direction it moves)
//   FX.burst(worldPos, age)                         // impact star + debris, age in seconds since the hit
//   FX.speedLines(age, { cx, cy })                  // anime focus lines around the frame edge (shock / snap-zoom)
//   FX.puffs(worldPos, age), FX.steam(worldPos, t), FX.sweat(worldPos, t), FX.sparkle(worldPos, age), FX.pop(worldPos, '!', age)
//   FX.flash(age)                                   // white hit flash
//   FX.caption(text, age, { y })                    // word-pop caption (white, heavy, outlined) — see tools/captions.py for the ffmpeg path
//   look(p.add(shake(t, t0, amp)), target)          // camera shake after an impact at t0
import * as THREE from 'three';

const INK = '#1d1210';
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const outBack = (x) => { x = clamp(x); const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };

// camera shake: decaying noise after t0 (returns a Vector3 offset in world units)
export function shake(t, t0, amp = 0.06, dur = 0.45) { const a = t - t0; if (a < 0 || a > dur) return new THREE.Vector3(); const k = amp * Math.pow(1 - a / dur, 2);
  return new THREE.Vector3(Math.sin(a * 83) * k, Math.sin(a * 67 + 1.3) * k * 0.8, Math.sin(a * 51 + 2.1) * k * 0.4); }

export function makeFX(g, W, H, camera, o = {}) {
  const S = H / 1920;                          // all sizes are authored for a 1080×1920 frame
  const font = o.font || '"Inter", "Inter Display", "DejaVu Sans", sans-serif';
  const _v = new THREE.Vector3();
  const project = (p) => { _v.copy(p).project(camera); return [(_v.x * 0.5 + 0.5) * W, (-_v.y * 0.5 + 0.5) * H, _v.z < 1]; };
  const P = (p) => Array.isArray(p) ? p : project(p);

  function motionLines(p, dir, k = 1, opt = {}) { if (k <= 0) return; const [x, y] = P(p); const L = Math.hypot(dir[0], dir[1]) || 1, dx = -dir[0] / L, dy = -dir[1] / L, nx = -dy, ny = dx;
    const n = opt.n || 7, spread = (opt.spread || 120) * S, len = (opt.len || 260) * S * k;
    g.save(); g.lineCap = 'round';
    for (let i = 0; i < n; i++) { const off = (i / (n - 1) - 0.5) * spread * 2, back = (40 + hash(i + (opt.seed || 0)) * 70) * S, ll = len * (0.55 + 0.45 * hash(i * 3.1 + 7));
      const x0 = x + nx * off + dx * back, y0 = y + ny * off + dy * back;
      g.strokeStyle = INK; g.lineWidth = 11 * S; g.globalAlpha = 0.9 * k; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + dx * ll, y0 + dy * ll); g.stroke();
      g.strokeStyle = '#ffffff'; g.lineWidth = 5 * S; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + dx * ll, y0 + dy * ll); g.stroke(); }
    g.restore(); }

  function burst(p, age, opt = {}) { const life = opt.life || 0.5; if (age < 0 || age > life) return; const [x, y] = P(p), u = age / life, R = (opt.r || 170) * S * outBack(Math.min(1, u * 3.5)) * (1 + u * 0.15);
    g.save(); g.globalAlpha = u > 0.7 ? 1 - (u - 0.7) / 0.3 : 1; const n = 12;
    const star = (r0, r1, fill) => { g.beginPath(); for (let i = 0; i <= n * 2; i++) { const a = i / (n * 2) * Math.PI * 2 + 0.2, rr = (i % 2 ? r0 : r1) * (0.85 + 0.3 * hash(i + 9)); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.8); } g.closePath(); g.fillStyle = fill; g.fill(); g.lineWidth = 9 * S; g.strokeStyle = INK; g.stroke(); };
    star(R * 0.5, R, '#ffe14a'); star(R * 0.28, R * 0.6, '#ffffff');
    // debris chips flying out
    for (let i = 0; i < 9; i++) { const a = hash(i * 4.7) * Math.PI * 2, d = R * (0.8 + u * 1.6) * (0.7 + 0.5 * hash(i)), sz = (14 + 12 * hash(i * 2.2)) * S * (1 - u * 0.6);
      g.fillStyle = i % 3 ? '#fff6d8' : '#ffb13a'; g.strokeStyle = INK; g.lineWidth = 5 * S; g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8 + u * u * 120 * S, sz, 0, 7); g.fill(); g.stroke(); }
    g.restore(); }

  function speedLines(age, opt = {}) { const life = opt.life || 0.6; if (age < 0 || age > life) return; const u = age / life, cx = (opt.cx ?? 0.5) * W, cy = (opt.cy ?? 0.42) * H;
    g.save(); g.globalAlpha = (u < 0.15 ? u / 0.15 : 1 - (u - 0.15) / 0.85) * (opt.a || 0.85); g.fillStyle = opt.col || '#ffffff';
    const n = 70, R0 = Math.hypot(W, H) * 0.75, rIn = Math.min(W, H) * (0.36 + 0.08 * Math.sin(age * 40));
    for (let i = 0; i < n; i++) { const a = (i + hash(i + Math.floor(age * 24) * 0.37) * 0.8) / n * Math.PI * 2, w = (0.006 + 0.012 * hash(i * 5.3)) , r1 = rIn * (1 + 0.35 * hash(i * 2.9 + Math.floor(age * 24)));
      g.beginPath(); g.moveTo(cx + Math.cos(a - w) * R0, cy + Math.sin(a - w) * R0); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1 * 1.25); g.lineTo(cx + Math.cos(a + w) * R0, cy + Math.sin(a + w) * R0); g.fill(); }
    g.restore(); }

  function cloud(x, y, r, a, fill = '#ffffff') { g.save(); g.globalAlpha = a; g.fillStyle = fill; g.strokeStyle = INK; g.lineWidth = 7 * S;
    g.beginPath(); for (let i = 0; i < 6; i++) { const aa = i / 6 * Math.PI * 2; g.moveTo(x + Math.cos(aa) * r * 0.55 + r * 0.45, y + Math.sin(aa) * r * 0.45); g.arc(x + Math.cos(aa) * r * 0.55, y + Math.sin(aa) * r * 0.45, r * 0.45, 0, 7); }
    g.stroke(); g.fill(); g.restore(); }
  // ground puffs (a landing / a fall): clouds spread sideways and fade
  function puffs(p, age, opt = {}) { const life = opt.life || 0.8; if (age < 0 || age > life) return; const [x, y] = P(p), u = age / life;
    for (let i = 0; i < 6; i++) { const sd = i % 2 ? 1 : -1, d = (40 + 220 * Math.sqrt(u)) * S * (0.6 + 0.5 * hash(i)), r = (38 + 50 * u) * S * (0.7 + 0.5 * hash(i * 3));
      cloud(x + sd * d, y - (10 + 60 * u * hash(i * 7)) * S, r, (1 - u) * 0.95, opt.col || '#f4efe6'); } }
  // steam from the head (angry / spicy), continuous
  function steam(p, t, opt = {}) { const [x, y] = P(p), k = opt.k ?? 1; if (k <= 0) return;
    for (let i = 0; i < 4; i++) { const ph = (t * 1.6 + i / 4) % 1, sd = i % 2 ? 1 : -1; cloud(x + sd * (110 + 70 * ph) * S, y - (20 + 170 * ph) * S, (30 + 34 * ph) * S, (1 - ph) * k, '#ffffff'); } }
  function sweat(p, t, opt = {}) { const [x, y] = P(p); for (let i = 0; i < 2; i++) { const ph = (t * 1.3 + i * 0.5) % 1, xx = x + (i ? -1 : 1) * (120 + 20 * i) * S, yy = y - 60 * S + ph * 120 * S, s = (1 - ph * 0.3) * S;
      g.save(); g.globalAlpha = 1 - ph; g.fillStyle = '#8fdcff'; g.strokeStyle = INK; g.lineWidth = 6 * S; g.beginPath(); g.moveTo(xx, yy - 40 * s); g.quadraticCurveTo(xx + 24 * s, yy + 6 * s, xx, yy + 16 * s); g.quadraticCurveTo(xx - 24 * s, yy + 6 * s, xx, yy - 40 * s); g.fill(); g.stroke(); g.restore(); } }
  function sparkle(p, age, opt = {}) { const life = opt.life || 0.5; if (age < 0 || age > life) return; const [x, y] = P(p), u = age / life, r = (opt.r || 60) * S * Math.sin(u * Math.PI);
    g.save(); g.fillStyle = '#fffbe6'; g.shadowColor = '#ffd866'; g.shadowBlur = 30 * S; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + u, rr = i % 2 ? r * 0.18 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); g.restore(); }
  function pop(p, txt, age, opt = {}) { const life = opt.life || 0.7; if (age < 0 || age > life) return; const [x, y] = P(p), sc = outBack(Math.min(1, age / 0.18)), sz = (opt.size || 120) * S * sc;
    g.save(); g.globalAlpha = age > life - 0.15 ? (life - age) / 0.15 : 1; g.font = `900 ${sz}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.translate(x, y); g.rotate(opt.rot ?? 0.12); g.lineWidth = sz * 0.2; g.strokeStyle = INK; g.strokeText(txt, 0, 0); g.fillStyle = opt.col || '#ffdf3a'; g.fillText(txt, 0, 0); g.restore(); }
  function flash(age, opt = {}) { const life = opt.life || 0.12; if (age < 0 || age > life) return; g.save(); g.globalAlpha = (1 - age / life) * (opt.a || 0.7); g.fillStyle = opt.col || '#ffffff'; g.fillRect(0, 0, W, H); g.restore(); }
  // the reference caption: small heavy white words at y ≈ 0.70, outline + soft shadow, tiny pop when a word appears
  function caption(txt, age, opt = {}) { if (!txt) return; const base = (opt.size || 64) * S, sc = 1 + 0.12 * Math.max(0, 1 - age / 0.1), sz = base * sc, y = (opt.y ?? 0.7) * H;
    g.save(); g.font = `900 ${sz}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 14 * S; g.shadowOffsetY = 4 * S; g.lineWidth = sz * 0.2; g.strokeStyle = '#000000'; g.strokeText(txt, W / 2, y);
    g.shadowColor = 'transparent'; g.fillStyle = '#ffffff'; g.fillText(txt, W / 2, y); g.restore(); }
  // ---- documentary inserts (2026-12-06) ----
  // date / place stamp near the top: "LILLE · 1454" — slides in, gold rule, fades out
  function titleCard(txt, age, opt = {}) { const life = opt.life || 2.6; if (age < 0 || age > life) return; const a = Math.min(1, age / 0.25, (life - age) / 0.3), y = (opt.y ?? 0.12) * H, sz = (opt.size || 58) * S;
    g.save(); g.globalAlpha = a; g.font = `900 ${sz}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const x = W / 2 + (1 - Math.min(1, age / 0.25)) * 60 * S;
    if (opt.sub) { g.font = `700 ${sz * 0.5}px ${font}`; g.lineWidth = sz * 0.1; g.strokeStyle = '#000'; g.strokeText(opt.sub, x, y + sz * 0.95); g.fillStyle = '#ffe08a'; g.fillText(opt.sub, x, y + sz * 0.95); g.font = `900 ${sz}px ${font}`; }
    g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 12 * S; g.lineWidth = sz * 0.18; g.strokeStyle = '#000'; g.strokeText(txt, x, y); g.shadowColor = 'transparent'; g.fillStyle = '#ffffff'; g.fillText(txt, x, y);
    const w = g.measureText(txt).width * Math.min(1, age / 0.45); g.fillStyle = '#e8b84a'; g.fillRect(x - w / 2, y + sz * 0.6, w, 6 * S); g.restore(); }
  // parchment map insert: pins appear, a dashed route draws itself, an optional mark (X / flame) lands on a pin.
  // Positions are frame fractions (stylised, not to scale): opt = { title, pins: [{ x, y, label }], route: [i, j], mark: { pin, kind: 'x'|'fire', at } }
  function mapCard(age, opt = {}) { const life = opt.life || 2.4; if (age < 0 || age > life) return; const inK = outBack(Math.min(1, age / 0.3)), outK = Math.min(1, (life - age) / 0.25);
    const cw = W * 0.86, ch = H * 0.5, cx = W / 2, cy = (opt.y ?? 0.4) * H; g.save(); g.globalAlpha = outK; g.translate(cx, cy); g.rotate(-0.03); g.scale(inK, inK);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(-cw / 2 + 14 * S, -ch / 2 + 18 * S, cw, ch);
    g.beginPath(); for (let i = 0; i <= 40; i++) { const k = i / 40; g.lineTo(-cw / 2 + k * cw, -ch / 2 + (hash(i) - 0.5) * 14 * S); } for (let i = 0; i <= 40; i++) { const k = i / 40; g.lineTo(cw / 2 - k * cw, ch / 2 + (hash(i + 50) - 0.5) * 14 * S); } g.closePath();
    const pg = g.createRadialGradient(0, 0, 10, 0, 0, cw * 0.7); pg.addColorStop(0, '#f6e7c1'); pg.addColorStop(1, '#d8b77a'); g.fillStyle = pg; g.fill(); g.lineWidth = 8 * S; g.strokeStyle = '#6b4a24'; g.stroke();
    // a few painted land blobs + sea tint, purely decorative
    g.save(); g.clip(); g.globalAlpha = 0.25; g.fillStyle = '#7aa0a8'; g.fillRect(-cw / 2, ch * 0.1, cw, ch); g.globalAlpha = 0.35; g.fillStyle = '#a7b46a';
    for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse((hash(i * 3) - 0.5) * cw, (hash(i * 7) - 0.6) * ch * 0.8, (60 + hash(i) * 140) * S, (40 + hash(i * 5) * 90) * S, hash(i * 9) * 3, 0, 7); g.fill(); } g.restore();
    if (opt.title) { g.font = `900 ${64 * S}px ${font}`; g.textAlign = 'center'; g.fillStyle = '#4a2f14'; g.fillText(opt.title, 0, -ch / 2 + 80 * S); }
    const pins = (opt.pins || []).map(p => [(p.x - 0.5) * cw, (p.y - 0.5) * ch, p.label]);
    if (opt.route && pins.length > 1) { const [a, b] = opt.route.map(i => pins[i]), k = Math.min(1, Math.max(0, (age - 0.35) / 0.9)); g.setLineDash([18 * S, 14 * S]); g.lineWidth = 9 * S; g.strokeStyle = '#8c1c1c'; g.beginPath(); g.moveTo(a[0], a[1]);
      const mx = (a[0] + b[0]) / 2, my = Math.min(a[1], b[1]) - 120 * S; for (let i = 1; i <= 30 * k; i++) { const u = i / 30; g.lineTo((1 - u) * (1 - u) * a[0] + 2 * (1 - u) * u * mx + u * u * b[0], (1 - u) * (1 - u) * a[1] + 2 * (1 - u) * u * my + u * u * b[1]); } g.stroke(); g.setLineDash([]); }
    if (opt.mark) { const m = opt.mark, p = pins[m.pin], k = outBack(Math.min(1, Math.max(0, (age - (m.at ?? 0.9)) / 0.2))); if (p && k > 0) { g.save(); g.translate(p[0], p[1]); g.scale(k, k);
      if (m.kind === 'fire') { for (let i = 0; i < 3; i++) { g.fillStyle = ['#ff5a1f', '#ffb13a', '#fff2a0'][i]; const r = (60 - i * 16) * S; g.beginPath(); g.moveTo(0, -r * 1.8); g.quadraticCurveTo(r, -r * 0.2, 0, r * 0.4); g.quadraticCurveTo(-r, -r * 0.2, 0, -r * 1.8); g.fill(); } }
      else { g.strokeStyle = '#b3141b'; g.lineWidth = 22 * S; g.lineCap = 'round'; g.beginPath(); g.moveTo(-50 * S, -50 * S); g.lineTo(50 * S, 50 * S); g.moveTo(50 * S, -50 * S); g.lineTo(-50 * S, 50 * S); g.stroke(); } g.restore(); } }
    pins.forEach(([x, y, label], i) => { const k = outBack(Math.min(1, Math.max(0, (age - 0.15 - i * 0.2) / 0.25))); if (k <= 0) return; g.fillStyle = '#c8352f'; g.strokeStyle = INK; g.lineWidth = 6 * S; g.beginPath(); g.arc(x, y, 18 * S * k, 0, 7); g.fill(); g.stroke();
      g.font = `900 ${(label.length > 9 ? 38 : 46) * S}px ${font}`; g.textAlign = 'center'; g.lineWidth = 10 * S; g.strokeStyle = '#f6e7c1'; g.strokeText(label, x, y - 40 * S); g.fillStyle = '#2a1a0c'; g.fillText(label, x, y - 40 * S); });
    g.restore(); }
  // music notes floating up from a point (instruments, singing)
  function notes(p, t, opt = {}) { const [x, y] = P(p); for (let i = 0; i < (opt.n || 4); i++) { const ph = (t * 0.9 + i / (opt.n || 4)) % 1, xx = x + Math.sin(ph * 6 + i * 2) * 60 * S + (i % 2 ? 50 : -50) * S, yy = y - ph * 260 * S;
    g.save(); g.globalAlpha = Math.sin(ph * Math.PI); g.font = `900 ${(70 + 20 * hash(i)) * S}px ${font}`; g.textAlign = 'center'; g.lineWidth = 10 * S; g.strokeStyle = INK; g.strokeText(i % 2 ? '♪' : '♫', xx, yy); g.fillStyle = opt.col || '#ffe14a'; g.fillText(i % 2 ? '♪' : '♫', xx, yy); g.restore(); } }
  return { titleCard, mapCard, notes, project, motionLines, burst, speedLines, puffs, steam, sweat, sparkle, pop, flash, caption, cloud };
}
