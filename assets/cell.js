// The explorable cell on the home page. Press a part to zoom in and see its games and quizzes.
import { h } from './common.js';

const NS = 'http://www.w3.org/2000/svg';
function s(tag, props, ...kids) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(props || {})) if (v != null && v !== false) k.startsWith('on') ? e.addEventListener(k.slice(2), v) : e.setAttribute(k, v);
  e.append(...kids.flat(9).filter((x) => x != null && x !== false));
  return e;
}
const p = (d, o) => s('path', { d, ...o });
const c = (cx, cy, r, o) => s('circle', { cx, cy, r, ...o });

// zoom: [centre x, centre y, width]
export const PARTS = [
  { id: 'nucleus', name: 'Nucleus', zoom: [422, 330, 430], text: 'About two metres of DNA is packed in here. Genes are copied into RNA, then sent out to be read.', topics: ['mol', 'rna', 'genreg', 'nuc'], games: ['nucleic-acids'] },
  { id: 'mito', name: 'Mitochondrion', zoom: [690, 235, 400], text: 'Fuel is burned here to make most of the cell’s ATP. The enzyme that makes it spins like a motor.', topics: ['tca', 'etc', 'bioen', 'heme', 'nitro'], games: ['krebs-structures', 'krebs-enzymes', 'electron-transport', 'urea-cycle', 'heme-order'] },
  { id: 'cytosol', name: 'Cytosol', zoom: [315, 480, 380], text: 'Glucose is split in this crowded fluid. Fat is built here too, and the cell decides which fuel to use.', topics: ['carb', 'lip', 'integ', 'sugar', 'water'], games: ['glycolysis-structures', 'glycolysis-enzymes', 'glycolysis-order'] },
  { id: 'ribosome', name: 'Ribosomes and ER', zoom: [585, 455, 390], text: 'Ribosomes join amino acids into proteins. The endoplasmic reticulum folds many of them.', topics: ['aa', 'prot', 'transl'], games: ['amino-acids', 'amino-acid-sorter', 'aa-codes'] },
  { id: 'enzyme', name: 'Enzyme', zoom: [268, 215, 330], text: 'Watch the substrate fit into the active site. Most reactions in this cell would take far too long without enzymes.', topics: ['enzclass', 'kinetics', 'inhib', 'mech', 'allo', 'enz'], games: ['inhibitors', 'enzyme-disease', 'vitamin-coenzymes'] },
  { id: 'membrane', name: 'Membrane', zoom: [500, 85, 400], text: 'A double layer of lipids with gates and receptors. Hormones and nerve signals are received here.', topics: ['lipst', 'sig', 'horm', 'neuro'], games: [] },
  { id: 'lysosome', name: 'Lysosome', zoom: [775, 415, 330], text: 'Lysosomes digest waste. Peroxisomes beside them break down reactive oxygen before it does harm.', topics: ['detox', 'cancer', 'muscle'], games: ['enzyme-disease'] },
  { id: 'blood', name: 'Blood', zoom: [85, 330, 330], text: 'Red cells bring oxygen, antibodies patrol, and vitamins arrive from food.', topics: ['hb', 'imm', 'clin', 'vit'], games: ['vitamin-deficiency', 'enzyme-disease'] },
  { id: 'leaf', name: 'Plant cell', zoom: [935, 330, 330], text: 'Chloroplasts catch light and turn carbon dioxide into sugar.', topics: ['photo', 'plant'], games: [] },
  { id: 'lab', name: 'Lab bench', zoom: [890, 560, 330], text: 'A plasmid ring, the workhorse of gene cloning. These are the methods behind everything else you see.', topics: ['tech', 'rdna', 'omics', 'assay', 'applied'], games: ['techniques', 'sprint'] },
];

const SHIFT = { nucleus: 'translate(22 0)', cytosol: 'translate(48 -20)', enzyme: 'translate(20 2)' };
const BODY = 'M500 62C700 52 862 128 868 312C874 500 720 584 505 582C290 584 142 492 146 318C150 130 300 70 500 62Z';

