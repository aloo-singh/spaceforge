import { distance, EPSILON_MM, pointsEqual } from "./math";
import type { PointMm } from "./types";
import { isOrthogonalOr45Edge, ringSelfIntersects, validateClearPolygon } from "./validate";

export type DraftLoopClosure = {
  committedLoop: PointMm[];
  discardedPrefix: PointMm[];
};

const MIN_EDGE_MM = 200;

function supportedDirection(
  start: PointMm,
  end: PointMm
): "horizontal" | "vertical" | "diagonal-positive" | "diagonal-negative" | null {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  if (Math.abs(dx) < EPSILON_MM && Math.abs(dy) < EPSILON_MM) return null;
  if (Math.abs(dy) < EPSILON_MM) return "horizontal";
  if (Math.abs(dx) < EPSILON_MM) return "vertical";
  if (Math.abs(Math.abs(dx) - Math.abs(dy)) > 1e-3) return null;
  return dx * dy > 0 ? "diagonal-positive" : "diagonal-negative";
}

function isPointOnSupportedSegment(point: PointMm, start: PointMm, end: PointMm): boolean {
  if (!supportedDirection(start, end)) return false;
  const cross =
    (point.y - start.y) * (end.x - start.x) - (point.x - start.x) * (end.y - start.y);
  if (Math.abs(cross) > 1e-3) return false;
  return (
    point.x >= Math.min(start.x, end.x) - 1e-3 &&
    point.x <= Math.max(start.x, end.x) + 1e-3 &&
    point.y >= Math.min(start.y, end.y) - 1e-3 &&
    point.y <= Math.max(start.y, end.y) + 1e-3
  );
}

function isPointStrictlyInsideSegment(point: PointMm, start: PointMm, end: PointMm): boolean {
  if (!isPointOnSupportedSegment(point, start, end)) return false;
  return !pointsEqual(point, start, 1e-3) && !pointsEqual(point, end, 1e-3);
}

function strictSegmentIntersection(
  aStart: PointMm,
  aEnd: PointMm,
  bStart: PointMm,
  bEnd: PointMm
): PointMm | null {
  const aDir = supportedDirection(aStart, aEnd);
  const bDir = supportedDirection(bStart, bEnd);
  if (!aDir || !bDir || aDir === bDir) return null;

  const aDx = aEnd.x - aStart.x;
  const aDy = aEnd.y - aStart.y;
  const bDx = bEnd.x - bStart.x;
  const bDy = bEnd.y - bStart.y;
  const denominator = aDx * bDy - aDy * bDx;
  if (Math.abs(denominator) < EPSILON_MM) return null;

  const tNumerator = (bStart.x - aStart.x) * bDy - (bStart.y - aStart.y) * bDx;
  const hit = {
    x: aStart.x + (tNumerator * aDx) / denominator,
    y: aStart.y + (tNumerator * aDy) / denominator,
  };

  if (
    !Number.isFinite(hit.x) ||
    !Number.isFinite(hit.y) ||
    !isPointStrictlyInsideSegment(hit, aStart, aEnd) ||
    !isPointStrictlyInsideSegment(hit, bStart, bEnd)
  ) {
    return null;
  }

  return hit;
}

function isValidLoop(points: PointMm[]): boolean {
  if (points.length < 3) return false;
  for (let i = 0; i < points.length; i += 1) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    if (distance(a, b) < MIN_EDGE_MM) return false;
    if (!isOrthogonalOr45Edge(a, b)) return false;
  }
  if (ringSelfIntersects(points)) return false;
  return validateClearPolygon(points).ok;
}

/**
 * When the draft path revisits a vertex, lands on an earlier segment, or
 * crosses an earlier edge — close the loop there and drop the stray prefix.
 * Mirrors classic editor behaviour (v0.81).
 */
export function getDraftLoopClosureFromPath(path: PointMm[]): DraftLoopClosure | null {
  if (path.length < 4) return null;

  const candidates = [
    vertexClosure(path),
    endpointOnSegmentClosure(path),
    segmentIntersectionClosure(path),
  ].filter((c): c is DraftLoopClosure => c !== null);

  const distinct = new Map<string, DraftLoopClosure>();
  for (const candidate of candidates) {
    const key = candidate.committedLoop.map((p) => `${p.x}:${p.y}`).join("|");
    distinct.set(key, candidate);
  }
  if (distinct.size !== 1) return null;
  return [...distinct.values()][0];
}

function vertexClosure(path: PointMm[]): DraftLoopClosure | null {
  const end = path[path.length - 1];
  const matches: number[] = [];
  for (let i = 0; i < path.length - 1; i += 1) {
    if (!pointsEqual(path[i], end, 1e-3)) continue;
    const loop = path.slice(i, -1);
    if (!isValidLoop(loop)) continue;
    matches.push(i);
    if (matches.length > 1) return null;
  }
  const start = matches[0];
  if (start === undefined) return null;
  return {
    committedLoop: path.slice(start, -1),
    discardedPrefix: path.slice(0, start),
  };
}

function endpointOnSegmentClosure(path: PointMm[]): DraftLoopClosure | null {
  const end = path[path.length - 1];
  const terminalStart = path.length - 2;
  const matches: DraftLoopClosure[] = [];

  for (let i = 0; i < terminalStart - 1; i += 1) {
    const segStart = path[i];
    const segEnd = path[i + 1];
    if (!isPointStrictlyInsideSegment(end, segStart, segEnd)) continue;
    const loop = [end, ...path.slice(i + 1, -1)];
    if (!isValidLoop(loop)) continue;
    matches.push({
      committedLoop: loop,
      discardedPrefix: path.slice(0, i + 1),
    });
    if (matches.length > 1) return null;
  }

  return matches[0] ?? null;
}

function segmentIntersectionClosure(path: PointMm[]): DraftLoopClosure | null {
  const terminalStart = path.length - 2;
  const a = path[terminalStart];
  const b = path[terminalStart + 1];
  const matches: DraftLoopClosure[] = [];

  for (let i = 0; i < terminalStart - 1; i += 1) {
    const hit = strictSegmentIntersection(path[i], path[i + 1], a, b);
    if (!hit) continue;
    const loop = [hit, ...path.slice(i + 1, -1)];
    if (!isValidLoop(loop)) continue;
    matches.push({
      committedLoop: loop,
      discardedPrefix: path.slice(0, i + 1),
    });
    if (matches.length > 1) return null;
  }

  return matches[0] ?? null;
}

/** True when Enter / click-near-start may close without inventing a wild edge. */
export function canCommitCloseToStart(draft: PointMm[]): boolean {
  if (draft.length < 3) return false;
  const start = draft[0];
  const last = draft[draft.length - 1];
  if (distance(last, start) < MIN_EDGE_MM) return false;
  if (!isOrthogonalOr45Edge(last, start)) return false;
  return validateClearPolygon(draft).ok;
}

export function closeRefusalMessage(draft: PointMm[]): string {
  if (draft.length < 3) {
    return "Add a couple more corners first — then we can close the room.";
  }
  const start = draft[0];
  const last = draft[draft.length - 1];
  if (!isOrthogonalOr45Edge(last, start)) {
    return "That closing side is not a right angle or 45° yet. Nudge the last corner so it lines up, then close.";
  }
  if (distance(last, start) < MIN_EDGE_MM) {
    return "Almost — the last side is a bit short. Stretch it slightly, then close.";
  }
  const validated = validateClearPolygon(draft);
  if (!validated.ok) return validated.message;
  return "That shape is not ready to close yet. Keep the path simple, then try again.";
}
