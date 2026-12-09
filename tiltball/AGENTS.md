# Tiltball

## Scope

Develop the game in this directory. The active entry point is `tiltball/index.html`. Edit the legacy root `roll.html` only when a task explicitly targets that version.

## Where to make changes

- Put level geometry, obstacle settings, and stable level IDs in `levels.js`.
- Keep movement and collision detection in `physics.js`. Physics should run without a DOM, canvas, or audio context.
- Draw the maze, ball, and effects in `render.js`. A glow or expanding rim can extend beyond an obstacle while its collision radius stays fixed.
- Define sound cues in `audio.js`. Use `game.js` for input, calibration, run timing, saved scores, and transitions between game states.
- Use `index.html` and `style.css` for the interface and responsive layout.

## Player-facing behavior

Preserve existing level IDs and browser-storage keys when reorganizing code or renaming a level. Players rely on them for personal bests, sound preferences, and saved tilt calibration.

Portrait and landscape are two views of the same maze. Keep tilt and keyboard input aligned with the visible board in both orientations. The run timer starts when the ball is released from its spawn animation and stops when the ball enters the goal.

## Verification

Run the regression tests from the repository root:

```sh
node --test tiltball/tests/*.test.mjs
```

The suite covers joined walls, tight bumper gaps, and the spawn-to-results sequence. When reporting changes to tilt, touch controls, or layout, distinguish simulation and desktop-browser checks from physical-device playtests.
