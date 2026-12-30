// Repaints the club's kit in every picture and draws the app icons.
//   node scripts/prebarvi.mjs                     colour and initials from vyzva.config.ts; takes one to three minutes
//   node scripts/prebarvi.mjs --barva "#c8102e"   another colour, only to try it; --tmava "#5e0716" for clubDark
//   node scripts/prebarvi.mjs --jen cviky/drepy   only the files whose path starts like this ("ikony": only the app icons)
// art-zdroj/ holds the originals with a green kit. They are never changed, so the colour can be changed any
// number of times without the pictures getting worse. The result goes to public/art under the same path.
import { mkdir, readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { clubInk } from "../lib/club-ink.ts";

sharp.cache(false); // the same path may hold a new picture
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const from = path.join(root, "art-zdroj"), to = path.join(root, "public/art");
const option = name => { const i = process.argv.indexOf("--" + name); return i < 0 ? undefined : process.argv[i + 1]; };
const config = await readFile(path.join(root, "vyzva.config.ts"), "utf8").catch(() => "");
const setting = (name, fallback) => config.match(new RegExp(`\\b${name}:\\s*["'\`]([^"'\`]+)`))?.[1] ?? fallback;
const club = option("barva") ?? setting("club", "#1f4fa3");
const clubDark = option("tmava") ?? setting("clubDark", "#143d6e");
for (const colour of [club, clubDark]) if (!/^#[0-9a-f]{6}$/i.test(colour)) throw new Error(`Barva ${colour} není ve tvaru #rrggbb.`);

// Some pictures have green that is not the kit. art-zdroj/vyjimky.json says so by file: `keep` lists colours that
// stay (an avatar's background), `spare` boxes that stay (grass), as shares of the picture: [left, top, right, bottom].
const RULES = JSON.parse(await readFile(path.join(from, "vyjimky.json"), "utf8").catch(() => "{}"));

// --- colour in OKLab: equal steps look equal, so shadows and folds survive the change ---------------------------
const linear = Float32Array.from({ length: 256 }, (_, i) => i / 255 <= .04045 ? i / 255 / 12.92 : ((i / 255 + .055) / 1.055) ** 2.4);
const gamma = Uint8ClampedArray.from({ length: 4097 }, (_, i) => 255 * (i / 4096 <= .0031308 ? 12.92 * i / 4096 : 1.055 * (i / 4096) ** (1 / 2.4) - .055));
const byte = x => gamma[x <= 0 ? 0 : x >= 1 ? 4096 : Math.round(x * 4096)];
const lab = (R, G, B) => {
  const r = linear[R], g = linear[G], b = linear[B];
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b);
  const m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b);
  const s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s];
};
const hex = h => lab(...[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
const clamp = x => x < 0 ? 0 : x > 1 ? 1 : x;
const ramp = (x, a, b) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// Cloth that is quite white has no folds left, so the lightest cloth is a little darker than paper.
const CLUB = hex(club).map((v, i) => i ? v : Math.min(v, .955)), DARK = hex(clubDark);
const apart = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
const mix = (p, q, t) => [0, 1, 2].map(i => p[i] + t * (q[i] - p[i]));
// What the kit lies next to in the app and in the pictures. A club colour close to one of them would melt into it:
// white and yellow do, blue, red or green never. Only such colours take the extra steps marked "light kit".
const CARD = hex("#fdfbf8"), CREAM = hex("#f3e7cf"), GOLD = hex("#e9ab25");
const LIGHT = Math.min(...[CARD, CREAM, GOLD].map(c => apart(CLUB, c))) < .26;
const LINE = [.6 * CLUB[0], .7 * CLUB[1] + .25 * DARK[1], .7 * CLUB[2] + .25 * DARK[2]]; // the outline: the club colour in deep shadow
const middle = list => list.sort((a, b) => a - b)[list.length >> 1];
/** The green of this picture's kit: middle lightness, chroma and hue of its green pixels. */
function kitOf(pixels) {
  const L = [], C = [], H = [];
  for (const [, l, a, b] of pixels) {
    const c = Math.hypot(a, b), h = Math.atan2(b, a);
    if (c > .05 && h > 2.2 && h < 2.8) { L.push(l); C.push(c); H.push(h); }
  }
  return L.length > 40 ? { L: middle(L), C: middle(C), H: middle(H) } : null;
}

function repaint(px, width, height, { keep = [], spare = [] } = {}, kind) {
  const kept = keep.map(hex), green = [];
  for (let i = 0; i < px.length; i += 4) {
    const R = px[i], G = px[i + 1], B = px[i + 2];
    if (!px[i + 3] || G <= R || G + 12 < B) continue; // skin, hair, gold, red, blue, grey: never the kit
    const x = (i / 4 % width) / width, y = Math.floor(i / 4 / width) / height;
    if (spare.some(([l, t, r, b]) => x >= l && x <= r && y >= t && y <= b)) continue;
    const [L, a, b] = lab(R, G, B);
    if (Math.hypot(a, b) < .012 || kept.some(k => Math.hypot(L - k[0], a - k[1], b - k[2]) < .09)) continue;
    green.push([i, L, a, b]);
  }
  const kit = kitOf(green);
  if (!kit) return false;
  // How much of a pixel is kit, 0 to 1: an edge between the shirt and a white stripe is half shirt, half white.
  // Shadows are less colourful by themselves, so they are measured against a darker green.
  const share = new Float32Array(width * height);
  for (const [i, L, a, b] of green) {
    const chroma = Math.hypot(a, b), turn = Math.abs(Math.atan2(b, a) - kit.H);
    share[i / 4] = clamp(1.12 * chroma / (kit.C * Math.min(1, L / kit.L))) * (1 - ramp(turn, .38, .68)) * ramp(chroma, .012, .035);
  }
  // A thin dark green line far from any cloth is only the glow of the original on dark hair: that stays.
  const cloth = blur(blur(share, width, height, 2).map(x => x > .55 ? 1 : 0), width, height, 4);
  for (const [i, L] of green) if (cloth[i / 4] < .001 && L < .72 * kit.L) share[i / 4] = 0;
  // The thin dark outline of the shirt has hardly any green in it. Next to the kit it belongs to the kit, or a
  // yellow shirt would keep a ragged black edge.
  const around = blur(share, width, height, 2);
  for (let n = 0; n < around.length; n++) {
    if (around[n] < .12 || share[n] > .95 || px[4 * n + 3] < 8) continue;
    const [L, a, b] = lab(px[4 * n], px[4 * n + 1], px[4 * n + 2]);
    const turn = Math.abs(Math.atan2(b, a) - kit.H), far = turn > .85; // hair and skin in shadow
    const dark = far ? (1 - ramp(L, kit.L - .12, kit.L)) * (1 - ramp(Math.hypot(a, b), .02, .045)) : 1 - ramp(L, kit.L + .02, kit.L + .14);
    // Olive edges are the kit mixed with skin.
    const mixed = clamp((a * Math.cos(kit.H) + b * Math.sin(kit.H)) / (kit.C * Math.min(1, Math.max(L, .01) / kit.L))) * (1 - ramp(turn, .55, 1.15));
    share[n] = Math.max(share[n], clamp(2.6 * around[n]) * Math.max(dark, mixed));
  }
  const light = LIGHT && lightKit(px, width, height, share, kind);
  for (let n = 0, i = 0; n < share.length; n++, i += 4) {
    const part = share[n];
    if (part <= 0) continue;
    const [L, a, b] = lab(px[i], px[i + 1], px[i + 2]), [L1, A1, B1] = light && light.field[n] ? DARK : CLUB;
    // Folds keep their depth. On a dark kit there is less room below, on a light one less room above.
    const down = Math.min(1.15, .5 + L1), up = Math.min(1.1, 1.7 * (1 - L1) / (1 - kit.L));
    // The green is taken out before the new colour goes in; what is left of an edge is the skin or the white stripe.
    const green = Math.max(0, a * Math.cos(kit.H) + b * Math.sin(kit.H)), rest = Math.min(1, 2 * (1 - part));
    const rich = Math.min(1.2, Math.max(.7, green / kit.C / part)) * part;
    const fold = L - kit.L, l = L + part * (L1 + fold * (fold < 0 ? down : up) - L);
    const x = (a - green * Math.cos(kit.H)) * rest + A1 * rich, y = (b - green * Math.sin(kit.H)) * rest + B1 * rich;
    paint(px, i, l, x, y);
  }
  if (light) light.finish();
  return true;
}
function paint(px, i, l, a, b) {
  const p = (l + .3963377774 * a + .2158037573 * b) ** 3, q = (l - .1055613458 * a - .0638541728 * b) ** 3, r = (l - .0894841775 * a - 1.291485548 * b) ** 3;
  px[i] = byte(4.0767416621 * p - 3.3077115913 * q + .2309699292 * r);
  px[i + 1] = byte(-1.2684380046 * p + 2.6097574011 * q - .3413193965 * r);
  px[i + 2] = byte(-.0041960863 * p - .7034186147 * q + 1.707614701 * r);
}

/** Light kit. Looks at what lies around the cloth before it is painted: `field` marks cloth that carries a motif of
 *  the club's own colour and is painted in the darker club colour; `finish` adds the rest after the painting. */
function lightKit(px, width, height, share, kind) {
  const size = share.length, at = n => lab(px[4 * n], px[4 * n + 1], px[4 * n + 2]);
  const cloth = share.map(x => x > .5 ? 1 : 0), stripe = new Float32Array(size), field = new Uint8Array(size);
  // A child in a white kit: the white stripes and boots are painted like the cloth, or they would look dirty next to
  // it. Everything pale and colourless counts, without asking what it is: an answer that differs between two frames of
  // a movement would flicker. Near the cloth darker tones count too, those are stripes in shadow.
  const same = kind === "child" ? 1 - ramp(apart(CLUB, CREAM), .1, .16) : 0;
  let stripeL = .87;
  if (same) {
    const zone = blur(cloth, width, height, 14), tones = [];
    for (let n = 0; n < size; n++) {
      if (share[n] > .95 || px[4 * n + 3] < 8) continue;
      const [L, a, b] = at(n), from = .68 - .23 * ramp(zone[n], .1, .3);
      stripe[n] = same * ramp(L, from, from + .13) * (1 - ramp(Math.hypot(a, b), .05, .068)) * (1 - share[n]); // skin starts at .08
      if (stripe[n] > .5 && zone[n] > .1) tones.push(L);
    }
    if (tones.length) stripeL = middle(tones);
  }
  const cover = share.map((x, n) => Math.min(1, x + stripe[n]));
  // The colour next to the cloth: the mean of everything around a pixel that is not cloth. Around the picture is a card.
  const sums = [0, 1, 2, 3].map(() => new Float32Array(size));
  for (let n = 0; n < size; n++) {
    const free = 1 - cover[n]; if (free <= 0) continue;
    const c = mix(CARD, at(n), px[4 * n + 3] / 255);
    for (let k = 0; k < 3; k++) sums[k][n] = free * c[k];
    sums[3][n] = free;
  }
  const [sL, sA, sB, sum] = sums.map(map => blur(map, width, height, 3));
  const next = n => sum[n] > .02 ? [sL[n] / sum[n], sA[n] / sum[n], sB[n] / sum[n]] : null;
  // A large area whose edge is mostly a motif of the club's own hue, like a gold flash on a yellow field.
  const colourful = c => Math.hypot(c[1], c[2]) > .08, turn = c => Math.abs(Math.atan2(c[2], c[1]) - Math.atan2(CLUB[2], CLUB[1]));
  if (kind === "patch" && colourful(CLUB)) for (const part of regions(cloth, width, height)) {
    const edge = part.length > size / 10 ? part.map(next).filter(Boolean) : [];
    if (edge.filter(c => colourful(c) && turn(c) < .8).length > .5 * edge.length) for (const n of part) field[n] = 1;
  }
  const near = blur(field, width, height, 2);
  for (let n = 0; n < size; n++) if (near[n] > 0) field[n] = 1;

  function finish() {
    // Cloth cut by the edge of the picture goes on behind it.
    const whole = blur(new Float32Array(size).fill(1), width, height, 3);
    const [inside, beside] = [cover, share].map(map => blur(map.map((x, n) => x * px[4 * n + 3] / 255), width, height, 3).map((x, n) => x / whole[n]));
    const dark = new Float32Array(size);
    if (kind !== "patch") for (let n = 0; n < size; n++) if (beside[n] > .05 && px[4 * n + 3] > 8) {
      const [L, a, b] = at(n);
      dark[n] = (1 - ramp(L, .5, .7)) * (1 - ramp(Math.hypot(a, b), .04, .07));
    }
    const thick = blur(dark, width, height, 4);
    for (let n = 0; n < size; n++) {
      if (inside[n] <= .05 || px[4 * n + 3] < 8) continue;
      let c = at(n), changed = false;
      if (stripe[n] > 0) {
        c = mix(c, [CLUB[0] + 1.1 * Math.min(0, c[0] - stripeL), CLUB[1], CLUB[2]], stripe[n]); changed = true;
      }
      const other = field[n] ? null : next(n);
      const edge = other ? cover[n] * ramp(1 - inside[n], .04, .4) * (1 - ramp(apart(other, CLUB), .1, .25)) : 0;
      // The dark outline of the original is broken into pieces by a light shirt: they become a part of the new one.
      const rag = dark[n] * ramp(beside[n], .1, .3) * (1 - ramp(thick[n], .45, .7));
      const line = Math.max(.85 * edge, .85 * rag);
      if (line > .01) { c = mix(c, LINE, line); changed = true; }
      if (changed) paint(px, 4 * n, ...c);
    }
  }
  return { field, finish };
}

/** Connected parts of a map of zeros and ones, each as a list of its pixels. */
function regions(map, width, height) {
  const seen = new Uint8Array(map.length), found = [];
  for (let start = 0; start < map.length; start++) {
    if (!map[start] || seen[start]) continue;
    const part = [start]; seen[start] = 1;
    for (const n of part) {
      const x = n % width;
      for (const m of [x > 0 ? n - 1 : n, x < width - 1 ? n + 1 : n, n - width, n + width])
        if (m >= 0 && m < map.length && map[m] && !seen[m]) { seen[m] = 1; part.push(m); }
    }
    found.push(part);
  }
  return found;
}

/** Mean of the square around each pixel, across and then down. */
function blur(map, width, height, reach) {
  const pass = (source, length, lines, step, jump) => {
    const out = new Float32Array(source.length);
    for (let line = 0; line < lines; line++) {
      const start = line * jump; let sum = 0;
      for (let k = -reach; k < length; k++) {
        if (k + reach < length) sum += source[start + (k + reach) * step];
        if (k - reach - 1 >= 0) sum -= source[start + (k - reach - 1) * step];
        if (k >= 0) out[start + k * step] = sum / (2 * reach + 1);
      }
    }
    return out;
  };
  return pass(pass(map, width, height, 1, width), height, width, width, 1);
}

const KIND = { nasivky: "patch", samolepky: "patch", cviky: "child", tvare: "child" };
const only = option("jen");
let count = 0;
for (const file of (await readdir(from, { recursive: true })).map(f => f.split(path.sep).join("/")).sort()) {
  if (!file.endsWith(".webp") || (only && !file.startsWith(only))) continue;
  const { data, info } = await sharp(path.join(from, file)).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
    .catch(error => { throw new Error(`Obrázek art-zdroj/${file} nejde přečíst: ${error.message}`); });
  if (!repaint(data, info.width, info.height, RULES[file], KIND[file.split("/")[0]])) console.warn(file + ": nenašel jsem žádnou zelenou.");
  await mkdir(path.dirname(path.join(to, file)), { recursive: true });
  await sharp(data, { raw: info }).webp({ quality: 78, alphaQuality: 90, effort: 5, smartSubsample: true }).toFile(path.join(to, file));
  count++;
}
console.log(`Přebarveno ${count} obrázků na ${club}.`);
if (!only || only === "ikony") await icons();

/** The app icons: the crest from components/Crest.tsx on a square of the darker club colour. */
async function icons() {
  const dark = clubDark, paper = setting("paper", "#f7f2e7"), initials = setting("initials", "FK").slice(0, 4);
  const { ink, shade, edge } = clubInk({ club, clubDark, paper });
  const colour = { "var(--klub)": club, "var(--klub-tmava)": dark, "var(--papir)": paper, "var(--zlata)": setting("accent", "#f2b632"), "var(--na-klubu)": ink, "var(--klub-stin)": shade, "var(--klub-obrys)": edge };
  const shapes = ((await readFile(path.join(root, "components/Crest.tsx"), "utf8")).match(/<(path|circle|rect|ellipse|polygon)\b[^>]*\/>/g) ?? [])
    .filter(shape => !shape.includes("data-motif") || shape.includes(`data-motif="${setting("motif", "fotbal")}"`)).join("")
    .replace(/var\(--[a-z-]+\)/g, name => colour[name] ?? dark).replaceAll("strokeWidth", "stroke-width").replaceAll("strokeLinejoin", "stroke-linejoin");
  if (!shapes) return console.warn("V components/Crest.tsx není kreslený znak, ikony nechávám být.");
  const S = 1000;
  // The letters are drawn by the same tool as the link preview: it reads the app's own font on every computer.
  const { ImageResponse } = await import("next/og.js");
  const word = { type: "div", props: { style: { display: "flex", padding: 60, fontSize: 300, letterSpacing: 6, fontFamily: "Nunito", color: ink }, children: initials } };
  const font = { name: "Nunito", data: await readFile(path.join(root, "public/fonts/nunito-900.woff")), weight: 900 };
  const letters = await new ImageResponse(word, { width: 1400, height: 540, fonts: [font] }).arrayBuffer()
    .then(text => sharp(Buffer.from(text)).trim().resize({ width: S * .61, height: S * .235, fit: "inside" }).png().toBuffer({ resolveWithObject: true }));
  const crest = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 100 100">${shapes}</svg>`))
    .composite([{ input: letters.data, left: Math.round((S - letters.info.width) / 2), top: Math.round(S * .34 - letters.info.height / 2) }]).png().toBuffer();
  const icon = async (size, file, share) => {
    const inner = Math.round(size * share), at = Math.round((size - inner) / 2);
    await sharp({ create: { width: size, height: size, channels: 4, background: share < 1 ? dark : "#0000" } })
      .composite([{ input: await sharp(crest).resize(inner, inner).toBuffer(), left: at, top: at }]).png({ compressionLevel: 9, palette: true }).toFile(path.join(root, file));
  };
  await icon(512, "public/icon-512.png", .7); // Android may cut the icon to a circle: the crest stays inside it
  await icon(192, "public/icon-192.png", .7);
  await icon(180, "app/apple-icon.png", .78);
  await icon(96, "app/icon.png", 1);
  console.log("Ikony aplikace jsou hotové.");
}
