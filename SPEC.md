# Ayam Gepuk Monster — Build Spec

> **Project:** 3D scroll-story website for *Ayam Gepuk Monster*, a real ayam gepuk stall (client project, built by WYZX).
> **Concept:** A kampung night. An ordinary rooster in its reban eats a glowing cili padi, turns into the Monster, smashes out of the coop, stomps through the kampung, and fires up its outdoor kitchen. There the visitor picks a set from the real menu, the Monster cooks it in front of them, and the order goes out by WhatsApp.
> **Status:** Spec + first image set. No code yet. All 33 reference images (§9) and the HD logo were generated on 30 Nov 2026 with Nano Banana 2.1; see the manifest in §9.9.
> **Spec version:** 1.1 (30 Nov 2026)
> **Reference:** Structure and engineering rules follow `halo-orbital/SPEC.md`. Where this spec says "same as Halo", that spec's rule applies unchanged.

---

## 0. Assumptions and decisions

Where the brief left something open, this spec makes a call. Every call is listed here so it can be changed in one place.

| # | Topic | Decision |
|---|-------|----------|
| A1 | Framework | Vanilla TypeScript and Three.js, **not** React / R3F. Same reasoning as Halo: one page, one canvas, one master timeline. |
| A2 | Canvas model | One full-viewport `<canvas>` fixed behind the page. All text, menu, buttons and the order form are real HTML on top, never drawn in WebGL. |
| A3 | Two control modes | **Story (0 → 860vh)** is scrubbed by scroll, exactly like Halo: every value is a pure function of scroll progress `p`. **Kitchen (menu section onward)** is driven by clicks, not scroll: a small "Kitchen Director" plays cooking clips when the visitor changes the menu selection (§5). The two never control the same object at the same time. |
| A4 | Journey length | Desktop story = **860vh**, then Menu, Order, Lokasi and footer scroll normally. Mobile story = **0.7×** (602vh), same percentages. Shorter than Halo on purpose: this is a food stall, and hungry people want the menu. |
| A5 | Monster model | AI image → 3D, then auto-rigged. A character turnaround sheet (§9.2) is generated first, turned into a 3D mesh with an image-to-3D model, cleaned up in Blender, rigged with **Mixamo** (or ActorCore AccuRIG as a backup), with extra bones added by hand for comb, wattle, brows, beak and tail. Budget 1–2 days of cleanup; AI meshes are never production-ready straight out. |
| A6 | Transformation | **Two separate models**: a small rooster and the Monster. The swap happens inside a red-orange smoke burst that fully covers the frame for ~20vh, so no morphing between meshes is needed. |
| A7 | Language | **Bahasa Melayu only** in v1, in the casual voice of the menu board ("Pedas Padu, Confirm Berapi!"). All copy in one `copy.ts` so English can be added later. |
| A8 | Menu and prices | Taken from the client's menu board photo (Nov 2026): 3 proteins × 8 sets = **24 sets**, RM10–RM21. Stored as explicit prices in `menu.ts` (not computed), so the owner can change one price without breaking the others. Food sets only; drinks and extras are out of v1, but the data model allows more categories. |
| A9 | Ordering | **WhatsApp hand-off.** The visitor builds an order on the site, taps a button, and WhatsApp opens with the order pre-written to the stall's number. No server, no payment, no database. Plus links to GrabFood and foodpanda listings. |
| A10 | Business details | Address, WhatsApp number, hours, delivery links and socials are **not known yet**. Every one is a named placeholder (§13). The site must not launch with any placeholder still showing. |
| A11 | Food images | AI-generated renders (§9.5) are **placeholders**. Before launch, replace them with real photos of the stall's food, or get the owner's written OK on each render. AI food that looks different from what is served can mislead customers. |
| A12 | Halal | The site shows **no halal logo and does not use the word "halal"** unless the owner supplies a valid JAKIM (or state) certificate. Using a halal logo or claim without certification is an offence in Malaysia. If certified, add the logo and certificate number to the footer. |
| A13 | Claims | Copy claims ("free refill nasi & sambal", "set sekali nasi", spice level) come from the menu board. The owner signs off on the final copy in §6 before launch. |
| A14 | Audio | Optional, **muted by default**, toggle in the nav. Kampung night ambience, sizzle, gepuk thuds. Best source: record real sounds at the stall (free and on-brand); otherwise CC0 sounds only. |
| A15 | Privacy (PDPA) | The site stores no personal data. The name and note typed in the order form go only into the WhatsApp message on the visitor's own phone. No analytics in v1; if added later, use a cookieless tool (e.g. Cloudflare Web Analytics). Map is click-to-load so Google does not get a request until the visitor asks for it. |
| A16 | Hosting | Static hosting (Cloudflare Pages preferred for Malaysian edge latency; Vercel or Netlify also fine), Brotli, immutable caching for hashed assets. Domain: `{{DOMAIN}}`. |
| A17 | Browser support | Latest two versions of Chrome, Edge, Safari (macOS and iOS 16.4+), Firefox and Samsung Internet. Budget Android phones are a primary audience, so the Low tier (§7.3) is tested on real hardware. No WebGL2 → static fallback (§8.3). |
| A18 | Returning visitors | A visitor who has seen the story before (flag in `localStorage`, wrapped in try/catch) gets a "Langkau cerita → Menu" chip in the hero. The story is the hook the first time; after that, the menu is the point. |

---

## 1. Tech stack

Same as Halo unless noted.

| Layer | Choice | Why |
|-------|--------|-----|
| 3D library | **Three.js** (`WebGLRenderer`, WebGL2) | Same as Halo. Adds `GLTFLoader` + `MeshoptDecoder` + `KTX2Loader` for the character and props, `AnimationMixer` for skeletal clips, `SkeletonUtils` for cloning. |
| Scroll animation | **GSAP 3 + ScrollTrigger + SplitText** | Same as Halo. Free for commercial use under the GSAP Standard licence. |
| Smooth scrolling | **Lenis** | Same as Halo. |
| Build tool | **Vite** + TypeScript | Same as Halo. |
| Post-processing | **`postprocessing`** (pmndrs) | Bloom for fire, cili glow, eyes and pelita lamps; vignette; light colour grading. High and Medium tiers only. |
| Asset pipeline | **`@gltf-transform/cli`** + **KTX-Software (`toktx`)** | Meshopt geometry, KTX2 textures, plus `resample` + `quantize` on animation tracks (cuts clip size several times). |
| Character pipeline | Image-to-3D model (Higgsfield `generate_3d` or equivalent) → **Blender 4.x** cleanup → **Mixamo** auto-rig + clip library → Blender for custom clips → GLB export | See §8.1. |
| Noise | **`simplex-noise`** | Deterministic camera shake, flame flicker, ground variation. |
| Dev only | `stats-gl`, `lil-gui`, Spector.js | Same as Halo. |
| Fonts | **Bangers** (display headlines, uppercase), **Lilita One** (set names, prices, buttons), **Plus Jakarta Sans** (body, form). All SIL OFL, self-hosted via Fontsource, Latin subset. | Bangers matches the brush-comic energy of the "MONSTER" wordmark; Lilita One matches the chunky menu-board labels; Plus Jakarta Sans is clear at small sizes. |

**Glue setup:** identical to Halo (Lenis on `gsap.ticker`, one rAF loop for Lenis, GSAP and Three.js).

**Scrubbing a skeletal clip by scroll (the key new pattern):**

```ts
// Each story clip is played once, then paused and driven by p.
const action = mixer.clipAction(clip);
action.play(); action.paused = true;

function update(p: number) {
  action.time = clipTimeFor(p);      // pure function of p
  action.setEffectiveWeight(weightFor(p)); // cross-fades between clips, also pure
  mixer.update(0);                   // apply pose without advancing time
}
```

---

## 2. Architecture overview

```
src/
  main.ts                 boot: capability check → tier → poster → load → start
  copy.ts                 every string on the site (see §6)
  data/
    menu.ts               3 proteins, 8 add-ons, 24 sets with explicit prices (§6.7)
    business.ts           address, WhatsApp, hours, links ({{PLACEHOLDERS}}, §13)
  core/
    renderer.ts           WebGLRenderer, DPR cap, resize, context loss
    ticker.ts             single loop: lenis.raf → story/kitchen update → render
    tier.ts               quality tiers + runtime frame-time monitor
    timeline.ts           master GSAP timeline (vh units, 0–860) + ScrollTrigger
    cameraRig.ts          proxy {pos, target, fov, roll}; written by timeline OR kitchen
    parallax.ts           damped mouse offset, additive
    assets.ts             progressive, scene-ahead loader
    audio.ts              optional sound, muted by default (A14)
  stages/                 each stage = THREE.Group + update(p, t) + setVisible
    night.ts              sky dome, moon, clouds, fireflies (all scenes)
    kampung.ts            houses, trees, path, props (scenes 1, 3)
    reban.ts              coop: intact + pre-fractured planks (scenes 1–2)
    rooster.ts            small rooster, rig + clips (scenes 1–2)
    monster.ts            Monster, rig + story clips (scenes 2–4)
    transformFx.ts        steam jets, smoke burst, plank debris, embers
    dapur.ts              outdoor kitchen: stove, kuali, lesung, counter, sign
  kitchen/                interaction mode (menu section onward), §5
    director.ts           state machine: target vs. shown plate, plans clip sequences
    plate.ts              plate slots: base, protein, add-on
    fx.ts                 sambal splash, oil sizzle, flame burst (time-based)
  shaders/                *.glsl (sky, fire, smoke, steam, glow, fireflies)
  dom/
    hud.ts                chapter rail + Meter Pedas (spice meter)
    menu.ts               tabs, set chips, price, quantity, add button
    order.ts              cart, validation, WhatsApp message builder
    location.ts           address, map click-to-load, hours + open/closed badge
  fallback/
    static.ts             non-WebGL journey (§8.3), lazy chunk
public/
  models/*.glb            Meshopt + KTX2 (rooster, monster, kampung, dapur, food)
  anims/*.glb             story clips and kitchen clips, separate files
  textures/*.ktx2
  stills/*.avif|webp      hero poster, fallback stills, OG image
  food/*.avif|webp        24 set images (placeholders until real photos, A11)
  audio/*.opus|m4a        optional sounds
  CREDITS.md
licenses/                 saved licence pages for every third-party asset
```

