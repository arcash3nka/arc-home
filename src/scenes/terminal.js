// Терминал с двухпанельным файловым менеджером и бонсаем.
import { disc, rect } from "../art/pixels.js";
import { rnd } from "../core/math.js";
import { ground } from "./scene.js";

const LEAVES = [[236, 88, 13], [272, 92, 14], [255, 68, 17], [246, 78, 11], [266, 78, 11]];

function frame(g, color, x) { rect(g, color, x, 30, 60, 1); rect(g, color, x, 104, 60, 1); rect(g, color, x, 30, 1, 75); rect(g, color, x + 60, 30, 1, 75); }

export default function terminal() {
  const base = ground();
  return {
    draw(g, t) {
      g.drawImage(base, 0, 0);
      rect(g, "rgba(20,17,60,.25)", 70, 148, 150, 7); rect(g, "#5a4fc4", 128, 128, 30, 20); rect(g, "#c9c2ff", 104, 143, 78, 8); rect(g, "#8f86e0", 104, 149, 78, 4);
      rect(g, "#7a70d6", 212, 22, 8, 106); rect(g, "#c9c2ff", 66, 18, 148, 112); rect(g, "#ffffff", 66, 18, 148, 3); rect(g, "#8f86e0", 66, 124, 148, 6); rect(g, "#ff5a2c", 200, 126, 5, 2); rect(g, "#14113c", 74, 26, 132, 92);
      frame(g, "#35d0f0", 78); frame(g, "#4b50c4", 142);
      const step = t ? Math.floor(t / 420) % 14 : 2, row = step < 8 ? step : 14 - step;
      for (let i = 0; i < 8; i++) {
        const y = 36 + i * 8, on = i === row;
        if (on) rect(g, "#2b2fd8", 80, y - 2, 57, 7);
        rect(g, i < 3 ? "#ffd24a" : on ? "#ffffff" : "#7de8b0", 83, y, 4, 3); rect(g, on ? "#ffffff" : "#c9c2ff", 90, y, 14 + (i * 11) % 24, 2); rect(g, "#8f86e0", 146, y, 12 + ((i + row) * 13) % 38, 2);
      }
      rect(g, "#ffb43c", 78, 109, 26, 3); rect(g, "#7de8b0", 108, 109, 40, 3);
      // бонсай
      const sway = Math.round(Math.sin(t / 900));
      rect(g, "#b5561f", 232, 142, 46, 12); rect(g, "#8a3d12", 236, 154, 38, 4); rect(g, "#e07a34", 230, 139, 50, 4);
      for (const [x, y, w, h] of [[252, 108, 7, 32], [244, 100, 10, 6], [238, 92, 7, 10], [258, 96, 12, 6], [254, 74, 5, 28]]) rect(g, "#5b3410", x, y, w, h);
      for (const [x, y, r] of LEAVES) { disc(g, x + sway, y + 2, r, "#1f7a63"); disc(g, x + sway, y, r, "#3fae7c"); disc(g, x + sway - 3, y - 4, Math.round(r * .5), "#7ddba0"); }
      for (let i = 0; i < 9; i++) rect(g, "#ff8fb0", 228 + Math.floor(rnd(i, 3) * 54) + sway, 56 + Math.floor(rnd(i, 4) * 42), 3, 3);
    },
  };
}
