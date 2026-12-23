// Рисует слои пейзажа один раз на размер окна и тему. Потом paint.js только двигает готовые картинки.
import { clamp, rnd } from "../core/math.js";
import { CLOUDS, RIDGES, THEMES, WATER } from "./themes.js";

const FOOT = 10; // на сколько рядов гряда уходит под воду, чтобы при сдвиге не было щели

export const glyphFont = (ch) => `${Math.round(ch * .8)}px ui-monospace, Menlo, Consolas, monospace`;

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const css = (c, light = 1, alpha = 1) => `rgba(${c.map((v) => clamp(Math.round(v * light), 0, 255)).join(",")},${alpha})`;

/** Лист в клетку: cell() красит клетку, glyph() ставит в неё символ. */
function sheet(cols, rows, { cw, ch, scale }) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(cols * cw * scale); canvas.height = Math.ceil(rows * ch * scale);
  const g = canvas.getContext("2d");
  g.scale(scale, scale); g.font = glyphFont(ch); g.textAlign = "center"; g.textBaseline = "middle";
  return {
    canvas,
    cell(x, y, color) { g.fillStyle = color; g.fillRect(x * cw, y * ch, cw, ch); },
    glyph(char, x, y, color) { g.fillStyle = color; g.fillText(char, (x + .5) * cw, (y + .5) * ch); },
  };
}

function sky(T, G, name) {
  const s = sheet(G.cols + 1, G.rows + 1, G), stops = T.sky.map(rgb);
  for (let y = 0; y <= G.rows; y++) for (let x = 0; x <= G.cols; x++) {
    const f = clamp(y / G.shore, 0, .999) * (stops.length - 1), k = Math.floor(f);
    s.cell(x, y, css(mix(stops[k], stops[k + 1], f - k), 1 + (rnd(x >> 2, y) - .5) * .035));
  }
  if (name === "dark") for (let i = 0; i < G.cols * .42; i++) {
    s.glyph(".'+*.'."[i % 7], Math.floor(rnd(i, 21) * G.cols), Math.floor(rnd(i, 22) * G.rows * .48), `rgba(255,255,255,${.45 + rnd(i, 23) * .5})`);
  }
  return s.canvas;
}

function clouds(T, G) {
  const pan = panCols(CLOUDS.pan, G), cols = G.cols + pan + 8, s = sheet(cols, Math.ceil(G.rows * .6), G);
  for (let i = 0; i < cols / 7; i++) {
    const y = Math.floor(rnd(i, 31) * G.rows * .56), x0 = Math.floor(rnd(i, 32) * cols), len = 9 + Math.floor(rnd(i, 33) * 26), alpha = T.cloudAlpha * (.45 + rnd(i, 34) * .55);
    for (let k = 0; k < len; k++) {
      const body = Math.sin((k + .5) / len * Math.PI);
      s.cell(x0 + k, y, `rgba(${T.cloud},${(alpha * Math.min(1, body * 1.5)).toFixed(2)})`);
      if (body > .3 && rnd(x0 + k, y + 7) < .5) s.glyph(rnd(k, y) < .3 ? "~" : "-", x0 + k, y, `rgba(${T.glyph},.6)`);
    }
  }
  return { ...CLOUDS, kind: "cloud", canvas: s.canvas, y: 0, hidden: pan * G.cw };
}

/** Силуэт гряды: высота в каждом столбце и с какой стороны вершины он стоит. */
function outline(ridge, li, cols, G) {
  const peaks = Array.from({ length: ridge.peaks + Math.floor(cols / 40) }, (_, i) => ({
    x: rnd(i, li + 41) * cols,
    top: ridge.height * G.rows * (.22 + .78 * Math.pow(rnd(i, li + 51), 1.4)),
    left: .35 + rnd(i, li + 61) * .75, right: .35 + rnd(i, li + 65) * .75,
    flat: rnd(i, li + 69) < .4 ? 2 + rnd(i, li + 73) * 3 : 0,
  }));
  const height = [], shaded = [];
  for (let x = -1; x <= cols; x++) {
    let best = rnd(Math.floor(x / 5), li + 71) * 2.2, center = x;
    for (const p of peaks) {
      const dx = Math.max(0, Math.abs(x - p.x) - p.flat);
      const v = p.top - dx * (x < p.x ? p.left : p.right) * (1 + .35 * Math.sin(dx * .55 + p.x)) + Math.sin(x * .9 + li) * .5;
      if (v > best) { best = v; center = p.x; }
    }
    height.push(Math.round(ridge.base * G.rows - best)); shaded.push(x > center);
  }
  return { height, shaded };
}

