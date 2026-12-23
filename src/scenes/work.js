// Стройка: башни это коммиты, кран подаёт следующий. Числа из поля commits, без них высота случайная.
import { HEAT } from "../art/palette.js";
import { prism, rect } from "../art/pixels.js";
import { rnd, seedOf } from "../core/math.js";
import { ground } from "./scene.js";

const COLS = 10, ROWS = 6;

export default function work({ id, commits }) {
  const base = ground(), seed = seedOf(id), max = Math.max(1, ...(commits ?? [])), towers = [];
  for (let s = 0; s < COLS + ROWS - 1; s++) for (let a = 0; a < COLS; a++) {
    const b = s - a; if (b < 0 || b >= ROWS) continue;
    const i = b * COLS + a, v = commits ? (commits[i] ?? 0) / max : Math.pow(rnd(i, seed), 1.6);
    towers.push({ s, v, x: 158 + (a - b) * 13, y: 148 + (a + b - 7) * 6.5, color: HEAT[v < .08 ? 0 : Math.min(7, 1 + Math.floor(v * 6.9))] });
  }
  return {
    draw(g, t) {
      g.drawImage(base, 0, 0);
      for (const { s, v, x, y, color } of towers) prism(g, x, y, 9, Math.max(2, Math.round(v * 52 + (t ? Math.sin(t / 800 + s * .5) : 0))), color);
      // кран
      rect(g, "#c9621a", 262, 18, 8, 124); for (let y = 22; y < 140; y += 8) rect(g, "#ffb43c", 263, y, 6, 3);
      rect(g, "#c9621a", 96, 18, 196, 6); for (let x = 100; x < 288; x += 9) rect(g, "#ffb43c", x, 19, 4, 4);
      rect(g, "#14113c", 256, 24, 20, 13); rect(g, "#35d0f0", 259, 27, 8, 7); rect(g, "#5a4fc4", 278, 24, 13, 13); rect(g, "#ff4f3c", 264, 11, 4, 7);
      const x = Math.round(120 + (t ? (Math.sin(t / 2100) + 1) / 2 : .4) * 110), rope = Math.round(20 + Math.sin(t / 1100) * 8);
      rect(g, "#14113c", x, 24, 1, rope); prism(g, x, 24 + rope + 13, 10, 10, ["#ff9ad0", "#ff4f8d", "#c92f74"]);
    },
  };
}
