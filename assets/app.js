import { h, rich, getData, store, progress, award, burst, LEVELS } from './common.js';
import { cellExplorer } from './cell.js';
import { playground } from './playground.js';
import { allGames, gamePage, thumb, bestText, stopGame } from './games.js';
import { moleculeViewer } from './molecule.js';
import { TOOLS, toolForm } from './tools.js';

const main = document.getElementById('main');
// Instagram name, email and form address come from data/site.json (Settings in the editor).
let EMAIL = 'biochemhub2025@gmail.com', INSTAGRAM = '', FORM_ENDPOINT = '';
let bank, games, keyHandler = null;

const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const inTopic = (id) => (id === 'mixed' ? bank.questions : bank.questions.filter((q) => q.topic === id));
const topicName = (id) => (id === 'mixed' ? 'Mixed quiz' : bank.topics.find((t) => t.id === id)?.name || 'Quiz');
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

// Options are reordered each time, unless one of them refers to the others ("All of the above").
function optionOrder(q) {
  const idx = q.options.map((_, i) => i);
  return q.options.some((o) => /\b(above|below|these)\b/i.test(o)) ? idx : shuffle(idx);
}

function lane(marks, total, mini) {
  return h('div', { class: 'lane' + (mini ? ' mini' : ''), 'aria-hidden': 'true' },
    Array.from({ length: total }, (_, i) => h('i', { class: marks[i] === undefined ? (i === marks.length && !mini ? 'now' : '') : (marks[i] ? 'ok' : 'no') + (!mini && i === marks.length - 1 ? ' in' : '') })));
}

function questionCard(q, { onAnswer, heading = 'h2' }) {
  const order = optionOrder(q);
  const feedback = h('div', { 'aria-live': 'polite' });
  let done = false;
  const buttons = order.map((orig, i) => h('button', { class: 'opt', type: 'button', onclick: () => pick(i) },
    h('span', { class: 'k' }, 'ABCDEF'[i]), h('span', {}, rich(q.options[orig])), h('span', { class: 'mark' })));
  function pick(i) {
    if (done || !buttons[i]) return;
    done = true;
    const right = order[i] === q.answer;
    buttons.forEach((b, j) => {
      b.disabled = true;
      if (order[j] === q.answer) { b.classList.add('right'); b.lastChild.textContent = 'Correct answer'; }
      else if (j === i) { b.classList.add('wrong'); b.lastChild.textContent = 'Your answer'; }
    });
    feedback.append(h('div', { class: 'why' }, h('b', {}, right ? 'Correct' : 'Not quite'), rich(q.explanation || '')));
    onAnswer(right, order[i], feedback);
  }
  const el = h('div', {}, h(heading, { class: 'stem' }, rich(q.question)), h('ul', { class: 'opts' }, buttons.map((b) => h('li', {}, b))), feedback);
  return { el, pick };
}

/* Pages */

function topicList() {
  const best = store.get('best', {}), groups = [...new Set(bank.topics.map((t) => t.group || 'More topics'))];
  const row = (id, name, about, n) => h('li', {}, h('a', { class: 'topic', href: `#/quiz/${id}` },
    h('span', {}, h('b', {}, name), h('span', { class: 'muted small' }, about)),
    h('span', { class: 'n small' }, plural(n, 'question'), best[id] != null ? h('span', { class: 'best' }, `Best ${best[id]}%`) : null)));
  return [
    h('ul', { class: 'topics one' }, row('mixed', 'Mixed quiz', 'Questions from every topic', bank.questions.length)),
    groups.map((g) => {
      const list = bank.topics.filter((t) => (t.group || 'More topics') === g && inTopic(t.id).length);
      return list.length ? h('div', { class: 'group' }, h('h3', {}, g), h('ul', { class: 'topics' }, list.map((t) => row(t.id, t.name, t.about, inTopic(t.id).length)))) : null;
    }),
  ].flat();
}

