// Lab calculators. Each has fields and a calc() that returns {answer, steps, plot?} or throws a message for the reader.
import { h } from './common.js';

const fmt = (x) => {
  if (!Number.isFinite(x)) throw new Error('Those values do not give a finite answer. Check for a zero.');
  if (x === 0) return '0';
  const a = Math.abs(x);
  if (a >= 1e6 || a < 1e-3) {
    const [m, e] = x.toExponential(3).split('e');
    const sup = String(+e).replace(/[-\d]/g, (c) => '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'['-0123456789'.indexOf(c)]);
    return `${+m} × 10${sup}`;
  }
  return String(+x.toPrecision(5));
};
const positive = (v, name) => { if (!(v > 0)) throw new Error(`${name} must be greater than zero.`); };
const list = (s) => {
  const parts = s.split(/[\s,;]+/).filter(Boolean);
  const nums = parts.map(Number);
  if (nums.some(Number.isNaN)) throw new Error('Use numbers separated by commas, such as 1.2, 1.5, 1.3.');
  return nums;
};
const mass = { g: 1, mg: 1e-3, 'µg': 1e-6, ng: 1e-9 };
const units = {
  M: ['conc', 1], mM: ['conc', 1e-3], 'µM': ['conc', 1e-6], nM: ['conc', 1e-9],
  g: ['mass', 1], mg: ['mass', 1e-3], 'µg': ['mass', 1e-6], ng: ['mass', 1e-9],
  L: ['volume', 1], mL: ['volume', 1e-3], 'µL': ['volume', 1e-6],
  kJ: ['energy', 1], kcal: ['energy', 4.184],
};

