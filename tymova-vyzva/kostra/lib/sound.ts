// Sound effects, all synthesised with Web Audio: no files. The setting (on by default) is remembered on the device;
// features.sounds in vyzva.config.ts turns them off for the whole team.
// Nothing touches the browser on import: the AudioContext is created in the first tap, and only while sound is on.
// The musical sounds use the C major pentatonic, so overlapping ones stay in tune together.
import config from "@/vyzva.config";
import { memory } from "./client";

export const BEAT_MS = 500;

export type SoundName =
  | "tuk"       // a wooden tick: PIN keys, tabs, picking an option
  | "plus"      // + on a drill: climbs the scale on quick repeats
  | "minus"     // − on a drill
  | "ulozeno"   // a training was saved
  | "odmena"    // a new badge, the goal
  | "chyba"     // something was refused
  | "vstup"     // signed in
  | "reakce"    // a reaction added
  | "odznak"    // a badge is shown
  | "otocka"    // a card turns over
  | "kop"       // a pass to a teammate
  | "objev"     // a secret found
  | "cvak"      // toys on the scene: a switch,
  | "piskot"    // a whistle,
  | "cinkot"    // glass
  | "pip"       // and a bird
  | "oslava";   // the celebration's tune

/** What one sound writes into: a context, an output, a start time and what it created. */
interface Kit { ctx: AudioContext; out: AudioNode; t: number; n: number; nodes: AudioNode[]; sources: AudioScheduledSourceNode[] }
interface Recipe { db: number; play: (k: Kit) => void }

const MASTER = 0.34;
const VOICE_DB = 9;
const MAX_VOICES = 8;
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

function add<T extends AudioNode>(k: Kit, node: T): T {
  k.nodes.push(node);
  return node;
}
/** A gain that rises to `vol` in `a` s, holds `h` s and dies away over `d` s. */
function envelope(k: Kit, at: number, vol: number, a: number, h: number, d: number) {
  const gain = add(k, k.ctx.createGain()), from = k.t + at, p = gain.gain;
  p.setValueAtTime(0, from);
  p.linearRampToValueAtTime(vol, from + a);
  if (h > 0) p.setValueAtTime(vol, from + a + h);
  p.exponentialRampToValueAtTime(1e-4, from + a + h + d);
  gain.connect(k.out);
  return { gain, from, to: from + a + h + d + 0.02 };
}
function run(k: Kit, source: AudioScheduledSourceNode, from: number, to: number) {
  source.start(from);
  source.stop(to);
  k.sources.push(add(k, source));
}
function filter(k: Kit, type: BiquadFilterType, f: number, q = 0.7) {
  const b = add(k, k.ctx.createBiquadFilter());
  b.type = type;
  b.frequency.value = f;
  b.Q.value = q;
  return b;
}

interface Tone { f: number; to?: number; glide?: number; at?: number; type?: OscillatorType; vol?: number; a?: number; h?: number; d?: number; lp?: number }
/** One pitched note; `to` glides to another frequency. */
function tone(k: Kit, { f, to, glide, at = 0, type = "sine", vol = 0.3, a = 0.004, h = 0, d = 0.2, lp }: Tone) {
  const env = envelope(k, at, vol, a, h, d), osc = k.ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(f, env.from);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, env.from + (glide ?? a + h + d));
  if (lp) osc.connect(filter(k, "lowpass", lp)).connect(env.gain);
  else osc.connect(env.gain);
  run(k, osc, env.from, env.to);
}

