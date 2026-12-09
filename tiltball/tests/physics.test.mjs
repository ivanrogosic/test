import test from "node:test";
import assert from "node:assert/strict";
import { levels } from "../levels.js";
import { Maze, step } from "../physics.js";

test("the ball stays above First Roll's joined wall until the open edge", () => {
  const maze = new Maze(levels.find(level => level.id === "first-roll"));
  Object.assign(maze.ball, { x: 398, y: 481 });
  for (let i = 0; i < 240; i++) {
    const fall = maze.advance({ x: 0.5, y: 0.25 }, step);
    assert.ok(maze.ball.x <= 398 + 1e-8);
    if (fall) {
      assert.ok(maze.ball.y > maze.level.height);
      return;
    }
  }
  assert.fail("Expected an edge fall");
});

test("a powered bumper cannot push the ball into a solid wall in a tight gap", () => {
  const lab = levels.find(level => level.id === "test-lab");
  const maze = new Maze({ ...lab, bumpers: [{ ...lab.bumpers[2], x: 776 }] });
  Object.assign(maze.ball, { x: 810, y: 125, vy: 130 });
  for (let i = 0; i < 30; i++) {
    maze.advance({ x: 0.5, y: 0.5 }, step);
    assert.ok(maze.ball.x <= 810 + 1e-8);
  }
});