**Core rule (story):** same as Halo. Every story stage exposes `update(p, t)`; scroll-driven values depend only on `p`; `t` is only for idle motion.

**Core rule (kitchen):** the kitchen is the one place where state builds up over time (which plate is shown, which clip is playing). It lives only in `kitchen/director.ts`, it is only active when `p = 1` (story finished), and it never writes anything the story timeline also writes. Scrolling back into the story hands the camera and Monster back to the timeline; scrolling down again restores the kitchen exactly as it was left (§4.2 rule 13).

---

## 3. Scroll timeline (story)

Positions are **vh of scroll** from the top (desktop, 860vh total), with **% of story** in brackets. Mobile uses the same percentages over 602vh. Overlaps are intentional cross-fades. World units are metres; the reban is at the origin.

### 3.1 Master table

| # | Scene | Scroll start → end | Camera | 3D objects | Text (DOM) |
|---|-------|--------------------|--------|------------|------------|
| 1 | **Hero — Reban at night** | 0 → 120vh (0% → 14.0%) | Starts high and wide, `(0, 7, 22)` looking at the reban `(0, 1, 0)`, as if from the top of a pokok kelapa. Dollies down and in to eye level `(0, 1.6, 7)` by 120vh. Mouse parallax full (±0.4 m, ±1.5° look). | **On load (time-based, 2.0 s, once):** pelita and window lights switch on one by one, fireflies drift in, a cloud slides off the full moon. Rumah kampung, coconut and banana trees, pagar buluh, the reban with the rooster asleep inside (breathing idle). A small cili padi plant beside the reban, one chilli faintly glowing. **0–120vh:** clouds drift (scroll), moonlight rakes across the yard. | **On load:** eyebrow, H1 lines rise in through masks, then sub-headline, then buttons. **0–40vh:** sub, buttons and scroll cue fade and drift up 24px. **0–80vh:** H1 scales 1 → 1.06. **80–120vh:** H1 fades out with blur 0 → 8px. |
| 1→2 | Transition | 100 → 170vh | Pushes through a gap in the chicken-wire front to inside the reban, `(0, 0.6, 1.8)`. FOV 40 → 35. Wire strands pass the lens (near-plane fade so they never clip hard). | Reban interior: straw, feed tray, a lamp's warm light through the planks. | — |
| 2 | **Transformation** | 120 → 420vh (14.0% → 48.8%) | **170–310vh:** close on the rooster, slow arc 20° to its left. **260–310vh:** shake = seeded simplex noise of `p` (not random), amplitude rising with the spice meter. **330–380vh:** fast pull-back to a low hero angle `(0, 0.8, 6)`, FOV 35 → 50, roll 3°. **380–420vh:** slow push-in on the flexing Monster. Parallax 30%, off during 300–340vh. | **170–220vh:** rooster wakes (`wake` clip), notices the cili padi rolling in under the wire; chilli glow `uGlow` 0.2 → 1. **220–260vh:** `peck_chili` clip: it swallows the chilli. **260–310vh:** `shudder` clip. Eyes emissive 0 → 1 (red). Steam jets from the nostrils and behind the comb (`uSteam`). Comb turns into flickering flame-like shapes (emissive). Planks rattle. **310–330vh:** flash + red-orange smoke burst fills the frame (`uBurst` 0 → 1). **At 320vh:** rooster hidden, Monster shown, both fully covered by smoke. **330–380vh:** reban blows apart: pre-fractured planks fly out on closed-form arcs (`uDebris` 0 → 1), smoke clears to 0.3, embers rise. Monster plays `roar`. **380–420vh:** `flex` clip, dust settles. | **180–210vh:** label "01 — Reban", H2 in (lines unmask). **240–260vh:** out. **265–285vh:** line "Sampailah dia terjumpa cili padi." in; out 300–310vh. **Meter Pedas** appears 260vh, fills 1 → 5 over 260–330vh, shows "BERAPI!" at 330vh, hides at 420vh. **345–370vh:** label "02 — Bangkit", H2, sub in. **400–420vh:** out. |
| 2→3 | Transition | 400 → 440vh | Camera swings behind-left of the Monster. | Monster blends `flex` → `stomp_walk` (weights from `p`). Reban wreckage stays behind and leaves frame. | — |
| 3 | **Kampung stomp** | 420 → 700vh (48.8% → 81.4%) | Monster walks a ~60 m spline down the lorong kampung. **440–480vh:** behind-left ¾ follow at a fixed offset. **480–600vh:** side tracking shot, parallel to the path. **600–700vh:** swings to the front; Monster walks toward a camera that backs up. Camera position is a formula of the Monster's spline position, never a lerp-chase. Parallax 25%. | Walk clip time = `distance(p) / strideLength × clipDuration`, so feet never slide and reversal is exact. **Each footfall** (from clip phase) gives: analytic dust puff (birth time = that footfall's `p`), lamp flicker (intensity falls off with distance from the nearest footfall), puddle ripple. Props passed: rumah kampung with concrete stairs and pelita, ampaian with batik sarongs swaying, an unbranded kapcai motorcycle, pokok pisang, tempayan, a kampung cat that bolts (`cat_flee` clip, 520–540vh). Moon tracks overhead. | Three statements, one at a time, with index 01/03. **#1:** in 440–460, out 500–520. **#2:** in 520–540, out 580–600. **#3:** in 600–620, out 660–680. In = lines unmask up + fade; out = drift up 30% + fade. Label "03 — Kampung" stays pinned top-left of the text block for the whole scene. |
| 3→4 | Transition | 680 → 720vh | Camera rises slightly and turns with the Monster toward the stall. | The stall's string lights come into view; signboard with the real logo glowing. | — |
| 4 | **Dapur Monster** | 700 → 860vh (81.4% → 100%) | **700–780vh:** follows the Monster round to behind the counter. **780–860vh:** settles into the **kitchen framing K0**: desktop = Monster and counter left of centre, the right 40% of the frame kept quiet for the menu panel; mobile = Monster centred in the top half. Parallax 20%. | **700–760vh:** walk blends to `stop` pose behind the counter. **740–800vh:** `tie_headband` clip: ties a red ikat kepala. **790–820vh:** lights the dapur kayu: fire `uFire` 0 → 1 under the giant kuali, flame whoosh, embers. Lesung batu with antan, baskets, the plate with nasi, sambal, timun and kobis waiting. **820–860vh:** blends into `kitchen_idle` pose (the same first frame the Kitchen Director uses). | **740–770vh:** label "04 — Dapur", H2 in; sub in at 760vh. **830–860vh:** out (drift up, fade), clearing space for the menu panel. |
| 5+ | **Menu (kitchen mode)** | 860vh → (normal scroll) | Kitchen framing K0, owned by the Kitchen Director (§5). | Monster cooks on demand (§5). Canvas stays at full brightness; rendering at full rate. | Menu panel slides up over the right side (desktop) or as a bottom sheet (mobile). |
| 6+ | **Order, Lokasi, footer** | after Menu (normal scroll) | Frozen at K0, idle only. | Canvas dims under a gradient (0 → 65% black) as Order scrolls over. Drops to 30 fps here; pauses when fully covered. | Order panel, Lokasi section, footer. |

### 3.2 Persistent elements

| Element | Behaviour |
|---------|-----------|
| **Night sky + moon** | Always present. Clouds and moonlight angle are functions of `p`; star twinkle and moon glow use idle `t`. |
| **Fireflies** | Analytic loops around the reban and along the path. Fade to 0 during the smoke burst (305–340vh) and near the kitchen fire. |
| **Nav bar** | Fixed top. Transparent over the hero, dark frosted backdrop from 120vh. Shows the order count badge on "Order Sekarang" once anything is added. |
| **Chapter rail** | Fixed right-side rail with 6 ticks: 01 Reban · 02 Bangkit · 03 Kampung · 04 Dapur · 05 Menu · 06 Order. Fill height = page progress. Ticks are buttons (jumps §4.4). Hidden on mobile and hidden while the desktop menu panel is open (it would overlap). |
| **Meter Pedas** | Fixed bottom-left, five chilli icons that fill one by one, label "TAHAP PEDAS", then "BERAPI!" with a flame flicker. Visible 260–420vh only. Pure function of `p`. `aria-hidden`. |
| **Order tray button** | Fixed bottom-right from the Menu section onward: "Order (n) · RMxx". Opens the order panel. Hidden when the cart is empty. |

---

## 4. Reversal: how the story plays back cleanly

Scrolling up must look like the same film rewinding: the Monster walks backwards to the reban, the planks fly back into place, the smoke sucks back in, and a small rooster un-swallows the cili padi.

### 4.1 Core principle

Same as Halo: every story value is a pure function of `p`. Rendering at `p = 0.43` gives the same frame whether you came from 0.2 or 0.9.

### 4.2 Rules

Rules 1–14 from Halo §4.2 apply unchanged (one scrubbed master timeline, no fire-and-forget tweens, `fromTo` with explicit starts, uniforms tweened not simulated, analytic particles, camera by formula, range-based visibility, idle as an additive layer, damped additive parallax, scrubbed text, pure HUD numbers, form state survives, resize safety). Rule 13 is widened: **scrolling anywhere never resets the selected protein/set, the plate shown, the cart, or the order form fields.** Additions for this project:

