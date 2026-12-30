// The games. Diagram, sorting and ordering games are defined here; matching games come from data/games.json.
import { h, rich, store, award, burst } from './common.js';
import { STRUCTURES } from './structures.js';

const NS = 'http://www.w3.org/2000/svg';
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function s(tag, props, ...kids) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(props || {})) if (v != null && v !== false) k.startsWith('on') ? e.addEventListener(k.slice(2), v) : e.setAttribute(k, v);
  e.append(...kids.flat(9).filter((x) => x != null && x !== false));
  return e;
}
// STRUCTURES is our own generated file, so it is safe to parse as markup.
const drawn = {};
function structure(id) {
  drawn[id] ||= new DOMParser().parseFromString(`<svg xmlns="${NS}">${STRUCTURES[id]}</svg>`, 'image/svg+xml').documentElement;
  return [...drawn[id].childNodes].map((n) => document.importNode(n, true));
}
const picture = (id) => s('svg', { viewBox: '0 0 220 150', 'aria-hidden': 'true' }, structure(id));

const AA = { gly: 'Glycine', ala: 'Alanine', val: 'Valine', leu: 'Leucine', ile: 'Isoleucine', met: 'Methionine', pro: 'Proline', phe: 'Phenylalanine', tyr: 'Tyrosine', trp: 'Tryptophan', ser: 'Serine', thr: 'Threonine', cys: 'Cysteine', asn: 'Asparagine', gln: 'Glutamine', lys: 'Lysine', arg: 'Arginine', his: 'Histidine', asp: 'Aspartate', glu: 'Glutamate' };
const TCA = [['citrate', 'Citrate'], ['isocitrate', 'Isocitrate'], ['akg', 'α-Ketoglutarate'], ['succoa', 'Succinyl-CoA'], ['succinate', 'Succinate'], ['fumarate', 'Fumarate'], ['malate', 'Malate'], ['oaa', 'Oxaloacetate']];
const TCA_ENZ = ['Aconitase', 'Isocitrate dehydrogenase', 'α-Ketoglutarate dehydrogenase', 'Succinyl-CoA synthetase', 'Succinate dehydrogenase', 'Fumarase', 'Malate dehydrogenase', 'Citrate synthase'];
const GLY = [['glucose', 'Glucose'], ['g6p', 'Glucose 6-phosphate'], ['f6p', 'Fructose 6-phosphate'], ['fbp', 'Fructose 1,6-bisphosphate'], ['gap', 'Glyceraldehyde 3-phosphate'], ['dhap', 'Dihydroxyacetone phosphate'], ['bpg', '1,3-Bisphosphoglycerate'], ['pg3', '3-Phosphoglycerate'], ['pg2', '2-Phosphoglycerate'], ['pep', 'Phosphoenolpyruvate'], ['pyr', 'Pyruvate']];
const INK = '#17204a', LINE = '#8793b8', RED = '#b3234a', BLUE = '#2a3fa0';

