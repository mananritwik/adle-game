import * as rules from './game.js';
import * as shows from './shows.js';
import { labelName, labelSvg, registerPrint } from './matchbox.js';
import { PAINTED } from './painted.js';
import { kaleidoscope } from './kaleido.js';
import { sound } from './sound.js';
import { poster } from './poster.js';
import { PATTER } from './patter.js';
import { CARDS, DARE, STORY, TIPS, WHY } from './welcome.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter((k) => k != null)); return n; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem(`adle:${key}`)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem(`adle:${key}`, JSON.stringify(value)); } catch { /* unsaved, still playable */ } },
};
const today = rules.dayNumber(new Date());
let ads, brands, byId, show = null, looking = 1, challenge = null;
const game = () => show.games[show.at];
const ad = () => byId.get(show.ids[show.at]);
const replay = (node, name) => { node.classList.remove(name); void node.offsetWidth; node.classList.add(name); };

// ---------- the caller ----------
const SHOUT = {
  arrival: ['Aao, aao!', 'Come, come!', 'आओ, आओ!'],
  start: ['Dekho, dekho!', 'Look, look!', 'देखो, देखो!'],
  skip: [['Ab toh pehchano!', 'Surely you know it now!', 'अब तो पहचानो!'], ['Aakhri tasveer!', 'Last picture!', 'आख़िरी तस्वीर!']],
  names: ['Chaar mein se ek!', 'It’s one of these four!', 'चार में से एक!'],
  wrong: ['Arre, nahi!', 'Oh no, not that one!', 'अरे, नहीं!'],
  aisle: ['Paas ho, paas!', 'Right aisle, wrong brand', 'पास हो, पास!'],
  solved: ['Wah, ustad!', 'Bravo, maestro!', 'वाह, उस्ताद!'],
  revealed: ['Khel khatam!', 'Show’s over for this one!', 'खेल ख़तम!'],
};
let verse = Math.floor(Math.random() * PATTER.length);
const sing = () => PATTER[verse++ % PATTER.length];
function shout([line, english, spoken], speak = true) {
  $('shout').textContent = line; $('shout-en').textContent = english;
  replay($('shout').parentElement, 'pop');
  if (speak) sound.say(spoken);
}
function turnLine() {
  const t = game().turns.at(-1);
  if (game().status !== 'playing') return SHOUT[game().status];
  if (!t) return show.at ? sing() : SHOUT.start;
  return t.type === 'skip' ? SHOUT.skip[game().turns.length - 3] ?? sing() : SHOUT[t.type]; // he sings the first two, then nudges
}

// ---------- matchboxes ----------
const face = (id, won = true) => {
  const box = el('span', { className: `label ${won ? '' : 'missing'}` });
  if (won && PAINTED.has(id)) box.append(el('img', { src: `assets/labels/${id}.webp`, alt: '', width: 360, height: 468, loading: 'lazy', decoding: 'async' }));
  else if (won) { box.innerHTML = labelSvg(id); box.append(el('b', { textContent: labelName(id) })); } else box.append(el('b', { textContent: '?' }));
  return box;
};
function matchbox(id, won = true) { // a 3D box whose tray slides open when tapped
  const box = el('button', { type: 'button', className: 'mbox', ariaLabel: won ? `${labelName(id)} matchbox. Open it` : 'Matchbox not won' });
  const tray = el('span', { className: 'tray' }, ...Array.from({ length: 9 }, () => el('i')));
  box.append(el('span', { className: 'spin' }, tray, el('span', { className: 'f front' }, face(id, won)), el('span', { className: 'f back' }, face(id, won)), el('span', { className: 'f edge l' }), el('span', { className: 'f edge r' })));
  box.onclick = () => { box.classList.toggle('open'); if (box.classList.contains('open')) sound.match(); };
  return box;
}

// ---------- drawing ----------
const scope = kaleidoscope($('kaleido'), calm);
// A print ad is never copied here: its matchbox stands in, with a link to the archive that shows it.
const printed = (a) => el('div', { className: 'printed' }, face(a.id), el('p', {}, el('b', { textContent: a.format }), link(a.view, `See the ad at ${a.viewLabel}`)));
const player = (a) => a.medium === 'print' ? printed(a) : el('iframe', { src: `https://www.youtube-nocookie.com/embed/${a.youtube}?rel=0&playsinline=1`, title: `${a.brand} ad`, allow: 'encrypted-media; picture-in-picture; fullscreen', referrerPolicy: 'strict-origin-when-cross-origin' });

