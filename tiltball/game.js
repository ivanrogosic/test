import { levels } from "./levels.js";
import { Maze, step, clamp } from "./physics.js";
import { GameAudio } from "./audio.js";
import { createRenderer, margin, spawnDuration, impactGlowDuration } from "./render.js";

const audio = new GameAudio();
const main = document.querySelector("main");
const canvas = document.querySelector("#board");
const portrait = window.matchMedia("(orientation: portrait)");
const status = document.querySelector("#status");
const intro = document.querySelector("#intro");
const levelButton = document.querySelector("#level");
const levelName = document.querySelector("#level-name");
const levelsDialog = document.querySelector("#levels-dialog");
const levelOptions = document.querySelector("#level-options");
const bestLabel = document.querySelector("#best");
const prompt = document.querySelector("#prompt");
const timer = document.querySelector("#timer");
const runResult = document.querySelector("#run-result");
const enable = document.querySelector("#enable");
const finishActions = document.querySelector("#finish-actions");
const nextLevel = document.querySelector("#next-level");
const replay = document.querySelector("#replay");
const calibrate = document.querySelector("#calibrate");
const recenterDialog = document.querySelector("#recenter-dialog");
const trueLevelButton = document.querySelector("#true-level");
const reset = document.querySelector("#reset");
const sound = document.querySelector("#sound");
const soundPreference = "tiltball-sound";
try { audio.muted = localStorage.getItem(soundPreference) === "off"; } catch { /* Use the default. */ }
function updateSoundButton() {
  sound.title = audio.muted ? "Turn sound on" : "Mute sound";
  sound.setAttribute("aria-pressed", String(!audio.muted));
}
updateSoundButton();
sound.addEventListener("click", () => {
  audio.setMuted(!audio.muted);
  updateSoundButton();
  try { localStorage.setItem(soundPreference, audio.muted ? "off" : "on"); } catch { /* Keep the current setting. */ }
});
const arrows = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"]);
const keys = new Set();
const bestTimes = new Map();
const lastLevelKey = "tiltball-last-level";
const unlockedLevelKey = "tiltball-unlocked-level";
let unlockedIndex = 0;
let levelIndex = 0;
let spawnRemaining = 0;
let attemptStarted = null;
let attemptEnded = null;
let pausedAt = null;

function openPausedDialog(dialog) {
  dialog.showModal();
  pausedAt = performance.now();
  keys.clear();
}

function resumeFromDialog() {
  if (pausedAt !== null && attemptStarted !== null && attemptEnded === null) {
    attemptStarted += performance.now() - Math.max(pausedAt, attemptStarted);
  }
  pausedAt = null;
}

levelButton.addEventListener("click", () => {
  updateLevelOptions();
  openPausedDialog(levelsDialog);
  levelOptions.children[levelIndex].focus();
});
levelsDialog.addEventListener("close", resumeFromDialog);

function formatTime(centiseconds) {
  const minutes = Math.floor(centiseconds / 6000);
  const seconds = String(Math.floor(centiseconds / 100) % 60).padStart(2, "0");
  return minutes + ":" + seconds + "." + String(centiseconds % 100).padStart(2, "0");
}

function elapsedTime(now = performance.now()) {
  if (attemptStarted === null) return 0;
  return Math.max(0, Math.round(((attemptEnded ?? pausedAt ?? now) - attemptStarted) / 10));
}

function updateTimer() {
  const value = formatTime(elapsedTime());
  if (timer.textContent !== value) timer.textContent = value;
}

function readBest(key) {
  let previousBest = bestTimes.get(key);
  if (previousBest === undefined) {
    try {
      const saved = localStorage.getItem(key);
      const value = Number(saved);
      if (saved !== null && Number.isSafeInteger(value) && value >= 0) previousBest = value;
    } catch { /* The in-memory record still works if browser storage is unavailable. */ }
  }
  return previousBest;
}

function updateBest(best) {
  bestLabel.textContent = "Best " + (best === undefined ? "—" : formatTime(best));
}

