// The editor. Changes are kept as drafts in this browser, then published by committing
// data/questions.json and data/games.json to the site's GitHub repository.
import { h, rich, getData, store } from './common.js';

const host = location.hostname.match(/^([^.]+)\.github\.io$/);
const OWNER = host ? host[1] : 'Biochemquiz';
const REPO = (host && location.pathname.split('/')[1]?.replace(/\.html$/, '') !== 'admin' && location.pathname.split('/')[1]) || 'biochemquiz';
const API = `https://api.github.com/repos/${OWNER}/${REPO}/contents/data/`;
const FILES = { questions: 'questions', games: 'games', site: 'settings' };

const main = document.getElementById('main'), bar = document.getElementById('bar');
let base = {};                         // what is published now
let drafts = store.get('drafts', []);  // [{kind, type: 'save' | 'delete', item}]
let tab = 'questions', editing = null, note = null;
const filter = { text: '', topic: '' };

/* GitHub */
let token = '';
try { token = sessionStorage.getItem('bch.token') || localStorage.getItem('bch.token') || ''; } catch { /* storage off */ }
function keepToken(t, remember) {
  token = t;
  try { sessionStorage.removeItem('bch.token'); localStorage.removeItem('bch.token'); if (t) (remember ? localStorage : sessionStorage).setItem('bch.token', t); } catch { /* storage off */ }
}
async function gh(url, opts = {}) {
  let r;
  try { r = await fetch(url, { ...opts, cache: 'no-store', headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}` } }); }
  catch { throw new Error('GitHub could not be reached. Check your connection and try again. Your drafts are safe.'); }
  if (r.ok) return r.json();
  if (r.status === 401) { keepToken(''); throw new Error('GitHub did not accept the access key. It may have expired. Connect again with a new one.'); }
  if (r.status === 403 || r.status === 404) throw new Error(`This access key cannot change ${OWNER}/${REPO}. It needs "Contents: Read and write" for that repository.`);
  if (r.status === 409 || r.status === 422) throw new Error('The site was changed somewhere else at the same moment. Press Publish again.');
  throw new Error(`GitHub answered with error ${r.status}. Try again in a minute. Your drafts are safe.`);
}
const decode = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), (c) => c.charCodeAt(0)));
const encode = (s) => { const b = new TextEncoder().encode(s); let o = ''; for (let i = 0; i < b.length; i += 8192) o += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(o); };
async function readFile(name) {
  const f = await gh(`${API}${name}.json`);
  if (!f.content) throw new Error(`${name}.json has grown too large for this editor.`);
  return { sha: f.sha, data: JSON.parse(decode(f.content)) };
}
async function load() {
  for (const name of Object.keys(FILES)) base[name] = token ? (await readFile(name)).data : await getData(name);
}

/* Drafts */
function apply(kind, data) {
  const list = [...data[FILES[kind]]];
  for (const d of drafts.filter((x) => x.kind === kind)) {
    const i = list.findIndex((x) => x.id === d.item.id);
    if (d.type === 'delete') { if (i >= 0) list.splice(i, 1); }
    else if (i >= 0) list[i] = d.item; else list.push(d.item);
  }
  return { ...data, [FILES[kind]]: list };
}
const current = (kind) => apply(kind, base[kind])[FILES[kind]];
function addDraft(kind, type, item) {
  drafts = drafts.filter((d) => !(d.kind === kind && d.item.id === item.id));
  if (type === 'save' || base[kind][FILES[kind]].some((x) => x.id === item.id)) drafts.push({ kind, type, item });
  if (!store.set('drafts', drafts)) note = { bad: true, text: 'This browser is not saving drafts. Publish before you close the page.' };
}
const newId = () => 'q' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const norm = (s) => s.toLowerCase().replace(/\s+/g, ' ').trim();
const topicName = (id) => base.questions.topics.find((t) => t.id === id)?.name || id;

async function publish(btn) {
  if (!token) { tab = 'connect'; note = { text: 'Connect to GitHub once, then you can publish.' }; return draw(true); }
  btn.disabled = true; btn.textContent = 'Publishing…';
  const total = drafts.length;
  try {
    for (const kind of Object.keys(FILES)) {
      const n = drafts.filter((d) => d.kind === kind).length;
      if (!n) continue;
      const { sha, data } = await readFile(kind);        // always start from the newest published copy
      const next = apply(kind, data);
      await gh(`${API}${kind}.json`, { method: 'PUT', body: JSON.stringify({ message: `Update ${kind} (${n} ${n === 1 ? 'change' : 'changes'})`, content: encode(JSON.stringify(next, null, 1) + '\n'), sha }) });
      base[kind] = next;
      drafts = drafts.filter((d) => d.kind !== kind); store.set('drafts', drafts);
    }
    note = { text: `Published ${total} ${total === 1 ? 'change' : 'changes'}. The site updates in a minute or two.` };
  } catch (e) { note = { bad: true, text: e.message }; }
  draw(true);
}

/* CSV, in the column layout of the original Google Sheets */
function parseCSV(s) {
  const rows = [[]]; let cell = '', q = false;
  s = s.replace(/^\uFEFF/, '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { rows.at(-1).push(cell); cell = ''; }
    else if (c === '\n') { rows.at(-1).push(cell.replace(/\r$/, '')); cell = ''; rows.push([]); }
    else cell += c;
  }
  rows.at(-1).push(cell);
  const [head, ...body] = rows.filter((r) => r.some((c) => c.trim()));
  if (!head) return [];
  return body.map((r) => Object.fromEntries(head.map((k, i) => [k.trim().toLowerCase(), (r[i] || '').trim()])));
}
function importRows(rows, topic) {
  if (!rows.length || !('question' in rows[0])) throw new Error('No questions found. The first row must have the headings Question, Option1, Option2, Option3, Option4, CorrectAnswer, Explanation.');
  const seen = new Set(current('questions').map((q) => norm(q.question + q.options.join('|'))));
  let added = 0, dup = 0; const bad = [];
  rows.forEach((r, i) => {
    const slots = [r.option1, r.option2, r.option3, r.option4].map((o) => o || '');
    const c = (r.correctanswer || '').trim();
    const slot = /^[1-4]$/.test(c) ? c - 1 : /^[a-d]$/i.test(c) ? 'abcd'.indexOf(c.toLowerCase()) : slots.findIndex((o) => o && norm(o) === norm(c));
    if (!r.question || slots.filter(Boolean).length < 2 || !slots[slot]) { bad.push(i + 2); return; }
    const options = slots.filter(Boolean), key = norm(r.question + options.join('|'));
    if (seen.has(key)) { dup++; return; }
    seen.add(key); added++;
    addDraft('questions', 'save', { id: newId(), topic, question: r.question, options, answer: options.indexOf(slots[slot]), explanation: r.explanation || '' });
  });
  return `${added} new ${added === 1 ? 'question' : 'questions'} added to your drafts.` + (dup ? ` ${dup} already on the site, skipped.` : '') + (bad.length ? ` Rows with a missing question, option or answer, skipped: ${bad.join(', ')}.` : '');
}

/* Screens */
const field = (label, input, hint) => h('label', { class: 'f' }, label, hint ? h('small', {}, hint) : null, input);
const topicSelect = (value, extra) => h('select', {}, extra, base.questions.topics.map((t) => h('option', { value: t.id, selected: t.id === value }, t.name)));

function questionForm() {
  const q = editing || { topic: store.get('lastTopic', 'enz'), question: '', options: ['', '', '', ''], answer: -1, explanation: '' };
  const topic = topicSelect(q.topic), text = h('textarea', { value: q.question, oninput: show }), why = h('textarea', { value: q.explanation, oninput: show });
  const opts = [0, 1, 2, 3].map((i) => h('input', { type: 'text', value: q.options[i] || '', 'aria-label': `Option ${i + 1}`, oninput: show }));
  const picks = opts.map((_, i) => h('input', { type: 'radio', name: 'right', checked: q.answer === i, 'aria-label': `Option ${i + 1} is correct`, onchange: show }));
  const err = h('div', { role: 'alert' }), preview = h('div', { class: 'why' });
  function show() {
    err.replaceChildren();
    preview.replaceChildren(h('p', { class: 'stem' }, text.value ? rich(text.value) : 'Your question appears here as you type'), h('ul', { class: 'opts' }, opts.map((o, i) => o.value && h('li', {}, h('div', { class: 'opt' + (picks[i].checked ? ' right' : '') }, h('span', { class: 'k' }, 'ABCD'[i]), h('span', {}, rich(o.value)))))), h('p', { style: 'margin-top:.8rem' }, rich(why.value)));
  }
  function save() {
    const right = picks.findIndex((p) => p.checked), filled = opts.map((o) => o.value.trim());
    const options = filled.filter(Boolean);
    const fail = !text.value.trim() ? 'Write the question.' : options.length < 2 ? 'Fill in at least two options.' : right < 0 || !filled[right] ? 'Mark which option is correct.' : new Set(options.map(norm)).size < options.length ? 'Two options are the same.'
      : current('questions').some((x) => x.id !== q.id && norm(x.question + x.options.join('|')) === norm(text.value + options.join('|'))) ? 'This question is already on the site.' : null;
    if (fail) { err.replaceChildren(h('p', { class: 'notice bad' }, fail)); return; }
    addDraft('questions', 'save', { id: q.id || newId(), topic: topic.value, question: text.value.trim(), options, answer: options.indexOf(filled[right]), explanation: why.value.trim() });
    store.set('lastTopic', topic.value);
    note = { text: q.id ? 'Question updated as a draft.' : 'Question added as a draft. Add another, or publish.' };
    const was = !!q.id; editing = null; tab = was ? 'questions' : 'add'; draw(true);
  }
  show();
  return h('div', { class: 'two' }, h('div', { class: 'form' }, field('Topic', topic), field('Question', text, 'For formulas, write \\( K_m \\)'),
    h('fieldset', { style: 'border:0;padding:0;margin:0' }, h('legend', { style: 'font-weight:700;padding:0;margin-bottom:.5rem' }, 'Options. Select the correct one.'), h('div', { class: 'ans' }, opts.flatMap((o, i) => [picks[i], o]))),
    field('Explanation', why, 'Shown after the student answers'), err,
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: save }, q.id ? 'Save changes' : 'Add question'), q.id ? h('button', { class: 'btn plain', onclick: () => { editing = null; tab = 'questions'; draw(); } }, 'Cancel') : null)),
  h('div', {}, h('h3', { style: 'margin:1.25rem 0 .75rem' }, 'Preview'), preview));
}

function list(kind, title, sub) {
  const ul = h('ul', { class: 'items' }), count = h('p', { class: 'muted small' });
  const search = h('input', { type: 'search', placeholder: 'Search', 'aria-label': 'Search', value: filter.text, oninput: (e) => { filter.text = e.target.value; fill(); } });
  const sel = kind === 'questions' ? topicSelect(filter.topic, h('option', { value: '' }, 'All topics')) : null;
  if (sel) { sel.setAttribute('aria-label', 'Topic'); sel.value = filter.topic; sel.onchange = () => { filter.topic = sel.value; fill(); }; }
  function fill() {
    const t = norm(filter.text), hit = current(kind).filter((x) => (!sel || !filter.topic || x.topic === filter.topic) && (!t || norm(JSON.stringify(x)).includes(t))).reverse();
    count.textContent = hit.length > 100 ? `Showing the newest 100 of ${hit.length}. Search to narrow the list.` : `${hit.length} shown`;
    ul.replaceChildren(...hit.slice(0, 100).map((x) => h('li', {}, h('div', {}, title(x), h('div', { class: 'muted small' }, sub(x), drafts.some((d) => d.item.id === x.id) ? ', draft' : '')),
      h('div', { class: 'row' }, h('button', { onclick: () => { editing = x; tab = kind === 'questions' ? 'add' : 'addgame'; draw(true); } }, 'Edit'), h('button', { style: 'color:var(--ponceau)', onclick: () => { addDraft(kind, 'delete', x); note = { text: 'Removed as a draft. It stays on the site until you publish. To undo, discard your drafts.' }; draw(); } }, 'Delete')))));
  }
  fill();
  return h('div', {}, h('div', { class: 'cols' }, search, sel), h('div', { style: 'margin-top:1rem' }, count), ul);
}

function gameForm() {
  const g = editing || { title: '', about: '', pairs: [] };
  const title = h('input', { type: 'text', value: g.title }), about = h('input', { type: 'text', value: g.about });
  const pairs = h('textarea', { style: 'min-height:16rem', value: g.pairs.map((p) => p.join(' = ')).join('\n'), placeholder: 'Pepsin = Stomach\nTrypsin = Small intestine' }), err = h('div', { role: 'alert' });
  const save = () => {
    const lines = pairs.value.split('\n').map((l) => l.trim()).filter(Boolean), list = lines.map((l) => { const i = l.indexOf(' = '); return i < 1 ? null : [l.slice(0, i).trim(), l.slice(i + 3).trim()]; });
    const badLine = list.findIndex((p) => !p || !p[0] || !p[1]);
    const fail = !title.value.trim() ? 'Give the game a name.' : badLine >= 0 ? `This line needs " = " between the two halves: ${lines[badLine]}` : list.length < 3 ? 'Add at least three pairs.' : new Set(list.map((p) => norm(p[0]))).size < list.length ? 'Two pairs start with the same words.' : null;
    if (fail) { err.replaceChildren(h('p', { class: 'notice bad' }, fail)); return; }
    addDraft('games', 'save', { id: g.id || `${title.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40).replace(/^-|-$/g, '')}-${Date.now().toString(36)}`, title: title.value.trim(), about: about.value.trim(), pairs: list });
    note = { text: 'Game saved as a draft.' }; editing = null; tab = 'games'; draw(true);
  };
  return h('div', { class: 'form narrow' }, field('Name of the game', title), field('What the player does', about, 'One short sentence, such as: Match each enzyme to its organ.'), field('Pairs', pairs, 'One pair on each line, with " = " between the two halves'), err,
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: save }, g.id ? 'Save changes' : 'Add game'), h('button', { class: 'btn plain', onclick: () => { editing = null; tab = 'games'; draw(); } }, 'Cancel')));
}

function settings() {
  const v = current('site')[0], insta = h('input', { type: 'text', value: v.instagram ? '@' + v.instagram : '', placeholder: '@yourname', autocapitalize: 'none', autocomplete: 'off' }), email = h('input', { type: 'text', inputmode: 'email', value: v.email }), form = h('input', { type: 'url', value: v.form, placeholder: 'https://' }), err = h('div', { role: 'alert' });
  const save = () => {
    const name = insta.value.trim().replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/[/?].*$/, '');
    const fail = name && !/^[\w.]{1,30}$/.test(name) ? 'That does not look like an Instagram name. Use letters, numbers, dots and underscores.' : !/^\S+@\S+\.\S+$/.test(email.value.trim()) ? 'Check the email address.' : form.value.trim() && !/^https:\/\//.test(form.value.trim()) ? 'The form address must start with https://' : null;
    if (fail) { err.replaceChildren(h('p', { class: 'notice bad' }, fail)); return; }
    addDraft('site', 'save', { id: 'site', instagram: name, email: email.value.trim(), form: form.value.trim() }); note = { text: 'Settings saved as a draft. Publish to put them on the site.' }; draw(true);
  };
  return h('div', { class: 'form narrow' }, field('Instagram name', insta, 'Shown on the Connect page. Leave empty to hide it.'), field('Email for messages', email, 'Visible to everyone on the site'), field('Form service address (optional)', form, 'With a service such as Formspree, messages arrive without the visitor opening their email app.'), err, h('div', {}, h('button', { class: 'btn', onclick: save }, 'Save settings')));
}

function importer() {
  const topic = topicSelect(store.get('lastTopic', 'enz')), link = h('input', { type: 'url', placeholder: 'https://docs.google.com/spreadsheets/d/e/…' }), file = h('input', { type: 'file', accept: '.csv,text/csv' });
  const go = async (e) => {
    e.target.disabled = true;
    try {
      let csv;
      if (file.files[0]) csv = await file.files[0].text();
      else {
        const m = /^https:\/\/docs\.google\.com\/spreadsheets\/d\/e\/([\w-]+)/.exec(link.value.trim());
        if (!m) throw new Error('Paste the link from File > Share > Publish to web in Google Sheets, or choose a CSV file.');
        const gid = /[?&#]gid=(\d+)/.exec(link.value);
        const r = await fetch(`https://docs.google.com/spreadsheets/d/e/${m[1]}/pub?output=csv${gid ? `&single=true&gid=${gid[1]}` : ''}`).catch(() => null);
        if (!r?.ok) throw new Error('Google did not return the sheet. Check that it is still published to the web.');
        csv = await r.text();
      }
      note = { text: importRows(parseCSV(csv), topic.value) };
    } catch (x) { note = { bad: true, text: x.message }; }
    draw(true);
  };
  return h('div', { class: 'form narrow' }, h('p', {}, 'Bring in many questions at once from your Google Sheet. Keep the headings Question, Option1 to Option4, CorrectAnswer (1 to 4) and Explanation. Questions already on the site are skipped.'),
    field('Topic for these questions', topic), field('Published Google Sheet link', link), field('Or a CSV file', file), h('div', {}, h('button', { class: 'btn', onclick: go }, 'Import questions')));
}