function gameCard(g) {
  const best = store.get('games', {})[g.id];
  return h('li', {}, h('a', { class: 'game', href: `#/games/${g.id}` }, h('span', { class: 'art' }, thumb(g)),
    h('span', { class: 'info' }, h('b', {}, g.title), h('span', { class: 'muted' }, g.about), h('span', { class: 'foot small' }, best ? `Your best: ${bestText(g, best)}` : `${g.type} game${g.total ? `, ${g.total} to get` : ''}`))));
}

function gamesPage() {
  const list = h('ul', { class: 'games' }), kinds = ['All', ...new Set(games.map((g) => g.type))];
  const show = (k) => list.replaceChildren(...games.filter((g) => k === 'All' || g.type === k).map(gameCard));
  show('All');
  return h('div', { class: 'wrap page' }, h('h1', { tabindex: -1 }, 'Games'), h('p', { class: 'lede' }, 'Label a pathway, match pairs, sort, build or race the clock. Your best scores are saved in this browser.'),
    h('div', { class: 'seg', role: 'radiogroup', 'aria-label': 'Kind of game', style: 'margin-bottom:1.5rem' }, kinds.map((k) => h('label', {}, h('input', { type: 'radio', name: 'kind', checked: k === 'All', onchange: () => show(k) }), k))), list);
}

let draftMsg = null;
function feedbackForm() {
  const d = draftMsg || { kind: 'game', topic: '', message: '' }; draftMsg = null;
  const KINDS = [['game', 'I would like a game on a topic'], ['quiz', 'I would like a quiz on a topic'], ['question', 'I have a question'], ['mistake', 'I found a mistake'], ['other', 'Something else']];
  const name = h('input', { type: 'text', autocomplete: 'name', maxlength: 80 }), email = h('input', { type: 'email', autocomplete: 'email', maxlength: 120 });
  const kind = h('div', { class: 'kinds', role: 'radiogroup', 'aria-label': 'What is this about?' }, KINDS.map(([v, l]) => h('label', {}, h('input', { type: 'radio', name: 'fk', value: v, checked: v === d.kind }), h('span', {}, l))));
  const topic = h('input', { type: 'text', list: 'topicnames', maxlength: 120, placeholder: 'For example: signal transduction', value: d.topic ? topicName(d.topic) : '' }), names = h('datalist', { id: 'topicnames' }, bank.topics.map((t) => h('option', { value: t.name })));
  const msg = h('textarea', { style: 'min-height:8rem', maxlength: 1500, value: d.message }), out = h('div', { role: 'status' });
  const compose = () => { const k = KINDS.find(([v]) => v === form.querySelector('[name=fk]:checked').value)[1]; return { subject: `BioChemHub: ${k}`, text: [`About: ${k}`, topic.value.trim() && `Topic: ${topic.value.trim()}`, name.value.trim() && `Name: ${name.value.trim()}`, email.value.trim() && `Email: ${email.value.trim()}`, '', msg.value.trim()].filter((x) => x !== false && x !== undefined && x !== null).join('\n') }; };
  const say = (bad, ...k) => out.replaceChildren(h('p', { class: 'notice' + (bad ? ' bad' : '') }, k));
  async function send(e) {
    e.preventDefault();
    if (!msg.value.trim() && !topic.value.trim()) { say(true, 'Write a topic or a message first.'); return msg.focus(); }
    if (email.value && !email.checkValidity()) { say(true, 'Check the email address, or leave it empty.'); return email.focus(); }
    const m = compose();
    if (FORM_ENDPOINT) {
      btn.disabled = true;
      try { const r = await fetch(FORM_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ subject: m.subject, email: email.value.trim(), message: m.text }) }); if (!r.ok) throw 0; form.reset(); say(false, 'Sent. Thank you, we read every message.'); }
      catch { say(true, `The message was not sent. Try again, or email ${EMAIL}.`); }
      btn.disabled = false; return;
    }
    location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(m.subject)}&body=${encodeURIComponent(m.text)}`;
    const copy = h('button', { type: 'button', class: 'linkish', onclick: async () => { try { await navigator.clipboard.writeText(m.text); copy.textContent = 'Copied'; } catch { copy.textContent = 'Copying is blocked in this browser'; } } }, 'copy the message');
    say(false, 'Your email app should open with the message ready. Press Send there to finish. If nothing opened, ', copy, ` and email it to ${EMAIL}.`);
  }
  const btn = h('button', { class: 'btn', type: 'submit' }, FORM_ENDPOINT ? 'Send message' : 'Write the email');
  const form = h('form', { class: 'form', novalidate: true, onsubmit: send }, h('div', {}, h('p', { style: 'font-weight:700;margin-bottom:.5rem' }, 'What is this about?'), kind),
    h('label', { class: 'f' }, 'Topic', topic), names, h('label', { class: 'f' }, 'Your message', msg),
    h('div', { class: 'cols' }, h('label', { class: 'f' }, 'Name (optional)', name), h('label', { class: 'f' }, 'Email, if you want a reply', email)), out, h('div', {}, btn));
  return form;
}
const instaIcon = () => { const e = document.createElement('span'); e.className = 'camera'; e.setAttribute('aria-hidden', 'true'); return e; };
const links = () => h('div', { class: 'links' },
  INSTAGRAM ? h('a', { class: 'link insta', href: `https://www.instagram.com/${INSTAGRAM}/`, target: '_blank', rel: 'noopener' }, instaIcon(), h('span', {}, h('b', {}, 'Follow us on Instagram'), `@${INSTAGRAM}`)) : null,
  h('a', { class: 'link', href: `mailto:${EMAIL}` }, h('span', {}, h('b', {}, 'Email us'), EMAIL)));