15. **Skeletal clips are scrubbed, never played.** Every story clip is paused, and its `time` and weight are set from `p` each frame (§1 snippet). No `mixer.update(delta)` with real time in the story.
16. **Walk cycles are tied to distance.** Clip time comes from distance travelled along the spline, so feet stay planted going forwards and backwards.
17. **Footfall effects are analytic.** Dust puffs, ripples and lamp flicker use the footfall's `p` as a birth time, like Halo's smoke particles. Scrolling back "un-stomps" them.
18. **Debris is closed-form.** Each plank has a seeded launch velocity and spin; position = `launch + v·τ + ½g·τ²` (with a ground clamp and one baked bounce), where `τ = uDebris` time. No physics engine.
19. **Model swap is range-based.** `rooster.visible = p < 320vh`, `monster.visible = p ≥ 320vh`, both inside full smoke cover. Never a toggled flag.
20. **Shake is noise of `p`.** Camera shake uses `simplex(p × freq)`, so the same scroll position always gives the same shake.
21. **Kitchen hand-off is two-way.** When `p` reaches 1, the timeline stops writing the camera rig and Monster, and the Kitchen Director takes over from the exact `kitchen_idle` first frame. When the user scrolls back below 860vh, the Director freezes and releases them; the timeline writes them again. The Director keeps its plate state (rule 13).
22. **Kitchen clips are time-based, on purpose.** Cooking reacts to clicks, not scroll, so it is not part of the reversal guarantee. It is excluded from the reversal test by running the test with the menu untouched, and tested separately (§5.6).

### 4.3 Reverse-specific polish

- **Transformation in reverse:** the Monster shrinks back into the smoke, planks fly back and lock into the reban, the steam sucks back into the rooster's nostrils, and it un-pecks the chilli. Accepted by design, and the footer's "Ulang cerita" button shows it off.
- **Kampung in reverse:** the Monster moonwalks home; dust puffs collapse into its feet. Accepted.
- **Hero:** the lights stay on (the intro does not replay), matching Halo rule 10.

### 4.4 Jumps

Same mechanics as Halo §4.4:
- **Nearby chapters (≤ 2 away):** smooth `lenis.scrollTo`, 1.6 s.
- **Far jumps** ("Terus ke menu", "Order Sekarang", the returning-visitor chip): 300 ms fade to black, instant jump, 400 ms fade in. The kitchen starts in its default state (Ayam, Set A, plated, no clip) so there is nothing half-cooked on arrival.
- **"Ulang cerita ↑" in the footer:** 3.5 s full rewind to the top: the whole story plays backwards, ending with a sleeping rooster.

### 4.5 Reversal QA test

Same as Halo §4.5 (`?freeze`, Playwright, 50 sample points down and up, ≤ 0.5% pixel difference), run over the story range 0–860vh only.

---

## 5. Monster Kitchen (menu interaction)

This is the centre of the site: **when the visitor changes the menu, the Monster cooks it.**

### 5.1 What the visitor sees

- **Change protein** (tab: Ayam / Ikan Talapia / Keli Gepuk): the Monster grabs the old protein off the plate and eats it in one bite, picks the new one out of the kuali with tongs, slams it into the lesung batu and **gepuks it three times** with the antan (sambal splatter, small camera punch-in, "GEPUK!" pops up on the second hit), then slaps it onto the plate.
- **Change set** (chips A–H, i.e. the add-on): the Monster flicks the old add-on into its mouth (skipped if none), drops the new add-on into the kuali (flame burst, oil sizzle, "CHUSSS!"), tosses it once, and pours it onto the plate. Choosing Set A just eats the old add-on and wipes that spot clean.
- **Add to order:** the Monster slams the finished plate on the counter, gives a thumbs-up, and a small plate icon flies from the canvas into the order tray button (DOM animation).
- **Switching protein keeps the set letter.** Going from Ayam Set D to Talapia keeps Set D (paru crispy), so only the protein is cooked.

### 5.2 Timing

| Sequence | Beats | Total |
|----------|-------|-------|
| `swap_protein` | eat old (0.5 s) → pick from kuali (0.4 s) → gepuk ×3 (1.2 s) → to plate (0.4 s) | ~2.5 s |
| `swap_addon` | eat old (0.3 s, or 0) → drop in kuali (0.6 s) → toss (0.4 s) → to plate (0.4 s) | ~1.7 s |
| `present` (add to order) | slam plate (0.4 s) → thumbs-up (0.4 s) | ~0.8 s |
| Idle | `kitchen_idle` loop: breathing, tapping the antan, glancing at the cursor (desktop, damped head look-at), stoking the fire. A random flourish every 10–15 s (`flex`, fanning the fire). After 20 s with no input: `sneak_timun` (steals a cucumber slice off the plate, looks around guiltily). | — |

### 5.3 The Kitchen Director (rules)

1. **The DOM is the source of truth.** Clicking a tab or chip updates the selection, name and price instantly. The 3D catches up; input is never blocked or delayed by an animation.
2. **Two states:** `target` (what the visitor selected) and `shown` (what is on the plate). When they differ, the Director plans the sequence to bring `shown` to `target`: protein first, then add-on.
3. **Rapid clicks skip ahead.** If `target` changes mid-sequence, the current beat finishes at 2× speed, then the Director re-plans to the latest `target`. Intermediate selections are never cooked. The final state is always on screen within 3 s of the last click.
4. **Clips cross-fade** with 0.15 s blends through `kitchen_idle`, so any interruption looks natural.
5. **Food props are slot-based.** The plate has fixed slots (nasi, sambal, timun, kobis, protein, add-on). Props attach to the Monster's hand bone while held, and to a plate slot once placed.
6. **Effects are time-based particles** (`kitchen/fx.ts`): sambal splash, oil sizzle, flame burst, crumbs. Pool-allocated at load, no allocation per click.
7. **Camera stays at K0** except short time-based moves: punch-in FOV −3° and a 0.15 s shake on each gepuk; a slight pan toward the kuali during frying. Always returns to K0.
8. **Paused when off screen.** If the menu section leaves the viewport mid-sequence, the Director jumps `shown` straight to `target` and stops. Coming back shows the correct plate, not a half-finished cook.
9. **Audio** (if on): thud per gepuk, sizzle on fry, crunch on eat. Rate-limited to avoid stacking.

### 5.4 Layout

- **Desktop (≥ 1024px):** 3D kitchen fills the viewport. Menu panel on the right, 440px wide, styled as the dark menu board: logo at top, three coloured protein tabs (**Ayam = red, Ikan Talapia = blue, Keli Gepuk = green**, same as the physical board), a 4×2 grid of set chips A–H, then the selected set's name, food image, "Semua set didatangkan dengan…" line, price, quantity stepper and "Tambah ke order" button. "FREE REFILL NASI & SAMBAL" badge in yellow at the top of the panel.
- **Tablet (768–1023px):** panel 380px; Monster framing shifts left.
- **Mobile:** canvas fills the top 50svh (sticky); menu is a bottom sheet with tabs, a horizontally scrolling chip row A–H, the selected set card, and a sticky bar "Tambah ke order · RM12" above the safe area.

### 5.5 Reduced motion and fallback

- **Reduced motion:** no cooking clips. On change, the plate cross-fades to the new state over 300 ms while the Monster holds a static pose (one of: proud, thumbs-up). No camera moves or shake.
- **No WebGL (fallback):** the set's food image swaps with a short CSS "GEPUK!" punch (scale 1 → 1.04 → 1, 200 ms). Ordering works the same.

### 5.6 Kitchen QA

- Script clicks random sequences of 50 selections at 50–400 ms intervals; asserts that within 3 s of the last click, `shown === target`, and the plate props match `menu.ts`.
- Every one of the 24 sets is cooked once from Set A of each protein and screenshotted for visual review.
- Leaving the section mid-cook and returning shows the finished plate.

---

## 6. Page sections and exact copy

All strings live in `src/copy.ts`. Bahasa Melayu, casual. Headlines in Bangers (uppercase), set names/prices/buttons in Lilita One, everything else in Plus Jakarta Sans. **The owner approves this section before launch (A13).**

### 6.1 Global

| Element | Copy |
|---------|------|
| Page `<title>` | Ayam Gepuk Monster — Pedas Padu, Confirm Berapi! |
| Meta description | Ayam gepuk, ikan talapia dan keli gepuk. Set sekali nasi, free refill nasi & sambal. Tengok Monster masak, pilih set, terus order melalui WhatsApp. |
| Logo | Ayam Gepuk Monster logo (SVG, §9.1) |
| Nav links | Cerita · Menu · Order · Lokasi |
| Nav button | Order Sekarang |
| Sound toggle | Bunyi: Tutup / Bunyi: Buka |
| Skip link (visible on focus) | Langkau ke menu |
| Loader text | Monster tengah panaskan kuali… |
| Loader progress | [n]% |
| Returning-visitor chip | Dah kenal Monster? Langkau cerita → Menu |

### 6.2 Scene 1 — Hero

| Element | Copy |
|---------|------|
| Eyebrow | Ayam Gepuk · Ikan Talapia · Keli Gepuk |
| Headline (H1) | Pedas Padu, Confirm Berapi! |
| Sub-headline | Setiap set datang sekali nasi, sambal, timun dan kobis. Free refill nasi & sambal. Makan sampai puas. |
| Primary button | Mula cerita |
| Secondary button | Terus ke menu |
| Scroll cue | Skrol perlahan… ada sesuatu dalam reban tu. |

*"Mula cerita" scrolls smoothly to 180vh. "Terus ke menu" uses the fade-jump (§4.4).*

### 6.3 Scene 2 — Transformation

| Element | Copy |
|---------|------|
| Chapter label | 01 — Reban |
| Headline (H2) | Asalnya, ayam biasa je. |
| Line | Sampailah dia terjumpa cili padi. |
| Meter Pedas label | TAHAP PEDAS |
| Meter Pedas end state | BERAPI! |
| Chapter label | 02 — Bangkit |
| Headline (H2) | Sekarang, dia Monster. |
| Sub-headline | Pedasnya sampai reban pun tak boleh tahan. |

### 6.4 Scene 3 — Kampung (three statements)

| # | Statement (H3) | Supporting line |
|---|----------------|-----------------|
| Chapter label | 03 — Kampung | — |
| 01 | Set sekali nasi. | Semua set datang dengan nasi putih, sambal, timun dan kobis. Tak payah tambah apa-apa. |
| 02 | Nasi & sambal, tambah percuma. | Makan sampai puas. Monster tak kira berapa kali awak tambah. |
| 03 | Tiga lauk, 24 set. | Ayam gepuk, ikan talapia atau keli gepuk. Tambah telur, sayur crispy, cendawan atau paru. Dari RM10. |

