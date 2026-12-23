// Отладка. window.arc доступен в консоли, а ?debug в адресе показывает панель.
//   arc.store.set({ view: "who" })     перейти на экран
//   arc.clock.speed = 0.1              замедлить всё в десять раз, 0 это пауза
import { h } from "./core/dom.js";
import { format } from "./core/router.js";

export function attach(app) {
  window.arc = app;
  if (!new URLSearchParams(location.search).has("debug")) return;
  const info = h("pre", {}), html = document.documentElement;
  const speeds = [["Пауза", 0], ["×0.1", .1], ["×0.25", .25], ["×1", 1]].map(([title, speed]) => h("button", { onClick: () => { app.clock.speed = speed; } }, title));
  document.body.append(h("div", { id: "debug" }, info, h("div", {}, speeds), h("label", {}, h("input", { type: "checkbox", onChange: (e) => html.classList.toggle("show-slots", e.target.checked) }), " показать слоты")));

  let frames = 0, since = performance.now(), worst = 0, prev = since;
  (function count(now = since) {
    requestAnimationFrame(count);
    frames++; worst = Math.max(worst, now - prev); prev = now;
    if (now - since < 500) return;
    const seats = app.cast.actors.filter((a) => !/^thumb-|:in$/.test(a.slot)).map((a) => `${a.id} → ${a.slot}`).join("\n");
    info.textContent = `${Math.round(frames * 1000 / (now - since))} к/с, худший кадр ${Math.round(worst)} мс\n${format(app.store.state)}  ${app.store.state.theme}\n${seats}`;
    frames = 0; since = now; worst = 0;
  })();
}
