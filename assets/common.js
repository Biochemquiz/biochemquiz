// Small helpers shared by the public site and the editor.

// h('p', {class: 'x', onclick: fn}, 'text', childNode) builds an element. Text is never parsed as HTML.
export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value' || k === 'checked') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(Infinity).filter((x) => x != null && x !== false));
  return el;
}

let katexReady;
function loadKatex() {
  katexReady ||= new Promise((ok, fail) => {
    if (window.katex) return ok(window.katex);
    document.head.append(h('link', { rel: 'stylesheet', href: 'assets/katex/katex.min.css' }));
    document.head.append(h('script', { src: 'assets/katex/katex.min.js', onload: () => ok(window.katex), onerror: fail }));
  });
  return katexReady;
}

// Text that may contain formulas written as \( K_m \).
export function rich(text) {
  return String(text ?? '').split(/(\\\(.+?\\\))/s).filter(Boolean).map((part) => {
    if (!part.startsWith('\\(')) return part;
    const tex = part.slice(2, -2).trim();
    const span = h('span', {}, tex);
    loadKatex().then((k) => k.render(tex, span, { throwOnError: false })).catch(() => {});
    return span;
  });
}

export async function getData(name) {
  if (window.__DATA) return structuredClone(window.__DATA[name]);
  const r = await fetch(`data/${name}.json`, { cache: 'no-cache' });
  if (!r.ok) throw new Error(`Could not load ${name} (${r.status})`);
  return r.json();
}

export const store = {
  get(k, fallback) { try { return JSON.parse(localStorage.getItem('bch.' + k)) ?? fallback; } catch { return fallback; } },
  set(k, v) { try { localStorage.setItem('bch.' + k, JSON.stringify(v)); return true; } catch { return false; } },
};

/* Points, levels and daily streak, kept in this browser */
export const LEVELS = [[0, 'Water molecule'], [100, 'Amino acid'], [300, 'Peptide'], [700, 'Enzyme'], [1500, 'Organelle'], [3000, 'Living cell']];
export function progress() {
  const p = store.get('progress', { points: 0, days: 0, last: '' }), i = LEVELS.findLastIndex(([n]) => p.points >= n), day = (o) => new Date(Date.now() - o * 864e5).toLocaleDateString('en-CA');
  return { ...p, days: p.last === day(0) || p.last === day(1) ? p.days : 0, today: p.last === day(0), level: LEVELS[i][1], from: LEVELS[i][0], next: LEVELS[i + 1] || null };
}
export function award(points) {
  const p = progress(), before = p.level, today = new Date().toLocaleDateString('en-CA');
  store.set('progress', { points: p.points + points, days: p.today ? p.days : p.days + 1, last: today });
  const after = progress(); dispatchEvent(new CustomEvent('progress', { detail: { up: after.level !== before } }));
}

// A short burst of atoms for a good result
export function burst() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cv = h('canvas', { class: 'burst', 'aria-hidden': 'true' }); document.body.append(cv);
  const w = (cv.width = innerWidth), hh = (cv.height = innerHeight), c = cv.getContext('2d'), col = ['#2a3fa0', '#b3234a', '#f0b84a', '#62d6c4', '#b48cff'];
  const P = Array.from({ length: 70 }, (_, i) => { const a = Math.random() * 6.3, v = 4 + Math.random() * 9; return { x: w / 2, y: hh * .4, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 4, r: 4 + Math.random() * 7, c: col[i % 5] }; });
  let t = 0; const step = () => { c.clearRect(0, 0, w, hh); c.globalAlpha = Math.max(0, 1 - t / 80); for (const p of P) { p.x += p.vx; p.y += p.vy; p.vy += .25; c.fillStyle = p.c; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill(); } if (t++ < 80) requestAnimationFrame(step); else cv.remove(); }; step();
}
