// Труппа: голова и острова всех проектов. Двигает их по слотам, сыплет брызги и рисует на двух холстах:
// low лежит под меню, top над ним, поэтому персонаж в меню не прячется за стеклом.
import { canvas } from "../art/pixels.js";
import { HEAT } from "../art/palette.js";
import { currentId } from "../core/store.js";
import { SCENE_H, SCENE_W, SceneView } from "../scenes/scene.js";
import { Actor } from "./actor.js";
import { boxOf, HEAD, slotFor } from "./slots.js";

const FRAME = { w: 92, h: 108, count: 24, fps: 12 }; // кадр головы в assets/head.png
const EMBERS = HEAT.map(([top]) => top);
const CHIPS = ["#8bd5b7", "#6cbfa9", "#4338b8", "#2f2796", "#4cc6e8"];

export class Cast {
  constructor({ low, top, projects, scenes }) {
    this.low = low; this.top = top; this.projects = projects; this.drops = []; this.turn = 0; this.lateUntil = 0;
    this.sheet = Object.assign(new Image(), { src: "assets/head.png" });
    const [face, faceG] = canvas(FRAME.w * 5, FRAME.h * 5);
    this.faceG = faceG; this.frame = -1;
    this.head = new Actor(HEAD, face, { slices: 54, bobs: false });
    this.views = new Map(projects.map((p) => [p.id, new SceneView(p, scenes.get(p.id))]));
    this.actors = [...projects.map((p) => new Actor(p.id, this.views.get(p.id).canvas)).reverse(), this.head]; // голова поверх всех
  }

  resize(w, h) {
    this.w = w; this.h = h; this.dpr = Math.min(1.5, window.devicePixelRatio || 1); this.snap = 3; // первые кадры без полёта
    for (const c of [this.low, this.top]) { c.width = Math.round(w * this.dpr); c.height = Math.round(h * this.dpr); }
  }

  actor(id) { return this.actors.find((a) => a.id === id); }

  scene(id) { return this.views.get(id).scene; }

  poke(id, power) { if (!this.still) this.actor(id).poke(power); }

  /** onDock вызывается, когда персонаж плюхнулся в меню. */
  step(t, dt, state, { still, mouse, onDock }) {
    this.still = still;
    const frozen = still || this.snap > 0;
    if (this.snap > 0) this.snap--;
    for (const a of this.actors) {
      const slot = slotFor(a.id, state, this.projects), box = boxOf(slot, a.aspect); if (!box) continue;
      const lean = slot.startsWith("home-") && state.view === "home" ? mouse * 26 : 0;
      const bob = a.bobs && box.w > 200 && !still && slot !== "stage" ? Math.sin(t / 1000) * 5 : 0;
      if (a.step(dt, box, slot, { still: frozen, glued: !slot.startsWith("dock-"), lean, bob }) && slot.startsWith("dock-") && !slot.includes(":")) onDock();
      if (a.emit > 0) this.splash(a);
    }
    for (const id of this.views.keys()) this.scene(id).step?.(t, dt, { active: state.view === "projects" && id === currentId(state), still });
    for (const p of this.drops) { p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 1.7; }
    this.drops = this.drops.filter((p) => p.life > 0);
    return this.drops.length > 0 || this.actors.some((a) => a.speed > 6);
  }

  splash(a) {
    const colors = a.id === HEAD ? EMBERS : CHIPS, from = a.tail, spread = () => Math.random() - .5;
    for (let i = 0; i < 2; i++) this.drops.push({
      x: from.x + spread() * from.w * .5, y: from.y, vx: from.vx * .25 + spread() * 260, vy: from.vy * .25 - Math.random() * 160,
      life: 1, size: 4 + Math.floor(Math.random() * 3) * 2, color: colors[Math.floor(Math.random() * colors.length)],
    });
  }

  /** Перерисовать картинки персонажей. Главный остров каждый раз, остальные по одному за раз, чтобы полка из 30 проектов не тормозила. */
  paint(t, now, state) {
    this.paintHead(t);
    if (state.view === "projects") this.lateUntil = now + 900; // улетающие острова ещё видно
    const main = state.view === "projects" ? currentId(state) : this.projects[0].id;
    this.views.get(main).paint(t, { active: state.view === "projects" });
    if (now > this.lateUntil) return;
    const rest = this.projects.filter((p) => p.id !== main && p.tab === state.tab && (this.views.get(p.id).blank || this.actor(p.id).visible(this.w, this.h)));
    for (const p of rest.filter((p) => this.views.get(p.id).blank)) this.views.get(p.id).paint(t, { active: false });
    if (rest.length) this.views.get(rest[this.turn++ % rest.length].id).paint(t, { active: false });
  }

  paintHead(t) {
    if (!this.sheet.complete || !this.sheet.naturalWidth) return;
    const frame = Math.floor(t / 1000 * FRAME.fps) % FRAME.count; if (frame === this.frame) return;
    this.frame = frame;
    this.faceG.clearRect(0, 0, FRAME.w * 5, FRAME.h * 5);
    this.faceG.drawImage(this.sheet, frame * FRAME.w, 0, FRAME.w, FRAME.h, 0, 0, FRAME.w * 5, FRAME.h * 5);
  }

  draw() {
    const [low, top] = [this.low, this.top].map((c) => {
      const g = c.getContext("2d"); g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.clearRect(0, 0, this.w, this.h); return g;
    });
    for (const p of this.drops) {
      const s = Math.round(p.size * Math.min(1, p.life * 1.6));
      if (s > 1) { low.fillStyle = p.color; low.fillRect(Math.round(p.x), Math.round(p.y), s, s); }
    }
    for (const a of this.actors) if (a.visible(this.w, this.h)) a.draw(a.slot.startsWith("dock-") ? top : low);
  }

  /** Экранные координаты в координаты сцены 344x240. */
  toScene(id, e) {
    const { box } = this.actor(id);
    return { x: (e.clientX - box.x + box.w / 2) / box.w * SCENE_W, y: (e.clientY - box.y) / box.h * SCENE_H };
  }
}