function scoreRun(time) {
  const key = "roll-best-time:" + maze.level.id;
  const previousBest = readBest(key);
  const record = previousBest !== undefined && time < previousBest;
  const best = previousBest === undefined ? time : Math.min(previousBest, time);
  bestTimes.set(key, best);
  if (previousBest === undefined || record) {
    try { localStorage.setItem(key, String(best)); } catch { /* Keep the in-memory result. */ }
  }
  updateBest(best);
  return { time, best, record, previousBest };
}
let maze;
let wallPaths;
const impactGlows = new Map();
const { buildWallPaths, draw } = createRenderer(canvas, portrait, impactGlows);
let mode = "idle";
let falling;
let rawTilt;
const neutralKey = "tiltball-neutral-v1";
const tiltDeadZone = 0.015;
const trueLevel = { x: 0, y: 0 };
let neutral = loadNeutral();

function loadNeutral() {
  try {
    const saved = JSON.parse(localStorage.getItem(neutralKey));
    if (Number.isFinite(saved?.x) && Number.isFinite(saved?.y) &&
        Math.hypot(saved.x, saved.y) <= 1.000001) return saved;
  } catch { /* Default to true level when storage is unavailable or invalid. */ }
  return trueLevel;
}
let screenAngle;
let sensorTimer;

function savedLevelIndex(key) {
  try {
    const id = localStorage.getItem(key);
    return levels.findIndex(level => level.id === id);
  } catch {
    return -1;
  }
}

function rememberLevel(key, index) {
  try { localStorage.setItem(key, levels[index].id); } catch { /* Keep progress for this visit. */ }
}

function restoreProgress() {
  unlockedIndex = Math.max(0, savedLevelIndex(unlockedLevelKey));
  levels.forEach(({ id }, index) => {
    if (readBest("roll-best-time:" + id) !== undefined) {
      unlockedIndex = Math.max(unlockedIndex, Math.min(index + 1, levels.length - 1));
    }
  });
  rememberLevel(unlockedLevelKey, unlockedIndex);
  const lastIndex = savedLevelIndex(lastLevelKey);
  return lastIndex >= 0 && lastIndex <= unlockedIndex ? lastIndex : unlockedIndex;
}

function updateLevelOptions() {
  levelCards.forEach(({ button, detail, current }, index) => {
    const locked = index > unlockedIndex;
    const active = index === levelIndex;
    const best = locked ? undefined : readBest("roll-best-time:" + levels[index].id);
    button.disabled = locked;
    button.setAttribute("aria-current", String(active));
    current.hidden = !active;
    detail.textContent = locked ? `🔒 Complete ${levels[index - 1].name} to unlock`
      : best === undefined ? "Ready to play" : "Best " + formatTime(best);
  });
}

function unlockNextLevel() {
  const nextIndex = levelIndex + 1;
  if (nextIndex <= unlockedIndex || nextIndex >= levels.length) return;
  unlockedIndex = Math.max(nextIndex, savedLevelIndex(unlockedLevelKey));
  rememberLevel(unlockedLevelKey, unlockedIndex);
  updateLevelOptions();
}

function loadLevel(index) {
  levelIndex = index;
  maze = new Maze(levels[index]);
  wallPaths = buildWallPaths(maze.level.walls);
  impactGlows.clear();
  const { name } = maze.level;
  updateLevelOptions();
  levelName.textContent = levels.length > 1 ? `${index + 1} · ${name}` : name;
  updateBest(readBest("roll-best-time:" + maze.level.id));
  canvas.setAttribute("aria-label", name + " maze with a frosted ceramic ball, dark traps and a mint goal");
  fitBoard();
  falling = null;
}

function fitBoard() {
  const { width, height } = maze.level;
  const displayWidth = (portrait.matches ? height : width) + 2 * margin;
  const displayHeight = (portrait.matches ? width : height) + 2 * margin;
  canvas.style.aspectRatio = `${displayWidth} / ${displayHeight}`;
  main.style.setProperty("--board-ratio", displayWidth / displayHeight);
  resize();
}

function resize() {
  const bounds = canvas.getBoundingClientRect();
  const width = Math.round(bounds.width * devicePixelRatio);
  const height = Math.round(bounds.height * devicePixelRatio);
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
}

function start(modeName) {
  mode = modeName;
  rememberLevel(lastLevelKey, levelIndex);
  spawnRemaining = spawnDuration;
  attemptStarted = null;
  attemptEnded = null;
  updateTimer();
  intro.classList.remove("is-finish", "is-record");
  runResult.hidden = true;
  finishActions.hidden = true;
  falling = null;
  maze.reset();
  impactGlows.clear();
  intro.hidden = true;
  reset.disabled = false;
  calibrate.disabled = mode !== "tilt";
  status.textContent = mode === "tilt" ? "Tilt toward the mint-ringed hole." : "Use the arrow keys to roll.";
}

