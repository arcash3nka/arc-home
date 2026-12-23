// Кнопка «Написать»: из неё, как капли, вылетают ссылки из content.links.
import { paintIcon } from "../art/icons.js";
import { h } from "../core/dom.js";

/** here(view): на каких экранах видна эта кнопка. Их на странице две, и открываться должна только видимая. */
export function menuButton({ store, content }, here) {
  const icons = content.links.map(() => h("canvas", { class: "pixels", width: 16, height: 16, "aria-hidden": "true" }));
  const list = h("div", {}, content.links.map((l, i) => h("a", { class: "drop drop-link", href: l.url, vars: { i: i + 1 } }, icons[i], l.title)));
  const button = h("button", { class: "menu-button", onClick: () => store.set({ menu: !store.state.menu }) }, "Написать");
  const menu = h("div", { class: "menu", data: { menu: "1" } },
    h("div", { class: "goo", "aria-hidden": "true" }, content.links.map((_, i) => h("div", { class: "drop", vars: { i: i + 1 } })), h("div", { class: "goo-base" })),
    list, button);
  store.watch(({ menu: wanted, view, theme }) => {
    const open = wanted && here(view);
    menu.dataset.open = open ? "1" : "0"; list.inert = !open; button.setAttribute("aria-expanded", open);
    content.links.forEach((l, i) => paintIcon(icons[i], l.icon, theme === "dark" ? "dark" : "light")); // кнопка контрастна теме
  });
  return menu;
}

/** Меню закрывается нажатием мимо него и клавишей Esc. */
export function closeMenuOutside({ store }) {
  addEventListener("pointerdown", (e) => { if (store.state.menu && !e.target.closest?.("[data-menu]")) store.set({ menu: false }); });
  addEventListener("keydown", (e) => { if (e.key === "Escape") store.set({ menu: false }); });
}
