# Backlog reconciliation

**Audience:** Alasdair Page (product).  
**Sources folded in:** ChatGPT `space_forge_backlog.md` (~2,116 lines) and `space_forge_tier_feature_canvas.md` (tier matrix).  
**Reconciled against:** [FEATURE_INVENTORY.md](./FEATURE_INVENTORY.md), [REBUILD_PLAN.md](./REBUILD_PLAN.md), locked January 2027 decisions.  
**Purpose:** One tabulated register of what those files asked for — **done** on classic `main`, **superseded** by rebuild decisions, or **still wanted** — without pasting the full prose backlog into the repo.

This is tracking, not a promise of build order beyond [REBUILD_PLAN.md](./REBUILD_PLAN.md).

---

## Open-item counts (rebuild-wanted)

Counts are **still wanted in the rebuild** (not done on classic in a form we keep, and not superseded). Priority is rebuild sequencing, not the ChatGPT file’s section order.

| Priority | Meaning | Open count |
|---|---|---|
| **P0** | Milestone 1 slice / locked near-term (walls, 2.5D Free, walk-through gated, accounts/billing spine) | **18** |
| **P1** | Trust, sync, RLS beta gate, export polish, measurements, warnings | **22** |
| **P2** | Growth, gallery, branding packs, CAD, collaboration, delight extras | **28** |
| **Parked** | Explicitly deferred / nice-to-have / revisit after M1 feedback | **~26** |

### Open by tier emphasis

| Tier emphasis | Open count | Notes |
|---|---|---|
| **Free** (must remain or become Free) | **12** | Includes 2.5D, shareable public links, baseline assets, snapping/guides already classic-done but rebuild must not regress |
| **Pro+** (Pro / Studio / Education) | **24** | Walk-through, multi-floor depth, cloud sync, private shares, advanced export |
| **Studio-led** (Studio, sometimes Education) | **19** | White-label, timelapse, CAD/IFC, batch, brand profiles |
| **Cross-cutting / platform** | **13** | Billing, RLS, analytics, admin tier override, learning/help |

*(Rows can touch more than one tier; totals are not meant to sum to the priority table.)*

---

## Tier feature canvas → rebuild status

Canonical Free floors/projects and prices follow **REBUILD_PLAN** (not older canvas numbers where they disagree). Canvas “Done” meant classic product; rebuild status is below.

| Feature (from canvas) | Canvas tiers | Classic | Rebuild status |
|---|---|---|---|
| Fit / draw / snap / room name & type colours | Free+ | **Done** | **Keep** — rebuild must match calm feel |
| Custom room colours | Pro+ | **Done** | **Still wanted** (P1) |
| Room colour preset themes | Free+ | Open | **Still wanted** (P2) |
| 2D plan | Free+ | **Done** | **Keep** |
| **2.5D visualisation** | Free+ | Absent on main | **P0 — M1** (Free delight) |
| Multi-floor + stair linking | Pro+ | **Done** (classic) | **Still wanted** in wall-solid model (P1 after M1) |
| Advanced measurements | Pro+ | Partial | **Still wanted** (P1) |
| Regional settings | Free+ | Partial | **P0** defaults locked (UK mm / US in); UI polish P1 |
| Basic / advanced warnings | Free / Pro+ | Open | **Still wanted** (P1) |
| Project info basic / enhanced | Free / Pro+ | **Done** | **Keep** / rebuild-compatible |
| Select thumbnail floor | Pro+ | Open | **Still wanted** (P2) |
| Undo limited / full history | Free / Pro+ | Works on classic | **Keep** behaviour; rebuild history on new doc model (P1) |
| Timelapse play / export | Studio | Open | **Still wanted** (P2) |
| Export PNG / hi-res / PDF / SVG | Mixed | Mostly **Done** | **Keep**; re-wire to new geometry (P1) |
| Multiple plan styles / advanced export / templates | Pro–Studio | Open | **Still wanted** (P2) |
| Export individual / selected / all floors | Mixed | Mostly **Done** | **Keep** / fill gaps (P1–P2) |
| **3D walk-through** | Pro+ | Absent | **P0 — M1** (Pro / Studio / Education) |
| Advanced 3D + export 3D images | Pro / Studio | Open | **Still wanted** (P2) |
| Asset library basic / expanded / premium | Free / Pro / Studio | Partial | **Still wanted** (P1–P2); tier packs stay |
| Branding / white-label / templates / client profiles | Studio (±Edu) | Open | **Still wanted** (P2) |
| Cloud sync | Pro+ | Flag conflict on classic | **P1** — real entitlements + RLS |
| Public share links | Free+ | Open | **Still wanted** (P1 growth) |
| Private share links | Pro+ | Open | **Still wanted** (P1) |
| Version history / collaboration | Studio (±Edu) | Open | **Still wanted** (P2) / parked collab |
| Gallery publish + duplicate | Free+ | Open | **Still wanted** (P2) |
| CAD DXF/IFC / batch / priority processing | Studio (±Edu) | Open | **Still wanted** (P2) |
| Side elevation / slice views | Studio | Open | **Parked** until walls+2.5D proven |