function readOrientation(event) {
  if (!Number.isFinite(event.beta) || !Number.isFinite(event.gamma)) return;
  const beta = event.beta * Math.PI / 180;
  const gamma = event.gamma * Math.PI / 180;
  // iPad motion axes use a portrait reference. Safari's legacy window angle
  // uses that reference and is stable across Screen Orientation API sign changes.
  const legacy = window.orientation;
  const screen = window.screen.orientation?.angle;
  const angle = Number.isFinite(legacy) ? legacy : (screen ?? 0);
  rawTilt = { x: Math.cos(beta) * Math.sin(gamma), y: Math.sin(beta) };
  if (angle !== screenAngle) {
    screenAngle = angle;
    if (mode === "tilt") maze.ball.vx = maze.ball.vy = 0;
  }
  if (mode === "waiting") {
    clearTimeout(sensorTimer);
    enable.disabled = false;
    start("tilt");
  }
}

function getTilt() {
  if (mode === "keyboard") {
    return {
      x: (Number(keys.has("ArrowRight")) - Number(keys.has("ArrowLeft"))) * 0.55,
      y: (Number(keys.has("ArrowDown")) - Number(keys.has("ArrowUp"))) * 0.55
    };
  }
  const angle = screenAngle * Math.PI / 180;
  const dx = rawTilt.x - neutral.x;
  const dy = rawTilt.y - neutral.y;
  const magnitude = Math.hypot(dx, dy);
  const scale = magnitude <= tiltDeadZone ? 0 : (magnitude - tiltDeadZone) / magnitude;
  return {
    x: clamp((dx * Math.cos(angle) + dy * Math.sin(angle)) * scale, -0.85, 0.85),
    y: clamp((-dx * Math.sin(angle) + dy * Math.cos(angle)) * scale, -0.85, 0.85)
  };
}

function motionUnavailable(message) {
  mode = "idle";
  window.removeEventListener("deviceorientation", readOrientation);
  enable.disabled = false;
  prompt.textContent = message;
}

enable.addEventListener("click", async () => {
  audio.enable();
  enable.disabled = true;
  mode = "waiting";
  try {
    const sensor = window.DeviceOrientationEvent;
    if (!window.isSecureContext || !sensor) {
      motionUnavailable("Tilt needs an HTTPS page and a motion sensor. Arrow keys also work.");
      return;
    }
    if (typeof sensor.requestPermission === "function" && await sensor.requestPermission() !== "granted") {
      motionUnavailable("Motion access was denied. Allow it in Safari or use the arrow keys.");
      return;
    }
    prompt.textContent = "Waiting for motion…";
    window.addEventListener("deviceorientation", readOrientation);
    sensorTimer = setTimeout(() => {
      motionUnavailable("No motion signal received. Try enabling tilt again or use the arrow keys.");
    }, 2500);
  } catch {
    motionUnavailable("Safari couldn’t enable motion. Try again or use the arrow keys.");
  }
});

calibrate.addEventListener("click", () => {
  recenterDialog.returnValue = "";
  trueLevelButton.hidden = neutral === trueLevel;
  openPausedDialog(recenterDialog);
});
recenterDialog.addEventListener("close", () => {
  if (recenterDialog.returnValue === "recenter" && rawTilt) {
    neutral = rawTilt;
    try { localStorage.setItem(neutralKey, JSON.stringify(neutral)); } catch { /* Keep it for this visit. */ }
    maze.ball.vx = maze.ball.vy = 0;
    status.textContent = "Tilt recentered.";
  } else if (recenterDialog.returnValue === "true-level") {
    neutral = trueLevel;
    try { localStorage.removeItem(neutralKey); } catch { /* Reset for this visit. */ }
    maze.ball.vx = maze.ball.vy = 0;
    status.textContent = "Using true level.";
  }
  resumeFromDialog();
});
reset.addEventListener("click", () => {
  audio.enable();
  start(mode);
});
replay.addEventListener("click", () => {
  audio.enable();
  start(mode);
});
nextLevel.addEventListener("click", () => {
  if (levelIndex + 1 > unlockedIndex) return;
  audio.enable();
  loadLevel(levelIndex + 1);
  start(mode);
});
window.addEventListener("keydown", event => {
  if (!arrows.has(event.key) || event.altKey || event.metaKey || event.ctrlKey || mode === "waiting" || pausedAt !== null) return;
  event.preventDefault();
  if (mode === "idle") {
    audio.enable();
    start("keyboard");
  }
  keys.add(event.key);
});
window.addEventListener("keyup", event => keys.delete(event.key));
window.addEventListener("blur", () => keys.clear());

