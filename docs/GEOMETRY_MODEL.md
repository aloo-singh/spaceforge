# [s]paceforge geometry model

**Audience:** Alasdair Page (product), with enough precision for a rebuild agent.  
**Purpose:** One source of truth that can drive the 2D editor, presentable exports (PNG / SVG / PDF), Redrow-style 2.5D extruded plans, and a first-person 3D walk-through.

**Decisions locked (January 2027):** clear internal dimensions by default; freeze classic v0.81 (no migration); Milestone 1 supports right angles **and** 45°; the model must later allow **any angle** (DCK-style node editing); openings carry vertical size; stairs and sector heights are designed into the schema even if they ship after Milestone 1.

---

## 1. Why the earlier thickness work stalled

Three experiments, all still rooted in **room polygons as the authoring truth**:

### A. `paused/2.5d-export-old` (June 2026)

- Added room height and a fake extruded SVG/PDF view.
- Walls were invented at export time from each room edge, with a fixed **200 mm** display thickness.
- Room-height defaults in that experiment: **2,400 mm** metric / **2,438 mm** imperial (8′).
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

### C. `feature/2.5d-export` / wall objects / open PR [#147](https://github.com/aloo-singh/spaceforge/pull/147)

- Introduced real `Wall` records **nested inside each room**, centred on that room’s edge (`feature/wall-objects-foundation`, still open as PR #147; continued on `feature/2.5d-export`).
- Defaulted everything to external **300 mm**, with `floorHeightMm` / `ceilingHeightMm`.
- Built an oblique 2.5D prism export in Pixi/SVG.

Why it still stalled:

- `points` and `walls` became **two sources of truth**. Move/resize updated points; walls went **stale**.
- Party walls were still duplicated per room.
- `internal` / `user` types and `sides` were unused.
- Openings still did not cut prisms.
- No three.js — only illustrative extrusion.

**Verdict on PR #147:** do **not** merge it into the rebuild as architecture. Reuse only ideas (per-wall thickness and height fields, inspector surfacing). Recommend **closing #147** once this plan is merged. See [REBUILD_PLAN.md](./REBUILD_PLAN.md) §E.

### Root cause (one sentence)

**Thickness was painted onto room outlines instead of being owned by shared wall objects.** Every view then had to reverse-engineer junctions. That is why a rebuild needs walls as the authored centre line, with rooms (and later sectors) derived from enclosed loops.

---

## 2. Design principles

1. **Author walls and nodes; derive rooms (and sectors).** People still *feel* like they are drawing rooms (DCK ease). Under the hood, the document stores walls and nodes.
2. **One physical wall = one record**, even when two rooms touch it.
3. **Centre-line + thickness** is the canonical plan representation. Faces, mitres, extrusions and collision meshes are **computed**.
4. **Openings live on walls**, never on “room edge index 3”. Each opening has **width**, **sill height** and **opening height** (or sill + head).
5. **Store millimetres** (canonical). Metric and imperial are **display and default catalogues**, not two geometries.
6. **Same derived mesh feeds every view.** No separate “export-only” wall fiction.
7. **Angles are not boxed in.** Milestone 1 ships right angles + 45°. The kernel must accept **any plan angle** later for DCK-style node editing — no orthogonal-only data structures.
8. **Clear internal dimensions by default** (locked). Overall / external readouts are secondary.
9. **Psychological clarity beats geometric purity in the UI.** Never silently move the user’s rooms to satisfy an inference.

---

## 3. Units and internationalisation

### What v1 actually did (code + handover)

| Area | Status on `main` |
|---|---|
| Project region `metric` \| `imperial` | Works (first-run + settings) |
| Label formatting (m / ft·in, m² / sq ft) | Works in measurements |
| Door / window **width** defaults by region | Works (`900` / `1200` mm vs `36"` / `48"`) |
| `unitOrigin` provenance tags + Pro highlight | Partly built |
| Furniture `unitSystem` / `sizePreset` | Partly built |
| Snap grid / typed ft·in input / imperial-native increments | **Incomplete** — grid stays metric mm |
| Ceiling / sill / head / wall thickness dual defaults | **Missing** on `main` (height dual defaults only appeared in the paused 2.5D experiment) |

### Rebuild rule

- **Canonical storage:** integer millimetres (and mm² for area).
- **Display:** follows the user’s unit preference (project region, with a later path to account default).
- **Defaults:** every product default has a **metric value and an imperial value**. Choosing a region picks which catalogue is used when creating new objects; stored numbers remain mm.
- **Internationalisation (locale, language, number formats):** planned as a **future enhancement**. Do not build i18n frameworks in Milestone 1; keep copy in British English and avoid hard-coding assumptions that block locale later.

### Defaults table (locked direction)

Metric column follows UK / prior [s]paceforge decisions. **Imperial follows US residential construction** (the main imperial market), not a neat 12″ / 6″ pair — those round numbers do not match finished US wall build-ups.

| Default | Metric | Imperial (US practice) | Stored mm when imperial |
|---|---:|---|---:|
| External wall thickness | 300 mm | **7 in** finished | 178 mm |
| Internal wall thickness | 150 mm | **4½ in** finished | 114 mm |
| Storey / ceiling height | 2,400 mm | **8 ft 0 in** (alt catalogue: **9 ft 0 in**) | 2,438 mm (2,743 mm alt) |
| Door width | 900 mm | **3 ft 0 in** | 914 mm |
| Door height | 2,100 mm | **6 ft 8 in** | 2,032 mm |
| Door sill | 0 mm | 0 | 0 mm |
| Window width | 1,200 mm | **3 ft 0 in** | 914 mm |
| Window height | 1,200 mm | **4 ft 0 in** | 1,219 mm |
| Window sill | 900 mm | **3 ft 0 in** AFF | 914 mm |
| Window head (derived) | sill + height | sill + height | — |
| Stair clear width | 1,200 mm | **3 ft 0 in** | 914 mm |
| Stair tread going | 300 mm | **10 in** | 254 mm |
| Stair riser | ~200 mm typical UK | **7½ in** (under IRC max 7¾ in) | 191 mm |
| Stair default run depth | 2,700 mm | **10 ft 0 in** | 3,048 mm |
| Opening minimum width | 300 mm | **1 ft 0 in** | 305 mm |
| Minor snap | 100 mm | **1 in** | 25 mm |
| Major snap / grid | 500 mm | **1 ft 0 in** | 305 mm |

#### Why these imperial wall thicknesses (not 12″ / 6″)

| Wall | Build-up used for the default | Rounded product default |
|---|---|---|
| **Exterior** | Common **new US** wood frame: ½″ drywall + **2×6** stud (actual 5½″) + ~⅞″ OSB/sheathing + housewrap + light siding ≈ **7–8″** finished | **7 in (178 mm)** |
| **Interior** | **2×4** stud (actual 3½″) + ½″ drywall both sides = **4½″** | **4½ in (114 mm)** |

Brick veneer exteriors are much thicker (~11″) — treat as a later wall-type preset, not the default.

#### Sources

- Finished wall thickness tables for 2×6 / 2×4 assemblies: [Plan7Architect wall thickness guide](https://plan7architect.com/wall-thickness-for-interior-walls-exterior-walls-and-load-bearing-walls-ai1/), [PlansPlace 2×6 vs 2×4 exterior chart](https://plansplace.com/blog/2x6-vs-2x4-exterior-wall-thickness), [Plan7Architect floor-plan configuration values](https://plan7architect.com/configuring-a-house-floor-plan-ai2/) (interior 4½″; exterior often quoted 6½″ before siding).
- Lumber actual sizes: American Softwood Lumber Standard **PS 20** (2×4 → 1½×3½″; 2×6 → 1½×5½″).
- Stairs: **2021 IRC** R311.7 — clear width ≥ 36″; riser ≤ 7¾″; tread depth ≥ 10″ ([ICC IRC chapter 3](https://codes.iccsafe.org/content/IRC2021P3/chapter-3-building-planning); summary cards such as [Durham ME IRC quick card](https://durhammaine.gov/uploads/2021-irc-quik-card.pdf)).
- Doors: standard US residential swing door **36″ × 80″** (6′8″).
- Ceiling height: 8′ remains the mass-market default; 9′ is a common new-build upgrade option in the same catalogue.

Notes:

- Exact inch→mm rounding lives in one conversion helper (v1 already uses `25.4`).
- Window sill and height are **first-class**; non-default per-window values must be editable.
- Metric UK walls stay **300 / 150 mm**; imperial US walls are **intentionally different** because the construction systems differ.

---

## 4. Canonical document (proposed)

```text
ProjectDocument
  region: "metric" | "imperial"     // display + default catalogue
  // storage always mm
  floors: Floor[]
  activeFloorId

Floor
  id, name
  elevationMm                       // finished floor level, world Z
  defaultStoreyHeightMm             // from defaults table for region
  nodes: Node[]
  walls: Wall[]
  sectors: Sector[]                 // height volumes; see §6
  rooms: Room[]                     // labelled faces (often 1:1 with a sector at MVP)
  openings: Opening[]
  stairs: Stair[]                   // first-class; see §7
  assets: Asset[]                   // furniture (non-stair)
  rulers: Ruler[]

Node
  id
  xMm, yMm                          // plan junction; any angle allowed

Wall
  id
  floorId
  startNodeId, endNodeId
  thicknessMm
  align: "centre" | "left" | "right"
  kind: "external" | "internal" | "custom"
  // Optional per-wall height overrides; otherwise sector/storey heights win
  floorHeightMm?
  ceilingHeightMm?

Opening
  id
  wallId
  type: "door" | "window" | "opening"
  centreOffsetMm
  widthMm
  sillMm                            // vertical position above finished floor
  heightMm                          // clear opening height (preferred)
  // headMm may be derived = sillMm + heightMm
  swing?: { side: "A" | "B"; hinge: "start" | "end" }

Sector
  id
  floorId
  loopWallIds: string[]             // closed boundary on this floor’s wall graph
  floorOffsetMm                     // raised / dropped floor relative to Floor.elevationMm
  ceilingOffsetMm                   // dropped ceiling / bulkhead relative to default storey
  // Absolute finished floor Z = Floor.elevationMm + floorOffsetMm
  // Absolute ceiling Z = finished floor Z + (defaultStoreyHeightMm + ceilingOffsetMm - floorOffsetMm)
  // …exact formula fixed in implementation tests

Room
  id
  floorId
  sectorId                          // MVP: one room ↔ one sector
  name, roomType?, roomColor?
  areaClearMm2
```

### Locked product defaults

| Role | Metric | Imperial (US) |
|---|---|---|
| External wall | **300 mm** | **7 in** |
| Internal wall | **150 mm** | **4½ in** |
| Storey height | **2,400 mm** | **8 ft** (9 ft alternate) |
| Dimension convention | **Clear internal** | **Clear internal** |

---

## 5. Angles and DCK-style node editing

- **Milestone 1 tools** constrain drawing to orthogonal and 45° (same delight as today).
- **Kernel** stores free `Node` positions and wall segments between them — **no** “edges must be axis-aligned” invariant in the data model.
- **Later:** DCK-style editing — drag nodes, split walls, place vertices at arbitrary angles — without a schema migration.
- Mitre math at nodes must be angle-generic from day one (sort by heading; intersect offset faces; bevel fallback). Do not special-case only 90°/45° in the solid builder.

---

## 6. Vertical model (DCK sectors / heights)

DCK treated the map as **nodes + linedefs + sectors**, where doors and windows were often expressed by changing floor/ceiling heights of neighbouring sectors rather than “cut a hole” as a separate idea. [s]paceforge should take the useful part of that mental model without forcing Doom-editor UX on homeowners.

### Recommendation (hybrid)

| Concept | Role |
|---|---|
| **Walls + nodes** | Plan topology and thickness (required) |
| **Openings** | Explicit wall-hosted holes with width, sill, height (required for M1 doors/windows) |
| **Sectors** | Closed faces with **floor and ceiling offsets** for level changes, steps, raised areas, dropped ceilings (schema from early on; rich editing can follow M1) |
| **Rooms** | Human labels / types / colours attached to a sector (or 1:1 at MVP) |

**Why not sectors alone?** Homeowners expect a door object with swing and hinge. Keep openings explicit; use sector heights for steps, split-levels, galleries and bulkheads.

**Minimum vertical opening model (locked for design):**

- Every opening stores `sillMm` + `heightMm` (head derived).
- Doors default sill `0`, height from the defaults table.
- Windows default sill + height from the defaults table; **per-window overrides** are normal, not exotic.

**Level changes (post-M1, schema-ready):**

- Same-floor steps: sector `floorOffsetMm` differences along a shared wall or step edge.
- Dropped ceilings / bulkheads: sector `ceilingOffsetMm`.
- Multi-storey: separate `Floor` records with `elevationMm`; stairs connect them (§7).

Milestone 1 may keep one sector height per room (= storey default) while still cutting door/window voids with real sill/height.

---

## 7. Stairs (model now, ship after M1 is fine)

Stairs are **first-class**, not only a rectangular furniture stamp. v1’s linked stair assets (1,200 × 2,700 mm, 300 mm treads, cloned destination rooms) are a useful 2D sketch, not a 3D vertical connector.

### Proposed `Stair` record

```text
Stair
  id, name
  shape: "straight" | "L" | "U" | "winder"
  construction: "solid" | "open_tread"
  undercroft: "none" | "void" | "cupboard"   // meaningful when solid
  widthMm
  treadGoingMm
  riserMm?                                  // optional; else derived from rise / count
  // Plan footprint: ordered run centre-line or polygon runs on the lower floor
  runs: StairRun[]                          // straight segments; L/U/winder composed from runs
  lowerFloorId, upperFloorId
  lowerSectorId?, upperSectorId?            // landing sectors when present
  connectionId                              // pairs/links for selection + sync
```

### How each view uses it

| View | Behaviour |
|---|---|
| **2D plan** | Footprint of each run; tread lines; UP/DOWN arrow; optional cupboard/void hatch for solid undercroft; show break line if conventional |
| **2.5D** | Extrude risers/treads along the run; solid mass or open treads; undercroft as darker void or cupboard block |
| **3D walk-through** | Walkable tread collision; rail optional later; solid stairs block undercroft unless `void`/`cupboard` opens; open-tread shows gaps; connect lower↔upper floor elevations so the player can climb |

### Connections between floors

- Creating stairs should **not** clone the source room polygon onto the destination floor (v1 limitation — rejected as the intended model).
- Destination: empty floor, or snap into an existing compatible landing sector.
- Deleting one end warns and can remove the pair.
- Voids: optional ceiling/floor hole in sectors where the flight passes.

Straight flights are enough for the first stairs milestone; L, U, winders, solid+cupboard and open-tread reuse the same record.

---

## 8. How drawing still feels like “rooms”

Users should not have to think in nodes and graphs on day one.

**Milestone 1 draw loop:**

1. Person draws a closed orthogonal or 45° outline — same forgiving closure as today.
2. On commit, the system creates **centre-line walls** so that **clear internal** dimensions match what was drawn, using thickness from the active region’s defaults.
3. When a new loop shares a stretch with an existing wall within snap tolerance, **merge onto that wall** (or split at T-nodes) instead of creating a double wall.
4. Create a sector + room label; type picker as today.
5. Editing a “room edge” moves/splits the underlying wall; neighbours update via shared wall ids.

---

## 9. Junctions, mitres and T-joins

Computed from the wall graph — angle-generic:

1. At each **node**, collect incident walls and sort by angle.
2. Offset each wall’s left/right face by half-thickness (adjusted for `align`).
3. Intersect neighbouring face lines to form **mitred** corners.
4. If the mitre spikes beyond a limit (e.g. 2 × thickness), fall back to a **bevel**.
5. **T-join:** split the host wall at the junction node (simplest for openings and undo).
6. **Partial shared spans** become explicit segments after split.

Worth keeping conceptually from the paused branch: mitre-by-offset-intersection, overlap interval tests for tooling, point-in-polygon outward tests. **Do not** keep the silent spacing solver that shoved rooms apart.

---

## 10. One mesh, four products

Pure functions (no Pixi, no React) take `Floor` → solids:

| Consumer | Needs |
|---|---|
| **2D editor** | Face fills, wall polygons, opening cuts, handles, hit targets |
| **PNG / SVG / PDF** | Same plan geometry + annotations |
| **2.5D extruded plan** | Footprints extruded to sector heights; opening voids; Redrow-like camera (**included on Free**, adjustable later) |
| **3D walk-through** | Same solids as meshes; collision; opening portals (**Pro, Studio, Education**) |

---

## 11. Legacy projects

**Locked:** freeze classic (v0.81) projects as **read-only**. **No migration** into the new wall graph. There are no real users besides Alasdair, so migration risk is minimal — prefer a clean break over a compatibility layer.

---

## 12. What this design avoids

| Past failure | How this avoids it |
|---|---|
| Double walls between rooms | One wall id; rooms/sectors reference it |
| Inference from 150 mm gaps | Adjacency is topology |
| Stale wall copies after resize | Walls are edited; faces re-derived |
| Orthogonal-only trap | Free node positions; tools constrain, schema does not |
| Openings without vertical size | `sillMm` + `heightMm` required |
| Stairs as flat stamps only | First-class `Stair` with floor links |
| Export-only thickness | Shared solid builder |

---

## 13. Acceptance sketch (rebuild litmus test)

1. Two rooms sharing only **half** a wall (T-junction).
2. A door on the shared span with real sill/height cutting the solid.
3. A **45°** return (Milestone 1).
4. Move the junction; undo; reload.
5. Assert plan solids, SVG, 2.5D footprint and 3D collision agree; one thickness in the shared span; **clear** widths match what was drawn.
6. (Soon after) a node dragged off 45° still mitres — proves the kernel is not boxed into ortho/45.
