// Pure rules for a show: five ads in a row.
export const SHOW = 5;
// Eras cover TV ads; print ads of any year have their own show. Birth-year and daily shows mix both.
export const ERAS = {
  print: { name: 'Newspaper days', years: 'Print ads and hoardings', from: 0, to: 9999, medium: 'print' },
  dd: { name: 'Doordarshan days', years: 'up to 1991', from: 0, to: 1991 },
  cable: { name: 'Cable TV years', years: '1992 to 2003', from: 1992, to: 2003 },
  ipl: { name: 'Cricket-break years', years: '2004 on', from: 2004, to: 9999 },
};

export function shuffle(list, rng = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Unplayed ads inside the years first, then played ones, then the nearest years outside.
export function pickByYears(ads, from, to, played = [], rng = Math.random) {
  const distance = (a) => (a.year < from ? from - a.year : a.year > to ? a.year - to : 0);
  const rank = (a) => (distance(a) ? 100 + distance(a) : 0) + (played.includes(a.id) ? 50 : 0);
  return shuffle(ads, rng).sort((a, b) => rank(a) - rank(b)).slice(0, SHOW).map((a) => a.id);
}
export const inEra = (ad, era) => (era.medium ?? 'tv') === (ad.medium ?? 'tv') && ad.year >= era.from && ad.year <= era.to;
export const pickEra = (ads, key, played, rng) => pickByYears(ads.filter((a) => (ERAS[key].medium ?? 'tv') === (a.medium ?? 'tv')), ERAS[key].from, ERAS[key].to, played, rng);
export const pickByBirth = (ads, born, played, rng) => pickByYears(ads, born + 5, born + 17, played, rng);

export function dailyShow(ads, day) {
  const start = (day - 1) * SHOW;
  return Array.from({ length: SHOW }, (_, i) => ads[(((start + i) % ads.length) + ads.length) % ads.length].id);
}

export const points = (game) => (game.status === 'solved' ? 6 - game.turns.length : 0);
export const total = (games) => games.reduce((sum, g) => sum + points(g), 0);

export function rankFor(score) {
  if (score >= 23) return ['Bioscope Badshah', 'Emperor of the bioscope'];
  if (score >= 17) return ['Ad Ustad', 'Maestro of the ad break'];
  if (score >= 10) return ['Remote ka Raja', 'King of the remote'];
  if (score >= 4) return ['Bijli Gul', 'The power kept going out'];
  return ['Homework First', 'Someone’s mother switched the TV off'];
}

// A challenge link carries positions in the frozen ad order, plus the score to beat.
export function encodeChallenge(ads, ids, score) {
  return `${ids.map((id) => ads.findIndex((a) => a.id === id).toString(36).padStart(2, '0')).join('')}-${score}`;
}
export function decodeChallenge(ads, text) {
  const m = /^([0-9a-z]{10})-(\d{1,2})$/.exec(text ?? '');
  if (!m) return null;
  const ids = m[1].match(/../g).map((p) => ads[parseInt(p, 36)]?.id);
  const beat = Number(m[2]);
  return ids.every(Boolean) && new Set(ids).size === SHOW && beat <= 25 ? { ids, beat } : null;
}