let hiss: AudioBuffer | undefined;
interface Noise { at?: number; vol?: number; a?: number; d?: number; type?: BiquadFilterType; f?: number; q?: number; to?: number }
/** A burst of filtered noise: a kick, a clap, a whoosh. */
function noise(k: Kit, { at = 0, vol = 0.3, a = 0.003, d = 0.1, type = "bandpass", f = 1000, q = 0.8, to }: Noise) {
  if (!hiss) {
    hiss = k.ctx.createBuffer(1, k.ctx.sampleRate, k.ctx.sampleRate);
    const data = hiss.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const env = envelope(k, at, vol, a, 0, d), band = filter(k, type, f, q), source = k.ctx.createBufferSource();
  if (to) {
    band.frequency.setValueAtTime(f, env.from);
    band.frequency.exponentialRampToValueAtTime(to, env.to);
  }
  source.buffer = hiss;
  source.loop = true;
  source.connect(band).connect(env.gain);
  run(k, source, env.from, env.to);
}

/** A glockenspiel: a sine with two quieter, quicker partials. */
function bell(k: Kit, midi: number, at: number, vol: number, d = 0.5) {
  const f = hz(midi);
  tone(k, { f, at, vol, a: 0.002, d });
  tone(k, { f: f * 2.76, at, vol: vol * 0.28, a: 0.002, d: d * 0.35 });
}
/** A marimba: a round sine with a short bright overtone. */
function mallet(k: Kit, midi: number, at: number, vol: number, d = 0.18) {
  const f = hz(midi);
  tone(k, { f, at, vol, a: 0.003, d });
  tone(k, { f: f * 4, at, vol: vol * 0.16, a: 0.002, d: d * 0.22 });
}
/** A soft horn: two slightly detuned saws. */
function brass(k: Kit, midi: number, at: number, vol: number, h: number, d: number) {
  for (const cents of [-6, 6]) tone(k, { f: hz(midi + cents / 100), type: "sawtooth", lp: 1500, at, vol: vol / 2, a: 0.03, h, d });
}
function clap(k: Kit, at: number, vol: number) {
  for (const dt of [0, 0.011, 0.022]) noise(k, { at: at + dt, f: 1250, q: 2.2, a: 0.001, d: 0.02, vol });
  noise(k, { at: at + 0.024, f: 1150, q: 1.8, a: 0.001, d: 0.16, vol: vol * 0.8 });
}

const pentatonic = [72, 74, 76, 79, 81, 84, 86, 88];
const recipes: Record<SoundName, Recipe> = {
  tuk: { db: 5.5, play: k => mallet(k, 79, 0, 0.26, 0.05) },
  plus: { db: 3.5, play: k => mallet(k, pentatonic[Math.min(k.n, pentatonic.length) - 1], 0, 0.32, 0.1) },
  minus: { db: 0.5, play: k => tone(k, { f: hz(64), to: hz(60), glide: 0.05, type: "triangle", lp: 900, d: 0.07, vol: 0.5 }) },
  ulozeno: { db: -7, play: k => {
    [72, 76, 79, 84].forEach((m, i) => mallet(k, m, i * 0.07, 0.3, i === 3 ? 0.45 : 0.16));
    bell(k, 88, 0.21, 0.07);
  } },
  odmena: { db: -8, play: k => {
    [67, 72, 76].forEach((m, i) => brass(k, m, i * 0.1, 0.4, 0.05, 0.05));
    [72, 76, 79].forEach(m => brass(k, m, 0.32, 0.26, 0.42, 0.5));
    [84, 88, 91, 96].forEach((m, i) => bell(k, m, 0.34 + i * 0.08, 0.06, 0.4));
  } },
  chyba: { db: -4, play: k => {
    tone(k, { f: hz(64), type: "triangle", lp: 700, d: 0.09, vol: 0.45 });
    tone(k, { at: 0.1, f: hz(60), type: "triangle", lp: 700, d: 0.14, vol: 0.45 });
  } },
  vstup: { db: -2.5, play: k => { bell(k, 79, 0, 0.15, 0.4); bell(k, 84, 0.1, 0.17); } },
  reakce: { db: 6, play: k => {
    tone(k, { f: hz(72), to: hz(84), glide: 0.06, d: 0.09, vol: 0.4 });
    bell(k, 88, 0.05, 0.06, 0.2);
  } },
  odznak: { db: -1, play: k => [79, 84, 88].forEach((m, i) => bell(k, m, i * 0.06, 0.12, 0.45)) },
  otocka: { db: -4, play: k => noise(k, { f: 350, to: 1600, q: 1.6, a: 0.14, d: 0.2, vol: 0.9 }) },
  kop: { db: -4, play: k => {
    tone(k, { f: 150, to: 55, d: 0.14, vol: 0.8 });
    noise(k, { f: 1400, q: 0.9, d: 0.03, vol: 0.4 });
  } },
  objev: { db: -2, play: k => [84, 86, 88, 91, 93, 96].forEach((m, i) => bell(k, m, i * 0.06, 0.1, 0.5)) },
  cvak: { db: 1, play: k => {
    noise(k, { type: "highpass", f: 2600, a: 0.001, d: 0.02, vol: 0.5 });
    tone(k, { f: 900, to: 420, d: 0.03, vol: 0.3 });
  } },
  piskot: { db: -9, play: k => [2350, 2480].forEach(f => {
    // The pea inside: the note trembles.
    for (let i = 0; i < 9; i++) tone(k, { f, to: f * 1.04, at: i * 0.034, a: 0.006, h: 0.014, d: 0.02, vol: 0.26 });
  }) },
  cinkot: { db: -4, play: k => [96, 91, 98, 89, 94].forEach((m, i) => bell(k, m, i * 0.045, 0.12, 0.22)) },
  pip: { db: -4, play: k => [0, 0.11, 0.2].forEach(at => tone(k, { f: 2700, to: 3900, glide: 0.05, at, a: 0.004, d: 0.07, vol: 0.24 })) },
  // The first two beats are the pickup. Then the feet get the low drum and the paws the handclap.
  oslava: { db: -7, play: k => {
    const beat = BEAT_MS / 1000;
    if (k.n < 2) {
      brass(k, k.n ? 76 : 67, 0, .35, .08, .18);
      bell(k, k.n ? 84 : 79, beat / 2, .14);
      return;
    }
    const i = (k.n - 2) % 8, bar = Math.floor((k.n - 2) / 8);
    if (i % 2 === 0 || i === 7) tone(k, { f: 156, to: 62, d: .19, vol: i === 7 ? .32 : .54 });
    if (i % 2) clap(k, 0, .27);
    if (i === 6 || (i === 3 && bar % 2)) clap(k, beat / 2, .18);
    if (bar % 4 !== 2 && i < 6) noise(k, { type: "highpass", f: 4200, at: beat / 2, d: .075, vol: .075 });
    if (i === 0 && bar % 4 === 0) [72, 76, 79].forEach(m => brass(k, m, 0, .14, .15, .38));
    if (i === 7) bell(k, [84, 79, 81, 88][bar % 4], 0, .13);
  } },
};

// --- The setting -----------------------------------------------------------------------------------------------

const listeners = new Set<() => void>();
let setting: boolean | undefined;
export const soundOn = () => config.features.sounds && typeof window !== "undefined" && (setting ??= memory.get("zvuky") !== "0");
export function setSoundOn(on: boolean) {
  setting = on;
  memory.set("zvuky", on ? "1" : "0");
  if (!on) for (const v of [...voices]) stop(v);
  for (const listener of listeners) listener();
}
export function onSoundSetting(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

// --- The engine ------------------------------------------------------------------------------------------------

interface Voice { name: SoundName; bus: GainNode; k: Kit }
const voices: Voice[] = [];
let ctx: AudioContext | undefined;
let master: GainNode | undefined;
let last = { name: "", n: 0, at: 0 };

/** Runs inside a tap: browsers let a page make sound only from there. */
function unlock() {
  if (!soundOn() || document.hidden || navigator.userActivation?.isActive === false) return;
  try {
    if (!ctx) {
      // An iPhone in silent mode stays silent, and music playing from another app goes on.
      const session = (navigator as { audioSession?: { type: string } }).audioSession;
      if (session) session.type = "ambient";
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = MASTER;
      const limit = ctx.createDynamicsCompressor();
      limit.threshold.value = -12;
      limit.ratio.value = 8;
      master.connect(limit).connect(ctx.destination);
    }
    if (ctx.state !== "running") ctx.resume().catch(() => {});
  } catch { /* No Web Audio: the game is silent. */ }
}
if (typeof window !== "undefined") {
  for (const type of ["pointerdown", "keydown", "touchend", "click"]) addEventListener(type, unlock, { capture: true, passive: true });
  document.addEventListener("visibilitychange", () => { if (document.hidden) ctx?.suspend().catch(() => {}); });
}

function stop(v: Voice) {
  if (!ctx) return;
  v.bus.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
  for (const source of v.k.sources) source.stop(ctx.currentTime + 0.1);
}

/** Plays a sound when sound is on, the page is visible and a tap has unlocked the audio. Never throws. Returns a
 *  function that ends it early. `volume`: 1 is normal. */
export function playSound(name: SoundName, { volume = 1, beat, ahead = 0 }: { volume?: number; beat?: number; ahead?: number } = {}): () => void {
  const silent = () => {};
  if (!soundOn() || document.hidden) return silent;
  unlock();
  if (!ctx || !master || (ctx.state !== "running" && navigator.userActivation?.isActive === false)) return silent;
  const now = performance.now();
  // The same sound twice within one frame is one sound.
  if (beat === undefined && last.name === name && now - last.at < 40) return silent;
  last = { name, n: last.name === name && now - last.at < 1200 ? last.n + 1 : 1, at: now };
  if (voices.length >= MAX_VOICES) stop(voices.shift()!);
  const bus = ctx.createGain(), recipe = recipes[name];
  bus.gain.value = volume * 10 ** ((VOICE_DB + recipe.db) / 20);
  bus.connect(master);
  const v: Voice = { name, bus, k: { ctx, out: bus, t: ctx.currentTime + 0.005 + ahead / 1000, n: beat ?? last.n, nodes: [], sources: [] } };
  try { recipe.play(v.k); } catch { return silent; }
  voices.push(v);
  let playing = v.k.sources.length;
  for (const source of v.k.sources) source.onended = () => {
    if (--playing) return;
    if (voices.includes(v)) voices.splice(voices.indexOf(v), 1);
    for (const node of v.k.nodes) node.disconnect();
    bus.disconnect();
  };
  return () => stop(v);
}

// Both the canvas and the audio scheduler read this clock. Muting never resets the choreography.
export function partyClock() {
  let start = performance.now(), paused = document.hidden ? start : undefined, timer = 0;
  let previous = () => {}, current = () => {};
  const elapsed = () => (paused ?? performance.now()) - start;
  function schedule(beat: number) {
    if (document.hidden || !soundOn()) return;
    beat = Math.max(beat, Math.floor(elapsed() / BEAT_MS));
    previous = current;
    current = playSound("oslava", { beat, ahead: Math.max(0, beat * BEAT_MS - elapsed()) });
    timer = window.setTimeout(() => schedule(beat + 1), (beat + 1) * BEAT_MS - elapsed() - 70);
  }
  function stop() {
    clearTimeout(timer);
    previous(); current();
  }
  function sync() {
    stop();
    if (document.hidden) paused ??= performance.now();
    else {
      if (soundOn() && ctx?.state === "suspended") ctx.resume().catch(() => {});
      if (paused !== undefined) start += performance.now() - paused;
      paused = undefined;
      schedule(Math.ceil(elapsed() / BEAT_MS));
    }
  }
  document.addEventListener("visibilitychange", sync);
  const unsubscribe = onSoundSetting(sync);
  schedule(0);
  return { elapsed, close() { stop(); unsubscribe(); document.removeEventListener("visibilitychange", sync); } };
}
