// Projects: слева остров выбранного проекта, справа переключатель, карточка и полка со всеми остальными.
import { h } from "../core/dom.js";
import { currentId } from "../core/store.js";

const card = (p) => [
  h("h2", {}, p.title),
  p.demo && h("p", { class: "demo" }, "Образец, на сайте не виден"),
  h("p", {}, p.text ?? p.line),
  p.hint && h("p", {}, p.hint),
  p.rows && h("dl", {}, p.rows.map(([k, v]) => h("div", {}, h("dt", {}, k), h("dd", {}, v)))),
  p.url && h("a", { class: "button tap", href: p.url }, p.button ?? (p.url.includes("github.com") ? "Код на GitHub" : "Открыть")),
];

export function projectsView(app) {
  const { store, projects, content: { tabs } } = app;
  const id = () => currentId(store.state), scene = () => app.cast.scene(id());

  const stage = h("button", {
    class: "stage",
    onPointerdown: () => { if (scene().soft !== false) app.cast.poke(id(), scene().press ? .5 : 1); },
    onClick: (e) => scene().press?.(e.detail ? app.cast.toScene(id(), e) : null), // detail 0 значит нажали с клавиатуры
    onKeydown: (e) => { if (scene().key?.(e.key)) e.preventDefault(); },
    onPointermove: (e) => { if (e.pointerType === "mouse") scene().hover?.(app.cast.toScene(id(), e)); },
    onPointerleave: () => scene().hover?.(null),
  }, h("span", { data: { slot: "stage" } }));
  const panel = h("div", { class: "isle panel" }), info = h("div", { class: "glass isle info" });

  const switches = tabs.map((t) => h("button", { data: { slot: `tab-${t.id}` }, onClick: () => store.set({ tab: t.id }) }, t.title));
  const toggle = tabs.length > 1 && h("div", { class: "isle" }, h("div", { class: "glass toggle", role: "group", "aria-label": "Какие проекты показать" }, h("div", { class: "toggle-thumb", "aria-hidden": "true" }), switches));

  const shelf = projects.map((p) => h("div", { class: "isle" }, h("button", { class: "glass tap shelf-item", onClick: () => pick(p) },
    h("span", { class: "shelf-slot", data: { slot: `thumb-${p.id}` } }), h("span", {}, h("b", {}, p.title), p.line))));

  const section = h("section", { class: "screen projects", tabindex: -1, "aria-label": "Проекты", data: { view: "projects" } }, h("div", { class: "projects-body" },
    h("div", { class: "projects-stage" }, stage, panel), h("div", { class: "projects-side" }, toggle, info, shelf)));

  function pick(p) {
    store.set({ current: { ...store.state.current, [p.tab]: p.id } });
    if (section.scrollTop > 0 && (info.getBoundingClientRect().top < 0 || stage.getBoundingClientRect().top < 0)) section.scrollTo({ top: 0, behavior: app.still() ? "auto" : "smooth" });
  }

  let shown = null;
  store.watch((state) => {
    section.inert = state.view !== "projects"; section.dataset.on = state.view === "projects" ? "1" : "0"; section.dataset.tab = state.tab;
    const current = projects.find((p) => p.id === currentId(state)); if (current === shown) return;
    if (shown) app.scenes.get(shown.id).hover?.(null);
    shown = current;
    const view = app.scenes.get(current.id);
    stage.setAttribute("aria-label", view.label ?? "Потыкать остров");
    panel.replaceChildren(...[view.panel].filter(Boolean));
    info.replaceChildren(...card(current).filter(Boolean));
    switches.forEach((b, i) => b.setAttribute("aria-pressed", tabs[i].id === state.tab));
    projects.forEach((p, i) => { shelf[i].hidden = p.tab !== state.tab; shelf[i].firstChild.setAttribute("aria-pressed", p === current); });
  });
  return { section };
}
