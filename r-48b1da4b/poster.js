// Draws the shareable poster on a canvas: the painted box itself, your score in its window, and the matchboxes you won.
import { labelName, labelUrl } from './matchbox.js';
import { PAINTED } from './painted.js';
const image = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const INK = '#22100c', WHITE = '#fffaf0', YELLOW = '#ffc61a', EDGE = '#2b150d';
const W = 1080, H = 1350;
const BOX = { x: 56, y: 372, w: 968, h: 806 }, BUMPER = 1172;

export function fitText(ctx, text, width, size, font = 'Bakbak One') {
  do { ctx.font = `${size}px "${font}", Mukta, sans-serif`; size -= 1; } while (ctx.measureText(text).width > width && size > 8);
  return size + 1;
}
function brass(x, cx, cy, r) { // turned brass, lit from the upper left
  const stops = [[0, '#fff3c4'], [.05, '#e9b947'], [.15, '#a56c12'], [.22, '#6b420a'], [.32, '#c08a1f'], [.46, '#f6d57a'], [.52, '#d9a02b'], [.65, '#8a5a10'], [.73, '#5e3a08'], [.84, '#b17a1a'], [.93, '#f1cc66'], [1, '#fff3c4']];
  const g = x.createConicGradient ? x.createConicGradient(-2.44, cx, cy) : x.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  for (const s of stops) g.addColorStop(...s);
  return g;
}
const disc = (x, cx, cy, r, fill) => { x.fillStyle = fill; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); };
const shadow = (x, blur, dx, dy, color = '#1a0503b3') => { x.shadowBlur = blur; x.shadowOffsetX = dx; x.shadowOffsetY = dy; x.shadowColor = color; };
function tile(x, img, px, py, w, h, tw, th) { // repeat a border strip inside a rectangle
  x.save(); x.beginPath(); x.rect(px, py, w, h); x.clip();
  for (let a = px; a < px + w; a += tw) for (let b = py; b < py + h; b += th) x.drawImage(img, a, b, tw, th);
  x.restore();
}
// Truck lettering: a solid shade falling to the lower right, an ink edge, and two flat yellows split across the middle.
function letter(x, text, px, py, size, { font = 'Alfa Slab One', width = 860, shade = '#d2301c', top = '#ffe27f', low = '#f9a806', depth = 8 } = {}) {
  size = fitText(x, text, width, size, font);
  const edge = Math.max(4, size * .07);
  x.save(); x.lineJoin = 'round'; x.lineWidth = edge;
  x.strokeStyle = x.fillStyle = INK; for (const d of [depth + 3]) { x.strokeText(text, px + d, py + d); }
  x.strokeStyle = shade; for (let d = depth; d > 0; d--) x.strokeText(text, px + d, py + d);
  x.strokeStyle = INK; x.strokeText(text, px, py);
  const cap = size * .72, g = x.createLinearGradient(0, py - cap, 0, py);
  g.addColorStop(0, top); g.addColorStop(.5, top); g.addColorStop(.5, low); g.addColorStop(1, low);
  x.fillStyle = g; x.fillText(text, px, py); x.restore();
}
function plain(x, text, px, py, size, color = WHITE, width = 820) {
  while ((x.font = `600 ${size}px Mukta, sans-serif`) && x.measureText(text).width > width && size > 14) size -= 1;
  x.save(); shadow(x, 3, 2, 2, '#1a0503'); x.fillStyle = color; x.fillText(text, px, py); x.restore();
}