const contactBlock = () => h('div', { class: 'contact' }, h('div', {}, h('h2', {}, 'Need a game or quiz?'), h('p', {}, 'Do you have a question, or need a game or quiz on any topic? Tell us here. Requests decide what we build next.'), links()), feedbackForm());

function progressCard() {
  const p = progress(), pct = p.next ? Math.round((100 * (p.points - p.from)) / (p.next[0] - p.from)) : 100;
  return h('div', { class: 'prog' }, h('h2', {}, 'Your progress'), h('p', { class: 'lvl' }, p.level),
    h('div', { class: 'ladder', role: 'img', 'aria-label': `Level ${LEVELS.findIndex(([, n]) => n === p.level) + 1} of ${LEVELS.length}` }, LEVELS.map(([n], i) => h('i', { class: p.points >= n ? 'on' : '', style: `height:${1 + i * .45}rem` }))),
    h('p', {}, p.next ? `${p.points} points. ${p.next[0] - p.points} more to become: ${p.next[1].toLowerCase()}.` : `${p.points} points. You reached the top level.`), h('div', { class: 'meter' }, h('span', { style: `width:${pct}%` })),
    h('p', { class: 'muted' }, p.days ? `${plural(p.days, 'day')} in a row${p.today ? '.' : '. Answer one today to keep it going.'}` : 'Answer a question today to start a streak.'));
}

