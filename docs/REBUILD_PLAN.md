# [s]paceforge rebuild plan

**Product:** [s]paceforge (spaceforge.app)  
**Owner:** Alasdair Page  
**Document type:** Discovery and planning only (no production or `main` changes in this work)  
**Companion docs:** [FEATURE_INVENTORY.md](./FEATURE_INVENTORY.md) · [GEOMETRY_MODEL.md](./GEOMETRY_MODEL.md)  
**Verified against:** `main` @ v0.81.2 (`bde7600`), geometry branches, ChatGPT rebuild handover, 169-release implementation record.  
**Decisions updated:** January 2027 (Alasdair answers + new requirements A–E).

---

## Executive summary

The current app is a strong **2D sketching instrument** with real projects, exports, feedback and admin analytics. It cannot honestly do **thick walls**, **Redrow-style 2.5D**, or a **3D walk-through**, because rooms are flat polygons and walls are not shared physical objects. Two thickness/2.5D attempts stalled for that reason.

**Recommendation:** rebuild the **geometry and view pipeline** from first principles on the **same product foundation** (Next.js App Router, TypeScript, Zustand, PixiJS for 2D, Supabase, Vercel). Add **three.js via React Three Fiber** for 3D. Keep the brand, interaction feel and Rory Sutherland behavioural product habits. Do **not** try to evolve `Room.points` into CAD by another branch of patches.

**Milestone 1** is a playable vertical slice: draw (right angles + 45°) → real thick walls → **2.5D on Free** → **WASD walk-through on Pro, Studio and Education**.

**Cutover (plain):** With no real users beyond Alasdair, build and test on a preview deployment, then replace the live site in place when Milestone 1 feels right.

---

## 1. Product philosophy (keep explicit)

Designing a home should feel as easy as a **1990s game level editor** (DCK), as calm as **Figma / Linear**, as snappy as **Mural** — not as heavy as CAD.

**Rory Sutherland lens (non-negotiable for the rebuild):**

- Prefer **behavioural value** over feature count.
- Earn **trust** with a fast first success (blank → recognisable home quickly), then add **delight**.
- Private pride beats public swagger: “You found this early”, not “You’re an early adopter”.
- Expectation-anchored feedback (“Was that easier than you expected?”) over generic ratings.
- Free users must be able to **finish a credible home** (including **2.5D**); paid tiers buy scale, presentation depth and the **3D walk-through**.
- Upsells explain a benefit; they do not shame a limit.
- Avoid loud gamification, dark patterns and CAD intimidation.

If a milestone ships capability without that feeling, it is not done.

---

## 2. Audit conclusions

### 2.1 What works today

- Orthogonal (+ 45°) room drawing, editing, openings, furniture, multi-floor chrome, undo, projects, PNG/SVG/PDF export, anonymous save, feedback loop, admin analytics.
- PixiJS canvas performance and the interaction contract are the crown jewels.
- Metric/imperial **labelling** and some region-aware opening widths exist; snap/typed imperial input is incomplete (see [GEOMETRY_MODEL.md](./GEOMETRY_MODEL.md) §3).

### 2.2 What is half-built or misleading

