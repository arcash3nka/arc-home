// Экран с сайтом. Со скриншотом из поля shot страница листается вниз и обратно, без него рисуется заглушка.
import { disc, rect, sprite } from "../art/pixels.js";
import { smooth } from "../core/math.js";
import { ground } from "./scene.js";

const SCREEN = { x: 75, y: 27, w: 188, h: 96 };
const ARROW = ["k.....", "kk....", "kwk...", "kwwk..", "kwwwk.", "kwwwwk", "kwwkk.", "kkwk..", "k..kk."];

function monitor(g) {
  rect(g, "rgba(20,17,60,.25)", 74, 150, 196, 7); rect(g, "#14113c", 104, 122, 5, 32); rect(g, "#14113c", 235, 122, 5, 32);
  rect(g, "#7a70d6", 268, 14, 7, 114); rect(g, "#c9c2ff", 70, 10, 198, 118); rect(g, "#ffffff", 70, 10, 198, 3);
  rect(g, "#ff4f3c", 77, 17, 5, 5); rect(g, "#ffb43c", 85, 17, 5, 5); rect(g, "#3fae7c", 93, 17, 5, 5);
  rect(g, "#ffffff", 104, 16, 156, 7); rect(g, "#8f86e0", 108, 19, 52, 1);
}

function placeholder(g) {
  rect(g, "#1d1470", 75, 27, 188, 96); rect(g, "#2b2fd8", 75, 27, 188, 46); rect(g, "#ffffff", 84, 37, 66, 6); rect(g, "#ffffff", 84, 47, 44, 6); rect(g, "#ffb43c", 84, 59, 30, 8);
  disc(g, 226, 50, 17, "#ff5a2c"); disc(g, 221, 46, 9, "#ffb43c");
  ["#35d0f0", "#f58fd0", "#7de8b0"].forEach((c, i) => { const x = 84 + i * 60; rect(g, c, x, 80, 50, 22); rect(g, "#c9c2ff", x, 106, 36, 3); rect(g, "#8f86e0", x, 112, 24, 3); });
}

const pointer = (t) => [Math.round(98 + (t ? (Math.sin(t / 1300) + 1) / 2 : 0) * 110), Math.round(64 + Math.sin(t / 900) * 22)];

export default function site({ shot }) {
  const base = ground(); let image = null;
  return {
    draw(g, t) {
      g.drawImage(base, 0, 0); monitor(g);
      if (!shot) { placeholder(g); sprite(g, ARROW, ...pointer(t), 2); return; }
      image ??= Object.assign(new Image(), { src: shot }); // качается, только когда остров впервые показали
      rect(g, "#f5f5f7", SCREEN.x, SCREEN.y, SCREEN.w, SCREEN.h);
    },
    drawSharp(g, t, k) {
      if (!shot) return;
      if (image.complete && image.naturalWidth) {
        const view = Math.min(image.naturalHeight, image.naturalWidth * SCREEN.h / SCREEN.w), sec = t / 1000 % 13;
        const down = smooth((sec - 3.5) / 2) - smooth((sec - 10) / 2);
        g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
        g.drawImage(image, 0, (image.naturalHeight - view) * down, image.naturalWidth, view, SCREEN.x * k, SCREEN.y * k, SCREEN.w * k, SCREEN.h * k);
      }
      const [x, y] = pointer(t); sprite(g, ARROW, x * k, y * k, 5);
    },
  };
}