function home() {
  const now = new Date();
  const dayNo = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5);
  const pick = ['krebs-structures', 'electron-transport', 'amino-acids', 'enzyme-disease', 'amino-acid-sorter', 'sprint'].map((id) => games.find((g) => g.id === id)).filter(Boolean);
  const n = bank.questions.length, gcd = (a, b) => (b ? gcd(b, a % b) : a);
  let step = 37; while (n && gcd(step, n) > 1) step++; // no shared factor with n, so every question comes up before any repeats
  const q = bank.questions[(dayNo * step) % n];
  const intro = h('div', { class: 'hero-copy' }, h('h1', { tabindex: -1 }, 'Step inside the cell'),
    h('p', {}, 'Learn biochemistry by exploring it. Press any part of the cell to open its games and quizzes.'),
    h('p', { class: 'small' }, `${games.length} games, ${n} questions, ${bank.topics.length} topics. Free for students.`),
    h('div', { class: 'row' }, h('a', { class: 'btn', href: '#/games' }, 'Play a game'), h('a', { class: 'btn plain', href: '#/quiz/mixed' }, 'Quick quiz')));
  const { stage, panel } = cellExplorer(bank, games, intro);
  let prog = progressCard(); addEventListener('progress', function up() { if (!prog.isConnected) return removeEventListener('progress', up); const nw = progressCard(); prog.replaceWith(nw); prog = nw; });
  return [
    h('div', { class: 'hero' }, h('div', { class: 'wrap wide' }, intro, stage, panel)),
    h('div', { class: 'wrap' },
      h('section', { class: 'block' }, h('div', { class: 'head' }, h('h2', {}, 'Games to start with'), h('a', { href: '#/games' }, `All ${games.length} games`)), h('ul', { class: 'games' }, pick.map(gameCard))),
      h('section', { class: 'block' }, h('h2', {}, 'Run an enzyme'), h('p', { class: 'muted', style: 'margin:.3rem 0 1.25rem' }, 'Move the sliders, add an inhibitor and watch what happens to the curve.'), playground()),
      q ? h('section', { class: 'block daily' }, h('div', { class: 'today' }, h('h2', {}, 'Question of the day'), questionCard(q, { heading: 'h3', onAnswer: (ok, __, fb) => { if (ok && store.get('dailyDone') !== dayNo) { store.set('dailyDone', dayNo); award(20); } fb.append(h('div', { class: 'after' }, h('a', { class: 'btn', href: '#/quiz/mixed' }, 'Keep going with a mixed quiz'))); } }).el), prog) : null),
    h('section', { class: 'block band' }, h('div', { class: 'wrap' }, h('div', {}, h('h2', {}, 'Turn a molecule'), h('p', {}, 'Drag to rotate it. Blue is carbon, red is oxygen, light blue is nitrogen, orange is phosphorus and white is hydrogen.')), moleculeViewer())),
    h('div', { class: 'wrap' },
      h('section', { class: 'block what' }, h('h2', {}, 'What is BioChemHub?'), h('p', {}, 'BioChemHub is a free website where students learn biochemistry by doing. You can label pathways, match enzymes to diseases, build glycolysis step by step, and test yourself with exam-style questions that explain every answer.'),
        h('p', {}, 'It is made for students of biochemistry, medicine, agriculture and life sciences, including those preparing for CSIR-NET, GATE, ICAR, ICMR-JRF, DBT-JRF and NEET. There is no sign-up. Your scores stay in your own browser.'), h('p', {}, h('a', { href: '#/quiz' }, `See all ${bank.topics.length} quiz topics`))),
      h('section', { class: 'block', id: 'contact' }, contactBlock())),
  ];
}

const connect = () => h('div', { class: 'wrap page' }, h('h1', { tabindex: -1 }, 'Connect with us'), h('p', { class: 'lede' }, INSTAGRAM ? 'Follow along on Instagram, or send a message.' : 'Ask a question, request a topic or report a mistake.'), contactBlock());

function quizIndex() {
  const size = store.get('size', 10);
  return h('div', { class: 'wrap page' }, h('h1', { tabindex: -1 }, 'Quizzes'), h('p', { class: 'lede' }, 'Pick a topic to start, or mix them all. You see the answer and the reason after each question.'),
    h('div', { class: 'row', style: 'margin-bottom:1.25rem' }, h('span', { id: 'sz' }, 'Questions per quiz'),
      h('div', { class: 'seg', role: 'radiogroup', 'aria-labelledby': 'sz' }, [[10, '10'], [25, '25'], [0, 'All']].map(([v, l]) =>
        h('label', {}, h('input', { type: 'radio', name: 'size', checked: v === size, onchange: () => store.set('size', v) }), l)))),
    topicList());
}

