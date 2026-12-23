// Маленькая пошаговая стратегия: карта 20x20, всадник, сундуки и ловушки.
// Правила те же, что в MERGEIT-MMO: по чистому полю 4 клетки за ход, из леса и болота 2.
import { canvas, rect as fill } from "../art/pixels.js";
import { h } from "../core/dom.js";
import { clamp, rnd } from "../core/math.js";
import { SCENE_H, SCENE_W } from "./scene.js";

// . поле   ^ лес   ~ вода
const MAP = ["....................", "..^^^.......~~......", "..^^^...^...~~...^^.", ".......^^^.......^^.", "....~~..^...........", "....~~......^^......", "............^^...~~.", "..~~.............~~.", "..........^^^.......", "...^^.....^^^...~~~.", "...^^...........~~~.", "........~~..........", "........~~.....^^...", ".^^.............^^..", ".^^......^^^........", ".........^^^...~~...", "....~~.........~~...", "....~~....^.........", "..........^^^.......", "...................."];
const SIZE = MAP.length;
const THINGS = [["base", 0, 0], ["chest", 14, 0], ["chest", 18, 18], ["altar", 6, 1], ["altar", 13, 16], ["spring", 2, 4], ["spring", 17, 4], ["trap", 9, 6], ["trap", 7, 10]];
const NAMES = { chest: "сундук", altar: "алтарь", spring: "источник", trap: "ловушку" };
const KEYS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };

const OX = 172, OY = 34;
const iso = (x, y) => [OX + (x - y) * 8, OY + (x + y) * 4];
const cellAt = ({ x, y }) => { const a = (x - OX) / 8, b = (y - OY) / 4, cx = Math.floor((a + b) / 2), cy = Math.floor((b - a) / 2); return inside(cx, cy) ? [cx, cy] : null; };
const inside = (x, y) => x >= 0 && y >= 0 && x < SIZE && y < SIZE;
const isBase = (x, y) => x === 0 && y === 0;
const eachCell = (fn) => { for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) fn(x, y, MAP[y][x]); };

function tile(g, x, y, color) { const [a, b] = iso(x, y); [2, 4, 6, 8, 8, 6, 4, 2].forEach((w, i) => fill(g, color, a - w, b + i, w * 2, 1)); }

function paintGround() {
  const [c, g] = canvas(SCENE_W, SCENE_H);
  for (let x = 12; x < 332; x++) {
    const u = Math.abs(x - 172), edge = Math.floor(OY + 160 - u / 2), q = Math.floor(x / 5), d = Math.floor(8 + (1 - u / 160) * 26 * (.55 + .45 * rnd(q, 4))), left = x < 172;
    fill(g, "#4a9f9a", x, edge, 1, 4); fill(g, left ? "#4338b8" : "#2f2796", x, edge + 4, 1, d); fill(g, left ? "#2f2796" : "#1f1870", x, edge + 4 + Math.floor(d * .55), 1, Math.ceil(d * .45));
    if (rnd(q, 9) < .14) fill(g, "#ff6a4a", x, edge + 8 + (q % 4) * 2, 1, 2);
  }
  eachCell((x, y, kind) => {
    const r = rnd(x, y);
    tile(g, x, y, kind === "~" ? "#4cc6e8" : kind === "^" ? "#6cbfa9" : r < .33 ? "#93dcbc" : r < .66 ? "#8bd5b7" : "#9be2c3");
    if (kind === "." && r > .8) { const [a, b] = iso(x, y), c = r > .95 ? "#ff8fb0" : "#6fc3a4"; fill(g, c, a - 2, b + 3, 1, 2); fill(g, c, a + 2, b + 4, 1, 1); }
  });
  return c;
}

// Рисунки фигур: R(цвет, x, y, ширина, высота) относительно клетки.
const PIECES = {
  tree(R, t, { x, y }) { const top = 9 + Math.floor(rnd(x, y) * 5); R("#1f1870", -1, 2, 2, 4); R("#2b2a9c", -4, -1, 8, 4); R("#2b2a9c", -3, 5 - top, 6, top - 4); R("#4a5be0", -3, 5 - top, 3, top - 5); R("#4a5be0", -4, -1, 3, 2); R("#6f8cf5", -2, 3 - top, 3, 2); },
  base(R, t) { R("#9a90ea", -7, -8, 14, 13); R("#c9c2ff", -7, -8, 6, 13); R("#e4dfff", -9, -12, 4, 16); R("#8075d8", 5, -12, 4, 16); R("#ffb43c", -1, 0, 3, 5); R("#1d1470", 0, -20, 1, 12); R("#ff4f3c", 1, -20 + Math.round(Math.sin(t / 200) * .6), 6, 4); },
  chest(R) { R("#b5561f", -3, 0, 7, 5); R("#ffb43c", -3, -1, 7, 2); R("#fff2b8", 0, 1, 1, 2); },
  altar(R, t) { R("#e9e6ff", -4, 3, 8, 2); R("#c9c2ff", -2, -3, 4, 6); R("#c05cff", -1, -7 + Math.round(Math.sin(t / 400)), 2, 3); },
  spring(R, t) { R("#ffffff", -4, 2, 8, 3); R("#35d0f0", -3, 2, 6, 2); R("#ffffff", 0, -3 + Math.floor(t / 180) % 3, 1, 3); },
  trap(R) { R("#5b2b6b", -4, 3, 8, 2); for (let i = -3; i < 4; i += 2) R("#ff4f6d", i, 1, 1, 3); },
};

