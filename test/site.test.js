import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { join, posix } from "node:path";
import { test } from "node:test";
import { listFiles, ROOT, syntaxErrors } from "../tools/files.js";
import { fakeContext, installFakeDom } from "./fake-dom.js";

installFakeDom();
const { default: content } = await import("../content.js");
const { check } = await import("../src/core/check.js");
const { prepare } = await import("../src/core/content.js");
const { educationTitle, semesterOf } = await import("../src/core/education.js");
const { Spring } = await import("../src/core/math.js");
const { apply, format, parse } = await import("../src/core/router.js");
const { ICONS } = await import("../src/art/icons.js");
const { ISLETS } = await import("../src/art/islets.js");
const { createScenes, loadScene } = await import("../src/scenes/scene.js");

const files = await listFiles(), everything = [...content.projects, ...content.cases];
const read = (file) => readFile(join(ROOT, file), "utf8");
const has = (file) => files.includes(file); // регистр букв важен: на Mac сойдёт любой, а GitHub ответит 404

test("в content.js всё заполнено верно", () => assert.deepEqual(check(content), []));

test("сцены, рисунки и скриншоты из content.js существуют", () => {
  for (const p of everything) {
    if (p.scene) assert.ok(has(`src/scenes/${p.scene}.js`), `${p.id}: нет сцены src/scenes/${p.scene}.js`);
    if (p.shot) assert.ok(has(p.shot), `${p.id}: нет файла ${p.shot}, проверь имя и большие буквы`);
  }
  for (const s of content.stack) assert.ok(!s.icon || s.icon in ISLETS, `${s.title}: нет рисунка ${s.icon}, есть ${Object.keys(ISLETS).join(", ")}`);
  for (const l of content.links) assert.ok(l.icon in ICONS, `${l.title}: нет иконки ${l.icon}, есть ${Object.keys(ICONS).join(", ")}`);
});

test("в коде нет опечаток", async () => assert.equal(await syntaxErrors(), ""));

test("все импорты и ссылки ведут на настоящие файлы", async () => {
  for (const file of files.filter((f) => f.endsWith(".js"))) {
    for (const [, path] of (await read(file)).matchAll(/(?:from|import)\s*\(?\s*"(\.[^"]+)"/g)) assert.ok(has(posix.join(posix.dirname(file), path)), `${file}: нет ${path}`);
  }
  for (const [, path] of (await read("index.html")).matchAll(/(?:href|src)="([^":#]+)"/g)) assert.ok(has(path), `index.html: нет ${path}`);
  for (const [, path] of (await read("styles/theme.css")).matchAll(/url\(\.\.\/([^)]+)\)/g)) assert.ok(has(path), `theme.css: нет ${path}`);
});

test("скриншоты не слишком тяжёлые", async () => {
  for (const f of files.filter((f) => f.startsWith("shots/"))) { const { size } = await stat(join(ROOT, f)); assert.ok(size < 800_000, `${f} весит ${Math.round(size / 1000)} КБ, сожми до 800`); }
});

test("каждая сцена рисуется в любой момент и на кадре t = 0", async () => {
  const sample = { id: "sample", title: "Образец", art: ["kk", "ww"], commits: [1, 5, 0] };
  for (const name of files.map((f) => f.match(/^src\/scenes\/(.+)\.js$/)?.[1]).filter((n) => n && n !== "scene")) {
    for (const project of [sample, ...everything.filter((p) => p.scene === name)]) {
      const scene = (await loadScene(name))(project);
      for (const t of [0, 16, 1234, 98765]) {
        const g = fakeContext(); scene.step?.(t, .016, { active: true, still: t === 0 });
        scene.draw(g, t, { active: true }); scene.drawSharp?.(g, t, 3);
        assert.ok(g.calls.length > 3, `${name}: пусто при t = ${t}`);
      }
    }
  }
});

test("сломанная сцена не роняет сайт", async () => {
  const problems = [], scenes = await createScenes([{ id: "x", scene: "no-such-scene" }], (m) => problems.push(m));
  assert.ok(scenes.get("x").draw); assert.match(problems[0], /no-such-scene/);
});

test("всадник ходит по правилам игры", async () => {
  const game = (await loadScene("mmo"))({ id: "x" }), run = () => { for (let i = 0; i < 100; i++) game.step(0, .05, { active: true, still: false }); };
  assert.equal(game.key("ArrowRight"), true); run(); assert.match(game.panel.textContent, /Ход 2.*\(5,7\) → \(6,7\)/);
  game.press({ x: 172, y: 40 }); assert.match(game.panel.textContent, /база|базой|Отказ/);
  assert.equal(game.key("a"), false); game.press(null);
});

test("ошибки в content.js понятны", () => {
  const broken = (patch) => check({ ...content, ...patch }).join("\n"), [p] = content.projects;
  assert.match(broken({ projects: [{ ...p, titel: "x" }] }), /projects\[0\].*нет такого поля «titel»/);
  assert.match(broken({ projects: [{ ...p, url: "github.com" }] }), /«url».*https/);
  assert.match(broken({ projects: [p, p] }), /встречается дважды/);
  assert.match(broken({ projects: [{ id: "x" }] }), /не хватает поля «title»/);
  assert.match(broken({ projects: [] }), /хотя бы один проект/);
  assert.match(broken({ stack: "C++" }), /stack: нужен список/);
  assert.match(broken({ links: [null] }), /links\[0\]: нужна запись/);
});

test("образцы не попадают на сайт, а кривая запись не мешает остальным", () => {
  const [good] = content.projects, bad = { id: "ПЛОХО" }, demo = { ...good, id: "demo", demo: true }, real = { ...good, id: "real" };
  const site = prepare({ ...content, projects: [good, bad], cases: [demo] });
  assert.deepEqual(site.projects.map((p) => p.id), [good.id]); assert.deepEqual(site.tabs.map((t) => t.id), ["pet"]);
  assert.equal(prepare({ ...content, projects: [good], cases: [demo] }, { dev: true }).tabs.length, 2);
  assert.deepEqual(prepare({ ...content, projects: [good], cases: [real] }).tabs.map((t) => t.id), ["pet", "case"]);
});

test("адреса страниц читаются и пишутся одинаково", () => {
  const projects = [{ id: "a", tab: "pet" }, { id: "b", tab: "case" }], state = { view: "home", tab: "pet", current: { pet: "a", case: "b" } };
  for (const hash of ["#/", "#/who", "#/projects/a", "#/projects/b"]) assert.equal(format({ ...state, ...apply(parse(hash, projects), state) }), hash);
  assert.equal(parse("#/чушь", projects).view, "home"); assert.deepEqual(parse("#/projects/нет", projects), { view: "projects" }); assert.equal(parse("", projects).view, "home");
  assert.equal(parse("#/%E0%A4%A", projects).view, "home");
});

test("семестр считается по дате", () => {
  const at = (s) => semesterOf(2025, new Date(`${s}T12:00:00`));
  assert.deepEqual(["2025-09-01", "2026-01-20", "2026-02-10", "2026-12-24", "2027-01-15"].map(at), [1, 1, 2, 3, 3]);
  const e = { place: "ЛЭТИ", startYear: 2025, semesters: 8 };
  assert.equal(educationTitle(e, new Date("2026-12-24")), "ЛЭТИ, семестр 3 из 8"); assert.equal(educationTitle(e, new Date("2029-10-01")), "ЛЭТИ, выпускник");
});

test("пружина приезжает в цель", () => { const s = new Spring(); for (let i = 0; i < 300; i++) s.step(1, .4, .7, 1 / 60); assert.ok(Math.abs(s.x - 1) < .001); });
