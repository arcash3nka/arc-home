// Адреса страницы: #/who, #/projects, #/projects/wavconverter.
// На любой проект можно дать прямую ссылку, и кнопка «назад» в браузере работает.
import { currentId } from "./store.js";

/** Адрес в кусочек состояния. Неизвестный адрес ведёт на главную. */
export function parse(hash, projects) {
  const [view, id] = hash.replace(/^#\/?/, "").split("/");
  if (view === "who") return { view: "who" };
  if (view !== "projects") return { view: "home" };
  const project = projects.find((p) => p.id === id);
  return project ? { view: "projects", tab: project.tab, id: project.id } : { view: "projects" };
}

export function format(state) {
  if (state.view === "home") return "#/";
  return state.view === "who" ? "#/who" : `#/projects/${currentId(state)}`;
}

export function apply(route, state) {
  const patch = { view: route.view, menu: false };
  if (route.id) { patch.tab = route.tab; patch.current = { ...state.current, [route.tab]: route.id }; }
  return patch;
}

export function startRouter(store, projects) {
  addEventListener("popstate", () => store.set(apply(parse(location.hash, projects), store.state)));
  store.watch((state, prev) => {
    const hash = format(state);
    if (hash === (location.hash || "#/")) return;
    // Новый экран это шаг в истории, а перебор проектов на одном экране нет.
    history[state.view === prev.view ? "replaceState" : "pushState"](null, "", hash);
  });
}
