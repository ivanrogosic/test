import test from "node:test";
import assert from "node:assert/strict";
import { levels } from "../levels.js";

function setupGame(storage = new Map()) {
  const elements = new Map();
  const windowEvents = new Map();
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
    const events = new Map();
    return {
      events, children: [], style: { setProperty() {} }, classList: { add() {}, remove() {}, toggle() {} },
      getContext: () => context, getBoundingClientRect: () => ({ width: 880, height: 560 }),
      append(...children) { this.children.push(...children); },
      addEventListener(type, handler) { events.set(type, handler); },
      setAttribute() {}, focus() {},
      close() { events.get("close")?.(); }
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

  return { elements, windowEvents, storage, strokes, frame: time => frame(time) };
}

test("keyboard play unlocks the next level on goal entry and opens the results", async () => {
  const { elements, windowEvents, storage, strokes, frame } = setupGame();
  const { goal } = levels[0];
  await import("../game.js");
  const options = elements.get("#level-options").children;
  assert.equal(options[0].disabled, false);
  assert.equal(options[1].disabled, true);
  assert.match(options[1].children[1].children[2].textContent, /Complete First Tilt to unlock/);
  options[1].events.get("click")();
  assert.match(elements.get("#level-name").textContent, /First Tilt/);

  windowEvents.get("keydown")({ key: "ArrowRight", preventDefault() {} });
  let i = 0;
  while (!storage.has("roll-best-time:first-tilt") && i < 200) frame(i++ * 1000 / 60);
  assert.equal(options[1].disabled, false);
  assert.equal(options[1].children[1].children[2].textContent, "Ready to play");
  assert.equal(options[2].disabled, true);
  assert.equal(elements.get("#finish-actions").hidden, true);
  assert.equal(storage.get("tiltball-last-level"), levels[0].id);
  assert.equal(storage.get("tiltball-unlocked-level"), levels[1].id);
  for (; i < 200; i++) frame(i * 1000 / 60);
  assert.ok(strokes.some(([x, y, radius]) => x === goal.x && y === goal.y && radius > goal.radius + 7));
  assert.equal(elements.get("#intro").hidden, false);
  assert.equal(elements.get("#finish-actions").hidden, false);
  assert.ok(storage.has("roll-best-time:first-tilt"));

  elements.get("#next-level").events.get("click")();
  assert.equal(storage.get("tiltball-last-level"), levels[1].id);
  const reopened = setupGame(storage);
  await import("../game.js?reopened");
  assert.match(reopened.elements.get("#level-name").textContent, /Round the Bend/);
  reopened.frame(0);
  assert.equal(reopened.elements.get("#timer").textContent, "0:00.00");

  const reopenedOptions = reopened.elements.get("#level-options").children;
  reopenedOptions[0].events.get("click")();
  reopened.windowEvents.get("keydown")({ key: "ArrowRight", preventDefault() {} });
  assert.equal(storage.get("tiltball-last-level"), levels[0].id);
  assert.equal(reopenedOptions[1].disabled, false);
});

test("saved personal bests unlock progress for existing players", async () => {
  const storage = new Map([[`roll-best-time:${levels[2].id}`, "1200"]]);
  const { elements } = setupGame(storage);
  await import("../game.js?legacy");
  const options = elements.get("#level-options").children;
  assert.deepEqual(options.map(option => option.disabled), levels.map((_, index) => index > 3));
  assert.equal(elements.get("#level-name").textContent, `4 · ${levels[3].name}`);
  assert.equal(storage.get("tiltball-unlocked-level"), levels[3].id);
});