function showResult({ time, best, record, previousBest }) {
  intro.classList.add("is-finish");
  intro.classList.toggle("is-record", record);
  prompt.textContent = record ? "New personal best!" : previousBest === undefined ? "Personal best set!" : "Maze cleared!";
  runResult.textContent = formatTime(time) + "\nBest " + formatTime(best)
    + (record ? " · " + ((previousBest - time) / 100).toFixed(2) + " s faster" : "");
  runResult.hidden = false;
  intro.hidden = false;
  enable.hidden = true;
  nextLevel.hidden = levelIndex + 1 >= levels.length;
  finishActions.hidden = false;
  status.textContent = prompt.textContent + " Time " + formatTime(time) + ".";
  (nextLevel.hidden ? replay : nextLevel).focus();
}

function simulate(dt) {
  for (const [obstacle, remaining] of impactGlows) {
    if (remaining > dt) impactGlows.set(obstacle, remaining - dt);
    else impactGlows.delete(obstacle);
  }
  if (falling) {
    falling.elapsed += dt;
    if (falling.elapsed < (falling.goal ? 0.8 : 0.4)) return;
    if (!falling.goal) {
      start(mode);
      status.textContent = "Back at the start. Try again.";
    } else {
      showResult(falling.score);
    }
    return;
  }
  if (spawnRemaining > 0) {
    spawnRemaining -= dt;
    if (spawnRemaining > 1e-9) return;
    spawnRemaining = 0;
    attemptStarted = performance.now();
  }
  const tilt = getTilt();
  // The canvas turns clockwise in portrait. Apply its inverse to screen input.
  const boardTilt = portrait.matches ? { x: tilt.y, y: -tilt.x } : tilt;
  const result = maze.advance(boardTilt, dt);
  if (maze.springHit) impactGlows.set(maze.springHit, impactGlowDuration);
  if (maze.bumperHit) impactGlows.set(maze.bumperHit, impactGlowDuration);
  if (result) {
    attemptEnded = performance.now();
    const score = result.goal ? scoreRun(elapsedTime()) : null;
    falling = { ...result, elapsed: 0, score };
    if (result.goal) {
      reset.disabled = true;
      unlockNextLevel();
    }
    audio.finish({ ...result, record: score?.record });
  } else {
    audio.hit(maze.impact, maze.impactKind);
  }
}

let previousFrame;
let remaining = 0;
function frame(time) {
  const elapsed = previousFrame === undefined ? 0 : (time - previousFrame) / 1000;
  previousFrame = time;
  remaining += Math.min(elapsed, 0.05);
  while (remaining >= step) {
    if (intro.hidden && pausedAt === null) simulate(step);
    remaining -= step;
  }
  updateTimer();
  draw(maze, falling, spawnRemaining, wallPaths);
  requestAnimationFrame(frame);
}

const levelCards = levels.map((level, index) => {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "level-card";

  const preview = document.createElement("canvas");
  const width = level.width + 2 * margin;
  const height = level.height + 2 * margin;
  preview.width = 360;
  preview.height = Math.round(preview.width * height / width);
  preview.setAttribute("aria-hidden", "true");
  const renderer = createRenderer(preview, { matches: false }, new Map());
  renderer.draw(new Maze(level), null, 0, renderer.buildWallPaths(level.walls));

  const copy = document.createElement("span");
  copy.className = "level-copy";
  const name = document.createElement("strong");
  name.className = "level-title";
  name.textContent = `${index + 1} · ${level.name}`;
  const detail = document.createElement("span");
  detail.className = "level-detail";
  const current = document.createElement("span");
  current.className = "level-current";
  current.textContent = "Current level";
  copy.append(name, current, detail);
  button.append(preview, copy);

  button.addEventListener("click", () => {
    if (index > unlockedIndex) return;
    if (index !== levelIndex) {
      loadLevel(index);
      if (mode === "tilt" || mode === "keyboard") start(mode);
    }
    levelsDialog.close();
  });
  levelOptions.append(button);
  return { button, detail, current };
});
loadLevel(restoreProgress());
portrait.addEventListener("change", fitBoard);
new ResizeObserver(resize).observe(canvas);
requestAnimationFrame(frame);
