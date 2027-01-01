# [s]paceforge rebuild plan

**Product:** [s]paceforge (spaceforge.app)  
**Owner:** Alasdair Page  
**Document type:** Discovery and planning only (no production or `main` changes in this work)  
**Companion docs:** [FEATURE_INVENTORY.md](./FEATURE_INVENTORY.md) · [GEOMETRY_MODEL.md](./GEOMETRY_MODEL.md)  
**Verified against:** `main` @ v0.81.2 (`bde7600`), geometry branches, ChatGPT rebuild handover, 169-release implementation record.

---

## Executive summary

The current app is a strong **2D sketching instrument** with real projects, exports, feedback and admin analytics. It cannot honestly do **thick walls**, **Redrow-style 2.5D**, or a **3D walk-through**, because rooms are flat polygons and walls are not shared physical objects. Two thickness/2.5D attempts stalled for that reason.

**Recommendation:** rebuild the **geometry and view pipeline** from first principles on the **same product foundation** (Next.js App Router, TypeScript, Zustand, PixiJS for 2D, Supabase for persistence/auth later, Vercel). Add **three.js via React Three Fiber** for 3D. Keep the brand, interaction feel and Rory Sutherland behavioural product habits. Do **not** try to evolve `Room.points` into CAD by another branch of patches.

Milestone 1 should be a **playable vertical slice**: draw → real thick walls → 2.5D view → walk inside — even if furniture, billing and sharing are still thin.

---

## 1. Product philosophy (keep explicit)

Designing a home should feel as easy as a **1990s game level editor** (DCK), as calm as **Figma / Linear**, as snappy as **Mural** — not as heavy as CAD.

**Rory Sutherland lens (non-negotiable for the rebuild):**

- Prefer **behavioural value** over feature count.
- Earn **trust** with a fast first success (blank → recognisable home quickly), then add **delight**.
- Private pride beats public swagger: “You found this early”, not “You’re an early adopter”.
- Expectation-anchored feedback (“Was that easier than you expected?”) over generic ratings.
- Free users must be able to **finish a credible home**; paid tiers buy presentation, scale and presence (2.5D polish, walk-through depth, exports, brand).
- Upsells explain a benefit; they do not shame a limit.
- Avoid loud gamification, dark patterns and CAD intimidation.

If a milestone ships capability without that feeling, it is not done.

---

## 2. Audit conclusions

### 2.1 What works today

- Orthogonal (+ 45°) room drawing, editing, openings, furniture, multi-floor chrome, undo, projects, PNG/SVG/PDF export, anonymous save, feedback loop, admin analytics.
- PixiJS canvas performance and the interaction contract are the crown jewels.

### 2.2 What is half-built or misleading

- Tier flags for 2.5D / 3D / cloud sync without matching product behaviour.
- Stairs that clone room shapes onto the next floor.
- Wall thickness and 2.5D only on paused/feature branches.
- Monetisation config without billing.
- Supabase used, but local-first + service role + no RLS in repo SQL.

### 2.3 What broke the thickness attempts

Room outlines stayed authoritative; thickness was inferred or duplicated per room; junctions became special cases; walls went stale; openings did not cut solids. Full post-mortem in [GEOMETRY_MODEL.md](./GEOMETRY_MODEL.md).

### 2.4 Stack judgment

| Layer | Keep / change | Verdict |
|---|---|---|
| Next.js + React + TS on Vercel | **Keep** | Sound. One app for marketing, editor, APIs, admin. |
| Zustand | **Keep** | Good for editor actions; split document kernel from UI store. |
| PixiJS 8 for 2D | **Keep** | Right tool for grid, handles, overlays, crisp plan editing. |
| Tailwind + shadcn/Vaul | **Keep** | Matches calm UI; preserve responsive dialog→drawer. |
| Supabase Postgres | **Keep, harden** | Fine as managed Postgres. Add proper Auth for accounts, RLS (or equivalent tenancy), migrations-as-code. Prefer official client later; raw fetch is not a reason to leave. |
| IndexedDB local-first | **Keep for MVP** | Cheap, resilient, on-brand for “just start drawing”. |
| three.js + React Three Fiber | **Add for 3D** | Best fit for browser walk-through (WASD + pointer lock), shared community, collision, glTF later. Plain three.js without R3F is possible; R3F speeds React integration. **PlayCanvas / Babylon** are optional alternatives — not required. |
| Evolve room polygons into thickness | **Reject** | Third attempt would stall the same way. |
| Big-bang rewrite of all chrome | **Reject** | Rebuild the kernel and views; reuse brand and interaction DNA. |

**Cheap to run:** stay on Vercel + Supabase free/pro tiers; do export and 3D **client-side**; avoid always-on game servers; use Stripe only when charging; keep analytics events lean.

---

## 3. Target geometry (summary)

Centre-line **walls with thickness**, shared **nodes**, **openings on walls**, **rooms derived** from enclosed loops, **floors/levels** with elevation. Defaults: **300 mm external**, **150 mm internal**. Mitres at corners; splits at T-joins.