// On a phone the bumper would push the answer box off the screen, so while playing it sits under the panel.
const phone = matchMedia('(max-width: 700px)'), bumper = document.querySelector('.bumper');
function parkBumper() {
  const below = phone.matches && ['guess', 'answer'].includes(document.body.dataset.mode);
  const home = below ? document.querySelector('.side') : document.querySelector('.box');
  if (bumper.parentElement === home) return;
  if (below) home.querySelector('footer').before(bumper); else home.append(bumper);
}
phone.addEventListener('change', parkBumper);
function mode(name) {
  document.body.dataset.mode = name;
  parkBumper();
  for (const id of ['arrival', 'guess', 'answer', 'finale']) $(id).hidden = id !== name;
  $('view').classList.toggle('cinema', name === 'answer');
  scope.show(name !== 'answer');
  sound.duck(name === 'answer');
  if (name !== 'answer') $('rig').classList.remove('still'); else { $('rig').classList.add('still'); $('rig').style.removeProperty('--rx'); $('rig').style.removeProperty('--ry'); }
  $('album-count').textContent = `${won().length} / ${ads.length}`;
}
const won = () => store.get('won', []).filter((id) => byId.has(id));

// The pictures are one long roll: the old one leaves on one side as the next follows it in.
// dir is 1 to wind on, -1 to wind back, 0 to swap without moving.
function wind(node, dir) {
  const roll = $('picture'), old = roll.querySelector('.frame:not(.out)');
  const next = el('div', { className: 'frame' }, node);
  if (!dir || calm) return roll.replaceChildren(next);
  const leaving = old ?? el('div', { className: 'frame' });
  leaving.className = 'frame out'; leaving.setAttribute('aria-hidden', 'true');
  roll.replaceChildren(leaving, next);
  roll.style.setProperty('--from', `${dir * 100}%`);
  next.classList.add('in');
  next.onanimationend = () => { leaving.remove(); next.classList.remove('in'); };
}
function turnCrank(dir) {
  const was = parseFloat($('rig').style.getPropertyValue('--crank')) || 0;
  $('rig').style.setProperty('--crank', `${was + dir * 360}deg`);
}
function drawClue(dir) {
  const text = ad().clues[looking - 1];
  wind(el('p', { className: text.length > 80 ? 'clue long' : 'clue' }, el('small', { textContent: `Clue ${looking} of ${rules.CLUES}` }), text), dir);
  if (dir) turnCrank(dir);
}
const HINDI = ['१', '२', '३', '४', '५'];
const RESULT = { skip: 'Skipped', names: 'Four names' };
let lidsOff = 0; // so that only a newly opened lid drops
function drawPeeps() {
  const g = show && document.body.dataset.mode !== 'finale' ? game() : null;
  const open = g ? rules.cluesShown(g) : 0, over = g && g.status !== 'playing';
  $('peeps').replaceChildren(...HINDI.map((digit, i) => {
    const n = i + 1, turn = g?.turns[i];
    const b = el('button', { type: 'button', disabled: n > open, textContent: digit,
      className: ['peep', turn ? { skip: 'skipped', names: 'skipped' }[turn.type] ?? turn.type : '', n <= open ? 'open' : 'shut', g && !over && n === looking ? 'looking' : ''].join(' '),
      ariaLabel: `Clue ${n}, ${n > open ? 'closed' : 'look again'}` });
    b.onclick = () => {
      if (over) return dialog(`Clue ${n}`, el('p', { textContent: ad().clues[i] }));
      const dir = Math.sign(n - looking); looking = n; if (dir) sound.crank(); drawClue(dir); drawPeeps(); $('peeps').children[i].firstChild.focus();
    };
    const chain = el('i', { className: `hang ${n > open ? 'up' : n > lidsOff ? 'drop' : ''}`, ariaHidden: 'true' }, el('i'));
    return el('li', {}, b, chain, el('span', { textContent: turn ? turn.name ?? RESULT[turn.type] : '' }));
  }));
  lidsOff = open;
}
const progress = () => `Ad ${show.at + 1} of ${show.ids.length} · ${show.name} · ${shows.total(show.games)} points`;

