// Свой пиксель-арт из поля art, сам подгоняется под размер острова.
import { rect, sprite } from "../art/pixels.js";
import { ground } from "./scene.js";

export default function art({ art: rows }) {
  if (!rows?.length) throw new Error("Нужно поле art с рисунком");
  const base = ground(), w = Math.max(...rows.map((r) => r.length)), h = rows.length, size = Math.max(1, Math.floor(Math.min(190 / w, 128 / h)));
  return {
    draw(g, t) {
      g.drawImage(base, 0, 0);
      rect(g, "rgba(20,17,60,.22)", Math.round(172 - w * size * .42), 146, Math.round(w * size * .84), 6);
      sprite(g, rows, Math.round(172 - w * size / 2), 150 - h * size + Math.round(Math.sin(t / 700) * 1.5), size);
    },
  };
}