One solid builder feeds:

1. 2D editor  
2. PNG / SVG / PDF  
3. Redrow-style 2.5D extruded plan  
4. First-person 3D walk-through  

Details, stalled-branch lessons and the litmus-test fixture: [GEOMETRY_MODEL.md](./GEOMETRY_MODEL.md).

---

## 4. Monetisation

### 4.1 Confirm the draft tiers

Prices below match the ChatGPT handover draft (April 2026 intent). **They are not in `package.json` or Stripe** — only feature flags live in code. Refine before launch; the structure is sound.

| Tier | Monthly (draft) | Annual idea | Projects | Floors | Role |
|---|---|---|---|---|---|
| **Free** | £0 | — | 2 | 1 | Build and explore; finish a usable home; standard PNG; public share later |
| **Pro** | **£12** | ~£120 (10 months) | Unlimited | 3 | Refine and present; hi-res PNG, PDF, multi-floor, private links, **walk-through**, interactive/ nicer 2.5D |
| **Studio** | **£29** | ~£290 | Unlimited | 6 | Agency scale; SVG, white-label, batch, CAD later, client profiles |
| **Education** | **£6** | ~£60 | Unlimited | 6 | Non-commercial creative access near Studio formats; **no** agency white-label |

**Refinements recommended:**

1. **2.5D static preview on Free** (trust + delight) — limited camera, watermark or “[s]paceforge” signature retained. Aligns with current flag intent and Rory “finish a home”.
2. **Walk-through on Pro+** (the “play your house” moment). Optional one-shot Free demo was discussed historically; prefer a short Free peek only if it does not cheapen Pro.
3. **SVG + CAD on Studio/Education**, not Pro — keeps Pro simple for homeowners.
4. **Server-enforce** project/floor/export entitlements; client flags are UX only today.
5. **Education** needs a verification story (.ac.uk / teacher code) before public sale — otherwise it becomes a discount leak.
6. Keep essential furniture categories free; gate *variants / packs / white-label*.

### 4.2 Billing and entitlements (Supabase + Stripe)

Proposed cheap path:

```text
Stripe Checkout / Customer Portal
        ↓ webhooks
Supabase tables: customers, subscriptions, entitlements
        ↓
Next.js API reads entitlement for app_user (or auth user)
        ↓
Editor upsells + server-side limit checks
```

Suggested tables (additive):

- `auth` users (Supabase Auth) linked to `app_users.auth_user_id` for upgrade-from-anonymous.
- `billing_customers` (stripe customer id ↔ user).
- `subscriptions` (status, price, period).
- `entitlements` (tier, max_floors, max_projects, feature flags snapshot).

Rules:

- Anonymous users stay Free via local + server defaults.
- On login/checkout, merge anonymous projects into the account (token migration).
- Webhooks are the source of truth; do not trust the browser for paid exports forever (watermark or server stamp if abused).
- No Seat-heavy Teams until Studio demand is real — keeps ops cheap.

`/upgrade` should become a real pricing page + Checkout, replacing the dead link in today’s upsell dialog.

---

## 5. Phased rebuild plan

### Guiding sequence

Kernel → draw → thickness correct → 2.5D → walk → harden → monetise → share.

### Milestone 0 — Foundations (docs + harness)

- Lock geometry decisions (see §8).
- New package layout: `geometry/` pure TypeScript (nodes, walls, rooms, solids, openings) with **tests** (today’s repo has no test script).
- Document migration stance for v0.81 projects.
- Keep shipping bugfixes on `main` only if needed; rebuild on a long-lived branch or new app folder without breaking spaceforge.app until cutover.

### Milestone 1 — Playable MVP (end-to-end)

**Goal:** a newcomer draws a small home with real walls, sees a Redrow-like 2.5D view, and walks through it in the browser.

Must include:

1. Draw closed orthogonal rooms (forgiving closure, snap, undo).
2. Centre-line walls with **300 / 150** thickness, mitred corners, T-joins, no double walls.
3. At least doors on walls (windows nice-to-have).
4. Clear dimension readouts (metric).
5. Top-down 2D editor in Pixi using derived solids.
6. Toggle or export **2.5D extruded plan** from the same solids.
7. **First-person walk-through** (WASD + mouse look), basic collision, neutral materials, openings as passages.
8. Local project save/reload (IndexedDB fine).
9. Brand chrome: wordmark, calm UI, one feedback affordance.

Explicitly **out** of M1: Stripe, sharing, gallery, CAD, full furniture set, multi-floor complexity, imperial polish, admin rebuild.

**Exit test:** the litmus fixture in GEOMETRY_MODEL §12 plus “father can draw a house without a manual”.

### Milestone 2 — Editor parity (trust)

- Bring across the best v0.81 interactions: label move, fit, guides, inspector, room types/colours, history labels, mobile drawers.
- Windows, more furniture basics, measurements polish.
- Multi-floor with elevations; stairs that do **not** force cloned room shapes.
- PNG/SVG/PDF from the new solids (parity with current export options).
- Anonymous cloud sync restored on hardened Supabase schema + RLS.