function connect() {
  if (token) return h('div', { class: 'form narrow' }, h('p', {}, `Connected to ${OWNER}/${REPO}.`), h('div', {}, h('button', { class: 'btn danger', onclick: () => { keepToken(''); note = { text: 'Disconnected. The access key was removed from this browser.' }; draw(true); } }, 'Disconnect')));
  const key = h('input', { type: 'password', autocomplete: 'off' }), keep = h('input', { type: 'checkbox' });
  const go = async (e) => {
    if (!key.value.trim()) return key.focus();
    e.target.disabled = true; keepToken(key.value.trim(), keep.checked);
    try {
      const repo = await gh(`https://api.github.com/repos/${OWNER}/${REPO}`);
      if (repo.permissions && !repo.permissions.push) throw new Error(`This access key can read ${OWNER}/${REPO} but not change it. Set Contents to "Read and write".`);
      await load(); note = { text: 'Connected. You can publish now.' }; tab = 'add';
    } catch (x) { keepToken(''); note = { bad: true, text: x.message }; }
    draw(true);
  };
  const make = `https://github.com/settings/personal-access-tokens/new?name=BioChemHub+editor&target_name=${OWNER}&contents=write`;
  return h('div', { class: 'form narrow' }, h('p', {}, 'Publishing needs an access key from your GitHub account. You set it up once.'),
    h('ol', { class: 'steps' }, h('li', {}, 'Open ', h('a', { href: make, target: '_blank', rel: 'noopener' }, 'the new access key page on GitHub'), '.'), h('li', {}, `Under Repository access, choose "Only select repositories" and pick ${REPO}.`), h('li', {}, 'Under Permissions, check that Contents is set to "Read and write".'), h('li', {}, 'Press Generate token, copy it and paste it here.')),
    field('Access key', key, 'Treat it like a password. It is kept in this browser and sent only to GitHub.'), h('label', { class: 'row' }, keep, 'Stay connected on this computer'), h('div', {}, h('button', { class: 'btn', onclick: go }, 'Connect')));
}

