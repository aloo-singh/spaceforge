# [s]paceforge geometry model

**Audience:** Alasdair Page (product), with enough precision for a rebuild agent.  
**Purpose:** One source of truth that can drive the 2D editor, presentable exports (PNG / SVG / PDF), Redrow-style 2.5D extruded plans, and a first-person 3D walk-through.

British units of thinking: millimetres first. Imperial is a display/input option, not a second geometry.

---

## 1. Why the earlier thickness work stalled

Three experiments, all still rooted in **room polygons as the authoring truth**:

### A. `paused/2.5d-export-old` (June 2026)

- Added room height and a fake extruded SVG/PDF view.
- Walls were invented at export time from each room edge, with a fixed **200 mm** display thickness.
- Looked promising as a picture; did not create editable physical walls.

### B. `paused/wall-thickness` (paused 9 July 2026, tip `745daeb`)

Changelog wording: *significant complexity in reliable outer/inner wall detection and geometry* — reassessment *from first principles*.

What it tried:

- Keep `Room.points` as the **inner face**.
- Attach `wallSegments[]` metadata (`thicknessMm`, `isExternal`).
- Defaults confirmed in code: **external 300 mm**, **internal 150 mm**.
- Infer internal walls when two room edges faced each other across ~150 mm.
- Draw thickness as outward bands with a growing pile of special cases (trim, bridge, corner join, mixed junction, connectors).

Why it failed product-wise:

| Failure | Plain English |
|---|---|
| Rooms still owned their own edges | Two bedrooms “sharing” a wall were really two walls guessing about each other |
| Internal = exact gap magic | 150 mm apart → internal; 100 mm apart → two wrong external strips |
| Editing moved the user’s rooms | Flush rooms got pushed apart so the inference could fire |
| Partial sharing lied | A 4 m wall shared for 2 m was marked internal along the whole edge |
| Authored thickness could not stick | Reconciliation overwrote overrides |
| Junctions were patches | Horizontal / 45° special cases instead of one join rule |
| Openings did not cut the band | Doors/windows stayed 2D decorations on the old edges |
| Exports disagreed | Plan thickness ≠ extruded 200 mm path |

### C. `feature/2.5d-export` / wall objects (v0.82.0, tip `b004ac0`)

- Introduced real `Wall` records **nested inside each room**, centred on that room’s edge.
- Defaulted everything to external **300 mm**.
- Built an oblique 2.5D prism export in Pixi/SVG.

Why it still stalled:

- `points` and `walls` became **two sources of truth**. Move/resize updated points; walls went **stale**.
- Party walls were still duplicated per room.
- `internal` / `user` types and `sides` were unused.
- Openings still did not cut prisms.
- No three.js — only illustrative extrusion.

### Root cause (one sentence)

**Thickness was painted onto room outlines instead of being owned by shared wall objects.** Every view then had to reverse-engineer junctions. That is why a rebuild needs walls as the authored centre line, with rooms derived from enclosed loops.

---

## 2. Design principles

1. **Author walls; derive rooms.** People still *feel* like they are drawing rooms (DCK ease). Under the hood, the document stores walls and nodes.
2. **One physical wall = one record**, even when two rooms touch it.
3. **Centre-line + thickness** is the canonical representation. Faces, mitres, extrusions and collision meshes are **computed**.
4. **Openings live on walls**, never on “room edge index 3”.
5. **Metric millimetres** in storage. Imperial is formatting and optional typed input.
6. **Same derived mesh feeds every view.** No separate “export-only” wall fiction.
7. **Prefer delightful constraints over CAD sprawl.** Orthogonal (+ optional 45°) first. Arbitrary angles later if ever.
8. **Psychological clarity beats geometric purity in the UI.** Show clear internal dimensions by default; expose external/overall when useful. Never silently move the user’s rooms to satisfy an inference.

---

## 3. Canonical document (proposed)

```text
ProjectDocument
  region: "metric" | "imperial"     // display / defaults
  units: "mm"                       // storage always mm
  floors: Floor[]
  activeFloorId

Floor
  id, name
  elevationMm                       // finished floor level, world Z
  storeyHeightMm                    // default clear height to soffit/ceiling plane
  nodes: Node[]                     // plan graph for this floor
  walls: Wall[]
  rooms: Room[]                     // derived cache + user labels (see below)
  openings: Opening[]               // wall-hosted
  assets: Asset[]                   // furniture; roomId optional once placed
  rulers: Ruler[]

Node
  id
  xMm, yMm                          // centre-line junction position

Wall
  id
  floorId
  startNodeId, endNodeId            // centre-line segment
  thicknessMm                       // default 300 external / 150 internal
  align: "centre" | "left" | "right"  // rarely needed; default centre
  heightMode: "storey" | "custom"
  floorOffsetMm, ceilingOffsetMm    // for bulkheads later; MVP uses storey
  kind: "external" | "internal" | "custom"
  // kind may be authored override; otherwise derived from adjacency

Opening
  id
  wallId
  type: "door" | "window" | "opening"
  centreOffsetMm                    // along wall centre line from start node
  widthMm
  sillMm, headMm                    // windows; doors use 0 → doorHeightMm
  swing?: { side: "A" | "B"; hinge: "start" | "end" }

Room
  id
  floorId
  name, roomType?, roomColor?
  loopWallIds: string[]             // ordered boundary; derived from graph
  // polygonFaces cached for render: inner loop, optional outer gross loop
  areaClearMm2                      // usable area inside finishes
  areaGrossMm2?                     // optional; to centre or outside face — product choice
```

### Defaults (confirmed from prior decision + paused branch)

| Role | Thickness |
|---|---|
| External wall | **300 mm** |
| Internal wall | **150 mm** |
| Default storey height | **2,400 mm** metric (imperial display can show ~8′) |
| Default door width | 900 mm |
| Default window width | 1,200 mm |

