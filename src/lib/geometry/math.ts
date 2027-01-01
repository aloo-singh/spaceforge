import type { PointMm } from "./types";

export const EPSILON_MM = 1e-6;

export function point(x: number, y: number): PointMm {
  return { x, y };
}

export function add(a: PointMm, b: PointMm): PointMm {
  return { x: a.x + b.x, y: a.y + b.y };
}

export function sub(a: PointMm, b: PointMm): PointMm {
  return { x: a.x - b.x, y: a.y - b.y };
}

export function scale(a: PointMm, s: number): PointMm {
  return { x: a.x * s, y: a.y * s };
}

export function dot(a: PointMm, b: PointMm): number {
  return a.x * b.x + a.y * b.y;
}

export function cross(a: PointMm, b: PointMm): number {
  return a.x * b.y - a.y * b.x;
}

export function length(a: PointMm): number {
  return Math.hypot(a.x, a.y);
}

export function distance(a: PointMm, b: PointMm): number {
  return length(sub(b, a));
}

export function normalize(a: PointMm): PointMm {
  const len = length(a);
  if (len < EPSILON_MM) return { x: 0, y: 0 };
  return scale(a, 1 / len);
}

/** Left-hand unit normal of direction (CCW interior when walking along dir). */
export function leftNormal(dir: PointMm): PointMm {
  return normalize({ x: -dir.y, y: dir.x });
}

export function rightNormal(dir: PointMm): PointMm {
  return normalize({ x: dir.y, y: -dir.x });
}

export function almostEqual(a: number, b: number, eps = EPSILON_MM): boolean {
  return Math.abs(a - b) <= eps;
}

export function pointsEqual(a: PointMm, b: PointMm, eps = EPSILON_MM): boolean {
  return almostEqual(a.x, b.x, eps) && almostEqual(a.y, b.y, eps);
}

/**
 * Intersection of two infinite lines p + t*dirA and q + u*dirB.
 * Returns null if parallel.
 */
export function lineIntersection(
  p: PointMm,
  dirA: PointMm,
  q: PointMm,
  dirB: PointMm
): PointMm | null {
  const den = cross(dirA, dirB);
  if (Math.abs(den) < EPSILON_MM) return null;
  const qp = sub(q, p);
  const t = cross(qp, dirB) / den;
  return add(p, scale(dirA, t));
}

export function polygonArea(points: PointMm[]): number {
  let sum = 0;
  for (let i = 0; i < points.length; i += 1) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    sum += a.x * b.y - b.x * a.y;
  }
  return sum / 2;
}

/** Ensure CCW winding (positive area in Y-up maths). */
export function ensureCcw(points: PointMm[]): PointMm[] {
  if (points.length < 3) return points.slice();
  return polygonArea(points) >= 0 ? points.slice() : points.slice().reverse();
}

export function removeDuplicateRingPoints(points: PointMm[]): PointMm[] {
  if (points.length === 0) return [];
  const cleaned: PointMm[] = [];
  for (const p of points) {
    if (cleaned.length === 0 || !pointsEqual(cleaned[cleaned.length - 1], p)) {
      cleaned.push(p);
    }
  }
  if (cleaned.length > 1 && pointsEqual(cleaned[0], cleaned[cleaned.length - 1])) {
    cleaned.pop();
  }
  return cleaned;
}

export function snapToGrid(value: number, gridMm: number): number {
  if (gridMm <= 0) return value;
  return Math.round(value / gridMm) * gridMm;
}

export function snapPointToGrid(p: PointMm, gridMm: number): PointMm {
  return {
    x: snapToGrid(p.x, gridMm),
    y: snapToGrid(p.y, gridMm),
  };
}

/** Constrain a point to orthogonal or 45° from an origin. */
export function constrainOrthoOr45(origin: PointMm, target: PointMm): PointMm {
  const d = sub(target, origin);
  if (length(d) < EPSILON_MM) return { ...origin };

  const angle = Math.atan2(d.y, d.x);
  const step = Math.PI / 4;
  const snapped = Math.round(angle / step) * step;
  const len = length(d);
  return {
    x: origin.x + Math.cos(snapped) * len,
    y: origin.y + Math.sin(snapped) * len,
  };
}
