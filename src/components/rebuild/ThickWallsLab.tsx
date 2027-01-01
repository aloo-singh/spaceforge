"use client";

import { useEffect, useRef, useState } from "react";
import { Application, Container, Graphics } from "pixi.js";
import {
  canCommitCloseToStart,
  closeRefusalMessage,
  constrainOrthoOr45ToGrid,
  getDraftLoopClosureFromPath,
  getGeometryDefaults,
  pointsEqual,
  roomSolidFromClearPolygon,
  snapPointToGrid,
  validateClearPolygon,
  type DefaultsRegion,
  type PointMm,
  type RoomSolid,
} from "@/lib/geometry";
import { BrandWordmark } from "@/components/brand-wordmark";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const PIXELS_PER_MM = 0.08;

type LabRoom = {
  id: string;
  solid: RoomSolid;
};

function worldToScreen(p: PointMm, originX: number, originY: number) {
  return {
    x: originX + p.x * PIXELS_PER_MM,
    y: originY + p.y * PIXELS_PER_MM,
  };
}

function screenToWorld(
  x: number,
  y: number,
  originX: number,
  originY: number
): PointMm {
  return {
    x: (x - originX) / PIXELS_PER_MM,
    y: (y - originY) / PIXELS_PER_MM,
  };
}

export function ThickWallsLab() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const appRef = useRef<Application | null>(null);
  const drawLayerRef = useRef<Container | null>(null);
  const roomsLayerRef = useRef<Container | null>(null);
  const originRef = useRef({ x: 0, y: 0 });

  const [region, setRegion] = useState<DefaultsRegion>("metric");
  const [draft, setDraft] = useState<PointMm[]>([]);
  const [rooms, setRooms] = useState<LabRoom[]>([]);
  const [hover, setHover] = useState<PointMm | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const defaults = getGeometryDefaults(region);
  const thicknessMm = defaults.externalWallThicknessMm;
  const gridMm = defaults.minorSnapMm;

  useEffect(() => {
    let cancelled = false;
    const host = hostRef.current;
    if (!host) return;

    const app = new Application();
    void (async () => {
      await app.init({
        background: "#f4f6f8",
        antialias: true,
        resizeTo: host,
        autoDensity: true,
        resolution: Math.min(window.devicePixelRatio || 1, 2),
      });
      if (cancelled) {
        app.destroy(true);
        return;
      }

      host.appendChild(app.canvas);
      const roomsLayer = new Container();
      const drawLayer = new Container();
      app.stage.addChild(roomsLayer);
      app.stage.addChild(drawLayer);
      appRef.current = app;
      roomsLayerRef.current = roomsLayer;
      drawLayerRef.current = drawLayer;
      originRef.current = {
        x: app.screen.width * 0.2,
        y: app.screen.height * 0.2,
      };
      redrawAll(rooms, draft, hover);
    })();

    return () => {
      cancelled = true;
      appRef.current?.destroy(true);
      appRef.current = null;
      roomsLayerRef.current = null;
      drawLayerRef.current = null;
    };
    // Intentionally mount once; redraw effect handles scene updates.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function redrawAll(
    nextRooms: LabRoom[],
    nextDraft: PointMm[],
    nextHover: PointMm | null
  ) {
    const app = appRef.current;
    const roomsLayer = roomsLayerRef.current;
    const drawLayer = drawLayerRef.current;
    if (!app || !roomsLayer || !drawLayer) return;

    const origin = originRef.current;
    roomsLayer.removeChildren().forEach((child) => child.destroy());
    drawLayer.removeChildren().forEach((child) => child.destroy());

    const minor = defaults.minorSnapMm * PIXELS_PER_MM;
    const major = defaults.majorSnapMm * PIXELS_PER_MM;

    const minorGrid = new Graphics();
    for (let x = origin.x % minor; x < app.screen.width; x += minor) {
      minorGrid.moveTo(x, 0).lineTo(x, app.screen.height);
    }
    for (let y = origin.y % minor; y < app.screen.height; y += minor) {
      minorGrid.moveTo(0, y).lineTo(app.screen.width, y);
    }
    minorGrid.stroke({ color: 0xe4e9ef, width: 1 });
    roomsLayer.addChild(minorGrid);

    const majorGrid = new Graphics();
    for (let x = origin.x % major; x < app.screen.width; x += major) {
      majorGrid.moveTo(x, 0).lineTo(x, app.screen.height);
    }
    for (let y = origin.y % major; y < app.screen.height; y += major) {
      majorGrid.moveTo(0, y).lineTo(app.screen.width, y);
    }
    majorGrid.stroke({ color: 0xd0d7e0, width: 1 });
    roomsLayer.addChild(majorGrid);

    for (const room of nextRooms) {
      const clear = new Graphics();
      const first = worldToScreen(room.solid.clearPolygon[0], origin.x, origin.y);
      clear.moveTo(first.x, first.y);
      for (let i = 1; i < room.solid.clearPolygon.length; i += 1) {
        const p = worldToScreen(room.solid.clearPolygon[i], origin.x, origin.y);
        clear.lineTo(p.x, p.y);
      }
      clear.closePath();
      clear.fill({ color: 0xe8eef7, alpha: 0.95 });
      roomsLayer.addChild(clear);

      for (const wall of room.solid.walls) {
        const g = new Graphics();
        const p0 = worldToScreen(wall.polygon[0], origin.x, origin.y);
        g.moveTo(p0.x, p0.y);
        for (let i = 1; i < wall.polygon.length; i += 1) {
          const p = worldToScreen(wall.polygon[i], origin.x, origin.y);
          g.lineTo(p.x, p.y);
        }
        g.closePath();
        g.fill({ color: 0x1f2937, alpha: 0.88 });
        roomsLayer.addChild(g);
      }
    }

    if (nextDraft.length > 0) {
      const draftG = new Graphics();
      const pts = [...nextDraft];
      if (nextHover) pts.push(nextHover);
      const p0 = worldToScreen(pts[0], origin.x, origin.y);
      draftG.moveTo(p0.x, p0.y);
      for (let i = 1; i < pts.length; i += 1) {
        const p = worldToScreen(pts[i], origin.x, origin.y);
        draftG.lineTo(p.x, p.y);
      }
      draftG.stroke({ color: 0x3b82f6, width: 2 });
      for (const point of nextDraft) {
        const s = worldToScreen(point, origin.x, origin.y);
        draftG.circle(s.x, s.y, 4).fill(0x3b82f6);
      }
      drawLayer.addChild(draftG);
    }
  }

  useEffect(() => {
    redrawAll(rooms, draft, hover);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rooms, draft, hover, thicknessMm, region]);

  function resolvePointer(clientX: number, clientY: number): PointMm | null {
    const app = appRef.current;
    const host = hostRef.current;
    if (!app || !host) return null;
    const rect = host.getBoundingClientRect();
    const local = {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
    const world = screenToWorld(local.x, local.y, originRef.current.x, originRef.current.y);
    if (draft.length === 0) {
      return snapPointToGrid(world, gridMm);
    }
    return constrainOrthoOr45ToGrid(draft[draft.length - 1], world, gridMm);
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const point = resolvePointer(event.clientX, event.clientY);
    setHover(point);
  }

  function commitLoop(points: PointMm[], closedByCrossing = false) {
    const validated = validateClearPolygon(points);
    if (!validated.ok) {
      setError(validated.message);
      return;
    }

    try {
      const solid = roomSolidFromClearPolygon(
        { points: validated.points },
        thicknessMm,
        `room-${rooms.length + 1}-wall`
      );
      setRooms((prev) => [
        ...prev,
        {
          id: `room-${prev.length + 1}`,
          solid,
        },
      ]);
      setDraft([]);
      setHover(null);
      setError(null);
      setNotice(
        closedByCrossing
          ? "Closed where the path crossed itself — the stray tail was trimmed."
          : null
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not close room");
    }
  }

  function tryCloseToStart(points: PointMm[]) {
    if (canCommitCloseToStart(points)) {
      commitLoop(points);
      return;
    }
    setError(closeRefusalMessage(points));
  }

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    const point = resolvePointer(event.clientX, event.clientY);
    if (!point) return;
    setError(null);
    setNotice(null);

    if (draft.length >= 3 && pointsEqual(point, draft[0], gridMm * 0.6)) {
      tryCloseToStart(draft);
      return;
    }

    if (draft.length >= 3) {
      const nextPath = [...draft, point];
      const closure = getDraftLoopClosureFromPath(nextPath);
      if (closure) {
        commitLoop(closure.committedLoop, closure.discardedPrefix.length > 0);
        return;
      }
    }

    setDraft((prev) => {
      if (prev.length > 0 && pointsEqual(prev[prev.length - 1], point)) return prev;
      return [...prev, point];
    });
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      setDraft([]);
      setHover(null);
      setError(null);
      setNotice(null);
    }
    if (event.key === "Enter" && draft.length >= 3) {
      tryCloseToStart(draft);
    }
    if (event.key === "Backspace" && draft.length > 0) {
      event.preventDefault();
      setDraft((prev) => prev.slice(0, -1));
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[radial-gradient(circle_at_top,_#eef3f9,_#f7f5f1_55%,_#f3efe8)]">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-black/5 px-4 py-3">
        <div className="space-y-1">
          <BrandWordmark className="text-lg" />
          <p className="text-sm text-muted-foreground">
            Rebuild Milestone 1 checkpoint — thick walls with mitred junctions (preview only)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border bg-background p-0.5">
            {(["metric", "imperial"] as const).map((value) => (
              <button
                key={value}
                type="button"
                className={cn(
                  "rounded px-3 py-1.5 text-xs capitalize",
                  region === value ? "bg-foreground text-background" : "text-muted-foreground"
                )}
                onClick={() => setRegion(value)}
              >
                {value}
              </button>
            ))}
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setDraft([]);
              setRooms([]);
              setError(null);
              setNotice(null);
            }}
          >
            Clear
          </Button>
        </div>
      </header>

      <div className="grid gap-3 px-4 py-3 text-sm text-muted-foreground md:grid-cols-[1.2fr_0.8fr]">
        <p>
          Click to place corners. Edges snap to the grid and to right angles or 45°. Click near the
          start point or press <kbd className="rounded border px-1">Enter</kbd> to close — only when
          the closing side is valid. Crossing an earlier edge closes there and trims the stray tail.
          Drawn sizes are <strong className="font-medium text-foreground">clear internal</strong>{" "}
          dimensions; walls extrude outward at{" "}
          <strong className="font-medium text-foreground">
            {region === "metric" ? `${thicknessMm} mm` : `7 in (${thicknessMm} mm)`} external
          </strong>
          .
        </p>
        <p>
          <kbd className="rounded border px-1">Esc</kbd> cancels the draft.{" "}
          <kbd className="rounded border px-1">Backspace</kbd> removes the last point. This page does
          not change the live editor.
        </p>
      </div>

      {error ? (
        <div className="mx-4 mb-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {error}
        </div>
      ) : null}
      {notice && !error ? (
        <div className="mx-4 mb-2 rounded-md border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-900">
          {notice}
        </div>
      ) : null}

      <div
        ref={hostRef}
        className="relative mx-4 mb-4 min-h-[70vh] flex-1 overflow-hidden rounded-xl border border-black/10 bg-[#f4f6f8] shadow-sm outline-none"
        tabIndex={0}
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerDown}
        onKeyDown={handleKeyDown}
      />
    </div>
  );
}