function quiz(topic, only) {
  const pool = only || inTopic(topic);
  if (!pool.length) return h('div', { class: 'wrap page' }, h('h1', { tabindex: -1 }, topicName(topic)), h('p', { class: 'lede' }, 'There are no questions here yet.'), h('a', { class: 'btn', href: '#/quiz' }, 'Choose another topic'));
  const size = only ? 0 : store.get('size', 10);
  const set = shuffle(pool).slice(0, size || pool.length);
  const marks = [], missed = [];
  const box = h('div', { class: 'wrap page narrow' });

  function show() {
    const i = marks.length, q = set[i];
    const top = h('div', {});
    const drawTop = () => top.replaceChildren(lane(marks, set.length), h('div', { class: 'q-top muted' }, h('span', {}, `Question ${i + 1} of ${set.length}`), h('span', {}, `${marks.filter(Boolean).length} correct`)));
    let next = null;
    const card = questionCard(q, { onAnswer: (right, chosen, fb) => {
      marks.push(right); if (right) award(10); else missed.push({ q, chosen });
      drawTop();
      next = h('button', { class: 'btn', type: 'button', onclick: () => (marks.length < set.length ? show() : results()) }, marks.length < set.length ? 'Next question' : 'See your score');
      fb.append(h('div', { class: 'after row' }, next, h('button', { class: 'linkish', type: 'button', onclick: () => { draftMsg = { kind: 'mistake', topic: q.topic, message: `Question: ${q.question}\n\nWhat looks wrong: ` }; location.hash = '#/connect'; } }, 'Report a mistake'))); next.focus({ preventScroll: true });
      next.scrollIntoView({ block: 'nearest' });
    } });
    drawTop();
    box.replaceChildren(h('div', { class: 'head' }, h('h1', { style: 'font-size:1.5rem', tabindex: -1 }, topicName(topic)), h('a', { href: '#/quiz' }, 'Leave quiz')), top, card.el);
    keyHandler = (e) => { const n = '1234'.indexOf(e.key) >= 0 ? '1234'.indexOf(e.key) : 'abcd'.indexOf(e.key.toLowerCase()); if (n >= 0) card.pick(n); };
    if (i) { window.scrollTo(0, 0); box.querySelector('h1').focus({ preventScroll: true }); }
  }

  function results() {
    keyHandler = null;
    const ok = marks.filter(Boolean).length, pct = Math.round((100 * ok) / set.length);
    if (!only) { const best = store.get('best', {}); if (!(best[topic] >= pct)) { best[topic] = pct; store.set('best', best); } }
    const again = (list) => { box.replaceWith(quiz(topic, list)); window.scrollTo(0, 0); };
    box.replaceChildren(h('h1', { style: 'font-size:1.5rem', tabindex: -1 }, `${topicName(topic)}: your score`), h('p', { class: 'score' }, `${ok}/${set.length}`), h('div', { style: 'margin:1.25rem 0' }, lane(marks, set.length)),
      h('div', { class: 'row' }, missed.length ? h('button', { class: 'btn', onclick: () => again(missed.map((m) => m.q)) }, `Retry the ${missed.length} you missed`) : null,
        h('button', { class: 'btn' + (missed.length ? ' plain' : ''), onclick: () => again() }, 'New quiz on this topic'), h('a', { class: 'btn plain', href: '#/quiz' }, 'All topics')),
      missed.length ? h('section', { class: 'block' }, h('h2', {}, 'Review'), h('ol', { class: 'review' }, missed.map(({ q, chosen }) => h('li', {}, h('h3', {}, rich(q.question)),
        h('p', { style: 'color:var(--ponceau);margin-top:.5rem' }, 'You answered: ', rich(q.options[chosen])), h('p', { style: 'color:var(--coomassie)' }, h('b', {}, 'Correct: ', rich(q.options[q.answer]))), h('p', { class: 'muted' }, rich(q.explanation || '')))))) : h('p', { style: 'margin-top:1.5rem' }, 'A clean run. Nothing to review.'));
    if (pct >= 80) burst();
    window.scrollTo(0, 0); box.querySelector('h1').focus({ preventScroll: true });
  }
  show();
  return box;
}

