// Every sound is made here in the browser, except the caller's recorded lines (src/voice.js), where he has them.
import { VOICE } from './voice.js';
let ctx, master, street, on = false, timers = [], ducked = false, fx = -9, turned = -9, calls = 0;
const now = () => ctx.currentTime;
const rand = (a, b) => a + Math.random() * (b - a);

function noise(seconds) {
  const b = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
function env(peak, attack, decay, at = now(), out = master) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(peak, at + attack); g.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
  g.connect(out); return g;
}
function tone(freq, { type = 'sine', peak = .2, attack = .005, decay = .3, at = now(), to, out = master } = {}) {
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, at);
  if (to) o.frequency.exponentialRampToValueAtTime(to, at + attack + decay);
  o.connect(env(peak, attack, decay, at, out)); o.start(at); o.stop(at + attack + decay + .05);
}
function burst({ freq = 1000, q = 1, peak = .2, decay = .1, at = now(), type = 'bandpass', out = master }) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
  s.buffer = noise(Math.min(decay + .1, 3)); f.type = type; f.frequency.value = freq; f.Q.value = q;
  s.connect(f).connect(env(peak, .003, decay, at, out)); s.start(at);
}
// Reedy voice, close to a small harmonium.
function reed(freq, at, len, peak = .05, out = street) {
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1900; lp.connect(env(peak, .05, len, at, out));
  for (const d of [-4, 5]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = freq; o.detune.value = d; o.connect(lp); o.start(at); o.stop(at + len + .1); }
}
const SA = 246.9, NOTE = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2]; // Sa Re Ga Pa Dha Sa, as in raga Bhoopali
const TUNES = [[0, 1, 2, 3, 2, 1, 0], [3, 4, 5, 4, 3, 2, 3], [2, 3, 4, 3, 2, 1, 2, 0], [5, 4, 3, 2, 1, 2, 0]];

const CALLS = [[0, 1, 2, 3, 2, 1, 0], [2, 3, 4, 3, 4, 3, 2], [3, 3, 4, 5, 4, 3, 3], [0, 2, 3, 2, 3, 1, 0]]; // each settles on its last two notes
function dhol(at, low) {
  if (low) tone(120, { peak: .22, decay: .22, to: 62, at, out: street });
  else { tone(330, { type: 'triangle', peak: .07, decay: .07, at, out: street }); burst({ freq: 1900, peak: .04, decay: .04, at, out: street }); }
}
function every(fn, min, max) {
  const again = () => { const id = setTimeout(() => { timers = timers.filter((t) => t !== id); if (on && !ducked && !document.hidden) fn(); if (on) again(); }, rand(min, max)); timers.push(id); };
  again();
}
function startStreet() {
  const s = ctx.createBufferSource(); s.buffer = noise(4); s.loop = true;
  for (const [freq, q, vol, lfoRate] of [[430, 1.2, .05, .23], [900, 2, .022, .37], [180, .8, .05, .11]]) {
    const f = ctx.createBiquadFilter(), g = ctx.createGain(), lfo = ctx.createOscillator(), depth = ctx.createGain();
    f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol; lfo.frequency.value = lfoRate; depth.gain.value = vol * .55;
    lfo.connect(depth).connect(g.gain); s.connect(f).connect(g).connect(street); lfo.start();
  }
  s.start();
  const groove = () => { // a relaxed keherwa, eight beats
    const beat = .27, t = now() + .06;
    [1, 0, 0, 2, 0, 2, 1, 0].forEach((k, i) => { if (k) dhol(t + i * beat, k === 1); else if (Math.random() < .5) dhol(t + i * beat, false); });
  };
  const loop = setInterval(() => { if (on && !ducked && !document.hidden) groove(); }, 2160); timers.push(loop);
  every(() => { const t = now() + .05; TUNES[Math.floor(rand(0, 4))].forEach((n, i) => reed(SA * NOTE[n], t + i * .27, .3)); }, 5000, 11000);
  every(() => { const t = now(); [0, .13, .26].forEach((d) => tone(2350, { peak: .05, decay: .35, at: t + d, out: street })); }, 7000, 17000);
  every(() => { const t = now(); [0, .22].forEach((d) => tone(410, { type: 'square', peak: .018, decay: .14, at: t + d, out: street })); }, 13000, 29000);
}

const clips = {}; let speaking = null;
async function speak(key) { // his recorded line, through a tin megaphone, once any win or coin sound has had its say
  const wait = now() - fx < .3 ? .75 : now() - turned < .3 ? .6 : 0, asked = speaking = {};
  try {
    clips[key] ??= fetch(`assets/voice/${key}.mp3`).then((r) => { if (!r.ok) throw new Error(key); return r.arrayBuffer(); }).then((b) => ctx.decodeAudioData(b));
    const buffer = await clips[key]; if (!on || speaking !== asked) return; // a newer line has replaced this one
    lastLine?.stop?.();
    const s = lastLine = ctx.createBufferSource(), dry = ctx.createGain(), horn = ctx.createBiquadFilter(), wet = ctx.createGain(), echo = ctx.createDelay(1), back = ctx.createGain();
    s.buffer = buffer; dry.gain.value = .75; horn.type = 'bandpass'; horn.frequency.value = 1500; horn.Q.value = .8; wet.gain.value = .5; echo.delayTime.value = .17; back.gain.value = .16;
    s.connect(dry).connect(master); s.connect(horn).connect(wet).connect(master); wet.connect(echo).connect(back).connect(master);
    s.start(now() + wait);
  } catch { delete clips[key]; }
}
let lastLine = null;

