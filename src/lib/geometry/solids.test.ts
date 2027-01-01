import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { METRIC_DEFAULTS } from "./defaults";
import { distance, polygonArea } from "./math";
import {
  assertOrthogonalOr45,
  roomSolidFromClearPolygon,
  wallGraphFromClearPolygon,
  wallSolidsFromClosedLoop,
} from "./solids";

describe("roomSolidFromClearPolygon", () => {
  it("builds four mitred external walls for a clear rectangle", () => {
    const clear = {
      points: [
        { x: 0, y: 0 },
        { x: 4000, y: 0 },
        { x: 4000, y: 3000 },
        { x: 0, y: 3000 },
      ],
    };

    const solid = roomSolidFromClearPolygon(
      clear,
      METRIC_DEFAULTS.externalWallThicknessMm
    );

    assert.equal(solid.walls.length, 4);
    assert.ok(polygonArea(solid.clearPolygon) > 0);

    // Outer extent should grow by full thickness on each side.
    const xs = solid.walls.flatMap((w) => w.polygon.map((p) => p.x));
    const ys = solid.walls.flatMap((w) => w.polygon.map((p) => p.y));
    assert.ok(Math.min(...xs) < -299);
    assert.ok(Math.max(...xs) > 4299);
    assert.ok(Math.min(...ys) < -299);
    assert.ok(Math.max(...ys) > 3299);

    for (const wall of solid.walls) {
      assert.equal(wall.polygon.length, 4);
      assert.ok(Math.abs(polygonArea(wall.polygon)) > 0);
    }
  });

  it("keeps clean L-shape junctions without NaNs", () => {
    const clear = {
      points: [
        { x: 0, y: 0 },
        { x: 5000, y: 0 },
        { x: 5000, y: 2000 },
        { x: 2000, y: 2000 },
        { x: 2000, y: 4000 },
        { x: 0, y: 4000 },
      ],
    };

    assertOrthogonalOr45(clear.points);
    const solid = roomSolidFromClearPolygon(clear, 300);
    assert.equal(solid.walls.length, 6);

    for (const wall of solid.walls) {
      for (const p of wall.polygon) {
        assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y));
      }
    }
  });
});

describe("wall graph round-trip", () => {
  it("builds centre-line nodes and regenerates solids", () => {
    const clear = {
      points: [
        { x: 0, y: 0 },
        { x: 4000, y: 0 },
        { x: 4000, y: 3000 },
        { x: 0, y: 3000 },
      ],
    };

    const graph = wallGraphFromClearPolygon(clear, 300);
    assert.equal(graph.nodes.length, 4);
    assert.equal(graph.walls.length, 4);

    // Centre lines sit ~150 mm outside the clear rectangle.
    assert.ok(graph.nodes.every((n) => n.xMm === -150 || n.xMm === 4150));
    assert.ok(graph.nodes.every((n) => n.yMm === -150 || n.yMm === 3150));

    const solids = wallSolidsFromClosedLoop(graph.nodes, graph.walls);
    assert.equal(solids.length, 4);

    for (const wall of solids) {
      // Rough wall length along centre should stay near 4000 or 3000 (+ mitre growth).
      const [a, b] = wall.polygon;
      assert.ok(distance(a, b) > 2500);
    }
  });
});
