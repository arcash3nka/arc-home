// Живой пейзаж: двигает слои, пускает птиц и звёзды, рябит воду и меняет день на ночь.
import { clamp, rnd, smooth, Spring } from "../core/math.js";
import { buildWorld, glyphFont } from "./build.js";

const WIPE = .95; // сколько секунд ночь заливает день

export class World {
  constructor(canvas, theme) {
    this.canvas = canvas; this.g = canvas.getContext("2d"); this.theme = theme;
    this.camera = new Spring(); this.corner = new Spring(); // corner: 0 светило справа, 1 слева
    this.scroll = 0; this.hot = 0; this.hovered = false; this.wipe = null; this.built = {};
  }

  resize(w, h) {
    this.w = w; this.h = h; this.scale = Math.min(1.5, window.devicePixelRatio || 1); this.built = {};
    this.canvas.width = Math.round(w * this.scale); this.canvas.height = Math.round(h * this.scale);
  }

  get(name) { return this.built[name] ??= buildWorld(name, this.w, this.h); }

  /** Новая тема растекается кругом от луны или солнца. */
  setTheme(theme, animate) {
    if (theme === this.theme) return;
    this.wipe = animate ? { from: this.theme, t: 0 } : null;
    this.theme = theme; this.hot = 2.5;
  }

  /** Где сейчас светило: x, y и размер. За ним ездит невидимая кнопка смены темы. */
  luminary() {
    const k = this.corner.x, small = this.w < 820;
    const right = small ? [this.w - 58, 62] : [this.w * .87, Math.max(84, this.h * .145)], left = small ? [54, 56] : [82, 76];
    return {
      x: right[0] + (left[0] - right[0]) * k,
      y: right[1] + (left[1] - right[1]) * k - Math.sin(clamp(k, 0, 1) * Math.PI) * 26,
      size: 1 - .16 * clamp(k, 0, 1),
    };
  }

  /** Возвращает true, если картинку надо перерисовать в этом же кадре. */
  step(dt, { view, scroll, still }) {
    const camera = { home: 0, who: 1, projects: 1.45 }[view], corner = view === "home" ? 0 : 1;
    if (still) { this.camera.jump(camera); this.corner.jump(corner); this.scroll = scroll; }
    else { this.camera.step(camera, 1.05, 1, dt); this.corner.step(corner, 1, .9, dt); this.scroll += (scroll - this.scroll) * .14; }
    if (this.wipe && (this.wipe.t += dt / WIPE) >= 1) this.wipe = null;
    this.hot = Math.max(this.hovered ? 1 : 0, this.hot - dt * 5);
    return Boolean(this.wipe) || Math.abs(this.camera.v) > .004 || Math.abs(scroll - this.scroll) > 1;
  }

  draw(t, mouse) {
    const { g } = this;
    g.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    this.paint(this.wipe ? this.wipe.from : this.theme, t, mouse);
    if (!this.wipe) return;
    const { x, y } = this.luminary(), cw = 10, ch = 20, radius = smooth(this.wipe.t) * Math.hypot(this.w, this.h) * 1.05;
    g.save(); g.beginPath();
    for (let row = 0; row < this.h; row += ch) {
      const d = row + ch / 2 - y, k = radius * radius - d * d;
      const half = k > 0 ? Math.sqrt(k) + (rnd(row, 5) - .5) * 60 : 0;
      if (half > 0) g.rect(Math.floor((x - half) / cw) * cw, row, Math.ceil(half * 2 / cw) * cw, ch);
    }
    g.clip(); this.paint(this.theme, t, mouse); g.restore();
  }

  paint(name, t, mouse) {
    const { g } = this, B = this.get(name), lum = this.luminary(), k = lum.size * (1 + this.hot * .08), scroll = Math.min(1400, this.scroll);
    const put = (canvas, x, y, size = 1) => g.drawImage(canvas, x, y, canvas.width / B.scale * size, canvas.height / B.scale * size);
    put(B.sky, 0, 0);
    put(B.glow, lum.x - 30 * B.cw, lum.y - 15 * B.ch);
    put(B.lum, lum.x - 7 * B.cw * k, lum.y - 3 * B.ch * k, k);
    g.font = glyphFont(B.ch); g.textAlign = "center"; g.textBaseline = "middle";
    if (name === "light") this.birds(t); else this.stars(B, t);
    for (const layer of B.layers) {
      const drift = layer.kind === "cloud" ? Math.sin(t / 30000) * 40 - 20 : 0;
      const y = layer.y - scroll * layer.lift;
      put(layer.canvas, -layer.hidden + 30 + this.camera.x * layer.pan - mouse * layer.pan * .05 + drift, y);
      if (layer.kind === "water") this.ripples(B, y, lum.x, t, layer.pan);
    }
  }

  birds(t) {
    this.g.fillStyle = "#2b2560";
    for (let i = 0; i < 5; i++) {
      const x = (rnd(i, 81) * this.w + t * (.012 + i * .002) + this.camera.x * 60) % (this.w + 60) - 30, y = this.h * (.07 + rnd(i, 82) * .16) + Math.sin(t / 900 + i) * 4;
      this.g.fillText(Math.floor(t / 260 + i * 1.7) % 4 ? "v" : "-", x, y);
    }
  }

  stars(B, t) {
    for (let i = 0; i < 9; i++) {
      const alpha = Math.sin(t / 700 + i * 2.1); if (alpha <= .2) continue;
      this.g.fillStyle = `rgba(255,255,255,${alpha})`;
      this.g.fillText("+", (Math.floor(rnd(i, 91) * B.cols) + .5) * B.cw, (Math.floor(rnd(i, 92) * B.rows * .4) + .5) * B.ch);
    }
  }

  /** Рябь и лунная дорожка под светилом. */
  ripples({ T, cw, ch, cols }, y, lumX, t, pan) {
    const { g } = this, beat = Math.floor(t / 420), rows = Math.ceil((this.h - y) / ch) + 1;
    for (let r = 0; r < rows; r++) {
      const mid = y + (r + .5) * ch;
      for (let i = 0; i < cols / 9; i++) {
        const v = rnd(i + r * 37, 3), phase = Math.floor(t / 1500 + v * 9);
        g.fillStyle = `rgba(${T.glyph},${.25 + v * .25})`;
        g.fillText(v < .5 ? "~" : v < .85 ? "-" : ".", (rnd(i + r * 13, phase) * this.w + this.camera.x * pan) % this.w, mid);
      }
      const half = 3 + r * .9;
      for (let i = -Math.ceil(half); i <= half; i++) {
        const v = rnd(i * 3 + r * 17, (beat + r * 3) % 40); if (v < .36 + Math.abs(i) / half * .3) continue;
        const x = Math.round(lumX / cw) * cw + i * cw;
        g.fillStyle = `rgba(${T.shine},.5)`; g.fillRect(x, y + r * ch, cw + .5, ch + .5);
        g.fillStyle = `rgba(${T.shineInk},.95)`; g.fillText(v > .7 ? "=" : "-", x + cw / 2, mid);
      }
    }
  }
}
