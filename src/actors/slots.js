// Слот это место в разметке, куда прилетает персонаж: <span data-slot="stage">.
// Здесь решается, кто в каком слоте сидит. Вёрстка слотов живёт в src/views.
import { currentId } from "../core/store.js";

export const HEAD = "head";
const TUCK = ":in"; // спрятаться внутрь слота, сжавшись в точку

/** Имя слота для персонажа при текущем состоянии. */
export function slotFor(id, state, projects) {
  const { view, tab } = state;
  if (id === HEAD) return { home: "home-who", who: "who-head", projects: "dock-who" }[view];
  if (view === "projects") {
    const project = projects.find((p) => p.id === id);
    if (project.tab !== tab) return `tab-${project.tab}${TUCK}`;
    return id === currentId(state) ? "stage" : `thumb-${id}`;
  }
  const place = view === "home" ? "home-projects" : "dock-projects";
  return id === projects[0].id ? place : place + TUCK;
}

const nodes = new Map();
function find(name) {
  if (!nodes.get(name)?.isConnected) nodes.set(name, document.querySelector(`[data-slot="${name}"]`));
  return nodes.get(name);
}

/** Прямоугольник слота на экране, в который вписан персонаж с пропорциями aspect. */
export function boxOf(slot, aspect) {
  const [name, tucked] = slot.split(":"), el = find(name); if (!el) return null;
  const r = el.getBoundingClientRect(), x = r.left + r.width / 2;
  if (tucked !== undefined) return { x, y: r.bottom - r.height * .4, w: 1, h: 1 };
  // Маленькие слоты у выбранной кнопки схлопываются в ноль, поэтому ширина у них своя.
  const small = name.startsWith("dock-") ? 60 : name.startsWith("thumb-") ? 92 : 0, w = small || r.width;
  if (w / r.height > aspect) return { x, y: r.top, w: r.height * aspect, h: r.height };
  const h = w / aspect;
  return { x, y: r.bottom - h - (small ? (r.height - h) / 2 : 0), w, h };
}