export const TOOLS = [
  { id: 'dilution', name: 'Dilution', about: 'How much stock to take for a dilution. C₁V₁ = C₂V₂. Use the same concentration unit for both.',
    fields: [['c1', 'Stock concentration (C₁)', '100'], ['c2', 'Final concentration (C₂)', '5'], ['v2', 'Final volume (V₂)', '50']],
    calc({ c1, c2, v2 }) {
      positive(c1, 'Stock concentration'); positive(c2, 'Final concentration'); positive(v2, 'Final volume');
      if (c2 > c1) throw new Error('The final concentration cannot be higher than the stock.');
      const v1 = (c2 * v2) / c1;
      return { answer: `Take ${fmt(v1)} of stock, add ${fmt(v2 - v1)} of solvent`, steps: `V₁ = C₂V₂ / C₁ = (${c2} × ${v2}) / ${c1}. Volumes are in the unit you used for V₂.` };
    } },
  { id: 'solution', name: 'Mass for a solution', about: 'How much solid to weigh out.',
    fields: [['mw', 'Molecular weight (g/mol)', '58.44'], ['c', 'Concentration (mM)', '150'], ['v', 'Volume (mL)', '500']],
    calc({ mw, c, v }) {
      positive(mw, 'Molecular weight'); positive(c, 'Concentration'); positive(v, 'Volume');
      return { answer: `${fmt((mw * c * v) / 1e6)} g`, steps: `mass = MW × C × V = ${mw} × ${fmt(c / 1000)} M × ${fmt(v / 1000)} L` };
    } },
  { id: 'ph', name: 'pH and pOH', about: 'From a hydrogen ion concentration, at 25 °C.',
    fields: [['h', '[H⁺] in M (1e-7 is fine)', '1e-7']],
    calc({ h: c }) {
      positive(c, '[H⁺]'); const pH = -Math.log10(c);
      return { answer: `pH ${pH.toFixed(2)}, pOH ${(14 - pH).toFixed(2)}`, steps: `pH = −log₁₀[H⁺]. [OH⁻] = Kw / [H⁺] = ${fmt(1e-14 / c)} M` };
    } },
  { id: 'buffer', name: 'Buffer pH', about: 'Henderson–Hasselbalch equation.',
    fields: [['pka', 'pKa', '7.2'], ['a', '[A⁻], conjugate base', '60'], ['ha', '[HA], weak acid', '40']],
    calc({ pka, a, ha }) {
      positive(a, '[A⁻]'); positive(ha, '[HA]');
      return { answer: `pH ${(pka + Math.log10(a / ha)).toFixed(2)}`, steps: `pH = pKa + log₁₀([A⁻]/[HA]) = ${pka} + log₁₀(${a}/${ha})` };
    } },
  { id: 'beer', name: 'Beer–Lambert', about: 'Concentration from absorbance.',
    fields: [['a', 'Absorbance', '0.62'], ['e', 'Extinction coefficient (M⁻¹cm⁻¹)', '6220'], ['l', 'Path length (cm)', '1']],
    calc({ a, e, l }) {
      positive(e, 'Extinction coefficient'); positive(l, 'Path length');
      const c = a / (e * l);
      return { answer: `${fmt(c)} M (${fmt(c * 1e6)} µM)`, steps: `c = A / (ε × l) = ${a} / (${e} × ${l})` };
    } },
  { id: 'mm', name: 'Michaelis–Menten', about: 'Initial velocity from Vmax, Km and substrate. Km and [S] need the same unit.',
    fields: [['vmax', 'Vmax', '100'], ['km', 'Km', '5'], ['s', '[S]', '10']],
    calc({ vmax, km, s }) {
      positive(vmax, 'Vmax'); positive(km, 'Km'); if (s < 0) throw new Error('[S] cannot be negative.');
      const v = (vmax * s) / (km + s);
      return { answer: `v₀ = ${fmt(v)}`, steps: `v₀ = Vmax[S] / (Km + [S]). The enzyme is running at ${fmt((100 * v) / vmax)}% of Vmax.` };
    } },
  { id: 'gibbs', name: 'Gibbs free energy', about: 'ΔG = ΔH − TΔS.',
    fields: [['dh', 'ΔH (kJ/mol)', '-40'], ['ds', 'ΔS (J/mol·K)', '-50'], ['t', 'Temperature (K)', '298']],
    calc({ dh, ds, t }) {
      positive(t, 'Temperature in kelvin'); const g = dh - (t * ds) / 1000;
      return { answer: `ΔG = ${fmt(g)} kJ/mol`, steps: g < 0 ? 'Negative, so the reaction is exergonic.' : g > 0 ? 'Positive, so the reaction is endergonic.' : 'Zero, so the reaction is at equilibrium.' };
    } },
  { id: 'units', name: 'Unit conversion', about: 'Concentration, mass, volume and energy.',
    fields: [['x', 'Value', '250'], ['from', 'From', 'µM', Object.keys(units)], ['to', 'To', 'mM', Object.keys(units)]],
    calc({ x, from, to }) {
      if (units[from][0] !== units[to][0]) throw new Error(`${from} is a ${units[from][0]} unit and ${to} is a ${units[to][0]} unit. Pick two of the same kind.`);
      return { answer: `${fmt((x * units[from][1]) / units[to][1])} ${to}`, steps: `${x} ${from}` };
    } },
  { id: 'stats', name: 'Mean and SD', about: 'For replicate readings. Uses the sample standard deviation (n − 1).',
    fields: [['d', 'Readings, separated by commas', '1.2, 1.5, 1.3', 'text']],
    calc({ d }) {
      const x = list(d); if (x.length < 2) throw new Error('Enter at least two readings.');
      const m = x.reduce((a, b) => a + b, 0) / x.length;
      const sd = Math.sqrt(x.reduce((a, b) => a + (b - m) ** 2, 0) / (x.length - 1));
      return { answer: `${fmt(m)} ± ${fmt(sd)}`, steps: `n = ${x.length}, SEM = ${fmt(sd / Math.sqrt(x.length))}${m ? `, CV = ${fmt((100 * sd) / Math.abs(m))}%` : ''}` };
    } },
  { id: 'curve', name: 'Standard curve', about: 'Fits a straight line to your standards, then reads an unknown from it.',
    fields: [['xs', 'Concentrations', '0, 10, 20, 30', 'text'], ['ys', 'Absorbances', '0.05, 0.15, 0.26, 0.35', 'text'], ['u', 'Absorbance of unknown (optional)', '0.20', 'optional']],
    calc({ xs, ys, u }) {
      const x = list(xs), y = list(ys), n = x.length;
      if (n !== y.length) throw new Error(`There are ${n} concentrations and ${y.length} absorbances. They need to match.`);
      if (new Set(x).size < 2) throw new Error('Enter at least two different concentrations.');
      const mx = x.reduce((a, b) => a + b) / n, my = y.reduce((a, b) => a + b) / n;
      const sxx = x.reduce((a, v) => a + (v - mx) ** 2, 0), sxy = x.reduce((a, v, i) => a + (v - mx) * (y[i] - my), 0), syy = y.reduce((a, v) => a + (v - my) ** 2, 0);
      const k = sxy / sxx, b = my - k * mx;
      const r2 = syy ? (sxy * sxy) / (sxx * syy) : 1;
      let steps = `R² = ${r2.toFixed(4)}`;
      if (u !== null) {
        if (!k) throw new Error('The line is flat, so an unknown cannot be read from it.');
        const c = (u - b) / k;
        steps += `. Unknown = ${fmt(c)}`;
        if (c < Math.min(...x) || c > Math.max(...x)) steps += ' (outside your standards, so treat it with care)';
      }
      return { answer: `y = ${fmt(k)}x ${b < 0 ? '−' : '+'} ${fmt(Math.abs(b))}`, steps, plot: { x, y, k, b } };
    } },
];