### 6.5 Scene 4 — Dapur

| Element | Copy |
|---------|------|
| Chapter label | 04 — Dapur |
| Headline (H2) | Dapur Monster dah buka. |
| Sub-headline | Api dah menyala, lesung dah sedia. Pilih set awak, tengok dia masak. |

### 6.6 Menu section

| Element | Copy |
|---------|------|
| Chapter label | 05 — Menu |
| Headline (H2) | Pilih set awak. |
| Sub-headline | Tukar lauk, Monster gepuk. Tukar set, Monster goreng. |
| Badge | FREE REFILL NASI & SAMBAL! |
| Tabs | Ayam · Ikan Talapia · Keli Gepuk |
| Included line | Semua set didatangkan dengan nasi putih, sambal, timun & kobis. |
| Set chip | Set A … Set H |
| Quantity label | Kuantiti |
| Add button | Tambah ke order · RM[n] |
| Added toast | Masuk! [n] set dalam order. |
| Onomatopoeia (3D overlay, `aria-hidden`) | GEPUK! · CHUSSS! · NYUM! · PAP! |
| Price note | Harga boleh berubah. Harga di kedai adalah muktamad. |
| Food image alt | [Set name], dihidang dengan nasi putih, sambal, timun dan kobis |

### 6.7 Menu data (from the menu board, Nov 2026)

Every set comes with **Nasi Putih + Sambal + Timun + Kobis**.

| Set | Add-on | Ayam (name · price) | Ikan Talapia (name · price) | Keli Gepuk (name · price) |
|-----|--------|---------------------|------------------------------|----------------------------|
| A | — | Ayam Gepuk · RM10 | Talapia · RM17 | Keli Gepuk · RM12 |
| B | Telur | Ayam Gepuk + Telur · RM12 | Talapia + Telur · RM19 | Keli Gepuk + Telur · RM14 |
| C | Bayam Crispy | Ayam Gepuk + Bayam Crispy · RM13 | Talapia + Bayam Crispy · RM20 | Keli Gepuk + Bayam Crispy · RM15 |
| D | Paru Crispy | Ayam Gepuk + Paru Crispy · RM14 | Talapia + Paru Crispy · RM21 | Keli Gepuk + Paru Crispy · RM16 |
| E | Kobis Goreng | Ayam Gepuk + Kobis Goreng · RM13 | Talapia + Kobis Goreng · RM20 | Keli Gepuk + Kobis Goreng · RM15 |
| F | Inoki Crispy | Ayam Gepuk + Inoki Crispy · RM14 | Talapia + Inoki Crispy · RM21 | Keli Gepuk + Inoki Crispy · RM16 |
| G | Kangkung Crispy | Ayam Gepuk + Kangkung Crispy · RM13 | Talapia + Kangkung Crispy · RM20 | Keli Gepuk + Kangkung Crispy · RM15 |
| H | Cendawan Crispy | Ayam Gepuk + Cendawan Crispy · RM14 | Talapia + Cendawan Crispy · RM21 | Keli Gepuk + Cendawan Crispy · RM16 |

*Spelling follows the board ("Talapia", "Inoki"). A unit test checks all 24 prices against this table. Ask the owner whether "Inoki" should read "Enoki" on the site.*

```ts
// data/menu.ts (shape)
type Protein = 'ayam' | 'talapia' | 'keli';
type SetCode = 'A'|'B'|'C'|'D'|'E'|'F'|'G'|'H';
interface MenuSet { protein: Protein; code: SetCode; name: string; priceRM: number; addon: AddonId | null; image: string; }
```

### 6.8 Order section

| Element | Copy |
|---------|------|
| Chapter label | 06 — Order |
| Headline (H2) | Lapar dah? Jom order. |
| Tray heading | Order awak |
| Empty state | Belum ada apa-apa. Monster tengah tunggu. |
| Line item | [qty]× Set [X] · [name] — RM[n] |
| Remove button | Buang |
| Total | Jumlah: RM[n] |
| Field: Nama | Label: Nama · Placeholder: Nama untuk order |
| Field: Cara (radio) | Label: Cara · Options: Bungkus / Makan di kedai *(confirm with owner)* |
| Field: Nota | Label: Nota (pilihan) · Placeholder: Contoh: sambal asing |
| Primary button | Hantar order melalui WhatsApp |
| Helper text | Order akan dibuka dalam WhatsApp awak. Laman ini tidak simpan sebarang data. |
| Validation: name | Sila isi nama awak. |
| Validation: empty cart | Order masih kosong. Pilih set dulu. |
| Delivery heading | Nak hantar ke rumah? |
| Delivery buttons | Order di GrabFood · Order di foodpanda |

**WhatsApp message** (built in `dom/order.ts`, opened with `https://wa.me/{{WHATSAPP_NUMBER}}?text=<encoded>`):

```
Salam Ayam Gepuk Monster! Saya nak order:

1x Set B Ayam Gepuk + Telur — RM12
2x Set D Talapia + Paru Crispy — RM42

Jumlah: RM54
Cara: Bungkus
Nama: Aiman
Nota: sambal asing

(Order dari laman web)
```

### 6.9 Lokasi section

| Element | Copy |
|---------|------|
| Headline (H2) | Cari Monster di sini. |
| Address | {{ADDRESS}} |
| Buttons | Buka di Waze · Buka di Google Maps |
| Map placeholder | Stylised map illustration with a pin, and a button: Muat peta |
| Hours heading | Waktu operasi |
| Hours | {{HOURS}} (table, one row per day) |
| Open badge | Buka sekarang |
| Closed badge | Dah tutup · Buka semula [hari] [jam] |

*Open/closed is computed in `Asia/Kuala_Lumpur` time (via `Intl.DateTimeFormat`), not the visitor's clock.*

### 6.10 Footer

| Element | Copy |
|---------|------|
| Tagline | 100% Sedap & Puas Monster. |
| Column 1 | Cerita — Reban · Bangkit · Kampung · Dapur |
| Column 2 | Menu — Ayam · Ikan Talapia · Keli Gepuk |
| Column 3 | Ikuti kami — TikTok · Instagram · Facebook ({{SOCIAL_LINKS}}) |
| Button | Ulang cerita ↑ |
| Toggle | Mode ringan |
| Credits line | Generated from `CREDITS.md` (§8.4) |
| Legal line | © 2026 Ayam Gepuk Monster. Hak cipta terpelihara. · Laman web oleh WYZX |

### 6.11 SEO and sharing

- `Restaurant` JSON-LD: name, address, geo, telephone, `openingHoursSpecification`, `servesCuisine` ("Malay", "Indonesian"), `priceRange` "RM10–RM21", and `hasMenu` with all 24 sets and prices.
- Open Graph image 1200×630: Monster behind the counter holding a plate, logo top-left (rendered from the 3D scene, §9).
- `lang="ms"` on `<html>`.

---

## 7. Performance rules

Same structure as Halo §6. Differences: a skinned character, more props, and a customer base on budget Android phones and mobile data.

### 7.1 Targets

| Device class | Reference devices | Target |
|--------------|-------------------|--------|
| Laptop | MacBook Air M2; Windows with Intel Iris Xe / AMD 780M | Steady **60 fps**, 1% lows ≥ 50 fps, High or Medium tier. |
| Mid-range phone | Galaxy A55, iPhone 13, Pixel 7a | Smooth scroll always; canvas ≥ 50 fps typical, never < 30 fps. |
| Budget phone | Galaxy A15, Redmi Note 13 | Low tier, **≥ 30 fps** everywhere, menu fully usable. If below, auto-drop to the static fallback (§8.3). |
| Web vitals | — | **LCP < 2.5 s on 4G** (hero poster image, §7.4), CLS = 0, INP < 200 ms. |

### 7.2 Frame budget

Same as Halo (main thread ≤ 4 ms, GPU ≤ 10 ms on laptop, zero allocations in the loop) with:
- **Draw calls ≤ 150** per scene. Kampung props merged by material at build time; trees and fireflies instanced.
- **One visible skinned mesh** at a time (rooster or Monster), **≤ 80 bones**.
- Triangles on screen: ≤ 900k (High), ≤ 450k (Medium), ≤ 200k (Low).

### 7.3 Quality tiers

| Setting | High | Medium | Low (phones) |
|---------|------|--------|--------------|
| DPR cap | 2.0 | 1.5 | 1.25 |
| Monster mesh | 35k tris, 2K textures | 20k tris, 2K | 12k tris, 1K |
| Rooster mesh | 8k tris | 6k | 4k |
| Kampung props | Full set (4 houses, ~40 trees) | 3 houses, ~25 trees | 2 houses, ~12 trees, card trees in the distance |
| Fireflies | 300 | 150 | 60 |
| Smoke burst particles | 4,000 | 2,000 | 800 |
| Plank debris pieces | 60 | 40 | 24 |
| Kitchen FX pool | 600 | 300 | 120 |
| Bloom | Half-res | Quarter-res | None (additive glow sprites) |
| Shadows | Monster + props, 2048 map | Monster only, 1024 | Baked blob shadows |
| Antialiasing | MSAA 4× | MSAA 4× (DPR ≤ 1.5) | None |

Boot guess and runtime monitor: same as Halo §6.3.

### 7.4 Loading strategy

- **Hero poster first.** Unlike Halo's procedural galaxy, the hero needs downloads (kampung, rooster). So the first paint is a pre-rendered **hero poster still** (AVIF ~120 KB, `fetchpriority="high"`), identical to the 3D first frame. The live 3D cross-fades in over 400 ms once ready. The HTML headline is the LCP element.
- **Menu works before 3D.** The menu DOM and `menu.ts` are in the main bundle. A visitor who jumps straight to the menu can browse and order even if the kitchen 3D is still loading (they see a kitchen poster still until it is ready).
- JS bundle ≤ **250 KB gzipped**; fallback is a lazy chunk.
- 3D transfer: hero set ≤ **1.5 MB**; total ≤ **9 MB** (High), ≤ **4.5 MB** (Low), loaded scene-ahead.
- Animations in separate GLBs: `anims/story.glb` (loaded during the hero) and `anims/kitchen.glb` (loaded during the Kampung scene).
- Shader warm-up with `renderer.compileAsync` during the hero, as Halo.