export const sound = {
  get on() { return on; },
  start() {
    if (on) return;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ctx = new AC(); master = ctx.createGain(); street = ctx.createGain();
      const limiter = ctx.createDynamicsCompressor(); master.connect(limiter).connect(ctx.destination); street.connect(master);
    }
    ctx.resume(); on = true; master.gain.value = .8; street.gain.value = ducked ? 0 : .8;
    if (!this.running) { this.running = true; startStreet(); } 
  },
  stop() { on = false; if (master) master.gain.value = 0; ctx?.suspend(); },
  toggle() { if (on) this.stop(); else this.start(); return on; },
  duck(yes) { ducked = yes; if (ctx) street.gain.setTargetAtTime(yes ? 0 : .8, now(), .4); },
  // His call, sung on the harmonium: one note a syllable, rising and then settling, with ankle bells. The words are in his bubble.
  // It used to be the device's Hindi speech, which was flat and read the punctuation aloud.
  call(hindi) {
    if (on && VOICE[hindi]) return speak(VOICE[hindi]);
    if (!on || !hindi || now() - fx < .3) return; // a win or a wrong answer has its own sound
    const beats = Math.min(9, Math.max(4, (hindi.match(/[\u0904-\u0939\u0958-\u0961]/g)?.length ?? 5) - (hindi.match(/\u094d/g)?.length ?? 0)));
    const tune = CALLS[calls++ % CALLS.length], start = now() + (now() - turned < .3 ? .85 : .06);
    const notes = [...Array.from({ length: beats - 2 }, (_, i) => tune[i % (tune.length - 2)]), ...tune.slice(-2)];
    let t = start;
    notes.forEach((n, i) => { const last = i === notes.length - 1, len = last ? .62 : i % 2 ? .13 : .2; reed(SA * NOTE[n], t, len, last ? .1 : .085, master); t += len + .015; });
    for (const at of [start, start + .3, t - .62]) for (const f of [5200, 6700, 8100]) burst({ freq: f, q: 9, peak: .05, decay: .09, at: at + rand(0, .02) });
  },
  ...Object.fromEntries(Object.entries({
    coin() { const t = now(); tone(2100, { peak: .16, decay: .3, at: t }); tone(3150, { peak: .1, decay: .4, at: t + .05 }); tone(1700, { peak: .1, decay: .25, at: t + .3 }); burst({ freq: 700, peak: .15, decay: .06, at: t + .42 }); },
    crank() { const t = now() + .1; for (let i = 0; i < 11; i++) burst({ freq: 1500 + (i % 2) * 500, q: 4, peak: .12, decay: .03, at: t + i * .062 }); },
    wrong() { tone(210, { type: 'triangle', peak: .3, decay: .4, to: 80 }); },
    aisle() { const t = now(); reed(SA * 1.5, t, .16, .12, master); reed(SA * 1.5, t + .2, .22, .12, master); },
    win() { const t = now(); [0, 2, 3, 5, 4, 5].forEach((n, i) => reed(SA * NOTE[n] * 2, t + i * .13, i === 5 ? .8 : .18, .13, master)); [0, .26, .39, .65, .78].forEach((d, i) => tone(i % 2 ? 300 : 120, { peak: .3, decay: .2, to: i % 2 ? 240 : 60, at: t + d })); },
    lose() { const t = now(); [3, 2, 1, 0].forEach((n, i) => reed(SA * NOTE[n], t + i * .24, .3, .11, master)); },
    match() { burst({ freq: 3600, q: .6, peak: .3, decay: .5 }); },
    horn() { const t = now(); [0, 2, 3, 2, 3, 5, 3, 5].forEach((n, i) => { for (const m of [1, 1.26]) tone(SA * NOTE[n] * 1.5 * m, { type: 'square', peak: .07, decay: .17, at: t + i * .15 }); }); },
    thunder() { burst({ freq: 130, type: 'lowpass', peak: .9, decay: 2.4 }); const t = now(); [0, .5].forEach((d) => tone(620, { type: 'sawtooth', peak: .07, attack: .12, decay: .4, to: 880, at: t + 1.5 + d })); },
    moo() { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520; lp.connect(master); tone(165, { type: 'sawtooth', peak: .4, attack: .25, decay: 1.1, to: 112, out: lp }); },
  }).map(([name, fn]) => [name, (...a) => { if (!on) return; if (['wrong', 'aisle', 'win', 'lose', 'horn', 'thunder', 'moo'].includes(name)) fx = now(); else if (name === 'crank') turned = now(); fn(...a); }])),
};