function plot({ x, y, k, b }) {
  const ns = 'http://www.w3.org/2000/svg';
  const mk = (t, a, txt) => { const e = document.createElementNS(ns, t); for (const i in a) e.setAttribute(i, a[i]); if (txt) e.textContent = txt; return e; };
  const x0 = Math.min(...x), x1 = Math.max(...x), all = [...y, k * x0 + b, k * x1 + b], y0 = Math.min(...all), y1 = Math.max(...all);
  const X = (v) => 55 + ((v - x0) / (x1 - x0)) * 420, Y = (v) => 205 - ((v - y0) / (y1 - y0 || 1)) * 180;
  const s = mk('svg', { viewBox: '0 0 500 250', role: 'img', 'aria-label': 'Standards with the fitted line' });
  const t = { 'font-size': 13, fill: '#4c5680' };
  s.append(mk('path', { d: 'M45 15V215H485', fill: 'none', stroke: '#8793b8' }),
    mk('line', { x1: X(x0), y1: Y(k * x0 + b), x2: X(x1), y2: Y(k * x1 + b), stroke: '#2a3fa0', 'stroke-width': 2.5 }),
    ...x.map((v, i) => mk('circle', { cx: X(v), cy: Y(y[i]), r: 5, fill: '#b3234a' })),
    mk('text', { x: 55, y: 235, ...t }, fmt(x0)), mk('text', { x: 475, y: 235, 'text-anchor': 'end', ...t }, fmt(x1)),
    mk('text', { x: 265, y: 235, 'text-anchor': 'middle', ...t }, 'Concentration'),
    mk('text', { x: 40, y: 209, 'text-anchor': 'end', ...t }, fmt(+y0.toPrecision(2))), mk('text', { x: 40, y: 29, 'text-anchor': 'end', ...t }, fmt(+y1.toPrecision(2))));
  return s;
}

export function toolForm(tool) {
  const out = h('div', { class: 'result', 'aria-live': 'polite' });
  const inputs = {};
  const run = () => {
    out.replaceChildren();
    try {
      const v = {};
      for (const [key, label, , kind] of tool.fields) {
        const raw = inputs[key].value.trim();
        if (Array.isArray(kind) || kind === 'text') { v[key] = raw; continue; }
        if (!raw && kind === 'optional') { v[key] = null; continue; }
        v[key] = raw === '' ? NaN : Number(raw.replace(',', '.').replace('−', '-'));
        if (Number.isNaN(v[key])) throw new Error(`Enter a number for ${label}.`);
      }
      const r = tool.calc(v);
      out.append(h('strong', {}, r.answer), h('span', {}, r.steps));
      if (r.plot) out.append(plot(r.plot));
    } catch (e) { out.append(h('span', {}, e.message)); }
  };
  const form = h('div', { class: 'form' }, h('div', { class: 'cols' }, tool.fields.map(([key, label, val, kind]) => {
    inputs[key] = Array.isArray(kind)
      ? h('select', { onchange: run }, kind.map((u) => h('option', { value: u, selected: u === val }, u)))
      : h('input', { type: 'text', value: val, inputmode: kind === 'text' ? 'text' : null, autocomplete: 'off', oninput: run });
    return h('label', { class: 'f' }, label, inputs[key]);
  })));
  run();
  return h('div', {}, h('h2', {}, tool.name), h('p', { class: 'muted' }, tool.about), form, out);
}
