// WhoAmI: горящее слово, карточки, ссылки и архипелаг стека.
import { HEAD } from "../actors/slots.js";
import { ICONS, paintIcon } from "../art/icons.js";
import { paintIslet } from "../art/islets.js";
import { createWord } from "../art/word.js";
import { h } from "../core/dom.js";
import { educationTitle, semesterOf } from "../core/education.js";

const TERMS = ["#2b2fd8", "#e04fc4", "#ff5a2c", "#ffb43c", "#3fae7c", "#35d0f0", "#8a7bff", "#ff7db4"];

function educationCard(e) {
  const today = new Date(), now = semesterOf(e.startYear, today);
  return h("div", { class: "glass isle card" }, h("h3", {}, educationTitle(e, today)),
    h("div", { class: "terms", "aria-hidden": "true" }, Array.from({ length: e.semesters }, (_, i) => h("i", { style: i < now ? `background:${TERMS[i % TERMS.length]}` : null }))),
    h("p", {}, e.program));
}

const textCard = ({ title, text }) => h("div", { class: "glass isle card" }, h("h3", {}, title), h("p", {}, text));

function linkCard({ title, note, icon, url }, store) {
  const picture = h("canvas", { class: "pixels", width: 16, height: 16, "aria-hidden": "true" });
  store.watch(({ theme }) => paintIcon(picture, icon in ICONS ? icon : "site", theme === "dark" ? "light" : "dark"));
  return h("div", { class: "isle link" }, h("a", { class: "glass tap", href: url }, picture, h("span", {}, h("b", {}, title), note)));
}

function islet(tech, i) {
  const picture = h("canvas", { class: "pixels islet-picture", width: 96, height: 92, "aria-hidden": "true", style: `animation-delay:${(-i * .7).toFixed(1)}s` });
  paintIslet(picture, tech);
  if (!tech.icon) document.fonts.load("500 22px Handjet", tech.title).then(() => paintIslet(picture, tech)); // на табличке пиксельный шрифт
  return h("div", { class: "isle islet" }, h("div", { class: "tap" }, picture, h("div", { class: "glass islet-label" }, h("b", {}, tech.title), tech.note)));
}

export function whoView(app) {
  const { store, content: { name, about, links, stack } } = app;
  const canvas = h("canvas", { class: "isle pixels word", role: "img", "aria-label": name }), word = createWord(canvas);
  for (const type of ["pointermove", "pointerdown"]) canvas.addEventListener(type, (e) => word.touch(e));
  const section = h("section", { class: "screen who", tabindex: -1, "aria-label": "Обо мне", data: { view: "who" } }, h("div", { class: "who-body" },
    h("div", { class: "hero" },
      h("button", { class: "hero-head", "aria-label": "Потыкать голову", onPointerdown: () => app.cast.poke(HEAD), onClick: () => word.burn() }, h("span", { data: { slot: "who-head" } })),
      h("div", { class: "hero-text" }, canvas, h("div", { class: "isle aka" }, about.aka), h("div", { class: "isle" }, h("h2", { class: "glass tagline" }, about.tagline)))),
    h("div", { class: "cards" }, educationCard(about.education), about.cards.map(textCard), links.map((l) => linkCard(l, store))),
    h("div", { class: "isle" }, h("h2", { class: "glass stack-title" }, "На чём пишу")),
    h("div", { class: "stack" }, stack.map(islet))));
  store.watch(({ view }) => { section.inert = view !== "who"; section.dataset.on = view === "who" ? "1" : "0"; });
  return { section, word };
}
