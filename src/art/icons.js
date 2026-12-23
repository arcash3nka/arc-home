// Иконки ссылок и меню, 16x16. Новая иконка: добавь рисунок сюда и его имя в поле icon в content.js.
import { sprite } from "./pixels.js";

export const ICONS = {
  home: ["................", ".......kk.......", "......kkkk......", ".....kkkkkk.....", "....kkkkkkkk....", "...kkkkkkkkkk...", "..kkkkkkkkkkkk..", ".kkkkkkkkkkkkkk.", "...kkkkkkkkkk...", "...kkkkkkkkkk...", "...kkkkkkkkkk...", "...kkkk..kkkk...", "...kkkk..kkkk...", "...kkkk..kkkk...", "...kkkk..kkkk...", "................"],
  telegram: ["................", ".............bb.", "...........bbcb.", ".........bbccb..", ".......bbcccb...", ".....bbccccwb...", "...bbccccwwcb...", ".bbccccwwccb....", ".bcccwwwcccb....", "..bbwwbccccb....", "....wbbcccb.....", "....wb.bccb.....", "....b...bcb.....", ".........b......", "................", "................"],
  github: ["................", "..oo............", ".oyyo.......oo..", ".oyyo......oyyo.", "..oo.......oyyo.", "..kk........oo..", "..kk........kk..", "..kk.......kkk..", "..kkkkkkkkkkk...", "..kkkkkkkkkk....", "..kk............", "..kk............", "..oo............", ".oyyo...........", ".oyyo...........", "..oo............"],
  mail: ["................", "................", ".pppppppppppppp.", ".prwwwwwwwwwwrp.", ".pwrwwwwwwwwrwp.", ".pwwrwwwwwwrwwp.", ".pwwwrwwwwrwwwp.", ".pwwwwrwwrwwwwp.", ".pwwwwwrrwwwwwp.", ".pwwwwwwwwwwwwp.", ".pwwwwwwwwwwwwp.", ".pwwwwwwwwwwwwp.", ".pppppppppppppp.", "................", "................", "................"],
  site: ["................", ".bbbbbbbbbbbbbb.", ".brbybgbbbbbbbb.", ".bbbbbbbbbbbbbb.", ".bwwwwwwwwwwwwb.", ".bwccccccccccwb.", ".bwccccccccccwb.", ".bwwwwwwwwwwwwb.", ".bwppwwoowwggwb.", ".bwppwwoowwggwb.", ".bwwwwwwwwwwwwb.", ".bbbbbbbbbbbbbb.", "................", "................", "................", "................"],
};

/** tone: "dark" рисует тёмные линии, "light" светлые, для тёмного фона. */
export function paintIcon(canvas, name, tone) {
  const g = canvas.getContext("2d");
  g.clearRect(0, 0, 16, 16);
  sprite(g, ICONS[name] ?? ICONS.site, 0, 0, 1, tone === "light" ? { k: "#f1eeff" } : {});
}
