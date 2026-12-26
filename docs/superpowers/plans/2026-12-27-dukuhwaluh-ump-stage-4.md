# Dukuhwaluh UMP Stage 4 Implementation Plan

Pelaksanaan 27 Desember 2026 mengikuti urutan potong landmark dari instruksi terakhir. Koordinat dan bukti akhir ada di [riset Tahap 4](../../research/ump-dukuhwaluh.md). Titik kamera timur dalam contoh di bawah adalah akses lain; foto primer dan dua jalur pendekat OSM menetapkan gerbang utama di barat laut. Implementasi dibukukan dalam satu commit Tahap 4. Handoff yang merekam hash implementasi memakai commit dokumentasi tersendiri.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Complete the final ordered detailing stage for Kampus I UMP in Dukuhwaluh without changing the 3,363-building dataset or inventing unverified identities.

**Architecture:** Reuse the existing procedural Three.js landmark builder and exact OSM bespoke footprints. Add deterministically positioned UMP landmark groups, preserve generic building counts through existing bespoke exclusion patterns, and add small pure coordinate tests plus browser verification captures.

**Tech Stack:** JavaScript ES modules, Three.js, Node test runner, Vite, Playwright-core Chrome verification.

**Spec:** `AGENTS.md` and the UMP research in `docs/research/ump-dukuhwaluh.md`.

## Global Constraints

- Preserve all 3,363 Dukuhwaluh buildings and 182 OSM road segments.
- Keep Baturraden absent from the active render and HUD.
- Do not modify raw OSM or Overture files.
- Use exact `w211424676` and `w863181568` footprints without moving raw geometry.
- No `Math.random`, no flat PNG signage, no invented tenant/signage.
- Five 2017 photos are basic shape/name references only; `#13` remains `UNKNOWN`.
- No tunnel/bridge geometry may be invented for an untagged water crossing.

## Review Focus

- Roads must remain visible and reachable around the exact UMP frontage and internal roundabouts.
- Bespoke and generic building counts must remain unchanged at 3,363 after adding landmark geometry.
- Masjid and tower must resolve to their existing OSM footprints rather than guessed replacements.
- 2017-only evidence must not leak as verified 2026 color or identity.
- Browser verification must remain free of console/page errors and must capture the intended UMP views.

---

### Task 1: Lock UMP placement and evidence into tests

**Files:**
- Create: `tests/purwokerto-dukuhwaluh.test.mjs`
- Modify: `docs/research/ump-dukuhwaluh.md`

**Interfaces:**
- Consumes: `public/data/districts/dukuhwaluh.json`, `public/data/bespoke-shapes.json`.
- Produces: deterministic assertions for UMP footprints, roads, building count, and `UNKNOWN` evidence boundaries.

- [ ] **Step 1: Write coordinate/count tests in `tests/purwokerto-dukuhwaluh.test.mjs`**

```js
test('Kampus I UMP retains exact bespoke footprints and building count', () => {
  assert.equal(district.buildings.length, 3363);
  assert.equal(district.roads.length, 182);
  assert.equal(masjid.cx, 4228.5);
  assert.equal(masjid.cz, -1253);
  assert.equal(tower.cx, 4231.9);
  assert.equal(tower.cz, -1115.3);
});
```

Add assertions that the northern roundabout is `4186,-1093`, the southern roundabout is `4182.5,-1259.8`, the map field excludes the eastern `x>4253` boundary takik, and no mapped UMP building footprint overlaps a mapped road.

- [ ] **Step 2: Run `node --test tests/purwokerto-dukuhwaluh.test.mjs`**

Expected: FAIL until the test is added or until the placement export/assertions exist.

- [ ] **Step 3: Add focused placement helpers only if needed**

Prefer direct JSON assertions with no new production API. Do not introduce abstractions solely for tests.

- [ ] **Step 4: Update `docs/research/ump-dukuhwaluh.md` with the 2026/2017 evidence matrix**

Record 2026 photo evidence, 2017 limited references, exact XZ placements, boundary gap, orientation correction, and remaining `UNKNOWN` items.

- [ ] **Step 5: Run test and verify it passes**

