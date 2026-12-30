// The rotating ball-and-stick model on the home page. Drag to turn it.
import { h } from './common.js';
import { MOLECULES } from './molecules.js';
const COLOR = { C: ['#93a5dc', '#33468f'], O: ['#ff8aa3', '#a51c41'], N: ['#7fd0ff', '#1568b0'], P: ['#ffc27a', '#b4600d'], H: ['#ffffff', '#9fb0da'] };
const SIZE = { C: .42, O: .42, N: .42, P: .52, H: .24 };
const FACT = { ATP: 'The energy currency of every cell', Glucose: 'Where glycolysis begins', Cholesterol: 'Stiffens membranes, precursor of steroids', Tryptophan: 'The largest amino acid, precursor of serotonin', 'Vitamin C': 'Keeps collagen enzymes working' };

export function moleculeViewer() {
  const cv = h('canvas', { role: 'img', 'aria-label': '3D model of ATP' }), fact = h('p', { class: 'fact' });
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let name = 'ATP', ry = .5, rx = -.25, drag = null, raf = 0, last = 0, seen = true;
  const btns = Object.keys(MOLECULES).map((n) => h('button', { type: 'button', 'aria-pressed': String(n === name), onclick: () => { name = n; btns.forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === n))); label(); draw(); } }, n));
  const label = () => { fact.textContent = FACT[name]; cv.setAttribute('aria-label', `3D model of ${name}`); };
  function draw() {
    const w = cv.clientWidth, hh = cv.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2); if (!w) return;
    if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(hh * dpr); }
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, hh);
    const { a, b } = MOLECULES[name], R = Math.max(...a.map(([, x, y, z]) => Math.hypot(x, y, z))) + .6, k = Math.min(w / (2 * R), hh / (1.5 * R));
    const [cy, sy, cx, sx] = [Math.cos(ry), Math.sin(ry), Math.cos(rx), Math.sin(rx)];
    const P = a.map(([el, x, y, z]) => { const X = x * cy + z * sy, Z = -x * sy + z * cy, Y = y * cx - Z * sx, Q = y * sx + Z * cx, f = 26 / (26 - Q); return { el, x: w / 2 + X * k * f, y: hh / 2 - Y * k * f, z: Q, r: SIZE[el] * k * f }; });
    const items = [...P.map((p) => ({ z: p.z, p })), ...b.map(([i, j]) => ({ z: (P[i].z + P[j].z) / 2 - .05, i, j }))].sort((m, n) => m.z - n.z);
    c.lineCap = 'round';
    for (const it of items) {
      c.globalAlpha = Math.max(.45, Math.min(1, .8 + it.z / (R * 2.4)));
      if (it.p) { const { x, y, r, el } = it.p, g = c.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); g.addColorStop(0, COLOR[el][0]); g.addColorStop(1, COLOR[el][1]); c.fillStyle = g; c.globalAlpha = 1; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
      else { const A = P[it.i], B = P[it.j]; c.strokeStyle = '#b9c7ee'; c.lineWidth = k * .16; c.beginPath(); c.moveTo(A.x, A.y); c.lineTo(B.x, B.y); c.stroke(); }
    }
    c.globalAlpha = 1;
  }
  function tick(t) { if (!cv.isConnected) return; if (seen && !drag) { ry += Math.min(50, t - last) * .00035; draw(); } last = t; raf = requestAnimationFrame(tick); }
  cv.addEventListener('pointerdown', (e) => { drag = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => { if (!drag) return; ry += (e.clientX - drag[0]) * .01; rx = Math.max(-1.4, Math.min(1.4, rx + (e.clientY - drag[1]) * .01)); drag = [e.clientX, e.clientY]; draw(); });
  for (const ev of ['pointerup', 'pointercancel']) cv.addEventListener(ev, () => { drag = null; });
  new IntersectionObserver((es) => { seen = es[0].isIntersecting; }).observe(cv);
  label(); requestAnimationFrame((t) => { last = t; draw(); if (!still) raf = requestAnimationFrame(tick); });
  addEventListener('resize', () => cv.isConnected && draw());
  return h('div', { class: 'molecule' }, cv, fact, h('div', { class: 'molpick', role: 'group', 'aria-label': 'Choose a molecule' }, btns));
}
