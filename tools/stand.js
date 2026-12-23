// Стенд: все сцены, островки стека и иконки на одном листе. ?scene=lamp оставляет одну сцену.
import content from "../content.js";
import { ICONS, paintIcon } from "../src/art/icons.js";
import { ISLETS, paintIslet } from "../src/art/islets.js";
import { h } from "../src/core/dom.js";
import { loadScene, SCENE_H, SCENE_W, SceneView } from "../src/scenes/scene.js";

const SAMPLE = { id: "sample", title: "Образец", art: ["..kkkk..", ".kyyyyk.", "kyykykyk", "kyyyyyyk", "kykyykyk", "kyykkyyk", ".kyyyyk.", "..kkkk.."] };
const only = new URLSearchParams(location.search).get("scene");
const names = (await (await fetch("/__scenes")).json()).filter((n) => !only || n === only);
document.querySelector("#offline").remove();

let speed = 1, t = 0, last = 0;
const seconds = h("input", { type: "range", min: 0, max: 30000, value: 0, "aria-label": "Время", onInput: (e) => { speed = 0; t = Number(e.target.value); } }), clock = h("output", {});
const grid = h("div", { class: "grid" });
document.body.append(h("div", { class: "glass bar" }, seconds, clock,
  [["Пауза", 0], ["×0.25", .25], ["×1", 1]].map(([title, v]) => h("button", { class: "button tap", onClick: () => { speed = v; } }, title))), grid);

const views = [];
for (const name of names) {
  const cell = h("div", {}, h("h2", {}, name)); grid.append(cell);
  try {
    // Если сцена уже занята проектом, берём его данные: так видно то же, что на сайте.
    const project = [...content.projects, ...content.cases].find((p) => p.scene === name) ?? SAMPLE;
    const scene = (await loadScene(name))(project), view = new SceneView(project, scene);
    const point = (e) => { const r = view.canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * SCENE_W, y: (e.clientY - r.top) / r.height * SCENE_H }; };
    view.canvas.addEventListener("click", (e) => scene.press?.(point(e)));
    view.canvas.addEventListener("pointermove", (e) => scene.hover?.(point(e)));
    view.canvas.addEventListener("pointerleave", () => scene.hover?.(null));
    cell.append(view.canvas, h("div", { class: "panel" }, scene.panel));
    views.push(view);
  } catch (error) { console.error(error); cell.append(h("pre", {}, error.stack)); }
}

if (!only) {
  const small = h("div", { class: "grid small" }), pic = (w, hh) => h("canvas", { width: w, height: hh, class: "pixels" });
  await document.fonts.load("500 22px Handjet");
  for (const icon of [...Object.keys(ISLETS), undefined]) { const c = pic(96, 92); paintIslet(c, { title: "Rust", icon }); small.append(h("div", {}, c, icon ?? "без icon")); }
  for (const icon of Object.keys(ICONS)) { const c = pic(16, 16); paintIcon(c, icon, "dark"); small.append(h("div", {}, c, icon)); }
  document.body.append(small);
}

requestAnimationFrame(function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000) * speed; last = now; t += dt * 1000;
  if (speed) seconds.value = t % 30000;
  clock.textContent = `${(t / 1000).toFixed(1)} с`;
  for (const v of views) { v.scene.step?.(t, dt || .001, { active: true, still: false }); v.paint(t, { active: true }); }
});