function mountains(T, G, ridge, li) {
  const pan = panCols(ridge.pan, G), cols = G.cols + pan + 4, { height, shaded } = outline(ridge, li, cols, G);
  const y0 = Math.max(0, Math.min(...height) - 1), bottom = G.shore + FOOT, s = sheet(cols, bottom - y0, G), top = rgb(T.m[li]), deep = rgb(T.deep[li]);
  for (let x = 0; x < cols; x++) {
    const h = height[x + 1], l = height[x], r = height[x + 2], dark = shaded[x + 1];
    const tip = l > h && r > h ? "^" : l > h ? "/" : r > h ? "\\" : "";
    if (tip && h - 1 >= y0) s.glyph(tip, x, h - 1 - y0, css(top, T.edge, .95));
    for (let y = h; y < bottom; y++) {
      const depth = clamp((y - h) / (G.rows * .3), 0, 1), near = y - h < 1, run = rnd(x >> 2, y * 3 + li);
      s.cell(x, y - y0, css(mix(top, deep, depth * .8 + .1), (dark ? .93 : 1.03) * (1 + (rnd(x >> 1, y + li * 9) - .5) * .05)));
      const onSlope = dark ? (x - y + 900) % 4 === 0 : (x + y) % 4 === 0;
      const mark = onSlope ? (run < .72 ? (dark ? "\\" : "/") : "") : run > .8 ? (near ? "-" : "_") : "";
      if (mark) s.glyph(mark, x, y - y0, near ? `rgba(${T.glyph},.6)` : `rgba(${T.mark},${(T.markAlpha * (1 - depth * .45)).toFixed(2)})`);
    }
  }
  return { ...ridge, kind: "ridge", canvas: s.canvas, y: y0 * G.ch, hidden: pan * G.cw };
}

function water(T, G) {
  const pan = panCols(WATER.pan, G), cols = G.cols + pan + 4, rows = G.rows - G.shore + FOOT + 1, s = sheet(cols, rows, G), [near, far, stripe] = T.water.map(rgb);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    let color = mix(near, far, clamp(y / (G.rows - G.shore), 0, 1));
    if (y > 1 && Math.sin(x * .045 + y * .9) + Math.sin(x * .11 - y * .5) > 1.05) color = mix(color, stripe, .55);
    s.cell(x, y, css(color, 1 + (rnd(x >> 3, y) - .5) * .07));
  }
  return { ...WATER, kind: "water", canvas: s.canvas, y: G.shore * G.ch, hidden: pan * G.cw };
}

function glow(T, G) {
  const cols = 60, rows = 30, s = sheet(cols, rows, G);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const d = Math.hypot((x + .5 - cols / 2) / (cols / 2), (y + .5 - rows / 2) / (rows / 2));
    if (d < 1) s.cell(x, y, `rgba(${T.glow},${(Math.pow(1 - d, 1.7) * T.glowAlpha).toFixed(3)})`);
  }
  return s.canvas;
}

function luminary(T, G, name) {
  const s = sheet(14, 6, G), bright = rgb(T.lum), shade = rgb(T.lumShade);
  [4, 6, 6, 6, 5, 3].forEach((half, y) => {
    for (let x = 7 - half; x < 7 + half; x++) {
      const crater = name === "dark" ? Math.max(0, Math.sin(x * .9 + 1) * Math.sin(y * 1.5 + x * .35) * .9 + (x > 8 ? .25 : 0) - .15) : 0;
      s.cell(x, y, css(mix(bright, shade, clamp(crater, 0, 1))));
    }
  });
  return s.canvas;
}

// Запас ширины: насколько слой может уехать вправо, пока камера идёт по экранам.
const panCols = (pan, G) => Math.ceil((pan * 1.5 + 60) / G.cw);

export function buildWorld(name, w, h) {
  const T = THEMES[name], cw = w < 820 ? 8 : 10, ch = cw * 2, scale = Math.round(Math.min(1.5, window.devicePixelRatio || 1) * cw) / cw;
  const rows = Math.ceil(h / ch), G = { cw, ch, scale, rows, cols: Math.ceil(w / cw), shore: Math.round(rows * .8) };
  return {
    ...G, name, T,
    sky: sky(T, G, name), glow: glow(T, G), lum: luminary(T, G, name),
    layers: [clouds(T, G), ...RIDGES.map((r, i) => mountains(T, G, r, i)), water(T, G)],
  };
}