function drawTurn(first) {
  const g = game();
  looking = rules.cluesShown(g);
  mode('guess');
  $('lid').classList.add('gone');
  document.querySelector('#guess [data-progress]').textContent = progress();
  if (first) lidsOff = 0;
  drawClue(1); drawPeeps();
  const left = rules.CLUES - g.turns.length;
  $('coins').replaceChildren(...Array.from({ length: rules.CLUES }, (_, i) => el('i', { className: i < left ? '' : 'spent' })), ` ${left} ${left === 1 ? 'coin' : 'coins'} left`);
  $('skip').querySelector('span').textContent = left > 1 ? 'Toss a coin for the next clue' : 'Toss your last coin and see the answer';
  $('ask').hidden = !rules.canAskNames(g);
  $('names').hidden = !g.names;
  if (g.names) $('names').replaceChildren(...g.names.map((name) => {
    const b = el('button', { type: 'button', className: 'name', textContent: name, disabled: g.turns.some((t) => t.name === name) });
    b.onclick = () => guess(name); return b;
  }));
  $('note').textContent = ''; $('brand').value = ''; closeOptions();
  if (first && !firstAdHelp()) shout(turnLine());
}

const link = (href, textContent) => el('a', { href, target: '_blank', rel: 'noopener', textContent });
function facts(a) {
  const out = [el('p', { textContent: `${a.medium === 'print' ? 'First ran' : 'First aired'} ${a.yearApprox ? 'around ' : ''}${a.year}.${ageLine(a)}` })];
  if (a.tagline) {
    const same = !a.taglineEnglish || rules.normalize(a.taglineEnglish) === rules.normalize(a.tagline);
    out.push(el('p', { className: 'slogan', textContent: `“${a.tagline}”${same ? '' : ` (${a.taglineEnglish})`}` }));
  }
  out.push(el('p', { textContent: a.story }));
  if (a.agency || a.director) out.push(el('p', { className: 'credits' }, a.agency && el('span', {}, el('b', { textContent: 'Agency' }), a.agency), a.director && el('span', {}, el('b', { textContent: 'Director' }), a.director)));
  if (a.creditNote) out.push(el('p', { className: 'sources', textContent: a.creditNote }));
  const s = el('p', { className: 'sources' }, 'Sources: ');
  [...new Set([...a.sources, ...(a.creditSource ? [a.creditSource] : [])])].forEach((u, i) => s.append(i ? ', ' : '', link(u, new URL(u).hostname.replace(/^www\./, ''))));
  if (a.medium !== 'print') s.append('. Ad not playing? ', link(`https://www.youtube.com/results?search_query=${encodeURIComponent(`${a.brand} ad ${a.year}`)}`, 'Search YouTube'));
  out.push(s);
  return out;
}
function ageLine(a) {
  const born = store.get('born', null); if (!born) return '';
  const age = a.year - born;
  return age < 0 ? ` ${-age} ${age === -1 ? 'year' : 'years'} before you were born.` : age === 0 ? ' The year you were born.' : ` You were about ${age}.`;
}
function drawAnswer() {
  const a = ad(), g = game(), solved = g.status === 'solved', lastOne = show.at === show.ids.length - 1;
  mode('answer'); $('lid').classList.add('gone');
  $('picture').replaceChildren(player(a));
  drawPeeps();
  const next = el('button', { className: 'skip next' }, el('b', { textContent: lastOne ? 'Dekho result!' : 'Agla ad!' }), el('span', { textContent: lastOne ? 'See your result' : 'Next ad' }));
  next.onclick = () => { if (lastOne) return finish(); show.at++; save(); sound.coin(); sound.crank(); drawTurn(true); window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); };
  $('answer').replaceChildren(
    el('p', { className: 'progress', textContent: progress() }),
    el('div', { className: 'prize' }, matchbox(a.id, solved), el('div', {}, el('h2', { textContent: a.brand }),
      el('p', { className: 'points', textContent: solved ? `+${shows.points(g)} ${shows.points(g) === 1 ? 'point' : 'points'}. The “${labelName(a.id)}” matchbox is yours.` : `No matchbox this time. ${a.medium === 'print' ? 'See' : 'Watch'} the ad and get it next show.` }))),
    next, ...facts(a));
}