### 7.5 Render discipline

Same as Halo §6.5 (one loop, pause on hidden tab or full cover, 30 fps in Order/Lokasi/footer, unlit materials where lighting is not visible, transform/opacity-only DOM animation, context-loss handling). Plus: fire, steam and smoke sprites capped at 15% of viewport height on Low to limit overdraw.

### 7.6 Measurement

Same as Halo §6.6, plus one real budget Android (Galaxy A15 or Redmi Note 13) on a throttled 4G profile.

---

## 8. Mobile, fallback and accessibility

### 8.1 Mobile (≤ 768px or coarse pointer)

Same as Halo §7.1 (0.7× story, native touch scroll, `svh`/`lvh` units, Low tier default, no mouse parallax but slow auto drift, 44px touch targets, 60 fps cap). Project-specific:
- **Framing:** Monster and reban centred, FOV +8°; text pinned to the lower third over a dark scrim.
- **Menu:** canvas top 50svh, bottom sheet below (§5.4). Tabs and chips are large buttons; the sticky add bar stays above the safe area.
- **Order panel:** full-screen sheet with one column; `autocomplete="name"`, `enterkeyhint="send"`.
- **Chapter rail hidden**; 2px progress bar at the top instead.
- **WhatsApp:** `wa.me` opens the WhatsApp app directly on phones.

### 8.2 Reduced motion

Same as Halo §7.2 (no camera flights, still 3D frames that cross-fade per scene, settled effect states, fade-only text). The transformation becomes three stills: rooster with chilli → smoke → Monster roaring. Kitchen per §5.5.

### 8.3 Fallback (no 3D)

Triggers: same as Halo §7.3 (no WebGL2, software rendering, unrecoverable context loss, below Low tier, or "Mode ringan" on).

Shows: same copy and sections in order, each scene as full-bleed pre-rendered stills with Ken Burns motion and scrubbed text reveals. Transformation gets 4 stills, Kampung 3 stills. Menu, order, lokasi and footer are identical (they never needed WebGL). Three.js is never downloaded.

**No JavaScript:** semantic HTML: H1, chapter H2s, the full menu as an HTML table with prices, a plain WhatsApp link (`wa.me/{{WHATSAPP_NUMBER}}` without a pre-filled order), address, hours and links. Everything a customer needs still works.

### 8.4 Accessibility

Same as Halo §7.4 (canvas `aria-hidden`, logical headings, full keyboard support, contrast ≥ 4.5:1 against scrims checked on the brightest frames such as the fire and the smoke flash, live region announcing chapter changes). Plus:
- Tabs use the ARIA tabs pattern; set chips are a radio group with arrow-key navigation.
- Adding to the order announces the toast text in a polite live region.
- Onomatopoeia overlays and the Meter Pedas are `aria-hidden`.
- The smoke flash at 310–330vh stays under 3 flashes per second and below the WCAG red-flash threshold.

---

## 9. Image and 3D asset brief

Generated on Wyse's Higgsfield account with **Nano Banana 2.1** (`nano_banana_2_1`, 2K, 2 credits per image) on 30 Nov 2026. Every file is in the Higgsfield project **"Ayam Gepuk Monster"** and listed with its job ID in **§9.9**. The prompts below are the ones actually used; reuse them for any regeneration.

### 9.0 Deliverables

| # | Deliverable | Count | Use |
|---|-------------|-------|-----|
| 9.1 | Logo in HD | 1 master + variants | Site, favicon, signboard texture, OG image |
| 9.2 | Monster character sheet | 2 (turnaround + front-only) | Image-to-3D input and modelling reference |
| 9.3 | Monster expression sheet | 1 | Brow/eye targets for the rig |
| 9.4 | Rooster (before) sheet | 2 | Small rooster model |
| 9.5 | Kampung scene concepts | 4 | Art direction for lighting, props, colour |
| 9.6 | Food renders per set | 24 (3 base + 21 edits) | Menu card images (placeholders, A11) and 3D food prop references |

### 9.1 Logo in HD

**Goal:** the same logo, sharp. Do not redesign it; it is the client's existing brand.

1. Upscale the uploaded logo 4× (Higgsfield `upscale_image`).
2. Clean edges and colour in Photopea/Photoshop; remove JPEG noise and the dark background.
3. Trace to SVG (Inkscape "Trace Bitmap" multi-colour or `vtracer`), then hand-fix the lettering paths of "AYAM GEPUK MONSTER".
4. **Only if the upscale is too damaged**, regenerate with the logo as reference:

> Recreate this exact logo as a clean, high-resolution illustration. Keep the identical composition, pose, colours and lettering: a muscular angry white rooster with a red spiky comb, red brows and a yellow beak, clenched fists raised, orange flame-edged vest, the words "AYAM GEPUK" in white brush lettering and "MONSTER" in a red-to-yellow gradient brush italic, with red speed strokes underneath. Thick black outlines, flat cel shading, transparent background. Do not add or change any element.

**Exports:** `logo.svg`; `logo-4096.png` (transparent); `logo-on-dark.png`; `mascot-only.svg` (no wordmark); `head-only.svg` → favicon 32/192/512 and `apple-touch-icon`; one-colour white version for watermarks. Check the regenerated lettering letter by letter; image models often misspell.

### 9.2 Monster character sheet (reference for the 3D model)

Reference image: logo. Two generations.

**A. Turnaround:**

> Character turnaround sheet of a hulking anthropomorphic white rooster monster, the mascot from the reference logo brought to life as a stylised 3D animated-feature-film character. Bright red spiky comb, thick angry red brows, glowing red-orange eyes, short thick yellow beak, red wattle. Huge white-feathered chest, shoulders and biceps; feather-tipped hands with four thick fingers and a thumb that can grip a tool; sturdy bird legs with yellow scaly skin and black claws; a short tail of white and red feathers. Wears a torn orange-yellow sleeveless vest with flame-shaped edges. In the side view, the tail appears only at the rump, at the back; each foot has three long toes pointing forward toward the beak and one short toe pointing back. Front view, side view and back view side by side, standing in a relaxed A-pose with arms 45 degrees from the body, full body, orthographic, even flat studio lighting, plain light-grey background, no shadows, no text, no props.

**B. Front only (image-to-3D input):**

> Same character, single full-body front view, centred, symmetrical A-pose, arms 45 degrees from the body, fingers spread, neutral expression with angry brows, plain white background, even flat lighting, no shadows, no text.

Then: image-to-3D (Higgsfield `generate_3d`) → Blender cleanup (§9.7).

### 9.3 Monster expression sheet

> Expression sheet of the same rooster monster character, head and shoulders only, six panels in a 3×2 grid on a plain light-grey background: 1) default angry scowl, 2) roaring with beak wide open, 3) proud grin, 4) cheeks stuffed while chewing, 5) sweating and steaming from spicy food, 6) winking with a thumbs-up. Stylised 3D animated-film look, consistent design across all panels, no text.

### 9.4 Rooster before the transformation

**A. Turnaround** (reference: the Monster sheet, so it reads as the same bird):

> Character turnaround sheet of a small, chubby, ordinary kampung rooster, clearly the same character as the reference monster before its transformation: white feathers, small red comb, small red wattle, yellow beak, sleepy half-closed eyes, thin yellow legs. Cute and harmless. Front, side and back view, standing pose, stylised 3D animated-feature-film look, orthographic, flat even lighting, plain light-grey background, no text.

**B. Front only:** same as above, single front view on white, for image-to-3D.

### 9.5 Kampung scene concepts (art direction, 21:9)

Common style line for all four: *stylised 3D animated-feature-film look, cinematic 21:9, cool blue moonlight with warm orange lamp and fire accents, light mist, no text, no logos, no real brands.*

**A. Reban at night (hero):**

> Night in a Malaysian kampung yard. A wooden chicken coop (reban ayam) on short stilts with a rusty zinc roof and a chicken-wire front; a small rooster asleep inside. Beside it a little chilli plant with one glowing red cili padi. Behind: a traditional Malay wooden stilt house with louvred windows glowing warm, a pelita oil lamp on the concrete stairs, coconut palms and banana trees silhouetted against a huge full moon, a bamboo fence, fireflies. [common style line]

**B. Transformation keyframe:**

> Inside a wooden kampung chicken coop at night, a small white rooster bursting into a hulking muscular monster rooster with glowing red eyes and a flaming red comb; wooden planks blasting outward, red-orange spicy steam and smoke exploding, embers, dramatic low angle. [common style line]

**C. Kampung stomp:**

> A hulking white monster rooster in a torn orange vest stomping down a narrow dirt lane through a Malaysian kampung at night. Wooden stilt houses with pelita lamps, a clothesline with batik sarongs swaying, an old unbranded small motorcycle parked by a banana tree, puddles reflecting lamplight, a startled cat leaping away, dust puffing from each footstep. [common style line]

**D. Dapur Monster:**

> An outdoor kampung roadside food stall at night under a zinc roof with warm string lights. A wood-fired brick stove (dapur kayu) with a giant black kuali, a large granite lesung batu with its antan, woven rattan baskets, a wooden counter with a white plate of rice, red sambal, sliced cucumber and shredded cabbage. A hulking white monster rooster wearing a red headband stands behind the counter, holding the antan. A blank signboard above the stall (logo added later). Firelight, smoke and rising embers. [common style line]

*The signboard is left blank on purpose; the real logo is applied as a texture in 3D.*

### 9.6 Food renders per set (placeholders, A11)

**Method for consistency:** generate the **3 Set A base plates** first. Make the other 21 by editing the matching base plate with an image-reference prompt ("same plate, same angle, same lighting; add X on the right side of the plate"), so all 24 match.

**Base plate template:**