function art() {
  const defs = s('defs', {},
    s('radialGradient', { id: 'cy', cx: '45%', cy: '42%', r: '65%' }, s('stop', { offset: 0, 'stop-color': '#2f45a8' }), s('stop', { offset: 1, 'stop-color': '#1c2869' })),
    s('radialGradient', { id: 'nu', cx: '40%', cy: '35%', r: '70%' }, s('stop', { offset: 0, 'stop-color': '#7d96ff' }), s('stop', { offset: 1, 'stop-color': '#3448c4' })),
    s('linearGradient', { id: 'mi', x1: 0, y1: 0, x2: 0, y2: 1 }, s('stop', { offset: 0, 'stop-color': '#ff7f93' }), s('stop', { offset: 1, 'stop-color': '#c02a55' })),
    s('linearGradient', { id: 'gr', x1: 0, y1: 0, x2: 0, y2: 1 }, s('stop', { offset: 0, 'stop-color': '#8fe0a0' }), s('stop', { offset: 1, 'stop-color': '#2f9158' })),
    s('radialGradient', { id: 'rb', cx: '50%', cy: '50%', r: '50%' }, s('stop', { offset: 0, 'stop-color': '#a51c41' }), s('stop', { offset: .55, 'stop-color': '#e04a66' }), s('stop', { offset: 1, 'stop-color': '#c22f50' })));
  const body = p(BODY, { fill: 'url(#cy)' });
  const mem = [p(BODY, { fill: 'none', stroke: '#8a6a2a', 'stroke-width': 13 }), p(BODY, { fill: 'none', stroke: '#f0c878', 'stroke-width': 9, 'stroke-dasharray': '0 11', 'stroke-linecap': 'round', transform: 'translate(500 322) scale(1.012 1.016) translate(-500 -322)' }), p(BODY, { fill: 'none', stroke: '#f0c878', 'stroke-width': 9, 'stroke-dasharray': '0 11', 'stroke-linecap': 'round', transform: 'translate(500 322) scale(.985 .98) translate(-500 -322)' })];
  const part = (id, tx, ty, ...k) => { const P = PARTS.find((x) => x.id === id); return s('g', { class: 'part', transform: SHIFT[id], 'data-part': id, role: 'button', tabindex: 0, 'aria-label': `Explore: ${P.name}` }, s('g', { class: 'bob' }, k), s('text', { x: tx, y: ty, 'text-anchor': 'middle', class: 'plabel' }, P.name)); };

  // DNA in the nucleus: rungs are updated each frame by the animation
  const dna = s('g', { class: 'dna' }, Array.from({ length: 15 }, () => s('g', {}, s('line', { stroke: '#dfe6ff', 'stroke-width': 3 }), c(0, 0, 6, { fill: '#ffd27a' }), c(0, 0, 6, { fill: '#9ff0e4' }))));
  const nucleus = part('nucleus', 400, 468, c(400, 330, 112, { fill: 'url(#nu)', stroke: '#b7c4ff', 'stroke-width': 4 }), Array.from({ length: 14 }, (_, i) => c(400 + 112 * Math.cos(i * .449), 330 + 112 * Math.sin(i * .449), 6, { fill: '#1c2869' })), c(348, 385, 24, { fill: '#2b3aa6' }), dna);
  const mito = part('mito', 690, 322, s('g', { transform: 'rotate(-12 690 235)' }, s('rect', { x: 580, y: 172, width: 220, height: 126, rx: 63, fill: 'url(#mi)', stroke: '#ffc2cc', 'stroke-width': 4 }), p('M604 235C604 205 622 188 640 188V262C640 282 664 282 664 262V208C664 188 690 188 690 208V262C690 282 716 282 716 262V208C716 188 742 188 742 208V272C764 266 778 252 778 235', { fill: 'none', stroke: '#ffe3e7', 'stroke-width': 6, 'stroke-linecap': 'round' }), s('g', { class: 'rotor' }, c(757, 238, 13, { fill: '#ffd27a' }), p('M757 226V250M745 238H769', { stroke: '#a51c41', 'stroke-width': 3 }))));
  const hex = (x, y, r, fill) => p(Array.from({ length: 6 }, (_, i) => `${i ? 'L' : 'M'}${(x + r * Math.cos(i * Math.PI / 3)).toFixed(1)} ${(y + r * Math.sin(i * Math.PI / 3)).toFixed(1)}`).join('') + 'Z', { fill, stroke: '#fff', 'stroke-width': 3, 'stroke-linejoin': 'round' });
  const cytosol = part('cytosol', 265, 556, hex(222, 500, 25, '#ff9d5c'), p('M255 500h22', { stroke: '#fff', 'stroke-width': 4, 'stroke-dasharray': '5 6', class: 'flow' }), p('M286 482l22 12-22 12z', { fill: '#fff', class: 'hide' }), s('g', {}, p('M292 484L312 474 330 484', { fill: 'none', stroke: '#ffb98a', 'stroke-width': 7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }), p('M292 520L312 510 330 520', { fill: 'none', stroke: '#ffb98a', 'stroke-width': 7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })));
  const er = part('ribosome', 588, 548, [0, 1, 2].map((i) => p(`M${505 + i * 8} ${420 + i * 30}C540 ${396 + i * 30} 580 ${446 + i * 30} 620 ${420 + i * 30}S${668 - i * 8} ${410 + i * 30} ${676 - i * 6} ${424 + i * 30}`, { fill: 'none', stroke: '#62d6c4', 'stroke-width': 13, 'stroke-linecap': 'round' })), [[520, 400], [548, 400], [600, 414], [634, 398], [660, 396], [530, 436], [566, 446], [612, 442], [650, 432], [540, 466], [590, 476], [640, 462], [572, 510], [614, 508]].map(([x, y]) => s('g', {}, c(x, y, 7, { fill: '#e6fff9' }), c(x + 5, y - 7, 5, { fill: '#e6fff9' }))));
  const enzyme = part('enzyme', 245, 288, p('M238 158C205 152 184 180 192 206C176 228 190 262 220 264C240 284 276 276 288 250C296 244 298 238 294 234L264 218 296 200C300 188 288 172 272 172C264 160 250 156 238 158Z', { fill: '#b48cff', stroke: '#e5d6ff', 'stroke-width': 4, 'stroke-linejoin': 'round' }), p('M212 196q14-14 28-2M210 232q16 14 34 4', { stroke: '#8a5fe0', 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round' }), s('g', { class: 'substrate' }, p('M292 218l34-22v44z', { fill: '#ffd27a', stroke: '#fff', 'stroke-width': 3, 'stroke-linejoin': 'round' })));
  const membrane = part('membrane', 500, 122, s('rect', { x: 446, y: 34, width: 24, height: 62, rx: 10, fill: '#62d6c4', stroke: '#d8fff7', 'stroke-width': 3 }), s('rect', { x: 476, y: 34, width: 24, height: 62, rx: 10, fill: '#62d6c4', stroke: '#d8fff7', 'stroke-width': 3 }), s('g', { class: 'ion' }, c(473, 14, 7, { fill: '#ffd27a' })), p('M548 96V44M548 60Q532 50 530 32M548 60Q564 50 566 32', { stroke: '#b48cff', 'stroke-width': 9, fill: 'none', 'stroke-linecap': 'round' }), s('g', { class: 'ligand' }, c(548, 34, 9, { fill: '#ff8aa3' })));
  const lyso = part('lysosome', 765, 472, c(742, 412, 32, { fill: '#e87bd0', stroke: '#ffd6f4', 'stroke-width': 4 }), [[732, 404], [752, 402], [744, 422], [728, 420], [757, 420]].map(([x, y]) => c(x, y, 4, { fill: '#7a1f66' })), c(806, 402, 22, { fill: '#ffb14f', stroke: '#ffe4bd', 'stroke-width': 4 }), s('rect', { x: 798, y: 394, width: 16, height: 16, fill: '#a55c0c', transform: 'rotate(20 806 402)' }));
  const blood = part('blood', 76, 440, c(62, 330, 44, { fill: 'url(#rb)' }), c(98, 246, 30, { fill: 'url(#rb)' }), p('M44 398v24M44 398L28 380M44 398L60 380M22 386l12 -12M66 386l-12-12', { stroke: '#d8e2ff', 'stroke-width': 6, 'stroke-linecap': 'round', fill: 'none' }));
  const leaf = part('leaf', 938, 424, p('M1010 190H925Q892 190 892 224V440Q892 474 925 474H1010', { fill: '#1d5a44', stroke: '#9ad9a6', 'stroke-width': 9 }), s('ellipse', { cx: 942, cy: 330, rx: 40, ry: 60, fill: 'url(#gr)', stroke: '#d6f7dc', 'stroke-width': 3 }), [300, 322, 344, 366].map((y, i) => [920, 948].map((x) => s('rect', { x: x - (i % 2) * 3, y: y - 6, width: 20, height: 8, rx: 4, fill: '#155c38' }))), p('M905 214l18 22M935 206l8 26M968 214l-6 22', { stroke: '#ffe27a', 'stroke-width': 5, 'stroke-linecap': 'round', class: 'light' }));
  const lab = part('lab', 890, 606, s('g', { class: 'plasmid' }, c(890, 548, 32, { fill: 'none', stroke: '#7fd0ff', 'stroke-width': 9 }), p('M890 516A32 32 0 0 1 918 534', { stroke: '#ffd27a', fill: 'none', 'stroke-width': 11 }), p('M866 569A32 32 0 0 1 859 540', { stroke: '#ff8aa3', fill: 'none', 'stroke-width': 11 })));
  const dust = s('g', { class: 'dust' }, Array.from({ length: 34 }, (_, i) => c(0, 0, 2.5 + (i % 4), { fill: ['#ffd27a', '#7fd0ff', '#ff8aa3', '#cfd9ff'][i % 4], opacity: .85 })));
  return { svg: s('svg', { viewBox: '0 0 1000 620', class: 'cell', role: 'group', 'aria-label': 'A cell you can explore' }, defs, body, dust, mem, nucleus, mito, cytosol, er, enzyme, membrane, lyso, blood, leaf, lab), dna, dust };
}

export function cellExplorer(bank, games, intro) {
  const { svg, dna, dust } = art();
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const phone = matchMedia('(max-width:560px)').matches, FULL = phone ? [138, 0, 740, 610] : [0, 0, 1000, 620], RATIO = FULL[3] / FULL[2]; svg.setAttribute('viewBox', FULL.join(' ')); svg.style.aspectRatio = `${FULL[2]}/${FULL[3]}`;
  let view = [...FULL], anim = 0, open = null, mouse = null, seen = true;
  const panel = h('div', { class: 'cellpanel', 'aria-live': 'polite', hidden: true });
  const pills = h('div', { class: 'cellpills', role: 'group', 'aria-label': 'Parts of the cell' }, PARTS.map((q) => h('button', { type: 'button', 'data-pill': q.id, 'aria-pressed': 'false', onclick: () => select(q.id) }, q.name)));
  const back = h('button', { type: 'button', class: 'cellback', hidden: true, onclick: () => select(null) }, 'Whole cell');

  function go(to) {
    cancelAnimationFrame(anim); const from = [...view], t0 = performance.now(), set = (v) => { view = v; svg.setAttribute('viewBox', v.map((x) => x.toFixed(1)).join(' ')); };
    if (still) return set(to);
    const step = (t) => { const k = Math.min(1, (t - t0) / 650), e = k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; set(from.map((a, i) => a + (to[i] - a) * e)); if (k < 1) anim = requestAnimationFrame(step); };
    anim = requestAnimationFrame(step);
  }
  function select(id) {
    if (id === open) id = null;
    open = id; const q = PARTS.find((x) => x.id === id);
    svg.classList.toggle('zoomed', !!q);
    svg.querySelectorAll('.part').forEach((g) => g.classList.toggle('on', g.dataset.part === id));
    pills.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pill === id)));
    back.hidden = panel.hidden = !q; intro.hidden = !!q && matchMedia('(min-width:900px)').matches;
    if (!q) return go(FULL);
    const [x, y, w] = q.zoom, hh = w * RATIO; go([Math.max(-20, Math.min(1020 - w, x - w / 2)), Math.max(-10, Math.min(630 - hh, y - hh / 2)), w, hh]);
    const T = q.topics.map((t) => bank.topics.find((b) => b.id === t)).filter((t) => t && bank.questions.some((z) => z.topic === t.id)), G = q.games.map((g) => games.find((b) => b.id === g)).filter(Boolean);
    const flat = [h('h2', {}, q.name), h('p', {}, q.text)];
    if (G.length) flat.push(h('h3', {}, 'Play'), h('div', { class: 'chips' }, G.map((g) => h('a', { class: 'chip play', href: `#/games/${g.id}` }, g.title))));
    flat.push(h('h3', {}, 'Quiz'), h('div', { class: 'chips' }, T.map((t) => h('a', { class: 'chip', href: `#/quiz/${t.id}` }, t.name))));
    panel.replaceChildren(...flat);
    const on = pills.querySelector('[aria-pressed=true]'); pills.scrollLeft = on.offsetLeft - (pills.clientWidth - on.offsetWidth) / 2;
    if (innerWidth < 900) svg.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  }
  svg.querySelectorAll('.part').forEach((g) => { g.addEventListener('click', () => select(g.dataset.part)); g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(g.dataset.part); } }); });
  svg.addEventListener('pointermove', (e) => { const r = svg.getBoundingClientRect(); mouse = [view[0] + ((e.clientX - r.left) / r.width) * view[2], view[1] + ((e.clientY - r.top) / r.height) * view[3]]; });
  svg.addEventListener('pointerleave', () => { mouse = null; });

  // Molecules drift inside the cell and move away from the pointer
  const inside = (x, y) => ((x - 505) / 335) ** 2 + ((y - 322) / 235) ** 2 < 1;
  const dots = [...dust.children].map((el) => { let x, y; do { x = 170 + Math.random() * 670; y = 90 + Math.random() * 470; } while (!inside(x, y)); return { el, x, y, a: Math.random() * 6.3 }; });
  const rungs = [...dna.children];
  function frame(t) {
    for (const d of dots) {
      d.a += (Math.random() - .5) * .35; let vx = Math.cos(d.a) * .5, vy = Math.sin(d.a) * .5;
      if (mouse) { const dx = d.x - mouse[0], dy = d.y - mouse[1], q = Math.hypot(dx, dy) || 1; if (q < 90) { vx += (dx / q) * (90 - q) * .07; vy += (dy / q) * (90 - q) * .07; } }
      if (inside(d.x + vx, d.y + vy)) { d.x += vx; d.y += vy; } else d.a = Math.atan2(322 - d.y, 505 - d.x);
      d.el.setAttribute('transform', `translate(${d.x.toFixed(1)} ${d.y.toFixed(1)})`);
    }
    rungs.forEach((g, i) => { const a = i * .55 + t / 900, x = 325 + i * 10.7, y1 = 322 + 34 * Math.sin(a), y2 = 322 - 34 * Math.sin(a), [l, m, n] = g.children, z = Math.cos(a) > 0; l.setAttribute('x1', x); l.setAttribute('x2', x); l.setAttribute('y1', y1); l.setAttribute('y2', y2); m.setAttribute('cx', x); m.setAttribute('cy', y1); n.setAttribute('cx', x); n.setAttribute('cy', y2); m.setAttribute('r', z ? 7 : 5); n.setAttribute('r', z ? 5 : 7); });
  }
  frame(0);
  if (!still) { new IntersectionObserver((e) => { seen = e[0].isIntersecting; }).observe(svg); const loop = (t) => { if (seen) frame(t); if (svg.isConnected || t < 2000 + start) requestAnimationFrame(loop); }; const start = performance.now(); requestAnimationFrame(loop); }
  return { stage: h('div', { class: 'cellstage' }, svg, back, pills), panel };
}