// ---------- playing ----------
const save = () => store.set('show', show);
function start(kind, name, ids, extra = {}) {
  show = { kind, name, ids, at: 0, games: ids.map((_, i) => rules.newGame(i)), ...extra };
  save(); sound.start(); drawSound(); sound.coin(); sound.crank(); tossCoin();
  drawTurn(true); window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
}
function commit(next) {
  const spent = next.turns.at(-1);
  show.games[show.at] = next; save();
  if (next.status === 'solved') { store.set('won', [...new Set([...won(), ad().id])]); sound.win(); }
  else if (next.status === 'revealed') sound.lose();
  else if (spent.type === 'wrong') sound.wrong();
  else if (spent.type === 'aisle') sound.aisle();
  else { sound.coin(); tossCoin(); }
  if (next.status === 'playing') { sound.crank(); drawTurn(); } else {
    store.set('played', [...new Set([...store.get('played', []), ad().id])]);
    drawAnswer(); $('answer').tabIndex = -1; $('answer').focus({ preventScroll: true });
  }
  shout(turnLine());
  clearTimeout(idleTip);
  if (next.status === 'playing' && TIPS[spent.type] && tipOnce(spent.type)) $('note').textContent = TIPS[spent.type];
}
function guess(text) {
  if (rules.normalize(text) === 'gabbar') return egg('gabbar', () => shout(['Kitne aadmi the?', 'How many men were there?', 'कितने आदमी थे?']));
  const r = rules.play(game(), text, ad(), brands);
  if (r.note) { closeOptions(); $('note').textContent = r.note === 'repeat' ? 'You already tried that one. No coin used.' : 'That brand is not on our list. No coin used.'; return; }
  commit(r.game);
}
$('guess').onsubmit = (e) => { e.preventDefault(); const t = $('brand').value.trim(); if (t) guess(t); else $('note').textContent = 'Type a brand, or toss a coin for the next clue.'; };
$('skip').onclick = () => commit(rules.skip(game()));
$('ask').onclick = () => commit(rules.askNames(game(), ad(), brands));

function tossCoin() {
  if (calm) return;
  const c = el('div', { className: 'toss', ariaHidden: 'true' }, el('i'));
  $('rig').append(c); setTimeout(() => c.remove(), 1000);
}

// ---------- finale ----------
const site = () => location.origin + location.pathname;
function finish() {
  const score = shows.total(show.games);
  if (!show.counted) { store.set('stats', rules.finishShow(store.get('stats', rules.emptyStats()), score, show.kind === 'daily' ? show.day : null)); show.counted = true; save(); }
  const [title, english] = shows.rankFor(score);
  mode('finale'); drawPeeps(); scope.spin(.5);
  const wonNow = show.ids.filter((_, i) => show.games[i].status === 'solved');
  wind(el('p', { className: 'clue score-big' }, el('small', { textContent: 'You scored' }), el('b', { textContent: score }), el('small', { textContent: 'out of 25' })), 1);
  shout([title + '!', english, '']); sound.win();
  const url = `${site()}#c=${shows.encodeChallenge(ads, show.ids, score)}`;
  const text = `I scored ${score}/25 on Adle, the Indian ad bioscope 📺\n${show.games.map((g) => ['⬛', '🟥', '🟧', '🟨', '🟩', '🟩'][shows.points(g)]).join('')}\nSame five ads. Can you beat me?`;
  const verdict = show.beat == null ? null : el('p', { className: 'slogan', textContent: score > show.beat ? `You beat your friend’s ${show.beat}.` : score === show.beat ? `A tie at ${score}.` : `Your friend’s ${show.beat} still stands.` });
  const image = el('img', { className: 'poster', alt: `Poster: ${title}, ${score} out of 25`, hidden: true });
  const shareB = el('button', { className: 'go', textContent: 'Share poster', disabled: true });
  const copyB = el('button', { className: 'go', textContent: 'Copy challenge link' });
  copyB.onclick = async () => {
    try { await navigator.clipboard.writeText(`${text}\n${url}`); copyB.textContent = 'Copied'; setTimeout(() => { copyB.textContent = 'Copy challenge link'; }, 1800); }
    catch { dialog('Copy your challenge', el('textarea', { value: `${text}\n${url}`, rows: 6, readOnly: true })); }
  };
  const again = el('button', { className: 'skip' }, el('b', { textContent: 'Ek aur show!' }), el('span', { textContent: 'Play five more' }));
  again.onclick = () => again5();
  const other = el('button', { className: 'ask', textContent: 'Choose a different show' }); other.onclick = arrive;
  const s = store.get('stats', rules.emptyStats());
  $('finale').replaceChildren(el('h2', { textContent: title }), el('p', { textContent: `${english}. You won ${wonNow.length} of 5 matchboxes in ${show.name}.` }), ...(verdict ? [verdict] : []),
    el('div', { className: 'row' }, ...show.ids.map((id, i) => { const got = show.games[i].status === 'solved'; const b = el('button', { type: 'button', className: 'mini', ariaLabel: `${byId.get(id).brand}: about this ad` }, face(id, got)); b.onclick = () => detail(id, got); return b; })),
    again, el('div', { className: 'actions' }, shareB, copyB), image, other,
    el('p', { className: 'sources', textContent: `Shows played: ${s.shows}. Best: ${s.best}. Daily streak: ${rules.currentStreak(s, today)}.` }));
  poster({ score, title, english, showName: show.name, won: wonNow, all: show.ids, site: (location.host + location.pathname).replace(/\/(index\.html)?$/, '') }).then((blob) => {
    if (!blob) return;
    image.src = URL.createObjectURL(blob); image.hidden = false; shareB.disabled = false;
    const file = new File([blob], 'adle.jpg', { type: 'image/jpeg' });
    const canShare = matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] });
    if (!canShare) shareB.textContent = 'Save poster';
    shareB.onclick = async () => {
      if (canShare) { try { await navigator.share({ files: [file], text: `${text}\n${url}` }); } catch { /* cancelled */ } return; }
      el('a', { href: image.src, download: 'adle.jpg' }).click();
    };
  }).catch(() => { shareB.hidden = true; });
}
function again5() {
  const { kind } = show, played = store.get('played', []);
  if (kind === 'born') return start('born', show.name, shows.pickByBirth(ads, store.get('born', 1985), played));
  const era = shows.ERAS[kind];
  return era ? start(kind, era.name, shows.pickEra(ads, kind, played)) : start('mix', 'Mixed reel', shows.pickByYears(ads, 0, 9999, played));
}

