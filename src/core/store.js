// Состояние страницы. Меняется только через set(), и каждый экран сам решает, что ему перерисовать.
//   view     "home" | "who" | "projects"
//   tab      "pet" | "case"
//   current  { pet: id, case: id }   что выбрано на каждой вкладке
//   theme    "light" | "dark"
//   menu     открыта ли кнопка «Написать»

export function createStore(initial) {
  let state = initial;
  const listeners = new Set();
  return {
    get state() { return state; },
    set(patch) {
      const prev = state;
      if (Object.keys(patch).every((k) => Object.is(patch[k], prev[k]))) return;
      state = { ...prev, ...patch };
      for (const fn of listeners) fn(state, prev);
    },
    /** Вызовет fn сразу и потом после каждого изменения. */
    watch(fn) { listeners.add(fn); fn(state, state); return () => listeners.delete(fn); },
  };
}

/** id проекта, который сейчас на главном острове. */
export const currentId = (state) => state.current[state.tab];
