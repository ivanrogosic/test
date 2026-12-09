import test from "node:test";
import assert from "node:assert/strict";
import { levels } from "../levels.js";

test("keyboard play spawns, renders the goal pulse, and opens the results", async () => {
  const elements = new Map();
  const windowEvents = new Map();
  const storage = new Map();
  const strokes = [];
  let frame;
  const context = new Proxy({}, {
    get(target, key) {
      if (key in target) return target[key];
      if (key === "arc") return (...args) => strokes.push(args);
      return () => ({ addColorStop() {} });
    }
  });
  function element() {
    return {
      children: [], style: { setProperty() {} }, classList: { add() {}, remove() {}, toggle() {} },
      getContext: () => context, getBoundingClientRect: () => ({ width: 880, height: 560 }),
      append(child) { this.children.push(child); },
      addEventListener() {}, setAttribute() {}, focus() {}
    };
  }
  globalThis.document = {
    querySelector(id) {
      if (!elements.has(id)) elements.set(id, element());
      return elements.get(id);
    },
    createElement: element
  };
  globalThis.window = {
    addEventListener(type, handler) { windowEvents.set(type, handler); },
    matchMedia: () => ({ matches: false, addEventListener() {} })
  };
  globalThis.localStorage = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) };
  globalThis.devicePixelRatio = 1;
  globalThis.Path2D = class { rect() {} moveTo() {} lineTo() {} };
  globalThis.ResizeObserver = class { observe() {} };
  globalThis.requestAnimationFrame = callback => { frame = callback; };

  // Spawn at the goal to exercise the real game loop without timing a route.
  const goal = levels[0].goal;
  levels[0].start = { x: goal.x, y: goal.y };
  await import("../game.js");
  windowEvents.get("keydown")({ key: "ArrowRight", preventDefault() {} });
  for (let i = 0; i < 100; i++) frame(i * 1000 / 60);
  assert.ok(strokes.some(([x, y, radius]) => x === goal.x && y === goal.y && radius > goal.radius + 7));
  assert.equal(elements.get("#intro").hidden, false);
  assert.equal(elements.get("#finish-actions").hidden, false);
  assert.ok(storage.has("roll-best-time:first-roll"));
});
