// Обёртка сцены: холст 344x240, увеличенный втрое, чтобы пиксели оставались крупными.
// Как написать свою сцену, рассказано в README.md рядом.
import { canvas, island } from "../art/pixels.js";

export const SCENE_W = 344, SCENE_H = 240, SCALE = 3;

const loaded = new Map();
/** Сцена загружается по имени файла, отдельного списка нет. */
export function loadScene(name = "town") {
  if (!loaded.has(name)) loaded.set(name, import(`./${name}.js`).then((m) => m.default));
  return loaded.get(name);
}

/** Готовые сцены для всех проектов. Сломанная сцена заменяется городком, а ошибка уходит в onError. */
export async function createScenes(projects, onError) {
  const entries = await Promise.all(projects.map(async (project) => {
    try { return [project.id, (await loadScene(project.scene))(project)]; }
    catch (error) {
      onError(`${project.id}: сцена «${project.scene ?? "town"}» не запустилась. ${error.message}`, error);
      return [project.id, (await loadScene("town"))(project)];
    }
  }));
  return new Map(entries);
}

/** Пустой остров, на который сцена ставит своё. Рисуется один раз. */
export function ground({ y = 138, half = 150, depth = 30, grass } = {}) {
  const [c, g] = canvas(SCENE_W, SCENE_H);
  island(g, SCENE_W / 2, y, half, depth, grass);
  return c;
}

const [small, smallG] = typeof document === "undefined" ? [] : canvas(SCENE_W, SCENE_H);

export class SceneView {
  constructor(project, scene) {
    this.project = project; this.scene = scene; this.blank = true;
    [this.canvas, this.g] = canvas(SCENE_W * SCALE, SCENE_H * SCALE);
  }

  paint(t, options) {
    smallG.clearRect(0, 0, SCENE_W, SCENE_H);
    this.scene.draw(smallG, t, options);
    this.g.imageSmoothingEnabled = false;
    this.g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.g.drawImage(small, 0, 0, this.canvas.width, this.canvas.height);
    this.scene.drawSharp?.(this.g, t, SCALE);
    this.blank = false;
  }
}
