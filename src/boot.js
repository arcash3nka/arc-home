// Запуск с подстраховкой. На сайте при поломке остаются имя и ссылки, в предпросмотре видно, что именно сломалось.
// window.ARC_DEV ставит только `npm run dev`.
const dev = Boolean(window.ARC_DEV), html = document.documentElement;

function onProblem(message, error) {
  console.error(message, error ?? "");
  if (!dev) return;
  let box = document.querySelector("#problems");
  if (!box) { box = Object.assign(document.createElement("pre"), { id: "problems" }); document.body.append(box); }
  box.append(`${message}\n`);
}

try {
  const { start } = await import("./main.js");
  const app = await start({ root: document.querySelector("#app"), dev, onProblem });
  html.classList.add("ready");
  if (dev || new URLSearchParams(location.search).has("debug")) (await import("./debug.js")).attach(app);
} catch (error) {
  html.classList.add("broken");
  // Браузер не говорит, в какой строке опечатка, зато это знает сервер предпросмотра.
  const details = dev ? await fetch("/__check").then((r) => r.text()).catch(() => "") : "";
  onProblem(details || error.stack || error.message, error);
}
