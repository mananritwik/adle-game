// Pure rules: no page, clock or storage access.
export const CLUES = 5;
const START = Date.UTC(2026, 11, 24); // puzzle #1
const DAY_MS = 86400000;

export function dayNumber(date) {
  return Math.round((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - START) / DAY_MS) + 1;
}

export function normalize(text) {
  return String(text).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, 'and').replace(/[^\p{L}\p{N}]/gu, '');
}

export function editDistance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    row = next;
  }
  return row[b.length];
}

const names = (brand) => [brand.name, ...(brand.aliases ?? [])].map(normalize);

export function findBrand(text, brands) {
  const wanted = normalize(text);
  if (!wanted) return null;
  const exact = brands.find((b) => names(b).includes(wanted));
  if (exact) return exact;
  const allowed = wanted.length >= 8 ? 2 : wanted.length >= 5 ? 1 : 0;
  let best = null, bestDistance = allowed + 1, tie = false;
  for (const brand of brands) {
    const d = Math.min(...names(brand).filter((n) => n.length >= 5).map((n) => editDistance(wanted, n)), Infinity);
    if (d < bestDistance) { best = brand; bestDistance = d; tie = false; }
    else if (d === bestDistance) tie = true;
  }
  return bestDistance <= allowed && !tie ? best : null;
}

export function suggest(text, brands, limit = 6) {
  const q = normalize(text);
  if (!q) return [];
  const scored = [];
  for (const brand of brands) {
    const list = names(brand);
    if (list.some((n) => n.startsWith(q))) scored.push([0, brand]);
    else if (list.some((n) => n.includes(q))) scored.push([1, brand]);
  }
  return scored.sort((a, b) => a[0] - b[0] || a[1].name.localeCompare(b[1].name)).slice(0, limit).map((s) => s[1]);
}

export const newGame = (day) => ({ day, turns: [], status: 'playing' });

function addTurn(game, turn) {
  const turns = [...game.turns, turn];
  const status = turn.type === 'right' ? 'solved' : turns.length >= CLUES ? 'revealed' : 'playing';
  return { ...game, turns, status };
}

export function play(game, text, ad, brands) {
  if (game.status !== 'playing') return { game, note: null };
  const brand = findBrand(text, brands);
  if (!brand) return { game, note: 'unknown' };
  if (game.turns.some((t) => t.name === brand.name)) return { game, note: 'repeat' };
  const type = (brand.name === ad.brand || ad.accept?.includes(brand.name)) ? 'right' : brand.category === ad.category ? 'aisle' : 'wrong';
  return { game: addTurn(game, { type, name: brand.name }), note: null };
}

export function skip(game) {
  return game.status === 'playing' ? addTurn(game, { type: 'skip', name: null }) : game;
}

// Four names, one of them right. Costs a turn, so at least one must be left to answer with.
export const canAskNames = (game) => game.status === 'playing' && !game.names && game.turns.length < CLUES - 1;
export function askNames(game, ad, brands, rng = Math.random) {
  if (!canAskNames(game)) return game;
  const tried = new Set([ad.brand, ...(ad.accept ?? []), ...game.turns.map((t) => t.name)]);
  const draw = (list, n) => {
    const pool = list.filter((b) => !tried.has(b.name)), out = [];
    while (out.length < n && pool.length) out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0].name);
    out.forEach((name) => tried.add(name));
    return out;
  };
  const near = draw(brands.filter((b) => b.category === ad.category), 2);
  const names = [ad.brand, ...near, ...draw(brands, 3 - near.length)];
  return { ...addTurn(game, { type: 'names', name: null }), names: names.sort((a, b) => a.localeCompare(b)) };
}

export const cluesShown = (game) => (game.status === 'playing' ? Math.min(game.turns.length + 1, CLUES) : CLUES);

export const emptyStats = () => ({ shows: 0, best: 0, streak: 0, lastDay: 0 });

// `day` is set only for the daily show; other shows leave the streak alone.
export function finishShow(stats, score, day = null) {
  const next = { ...stats, shows: stats.shows + 1, best: Math.max(stats.best, score) };
  if (day && day !== stats.lastDay) { next.streak = stats.lastDay === day - 1 ? stats.streak + 1 : 1; next.lastDay = day; }
  return next;
}
export const currentStreak = (stats, today) => (stats.lastDay >= today - 1 ? stats.streak : 0);