export async function poster({ score, title, english, showName, won, all, site }) {
  await Promise.all([document.fonts.load('60px "Alfa Slab One"'), document.fonts.load('60px "Bakbak One"', 'Adऐ'), document.fonts.load('600 30px Mukta')]);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const files = ['lane.jpg', 'caller.svg', ...['crown', 'ground', 'petals', 'diamonds', 'bumper', 'wear-tl', 'wear-tr', 'wear-bl', 'wear-br', 'dent-a', 'dent-b'].map((n) => `box/${n}.webp`)];
  const [lane, caller, crown, ground, petals, diamonds, bumper, tl, tr, bl, br, dentA, dentB] = await Promise.all(files.map((f) => image(`assets/${f}`)));
  const labels = await Promise.all(all.map((id) => won.includes(id) ? image(PAINTED.has(id) ? `assets/labels/${id}.webp` : labelUrl(id)) : null));
  x.textAlign = 'center';

  // the lane, then the man behind his box
  const s = H / lane.height; x.drawImage(lane, (W - lane.width * s) / 2, 0, lane.width * s, H);
  x.fillStyle = '#16264d40'; x.fillRect(0, 0, W, H);
  x.save(); shadow(x, 14, 0, 2, '#16264dcc'); for (const [dx, dy] of [[-4, 0], [4, 0], [0, -4]]) x.drawImage(tinted(caller, WHITE), 96 + dx, 14 + dy, 330, 344); x.restore();
  x.drawImage(caller, 96, 14, 330, 344);

  // his call
  x.save(); shadow(x, 10, 4, 6, '#16264d99'); x.fillStyle = WHITE; x.strokeStyle = EDGE; x.lineWidth = 5;
  x.beginPath(); x.moveTo(624, 18); x.lineTo(1022, 18); x.quadraticCurveTo(1044, 18, 1044, 40); x.lineTo(1044, 92); x.quadraticCurveTo(1044, 114, 1022, 114); x.lineTo(602, 114); x.lineTo(602, 40); x.quadraticCurveTo(602, 18, 624, 18); x.closePath(); x.fill(); shadow(x, 0, 0, 0); x.stroke(); x.restore();
  x.fillStyle = '#c42a17'; fitText(x, 'Dum hai toh aao!', 390, 46); x.fillText('Dum hai toh aao!', 823, 64);
  x.fillStyle = INK; x.font = '600 28px Mukta, sans-serif'; x.fillText('Think you can beat me?', 823, 98);

  // legs, box, borders
  for (const [a, lean] of [[190, -26], [850, 26]]) { x.fillStyle = '#4f2e14'; x.strokeStyle = EDGE; x.lineWidth = 4; x.beginPath(); x.moveTo(a, 1290); x.lineTo(a + 40, 1290); x.lineTo(a + 40 + lean, H + 9); x.lineTo(a + lean, H + 9); x.closePath(); x.fill(); x.stroke(); }
  x.save(); shadow(x, 40, 12, 18, '#0a1026b3'); x.fillStyle = EDGE; x.fillRect(BOX.x - 8, BOX.y, BOX.w + 16, 940); x.restore();
  const cover = Math.max(BOX.w / ground.width, BOX.h / ground.height);
  x.save(); x.beginPath(); x.rect(BOX.x, BOX.y, BOX.w, BOX.h); x.clip();
  x.fillStyle = '#d2301c'; x.fillRect(BOX.x, BOX.y, BOX.w, BOX.h);
  x.save(); x.globalAlpha = .8; x.drawImage(ground, BOX.x + (BOX.w - ground.width * cover) / 2, BOX.y + (BOX.h - ground.height * cover) / 2, ground.width * cover, ground.height * cover); x.restore();
  x.drawImage(dentA, 118, 486, 104, 104 * dentA.height / dentA.width); x.drawImage(dentB, 862, 548, 104, 104 * dentB.height / dentB.width);
  const light = x.createRadialGradient(BOX.x + 80, BOX.y + 40, 0, BOX.x + 80, BOX.y + 40, 900); light.addColorStop(0, '#ffb07038'); light.addColorStop(1, '#3a060618'); x.fillStyle = light; x.fillRect(BOX.x, BOX.y, BOX.w, BOX.h);
  for (const px of [BOX.x, BOX.x + BOX.w - 48]) tile(x, diamonds, px, BOX.y, 48, BOX.h, 48, 1440);
  x.fillStyle = '#1c060466'; x.fillRect(BOX.x + 48, BOX.y, 7, BOX.h); x.fillRect(BOX.x + BOX.w - 55, BOX.y, 7, BOX.h);
  tile(x, petals, BOX.x, BOX.y, BOX.w, 48, 1152, 48); x.fillStyle = '#1c060466'; x.fillRect(BOX.x, BOX.y + 48, BOX.w, 7);
  x.drawImage(tl, BOX.x, BOX.y, 150, 150 * tl.height / tl.width); x.drawImage(tr, BOX.x + BOX.w - 150, BOX.y, 150, 150 * tr.height / tr.width);
  x.restore();
  x.save(); shadow(x, 12, 0, 8); x.drawImage(crown, BOX.x - 24, 86, BOX.w + 48, 304); x.restore();
  letter(x, 'ADLE', W / 2, 298, 136);
  x.font = '50px "Bakbak One"'; x.fillStyle = INK; for (let d = 1; d < 6; d++) x.fillText('ऐड ले', W / 2 + d, 358 + d); x.fillStyle = WHITE; x.fillText('ऐड ले', W / 2, 358);

  // the title you earned
  letter(x, title, W / 2, 522, 92, { font: 'Bakbak One', width: 800, shade: '#8e1a12', depth: 6 });
  plain(x, `${english}  ·  ${showName}`, W / 2, 576, 34);

  // three matchboxes, then two either side of the window with the score in it
  const w = 196, h = w * 1.3, left = W / 2 - w / 2;
  const places = [[left - 246, 612, -4], [left, 604, 2], [left + 246, 612, 4], [left - 278, 894, 3], [left + 278, 894, -3]];
  all.forEach((id, i) => {
    const [px, py, tilt] = places[i], art = labels[i];
    x.save(); x.translate(px + w / 2, py + h / 2); x.rotate((tilt * Math.PI) / 180);
    x.save(); shadow(x, 14, 8, 11); x.fillStyle = '#4a1f16'; x.fillRect(-w / 2 + 5, -h / 2 + 4, w + 5, h + 5); x.restore(); // the box's own thickness
    if (art) {
      x.drawImage(art, -w / 2, -h / 2, w, h);
      if (!PAINTED.has(id)) { const name = labelName(id).toUpperCase(); fitText(x, name, w * .76, 30); x.fillStyle = YELLOW; x.textBaseline = 'middle'; x.fillText(name, 0, h * .374); }
    } else {
      x.fillStyle = '#d8c7a0'; x.fillRect(-w / 2, -h / 2, w, h); x.strokeStyle = '#8b7a70'; x.lineWidth = 4; x.setLineDash([12, 10]); x.strokeRect(-w / 2 + 12, -h / 2 + 12, w - 24, h - 24);
      x.font = '110px "Bakbak One"'; x.fillStyle = '#a08c6c'; x.textBaseline = 'middle'; x.fillText('?', 0, 8);
    }
    x.restore();
  });
  const cx = W / 2, cy = 1022, r = 142;
  x.save(); shadow(x, 16, 9, 13); disc(x, cx, cy, r, '#3a1a08'); x.restore();
  disc(x, cx, cy, r - 3, '#f7bd12'); disc(x, cx, cy, r - 13, '#4a2c06'); disc(x, cx, cy, r - 16, brass(x, cx, cy, r)); disc(x, cx, cy, r - 36, '#3a2205');
  const paper = x.createRadialGradient(cx, cy, 30, cx, cy, r - 38); paper.addColorStop(0, '#fff6dc'); paper.addColorStop(.7, '#fff0cd'); paper.addColorStop(1, '#d9953a'); disc(x, cx, cy, r - 39, paper);
  x.fillStyle = '#d2301c'; x.font = '116px "Bakbak One"'; x.fillText(score, cx, cy + 30);
  x.fillStyle = '#8e1a12'; x.font = '600 32px Mukta, sans-serif'; x.fillText('out of 25', cx, cy + 68);

  // the bumper carries the dare, and the address once there is one
  const home = /^(localhost|127\.|\[)/.test(site) ? '' : site;
  x.fillStyle = EDGE; x.fillRect(BOX.x - 8, BUMPER, BOX.w + 16, 140);
  x.fillStyle = '#174a9c'; x.fillRect(BOX.x, BUMPER + 8, BOX.w, 124);
  x.save(); x.beginPath(); x.rect(BOX.x, BUMPER + 8, BOX.w, 124); x.clip(); const bs = Math.max(BOX.w / bumper.width, 124 / bumper.height); x.drawImage(bumper, BOX.x, BUMPER + 132 - bumper.height * bs, bumper.width * bs, bumper.height * bs);
  x.drawImage(bl, BOX.x, BUMPER + 132 - 110 * bl.height / bl.width, 110, 110 * bl.height / bl.width); x.drawImage(br, BOX.x + BOX.w - 110, BUMPER + 132 - 110 * br.height / br.width, 110, 110 * br.height / br.width); x.restore();
  letter(x, 'SAME FIVE ADS. BEAT ME!', W / 2, BUMPER + (home ? 72 : 90), 56, { width: 840, shade: INK, top: WHITE, low: WHITE, depth: 4 });
  if (home) plain(x, home, W / 2, BUMPER + 113, 30, '#ffe08a');
  return new Promise((ok) => c.toBlob(ok, 'image/jpeg', .9));
}
function tinted(img, color) { // the caller's silhouette in one color, for his cut-paper edge
  const c = document.createElement('canvas'); c.width = 330; c.height = 344; const x = c.getContext('2d');
  x.drawImage(img, 0, 0, 330, 344); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, 330, 344); return c;
}