function tools(id) {
  const LIST = [{ id: 'playground', name: 'Enzyme playground' }, ...TOOLS], tool = LIST.find((t) => t.id === id) || TOOLS[0];
  return h('div', { class: 'wrap page' }, h('h1', { tabindex: -1 }, 'Lab tools'),
    h('div', { class: 'tools' }, h('nav', { 'aria-label': 'Calculators' }, LIST.map((t) => h('a', { href: `#/tools/${t.id}`, 'aria-current': t === tool ? 'page' : null }, t.name))),
      h('select', { 'aria-label': 'Choose a calculator', onchange: (e) => { location.hash = `#/tools/${e.target.value}`; } }, LIST.map((t) => h('option', { value: t.id, selected: t === tool }, t.name))),
      tool.id === 'playground' ? h('div', {}, h('h2', { style: 'margin-bottom:1rem' }, tool.name), playground()) : toolForm(tool)));
}

function about() {
  return h('div', { class: 'wrap page narrow article' }, h('h1', { tabindex: -1 }, 'About BioChemHub'), h('p', { class: 'sum' }, 'BioChemHub is a free study site for students preparing for competitive exams in biochemistry, agricultural, medical and life sciences, especially across India.'),
    h('p', {}, 'Questions follow the style of ICAR, CSIR-NET, GATE (Life Sciences), ICMR-JRF, DBT-JRF, NEET and university entrance tests. Each one comes with a short explanation. The games drill pathways, structures and enzymes, and the calculators cover everyday bench work.'),
    h('p', {}, 'The site is for education only. It is not medical advice.'),
    h('div', { style: 'margin-top:3rem' }, contactBlock()));
}

const notFound = () => h('div', { class: 'wrap page' }, h('h1', { tabindex: -1 }, 'That page does not exist'), h('p', { class: 'lede' }, 'The link may be old.'), h('a', { class: 'btn', href: '#/' }, 'Go to the home page'));

let first = true;
function route() {
  keyHandler = null; stopGame();
  const [page = '', id] = location.hash.replace(/^#\/?/, '').split('/').map((s) => { try { return decodeURIComponent(s); } catch { return s; } });
  const view = { '': home, quiz: () => (id ? quiz(id) : quizIndex()), games: () => { if (!id) return gamesPage(); const g = games.find((x) => x.id === id); return g ? gamePage(g, bank, lane) : notFound(); }, tools: () => tools(id), about, connect, contact: connect }[page] || notFound;
  main.replaceChildren(...[view()].flat().filter(Boolean));
  document.querySelectorAll('.menu a').forEach((a) => { const on = a.getAttribute('href') === `#/${page === 'contact' ? 'connect' : page}`; on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  const title = main.querySelector('h1');
  document.title = page ? `${title.textContent} | BioChemHub` : 'BioChemHub: biochemistry games and quizzes';
  if (!first) { window.scrollTo(0, 0); title.focus({ preventScroll: true }); }
  first = false;
}

document.addEventListener('keydown', (e) => { if (keyHandler && !e.ctrlKey && !e.metaKey && !e.altKey && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) keyHandler(e); });

try {
  let extra, site;
  [bank, extra, site] = await Promise.all([getData('questions'), getData('games'), getData('site').catch(() => null)]);
  const set = site?.settings?.[0];
  if (set) { EMAIL = set.email || EMAIL; INSTAGRAM = /^[\w.]{1,30}$/.test(set.instagram || '') ? set.instagram : ''; FORM_ENDPOINT = /^https:\/\//.test(set.form || '') ? set.form : ''; }
  games = allGames(extra);
  addEventListener('hashchange', route);
  const badge = document.getElementById('badge'), paint = () => { const p = progress(); badge.textContent = `${p.points} points`; badge.title = p.level; };
  paint(); addEventListener('progress', (e) => { paint(); badge.classList.remove('bump'); void badge.offsetWidth; badge.classList.add('bump'); if (e.detail.up) burst(); });
  route();
} catch (e) {
  main.replaceChildren(h('div', { class: 'wrap page' }, h('h1', {}, 'The questions could not be loaded'), h('p', { class: 'lede' }, location.protocol === 'file:' ? 'Open the site through its web address. Browsers block data files when a page is opened straight from a folder.' : 'Check your connection, then reload the page.'), h('button', { class: 'btn', onclick: () => location.reload() }, 'Reload')));
  console.error(e);
}
