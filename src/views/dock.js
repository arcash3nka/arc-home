// Нижнее меню на внутренних экранах. Появляется пружиной и приседает, когда в него кто-то прилетел.
import { paintIcon } from "../art/icons.js";
import { h } from "../core/dom.js";
import { Spring } from "../core/math.js";
import { menuButton } from "./menu.js";

export function dockView(app) {
  const { store } = app, shown = new Spring(), squash = new Spring();
  const home = h("canvas", { class: "pixels", width: 16, height: 16, "aria-hidden": "true" });
  const tab = (view, title) => h("button", { class: `tap dock-tab dock-${view}`, "aria-label": title, onClick: () => store.set({ view, menu: false }) }, h("span", { class: "dock-slot", data: { slot: `dock-${view}` } }), h("span", { class: "dock-title" }, title));
  const tabs = { who: tab("who", "WhoAmI"), projects: tab("projects", "Projects") };
  const nav = h("nav", { class: "glass dock", "aria-label": "Разделы" },
    h("button", { class: "tap dock-home", "aria-label": "На главный экран", onClick: () => store.set({ view: "home", menu: false }) }, home), tabs.who, tabs.projects, menuButton(app, (view) => view !== "home"));
  store.watch(({ view, theme }) => {
    nav.inert = view === "home"; paintIcon(home, "home", theme === "dark" ? "light" : "dark");
    for (const [id, el] of Object.entries(tabs)) if (id === view) el.setAttribute("aria-current", "page"); else el.removeAttribute("aria-current");
  });
  return {
    nav,
    bump() { squash.v += 1.5; },
    step(dt, { view, still }) {
      const target = view === "home" ? 0 : 1;
      if (still) { shown.jump(target); squash.jump(0); } else { shown.step(target, .42, .72, dt); squash.step(0, .34, .42, dt); }
      nav.style.transform = `translate(-50%, ${(1 - shown.x) * 140}px) scale(${1 + squash.x}, ${1 - squash.x * 1.4})`;
    },
  };
}