---

## ChatGPT backlog themes → rebuild

| Theme (from `space_forge_backlog.md`) | Rebuild status | Priority |
|---|---|---|
| Project page filters / views / locking | Partial classic; **still wanted** | P2 |
| Multi-floor enhancements beyond MVP stairs | **Still wanted** after solid walls | P1 |
| Settings multi-tab scope held-backs | Mixed; defer non-M1 | Parked |
| Snapping, grid refinement, cursor polish | Classic strong; **must not regress** in rebuild lab → editor | P0 (feel) / P1 (parity) |
| Room focus mode, rotation, ruler depth | Classic / half-built; **still wanted** | P1–P2 |
| Command system / right-click / shortcut standardisation | **Still wanted** | P1 |
| Toolbar system | Future | Parked / P2 |
| Keyboard batching & mapping | Classic baseline; polish **still wanted** | P1 |
| Gamification / anticipation / micro-interactions | Rory layer; light touch in M1 copy, deeper later | P2 / Parked |
| Inspector / sidebar hierarchy cleanup | **Still wanted** with wall objects | P1 |
| Asset tiering (Free/Pro/Studio packs) | **Still wanted** — aligns with monetisation | P1–P2 |
| Room completion naming/colour | Classic **done**; keep in rebuild | Keep |
| Areas vs rooms | **Still wanted** (derived sectors) | P1 |
| Split-level / partial elevation | **Parked** | Parked |
| Monetisation architecture / Stripe / entitlements | **P0–P1** per REBUILD_PLAN | P0 spine / P1 ship |
| Admin/dev tier override (server-side) | **Still wanted** (decision B) | P0 |
| Learning layer, `/features`, contextual help | Canvas additions; **still wanted** | P2 |
| Analytics instrumentation by feature | Partial classic; rebuild events **still wanted** | P1 |
| Full ChatGPT “build order post multi-floor” list | Superseded by REBUILD_PLAN milestones where they conflict | Superseded / mapped |

---

## Explicitly superseded by January 2027 decisions

| Old backlog / canvas claim | Superseded by |
|---|---|
| Vague annual pricing (“~10 months”) | **12-for-10** on every paid tier |
| Walk-through tier wording unclear | **Pro, Studio, Education** (not Free) |
| 2.5D as upsell ambiguity | **Free** |
| Per-room wall objects (PR #147 direction) | Shared centre-line walls; #147 closed after plan |
| “Track B complete” as named artefact | Ortho+45 on classic; rebuild kernel any-angle-capable, M1 tools ortho+45 |
| US imperial as simple mm display swap | Dual catalogues; US **7″ / 4½″** assemblies |
| Merge full backlog “when supplied” | **This document** (files were supplied) |

---

## Classic done — do not re-litigate

Treat as **done** on classic `main` unless rebuild regresses them: rectangular + ortho + 45° draw, snap/guides, rename/type/colour, undo/redo labels, multi-floor + stairs MVP, PNG/PDF/SVG export paths, project metadata baselines, measurement display toggle. Rebuild re-implements against the new geometry model rather than rewriting production in place.

---

## Maintenance

- Update counts when a milestone checkpoint lands.
- Prefer editing **this table** over re-importing raw ChatGPT exports.
- Narrative plan stays in [REBUILD_PLAN.md](./REBUILD_PLAN.md); as-built map stays in [FEATURE_INVENTORY.md](./FEATURE_INVENTORY.md).
