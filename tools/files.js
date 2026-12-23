// Общее для предпросмотра и тестов: обход файлов проекта и проверка синтаксиса.
import { execFile } from "node:child_process";
import { readdir } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = fileURLToPath(new URL("..", import.meta.url));

/** Пути всех файлов от корня проекта, с настоящим регистром букв. */
export async function listFiles(dir = ROOT) {
  const entries = await readdir(dir, { withFileTypes: true }), out = [];
  for (const e of entries) {
    if (e.name === "node_modules" || e.name === ".git") continue;
    const path = join(dir, e.name);
    if (e.isDirectory()) out.push(...await listFiles(path)); else out.push(relative(ROOT, path).split(sep).join("/"));
  }
  return out;
}

const syntax = (file) => new Promise((done) => execFile(process.execPath, ["--check", join(ROOT, file)], (error, _, stderr) => {
  // Из ответа Node нужны строка, сам код и причина, а стек внутренностей ни к чему.
  done(error ? stderr.replaceAll("file://", "").replaceAll(ROOT, "").split("\n").filter((l) => !/^\s+at |^Node\.js/.test(l)).join("\n").trim() : "");
}));

/** Опечатки в коде: пустая строка, если всё чисто. */
export async function syntaxErrors() {
  const files = (await listFiles()).filter((f) => f.endsWith(".js"));
  return (await Promise.all(files.map(syntax))).filter(Boolean).join("\n\n");
}