/* Drawing helpers. A "spot" is a place the player can press. */
const arrowDefs = () => s('defs', {}, s('marker', { id: 'ah', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, s('path', { d: 'M0 0 10 5 0 10z', fill: LINE })));
const arrow = (d, both) => s('path', { d, fill: 'none', stroke: LINE, 'stroke-width': 3, 'marker-end': 'url(#ah)', 'marker-start': both ? 'url(#ah)' : null });
const text = (x, y, t, o = {}) => s('text', { x, y, 'text-anchor': 'middle', 'font-size': 18, fill: INK, ...o }, t);
const board = (w, hgt, ...kids) => s('svg', { viewBox: `0 0 ${w} ${hgt}`, class: 'board', role: 'group', 'aria-label': 'Diagram' }, arrowDefs(), kids);
const spot = (id, n, ...kids) => s('g', { class: 'spot', 'data-id': id, tabindex: 0, role: 'button', 'aria-label': `Place ${n}` }, kids);
function molBox(id, n, x, y, w, hgt) {
  const k = Math.min((w - 10) / 220, (hgt - 28) / 150);
  return spot(id, n, s('rect', { x, y, width: w, height: hgt, rx: 6 }), s('g', { transform: `translate(${x + (w - 220 * k) / 2} ${y + 4}) scale(${k})` }, structure(id)), text(x + w / 2, y + hgt - 8, '', { class: 'tag', 'font-size': 17 }));
}
const dot = (id, n, x, y) => spot(id, n, s('circle', { cx: x, cy: y, r: 27 }), text(x, y + 8, n, { class: 'num', 'font-size': 23, 'font-weight': 700 }));
function nameBox(x, y, label, w) {
  w ||= Math.max(110, label.length * 12.5 + 18);
  const words = label.length * 12 <= w - 12 ? [label] : label.includes('Bisphospho') ? label.split(/(?<=Bisphospho)/).map((t, i) => (i ? t : t + '-')) : label.split(/ (?=[^ ]*$)/);
  const hh = words.length > 1 ? 32 : 28;
  return s('g', {}, s('rect', { x: x - w / 2, y: y - hh, width: w, height: hh * 2, rx: 6, fill: '#e4ebf6' }), words.map((t, i) => text(x, y + 8 + (i - (words.length - 1) / 2) * 25, t, { 'font-size': 22 })));
}
const ring = (i, n, cx, cy, rx, ry) => { const a = (i / n) * 2 * Math.PI - Math.PI / 2; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; };
const numbered = (list) => Object.fromEntries(list.map((n, i) => ['e' + (i + 1), n]));

const cards = (ids, names) => () => h('div', { class: 'mols' }, shuffle(ids).map((id, i) => h('button', { type: 'button', class: 'spot mol', 'data-id': id, 'aria-label': `Structure ${i + 1}` }, picture(id), h('span', { class: 'tag' }))));

function tcaBoard(mode) {
  const W = 760, H = 760, c = 380, mol = mode === 'mol', out = [s('circle', { cx: c, cy: c, r: 285, fill: 'none', stroke: LINE, 'stroke-width': 3 })];
  for (let i = 0; i < 8; i++) { // direction ticks, clockwise
    const a = ((i + (mol ? .5 : .74)) / 8) * 2 * Math.PI - Math.PI / 2, x = c + 285 * Math.cos(a), y = c + 285 * Math.sin(a);
    out.push(s('path', { d: 'M-9 -9 9 0 -9 9z', fill: LINE, transform: `translate(${x} ${y}) rotate(${(a * 180) / Math.PI + 90})` }));
  }
  TCA.forEach(([id, name], i) => {
    const [x, y] = ring(i, 8, c, c, 285, mol ? 305 : 285);
    out.push(mol ? molBox(id, i + 1, x - 92, y - 69, 184, 138) : nameBox(x, y, name));
  });
  if (!mol) TCA_ENZ.forEach((_, i) => { const [x, y] = ring(i + .5, 8, c, c, 285, 285); out.push(dot('e' + (i + 1), i + 1, x, y)); });
  out.push(text(c, c - 8, 'Citric acid cycle', { 'font-size': 30, 'font-weight': 700 }), text(c, c + 24, 'Mitochondrial matrix', { fill: '#4c5680' }));
  out.push(mol ? null : text(c, c + 60, 'Acetyl-CoA joins at the top left', { fill: '#4c5680' }));
  return board(W, H, out);
}

function glyBoard(mode) {
  const mol = mode === 'mol', bw = mol ? 285 : 255, bh = mol ? 170 : 64, gapY = mol ? 62 : 96, L = 15 + bw / 2, R = 685 - bw / 2;
  // each entry: index into GLY, column, row
  const at = [[0, 0, 0], [1, 1, 0], [2, 1, 1], [3, 0, 1], [4, 0, 2], [5, 1, 2], [6, 0, 3], [7, 1, 3], [8, 1, 4], [9, 0, 4], [10, 0, 5]];
  const P = at.map(([, col, row]) => [col ? R : L, 10 + bh / 2 + row * (bh + gapY)]);
  const out = [], half = bh / 2 + 4, side = bw / 2 + 4;
  const link = (a, b, both) => { const [x1, y1] = P[a], [x2, y2] = P[b]; if (y1 === y2) { const d = x2 > x1 ? 1 : -1; out.push(arrow(`M${x1 + d * side} ${y1}H${x2 - d * side}`, both)); } else out.push(arrow(`M${x1} ${y1 + half}V${y2 - half}`, both)); };
  [[0, 1], [1, 2], [2, 3], [3, 4], [4, 6], [6, 7], [7, 8], [8, 9], [9, 10]].forEach(([a, b]) => link(a, b)); link(4, 5, true);
  out.push(arrow(`M${L + bw / 2 - 20} ${P[3][1] + half}L${R - bw / 2 + 20} ${P[5][1] - half}`));
  if (mol) GLY.forEach(([id], i) => out.push(molBox(id, i + 1, P[i][0] - bw / 2, P[i][1] - bh / 2, bw, bh)));
  else {
    GLY.forEach(([, name], i) => out.push(nameBox(P[i][0], P[i][1], name, bw)));
    const mid = (a, b) => [(P[a][0] + P[b][0]) / 2, (P[a][1] + P[b][1]) / 2];
    [mid(0, 1), mid(1, 2), mid(2, 3), [P[3][0] + 0, mid(3, 4)[1]], mid(4, 5), mid(4, 6), mid(6, 7), mid(7, 8), mid(8, 9), mid(9, 10)].forEach(([x, y], i) => out.push(dot('e' + (i + 1), i + 1, x, y)));
  }
  return board(700, P[10][1] + bh / 2 + 10, out);
}

function etcBoard() {
  const top = 190, bot = 300, out = [];
  out.push(s('rect', { x: 0, y: 0, width: 960, height: top, fill: '#fdf3e4' }), s('rect', { x: 0, y: bot, width: 960, height: 190, fill: '#e4ebf6' }));
  for (let x = 10; x < 960; x += 20) out.push(s('g', { stroke: '#d9a441', 'stroke-width': 2 }, s('path', { d: `M${x - 3} ${top + 8}v42M${x + 3} ${top + 8}v42M${x - 3} ${bot - 8}v-42M${x + 3} ${bot - 8}v-42` }), s('circle', { cx: x, cy: top + 2, r: 8, fill: '#e8bd6c' }), s('circle', { cx: x, cy: bot - 2, r: 8, fill: '#e8bd6c' })));
  const blob = (id, n, d, cx, cy) => spot(id, n, s('path', { d }), text(cx, cy, n, { class: 'num', 'font-size': 30, 'font-weight': 700 }));
  const up = (x) => arrow(`M${x} ${bot + 60}V${top - 62}`);
  out.push(up(172), up(547), up(724));
  out.push(blob('c1', 1, 'M60 180q0-22 24-22h52q24 0 24 22v110h20q24 0 24 24v66q0 22-24 22H84q-24 0-24-22z', 118, 290));
  out.push(blob('c2', 2, 'M262 262q0-18 20-18h50q20 0 20 18v82q0 22-22 22h-46q-22 0-22-22z', 307, 316));
  out.push(blob('q', 3, 'M388 245a27 27 0 1 0 54 0a27 27 0 1 0-54 0z', 415, 256));
  out.push(blob('c3', 4, 'M468 176q0-24 24-24h20q24 0 24 24v158q0 24-24 24h-20q-24 0-24-24z', 502, 266));
  out.push(blob('cyt', 5, 'M571 146a30 30 0 1 0 60 0a30 30 0 1 0-60 0z', 601, 157));
  out.push(blob('c4', 6, 'M654 176q0-24 24-24h10q24 0 24 24v138q0 24-24 24h-10q-24 0-24-24z', 683, 260));
  out.push(blob('syn', 7, 'M812 178h72v124h-16v34q46 12 46 58q0 54-66 54t-66-54q0-46 46-58v-34h-16z', 848, 402));
  out.push(blob('ims', 8, 'M762 28h176v56H762z', 850, 67), blob('mat', 9, 'M330 412h176v56H330z', 418, 451));
  out.push(text(118, 440, 'NADH → NAD⁺'), text(307, 396, 'Succinate → fumarate', { 'font-size': 16 }), text(683, 384, '½O₂ → H₂O'), text(848, 474, 'ADP + Pi → ATP'));
  [172, 547, 724].forEach((x) => out.push(text(x, 118, 'H⁺', { 'font-weight': 700, fill: RED })));
  out.push(s('path', { d: 'M930 120V400', stroke: RED, fill: 'none', 'stroke-width': 2, 'stroke-dasharray': '5 6' }), text(930, 112, 'H⁺', { 'font-weight': 700, fill: RED }));
  return board(960, 490, out);
}

function ureaBoard() {
  const c = 420, cy = 360, out = [];
  out.push(s('rect', { x: 0, y: 0, width: 760, height: 215, fill: '#fdf3e4' }), s('rect', { x: 0, y: 215, width: 760, height: 465, fill: '#eef3fa' }), s('path', { d: 'M0 215H760', stroke: '#d9a441', 'stroke-width': 5, 'stroke-dasharray': '14 5' }));
  out.push(text(12, 28, 'Mitochondrial matrix', { 'text-anchor': 'start', fill: '#4c5680' }), text(12, 668, 'Cytosol', { 'text-anchor': 'start', fill: '#4c5680' }));
  const box = (id, n, x, y) => spot(id, n, s('rect', { x: x - 95, y: y - 28, width: 190, height: 56, rx: 6 }), text(x, y + 7, String.fromCharCode(64 + n), { class: 'tag', 'font-size': 21, 'font-weight': 700 }));
  out.push(nameBox(115, 140, 'HCO₃⁻ + NH₄⁺', 180), nameBox(385, 82, 'Carbamoyl phosphate', 170), nameBox(668, 340, 'Aspartate + ATP', 150));
  out.push(arrow('M207 132Q250 90 296 84'), arrow('M385 118Q392 165 440 170'), arrow('M250 300Q270 205 440 178'), arrow('M540 204V524'), arrow('M668 376Q655 415 575 420'), arrow('M443 558H340'), arrow('M240 528V364'), arrow('M225 445H200'), arrow('M390 560Q392 625 440 630'));
  out.push(box('orn', 1, 240, 332), box('cit', 2, 540, 172), box('ass', 3, 540, 558), box('arg', 4, 240, 558), box('urea', 5, 101, 445), box('fum', 6, 540, 632));
  out.push(dot('e1', 1, 246, 100), dot('e2', 2, 378, 186), dot('e3', 3, 540, 365), dot('e4', 4, 390, 558), dot('e5', 5, 240, 445));
  return board(760, 680, out);
}

const LOCATE = [
  { id: 'amino-acids', title: 'Amino acid structures', about: 'Find each of the 20 amino acids by its structure.', items: AA, board: cards(Object.keys(AA)), art: 'trp' },
  { id: 'krebs-structures', title: 'Krebs cycle molecules', about: 'Eight structures on the wheel. Find each intermediate.', items: Object.fromEntries(TCA), board: () => tcaBoard('mol'), art: 'citrate' },
  { id: 'krebs-enzymes', title: 'Krebs cycle enzymes', about: 'Find the step each enzyme runs.', items: numbered(TCA_ENZ), board: () => tcaBoard('enz'), key: true },
  { id: 'glycolysis-structures', title: 'Glycolysis molecules', about: 'From glucose to pyruvate, by structure.', items: Object.fromEntries(GLY), board: () => glyBoard('mol'), art: 'fbp' },
  { id: 'glycolysis-enzymes', title: 'Glycolysis enzymes', about: 'Ten steps, ten enzymes.', key: true, board: () => glyBoard('enz'),
    items: numbered(['Hexokinase', 'Phosphoglucose isomerase', 'Phosphofructokinase-1', 'Aldolase', 'Triose phosphate isomerase', 'Glyceraldehyde-3-phosphate dehydrogenase', 'Phosphoglycerate kinase', 'Phosphoglycerate mutase', 'Enolase', 'Pyruvate kinase']) },
  { id: 'electron-transport', title: 'Electron transport chain', about: 'Find the complexes and carriers in the inner membrane.', key: true, board: etcBoard, wide: true,
    items: { c1: 'Complex I (NADH dehydrogenase)', c2: 'Complex II (succinate dehydrogenase)', q: 'Coenzyme Q (ubiquinone)', c3: 'Complex III (cytochrome bc₁)', cyt: 'Cytochrome c', c4: 'Complex IV (cytochrome c oxidase)', syn: 'ATP synthase', ims: 'Intermembrane space', mat: 'Mitochondrial matrix' } },
  { id: 'urea-cycle', title: 'Urea cycle', about: 'Letters are molecules, numbers are enzymes.', key: true, board: ureaBoard,
    items: { orn: 'Ornithine', cit: 'Citrulline', ass: 'Argininosuccinate', arg: 'Arginine', urea: 'Urea', fum: 'Fumarate', e1: 'Carbamoyl phosphate synthetase I', e2: 'Ornithine transcarbamylase', e3: 'Argininosuccinate synthetase', e4: 'Argininosuccinate lyase', e5: 'Arginase' } },
  { id: 'nucleic-acids', title: 'Bases and sugars of DNA and RNA', about: 'Find the five bases and two sugars.', board: cards(['adenine', 'guanine', 'cytosine', 'thymine', 'uracil', 'ribose', 'deoxyribose']), art: 'guanine',
    items: { adenine: 'Adenine', guanine: 'Guanine', cytosine: 'Cytosine', thymine: 'Thymine', uracil: 'Uracil', ribose: 'Ribose', deoxyribose: 'Deoxyribose' } },
];
const OTHER = [
  { id: 'amino-acid-sorter', type: 'Sort', play: playSort, title: 'Amino acid sorter', about: 'Put each side chain in its group at pH 7.', art: 'arg', total: 20, note: 'Groups follow Lehninger. Some books place glycine, tyrosine or histidine differently.',
    bins: { 'Nonpolar, aliphatic': ['gly', 'ala', 'val', 'leu', 'ile', 'met', 'pro'], Aromatic: ['phe', 'tyr', 'trp'], 'Polar, uncharged': ['ser', 'thr', 'cys', 'asn', 'gln'], 'Positively charged': ['lys', 'arg', 'his'], 'Negatively charged': ['asp', 'glu'] } },
  { id: 'glycolysis-order', type: 'Order', play: playOrder, title: 'Build glycolysis', about: 'Tap the molecules in order, from glucose to pyruvate.', art: 'pep', steps: GLY.filter(([id]) => id !== 'dhap').map(([, n]) => n) },
  { id: 'heme-order', type: 'Order', play: playOrder, title: 'Build heme', about: 'Put heme synthesis in the right order.', steps: ['Glycine + succinyl-CoA', 'δ-Aminolevulinate (ALA)', 'Porphobilinogen', 'Hydroxymethylbilane', 'Uroporphyrinogen III', 'Coproporphyrinogen III', 'Protoporphyrinogen IX', 'Protoporphyrin IX', 'Heme'] },
  { id: 'sprint', type: 'Speed', play: playSprint, title: '60-second sprint', about: 'As many quiz questions as you can in one minute.' },
];

export function allGames(data) {
  const label = LOCATE.map((g) => ({ ...g, type: 'Diagram', play: playLocate, total: Object.keys(g.items).length }));
  const match = data.games.map((g) => ({ ...g, type: 'Match', play: playMatch, total: g.pairs.length }));
  const o = Object.fromEntries(OTHER.map((g) => [g.id, { ...g, total: g.total || g.steps?.length }]));
  return [...label, o['amino-acid-sorter'], o['glycolysis-order'], o['heme-order'], ...match, o.sprint];
}

/* Small pictures for the game list */
export function thumb(g) {
  if (g.art) return picture(g.art);
  if (g.type === 'Diagram') { const b = g.board(); b.querySelectorAll('.spot').forEach((x) => { x.removeAttribute('tabindex'); x.removeAttribute('role'); x.removeAttribute('aria-label'); }); b.setAttribute('aria-hidden', 'true'); b.removeAttribute('role'); return b; }
  if (g.type === 'Match') return h('span', { class: 'pairs', 'aria-hidden': 'true' }, g.pairs.slice(0, 3).map(([a, b], i) => [h('i', {}, a), h('i', { class: 'r' }, g.pairs[(i + 1) % Math.min(3, g.pairs.length)][1])]));
  if (g.type === 'Order') return s('svg', { viewBox: '0 0 220 150', 'aria-hidden': 'true' }, arrowDefs(), [0, 1, 2].map((i) => [s('rect', { x: 20 + i * 45, y: 15 + i * 44, width: 90, height: 30, rx: 5, fill: ['#c9d6ee', '#8095d6', BLUE][i] })]));
  return s('svg', { viewBox: '0 0 220 150', 'aria-hidden': 'true' }, s('circle', { cx: 110, cy: 80, r: 52, fill: '#fff', stroke: BLUE, 'stroke-width': 7 }), s('path', { d: 'M110 80V44M110 80l24 16', stroke: RED, 'stroke-width': 6, 'stroke-linecap': 'round' }), s('path', { d: 'M97 16h26', stroke: BLUE, 'stroke-width': 9, 'stroke-linecap': 'round' }));
}

/* Playing */
const clock = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
let ticker = null;
export function stopGame() { clearInterval(ticker); ticker = null; }

export function gamePage(g, bank, lane) {
  const box = h('div', { class: 'wrap page' });
  const start = () => {
    stopGame();
    const marks = [], t0 = Date.now(), time = h('span', {}, '0:00'), laneBox = h('div', {}), status = h('div', { class: 'prompt', 'aria-live': 'polite' }), stage = h('div', { class: 'stage' });
    const api = {
      marks, status, stage, bank, total: g.total,
      seconds: () => (Date.now() - t0) / 1000,
      mark(ok) { marks.push(ok); if (ok) award(10); api.paint(); },
      paint() { laneBox.replaceChildren(lane(marks, api.total || Math.max(marks.length + 1, 20))); },
      finish: (extra) => finish(api, extra), time,
    };
    ticker = setInterval(() => { if (!box.isConnected) return stopGame(); time.textContent = clock(api.seconds()); }, 250);
    box.replaceChildren(h('div', { class: 'head' }, h('h1', { tabindex: -1, style: 'font-size:1.6rem' }, g.title), h('a', { href: '#/games' }, 'All games')),
      h('div', { class: 'playbar' }, status, time), laneBox, stage, g.note ? h('p', { class: 'muted small', style: 'margin-top:1rem' }, g.note) : '');
    api.paint(); g.play(g, api);
  };
  function finish(api, extra) {
    const sec = api.seconds(), ok = api.marks.filter(Boolean).length, sprint = g.type === 'Speed', pct = Math.round((100 * ok) / (api.marks.length || 1));
    stopGame();
    const all = store.get('games', {}), old = all[g.id], score = sprint ? ok : pct;
    const better = !old || score > old.score || (score === old.score && !sprint && sec < old.sec);
    if (better) { all[g.id] = { score, sec: Math.round(sec) }; store.set('games', all); }
    const panel = h('div', { class: 'done', role: 'status' }, h('p', { class: 'score' }, sprint ? ok : `${pct}%`),
      h('div', {}, h('h2', {}, sprint ? `${ok} correct out of ${api.marks.length} answered` : pct === 100 ? 'Every one right first time' : `${ok} of ${api.marks.length} right first time`),
        h('p', {}, `${sprint ? '' : `Time ${clock(sec)}. `}${better ? (old ? 'That is your new best.' : 'This is your first score here.') : `Your best is ${bestText(g, old)}.`}`),
        extra || '', h('div', { class: 'row', style: 'margin-top:1rem' }, h('button', { class: 'btn', onclick: () => { start(); box.querySelector('h1').focus(); } }, 'Play again'), h('a', { class: 'btn plain', href: '#/games' }, 'Choose another game'))));
    if (sprint ? ok >= 5 : pct >= 80) burst();
    api.status.replaceChildren('Finished');
    api.stage.before(panel); panel.querySelector('.btn').focus({ preventScroll: true }); box.querySelector('h1').scrollIntoView({ block: 'center' });
  }
  start();
  return box;
}
export const bestText = (g, b) => (g.type === 'Speed' ? `${b.score} correct` : `${b.score}% in ${clock(b.sec)}`);

function playLocate(g, api) {
  const el = g.board(), order = shuffle(Object.keys(g.items)), key = {};
  let i = 0, misses = 0;
  const spots = Object.fromEntries([...el.querySelectorAll('.spot')].map((x) => [x.dataset.id, x]));
  const labelOf = (id) => spots[id].getAttribute('aria-label').replace(/\D/g, '');
  const legend = g.key ? h('ol', { class: 'key' }, Object.keys(g.items).map((id) => (key[id] = h('li', {}, h('b', {}, spots[id].querySelector('.tag')?.textContent || labelOf(id)), h('span', {}, ''))))) : null;
  const ask = (msg) => api.status.replaceChildren(h('span', {}, 'Find '), h('strong', {}, g.items[order[i]]), msg ? h('em', {}, msg) : '');
  function hit(sp) {
    const id = sp.dataset.id, want = order[i];
    if (!want || sp.classList.contains('found')) return;
    if (id !== want) {
      misses++; sp.classList.add('miss'); setTimeout(() => sp.classList.remove('miss'), 500);
      if (misses >= 2) { spots[want].classList.add('hint'); ask('It is the highlighted one'); } else ask('Not that one. Try once more');
      return;
    }
    sp.classList.remove('hint'); sp.classList.add('found', misses ? 'late' : 'first');
    sp.setAttribute('aria-label', g.items[id]);
    if (g.key) key[id].lastChild.textContent = g.items[id]; else sp.querySelector('.tag').textContent = g.items[id];
    api.mark(!misses); misses = 0; i++;
    if (i < order.length) ask(); else api.finish();
  }
  Object.values(spots).forEach((sp) => {
    sp.addEventListener('click', () => hit(sp));
    if (sp.tagName !== 'BUTTON') sp.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hit(sp); } });
  });
  api.stage.append(g.wide ? h('div', { class: 'scroll' }, el) : el, legend || '');
  ask();
}

