// Кирпичики, из которых нарисовано всё: прямоугольник, спрайт, круг, ромб, башня, остров.
import { rnd } from "../core/math.js";
import { GRASS, PALETTE } from "./palette.js";

export function canvas(w, h) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d"); g.imageSmoothingEnabled = false;
  return [c, g];
}

export const rect = (g, color, x, y, w, h) => { g.fillStyle = color; g.fillRect(x, y, w, h); };

/** Рисунок из строк: буква это цвет из палитры, точка это пусто. colors подменяет отдельные буквы. */
export function sprite(g, rows, x, y, size = 1, colors = {}) {
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const color = colors[row[i]] ?? PALETTE[row[i]];
      if (color) rect(g, color, x + i * size, y + j * size, size, size);
    }
  });
}

export function disc(g, x, y, r, color) {
  for (let q = -r; q <= r; q++) { const half = Math.round(Math.sqrt(r * r - q * q)); rect(g, color, x - half, y + q, half * 2 + 1, 1); }
}

export function diamond(g, cx, cy, half, color) {
  for (let d = -half; d <= half; d++) { const h = (half - Math.abs(d)) / 2; rect(g, color, cx + d, Math.round(cy - h), 1, Math.round(h * 2) + 1); }
}

/** Башня в изометрии. colors: [верх, левая грань, правая грань]. */
export function prism(g, cx, cy, half, height, [top, left, right]) {
  for (let d = -half; d <= half; d++) rect(g, d < 0 ? left : right, cx + d, Math.round(cy + (half - Math.abs(d)) / 2 - height), 1, height + 1);
  diamond(g, cx, cy - height, half, top);
}

/** Летающий остров: трава, цветы и скала снизу. */
export function island(g, cx, cy, half, depth, grass = GRASS) {
  for (let d = -half; d <= half; d++) {
    const edge = Math.round(cy + (half - Math.abs(d)) / 2), q = Math.floor((d + 999) / 4), x = cx + d;
    const n = Math.floor(3 + (1 - Math.abs(d) / half) * depth * (.55 + .45 * rnd(q, half)));
    rect(g, "#4a9f9a", x, edge, 1, 3);
    rect(g, d < 0 ? "#4338b8" : "#2f2796", x, edge + 3, 1, n);
    rect(g, d < 0 ? "#2f2796" : "#1f1870", x, edge + 3 + Math.floor(n * .55), 1, Math.ceil(n * .45));
    if (rnd(q, 9 + half) < .12) rect(g, "#ff6a4a", x, edge + 6, 1, 2);
  }
  diamond(g, cx, cy, half, grass);
  for (let i = 0; i < half; i++) {
    const a = rnd(i, half) * 2 - 1, b = rnd(i, 7) * 2 - 1;
    if (Math.abs(a) + Math.abs(b) < .9) rect(g, i % 9 ? "#6fc3a4" : "#ff8fb0", Math.round(cx + a * half), Math.round(cy + b * half / 2), 1, 2);
  }
}
