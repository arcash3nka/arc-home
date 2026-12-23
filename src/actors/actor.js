// Вязкий персонаж. Картинка режется на горизонтальные слои, у каждого слоя своя пружина:
// ведущий край улетает первым, хвост догоняет, и картинка тянется, как капля.
import { clamp } from "../core/math.js";

const NODES = 16;

export class Actor {
  constructor(id, canvas, { slices = 60, bobs = true } = {}) {
    this.id = id; this.canvas = canvas; this.aspect = canvas.width / canvas.height; this.slices = slices; this.bobs = bobs;
    this.nodes = null; this.slot = ""; this.box = null;
    this.lead = 1;      // какой край летит первым: 1 верхний, -1 нижний
    this.emit = 0;      // сколько ещё секунд сыпать брызги
    this.speed = 0; this.far = false;
    this.resting = false; // долетел и замер: ни пружин, ни нарезки, поэтому длинная полка почти бесплатна
  }

  /** box: куда лететь { x (центр), y (верх), w, h }. Возвращает true в тот кадр, когда персонаж долетел. */
  step(dt, box, slot, { still, glued, lean = 0, bob = 0 }) {
    // glued: слот сам едет по странице (прокрутка, выезд карточки). Персонаж едет с ним целиком, без деформации.
    if (this.nodes && this.slot === slot && this.box && glued) {
      const d = box.y - this.box.y;
      if (Math.abs(d) < 400) for (const n of this.nodes) n.y += d;
    }
    if (this.resting && this.slot === slot && !lean && !bob && box.w === this.box.w && box.h === this.box.h && Math.abs(box.x - this.box.x) < .1 && (glued || Math.abs(box.y - this.box.y) < .1)) { this.box = box; return false; }
    this.resting = false;
    this.box = box;
    this.nodes ??= Array.from({ length: NODES }, (_, k) => ({ x: box.x, y: box.y + box.h * k / (NODES - 1), w: box.w, vx: 0, vy: 0, vw: 0 }));
    const mid = this.nodes[NODES >> 1];
    if (slot !== this.slot) {
      this.lead = box.y + box.h / 2 < mid.y ? 1 : -1;
      if (this.slot && mid.w > 20) this.emit = .3;
      this.slot = slot;
    }
    if (still) this.settle(box, lean, bob); else for (let i = 0; i < 4; i++) this.integrate(dt / 4, box, lean, bob);
    this.speed = Math.max(...this.nodes.map((n) => Math.max(Math.abs(n.vx), Math.abs(n.vy), Math.abs(n.vw))));
    if (!lean && !bob && this.speed < 2 && this.nodes.every((n, k) => Math.hypot(n.x - box.x, n.y - box.y - box.h * k / (NODES - 1), n.w - box.w) < .4)) { this.settle(box, 0, 0); this.speed = 0; this.resting = true; }
    this.emit = still ? 0 : Math.max(0, this.emit - dt);

    const front = this.nodes[this.lead > 0 ? 0 : NODES - 1], far = Math.hypot(front.x - box.x, front.y - (this.lead > 0 ? box.y : box.y + box.h)) > 46;
    const arrived = this.far && !far; this.far = far;
    return arrived;
  }

  settle(box, lean, bob) {
    this.nodes.forEach((n, k) => { const v = k / (NODES - 1); Object.assign(n, { x: box.x + lean * (1 - v), y: box.y + box.h * v + bob, w: box.w, vx: 0, vy: 0, vw: 0 }); });
  }

  integrate(d, box, lean, bob) {
    const N = this.nodes, gap = box.h / (NODES - 1), glue = 150;
    N.forEach((n, k) => {
      const v = k / (NODES - 1), order = this.lead > 0 ? v : 1 - v; // 0 у ведущего края, 1 у хвоста
      const stiff = 2 * Math.PI / (.25 + .62 * Math.pow(order, 1.25)), wide = stiff * .78, damp = .84 - .2 * order;
      const up = N[Math.max(0, k - 1)], down = N[Math.min(NODES - 1, k + 1)];
      const flow = ((k ? up.y + gap : n.y) + (k < NODES - 1 ? down.y - gap : n.y)) / 2;
      n.vx += (stiff * stiff * (box.x + lean * (1 - v) - n.x) - 2 * damp * stiff * n.vx + glue * ((up.x + down.x) / 2 - n.x)) * d;
      n.vy += (stiff * stiff * (box.y + box.h * v + bob - n.y) - 2 * damp * stiff * n.vy + glue * (flow - n.y)) * d;
      n.vw += (wide * wide * (box.w - n.w) - 2 * damp * wide * n.vw + glue * ((up.w + down.w) / 2 - n.w)) * d;
    });
    for (const n of N) { n.x += n.vx * d; n.y += n.vy * d; n.w = Math.max(.5, n.w + n.vw * d); }
  }

  /** Сплющить от нажатия. */
  poke(power = 1) {
    if (!this.nodes) return;
    this.lead = -1; this.resting = false;
    this.nodes.forEach((n, k) => { const v = k / (NODES - 1); n.vy += (1 - v) * this.box.h * 5.5 * power; n.vw += n.w * 3.2 * power * (.4 + v); });
  }

  /** Точка, откуда летят брызги. */
  get tail() { return this.nodes[this.lead > 0 ? NODES - 2 : 1]; }

  visible(w, h) {
    const N = this.nodes; if (!N || N[NODES >> 1].w < 5) return false;
    return N[NODES - 1].y > -40 && N[0].y < h + 40 && N[NODES >> 1].x + N[NODES >> 1].w > 0 && N[NODES >> 1].x - N[NODES >> 1].w < w;
  }

  draw(g) {
    if (this.resting) { const { x, y, w, h } = this.box; g.drawImage(this.canvas, x - w / 2, y, w, h); return; }
    const N = this.nodes, { canvas, slices } = this, sh = canvas.height / slices, last = NODES - 1;
    // Где слой растянут по высоте, там он сужается: объём сохраняется.
    const widths = N.map((n, k) => {
      const a = Math.max(0, k - 1), b = Math.min(last, k + 1), stretch = (N[b].y - N[a].y) / (b - a) / (n.w / this.aspect / last);
      return n.w * Math.pow(clamp(stretch, .4, 7), -.42);
    });
    const at = (v, pick) => { const p = clamp(v, 0, 1) * last, i = Math.min(last - 1, Math.floor(p)); return pick(i) + (pick(i + 1) - pick(i)) * (p - i); };
    for (let j = 0; j < slices; j++) {
      const y0 = at(j / slices, (i) => N[i].y), y1 = at((j + 1) / slices, (i) => N[i].y); if (y1 - y0 < .05) continue;
      const v = (j + .5) / slices, x = at(v, (i) => N[i].x), w = at(v, (i) => widths[i]);
      g.drawImage(canvas, 0, j * sh, canvas.width, sh, x - w / 2, y0, w, y1 - y0 + .7);
    }
  }
}
