// Горящее слово .arc: каждый пиксель греется от пальца или мыши и остывает вверх, как пламя.
import { clamp } from "../core/math.js";

const W = 148, H = 50, N = W * H;
const DITHER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const RAMPS = {
  light: ["#14113c", "#1d1470", "#2a1a8c", "#3a1fa8", "#4d1fb4", "#6a1fae", "#9a249c", "#c92e80", "#ee4460", "#ff6244", "#ff8a3c", "#ffc04a", "#ffe9a0"].map(rgb),
  dark: ["#6a5ff0", "#7a72ff", "#8a8cff", "#74b4ff", "#5fd6fa", "#a8f0ff", "#ffffff", "#ffd6f0", "#ff9ad0", "#ff6a94", "#ff6a4c", "#ff9a3c", "#ffd24a"].map(rgb),
};

function letters() {
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d");
  g.translate(41.5, 25); g.scale(.171, .171); g.lineWidth = 66;
  g.stroke(new Path2D("M100 0A100 100 0 1 1 100 -0.01M100 -133V133M212 -133V133M212 0A100 100 0 0 1 312 -100h22M558.1 -68.2A100 100 0 1 0 558.1 68.2"));
  g.beginPath(); g.arc(-198, 92, 41, 0, 7); g.fill();
  const { data } = g.getImageData(0, 0, W, H);
  return Uint8Array.from({ length: N }, (_, i) => data[i * 4 + 3] > 110 ? 1 : 0);
}

export function createWord(canvas) {
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext("2d"), image = g.createImageData(W, H), mask = letters(), heat = new Float32Array(N);

  function warm(x, y, r, power) {
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      const px = Math.round(x + i), py = Math.round(y + j), d = 1 - Math.hypot(i, j) / r;
      if (d > 0 && px >= 0 && py >= 0 && px < W && py < H) heat[py * W + px] = Math.min(1.25, heat[py * W + px] + d * power);
    }
  }

  return {
    /** Поджечь под указателем. */
    touch(e) { const r = canvas.getBoundingClientRect(); warm((e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H, 9, .42); },
    /** Поджечь всё слово. */
    burn() { for (let i = 0; i < 9; i++) warm(Math.random() * W, 20 + Math.random() * 30, 14, 1); },
    draw(t, theme) {
      const ramp = RAMPS[theme];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x, below = y < H - 1 ? heat[i + W] : 0, l = x ? heat[i - 1] : 0, r = x < W - 1 ? heat[i + 1] : 0;
        heat[i] = (heat[i] * .5 + below * .3 + (l + r) * .1) * .965;
      }
      for (let i = 0; i < N; i++) {
        const o = i * 4;
        if (!mask[i]) { image.data[o + 3] = 0; continue; }
        const x = i % W, y = (i / W) | 0;
        const glow = .1 + .009 * y + .13 * Math.sin(x * .055 - t / 620 + y * .06) + .08 * Math.sin(x * .13 + t / 410 - y * .1);
        const [cr, cg, cb] = ramp[Math.round(clamp((glow + heat[i]) * (ramp.length - 1) + (DITHER[(y % 4) * 4 + x % 4] / 16 - .5) * .9, 0, ramp.length - 1))];
        image.data[o] = cr; image.data[o + 1] = cg; image.data[o + 2] = cb; image.data[o + 3] = 255;
      }
      g.putImageData(image, 0, 0);
    },
  };
}
