import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  canCommitCloseToStart,
  getDraftLoopClosureFromPath,
} from "./draftClose";
import { constrainOrthoOr45ToGrid, snapPointToGrid } from "./math";

describe("constrainOrthoOr45ToGrid", () => {
  it("keeps ortho endpoints on the grid", () => {
    const origin = snapPointToGrid({ x: 100, y: 200 }, 100);
    const next = constrainOrthoOr45ToGrid(origin, { x: 1234, y: 280 }, 100);
    assert.equal(next.y, origin.y);
    assert.equal(next.x % 100, 0);
  });

  it("keeps 45° endpoints on the grid with equal |dx|/|dy|", () => {
    const origin = { x: 0, y: 0 };
    const next = constrainOrthoOr45ToGrid(origin, { x: 1230, y: 1100 }, 100);
    assert.equal(Math.abs(next.x), Math.abs(next.y));
    assert.equal(next.x % 100, 0);
    assert.equal(next.y % 100, 0);
  });
});

describe("canCommitCloseToStart", () => {
  it("refuses an early Enter with a non-ortho/45 closing side", () => {
    const draft = [
      { x: 0, y: 0 },
      { x: 4000, y: 0 },
      { x: 2000, y: 3000 },
    ];
    assert.equal(canCommitCloseToStart(draft), false);
  });

  it("allows a clean rectangle close", () => {
    const draft = [
      { x: 0, y: 0 },
      { x: 4000, y: 0 },
      { x: 4000, y: 3000 },
      { x: 0, y: 3000 },
    ];
    assert.equal(canCommitCloseToStart(draft), true);
  });
});

describe("getDraftLoopClosureFromPath", () => {
  it("closes at a crossing and drops the stray prefix", () => {
    // Open run, then a rectangle that crosses back through the opener.
    const crossed = [
      { x: 0, y: 1000 },
      { x: 0, y: 0 },
      { x: 4000, y: 0 },
      { x: 4000, y: 3000 },
      { x: 0, y: 3000 },
      { x: 0, y: 500 }, // crosses first vertical segment (0,1000)-(0,0)
    ];
    const closure = getDraftLoopClosureFromPath(crossed);
    assert.ok(closure);
    assert.equal(closure!.discardedPrefix.length, 1);
    assert.deepEqual(closure!.discardedPrefix[0], { x: 0, y: 1000 });
    // Endpoint lands on the opener, so the loop keeps that cut point as a vertex.
    assert.equal(closure!.committedLoop.length, 5);
    assert.deepEqual(closure!.committedLoop[0], { x: 0, y: 500 });
  });

  it("closes when revisiting the start vertex after a valid loop", () => {
    const path = [
      { x: 0, y: 0 },
      { x: 4000, y: 0 },
      { x: 4000, y: 3000 },
      { x: 0, y: 3000 },
      { x: 0, y: 0 },
    ];
    const closure = getDraftLoopClosureFromPath(path);
    assert.ok(closure);
    assert.equal(closure!.committedLoop.length, 4);
  });
});
