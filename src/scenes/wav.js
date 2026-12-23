// Город из байтов: набираешь текст, каждый байт это башня, и всё это можно послушать.
import { HEAT } from "../art/palette.js";
import { prism } from "../art/pixels.js";
import { h } from "../core/dom.js";
import { ground } from "./scene.js";

const RATE = 8000, SECONDS = 1.3;
const bytesOf = (text) => new TextEncoder().encode(text || " ");

export default function wav() {
  const base = ground({ y: 128, half: 160, grass: "#8bd5b7" });
  let bytes = bytesOf("it takes time to accelerate"), wave = 0, audio, voice;

  function play() {
    wave = SECONDS;
    audio ??= new AudioContext(); audio.resume();
    const n = Math.floor(RATE * SECONDS), buffer = audio.createBuffer(1, n, RATE), data = buffer.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = (bytes[i % bytes.length] - 128) / 128 * .22 * Math.min(1, i / 200, (n - i) / 2400);
    voice?.stop();
    voice = audio.createBufferSource(); voice.buffer = buffer; voice.connect(audio.destination); voice.start();
  }

  return {
    label: "Послушать байты",
    press: play,
    step(t, dt) { wave = Math.max(0, wave - dt); },
    panel: h("div", { class: "glass row" },
      h("input", { class: "field", value: "it takes time to accelerate", maxlength: 40, "aria-label": "Текст, который превратится в звук", onInput: (e) => { bytes = bytesOf(e.target.value); }, onKeydown: (e) => { if (e.key === "Enter") play(); } }),
      h("button", { class: "button tap", onClick: play }, "Послушать")),
    draw(g, t) {
      g.drawImage(base, 0, 0);
      const lo = Math.min(...bytes), hi = Math.max(...bytes);
      for (let s = 0; s < 15; s++) for (let a = 0; a < 8; a++) {
        const b = s - a; if (b < 0 || b > 7) continue;
        const v = bytes[(b * 8 + a) % bytes.length], sway = wave > 0 ? Math.sin(t / 45 - s * .9) * 13 * Math.min(1, wave) : Math.sin(t / 700 + s * .55) * 1.6;
        prism(g, 172 + (a - b) * 18, 128 + (s - 7) * 9, 13, Math.max(3, Math.round(5 + (v - lo) / Math.max(1, hi - lo) * 40 + sway)), HEAT[Math.min(7, Math.floor((v * 37 % 256) / 32))]);
      }
    },
  };
}
