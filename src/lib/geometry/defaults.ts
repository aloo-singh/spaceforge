/**
 * Dual default catalogues — metric (UK) and imperial (US residential practice).
 * Storage is always millimetres; region only picks which catalogue seeds new objects.
 *
 * Sources: see docs/GEOMETRY_MODEL.md §3.
 */

export type DefaultsRegion = "metric" | "imperial";

export type GeometryDefaults = {
  externalWallThicknessMm: number;
  internalWallThicknessMm: number;
  storeyHeightMm: number;
  doorWidthMm: number;
  doorHeightMm: number;
  windowWidthMm: number;
  windowHeightMm: number;
  windowSillMm: number;
  stairWidthMm: number;
  stairTreadGoingMm: number;
  stairRiserMm: number;
  minorSnapMm: number;
  majorSnapMm: number;
};

const MM_PER_INCH = 25.4;

export function inchesToMm(inches: number): number {
  return Math.round(inches * MM_PER_INCH);
}

export const METRIC_DEFAULTS: GeometryDefaults = {
  externalWallThicknessMm: 300,
  internalWallThicknessMm: 150,
  storeyHeightMm: 2400,
  doorWidthMm: 900,
  doorHeightMm: 2100,
  windowWidthMm: 1200,
  windowHeightMm: 1200,
  windowSillMm: 900,
  stairWidthMm: 1200,
  stairTreadGoingMm: 300,
  stairRiserMm: 200,
  minorSnapMm: 100,
  majorSnapMm: 500,
};

/** US finished assemblies: ~7″ exterior (2×6 + finishes), 4½″ interior (2×4 + drywall). */
export const IMPERIAL_DEFAULTS: GeometryDefaults = {
  externalWallThicknessMm: inchesToMm(7),
  internalWallThicknessMm: inchesToMm(4.5),
  storeyHeightMm: inchesToMm(96), // 8′0″
  doorWidthMm: inchesToMm(36),
  doorHeightMm: inchesToMm(80),
  windowWidthMm: inchesToMm(36),
  windowHeightMm: inchesToMm(48),
  windowSillMm: inchesToMm(36),
  stairWidthMm: inchesToMm(36),
  stairTreadGoingMm: inchesToMm(10),
  stairRiserMm: inchesToMm(7.5),
  minorSnapMm: inchesToMm(1),
  majorSnapMm: inchesToMm(12),
};

export function getGeometryDefaults(region: DefaultsRegion): GeometryDefaults {
  return region === "imperial" ? IMPERIAL_DEFAULTS : METRIC_DEFAULTS;
}