Grid: keep 100 mm / 500 mm behaviour from `main`; 50 mm was an experiment on the thickness branch — decide in rebuild MVP (recommendation: **100 mm** major feel, optional fine 50 mm later).

---

## 4. How drawing still feels like “rooms”

Users should not have to think in nodes and graphs.

**MVP draw loop (recommended):**

1. Person draws a closed orthogonal (or 45°) outline — same forgiving closure as today.
2. On commit, the system creates **centre-line walls** inset/outset according to the dimension convention (decision below), with external thickness 300 mm.
3. When a new loop shares a stretch with an existing wall within snap tolerance, **merge onto that wall** (or split the existing wall at T-nodes) instead of creating a double wall.
4. Room label + type picker fires as today.
5. Editing a “room edge” actually moves/splits the underlying wall; adjacent rooms update because they reference the same wall ids.

This preserves DCK / Mural ease while fixing the physics.

---

## 5. Junctions, mitres and T-joins

Computed from the wall graph — not painted:

1. At each **node**, collect incident walls and sort by angle.
2. Offset each wall’s left/right face by half-thickness (adjusted for `align`).
3. Intersect neighbouring face lines to form **mitred outer/inner corners**.
4. If the mitre would spike beyond a limit (e.g. 2 × thickness), fall back to a **bevel**.
5. **T-join:** split the continuous host wall into two colinear walls sharing the junction node (or keep one wall with a recorded junction parameter — split is simpler for openings and undo).
6. **Partial shared spans** become explicit wall segments after split — never a single flag on a long edge.

Worth keeping conceptually from the paused branch: mitre-by-offset-intersection, overlap interval tests for migration of old projects, and point-in-polygon outward tests. **Do not** keep the silent spacing solver that shoved rooms apart.

---

## 6. Rooms as derived faces

- A **room** is a bounded face in the planar wall graph (closed loop of wall ids).
- Name, type, colour and furniture membership are user data on that face.
- If the user deletes a wall and the face splits/merges, run explicit, undoable topology updates with calm copy (“This joins Kitchen and Dining”).
- Open-plan “Areas” later can be non-wall-bound polygons; MVP can skip them.

---

## 7. One mesh, four products

Pure functions (no Pixi, no React) should take `Floor` →:

| Consumer | Needs |
|---|---|
| **2D editor** | Face fills, wall solid polygons, opening cuts, handles on centre or face, hit targets |
| **PNG / SVG / PDF** | Same plan geometry + annotations; print scale honesty |
| **2.5D extruded plan** | Wall solid footprints extruded to height, opening voids, soft shading, fixed Redrow-like camera |
| **3D walk-through** | Same solids as triangle meshes, collision from wall faces + opening portals, floor/ceiling planes |

Caching: recompute on document revision. Tests should assert identical wall polygons across SVG and 3D footprint within epsilon.

---

## 8. Dimension convention (must decide)

When someone draws a bedroom “4,000 mm wide”, which distance did they mean?

| Convention | Meaning | Migration consequence |
|---|---|---|
| **A. Clear (internal face)** — recommended default | 4,000 mm is usable room width | Centre lines sit half-thickness outside the clear polygon |
| **B. Centre-line** | 4,000 mm between wall centres | Clear width shrinks by half-thickness each side |
| **C. External overall** | 4,000 mm outside face to outside face | Common for whole-house footprints; awkward for internal rooms |

**Recommendation:** Author and display **clear dimensions by default** (homeowner mental model). Show overall external as a secondary readout for the building envelope. When importing legacy v0.81 polygons, treat `points` as **clear inner loops**, then build centre-lines outward — and warn that flush adjacent rooms will gain a real 150 mm wall between them (positions must shift or overlap must be resolved with a one-time migration chooser).

---

## 9. Floors and stairs (MVP vs next)

**MVP:** single floor is enough for the playable vertical slice, but the schema should include `elevationMm` / `storeyHeightMm` from day one so 3D is not a rewrite.

**Next:**

- Multi-floor wall graphs (separate per floor; optional align guides).
- Stairs as assets that punch a void and link elevations; destination floor need **not** clone the source room shape (fix the current limitation).

---

## 10. Metric first, imperial optional

- Store integers (or fixed precision) in **mm**.
- Snap, thickness defaults and area in metric.
- Imperial: format labels (ft/in), optional typed entry parsing, region-aware furniture presets — as `main` already began.
- Never fork the geometry into a second unit system.

---

## 11. What this design avoids (mapping to past failures)

| Past failure | How this avoids it |
|---|---|
| Double walls between rooms | One wall id; two rooms reference it |
| Inference from 150 mm gaps | Adjacency is topology, not a spacing guess |
| Stale wall copies after resize | Walls are edited; room loops re-derived |
| Partial-share misclassification | Split into real segments at junctions |
| Junction patch pile | One angular mitre algorithm at nodes |
| Export-only thickness | Shared solid builder |
| Openings as room-edge indexes | `wallId + offset` survives splits with remapping rules |
| Silent room shoving | Snaps suggest; commits are explicit |

---

## 12. Acceptance sketch (rebuild litmus test)

Before building lots of UI, encode this fixture in tests:

1. Two rooms sharing only **half** a wall (T-junction).
2. A door on the shared span.
3. One 45° return (if 45° remains in MVP) or a clean L-shape if orthogonal-only.
4. Move the junction; undo; reload.
5. Assert: plan solids, SVG path, 2.5D footprint and 3D collision footprint agree; only one wall thickness appears in the shared span; clear width readouts match the chosen convention.

If that fixture is green, the product can grow. If it is not, more chrome will not help — that is the lesson from July 2026.
