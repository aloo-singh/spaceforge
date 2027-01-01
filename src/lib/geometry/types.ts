/** Rebuild geometry kernel — plan units are millimetres. */

export type PointMm = {
  x: number;
  y: number;
};

export type NodeId = string;
export type WallId = string;

export type GeometryNode = {
  id: NodeId;
  xMm: number;
  yMm: number;
};

export type WallKind = "external" | "internal" | "custom";

/**
 * Centre-line wall between two nodes.
 * Thickness is finished face-to-face depth.
 */
export type GeometryWall = {
  id: WallId;
  startNodeId: NodeId;
  endNodeId: NodeId;
  thicknessMm: number;
  kind: WallKind;
};

/** Closed clear (inner) polygon for a room face — dimension convention. */
export type ClearPolygon = {
  /** Ordered ring; must not repeat the first point at the end. */
  points: PointMm[];
};

export type WallSolid = {
  wallId: WallId;
  /** Outer boundary of the finished wall in plan, CCW. */
  polygon: PointMm[];
};

export type RoomSolid = {
  /** Clear inner fill (usable floor), CCW. */
  clearPolygon: PointMm[];
  walls: WallSolid[];
};
