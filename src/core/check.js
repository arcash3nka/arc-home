// Проверка content.js. Возвращает список понятных сообщений, пустой список значит «всё хорошо».
// Одни и те же правила работают в `npm test`, в предпросмотре и на самом сайте.

const text = (v) => typeof v === "string" && v.trim() !== "" || "нужна непустая строка";
const url = (v) => /^(https?:\/\/|mailto:)/.test(v) || "ссылка должна начинаться с https:// или mailto:";
const id = (v) => /^[a-z0-9-]+$/.test(v) || "только маленькие латинские буквы, цифры и дефис";
const int = (v) => Number.isInteger(v) || "нужно целое число";
const bool = (v) => typeof v === "boolean" || "нужно true или false";
const file = (v) => /^shots\/[\w.-]+$/.test(v) || "нужен путь вида shots/name.jpg, без пробелов и русских букв";
const rows = (v) => Array.isArray(v) && v.every((r) => Array.isArray(r) && r.length === 2 && r.every((c) => typeof c === "string")) || 'нужны пары строк: [["Срок", "3 недели"]]';
const numbers = (v) => Array.isArray(v) && v.every(Number.isFinite) || "нужен список чисел";
const strings = (v) => Array.isArray(v) && v.length > 0 && v.every((s) => typeof s === "string") || "нужен список строк";

// Поле со знаком ! обязательно.
const PROJECT = { "id!": id, "title!": text, "line!": text, text, hint: text, url, button: text, rows, scene: id, shot: file, art: strings, commits: numbers, demo: bool };
const STACK = { "title!": text, note: text, icon: id };
const LINK = { "title!": text, "url!": url, "icon!": id, note: text };
const CARD = { "title!": text, "text!": text };
const EDUCATION = { "place!": text, "program!": text, "startYear!": int, "semesters!": int };
const ABOUT = { "aka!": text, "tagline!": text, "education!": () => true, "cards!": () => true };
const ROOT = { "name!": text, "intro!": text, "projects!": () => true, "cases!": () => true, "about!": () => true, "stack!": () => true, "links!": () => true };

export function checkRecord(value, rules, where) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return [`${where}: нужна запись в фигурных скобках { }`];
  const known = Object.keys(rules).map((k) => k.replace("!", ""));
  const problems = Object.keys(value).filter((k) => !known.includes(k)).map((k) => `${where}: нет такого поля «${k}», есть ${known.join(", ")}`);
  for (const [key, rule] of Object.entries(rules)) {
    const name = key.replace("!", "");
    if (value[name] === undefined) { if (key.endsWith("!")) problems.push(`${where}: не хватает поля «${name}»`); continue; }
    const ok = rule(value[name]);
    if (ok !== true) problems.push(`${where}, поле «${name}»: ${ok}`);
  }
  return problems;
}

const list = (value, rules, where) => Array.isArray(value)
  ? value.flatMap((item, i) => checkRecord(item, rules, `${where}[${i}]${item?.id || item?.title ? ` (${item.id ?? item.title})` : ""}`))
  : [`${where}: нужен список в квадратных скобках [ ]`];

export const checkProject = (project) => checkRecord(project, PROJECT, "project");

export function check(content) {
  const problems = checkRecord(content, ROOT, "content");
  if (problems.length) return problems;
  problems.push(
    ...list(content.projects, PROJECT, "projects"), ...list(content.cases, PROJECT, "cases"),
    ...list(content.stack, STACK, "stack"), ...list(content.links, LINK, "links"),
    ...checkRecord(content.about, ABOUT, "about"),
  );
  if (content.about.education) problems.push(...checkRecord(content.about.education, EDUCATION, "about.education"));
  if (content.about.cards) problems.push(...list(content.about.cards, CARD, "about.cards"));
  if (Array.isArray(content.projects) && !content.projects.some((p) => p && !p.demo)) problems.push("projects: нужен хотя бы один проект, он стоит на главном экране");
  const seen = new Set();
  for (const { id: key } of [content.projects, content.cases].filter(Array.isArray).flat().filter(Boolean)) {
    if (seen.has(key)) problems.push(`id «${key}» встречается дважды, а должен быть у каждого свой`);
    seen.add(key);
  }
  return problems;
}