> Appetising food photograph, 45-degree angle, a round white plate on a dark wooden table at a night food stall: a neat dome of white rice, a generous spoon of glossy red chilli sambal, sliced cucumber and shredded raw cabbage, and [PROTEIN]. Warm side light, a little steam, shallow depth of field, 4:3, no text, no hands, no cutlery.

| Protein | [PROTEIN] |
|---------|-----------|
| Ayam | a piece of crispy fried chicken smashed flat and smothered in red chilli sambal |
| Talapia | a whole crispy deep-fried tilapia fish topped with red chilli sambal |
| Keli | a crispy deep-fried catfish, smashed and topped with red chilli sambal |

**Add-on edit prompt:** *"Same plate, same angle, same lighting and background. Add [ADD-ON] on the right side of the plate. Change nothing else."*

| Set | [ADD-ON] |
|-----|----------|
| B | a fried egg, sunny side up, with crispy lacy edges |
| C | a pile of crispy battered fried spinach leaves |
| D | crispy fried beef lung slices |
| E | stir-fried cabbage |
| F | a crispy battered fried enoki mushroom cluster |
| G | crispy battered fried water spinach (kangkung) |
| H | crispy battered fried oyster mushrooms |

**Exports:** `food/{protein}-{set}.avif|webp`, 3 sizes (480/800/1200 wide). Paru: confirm with the owner whether it is beef lung (assumed).

### 9.7 3D asset pipeline

1. **Image-to-3D** from the front-only sheets (9.2B, 9.4B) and from food references (9.6) for props.
2. **Blender cleanup:** fix hands and feet, remesh or decimate to tier budgets (§7.3), clean UVs, re-bake textures to 2K/1K, separate eyes and brows. Apply the **A-pose** and face −Z.
3. **Rig the Monster** with Mixamo auto-rig (humanoid). In Blender add: comb (2 bones), wattle (1), brows (2), beak/jaw (1), tail (3), and a `hand_R_prop` socket for the antan/tongs. Weight-paint these by hand. **Rooster:** custom 12-bone rig in Blender.
4. **Clips:**
   - From Mixamo's library, retargeted: walk/stomp, roar, flex, stop (Mixamo has mutant-style walk, roar and flex clips that suit the Monster).
   - Keyframed by hand in Blender: `wake`, `peck_chili`, `shudder` (rooster); `tie_headband`, `kitchen_idle`, `swap_protein` beats, `swap_addon` beats, `present`, `sneak_timun`; `cat_flee` (cat).
5. **Export** GLB → `gltf-transform` (Meshopt, KTX2, resample, quantize).
6. **Licences:** save a copy of Mixamo's/Adobe's current terms and the image-to-3D service's commercial-use terms in `/licenses` with the date.

### 9.8 Full 3D asset list

| # | Asset | Used in | How it is made | Licence |
|---|-------|---------|----------------|---------|
| 1 | Night sky dome, moon, clouds | All | Code: gradient shader, moon sprite + glow, scrolling noise clouds | Own code |
| 2 | Fireflies | 1–3 | Code: instanced points, analytic loops, additive | Own code |
| 3 | Rumah kampung (2–4 variants) | 1, 3 | Modular stylised kit made in Blender from concept 9.5A/C (walls, louvred windows, stairs, zinc/attap roof) | Own work |
| 4 | Reban (intact + pre-fractured) | 1–2 | Blender; planks pre-cut into debris pieces with seeded launch data | Own work |
| 5 | Trees: kelapa, pisang; bushes; pagar buluh | 1, 3 | **Quaternius** or **Kenney** stylised nature packs (CC0), or own Blender models; instanced | CC0 / own |
| 6 | Kampung props: ampaian + sarongs, unbranded kapcai, tempayan, pelita, puddles | 3 | Own Blender models; sarongs use a cloth vertex shader (sway from `p` + idle) | Own work |
| 7 | Ground, lorong path | 1, 3 | Code: plane with noise displacement; Poly Haven ground textures | CC0 |
| 8 | Small rooster | 1–2 | §9.4 + §9.7 | Own (AI-assisted) |
| 9 | Monster | 2–kitchen | §9.2 + §9.7 | Own (AI-assisted) |
| 10 | Kampung cat | 3 | Image-to-3D or CC0 model + small rig | Own / CC0 |
| 11 | Steam, smoke burst, embers, dust, debris | 2–4 | Code: analytic GPU particles (Halo pattern) | Own code |
| 12 | Dapur: brick stove, kuali, lesung batu + antan, tongs, baskets, counter, zinc roof, string lights | 4, kitchen | Own Blender models from concept 9.5D | Own work |
| 13 | Signboard | 4, kitchen | Plane with the HD logo (9.1) as emissive texture | Client's logo |
| 14 | Stove fire | 4, kitchen | Code: flame shader cards + flickering point light | Own code |
| 15 | Plate + base food (nasi, sambal, timun, kobis) | Kitchen | Plate: code (`LatheGeometry`); food: stylised low-poly from 9.6 refs | Own |
| 16 | Proteins: ayam gepuk, talapia, keli | Kitchen | Image-to-3D from 9.6 refs, ≤ 3k tris each | Own (AI-assisted) |
| 17 | Add-ons ×7 | Kitchen | Image-to-3D or simple Blender models, ≤ 2k tris each | Own (AI-assisted) |
| 18 | Kitchen FX (sambal splash, sizzle, flame burst, crumbs) | Kitchen | Code: pooled time-based particles | Own code |
| 19 | Fonts | Global | Bangers, Lilita One, Plus Jakarta Sans (Fontsource, WOFF2) | SIL OFL 1.1 |
| 20 | Sounds (optional) | Global | Recorded at the stall, or Freesound CC0 only | Own / CC0 |
| 21 | Hero poster, fallback stills, OG image, kitchen poster | Global | Captured from the 3D build by a Playwright script (Halo pattern) | Own renders |

**Sourcing rules:** same as Halo §8. No real brands on props (motorcycle, packaging, bottles). No halal logo anywhere unless certified (A12).

### 9.9 Generated image manifest (v1, 30 Nov 2026)

**Where the files are:** Higgsfield project **"Ayam Gepuk Monster"** (project ID `b9bebbd3-4ba3-4613-aa37-306582baa2ed`), in four folders: `01 Logo`, `02 Characters`, `03 Kampung scenes`, `04 Food`. Download the PNGs from there into the repo at the paths in the **Repo file** column, then convert per §9.1/§9.6 (AVIF/WebP, 3 sizes) as part of M0.

**Model:** Nano Banana 2.1, 2K, except #00 (ByteDance 4K upscale). **Reference chain:** #01 was made from the logo; #02–#04 and #07–#09 from #01; #05 from #04; every food plate from its protein's Set A plate.

**Base URL** for the Source column: `https://d8j0ntlcm91z4.cloudfront.net/user_32H833bOxcbzz4SlTckSC5SXsTs/`

#### Logo and characters