Run: `node --test tests/purwokerto-dukuhwaluh.test.mjs`
Expected: PASS.

- [ ] **Step 6: Commit research and tests**

```bash
git add tests/purwokerto-dukuhwaluh.test.mjs docs/research/ump-dukuhwaluh.md
git commit -m "test: lock Dukuhwaluh UMP evidence and placement"
```

### Task 2: Add the main UMP campus façade and landscape block

**Files:**
- Modify: `src/world/landmarks/outer-landmarks.js:416-565`
- Test: `tests/purwokerto-dukuhwaluh.test.mjs`

**Interfaces:**
- Consumes: `getShapeRing`, `ringBounds`, `extrudePolygonMesh`, `extrudePolygonRim`, `make3DChannelSign`, existing UMP materials.
- Produces: enriched `landmark-ump-dukuhwaluh` Three.js group with gate, office, hall, field, tower, masjid, Baedhowi, and supporting landscape.

- [ ] **Step 1: Add the exact-lot field and plaza assets inside the existing UMP block**

Place the eastern green field near `X=4283..4377, Z=-1248..-1107`, keep it separate from the active village boundary takik, and add paving, kerb, hedge, and varied trees. Keep existing OSM roads outside the added plaza bodies.

- [ ] **Step 2: Replace the generic central lawn only where it obscures the 2026 UMP composition**

Use the existing lawn zones as a base. Remove no building and do not alter any road geometry.

- [ ] **Step 3: Add Gerbang Utama UMP**

Model the blue two-arched portal, centre emblem, satpam, left dark display, right name wall, tall UMP totem, poles, paving, and 3D channel copy at Jl. KH Ahmad Dahlan. Use `#14539a` and no tenant or logo guesswork beyond the verified UMP identity.

- [ ] **Step 4: Add Kantor Pusat UMP**

Build a three-storey cream stone and blue-glass mass near the gate, with the verified `KANTOR PUSAT UMP` channel sign, brown roof, flat canopy, entrance canopy, circular paving, and stone planters.

- [ ] **Step 5: Add Gedung Serbaguna and round fountain garden**

Build the blue-glass drum and cream/salmon wings near the west side of the eastern field, with the `GEDUNG SERBAGUNA` 3D sign, round pool, kerb, fountains, flowers, and 3D `WE ARE UMP` background lettering.

- [ ] **Step 6: Upgrade Masjid K.H. Ahmad Dahlan**

Keep `w211424676` exact. Retain the square exact OSM footprint, add the 2026 blue-white two-tier tower geometry, blue-white facade, carved fence, apron, and fountain elements. Do not claim an exact current dome count if the evidence is still uncertain.

- [ ] **Step 7: Upgrade UMP Tower and Baedhowi placement**

Keep `w863181568` exact, retain 41.1 m roof / 53.3 m crown, and refine the sign/facade geometry. Place Baedhowi north of the tower from the 2026 aerial evidence; use its verified faceted panels, yellow zigzag ornaments, green glass, cream fins, and `GEDUNG PROF. BAEDHOWI` sign.

- [ ] **Step 8: Add east-campus Auditorium and 2017-only reference masses**

Place Auditorium near `X=4387..4455, Z=-1172..-1118`; only model the 2017-known basic sloping-grey-mass and sign because exact current color is not independently verified. Place Technik, Gedung Q, `#13` without name, and Pendaftaran in the west/central core only where supported by the 2017/2026 evidence; keep unknown identity and current-color fields as `UNKNOWN`.

- [ ] **Step 9: Run test and focused source check**

Run: `node --test tests/purwokerto-dukuhwaluh.test.mjs`
Expected: PASS.

Run: `npm test -- --test-name-pattern=dukuhwaluh` only if Node forwards patterns; otherwise run `npm test`.

- [ ] **Step 10: Commit landmark implementation**

```bash
git add src/world/landmarks/outer-landmarks.js tests/purwokerto-dukuhwaluh.test.mjs
git commit -m "feat: detail Kampus I UMP Dukuhwaluh"
```

### Task 3: Extend browser targets and local labels

