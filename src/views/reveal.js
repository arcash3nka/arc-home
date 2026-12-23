/** Карточки выпрыгивают, когда до них долистали. Каждая следующая чуть позже предыдущей. Возвращает, сколько выпрыгнуло. */
export function reveal(section, height) {
  let order = 0;
  for (const el of section.querySelectorAll(".isle:not([data-in])")) {
    const r = el.getBoundingClientRect(); if (!r.width || r.top > height * .97) continue;
    el.style.setProperty("--delay", `${(.1 + order++ * .045).toFixed(3)}s`); el.dataset.in = "1";
  }
  return order;
}

export function resetReveal(section) {
  section.scrollTop = 0;
  for (const el of section.querySelectorAll(".isle")) delete el.dataset.in;
}