### Milestone 3 — Delight and revenue

- Stripe entitlements; pricing page; upgrade migration from anonymous.
- Pro walk-through quality (lighting, eye height, touch controls).
- Free 2.5D vs Pro interactive presentation split.
- Expectation feedback + Early Explorer carried over.
- Private share links; optional public gallery later.

### Milestone 4 — Scale (Studio)

- White-label exports, brand profiles, batch export, DXF.
- Collaboration only when the kernel is boringly stable.

---

## 6. Prioritised backlog (carry-over)

### P0 — Milestone 1

- [ ] Pure wall-graph kernel + tests  
- [ ] Draw → walls → rooms derivation  
- [ ] Mitre / T-join solids  
- [ ] Door openings cutting solids  
- [ ] Pixi 2D renderer on solids  
- [ ] 2.5D view from solids  
- [ ] R3F walk-through + collision  
- [ ] Local persistence  

### P1 — shortly after M1

- [ ] Windows; wall thickness overrides  
- [ ] Export PNG/SVG/PDF parity  
- [ ] Room types/colours; rename; delete  
- [ ] Dimension convention UI (clear vs overall)  
- [ ] Supabase schema + RLS + anonymous sync  
- [ ] Multi-floor elevations + non-cloning stairs  

### P2 — product & monetisation

- [ ] Stripe + entitlements + `/upgrade`  
- [ ] Server-side floor/project/export gates  
- [ ] Feedback prompt + Early Explorer  
- [ ] Share links  
- [ ] Imperial display polish  

### P3 — parked (still valuable later)

- [ ] Gallery / remix  
- [ ] Underlay tracing  
- [ ] CAD (DXF), IFC  
- [ ] Agency white-label  
- [ ] Arbitrary angles / curves  
- [ ] Real-time collaboration  

### Explicitly do not carry

- Inferred thickness from polygon gaps  
- Per-room duplicated wall arrays as truth  
- Service-role-only tenancy as the forever model  
- Loud public gamification  
- Gameplay requirements beyond walking the design  

---

## 7. Risks

| Risk | Why it matters | Mitigation |
|---|---|---|
| Dimension convention undecided | Migration and trust (“my room shrank”) | Decide before M1 coding; warn on import |
| Scope greed (CAD + billing + 3D at once) | Same stall pattern as 2026 | Protect M1 vertical slice |
| Monolithic canvas returns | Unmaintainable for AI + human | Enforce pure `geometry/` module |
| 3D performance on mobile | Walk-through is the magic moment | Budget polys; progressive quality; desktop-first M1 |
| Anonymous token loss | Angry “my houses vanished” | Early account upgrade prompts after first success |
| Entitlements only in the client | Revenue leakage | Server checks for paid exports / floors |
| Education tier abuse | Margin erosion | Verification before marketing Education |
| Cutover regret | Users loved v0.81 feel | Parallel preview deploy; side-by-side interaction QA |
| Over-faith in briefs | Docs named in chats are missing; flags ≠ features | Code-verified inventory in this folder |

---

## 8. Decisions needed from Alasdair

Please answer these; they change the kernel and the commercial shape.

1. **Dimension default:** clear internal (recommended), centre-line, or external overall?  
2. **Legacy projects:** attempt auto-migration of v0.81 polygons, or freeze old app as “classic” read-only and start fresh documents?  
3. **MVP angles:** orthogonal only for M1, or keep 45° from day one?  
4. **Free 2.5D:** static preview for everyone (recommended), or hold 2.5D for paid?  
5. **Walk-through gating:** Pro+ only, or a one-time Free peek?  
6. **Prices:** confirm £12 / £29 / £6 or revise before Stripe wiring.  
7. **Accounts:** when must someone create a real login — before cloud sync, before share, or only at checkout?  
8. **Cutover:** replace `main` in place on one domain, or `classic.spaceforge.app` + new app until parity?  
9. **Education:** ship with Pro/Studio first, or invest in .ac.uk verification now?  
10. **Brand fonts:** keep Inter + JetBrains Mono measurements, or revisit (Inter conflicts with the “avoid default AI stacks” taste rule on marketing pages only)?

If you do not want to decide everything up front: **say so and accept the recommendations** (clear dimensions, migrate with warning, orthogonal+45°, Free static 2.5D, Pro walk-through, draft prices, login at share/checkout, preview deploy, Education later, keep measurement mono).

---

## 9. Suggested working agreement for rebuild agents

- One vertical concern per PR; changelog honesty.  
- Geometry changes require tests on the litmus fixture.  
- No new feature flag that pretends a view exists.  
- Prefer extending shadcn/Vaul over one-off modal systems.  
- Speak to the product in British English in user-facing copy.  
- When stuck on junctions, fix the kernel — do not patch the renderer.

---

## 10. What this PR contains

Planning documents only:

- `docs/REBUILD_PLAN.md` (this file)  
- `docs/FEATURE_INVENTORY.md`  
- `docs/GEOMETRY_MODEL.md`  

No application code, dependency, or production configuration changes.
