import {
  add,
  almostEqual,
  distance,
  ensureCcw,
  EPSILON_MM,
  leftNormal,
  lineIntersection,
  normalize,
  polygonArea,
  removeDuplicateRingPoints,
  scale,
  sub,
} from "./math";
import type {
  ClearPolygon,
  GeometryNode,
  GeometryWall,
  PointMm,
  RoomSolid,
  WallSolid,
} from "./types";

const MITRE_LIMIT_FACTOR = 2;

type EdgeFrame = {
  start: PointMm;
  end: PointMm;
  dir: PointMm;
  /** Outward unit normal for a CCW clear ring (interior left → outward right). */
  outward: PointMm;
};

type LoopEdge = EdgeFrame & {
  thicknessMm: number;
  wallId: string;
};

function buildEdgeFrames(ring: PointMm[]): EdgeFrame[] {
  const frames: EdgeFrame[] = [];
  for (let i = 0; i < ring.length; i += 1) {
    const start = ring[i];
    const end = ring[(i + 1) % ring.length];
    const dir = normalize(sub(end, start));
    if (distance(start, end) < EPSILON_MM) {
      throw new Error("Degenerate clear polygon edge");
    }
    // CCW: left normal points inward; outward is opposite.
    const inward = leftNormal(dir);
    const outward = scale(inward, -1);
    frames.push({ start, end, dir, outward });
  }
  return frames;
}

/**
 * Offset a segment along its outward normal by `distanceMm`.
 * Returns a parallel infinite-line representation (point + direction).
 */
function outwardOffsetLine(edge: EdgeFrame, distanceMm: number): { point: PointMm; dir: PointMm } {
  return {
    point: add(edge.start, scale(edge.outward, distanceMm)),
    dir: edge.dir,
  };
}

function mitrePoint(
  prev: EdgeFrame,
  curr: EdgeFrame,
  offsetMm: number
): PointMm {
  const lineA = outwardOffsetLine(prev, offsetMm);
  const lineB = outwardOffsetLine(curr, offsetMm);
  const hit = lineIntersection(lineA.point, lineA.dir, lineB.point, lineB.dir);

  const joint = curr.start;
  const maxMitre = Math.abs(offsetMm) * MITRE_LIMIT_FACTOR + EPSILON_MM;

  if (hit && distance(hit, joint) <= maxMitre) {
    return hit;
  }

  // Bevel fallback: average the two naive offset corners.
  const a = add(joint, scale(prev.outward, offsetMm));
  const b = add(joint, scale(curr.outward, offsetMm));
  return scale(add(a, b), 0.5);
}

/**
 * Build finished wall solids from a clear (inner) closed polygon.
 * All edges are treated as external with the given thickness.
 * Centre-line walls sit halfway between clear face and outer face.
 */
export function roomSolidFromClearPolygon(
  clear: ClearPolygon,
  thicknessMm: number,
  wallIdPrefix = "wall"
): RoomSolid {
  if (!(thicknessMm > 0)) {
    throw new Error("thicknessMm must be positive");
  }

  const ring = ensureCcw(removeDuplicateRingPoints(clear.points));
  if (ring.length < 3) {
    throw new Error("Clear polygon needs at least 3 points");
  }

  const frames = buildEdgeFrames(ring);
  const walls: WallSolid[] = [];

  for (let i = 0; i < frames.length; i += 1) {
    const prev = frames[(i - 1 + frames.length) % frames.length];
    const curr = frames[i];
    const next = frames[(i + 1) % frames.length];

    const innerStart = curr.start;
    const innerEnd = curr.end;
    const outerStart = mitrePoint(prev, curr, thicknessMm);
    const outerEnd = mitrePoint(curr, next, thicknessMm);

    // CCW wall polygon: walk along inner, then back along outer.
    const polygon: PointMm[] = [innerStart, innerEnd, outerEnd, outerStart];

    walls.push({
      wallId: `${wallIdPrefix}-${i + 1}`,
      polygon,
    });
  }

  return {
    clearPolygon: ring,
    walls,
  };
}

/**
 * Create centre-line nodes + walls from a clear polygon (all external).
 * Node positions are mid-thickness outward from clear vertices along the corner bisector
 * approximated by the midpoint between clear vertex and outer mitre average — for editing
 * we place nodes at intersections of centre-line offsets (thickness/2).
 */
