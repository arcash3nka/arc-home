// Ровно столько браузера, сколько нужно сценам: холст, который запоминает, что на нём рисовали.
function context() {
  const calls = [], store = {};
  return new Proxy(store, {
    get(_, key) {
      if (key === "calls") return calls;
      if (key in store) return store[key];
      return (...args) => {
        for (const a of args) if (typeof a === "number" && !Number.isFinite(a)) throw new Error(`${String(key)}: в координатах ${a}`);
        calls.push([key, store.fillStyle, ...args]);
      };
    },
    set(_, key, value) { store[key] = value; return true; },
  });
}

function element(tag) {
  const g = context();
  return { tag, width: 0, height: 0, dataset: {}, style: { setProperty() {} }, children: [], textContent: "", setAttribute(k, v) { this[k] = v; }, addEventListener() {}, append(...c) { this.children.push(...c); if (typeof c[0] === "string") this.textContent = c.join(""); }, getContext: () => g };
}

export function installFakeDom() {
  globalThis.document = { createElement: element };
  globalThis.Image = class { complete = true; naturalWidth = 1200; naturalHeight = 3000; };
}
export const fakeContext = context;
