// Главный экран: две двери, голова и остров, и плашка с приветствием.
import { HEAD } from "../actors/slots.js";
import { h } from "../core/dom.js";
import { menuButton } from "./menu.js";

export function homeView(app) {
  const { store, content, projects } = app;
  const door = (slot, title, actor, view) => h("button", { class: `door door-${view}`, onPointerdown: () => app.cast.poke(actor), onClick: () => store.set({ view, menu: false }) },
    h("span", { class: "door-slot", data: { slot } }), h("span", { class: "door-title" }, title));
  const section = h("section", { class: "home", "aria-label": "Главный экран" }, door("home-who", "WhoAmI", HEAD, "who"), door("home-projects", "Projects", projects[0].id, "projects"));
  const plate = h("div", { class: "plate" }, h("div", { class: "glass plate-body" }, h("h1", {}, content.intro), menuButton(app, (view) => view === "home")));
  store.watch(({ view }) => { section.inert = plate.inert = view !== "home"; });
  return { section, plate };
}