| # | Repo file | Size | Higgsfield job | Source file (append to base URL) | Status |
|---|-----------|------|----------------|----------------------------------|--------|
| 00 | `art/logo/logo-upscaled-4k.png` | 3785×4096 | `09fdbe45-b9d2-440f-87b8-1079c55b66c5` | `hf_20261130_151137_09fdbe45-b9d2-440f-87b8-1079c55b66c5.png` | ✅ Sharp, same design. Still needs background removal and SVG trace (§9.1 steps 2–3). |
| — | `art/logo/logo-original.png` | 341×370 | upload `ad61655e-60f3-4dc1-b549-93202184f6fd` | (the client's screenshot) | Source |
| 01 | `art/characters/monster-turnaround.png` | 2752×1536 | `405e0665-564a-4b43-91ce-6fb188df7e8e` | `hf_20261130_152632_405e0665-564a-4b43-91ce-6fb188df7e8e.png` | ✅ **v2 (use this).** Front/side/back, A-pose, matches logo. Side view corrected: tail at the back only, three toes forward + one back toe. **Master reference for the Monster.** |
| 01-v1 | *(do not use)* | 2752×1536 | `331bb936-3dbf-4413-bb85-c58a49a893f1` | `hf_20261130_151152_331bb936-3dbf-4413-bb85-c58a49a893f1.png` | ❌ Superseded. Side view had tail feathers in front of the belly and backwards feet. #02, #03 and #07–#09 were made from this version but only show the front or draw their own feet, so they are unaffected. |
| 02 | `art/characters/monster-front.png` | 1792×2400 | `3fc55b26-e23c-4da8-a6bd-3dafb74d3429` | `hf_20261130_151327_3fc55b26-e23c-4da8-a6bd-3dafb74d3429.png` | ✅ Image-to-3D input |
| 03 | `art/characters/monster-expressions.png` | 2528×1696 | `1e78b75a-755e-4119-85e6-b07dafb700c5` | `hf_20261130_151321_1e78b75a-755e-4119-85e6-b07dafb700c5.png` | ✅ 6 expressions: angry, roar, grin, chewing, spicy-sweat, wink + thumbs-up |
| 04 | `art/characters/rooster-turnaround.png` | 2752×1536 | `2dd38ee7-d8a4-46fd-9430-f4cf639ac65c` | `hf_20261130_152635_2dd38ee7-d8a4-46fd-9430-f4cf639ac65c.png` | ✅ **v2 (use this).** Side view corrected the same way as #01. Reads as the same bird. Proportions are taller than "small and chubby"; scale it down in 3D. |
| 04-v1 | *(do not use)* | 2752×1536 | `34c7a0f4-5d4c-440f-a73f-1a0864220bc8` | `hf_20261130_151324_34c7a0f4-5d4c-440f-a73f-1a0864220bc8.png` | ❌ Superseded: same side-view errors as 01-v1. |
| 05 | `art/characters/rooster-front.png` | 1792×2400 | `b45a5a36-d106-4022-a648-13bd892dec27` | `hf_20261130_151417_b45a5a36-d106-4022-a648-13bd892dec27.png` | ✅ Image-to-3D input |

#### Kampung scene concepts (21:9, 3168×1344)

| # | Repo file | Higgsfield job | Source file | Status |
|---|-----------|----------------|-------------|--------|
| 06 | `art/scenes/01-reban-night.png` | `4d5a2dc2-f06f-4489-856d-873f17820c43` | `hf_20261130_151151_4d5a2dc2-f06f-4489-856d-873f17820c43.png` | ✅ Reban, cili plant, rumah kampung, full moon, fireflies. Also a candidate for the hero poster mood. |
| 07 | `art/scenes/02-transformation.png` | `e316de56-4810-478b-a33b-3dc935d95a32` | `hf_20261130_151329_e316de56-4810-478b-a33b-3dc935d95a32.png` | ✅ Planks blasting, fire comb, embers |
| 08 | `art/scenes/03-kampung-stomp.png` | `36a6878a-8fa4-4f94-b1b7-5ff67c9ca6f2` | `hf_20261130_151320_36a6878a-8fa4-4f94-b1b7-5ff67c9ca6f2.png` | ✅ Lane, stilt houses, kapcai, sarongs, fleeing cat |
| 09 | `art/scenes/04-dapur-monster.png` | `fbc1e828-d00a-47df-a961-20b016ddd524` | `hf_20261130_151322_fbc1e828-d00a-47df-a961-20b016ddd524.png` | ✅ Brick dapur, kuali, lesung + antan, headband, blank signboard. Defines kitchen framing K0. |

#### Food renders (4:3, 2400×1792) — placeholders, A11 applies

| # | Repo file | Set | Higgsfield job | Source file |
|---|-----------|-----|----------------|-------------|
| 10 | `public/food/ayam-A.png` | Ayam Gepuk | `20b4c66d-b2c6-432f-aaeb-d0926fa9592f` | `hf_20261130_151148_20b4c66d-b2c6-432f-aaeb-d0926fa9592f.png` |
| 11 | `public/food/ayam-B.png` | + Telur | `72103fb6-f833-473f-a20c-a21634e71367` | `hf_20261130_151325_72103fb6-f833-473f-a20c-a21634e71367.png` |
| 12 | `public/food/ayam-C.png` | + Bayam Crispy | `2c63a2db-880c-41f4-8100-a0ea2d0083d5` | `hf_20261130_151323_2c63a2db-880c-41f4-8100-a0ea2d0083d5.png` |
| 13 | `public/food/ayam-D.png` | + Paru Crispy | `834fc544-752f-421c-bbdb-d40afcefa80c` | `hf_20261130_151325_834fc544-752f-421c-bbdb-d40afcefa80c.png` |
| 14 | `public/food/ayam-E.png` | + Kobis Goreng | `6c3f8fb2-ac09-40c3-b3f4-3f6f5a0941b8` | `hf_20261130_151331_6c3f8fb2-ac09-40c3-b3f4-3f6f5a0941b8.png` |
| 15 | `public/food/ayam-F.png` | + Inoki Crispy | `fb9a1302-4953-4a34-9913-8883abdb1f76` | `hf_20261130_151321_fb9a1302-4953-4a34-9913-8883abdb1f76.png` |
| 16 | `public/food/ayam-G.png` | + Kangkung Crispy | `e33e1e86-fa84-4c22-86c4-b0bc1fd07287` | `hf_20261130_151323_e33e1e86-fa84-4c22-86c4-b0bc1fd07287.png` |
| 17 | `public/food/ayam-H.png` | + Cendawan Crispy | `0c78bbb2-b2ae-4fe9-b627-6d6bd7f94dda` | `hf_20261130_151346_0c78bbb2-b2ae-4fe9-b627-6d6bd7f94dda.png` |
| 18 | `public/food/talapia-A.png` | Talapia | `38e9d458-1a89-4729-8c29-d5eefc886c49` | `hf_20261130_151150_38e9d458-1a89-4729-8c29-d5eefc886c49.png` |
| 19 | `public/food/talapia-B.png` | + Telur | `14167d66-5cc0-4337-904a-2dafc81b842c` | `hf_20261130_152031_14167d66-5cc0-4337-904a-2dafc81b842c.png` |
| 20 | `public/food/talapia-C.png` | + Bayam Crispy | `3c69dc92-bc7e-4ed8-ae41-f415e80c1adc` | `hf_20261130_151419_3c69dc92-bc7e-4ed8-ae41-f415e80c1adc.png` |
| 21 | `public/food/talapia-D.png` | + Paru Crispy | `722672d9-c27a-4785-aa0f-412c2f60f5b7` | `hf_20261130_151421_722672d9-c27a-4785-aa0f-412c2f60f5b7.png` |
| 22 | `public/food/talapia-E.png` | + Kobis Goreng | `5e9fcfd3-4a02-493b-8720-411ced10be15` | `hf_20261130_151419_5e9fcfd3-4a02-493b-8720-411ced10be15.png` |
| 23 | `public/food/talapia-F.png` | + Inoki Crispy | `0ec46143-8142-43a3-8c6e-add6ca8c025d` | `hf_20261130_151424_0ec46143-8142-43a3-8c6e-add6ca8c025d.png` |
| 24 | `public/food/talapia-G.png` | + Kangkung Crispy | `d331de2e-aa89-499f-9efc-e296cb8a2f4d` | `hf_20261130_151423_d331de2e-aa89-499f-9efc-e296cb8a2f4d.png` |
| 25 | `public/food/talapia-H.png` | + Cendawan Crispy | `c7a7e930-93d7-43cc-a1c9-f2c4cac920a4` | `hf_20261130_151418_c7a7e930-93d7-43cc-a1c9-f2c4cac920a4.png` |
| 26 | `public/food/keli-A.png` | Keli Gepuk | `3f2da5fe-32d6-4b22-93e5-53cf1e770939` | `hf_20261130_151150_3f2da5fe-32d6-4b22-93e5-53cf1e770939.png` |
| 27 | `public/food/keli-B.png` | + Telur | `5f6efa00-3f38-48fb-adb3-49eeabe139ac` | `hf_20261130_151356_5f6efa00-3f38-48fb-adb3-49eeabe139ac.png` |
| 28 | `public/food/keli-C.png` | + Bayam Crispy | `c0a8a206-d229-461a-a5e4-ea9863ba949b` | `hf_20261130_151349_c0a8a206-d229-461a-a5e4-ea9863ba949b.png` |
| 29 | `public/food/keli-D.png` | + Paru Crispy | `918bf0c6-65c9-4167-b5b0-f42a9c708926` | `hf_20261130_151347_918bf0c6-65c9-4167-b5b0-f42a9c708926.png` |
| 30 | `public/food/keli-E.png` | + Kobis Goreng | `b494b240-a6b7-474d-9d14-7a3554121ed6` | `hf_20261130_151352_b494b240-a6b7-474d-9d14-7a3554121ed6.png` |
| 31 | `public/food/keli-F.png` | + Inoki Crispy | `73caec34-bf83-46c9-9c86-58fe83f25478` | `hf_20261130_151348_73caec34-bf83-46c9-9c86-58fe83f25478.png` |
| 32 | `public/food/keli-G.png` | + Kangkung Crispy | `b7d08f00-2ed6-4291-a0a3-7c5e17fbe488` | `hf_20261130_151347_b7d08f00-2ed6-4291-a0a3-7c5e17fbe488.png` |
| 33 | `public/food/keli-H.png` | + Cendawan Crispy | `ef3b6406-ab18-4c7c-a6c6-aa5fc1591d90` | `hf_20261130_151354_ef3b6406-ab18-4c7c-a6c6-aa5fc1591d90.png` |

**Review notes (checked visually):**
- All 24 plates match their protein's Set A in plate, angle and light, so switching sets in the menu looks like only the add-on changes.
- **The three proteins have different backgrounds** (each base was generated separately): Ayam = busy stall behind, Talapia = darker wood and warmer lights, Keli = lower angle with string lights. Switching protein tabs shows a background change. Acceptable as placeholders. If it bothers you, regenerate Talapia A and Keli A using Ayam A as reference, then redo their 7 edits (16 images, 32 credits).
- **Turnaround side views need checking every time.** Image models paint each view as a separate flat picture and copy patterns between them. Both v1 sheets put tail feathers on both sides of the hips and drew the feet backwards. Fixed by editing only the side view with explicit bird anatomy: tail at the rump only; three long toes forward, toward the beak; one short toe back; feathered thigh, then a straight scaly shank. Any future turnaround prompt must include those lines.
- Both characters have hand-like wing tips with fingers, not feathered wings. This is intentional for the Monster (it holds the antan and tongs) and matches the logo. It also suits the humanoid Mixamo rig for the rooster.
- #19 (Talapia + Telur) failed the first time on a false content flag and was regenerated with reworded instructions; the result is fine.
- Food renders show the stall's dishes as an AI model imagines them. Replace them with real photos before launch, or get the owner's OK on each (A11).
- Credits used: about 74 (36 jobs, including the two turnaround fixes).

### 9.10 Crucial 3D models (v1, 30 Nov 2026)

Only the five models the story and kitchen cannot work without were generated. Plate, base food, the 7 add-ons, kampung props and kitchen props are modelled in Blender (simple shapes, full control over size and poly count). The add-ons can share one "crispy pile" mesh with different tints, plus a flat fried egg.

**Folder:** Higgsfield project "Ayam Gepuk Monster" → `05 3D models`. Base URL as §9.9.

#### Inputs

| What | Higgsfield ID | Notes |
|------|---------------|-------|
| Monster views: front / left / back / right | uploads `a86fd9e9-2c04-40d2-8258-4e448b0ef5dd` / `51a4217b-1406-4d61-8f0d-a4a849ce3ef9` / `2eea31e4-6e63-4be2-888b-80d7605f1e62` / `c50ca301-51c7-4ed8-9948-6e0bc860563b` | Cut from turnaround #01 v2 in the browser (no AI redraw), each padded to a ~1550 px square. "Right" is the left view mirrored. |
| Rooster views: front / left / back / right | uploads `032aa048-2b1a-4a23-8f45-e5ada5622a37` / `dc744656-2efc-4994-8aa0-bfecad50acf6` / `97524240-e5ec-4c28-ad06-09244f545fb4` / `c85658c4-2adf-4bf3-b718-8f8f717dafdf` | Cut from turnaround #04 v2 the same way |
| Ayam gepuk alone, on white | job `0e17d325-b36a-447c-9a0b-97cb55ff84be` | Nano Banana, from plate #10 |
| Talapia alone, on white | job `c5a74043-5ac4-4560-8ac6-476bc3524b51` | From plate #18 |
| Keli alone, on white | job `63c3e37b-481b-4ddc-9dd4-9d0ff542caca` | From plate #26. The first try (`ac7996c8-…`) kept the plate and table behind it, so it was redone. |
| Logo, background removed | job `31f8e552-8e11-45cb-8e56-cbbec87b207c` → `hf_20261130_154108_31f8e552-8e11-45cb-8e56-cbbec87b207c.png` | Transparent PNG, 4K. A small dark smudge is left at the lower right of "MONSTER"; clean it before the SVG trace. |

#### Models

| Model | Higgsfield job | Source file (append to base URL) | Real format | Triangles | Check |
|-------|----------------|----------------------------------|-------------|-----------|-------|
| **Monster** | `6cd51727-86f1-43f8-a195-c03683d6fd73` | `hf_20261130_154051_6cd51727-86f1-43f8-a195-c03683d6fd73.glb` | **FBX** (8.8 MB) | ~90k (quads) | ✅ Matches the sheet from all 4 sides; tail at the back; toes forward; vest flame pattern on the back; textured |
| **Rooster** | `4f79eec3-53f9-4c26-b650-00fbeabd7d7b` | `hf_20261130_154057_4f79eec3-53f9-4c26-b650-00fbeabd7d7b.glb` | **FBX** (7.0 MB) | ~58k (quads) | ✅ Chubby, sleepy eyes; tail at the back; textured |
| Ayam gepuk | `d5b1c1e7-2dde-4535-98fb-b2208cd55deb` | `hf_20261130_154101_d5b1c1e7-2dde-4535-98fb-b2208cd55deb.glb` | GLB (10.4 MB) | ~7.9k | ✅ Crispy smashed piece with sambal on top |
| Talapia | `9d3a2c3c-272b-4658-9075-a3774842ec40` | `hf_20261130_154105_9d3a2c3c-272b-4658-9075-a3774842ec40.glb` | GLB (16.6 MB) | ~7.6k | ✅ Whole fish with sambal; **comes out tilted**, rotate flat |
| Keli | `bd640b28-07ac-4506-8e20-46f7e2346558` | `hf_20261130_154150_bd640b28-07ac-4506-8e20-46f7e2346558.glb` | GLB (12.3 MB) | ~7.9k | ✅ Whole catfish with sambal |

Settings used: characters = Tripo H3.1 Multiview (front, left, back, right), detailed geometry and texture, quad mesh, face limit 50k (Monster) / 30k (rooster), 19.5 credits each. Food = Tripo H3.1 Image to 3D, detailed texture, face limit 8k, 9 credits each.

**Cleanup required in Blender before rigging (part of M0):**
1. **The character files are FBX even though they end in `.glb`** (the quad-mesh option outputs FBX). Rename them to `.fbx` before importing. The food files are real GLB.
2. **Both characters face +X (sideways), not the camera.** Rotate them −90° on Z (Blender) so they face −Y, then apply rotation.
3. **Scale:** the characters come in at ~98 units tall. Set the Monster to ~2.2 m and the rooster to ~0.5 m (the rooster must look small next to the reban), then apply scale.
4. **Reduce polygons** to the tier budgets in §7.3: Monster 35k / 20k / 12k, rooster 8k / 6k / 4k. Use Decimate (planar first, then collapse) and keep the quads around the joints for clean bending.
5. **Textures are large** (the food files are 10–17 MB, mostly texture). Bake down to 2K (characters) / 512 px (food), then KTX2 via `gltf-transform` (§1). Target ≤ 1.5 MB per character and ≤ 150 KB per food item.
6. **Food:** rotate the talapia flat; set real-world size (ayam piece ~12 cm, talapia ~25 cm, keli ~30 cm); target ≤ 3k triangles each.
7. Then rig per §9.7 step 3 (Mixamo for both, plus the extra comb/wattle/brow/beak/tail bones).

Credits for this step: ~82 (4 images + 5 3D models + background removal). Running total for the project so far: ~156 credits (balance 1,976 → 1,820).

---

## 10. Visual direction

- **Palette** (from the logo and menu board): arang black `#0E0B0A`, kampung night blue `#0F1A2B`, comb red `#D7261E`, sambal red `#E43A1F`, berapi orange `#FF7A1A`, menu yellow `#FFC21A`, nasi white `#F6F1E7`. Protein tabs: Ayam `#D7261E`, Ikan Talapia `#1E6FB8`, Keli Gepuk `#2F8A3E`.
- **Lighting:** cool moonlight key, warm orange practicals (pelita, windows, fire). The Monster always has a warm rim light so it reads against the night.
- **Text:** nasi-white text with a soft dark shadow; headlines uppercase Bangers with a 2px dark stroke (echoing the logo's outlines). Never pure `#FFF` on bloom.
- **Buttons:** primary = menu yellow with arang text, chunky rounded rectangle, 3px dark bottom edge (pressed look); secondary = 2px outline. Hover: lift 2px + slight tilt (desktop only). Focus ring: berapi orange, 3px.
- **Menu panel:** dark board texture, coloured tab headers like the physical menu, yellow "FREE REFILL" sticker slightly rotated.
- **Onomatopoeia:** Bangers, yellow fill, red stroke, pops in with a 120 ms overshoot scale, then fades.
- **Easing:** `power2.inOut` camera, `power3.out` text in, `power2.in` text out, `back.out(2)` for pops and the plate slam.
- **Grain:** 2% CSS film grain over everything, same as Halo.

---

## 11. Build milestones

| # | Milestone | Done when |
|---|-----------|-----------|
| M0 | Images + character | §9 images generated (**done 30 Nov 2026, §9.9**) and approved by Wyse; logo traced to SVG; rooster, Monster and 3 proteins turned into 3D (**raw models done 30 Nov 2026, §9.10**), then cleaned up and rigged with all clips; remaining food and props modelled in Blender. |
| M1 | Skeleton | Vite + TS, Lenis + ScrollTrigger + Three on one ticker, timeline in vh, stages toggling by range, dev GUI showing `p`, `menu.ts` with price test passing. |
| M2 | Hero + Transformation | Kampung yard, reban, rooster, chilli, steam, smoke swap, plank debris, roar; Meter Pedas; reversal test passes for 0–420vh. |
| M3 | Kampung + Dapur | Spline walk with planted feet, footfall FX, cat, statements; stall, headband, fire; hand-off to K0. |
| M4 | Monster Kitchen | Director, all sequences, rapid-click handling, FX, menu panel (desktop + mobile), kitchen QA passing. |
| M5 | Order + Lokasi | Cart, WhatsApp builder, delivery links, hours with open/closed badge, click-to-load map, JSON-LD. |
| M6 | Tiers + Mobile | Tier detection, runtime monitor, mobile framing, reduced motion, tested on a budget Android. |
| M7 | Fallback + Stills | Capture script, static journey, no-JS check, context-loss handling. |
| M8 | Content + Polish | All §13 placeholders filled, owner signs off copy and prices, real food photos in (or renders approved), sound pass, accessibility pass, credits complete. |

---

## 12. Acceptance checklist

- [ ] All four story scenes play in order from scroll alone, with no pops; the story reversal test (§4.5) passes.
- [ ] Changing protein triggers the gepuk sequence; changing set triggers the fry sequence; rapid clicking always ends on the right plate within 3 s (§5.6).
- [ ] All 24 sets, names and prices match §6.7 exactly.
- [ ] A test order opens WhatsApp on Android and iPhone with the correct message, number and total.
- [ ] Open/closed badge is correct in Malaysia time, tested with a visitor clock set to another time zone.
- [ ] Every headline, button and label matches §6, and the owner has approved the copy.
- [ ] **No `{{PLACEHOLDER}}` text anywhere** in the built site (a build step fails if any remain).
- [ ] No halal logo or claim unless a certificate was provided.
- [ ] Food images are real photos, or each AI render has the owner's OK.
- [ ] 60 fps on the reference laptop; budget Android holds ≥ 30 fps or falls back cleanly.
- [ ] Mobile, reduced motion, fallback and no-JS all show the full menu and a working way to order.
- [ ] Lighthouse (mobile): Performance ≥ 85, Accessibility ≥ 95, SEO ≥ 95, CLS 0.
- [ ] Every third-party asset has its licence saved in `/licenses` and is credited where required.

---

## 13. Placeholders to fill (from the owner)

| Placeholder | What is needed | Used in |
|-------------|----------------|---------|
| `{{WHATSAPP_NUMBER}}` | Order number in international format, e.g. `60123456789` | Order, nav, no-JS |
| `{{ADDRESS}}` | Full stall address | Lokasi, JSON-LD |
| `{{GEO}}` | Latitude, longitude of the stall | Waze/Maps links, JSON-LD |
| `{{HOURS}}` | Opening hours per day, plus off days | Lokasi, open/closed badge, JSON-LD |
| `{{GRABFOOD_URL}}` | GrabFood listing link (or remove button) | Order |
| `{{FOODPANDA_URL}}` | foodpanda listing link (or remove button) | Order |
| `{{SOCIAL_LINKS}}` | TikTok, Instagram, Facebook URLs | Footer |
| `{{DOMAIN}}` | Website domain | Hosting, OG tags, JSON-LD |
| Order options | Does the stall do Bungkus and Makan di kedai? Any order cut-off time? | Order form |
| Spellings | "Talapia" and "Inoki" as on the board, or "Tilapia" / "Enoki"? | Menu |
| Paru | Beef lung? | Food render prompt |
| Halal certificate | Certificate and number, if any (A12) | Footer |
| Food photos | Real photos of each protein and add-on (A11) | Menu images |
| Copy sign-off | Owner approves §6 | Launch |