// ---------- arrival ----------
function arrive() {
  mode('arrival'); $('lid').classList.remove('gone'); $('picture').replaceChildren();
  const saved = store.get('show', null);
  show = saved?.ids?.length === shows.SHOW && saved.ids.every((id) => byId.has(id)) && !saved.counted ? saved : null;
  $('resume').hidden = !show;
  if (show) $('resume').replaceChildren(el('b', { textContent: 'Carry on' }), el('span', { textContent: `Ad ${show.at + 1} of 5, ${show.name}` }));
  const parked = show; show = null; drawPeeps(); show = parked;
  shout(SHOUT.arrival);
  $('born').value = store.get('born', '');
  const played = store.get('played', []), stats = store.get('stats', rules.emptyStats());
  const card = (title, sub, go) => { const b = el('button', { type: 'button', className: 'show' }, el('b', { textContent: title }), el('span', { textContent: sub })); b.onclick = go; return b; };
  $('shows').replaceChildren(
    ...Object.entries(shows.ERAS).map(([k, e]) => card(e.name, e.years, () => start(k, e.name, shows.pickEra(ads, k, played)))),
    card('Today’s five', stats.lastDay === today ? 'Played. Come back tomorrow, or replay' : 'Same five for everyone', () => start('daily', 'Today’s five', shows.dailyShow(ads, today), { day: today })));
  $('challenge').hidden = !challenge;
  if (challenge) {
    const b = el('button', { type: 'button', className: 'skip' }, el('b', { textContent: 'Chalo, muqabla!' }), el('span', { textContent: 'Take the challenge' }));
    b.onclick = () => { const c = challenge; challenge = null; history.replaceState(null, '', location.pathname); start('challenge', 'Friend’s challenge', c.ids, { beat: c.beat }); };
    $('challenge').replaceChildren(el('p', { className: 'slogan', textContent: `A friend scored ${challenge.beat} out of 25 on five ads. Can you beat that?` }), b);
  }
}
$('resume').onclick = () => { sound.start(); drawSound(); if (game().status === 'playing') drawTurn(true); else { drawAnswer(); shout(turnLine()); } };
$('birth').onsubmit = (e) => {
  e.preventDefault();
  const y = Number($('born').value), max = new Date().getFullYear() - 5;
  if (!Number.isInteger(y) || y < 1930 || y > max) { $('born-note').textContent = `Enter a four-digit year from 1930 to ${max}.`; return; }
  $('born-note').textContent = ''; store.set('born', y);
  start('born', `${y} childhood`, shows.pickByBirth(ads, y, store.get('played', [])));
};