function playMatch(g, api) {
  const pairs = shuffle(g.pairs); let round = 0;
  const size = 5, rounds = Math.ceil(pairs.length / size), left = h('div', {}), right = h('div', {});
  api.stage.append(h('div', { class: 'match' }, left, right));
  function deal() {
    const set = pairs.slice(Math.floor((round * pairs.length) / rounds), Math.floor(((round + 1) * pairs.length) / rounds));
    let pick = null, open = set.length; const missed = new Set();
    api.status.replaceChildren(h('span', {}, 'Pick one from each side that belong together'), h('em', { class: 'calm' }, `Round ${round + 1} of ${rounds}`));
    const tile = (txt, side, pair) => h('button', { type: 'button', class: 'tile', 'aria-pressed': 'false', onclick: (e) => {
      const b = e.currentTarget;
      if (b.disabled) return;
      if (!pick || pick.side === side) { pick?.b.setAttribute('aria-pressed', 'false'); pick = pick?.b === b ? null : { b, side, pair }; if (pick) b.setAttribute('aria-pressed', 'true'); return; }
      const other = pick; pick = null; other.b.setAttribute('aria-pressed', 'false');
      // Two different pairs may share the same answer text, so compare what is written.
      const a = side ? other.pair : pair, z = side ? pair : other.pair;
      if (a[1] === z[1]) { [b, other.b].forEach((x) => { x.disabled = true; x.classList.add('found'); }); api.mark(!missed.has(a)); if (!--open) setTimeout(() => { if (++round < rounds) deal(); else api.finish(); }, 500); }
      else { missed.add(a); [b, other.b].forEach((x) => { x.classList.add('miss'); setTimeout(() => x.classList.remove('miss'), 500); }); }
    } }, rich(txt));
    left.replaceChildren(...set.map((p) => tile(p[0], 0, p))); right.replaceChildren(...shuffle(set).map((p) => tile(p[1], 1, p)));
  }
  deal();
}