**Files:**
- Modify: `src/ui/hud.js`
- Modify: `scripts/verify-browser.mjs`
- Test: `tests/purwokerto-dukuhwaluh.test.mjs`

**Interfaces:**
- Consumes: existing preset and label APIs.
- Produces: UMP verification targets and concise HUD copy.

- [ ] **Step 1: Add UMP verification target names**

Add five named selections to `verify-browser.mjs`: `b5-gerbang-ump`, `b5-kantor-serbaguna`, `b5-masjid-tower`, `b5-baedhowi-lapangan`, and `b5-dukuhwaluh-far`.

- [ ] **Step 2: Keep the existing `dukuhwaluh` preset as the stable context preset**

Do not replace the established preset target `[4232, umpY+18, -1123]`; use explicit `point:` targets only for close views.

- [ ] **Step 3: Add only verified labels**

Preserve `UMP Tower` and `Masjid K.H. Ahmad Dahlan`; add labels only for evidence-backed names already in the 2026/2017 photos.

- [ ] **Step 4: Run source checks**

Run: `npm test`
Expected: all tests pass.

- [ ] **Step 5: Commit verification and HUD changes**

```bash
git add src/ui/hud.js scripts/verify-browser.mjs tests/purwokerto-dukuhwaluh.test.mjs
git commit -m "test: add UMP Stage 4 browser targets"
```

### Task 4: Browser-inspect, complete full verification, and close the stage

**Files:**
- Modify: `docs/research/ump-dukuhwaluh.md`
- Modify: `HANDOFF.md`, `docs/08-handoff.md`, vault `08-handoff.md`
- Capture: `docs/screenshots/b5-*.png`

**Interfaces:**
- Produces: five UMP screenshots, full check evidence, Stage 4 commit, synchronized handoff files.

- [ ] **Step 1: Compile and run full checks**

Run: `npm run check`
Expected: tests PASS, performance audit PASS, geo audit PASS, Vite build PASS.

- [ ] **Step 2: Start the local verification server**

Run: `npm run dev`
Keep Vite on port 8098.

- [ ] **Step 3: Capture Stage 4 evidence**

Run:

```bash
node scripts/verify-browser.mjs docs/screenshots b5 dukuhwaluh
node scripts/verify-browser.mjs docs/screenshots b5 point:gerbang-ump:4250:-1198:obliqueSE:110
node scripts/verify-browser.mjs docs/screenshots b5 point:kantor-serbaguna:4278:-1235:obliqueSE:95
node scripts/verify-browser.mjs docs/screenshots b5 point:masjid-tower:4228:-1190:obliqueSE:120
node scripts/verify-browser.mjs docs/screenshots b5 point:baedhowi-lapangan:4238:-1130:obliqueSE:120
```

- [ ] **Step 4: Inspect screenshots against UMP photos and JakSim reference**

Verify the gate, office/hall, masjid/tower, Baedhowi/field, and far campus views. Remove temporary screenshots outside `docs/screenshots`; keep only approved `b5-*` evidence.

- [ ] **Step 5: Update research evidence and three handoffs**

Record stage hash, screenshot paths, 3,363 Dukuhwaluh building count, 92,062 active building total, remaining `UNKNOWN` items, and verification status. Make all three handoff files byte-identical.

- [ ] **Step 6: Verify synchronized handoffs and clean git state**

Run SHA-256 for the three handoffs and `git status --short`.
Expected: three SHA-256 values match and no unintended files remain.

- [ ] **Step 7: Commit Stage 4 final state**

```bash
git add docs/research/ump-dukuhwaluh.md docs/screenshots/b5-*.png HANDOFF.md docs/08-handoff.md
git -C "C:/Users/marsa_kumara/Documents/Obsidian Vault/PwtMiniatur" add 08-handoff.md
git commit -m "feat: complete Dukuhwaluh UMP Stage 4 detailing"
```

- [ ] **Step 8: Stop and report**

Do not enter any new polishing stage. Report the Stage 4 commit hash, Stage 3 hash, building counts, screenshot paths, `UNKNOWN` items, and the last verification result. Wait for explicit Paduka Raja approval before further work.