// ---------- album and dialogs ----------
function dialog(title, ...body) { const h = el('h2', { textContent: title, tabIndex: -1 }); $('dialog-body').replaceChildren(h, ...body); $('dialog').className = ''; if (!$('dialog').open) $('dialog').showModal(); h.focus(); $('dialog').scrollTop = 0; }
$('dialog').addEventListener('close', () => { $('dialog-body').replaceChildren(); sound.duck(document.body.dataset.mode === 'answer'); });
function detail(id, got = true) {
  const a = byId.get(id); sound.duck(true);
  dialog(a.brand, el('div', { className: 'detail' }, matchbox(id, got)), el('div', { className: 'video' }, player(a)), ...facts(a));
}
const EGGS = 5;
function album() {
  const mine = won(), found = store.get('eggs', []).length;
  const stats = store.get('stats', rules.emptyStats());
  const wall = Object.values(shows.ERAS).map((e) => {
    const list = ads.filter((a) => shows.inEra(a, e));
    return el('section', {}, el('h3', { textContent: `${e.name}: ${list.filter((a) => mine.includes(a.id)).length} of ${list.length}` }),
      el('div', { className: 'wall' }, ...list.map((a) => {
        const got = mine.includes(a.id), b = el('button', { type: 'button', className: 'mini', disabled: !got, ariaLabel: got ? `${labelName(a.id)}, ${a.brand}` : 'Not won yet' }, face(a.id, got));
        b.onclick = () => detail(a.id); return b;
      })));
  });
  dialog('Your matchboxes', el('p', { textContent: mine.length ? 'Tap one to open it and watch the ad again.' : 'Solve an ad and its matchbox lands here.' }), ...wall,
    el('p', { className: 'sources', textContent: `Hidden things found in the lane: ${found} of ${EGGS}. Shows: ${stats.shows}. Best: ${stats.best} of 25. Daily streak: ${rules.currentStreak(stats, today)}.` }));
  $('dialog').className = 'wide';
}
$('open-album').onclick = () => ads && album();
const hole = (kind, digit, text) => el('li', {}, el('span', { className: `peep ${kind}`, textContent: digit, ariaHidden: 'true' }), el('span', { textContent: text }));
function howToPlay() {
  const again = el('button', { type: 'button', className: 'ask', textContent: 'See the welcome again' }); again.onclick = () => { $('dialog').close(); welcome(CARDS); };
  dialog('How to play',
    el('p', { textContent: 'A show is five classic Indian ads, from TV and print. Name the brand behind each.' }),
    el('p', { textContent: 'You get five coins an ad. A wrong guess, a skip or asking for four names costs one, and opens the next hole with an easier clue. Solve it on the first clue for 5 points, on the last for 1.' }),
    el('ul', { className: 'legend' }, hole('open looking', '१', 'The clue you are reading. Tap any open hole to look again'), hole('open aisle', '२', 'Right kind of product, wrong brand: soap for soap, scooter for scooter'), hole('open wrong', '३', 'Wrong brand'), hole('open skipped', '४', 'You tossed a coin'), hole('open right', '५', 'You got it')),
    el('p', { textContent: 'Every ad you solve wins its matchbox. And look around the lane: a few things do more than you would expect.' }), again);
}
$('open-rules').onclick = $('how').onclick = howToPlay;
$('story').onclick = () => dialog('The story behind it', ...(WHY ? [el('p', { className: 'slogan', textContent: WHY })] : []),
  ...STORY.flatMap(([title, paras, sources]) => [el('h3', { textContent: title }), ...paras.map((textContent) => el('p', { textContent })),
    ...(sources.length ? [el('p', { className: 'sources' }, 'Source: ', ...sources.flatMap(([name, url], k) => [k ? ', ' : '', link(url, name)]))] : [])]));