function playSort(g, api) {
  const queue = shuffle(Object.values(g.bins).flat()); let i = 0, missed = false;
  const card = h('div', { class: 'sortcard' }), bins = {};
  const next = () => { missed = false; card.replaceChildren(picture(queue[i]), h('strong', {}, AA[queue[i]])); api.status.replaceChildren(h('span', {}, 'Which group is this side chain in?')); };
  const row = h('div', { class: 'bins' }, Object.entries(g.bins).map(([name, ids]) => {
    const got = h('span', { class: 'got' });
    return (bins[name] = h('button', { type: 'button', class: 'bin', onclick: (e) => {
      const id = queue[i], b = e.currentTarget; if (!id) return;
      if (!ids.includes(id)) { missed = true; b.classList.add('miss'); setTimeout(() => b.classList.remove('miss'), 500); api.status.replaceChildren(h('span', {}, `${AA[id]} does not belong there.`), h('em', {}, 'Try another group')); return; }
      got.append(h('i', { class: missed ? 'late' : '' }, AA[id])); api.mark(!missed); i++;
      if (i < queue.length) next(); else { card.remove(); api.finish(); }
    } }, h('b', {}, name), got));
  }));
  api.stage.append(h('div', { class: 'sort' }, card, row)); next();
}

function playOrder(g, api) {
  let i = 0, missed = false; const built = h('ol', { class: 'built' });
  const ask = (m) => api.status.replaceChildren(h('span', {}, i ? 'What comes next?' : 'What comes first?'), m ? h('em', {}, m) : '');
  const pool = h('div', { class: 'pool' }, shuffle(g.steps).map((name) => h('button', { type: 'button', class: 'tile', onclick: (e) => {
    const b = e.currentTarget;
    if (name !== g.steps[i]) { missed = true; b.classList.add('miss'); setTimeout(() => b.classList.remove('miss'), 500); return ask('Not yet. Something comes before it'); }
    b.remove(); built.append(h('li', { class: missed ? 'late' : '' }, name)); api.mark(!missed); missed = false; i++;
    if (i < g.steps.length) { ask(); pool.querySelector('button')?.focus({ preventScroll: true }); } else api.finish();
  } }, name)));
  api.stage.append(h('div', { class: 'order' }, built, pool)); ask();
}

