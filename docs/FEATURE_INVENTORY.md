# [s]paceforge feature inventory

**Audience:** Alasdair Page (product).  
**Scope:** Discovery only. Verified against `main` at `bde7600` (v0.81.2, changelog date 15 June 2026), plus the paused geometry branches.  
**Sources checked:** this repository, `origin/paused/wall-thickness`, `origin/paused/2.5d-export-old`, `origin/feature/2.5d-export`, open PR [#147](https://github.com/aloo-singh/spaceforge/pull/147) (`feature/wall-objects-foundation`), ChatGPT *Rebuild handover* (~8k words), and the companion *Implementation record* (169 releases).  
**Rebuild decisions:** January 2027 answers are recorded in [REBUILD_PLAN.md](./REBUILD_PLAN.md); this file stays the **as-built** map and notes where rebuild intent differs.  
**Backlog merge:** ChatGPT backlog + tier canvas → [BACKLOG_RECONCILIATION.md](./BACKLOG_RECONCILIATION.md).

This is not a promise of what ships next. It is a map of what the code actually contains.

---

## How to read status

| Status | Meaning |
|---|---|
| **Works** | Present on `main`, wired into the editor, and used in the product path |
| **Half-built** | Present but incomplete, client-only, gated behind unused flags, or only on an unmerged branch |
| **Broken / fragile** | Evidenced failure modes, known stalls, or stale data paths |
| **Absent** | Not in `main` and not meaningfully started |

Briefs are treated as **claims**. Where a claim disagrees with the code, the code wins.

---

## Source conflicts (briefs vs repo)

| Claim | Reality on this checkout |
|---|---|
| Named project docs (`editor-architecture.md`, `branding.md`, `workflow-rules.md`, `project-context.md`, `geometry-upgrade-track-b-plan.md`, `backlog.md`, `current-feature.md`) | **Absent** from every git ref searched. Only `README.md` (stock create-next-app text). Architecture lives as comments in source and in the two attached handover briefs. |
| “Supabase is the foundation” | **Partly true, overstated.** Projects, analytics and feedback use Supabase Postgres via raw `fetch` + service role. There is **no** `@supabase/supabase-js` dependency. The editor is **local-first** (IndexedDB + localStorage) with best-effort cloud sync. |
| Row Level Security protects user data | **Not evidenced in repo SQL.** `supabase/*.sql` creates tables without RLS. Server APIs use the service role key, so app-level `user_id` filtering is the isolation layer. |
| Physical wall thickness / Redrow-style 2.5D | **Not on `main`.** Tried on paused/feature branches; see [GEOMETRY_MODEL.md](./GEOMETRY_MODEL.md). |
| First-person 3D walk-through | **Absent.** No `three.js` / React Three Fiber. Tier flag `has3DWalkthrough` exists but nothing reads it for a walker. |
| Paid billing (Stripe etc.) | **Absent.** Tier config and a `/upgrade` upsell exist; `/upgrade` has no route; no checkout. |
| Free users have no cloud sync (`hasCloudSync: false`) | **Flag vs behaviour conflict.** When Supabase env is configured, anonymous projects still sync via API. |
| Free gets 2.5D (`has2_5DVisualisation: true`) | **Flag without product on `main`.** Rebuild decision: 2.5D **is** included in Free once rebuilt (adjustable later). |
| Walk-through for “Pro+” | No walker on `main`. Rebuild decision: gate with plain wording — **Pro, Studio and Education**. |
| Annual = vague “~10 months” | Rebuild decision locked: **12 months for the price of 10** on every paid tier. |
| Earlier Grok chat said “Mural” was not discussed by name | ChatGPT handover **does** treat Mural as the mouse/trackpad feel reference. Treat that as a recovered product intent, not as repo evidence. |
| Track B orthogonal geometry “complete” (earlier chat docs) | Orthogonal + 45° drawing **is** on `main`. The named Track B plan file is not. Treat “Track B” as chat vocabulary, not a repo artefact. |
| PR #147 wall objects as the path forward | Open PR adds **per-room** walls. Rebuild rejects that ownership model; recommend **closing #147** after the plan merges (ideas only). |

---

## What the product is today

A calm, instrument-like **top-down 2D floor-plan editor** in the browser.

- Stack on `main`: Next.js 16, React 19, TypeScript, Zustand, PixiJS 8, Tailwind 4, shadcn/Radix/Vaul, IndexedDB (`idb`), Supabase REST (no SDK), jsPDF + svg2pdf for PDF.
- Identity: anonymous `clientToken` in localStorage → `app_users`. Admin login uses Supabase password auth + email allow-list.
- Deployment: Vercel implied (`.vercel` gitignored); no `vercel.json`. Site: spaceforge.app.
- Size signal: `EditorCanvas.tsx` ~9.8k lines, `editorStore.ts` ~8.0k lines. Interaction quality is high; the geometry core is still **room polygons**, not physical walls.

---

## Feature inventory (verified)

### Drawing and rooms

| Capability | Status | Notes |
|---|---|---|
| Rectangular rooms, grid snap, pan/zoom, fit | **Works** | Core loop is solid |
| Orthogonal non-rectangular rooms (L-shapes etc.) | **Works** | Closed polygon, axis-aligned edges |
| 45° diagonal segments while drawing | **Works** | Shift / setting; openings can sit on 45° walls |
| Room select, rename, delete, duplicate, move by label | **Works** | Transform feedback present |
| Edge / corner resize, constrained vertex adjust, wall split, vertex remove | **Works** | Some first-use rectangular resize glitches reported historically |
| Undo / redo with human labels | **Works** | History on document geometry; selection is transient |
| Room types + colours, radial picker on close | **Works** | v0.81.x |
| Live wall dimensions, area under name | **Works** | Metric/imperial region switch exists |
| Predictive guides, snap toggles, rulers | **Works** | |
| Canvas rotation | **Half-built** | Code present; feature flag off on `main` |
| Arbitrary angles / curves / holes | **Absent** on `main` | Rebuild: schema must allow any angle later; M1 tools stay ortho + 45° |

### Walls as physical objects

| Capability | Status | Notes |
|---|---|---|
| Wall as sub-selection of a room edge | **Works** | Not a shared topological wall |
| Explicit wall thickness in the live editor | **Absent on main** | |
| External 300 mm / internal 150 mm | **Half-built (paused)** | Confirmed only on `paused/wall-thickness` |
| Shared wall between two rooms (one object) | **Broken / unresolved** | All thickness attempts still owned edges per room |
| Mitred corners and T-joins | **Fragile (paused)** | Case-by-case patches; see geometry doc |

### Openings and furniture

| Capability | Status | Notes |
|---|---|---|
| Doors and windows on host wall | **Works** | Offset from segment start; swing/hinge for doors; region-aware default **widths** only |
| Opening sill / height / head | **Absent** on `main` | Rebuild requires sill + height (see geometry model) |
| Opening cut-throughs in thickness / 2.5D | **Absent** | Branch extrusions did not cut openings |
| Stairs + linked pair across floors | **Half-built** | Flat asset 1,200×2,700 mm, 300 mm treads; works for cloned matching rooms; destination layouts unfinished |
| Stair shapes (L / U / winder), open-tread, undercroft | **Absent** | Rebuild models them; ship after M1 is fine |
| Furniture set (bed, sofa, kitchen, bath, etc.) | **Works** | Catalogue UX still basic |
| Searchable object browser / marketplace | **Absent** | Planned in briefs |

### Units and regionalisation

| Capability | Status | Notes |
|---|---|---|
| Project region metric / imperial | **Works** | First-run + settings |
| Dimension / area label formatting | **Works** | m and ft·in; m² and sq ft |
| Door/window width defaults by region | **Works** | 900/1200 mm vs 36″/48″ |
| Dual defaults for thickness, ceiling, sill, stairs, snap | **Absent / incomplete** | Height dual defaults only on paused 2.5D branch (2400 / 2438 mm) |
| Imperial snap grid and typed ft·in input | **Half-built / incomplete** | Grid remains metric mm on `main` |
| Locale / language i18n | **Absent** | Rebuild: plan for later; do not build now |

### Floors

| Capability | Status | Notes |
|---|---|---|
| Multi-floor create / switch / rename / delete | **Works** | Gated in tier config (Free = 1 floor) |
| Footprint overlay of other floors | **Works** | |
| Independent floor layouts + elevations | **Half-built** | Floor type is `id` + `name` only; no elevation model on `main` |

### Projects, persistence, identity

| Capability | Status | Notes |
|---|---|---|
| Create / rename / open / duplicate / delete projects | **Works** | Thumbnails, list layouts |
| Local recovery (IndexedDB + localStorage) | **Works** | Primary resilience path |
| Cloud project sync via Supabase | **Works when env set** | Anonymous token auth; degrades locally if API down |
| Real user accounts / cross-device claimed identity | **Absent** | `auth_user_id` was proposed, not in foundation SQL |
| Losing the browser token | **Fragile** | No recovery story in code |

### Export and presentation

| Capability | Status | Notes |
|---|---|---|
| PNG (standard + hi-res), SVG, PDF | **Works** | Live preview, colours, furniture filters, north, scale, legend, signature |
| Client-side tier gating of formats | **Half-built** | Free: PNG; Pro and above: PDF/hi-res; Studio/Education: SVG. Not server-enforced |
| Redrow-style 2.5D extruded plan | **Half-built (branches only)** | SVG/Pixi fake extrusion; no live interactive 2.5D on `main` |
| First-person walk-through | **Absent** | |

### Product chrome, feedback, ops

| Capability | Status | Notes |
|---|---|---|
| Homepage, changelog, preview badge | **Works** | |
| Feedback prompt (expectation-anchored) | **Works** | Rory-style loop; keycaps in flow |
| Early Explorer private badge | **Half-built** | Local flag; 1,000-cap not enforced |
| Admin login, inbox, analytics dashboard | **Works** | Some admin surfaces weaker on auth (e.g. changelog outside protected group; mark-read actions unchecked in audit) |
| Monetisation tiers config | **Half-built** | Config + upsell copy; no payments; prices not in code |
| Dev tier switcher | **Half-built** | `NEXT_PUBLIC_DEV_SUBSCRIPTION_MODE` + client tabs; rebuild needs **admin/server override** |
| Sharing / gallery / collaboration | **Absent** | Flags only |

---

## Data model on `main` (summary)

One world unit = **1 mm**.

```text
EditorDocumentState
  region
  floors[]            → { id, name }
  activeFloorId
  rooms[]             → { id, floorId, name, roomType?, roomColor?, points[], openings[], interiorAssets[] }
  rulerMeasurements[]
  exportConfig
  northBearingDegrees
  canvasRotationDegrees
```

- A **room** is an ordered closed polygon (`points`). Walls are **derived edges**, not first-class shared objects.
- An **opening** hangs off `roomId + wall index/offset`.
- A thin unused `Wall { id, a, b }` type exists in `types.ts` and is not the editor’s topology.

Persistence:

- Browser: `spaceforge.editor.state`, `spaceforge.projects.v1`, `spaceforge.catalog.v1`, client token keys.
- Server tables in repo SQL: `app_users`, `projects` (+ thumbnail migration). Analytics/feedback tables are assumed by code but not defined in the committed SQL files.

---

## Branch ledger (geometry)

| Branch / PR | Tip | Verdict |
|---|---|---|
| `paused/2.5d-export-old` | `78de982` | Room height + extruded SVG/PDF; fixed 200 mm display thickness; paused |
| `paused/wall-thickness` | `745daeb` | Derived 300/150 mm bands from room polygons; paused “from first principles” |
| `feature/wall-objects-foundation` / **PR #147** | `56d6377` | Per-room `Wall` objects + inspector; **open**; do not merge as rebuild foundation — **close after plan merges** |
| `feature/2.5d-export` | `b004ac0` | Continues #147; oblique 2.5D export; walls go stale on move/resize |

Full post-mortem: [GEOMETRY_MODEL.md](./GEOMETRY_MODEL.md).

---

## Rebuild intent vs as-built (January 2027)

| Topic | As-built on `main` | Rebuild decision |
|---|---|---|
| Dimension meaning | Clear-ish room polygons; no thickness | **Clear internal** default |
| Classic projects | Live editable documents | **Freeze read-only**; no migration |
| Angles | Ortho + 45° tools | M1 same; kernel must allow **any angle** later |
| 2.5D | Absent (flag lies) | **Free** includes 2.5D |
| Walk-through | Absent | **Pro, Studio, Education** |
| Prices | Not in code | £12 / £29 / £6; annual = 12 for 10 |
| Accounts | Anonymous only (admin excepted) | Paid **requires** account; Free optional |
| Cutover | n/a | Preview, then **replace live in place**; classic in **git only** |
| Fonts | Inter + JetBrains Mono measurements | **Keep JetBrains Mono**; Inter revisitable |
| Imperial wall defaults | Not on `main` | US practice: exterior **7 in**, interior **4½ in** (not 12″/6″) |
| RLS | Absent from repo SQL | **Required before private beta** |
| Free account | Anonymous only | Optional Free + Rory-style **“keep this house with you”** nudge |
| GTM | n/a | UK new-build buyers; private beta 5–10 after M1 |

---

## Worth carrying into a rebuild

**Carry the feeling, not the polygon ownership model.**

Keep / reuse as product DNA:

- Interaction contract: click-to-draw, forgiving closure, label-drag move, space-pan, wheel zoom on pointer, interruptible camera, low clutter, contextual measurements.
- Brand: `[s]paceforge` wordmark, blueprint blue sparingly (`#3b82f6`), **JetBrains Mono** for measurements, calm light/dark canvas theme.
- UI primitives: shadcn + Vaul responsive dialog/drawer pair, inspector breadcrumb, Sonner toasts, Keycap affordances.
- Projects UX, feedback expectation loop, Early Explorer wording (“You found this early”), admin analytics intent.
- Export framing ideas (live preview, designed-by signature, colour modes).
- Tier *philosophy*: Free finishes a home (including 2.5D); paid presents, scales and walks through.
- Calm tier-switcher UX — but rebuilt as an **admin/server override**, not a public env client flag.

Do **not** carry forward as-is:

- Room polygons as the only source of truth for physical walls.
- Per-room duplicated wall records that can disagree with `points` (including PR #147 as architecture).
- Render-time thickness inference and junction patch piles.
- Untested service-role-only security as the long-term tenancy model.
- The ~10k-line canvas/store monolith without a pure geometry kernel.
- Client-only subscription mode as the real entitlement system.

---

## Rory Sutherland note (product)

Features that shipped and still match the philosophy:

- Expectation-anchored feedback (“Was that easier than you expected?”) rather than a generic NPS nag.
- Private pride badge copy (“You found this early”) instead of loud “early adopter” gamification.
- Benefit-led upsell strings in `features.ts`.
- Frictionless anonymous save so people finish a sketch before they are asked to become a “user” (paid still requires an account at checkout).

Keep this lens when gating rebuild milestones: **behavioural value first**, then capability lists.
