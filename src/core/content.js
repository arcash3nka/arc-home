// Готовит content.js к показу: отсеивает образцы и сломанные записи, раскладывает проекты по вкладкам.
// Одна кривая запись не должна ронять весь сайт, поэтому она просто пропускается.
import { checkProject } from "./check.js";

export const TABS = [
  { id: "pet", title: "Пет-проекты", from: "projects" },
  { id: "case", title: "Реальные кейсы", from: "cases" },
];

export function prepare(content, { dev = false } = {}) {
  const seen = new Set();
  const projects = TABS.flatMap(({ id: tab, from }) => content[from]
    .filter((p) => (dev || !p.demo) && !checkProject(p).length && !seen.has(p.id) && seen.add(p.id))
    .map((p) => ({ ...p, tab })));
  return { ...content, projects, tabs: TABS.filter((t) => projects.some((p) => p.tab === t.id)) };
}