// ---------- the first visit ----------
const pic = (src, className = '') => el('img', { src: `assets/${src}`, alt: '', className });
const CARD_ART = {
  box: () => [pic('caller.svg', 'w-man'), pic('box/crown.webp', 'w-crown'), el('span', { className: 'w-box' }, ...[1, 2, 3].map(() => el('i', { className: 'peep open' })))],
  holes: () => [el('span', { className: 'w-holes' }, ...HINDI.map((d, k) => el('span', {}, el('i', { className: `peep ${k ? 'shut' : 'open looking'}`, textContent: d }), el('b', { textContent: 5 - k }))), el('small', { textContent: 'points' }))],
  boxes: () => ['mdh-asli-masale', 'vicco-turmeric-bride', 'taj-mahal-tea-wah-taj'].map((id) => pic(`labels/${id}.webp`, 'w-label')),
};
function welcome(cards, done) { // skippable at any point; seen once, then only from How to play
  const box = $('welcome'); let at = 0;
  const draw = () => {
    const card = cards[at], last = at === cards.length - 1;
    const next = el('button', { type: 'button', className: 'skip' }, el('b', { textContent: last ? (done ? 'Chalo, muqabla!' : 'Chalo, dekho!') : 'Aage dekho!' }), el('span', { textContent: last ? (done ? 'Take the challenge' : 'Start') : 'Next' }));
    next.onclick = () => { if (!last) { at++; return draw(); } box.close(); if (done) done(); else if (phone.matches) $('arrival').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' }); };
    const skip = el('button', { type: 'button', className: 'plain', textContent: done ? 'Not now' : 'Skip' }); skip.onclick = () => box.close();
    const title = el('h2', { id: 'welcome-title', tabIndex: -1 }, el('b', { textContent: card.say, lang: 'hi-Latn' }), el('span', { textContent: card.title }));
    box.replaceChildren(el('div', { className: `w-art ${card.art}`, ariaHidden: 'true' }, ...CARD_ART[card.art]()), title, el('p', { textContent: card.text }), next,
      el('div', { className: 'w-foot' }, el('span', { className: 'dots', ariaLabel: cards.length > 1 ? `Card ${at + 1} of ${cards.length}` : '' }, ...(cards.length > 1 ? cards.map((_, k) => el('i', { className: k === at ? 'on' : '' })) : [])), ...(last && !done ? [] : [skip])));
    title.focus();
  };
  store.set('met', true); // on sight, so leaving early does not bring it back
  if (!box.open) box.showModal();
  draw(); box.scrollTop = 0;
}

let idleTip;
const tipOnce = (name) => { const seen = store.get('tips', []); if (seen.includes(name)) return false; store.set('tips', [...seen, name]); return true; };
const point = (node) => { replay(node, 'point'); node.onanimationend = (e) => { if (e.target === node) node.classList.remove('point'); }; };
function firstAdHelp() { // his bubble says it, the thing itself glows
  if (!tipOnce('start')) return false;
  shout(TIPS.start); point(document.querySelector('#guess .field'));
  idleTip = setTimeout(() => { if (document.body.dataset.mode === 'guess' && !game().turns.length && !$('brand').value && !$('dialog').open && tipOnce('idle')) { shout(TIPS.idle); point($('skip')); } }, 14000);
  return true;
}
function drawSound() { $('sound').textContent = sound.on ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', String(sound.on)); }
$('sound').onclick = () => { sound.toggle(); store.set('mute', !sound.on); drawSound(); };
const realStart = sound.start.bind(sound);
sound.start = () => { if (!store.get('mute', false)) realStart(); };
sound.toggle = () => { if (sound.on) sound.stop(); else realStart(); return sound.on; };

// ---------- suggestions ----------
let active = -1;
function closeOptions() { $('options').hidden = true; active = -1; $('brand').setAttribute('aria-expanded', 'false'); $('brand').removeAttribute('aria-activedescendant'); }
function drawOptions() {
  const found = rules.suggest($('brand').value, brands, 5);
  if (!found.length) return closeOptions();
  $('options').replaceChildren(...found.map((b, i) => {
    const li = el('li', { id: `opt-${i}`, textContent: b.name }); li.setAttribute('role', 'option'); li.setAttribute('aria-selected', String(i === active));
    li.onpointerdown = (e) => { e.preventDefault(); $('brand').value = b.name; closeOptions(); }; return li;
  }));
  $('options').hidden = false; $('brand').setAttribute('aria-expanded', 'true');
  if (active >= 0) $('brand').setAttribute('aria-activedescendant', `opt-${active}`);
}
$('brand').oninput = () => { active = -1; $('note').textContent = ''; drawOptions(); };
$('brand').onblur = closeOptions;
$('brand').onkeydown = (e) => {
  const n = $('options').hidden ? 0 : $('options').children.length;
  if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && n) { e.preventDefault(); active = e.key === 'ArrowDown' ? (active + 1) % n : (active <= 0 ? n : active) - 1; drawOptions(); }
  else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); $('brand').value = $('options').children[active].textContent; closeOptions(); }
  else if (e.key === 'Escape') closeOptions();
};

