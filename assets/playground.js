// Live enzyme kinetics: move the sliders and watch the curve.
import { h } from './common.js';
const NS = 'http://www.w3.org/2000/svg';
const mk = (t, a, txt) => { const e = document.createElementNS(NS, t); for (const i in a) e.setAttribute(i, a[i]); if (txt != null) e.textContent = txt; return e; };
const TYPES = {
  none: ['No inhibitor', (V, K) => [V, K], 'Raise [S] and the enzyme fills up. At [S] = Km it runs at half of Vmax.'],
  comp: ['Competitive', (V, K, f) => [V, K * f], 'Km rises and Vmax stays the same. Enough substrate wins the active site back.'],
  uncomp: ['Uncompetitive', (V, K, f) => [V / f, K / f], 'Km and Vmax fall by the same factor. The double-reciprocal lines are parallel.'],
  non: ['Noncompetitive', (V, K, f) => [V / f, K], 'Vmax falls and Km stays the same. More substrate does not help.'],
};
export function playground() {
  const st = { V: 100, K: 10, I: 1, S: 20, type: 'comp', plot: 'mm' };
  const svg = mk('svg', { viewBox: '0 0 560 340', role: 'img', class: 'pgplot' }), read = h('div', { class: 'pgread', 'aria-live': 'polite' }), tip = h('p', { class: 'pgtip' });
  const n = (x) => String(+x.toPrecision(3));
  function draw() {
    const f = 1 + st.I, [Va, Ka] = TYPES[st.type][1](st.V, st.K, f), L = 62, B = 290, W = 470, H = 255, kids = [];
    const axis = (x, y) => kids.push(mk('path', { d: `M${L} ${B - H}V${B}H${L + W}`, fill: 'none', stroke: '#8793b8', 'stroke-width': 2 }), mk('text', { x: L + W / 2, y: 328, 'text-anchor': 'middle', 'font-size': 16, fill: '#4c5680' }, x), mk('text', { x: 18, y: B - H / 2, 'text-anchor': 'middle', 'font-size': 16, fill: '#4c5680', transform: `rotate(-90 18 ${B - H / 2})` }, y));
    const line = (d, col, o = {}) => kids.push(mk('path', { d, fill: 'none', stroke: col, 'stroke-width': 4, 'stroke-linecap': 'round', ...o }));
    if (st.plot === 'mm') {
      axis('[S], µM', 'v, µM per min'); const X = (x) => L + (x / 100) * W, Y = (v) => B - (v / 155) * H, curve = (V, K) => Array.from({ length: 101 }, (_, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y((V * i) / (K + i)).toFixed(1)}`).join('');
      line(`M${L} ${Y(Va)}H${L + W}`, '#b3234a', { 'stroke-width': 1.5, 'stroke-dasharray': '6 6' });
      line(curve(st.V, st.K), '#2a3fa0'); if (st.type !== 'none') line(curve(Va, Ka), '#b3234a');
      const v = (Va * st.S) / (Ka + st.S);
      line(`M${X(st.S)} ${B}V${Y(v)}H${L}`, '#17204a', { 'stroke-width': 1.5, 'stroke-dasharray': '3 5' }); kids.push(mk('circle', { cx: X(st.S), cy: Y(v), r: 8, fill: '#17204a' }));
      [0, 50, 100].forEach((x) => kids.push(mk('text', { x: X(x), y: 308, 'text-anchor': 'middle', 'font-size': 14, fill: '#4c5680' }, x))); [50, 100, 150].forEach((y) => kids.push(mk('text', { x: L - 8, y: Y(y) + 5, 'text-anchor': 'end', 'font-size': 14, fill: '#4c5680' }, y)));
    } else {
      axis('1/[S]', '1/v'); const xm = .3, x0 = -.3, ym = Math.max((1 + st.K * xm) / st.V, (1 + Ka * xm) / Va) * 1.05, X = (x) => L + ((x - x0) / (xm - x0)) * W, Y = (y) => B - (y / ym) * H;
      kids.push(mk('path', { d: `M${X(0)} ${B}V${B - H}`, stroke: '#8793b8', 'stroke-width': 2 }));
      const ln = (V, K) => `M${X(Math.max(x0, -1 / K)).toFixed(1)} ${Y(Math.max(0, (1 + K * Math.max(x0, -1 / K)) / V)).toFixed(1)}L${X(xm)} ${Y((1 + K * xm) / V).toFixed(1)}`;
      line(ln(st.V, st.K), '#2a3fa0'); if (st.type !== 'none') line(ln(Va, Ka), '#b3234a');
      kids.push(mk('text', { x: X(0), y: 308, 'text-anchor': 'middle', 'font-size': 14, fill: '#4c5680' }, 0));
    }
    svg.replaceChildren(...kids); svg.setAttribute('aria-label', `${st.plot === 'mm' ? 'Michaelis–Menten' : 'Lineweaver–Burk'} plot`);
    const v = (Va * st.S) / (Ka + st.S);
    read.replaceChildren(...[['Rate now', `${n(v)} µM/min`], [st.type === 'none' ? 'Vmax' : 'Apparent Vmax', n(Va)], [st.type === 'none' ? 'Km' : 'Apparent Km', `${n(Ka)} µM`]].map(([a, b]) => h('div', {}, h('span', {}, a), h('b', {}, b))));
    tip.textContent = TYPES[st.type][2]; iRow.hidden = st.type === 'none';
  }
  const slider = (key, label, min, max, step, unit) => { const out = h('output', {}, `${st[key]}${unit}`); return h('label', { class: 'slide' }, h('span', {}, label, out), h('input', { type: 'range', min, max, step, value: st[key], oninput: (e) => { st[key] = +e.target.value; out.textContent = `${st[key]}${unit}`; draw(); } })); };
  const seg = (name, key, list) => h('div', { class: 'seg', role: 'radiogroup', 'aria-label': name }, list.map(([v, l]) => h('label', {}, h('input', { type: 'radio', name: 'pg' + key, checked: st[key] === v, onchange: () => { st[key] = v; draw(); } }), l)));
  const iRow = slider('I', 'Inhibitor, as [I]/Ki', 0, 5, .5, '×');
  const el = h('div', { class: 'pg' }, h('div', { class: 'pgctl' }, seg('Inhibitor', 'type', Object.entries(TYPES).map(([k, t]) => [k, t[0]])), slider('S', 'Substrate [S]', 0, 100, 1, ' µM'), slider('K', 'Km', 1, 50, 1, ' µM'), slider('V', 'Vmax', 20, 150, 5, ''), iRow, tip),
    h('div', {}, seg('Plot', 'plot', [['mm', 'Michaelis–Menten'], ['lb', 'Lineweaver–Burk']]), svg, h('p', { class: 'pgkey small' }, h('i', { style: 'background:#2a3fa0' }), 'Enzyme alone ', h('i', { style: 'background:#b3234a' }), 'With inhibitor'), read));
  draw(); return el;
}
