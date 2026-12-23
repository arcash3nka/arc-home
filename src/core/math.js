// Мелкая математика, общая для пейзажа, персонажей и сцен.

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Плавный переход 0..1 с мягкими краями. */
export const smooth = (v) => { const k = clamp(v, 0, 1); return k * k * (3 - 2 * k); };

/** Псевдослучайное 0..1 от двух чисел. Одинаковые числа всегда дают одно и то же, поэтому горы не прыгают. */
export const rnd = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

/** Число из строки: чтобы у каждого id был свой городок. */
export const seedOf = (id) => { let s = 7; for (const c of id) s = (s * 31 + c.charCodeAt(0)) % 9973; return s; };

/** Пружина. response: за сколько секунд доезжает, damping: 1 без отскока, меньше 1 с отскоком. */
export class Spring {
  constructor(x = 0) { this.x = x; this.v = 0; }

  step(target, response, damping, dt) {
    const w = 2 * Math.PI / response, n = 3;
    for (let i = 0; i < n; i++) {
      this.v += (w * w * (target - this.x) - 2 * damping * w * this.v) * dt / n;
      this.x += this.v * dt / n;
    }
  }

  jump(target) { this.x = target; this.v = 0; }
}
