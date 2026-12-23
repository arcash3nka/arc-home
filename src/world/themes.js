// Краски пейзажа. Цвета интерфейса (стекло, текст, кнопки) лежат отдельно, в styles/theme.css.
//   m и deep     пять горных гряд от дальней к ближней: светлый верх и тёмный низ
//   lum          луна или солнце, shine и shineInk его дорожка на воде
export const THEMES = {
  light: {
    sky: ["#706bca", "#7b73c9", "#9385c6", "#b5a0c2", "#cdaebb"], cloud: "232,190,212", cloudAlpha: .62, glyph: "255,240,248", mark: "40,25,70", markAlpha: .34, edge: 1.12,
    m: ["#ecbfc4", "#cfa9cd", "#a894c9", "#83a2c0", "#5a7c98"], deep: ["#cf9fa6", "#a883a6", "#8a78a8", "#6b86a4", "#3d566f"], water: ["#4b5f80", "#64709a", "#8c78ab"],
    lum: "#fce7bb", lumShade: "#fce7bb", glow: "238,216,176", glowAlpha: .85, shine: "190,180,150", shineInk: "255,240,200",
  },
  dark: {
    sky: ["#130e42", "#171250", "#1f1963", "#2a2278", "#332a86"], cloud: "78,68,172", cloudAlpha: .5, glyph: "214,208,255", mark: "205,200,255", markAlpha: .3, edge: 1.25,
    m: ["#6459d8", "#5147b4", "#433a92", "#352d6e", "#282152"], deep: ["#4a40a8", "#362e84", "#2c2568", "#221b50", "#130e3e"], water: ["#1a1450", "#30298a", "#3b3496"],
    lum: "#f4f1ff", lumShade: "#aca4e6", glow: "205,200,222", glowAlpha: .62, shine: "150,142,205", shineInk: "255,255,255",
  },
};

// Гряды от дальней к ближней: линия подножия, высота, число вершин, сдвиг при смене экрана, сдвиг при прокрутке.
export const RIDGES = [
  { base: .68, height: .52, peaks: 6, pan: 150, lift: .03 },
  { base: .70, height: .42, peaks: 6, pan: 240, lift: .045 },
  { base: .74, height: .25, peaks: 6, pan: 340, lift: .065 },
  { base: .77, height: .32, peaks: 5, pan: 470, lift: .09 },
  { base: .81, height: .19, peaks: 6, pan: 620, lift: .12 },
];
export const CLOUDS = { pan: 70, lift: .02 };
export const WATER = { pan: 620, lift: .12 };