- Tier flags for 2.5D / 3D / cloud sync without matching product behaviour.
- Client-only `NEXT_PUBLIC_DEV_SUBSCRIPTION_MODE` tier switcher (easy to abuse if ever left on).
- Stairs that clone room shapes onto the next floor.
- Wall thickness and 2.5D only on paused/feature branches; open PR [#147](https://github.com/aloo-singh/spaceforge/pull/147) still proposes per-room wall objects.
- Monetisation config without billing.
- Supabase used, but local-first + service role + no RLS in repo SQL.

### 2.3 What broke the thickness attempts

Room outlines stayed authoritative; thickness was inferred or duplicated per room; junctions became special cases; walls went stale; openings did not cut solids. Full post-mortem: [GEOMETRY_MODEL.md](./GEOMETRY_MODEL.md).

### 2.4 Stack judgment

| Layer | Keep / change | Verdict |
|---|---|---|
| Next.js + React + TS on Vercel | **Keep** | Sound. One app for marketing, editor, APIs, admin. |
| Zustand | **Keep** | Good for editor actions; split document kernel from UI store. |
| PixiJS 8 for 2D | **Keep** | Right tool for grid, handles, overlays, crisp plan editing. |
| Tailwind + shadcn/Vaul | **Keep** | Matches calm UI; preserve responsive dialog→drawer. |
| Supabase Postgres + Auth | **Keep, harden** | Fine as managed Postgres. Add Auth for paid accounts, RLS (or equivalent tenancy), migrations-as-code. Prefer official client later; raw fetch is not a reason to leave. |
| IndexedDB local-first | **Keep for Free / MVP** | Cheap, resilient, on-brand for “just start drawing”. |
| three.js + React Three Fiber | **Add for 3D** | Best fit for browser walk-through (WASD + pointer lock). |
| Evolve room polygons into thickness | **Reject** | Third attempt would stall the same way. |
| Merge PR #147 as the geometry foundation | **Reject** | Per-room walls recreate dual sources of truth. Close after this plan merges (§E). |

**Cheap to run:** stay on Vercel + Supabase; do export and 3D **client-side**; avoid always-on game servers; use Stripe only when charging; keep analytics lean.

---

## 3. Target geometry (summary)

Centre-line **walls with thickness**, shared **nodes**, **openings on walls** (width + sill + height), **rooms/sectors derived** from enclosed loops, **floors/levels** with elevation. Defaults: metric **300 / 150 mm**; imperial US **7 in / 4½ in**. Mitres at corners; splits at T-joins. Schema allows **any plan angle**; Milestone 1 tools offer right angles + 45°.

One solid builder feeds:

1. 2D editor  
2. PNG / SVG / PDF  
3. Redrow-style 2.5D extruded plan (**Free**, adjustable later)  
4. First-person 3D walk-through (**Pro, Studio, Education**)

Details: [GEOMETRY_MODEL.md](./GEOMETRY_MODEL.md).

---

## 4. Locked product decisions (January 2027)

| # | Topic | Decision |
|---|---|---|
| 1 | Dimensions | Measure the **clear internal** size of a room by default. |
| 2 | Legacy projects | **Freeze classic** (v0.81) as read-only; **no migration**. No real users besides Alasdair, so migration risk is minimal. |
| 3 | Angles | Milestone 1: **right angles + 45°**. Later: DCK-style node editing at **any angle** — the geometry model must not box that in. |
| 4 | 2.5D | **Included in Free** (can be adjusted later). |
| 5 | 3D walk-through | **Pro, Studio and Education** only. Use that plain wording (not “Pro+”). |
| 6 | Prices | **Free**; **Pro £12/mo**; **Studio £29/mo**; **Education £6/mo**. Annual on every paid tier = **12 months for the price of 10** (Pro £120/year, Studio £290/year, Education £60/year). |
| 7 | Accounts | **Required for paid tiers** (account **before** Stripe Checkout session). **Optional for Free**, with a Rory-style nudge to create an account so projects follow the person (§4.3). |
| 8 | Cutover | Preview first, then **replace the live site in place**. Classic v0.81 afterwards lives in **git history only** — no separate classic URL. |
| 9 | Education | **Verification later** — do not block Pro/Studio on it. |
| 10 | Fonts | **Keep JetBrains Mono** (chosen deliberately). Inter may be revisited later. |
| 11 | Imperial defaults | Follow **US residential practice** (not neat 12″/6″). See [GEOMETRY_MODEL.md](./GEOMETRY_MODEL.md) §3 — exterior **7 in**, interior **4½ in**. |
| 12 | Security before beta | **Supabase RLS (and storage policies) on every table and bucket** before any real users / private beta. |
| 13 | Go-to-market | First audience: **UK new-build buyers**. Milestone 1 → unpaid private beta of **5–10** people (neighbours in new builds + work colleagues). No target dates; pace follows usage and Grok Build allowance — keep milestones lean and cheap. |
| 14 | Pricing vs Planner 5D | **Open item** — revisit later against Planner 5D (~$59.99/year). **Do not change** the locked £12 / £29 / £6 figures until that review. |
| 15 | Full ChatGPT backlog | `space_forge_backlog.md` (~2,116 lines) and `space_forge_tier_feature_canvas.md` are **not** in-repo yet (only summarised in the handover). **Merge them into the plan when Alasdair supplies the files.** |

---

## 4.1 Confirmed tiers and gating

| Tier | Monthly | Annual (12 for 10) | Projects | Floors | 2.5D | 3D walk-through | Role |
|---|---:|---:|---:|---:|---|---|---|
| **Free** | £0 | — | 2 | 1 | Yes | No | Build and explore; finish a usable home; standard PNG; public share later |
| **Pro** | £12 | £120 | Unlimited | 3 | Yes | Yes | Refine and present; hi-res PNG, PDF, multi-floor, private links, walk-through |
| **Studio** | £29 | £290 | Unlimited | 6 | Yes | Yes | Agency scale; SVG, white-label, batch, CAD later, client profiles |
| **Education** | £6 | £60 | Unlimited | 6 | Yes | Yes | Non-commercial creative access near Studio formats; **no** agency white-label |

Also:

- **SVG + CAD** on Studio and Education, not Pro.
- **Server-enforce** project/floor/export/walk-through entitlements.
- Essential furniture categories stay free; gate variants / packs / white-label.
- Education verification is a later gate, not a launch blocker for the tier definition.

---

## 4.2 Billing and entitlements (Supabase + Stripe)

```text
Stripe Checkout / Customer Portal
        ↓ webhooks
Supabase: customers, subscriptions, entitlements
        ↓
Next.js API resolves effective tier for the user
        ↓
Editor UX + server-side limit checks
```

Suggested tables (additive):

- Supabase Auth users linked to `app_users.auth_user_id`.
- `billing_customers`, `subscriptions`, `entitlements` (tier, limits, feature snapshot).
- Optional `entitlement_overrides` for admin/dev tier switching (§B).

Rules:

- Free may stay anonymous (client token + local/cloud Free entitlements).
- Paid checkout **requires** a real account; anonymous work is claimed/merged first.
- Stripe webhooks are the source of truth for paid status.
- `/upgrade` becomes a real pricing page + Checkout.

---

## 4.3 Accounts: anonymous Free → paid account (feasibility)

**Yes — feasible with Supabase**, and the recommended cheap path.

Two supported patterns (either is fine; pick one in implementation):

1. **Supabase anonymous Auth sessions** that later **link** email/OAuth / password on checkout, keeping the same Auth user id and thus the same `app_users` row and projects.  
2. **Today’s client-token `app_users`**, then on checkout create a real Auth user, set `auth_user_id`, and **reassign / merge** projects from the anonymous token into that account inside one transaction.

Both preserve “keep my projects when I pay”. Paid routes refuse entitlement upgrades unless `auth_user_id` (or equivalent) is present. Free remains optional-account and local-first.

**Checkout rule (locked):** create / require the real account **before** opening the Stripe Checkout session.

### Free-account nudge (Rory-style)

Anonymous Free is allowed. The product should **invite** an account as a benefit, not a wall:

- After a first success (e.g. first room committed, or first save that mattered), a calm, dismissible prompt — not a modal trap.
- Copy angle: *“Keep this house with you”* / *“Open the same project on your laptop tomorrow”* — expectation of continuity, not fear of loss.
- Never block drawing, export of Free PNG, or 2.5D behind signup.
- Offer the nudge again gently after meaningful sessions; respect dismissal for the session/day.
- When they accept, link/merge the anonymous token into the new account so nothing vanishes (same path used later for paid checkout).

---

## 4.4 Security: RLS before any real users

Business Launch found **no RLS** in the committed SQL; floor plans reveal people’s homes. **Must-have before private beta:**

- Enable and test **Row Level Security** on every Supabase table (`app_users`, `projects`, analytics, feedback, billing, overrides, …).
- Policies for every **storage bucket** (if any thumbnails/assets move off inline data URLs).
- Stop relying on service-role-only filtering as the long-term tenancy model for user data.
- Add this as an explicit gate in Milestone 0 / early Milestone 2 — **before** inviting the 5–10 beta users.

---

## 4.5 Go-to-market and backlog supply

- **First audience:** UK new-build buyers (metric-first UX remains correct for beta).
- **Private beta:** 5–10 unpaid users after Milestone 1 is tryable; neighbours in new builds and work colleagues.
- **No calendar deadlines** in this plan — keep work lean and cheap relative to Grok Build allowance and real usage feedback.
- **Planner 5D pricing comparison** (~$59.99/year) is an **open commercial question**; leave list prices unchanged until revisited.
- When Alasdair provides `space_forge_backlog.md` and `space_forge_tier_feature_canvas.md`, fold the full register into these docs (today only the handover’s “Remaining feature register” and Appendix A summaries are available).

---

## B. Admin / dev tier switcher

**Requirement:** Alasdair must flip Free / Pro / Studio / Education in the UI to feel each tier, without a public client flag that real users can abuse.

**Design:**

| Layer | Behaviour |
|---|---|
| Real users | Effective tier = Stripe entitlement (or Free default). |
| Admin / dev override | Server-stored override on the signed-in admin (or allow-listed) user: `entitlement_overrides.tier`, expiry optional, audit log. |
| UI | Tier tabs/switcher visible only when `requireAdminUser()` (or a dedicated `TIER_PREVIEW_ADMINS` allow-list) succeeds — same spirit as today’s admin login, **not** `NEXT_PUBLIC_DEV_SUBSCRIPTION_MODE` baked into the public bundle as the only gate. |
| API | Every gated action reads **effective tier** = override ?? subscription ?? Free. |
| Safety | Overrides never appear in anonymous Free clients; production builds do not enable a world-readable env toggle as the sole control. |

Carry the calm UX of `DevSubscriptionTierSelector`, but move authority to the server.

---

## E. Open PR #147 (`feature/wall-objects-foundation`)

[#147](https://github.com/aloo-singh/spaceforge/pull/147) adds per-room `Wall` objects (`thicknessMm`, type, floor/ceiling heights, sides), migration, canvas stroke-in and inspector fields (v0.82.0 foundation). It is an ancestor of `feature/2.5d-export`.

| Reuse? | What |
|---|---|
| **Ideas yes** | Per-wall thickness and height fields; exposing them in an inspector; thinking of walls as objects |
| **Code/architecture no** | Walls nested under each room → duplicated party walls and stale geometry after move/resize |

**Verdict:** **Do not merge #147 into the rebuild path.** After this planning PR merges, **close #147** with a pointer to these docs. Scavenge field names if useful; rewrite ownership as shared floor-level walls (§ geometry model).

---

## 5. Phased rebuild plan

### Guiding sequence

Kernel (any-angle-capable) → draw (ortho + 45°) → thickness correct → openings with sill/height → 2.5D (Free) → walk (Pro/Studio/Education) → harden → monetise → stairs/sectors depth → share.

### Milestone 0 — Foundations

- Geometry kernel + tests (litmus fixture).
- Dual metric/imperial defaults table wired as data (UK metric + US imperial), not scattered magic numbers.
- Classic freeze note; preview-only deploys for rebuild work.
- Draft RLS policies in repo SQL (must be applied before beta — see Milestone 2 gate).

### Milestone 1 — Playable MVP (end-to-end) → then private beta

**Goal:** draw a small home with real walls, see 2.5D, and (on a paid/test tier) walk through it. Keep the slice lean.

Must include:

1. Draw closed **orthogonal and 45°** rooms (forgiving closure, snap, undo).
2. Centre-line walls with dual-default thickness, mitred corners, T-joins, no double walls; **clear** dimensions.
3. Doors (and preferably windows) with **width + sill + height** cutting solids.
4. Metric and imperial **display** from one mm store; region picks defaults.
5. Pixi 2D on derived solids.
6. **2.5D** from the same solids (available on Free).
7. **WASD walk-through** gated to Pro, Studio and Education (test via admin tier override).
8. Local project save/reload; calm Free **account nudge**.
9. Brand chrome; JetBrains Mono for measurements; one feedback affordance.

**First checkpoint (this delivery track):** drawing thick walls with clean junctions in 2D on a preview deploy — before 2.5D/walk-through.

Explicitly **out** of M1: Stripe checkout, sharing, gallery, CAD, full furniture, rich stair geometry, full sector height editing, Education verification, i18n, production cutover.

**Exit test:** litmus fixture in GEOMETRY_MODEL §13 plus “father can draw a house without a manual”.  
**After M1 tryable:** invite **5–10** unpaid private beta users (UK new-build neighbours + colleagues).

### Milestone 2 — Trust, sync, **RLS gate**

- Best v0.81 interactions carried across.
- Multi-floor elevations; stairs that do **not** clone rooms (straight flights first).
- PNG/SVG/PDF parity from new solids.
- Supabase schema + **RLS on every table and storage bucket** + anonymous Free sync + account link path ready for checkout.
- **Do not open private beta until RLS is verified.**

### Milestone 3 — Delight and revenue

- Stripe; pricing page; paid = real account; anonymous merge on upgrade.
- Admin tier override for QA.
- Walk-through quality pass.
- Feedback + Early Explorer.
- Private share links.

### Milestone 4 — Scale (Studio) + DCK depth

- White-label, brand profiles, batch, DXF.
- Any-angle node editing; richer sectors (steps, dropped ceilings).
- L / U / winder stairs; solid+cupboard / open-tread; Education verification when needed.

---

## 6. Prioritised backlog

### P0 — Milestone 1

- [ ] Pure wall-graph kernel + tests (any-angle capable)  
- [ ] **Checkpoint:** draw thick walls with clean junctions in 2D (preview)  
- [ ] Draw ortho + 45° → walls → rooms/sectors  
- [ ] Mitre / T-join solids; clear dimensions  
- [ ] Openings with sill + height cutting solids  
- [ ] Dual defaults table (UK metric / US imperial)  
- [ ] Pixi 2D + 2.5D (Free)  
- [ ] R3F walk-through gated to Pro, Studio, Education  
- [ ] Admin/dev server tier override  
- [ ] Local persistence + Free account nudge  

### P1 — shortly after M1 / before private beta

- [ ] **RLS + storage policies on every table/bucket (beta gate)**  
- [ ] Export PNG/SVG/PDF parity  
- [ ] Room types/colours; rename; delete  
- [ ] Anonymous Free sync + account link  
- [ ] Multi-floor elevations  
- [ ] Straight stairs between dissimilar floors  

### P2 — product & monetisation

- [ ] Stripe + entitlements + `/upgrade`  
- [ ] Server-side gates for floors/projects/exports/walk-through  
- [ ] Feedback prompt + Early Explorer  
- [ ] Share links  
- [ ] Imperial snap / typed input polish  

### P3 — later

- [ ] Any-angle DCK node editing  
- [ ] Sector height editing (steps, bulkheads)  
- [ ] L / U / winder / open-tread / undercroft stairs  
- [ ] Gallery / remix; CAD; white-label  
- [ ] Locale / language i18n  
- [ ] Education verification  

### Explicitly do not carry

- Inferred thickness from polygon gaps  
- Per-room duplicated wall arrays as truth (including merging #147 as-is)  
- Client-only public tier switcher as the real entitlement system  
- Silent migration of classic projects  
- Loud public gamification  
- Gameplay beyond walking the design  

---

## 7. Risks

| Risk | Why it matters | Mitigation |
|---|---|---|
| Scope greed (CAD + billing + 3D + stairs at once) | 2026 stall pattern | Protect M1 vertical slice |
| Orthogonal assumptions leak into the kernel | Blocks later DCK any-angle | Angle-generic mitres + tests off 45° |
| Monolithic canvas returns | Unmaintainable | Enforce pure `geometry/` module |
| 3D performance on mobile | Magic moment fails | Budget polys; desktop-first M1 |
| Anonymous token loss on Free | Lost houses | Gentle account prompts after first success; paid requires account |
| Entitlements only in the client | Revenue leakage + fake QA | Server effective-tier resolver + admin overrides |
| Education discount leak | Margin | Verification later, before marketing Education hard |
| Closing #147 without a note | Confusion | Close with link to this plan after merge |

---

## 8. Open items (few)

1. **Pricing vs Planner 5D** (~$59.99/year) — revisit later; keep £12 / £29 / £6 until then.  
2. **Full backlog merge** — when Alasdair supplies `space_forge_backlog.md` and `space_forge_tier_feature_canvas.md`.  
3. **9 ft ceiling as imperial default vs alternate** — table uses 8 ft default with 9 ft in the catalogue; confirm if new-build US skew should flip the default later.

---

## 9. Working agreement for rebuild agents

- One vertical concern per PR; changelog honesty.  
- Geometry changes require tests on the litmus fixture.  
- No feature flag that pretends a view exists.  
- Prefer extending shadcn/Vaul over one-off modal systems.  
- British English in user-facing copy.  
- When stuck on junctions, fix the kernel — do not patch the renderer.  
- Say **Pro, Studio and Education** for walk-through access — not “Pro+”.

---

## 10. What this PR contains

Planning documents only:

- `docs/REBUILD_PLAN.md` (this file)  
- `docs/FEATURE_INVENTORY.md`  
- `docs/GEOMETRY_MODEL.md`  

No application code, dependency, or production configuration changes.