function playSprint(g, api) {
  const qs = shuffle(api.bank.questions); let i = 0, over = false; api.total = 0;
  const end = () => { if (over) return; over = true; stage.querySelectorAll('button').forEach((b) => { b.disabled = true; }); api.finish(); };
  const stage = h('div', { class: 'narrow' }); api.stage.append(stage);
  stopGame();
  ticker = setInterval(() => { if (!stage.isConnected) return stopGame(); const left = Math.max(0, 60 - api.seconds()); api.time.textContent = clock(Math.ceil(left)); if (!left) end(); }, 200);
  function next() {
    if (over || i >= qs.length) return end();
    const q = qs[i++]; let answered = false; api.status.replaceChildren(h('span', {}, `${api.marks.filter(Boolean).length} correct so far`));
    const btns = (q.options.some((o) => /\babove\b/i.test(o)) ? [...q.options.keys()] : shuffle(q.options.keys())).map((j) => h('button', { type: 'button', class: 'tile', 'data-j': j, onclick: (e) => {
      if (answered || over) return; answered = true; const ok = j === q.answer;
      api.mark(ok); btns.find((b) => +b.dataset.j === q.answer).classList.add('found'); if (!ok) e.currentTarget.classList.add('miss');
      setTimeout(next, ok ? 250 : 1100);
    } }, rich(q.options[j])));
    stage.replaceChildren(h('h2', { class: 'stem' }, rich(q.question)), h('div', { class: 'pool' }, btns));
  }
  next();
}
