// Сборка страницы: данные → состояние → экраны → кадры. Порядок чтения кода лучше начинать отсюда.
import content from "../content.js";
import { Cast } from "./actors/cast.js";
import { check } from "./core/check.js";
import { prepare } from "./core/content.js";
import { h } from "./core/dom.js";
import { apply, parse, startRouter } from "./core/router.js";
import { createStore } from "./core/store.js";
import { createScenes } from "./scenes/scene.js";
import { dockView } from "./views/dock.js";
import { homeView } from "./views/home.js";
import { closeMenuOutside } from "./views/menu.js";
import { projectsView } from "./views/projects.js";
import { resetReveal, reveal } from "./views/reveal.js";
import { whoView } from "./views/who.js";
import { World } from "./world/world.js";

const PIXEL_FRAME = 40; // пиксельные рисунки обновляются 25 раз в секунду, движение идёт на полной частоте

const savedTheme = () => { try { return localStorage.getItem("arc-theme"); } catch { return null; } };
const saveTheme = (theme) => { try { localStorage.setItem("arc-theme", theme); } catch { /* приватный режим, просто не запомним */ } };

export async function start({ root, dev, onProblem }) {
  for (const problem of check(content)) onProblem(`content.js → ${problem}`);
  const site = prepare(content, { dev }), { projects, tabs } = site;
  if (!projects.length) throw new Error("В content.js нет ни одного исправного проекта");

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const system = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light", theme = savedTheme() ?? system;
  const initial = { view: "home", tab: tabs[0].id, current: Object.fromEntries(tabs.map((t) => [t.id, projects.find((p) => p.tab === t.id).id])), theme: theme === "dark" ? "dark" : "light", menu: false };
  const store = createStore({ ...initial, ...apply(parse(location.hash, projects), initial) });

  const scenes = await createScenes(projects, onProblem);
  const app = { content: site, projects, scenes, store, still: () => calm.matches, cast: null, clock: { t: 0, speed: 1 } };

  // ── Разметка: порядок здесь это порядок слоёв ──
  const layer = (name) => h("canvas", { class: `layer ${name}`, "aria-hidden": "true" });
  const back = layer("back"), low = layer("low"), top = layer("top");
  const home = homeView(app), who = whoView(app), works = projectsView(app), dock = dockView(app);
  const lamp = h("button", { class: "lamp", onClick: () => store.set({ theme: store.state.theme === "dark" ? "light" : "dark" }), onPointerenter: () => { world.hovered = true; }, onPointerleave: () => { world.hovered = false; } });
  root.append(back, home.section, who.section, works.section, low, home.plate, dock.nav, lamp, top);
  const screens = { who: who.section, projects: works.section };

  const world = app.world = new World(back, store.state.theme);
  const cast = app.cast = new Cast({ low, top, projects, scenes });

  // ── Размер окна ──
  let size = null, timer;
  const resize = () => {
    const w = root.clientWidth, height = root.clientHeight; if (!w || (size?.w === w && size.h === height)) return;
    size = { w, h: height }; world.resize(w, height); cast.resize(w, height); lastPixels = -Infinity;
  };
  new ResizeObserver(() => { if (!size) return resize(); clearTimeout(timer); timer = setTimeout(resize, 120); }).observe(root);

  // ── Состояние → страница ──
  store.watch((state, prev) => {
    root.dataset.view = document.documentElement.dataset.view = state.view; document.documentElement.dataset.theme = state.theme;
    lamp.setAttribute("aria-label", state.theme === "dark" ? "Включить светлую тему" : "Включить тёмную тему"); lamp.title = lamp.getAttribute("aria-label");
    if (state.theme !== prev.theme) { world.setTheme(state.theme, !calm.matches); saveTheme(state.theme); }
    if (state.view !== prev.view && screens[state.view]) { resetReveal(screens[state.view]); lastScroll = 0; screens[state.view].focus({ preventScroll: true }); }
  });
  startRouter(store, projects);
  closeMenuOutside(app);

  // ── Кадры ──
  const mouse = { target: 0, x: 0 };
  addEventListener("pointermove", (e) => { mouse.target = e.clientX / innerWidth * 2 - 1; });
  let last = 0, lastPixels = -Infinity, lastScroll = 0, revealUntil = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.034, (now - last) / 1000 || .016) * app.clock.speed; last = now;
    if (!size || !dt) return;
    const t = app.clock.t += dt * 1000, { state } = store, still = calm.matches, snap = still || cast.snap > 0;
    const section = screens[state.view], scroll = section?.scrollTop ?? 0, scrolled = scroll !== lastScroll; lastScroll = scroll;
    mouse.x = still ? 0 : mouse.x + (mouse.target - mouse.x) * .08;
    if (section && reveal(section, size.h)) revealUntil = now + 1200;
    const revealing = now < revealUntil; // пока карточки выезжают, острова едут с ними на полной частоте

    dock.step(dt, { view: state.view, still: snap });
    const worldMoves = world.step(dt, { view: state.view, scroll, still: snap });
    const castMoves = cast.step(t, dt, state, { still, mouse: mouse.x, onDock: dock.bump });
    const { x, y } = world.luminary(); lamp.style.transform = `translate(${x - 60}px, ${y - 60}px)`;

    const pixels = now - lastPixels >= PIXEL_FRAME, shown = still ? 0 : t; // без анимаций всё замирает на нулевом кадре
    if (pixels) { lastPixels = now; cast.paint(shown, t, state); if (state.view === "who") who.word.draw(shown, state.theme); }
    if (pixels || worldMoves) world.draw(shown, mouse.x);
    if (pixels || castMoves || scrolled || revealing) cast.draw();
  }
  resize();
  requestAnimationFrame(frame);
  return app;
}