function paintRider(g, x, y, { t, flip }) {
  const [px, py] = iso(x, y), a = Math.round(px), b = Math.round(py) - (t < 1 ? Math.round(Math.sin(t * Math.PI) * 3) : 0), leg = t < 1 && t > .5 ? 1 : 0;
  fill(g, "rgba(20,17,60,.3)", a - 6, Math.round(py) + 5, 12, 2);
  const R = (c, x0, y0, w, hh) => fill(g, c, a + (flip ? -x0 - w : x0), b + y0, w, hh);
  R("#ffffff", -6, -3, 11, 5); R("#ffffff", 4, -8, 3, 7); R("#ffffff", 6, -7, 3, 3); R("#c9c2ff", -6, 1, 11, 1);
  R("#ffffff", -5 + leg, 2, 2, 4); R("#ffffff", 3 - leg, 2, 2, 4); R("#14113c", 3, -9, 2, 4); R("#14113c", -8, -3, 2, 5);
  R("#ff3b2f", -3, -10, 5, 7); R("#ffb43c", -3, -5, 5, 1); R("#ffd9c2", -2, -14, 4, 4); R("#1d1470", -3, -16, 6, 3); R("#ff4f6d", -3, -18, 2, 2);
}

export default function mmo() {
  const land = paintGround(), panel = h("div", { class: "glass status", role: "status" }, "Ход 1. Всадник ждёт приказа.");
  const pieces = THINGS.map(([kind, x, y]) => ({ kind, x, y })); eachCell((x, y, k) => { if (k === "^") pieces.push({ kind: "tree", x, y }); });
  pieces.sort((a, b) => a.x + a.y - b.x - b.y);
  const rider = { x: 5, y: 7, fromX: 5, fromY: 7, path: [], t: 1, flip: false };
  let turn = 1, hovered = null, nextWalk = 1500;

  const range = () => MAP[rider.y][rider.x] === "." ? 4 : 2;
  const distance = (x, y) => Math.abs(x - rider.x) + Math.abs(y - rider.y);
  const reachable = (x, y) => distance(x, y) > 0 && distance(x, y) <= range() && !isBase(x, y);
  const say = (text) => { panel.textContent = text; };

  function advance() {
    const [x, y] = rider.path[0];
    Object.assign(rider, { fromX: rider.x, fromY: rider.y, x, y, t: 0 });
    const dir = (x - rider.fromX) - (y - rider.fromY); if (dir) rider.flip = dir < 0;
  }

  function order(x, y, quiet = false) {
    if (rider.path.length || !inside(x, y) || !distance(x, y)) return;
    const refuse = isBase(x, y) ? "Клетка занята базой." : distance(x, y) > range() ? `Всадник проходит ${range()} кл., а до цели ${distance(x, y)}. Отказ.` : "";
    if (refuse) { if (!quiet) say(refuse); return; }
    const from = `${rider.x},${rider.y}`; let cx = rider.x, cy = rider.y;
    while (cx !== x) { cx += Math.sign(x - cx); rider.path.push([cx, cy]); }
    while (cy !== y) { cy += Math.sign(y - cy); rider.path.push([cx, cy]); }
    if (rider.path.some(([a, b]) => isBase(a, b))) rider.path = [[x, y]];
    hovered = null; advance();
    if (quiet) return;
    const found = THINGS.find(([, a, b]) => a === x && b === y);
    say(`Ход ${++turn}. Всадник: (${from}) → (${x},${y})${found ? `, нашёл ${NAMES[found[0]]}` : ""}.`);
  }

  return {
    label: "Карта игры. Стрелки двигают всадника",
    soft: false,
    panel,
    press(point) { const cell = point && cellAt(point); if (cell) order(...cell); },
    hover(point) { hovered = point && cellAt(point); },
    key(name) { const d = KEYS[name]; if (d) order(rider.x + d[0], rider.y + d[1]); return Boolean(d); },

    step(t, dt, { active, still }) {
      if (rider.path.length) {
        rider.t = still ? 1 : Math.min(1, rider.t + dt / .15);
        if (rider.t < 1) return;
        rider.path.shift();
        if (rider.path.length) advance(); else { rider.fromX = rider.x; rider.fromY = rider.y; }
      } else if (!active && !still && t > nextWalk) { // пока никто не играет, гуляет сам
        nextWalk = t + 1300 + Math.random() * 1600;
        const near = (v) => clamp(v + Math.floor(Math.random() * 5) - 2, 2, 17);
        order(near(rider.x), near(rider.y), true);
      }
    },

    draw(g, t, { active }) {
      g.drawImage(land, 0, 0);
      eachCell((x, y, k) => { if (k === "~") { const [a, b] = iso(x, y); fill(g, "#a6ecfa", a - 3 + Math.round(Math.sin(t / 600 + x * 1.7 + y) * 2), b + 3, 5, 1); } });
      if (active && !rider.path.length) { g.globalAlpha = .55; eachCell((x, y) => { if (reachable(x, y)) tile(g, x, y, "#fffbe8"); }); g.globalAlpha = 1; }
      if (active && hovered) tile(g, ...hovered, reachable(...hovered) ? "#ffb43c" : "#ff8fa6");
      const x = rider.fromX + (rider.x - rider.fromX) * rider.t, y = rider.fromY + (rider.y - rider.fromY) * rider.t;
      let placed = false; // всадник встаёт между фигурами по глубине
      for (const p of pieces) {
        if (!placed && p.x + p.y > x + y + .1) { paintRider(g, x, y, rider); placed = true; }
        const [a, b] = iso(p.x, p.y); PIECES[p.kind]((c, dx, dy, w, hh) => fill(g, c, a + dx, b + dy, w, hh), t, p);
      }
      if (!placed) paintRider(g, x, y, rider);
    },
  };
}
