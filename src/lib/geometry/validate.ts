import {
  almostEqual,
  cross,
  distance,
  ensureCcw,
  EPSILON_MM,
  polygonArea,
  removeDuplicateRingPoints,
  sub,
} from "./math";
import type { PointMm } from "./types";

export type ValidationResult =
  | { ok: true; points: PointMm[] }
  | { ok: false; message: string };

const MIN_EDGE_MM = 200;
const MIN_AREA_MM2 = 200 * 200;

export function isOrthogonalOr45Edge(a: PointMm, b: PointMm, eps = 1e-3): boolean {
  const d = sub(b, a);
  const len = distance(a, b);
  if (len < EPSILON_MM) return false;
  const ax = Math.abs(d.x);
  const ay = Math.abs(d.y);
  return almostEqual(ax, 0, eps) || almostEqual(ay, 0, eps) || almostEqual(ax, ay, eps);
}

export function canCloseToStart(draft: PointMm[], start: PointMm): boolean {
  if (draft.length < 3) return false;
  const last = draft[draft.length - 1];
  if (distance(last, start) < MIN_EDGE_MM) return false;
  return isOrthogonalOr45Edge(last, start);
}

function segmentsIntersectProper(
  a1: PointMm,
  a2: PointMm,
  b1: PointMm,
  b2: PointMm
): boolean {
  const d1 = sub(a2, a1);
  const d2 = sub(b2, b1);
  const den = cross(d1, d2);
  if (Math.abs(den) < EPSILON_MM) return false;

  const b1a1 = sub(b1, a1);
  const t = cross(b1a1, d2) / den;
  const u = cross(b1a1, d1) / den;
  // Proper intersection — ignore endpoint touches.
  return t > 1e-6 && t < 1 - 1e-6 && u > 1e-6 && u < 1 - 1e-6;
}

export function ringSelfIntersects(points: PointMm[]): boolean {
  const n = points.length;
  for (let i = 0; i < n; i += 1) {
    const a1 = points[i];
    const a2 = points[(i + 1) % n];
    for (let j = i + 1; j < n; j += 1) {
      if (Math.abs(i - j) <= 1) continue;
      if (i === 0 && j === n - 1) continue;
      const b1 = points[j];
      const b2 = points[(j + 1) % n];
      if (segmentsIntersectProper(a1, a2, b1, b2)) return true;
    }
  }
  return false;
}

/** Point-in-polygon (ray cast). Boundary counts as outside for overlap checks. */
export function pointInPolygon(point: PointMm, ring: PointMm[]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const pi = ring[i];
    const pj = ring[j];
    const intersect =
      pi.y > point.y !== pj.y > point.y &&
      point.x < ((pj.x - pi.x) * (point.y - pi.y)) / (pj.y - pi.y + EPSILON_MM) + pi.x;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function polygonsOverlap(a: PointMm[], b: PointMm[]): boolean {
  const aa = ensureCcw(a);
  const bb = ensureCcw(b);
  for (const p of aa) {
    if (pointInPolygon(p, bb)) return true;
  }
  for (const p of bb) {
    if (pointInPolygon(p, aa)) return true;
  }
  const n = aa.length;
  const m = bb.length;
  for (let i = 0; i < n; i += 1) {
    const a1 = aa[i];
    const a2 = aa[(i + 1) % n];
    for (let j = 0; j < m; j += 1) {
      const b1 = bb[j];
      const b2 = bb[(j + 1) % m];
      if (segmentsIntersectProper(a1, a2, b1, b2)) return true;
    }
  }
  return false;
}

/**
 * Validate a closed clear polygon for Milestone 1 drawing.
 * Friendly Rory-style messages on failure.
 */
export function validateClearPolygon(points: PointMm[]): ValidationResult {
  const ring = ensureCcw(removeDuplicateRingPoints(points));

  if (ring.length < 3) {
    return {
      ok: false,
      message: "A room needs at least three corners — add another point, then close it.",
    };
  }

  for (let i = 0; i < ring.length; i += 1) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    const len = distance(a, b);
    if (len < MIN_EDGE_MM) {
      return {
        ok: false,
        message: "That edge is a bit too short to make a solid wall. Stretch it a touch, then try again.",
      };
    }
    if (!isOrthogonalOr45Edge(a, b)) {
      return {
        ok: false,
        message:
          "For now, walls like right angles and 45° best. Nudge the last corner so the closing side lines up, then close.",
      };
    }
  }

  const area = Math.abs(polygonArea(ring));
  if (area < MIN_AREA_MM2) {
    return {
      ok: false,
      message: "That shape is too small to feel like a room yet. Give it a little more space.",
    };
  }

  if (ringSelfIntersects(ring)) {
    return {
      ok: false,
      message: "That outline crosses itself. Keep the path simple — like tracing a floor — then close it.",
    };
  }

  return { ok: true, points: ring };
}