function download(kind) {
  const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(apply(kind, base[kind]), null, 1)], { type: 'application/json' })), download: `${kind}.json` });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function draw(top) {
  const go = (t) => () => { if (t !== tab) filter.text = filter.topic = ''; tab = t; editing = null; note = null; draw(); };
  const tabs = [['add', editing && tab === 'add' ? 'Edit question' : 'Add question'], ['questions', `All questions (${current('questions').length})`], ['import', 'Import from Sheets'], ['games', `Matching games (${current('games').length})`], ['settings', 'Settings'], ['connect', token ? 'Connected' : 'Connect']];
  const view = { add: questionForm, questions: () => list('questions', (q) => rich(q.question), (q) => topicName(q.topic)), import: importer, connect, settings, addgame: gameForm,
    games: () => h('div', {}, h('button', { class: 'btn', style: 'margin-bottom:1.25rem', onclick: go('addgame') }, 'Add a matching game'), list('games', (g) => g.title, (g) => `${g.pairs.length} pairs`)) }[tab];
  main.replaceChildren(h('h1', {}, 'Editor'), h('div', { class: 'tabs', role: 'tablist' }, tabs.map(([id, l]) => h('button', { role: 'tab', 'aria-selected': String(id === tab || (id === 'games' && tab === 'addgame')), onclick: go(id) }, l))),
    ...(note ? [h('p', { class: 'notice' + (note.bad ? ' bad' : ''), role: 'status' }, note.text)] : []), view());
  bar.hidden = !drafts.length;
  if (drafts.length) {
    const kinds = [...new Set(drafts.map((d) => d.kind))];
    bar.replaceChildren(h('div', { class: 'wrap row' }, h('span', { style: 'margin-right:auto' }, `${drafts.length} unpublished ${drafts.length === 1 ? 'change' : 'changes'}`),
      h('button', { class: 'btn plain', onclick: (e) => { if (e.target.dataset.sure) { drafts = []; store.set('drafts', drafts); editing = null; note = { text: 'Drafts discarded.' }; draw(); } else { e.target.dataset.sure = 1; e.target.textContent = 'Press again to discard'; } } }, 'Discard'),
      token ? null : h('button', { class: 'btn plain', onclick: () => kinds.forEach(download) }, 'Download file'),
      h('button', { class: 'btn', onclick: (e) => publish(e.target) }, 'Publish')));
  }
  if (top) window.scrollTo(0, 0);
}

try { await load(); tab = 'add'; }
catch (e) { note = { bad: true, text: e.message }; tab = 'connect'; for (const k of Object.keys(FILES)) base[k] = await getData(k); }
draw();