export function wallGraphFromClearPolygon(
  clear: ClearPolygon,
  thicknessMm: number,
  ids?: { nodePrefix?: string; wallPrefix?: string }
): { nodes: GeometryNode[]; walls: GeometryWall[] } {
  const ring = ensureCcw(removeDuplicateRingPoints(clear.points));
  if (ring.length < 3) {
    throw new Error("Clear polygon needs at least 3 points");
  }

  const frames = buildEdgeFrames(ring);
  const half = thicknessMm / 2;
  const nodePrefix = ids?.nodePrefix ?? "node";
  const wallPrefix = ids?.wallPrefix ?? "wall";

  const centreNodes: PointMm[] = [];
  for (let i = 0; i < frames.length; i += 1) {
    const prev = frames[(i - 1 + frames.length) % frames.length];
    const curr = frames[i];
    centreNodes.push(mitrePoint(prev, curr, half));
  }

  const nodes: GeometryNode[] = centreNodes.map((p, index) => ({
    id: `${nodePrefix}-${index + 1}`,
    xMm: p.x,
    yMm: p.y,
  }));

  const walls: GeometryWall[] = nodes.map((node, index) => {
    const next = nodes[(index + 1) % nodes.length];
    return {
      id: `${wallPrefix}-${index + 1}`,
      startNodeId: node.id,
      endNodeId: next.id,
      thicknessMm,
      kind: "external",
    };
  });

  return { nodes, walls };
}

/**
 * Build wall solids from a closed centre-line loop (each node degree 2).
 * Suitable for the first checkpoint rooms.
 */
export function wallSolidsFromClosedLoop(
  nodes: GeometryNode[],
  walls: GeometryWall[]
): WallSolid[] {
  if (walls.length < 3) {
    throw new Error("Closed loop needs at least 3 walls");
  }

  const byId = new Map(nodes.map((n) => [n.id, n]));
  const ordered = orderClosedLoop(walls, byId);

  const raw: LoopEdge[] = ordered.map((wall) => {
    const startNode = byId.get(wall.startNodeId);
    const endNode = byId.get(wall.endNodeId);
    if (!startNode || !endNode) {
      throw new Error(`Missing node for wall ${wall.id}`);
    }
    const start = { x: startNode.xMm, y: startNode.yMm };
    const end = { x: endNode.xMm, y: endNode.yMm };
    const dir = normalize(sub(end, start));
    return {
      start,
      end,
      dir,
      outward: { x: 0, y: 0 },
      thicknessMm: wall.thicknessMm,
      wallId: wall.id,
    };
  });

  const flip = polygonArea(raw.map((f) => f.start)) < 0;

  const rich: LoopEdge[] = raw.map((frame) => {
    const dir = flip ? normalize(sub(frame.start, frame.end)) : frame.dir;
    const start = flip ? frame.end : frame.start;
    const end = flip ? frame.start : frame.end;
    const inward = leftNormal(dir);
    const outward = scale(inward, -1);
    return {
      start,
      end,
      dir,
      outward,
      thicknessMm: frame.thicknessMm,
      wallId: frame.wallId,
    };
  });

  const solids: WallSolid[] = [];
  for (let i = 0; i < rich.length; i += 1) {
    const prev = rich[(i - 1 + rich.length) % rich.length];
    const curr = rich[i];
    const next = rich[(i + 1) % rich.length];
    const half = curr.thicknessMm / 2;

    const outStart = mitrePoint(prev, curr, half);
    const outEnd = mitrePoint(curr, next, half);
    const inStart = mitrePoint(prev, curr, -half);
    const inEnd = mitrePoint(curr, next, -half);

    solids.push({
      wallId: curr.wallId,
      polygon: [inStart, inEnd, outEnd, outStart],
    });
  }

  return solids;
}

function orderClosedLoop(
  walls: GeometryWall[],
  nodes: Map<string, GeometryNode>
): GeometryWall[] {
  const remaining = new Map(walls.map((w) => [w.id, w]));
  const start = walls[0];
  const ordered: GeometryWall[] = [start];
  remaining.delete(start.id);

  let currentEnd = start.endNodeId;
  // If the first wall orientation fights the loop, we still walk by shared nodes.
  while (remaining.size > 0) {
    let next: GeometryWall | undefined;
    for (const wall of remaining.values()) {
      if (wall.startNodeId === currentEnd || wall.endNodeId === currentEnd) {
        next = wall;
        break;
      }
    }
    if (!next) {
      throw new Error("Wall set is not a single closed loop");
    }
    remaining.delete(next.id);
    if (next.startNodeId === currentEnd) {
      ordered.push(next);
      currentEnd = next.endNodeId;
    } else {
      ordered.push({
        ...next,
        startNodeId: next.endNodeId,
        endNodeId: next.startNodeId,
      });
      currentEnd = next.startNodeId;
    }
  }

  if (ordered[0].startNodeId !== currentEnd) {
    // Allow if we started mid-orientation; verify every node used exists.
    for (const wall of ordered) {
      if (!nodes.has(wall.startNodeId) || !nodes.has(wall.endNodeId)) {
        throw new Error("Ordered loop references unknown node");
      }
    }
  }

  return ordered;
}

export function assertOrthogonalOr45(points: PointMm[]): void {
  for (let i = 0; i < points.length; i += 1) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const d = sub(b, a);
    const len = distance(a, b);
    if (len < EPSILON_MM) continue;
    const ax = Math.abs(d.x);
    const ay = Math.abs(d.y);
    const ortho = almostEqual(ax, 0) || almostEqual(ay, 0);
    const diag = almostEqual(ax, ay);
    if (!ortho && !diag) {
      throw new Error("Edge is not orthogonal or 45°");
    }
  }
}
