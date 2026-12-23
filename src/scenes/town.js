// Городок по умолчанию: собирается из id проекта, поэтому у каждого свой.
import { HEAT } from "../art/palette.js";
import { prism, rect } from "../art/pixels.js";
import { rnd, seedOf } from "../core/math.js";
import { ground } from "./scene.js";

export default function town({ id }) {
  const base = ground(), seed = seedOf(id), houses = [];
  for (let s = 0; s < 9; s++) for (let a = 0; a < 5; a++) {
    const b = s - a, r = rnd(a * 7 + b, seed);
    if (b >= 0 && b <= 4 && r >= .28) houses.push({ a, x: 172 + (a - b) * 28, y: 138 + (s - 4) * 14, h: Math.round(12 + r * 44), color: HEAT[Math.floor(r * 40) % 8] });
  }
  return {
    draw(g, t) {
      g.drawImage(base, 0, 0);
      for (const { a, x, y, h, color } of houses) {
        prism(g, x, y, 17, h, color);
        for (let q = 6; q < h - 4; q += 8) {
          const lit = (Math.floor(t / 900) + q + a) % 5 ? "#ffe28a" : "#14113c";
          rect(g, lit, x - 11, y + 5 - q, 3, 3); rect(g, lit, x + 7, y + 7 - q, 3, 3);
        }
      }
    },
  };
}