// ---------- things hidden in the lane ----------
let toastTimer;
function egg(name, act) {
  act();
  const found = store.get('eggs', []); if (found.includes(name)) return;
  store.set('eggs', [...found, name]);
  $('toast').textContent = `Hidden thing found: ${found.length + 1} of ${EGGS}`; $('toast').hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('toast').hidden = true; }, 3200);
}
$('ok').onclick = () => egg('horn', () => { sound.horn(); replay($('rig'), 'shake'); shout(['Horn OK Please!', 'As every truck will tell you', '']); });
document.querySelectorAll('.peacock').forEach((p) => { p.onclick = () => egg('rain', () => {
  sound.thunder(); shout(['Baarish!', 'Rain! The peacocks are happy', 'बारिश!']); replay(document.querySelector('.crown'), 'dance');
  $('rain').hidden = false; setTimeout(() => { $('rain').hidden = true; }, 6000); }); });
let pokes = 0;
$('caller').onclick = () => {
  pokes++;
  if (pokes % 3 === 0) return egg('caller', () => { shout(['Bas karo, beta!', 'That’s enough, kid!', 'बस करो, बेटा!']); replay($('caller'), 'shake'); });
  shout(pokes % 3 === 1 ? ['Haan ji?', 'Yes?', 'हाँ जी?'] : ['Mooch mat chhuo!', 'Don’t touch the moustache!', 'मूँछ मत छुओ!']);
};
$('crank').onclick = () => { // nothing new to wind on to, so the roll tugs and he sings
  sound.crank(); turnCrank(1); shout(sing());
  if (document.body.dataset.mode === 'arrival') scope.spin(.45); else replay($('picture'), 'tug');
};
setInterval(() => { if (!calm && !document.hidden && document.body.dataset.mode === 'arrival' && !$('dialog').open && !$('welcome').open) shout(sing(), false); }, 5000);
let cowTimer, cowCame = false;
function waitForCow() {
  clearTimeout(cowTimer);
  if (!cowCame && !calm) cowTimer = setTimeout(() => {
    if (document.body.dataset.mode !== 'guess' || $('dialog').open || document.hidden) return waitForCow();
    cowCame = true; $('cow').hidden = false; $('cow').className = 'cow'; sound.moo(); shout(['Arre, gaay!', 'Oh no, a cow. Tap her to move', 'अरे, गाय!']);
  }, 30000);
}
for (const type of ['pointerdown', 'keydown']) addEventListener(type, waitForCow);
$('cow').onclick = () => egg('cow', () => { sound.moo(); $('cow').classList.add('leaving'); shout(['Side please, gaiya!', 'Thank you, madam', 'साइड प्लीज़, गैया!']); setTimeout(() => { $('cow').hidden = true; }, 2600); });

// ---------- depth ----------
if (!calm && matchMedia('(pointer: fine)').matches) addEventListener('pointermove', (e) => {
  const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
  $('scene').style.transform = `translate(${x * -26}px, ${y * -10}px)`;
  if ($('rig').classList.contains('still')) return;
  $('rig').style.setProperty('--ry', `${x * 15}deg`); $('rig').style.setProperty('--rx', `${y * -7}deg`);
});

// ---------- begin ----------
// The public site names its release in the page. If a browser kept an older page, fetch the new one before starting.
// Waits a second at most, tries once per release, and does nothing on a Mac copy, where the name is empty.
async function newest() {
  const mine = document.querySelector('meta[name=release]')?.content; if (!mine) return;
  try {
    const r = await fetch('releases.json', { cache: 'no-store', signal: AbortSignal.timeout(1000) });
    const [latest] = await r.json();
    if (!latest || latest === mine || sessionStorage.getItem('adle:tried') === latest) return;
    sessionStorage.setItem('adle:tried', latest); location.reload(); await new Promise(() => {});
  } catch { /* offline or slow: play the release we have */ }
}
try {
  await newest();
  [ads, brands] = await Promise.all(['r-88e1758b/ads.json', 'r-88e1758b/brands.json'].map((u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.json(); })));
  registerPrint(ads);
  byId = new Map(ads.map((a) => [a.id, a]));
  const m = /^#c=(.+)$/.exec(location.hash); challenge = m && shows.decodeChallenge(ads, m[1]);
  const fresh = !store.get('met', false) && !store.get('show', null) && !won().length && !store.get('stats', null);
  arrive();
  if (fresh) { if (challenge) welcome([DARE], () => $('challenge').querySelector('button').click()); else welcome(CARDS); }
} catch (error) {
  console.error(error);
  $('arrival').replaceChildren(el('h2', { textContent: 'The show could not start' }), el('p', { textContent: 'Check your connection and reload the page.' }));
}
