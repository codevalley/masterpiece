# Gallery Home: design

Date: 2026-11-15. Branch: `personal/cinematic-home`. Target: the owner's Samsung
QA43LS03B (2022 The Frame, Tizen 6.5, ARMv7, Chromium-85-class web engine).

The approved visual reference is the clickable prototype
`.superpowers/brainstorm/9176-1794762477/content/prototype-v5.html` (ignored
folder; screenshots below are described in words so this document stands alone).

## 1. Intent

The owner wants the TV's home screen to feel like **browsing a gallery**, not a
streaming menu. The reference points were a SnazzyLabs demo of a polished Frame
launcher (themed full-screen backgrounds per device, a "Switching to …" handoff
screen, refined type) and Samsung's own Art Mode browser. Today's launcher
("cinematic" layer in `app/cinema.js`) works but reads as rudimentary: large
type, cards that are miniature copies of the background, art that doesn't feel
tied to its tile, and a loader that vanishes before the app appears.

Success is a Home the owner finds **lovable**: finesse and quality on par with
the demo. Only once it is lovable will the physical Home button be pointed at it
(separate, later task).

## 2. Goals, non-goals, anti-goals

Goals
- A full-bleed **painting per tile** that fills the screen, each in its own art
  style, built from the app's **brand colours**, with the **brand mark worked
  into the art** (abstracted, zoomed, folded into the scene) and a scene that
  evokes the activity (watching, listening, playing, mirroring).
- A **quiet, small, blended label** set into the painting (no card) and a row of
  **icon tiles** (brand marks), visually distinct from the painting.
- A **handoff loader** that stays until the app/device actually takes over.
- An **ambient state**: after idle, controls fade and only the art remains.
- **Settings, All apps and the editor restyled** to the same language so the
  experience doesn't change character when leaving Home (second phase).
- Optimise for design quality. Performance matters only as far as it would
  visibly hurt the design on the TV.

Non-goals
- Native Art Mode content, or pushing pictures from a Mac into Art Mode
  (explicitly rejected by the owner).
- Physical Home-button / startup assignment (deferred until Home is lovable).
- Upstream contribution or public release of this personal build.
- Live image generation on the TV; all art is produced offline and bundled.

Anti-goals (would be failure even if it "works")
- Art that looks random or generic relative to its tile.
- Garbled or melted brand marks, stray AI lettering, watermarks.
- Big, heavy type; tiles that are thumbnails of the background.
- A loader that flashes and disappears, or claims success before the TV acts.
- Breaking remote navigation, saved preferences, or the ES5/Chromium-85 rules.

## 3. Constraints (from the project)

- Runtime is HTML/CSS/**ES5** JavaScript (`npm run lint` enforces ES5 grammar).
  CSS must not use `inset` or flex `gap` (enforced by `scripts/check.py`); use
  explicit edges and child margins.
- **No live blur / `backdrop-filter`** and no pixel analysis on the animation
  path (`AGENTS.md`, `docs/assets.md`). Effects are baked into images or done
  with opacity/transform only.
- Logical stage is 1920×1080, scaled uniformly; check at 1920×1080 and 1280×720.
- Keep `device.js` as the only Tizen boundary; keep the stable app identity
  `nClrkHome1.FrameHome` (the build is re-signed with the owner's identity at
  package time, see `docs/my-frame-setup-guide.md`).
- Preferences key `cleanframe.home.v1` and its migrations must keep working.
  Saved Home order (`S.c.home`) still controls tile order.
- Fonts and art must be bundled locally with licences recorded
  (`app/assets/fonts/SOURCES.json`, `THIRD_PARTY_NOTICES.md` pattern).
- Browser preview remains: `?cinema=1` simulates launches; the packaged widget
  (file entry) uses real device calls. Browser tests never contact the TV.

## 4. Approaches considered

Home surface (look)
- A. Gallery mat (art inset in a paper mat). B. **Full-bleed canvas**.
  C. Shadowbox wall. **Owner chose B.**

Art source
- Public-domain paintings matched by theme: tried; rejected by the owner as
  "random compared to the tile" and the compositions fight the label/strip.
- Existing vector illustrations (`app/assets/cinema/*`): read as illustration,
  not painting.
- **Made-to-order art per tile (chosen).** Three ways to get the brand mark in:
  describe it in words (unreliable), **paint from the real mark as a reference
  image (chosen)**, or paint the scene then composite the mark (fallback for any
  tile where the reference method can't hold the shape).

Type (on the canvas)
- Instrument Serif/Sans; **Fraunces (soft) + Hanken Grotesk (chosen, "B")**;
  Cormorant + Hanken; Geist only.

Platform
- Ground-up rewrite vs **"middle path" (chosen)**: keep `device.js`, signing,
  packaging, preference storage and the check suite; rebuild the experience
  layer (Home, loader, then Settings/All apps/editor styling).

## 5. The design (decided with the owner)

### 5.1 Home layout (1920×1080 logical px; values from the approved prototype)

```
┌──────────────────────────────────────────────────────────────────────────┐
│                                   Art Mode   All apps   Settings   9:41  │
│                                                                          │
│                         [ full-bleed painting for the                    │
│                           selected tile; mark + focal                    │
│                           subject in the right / upper half ]            │
│  FILMS & SERIES                                                          │
│  Netflix                                                                 │
│  An evening of stories                                                   │
│  [OK] to watch                                                           │
│                                                                          │
│  (x) (▭) [N] (~) (tv) (≋) (▶) (LIV) (Jio)                               │
│           Netflix                                                        │
└──────────────────────────────────────────────────────────────────────────┘
```

- **Painting**: full-bleed, `background-size: cover`. A static, baked tone layer
  darkens the lower-left (radial) and the top/bottom edges so the label and
  tiles read; a static fine canvas-grain overlay (pre-rendered image, not a CSS
  filter) at low opacity.
- **Label** (lower-left, left edge ≈ 81px, bottom ≈ 204px):
  kicker in Hanken Grotesk 600, ≈ 11.5px, letter-spacing 0.3em, uppercase,
  ~70% cream; title in **Fraunces** (SOFT 100, opsz 144, weight ≈ 360),
  ≈ 67px, tracking −0.022em; mood line Fraunces italic ≈ 21px, ~82% cream;
  hint "OK to watch/listen/play/connect" Hanken ≈ 11.5px with a hairline key
  box. Cream = `#f3eee4`. Soft text-shadow only (no plates/cards).
- **Icon tiles** (bottom-left row, left ≈ 81px, bottom ≈ 63px): ≈ 71px rounded
  squares (radius ≈ 18px), dark translucent fill (rgba(18,16,14,.42)) with a
  hairline inner border, brand mark in cream at ~78%. Selected tile: lifts
  ≈ 10px and scales 1.14, cream plate, mark in **brand colour**, name caption
  below (Hanken ≈ 11px). When focus is in the top controls, the selected tile
  shows a quiet "selected but not focused" state (no lift, cream outline).
  Marks render from bundled SVGs (CSS mask or inline SVG fill). Apps without a
  usable mark (SonyLIV, JioHotstar) use a short wordmark set in Fraunces in
  brand colour until a proper mark is sourced.
- **Top-right**: Art Mode, All apps, Settings as small Hanken words (≈ 14px,
  ~62% cream); focused control gets a cream pill; clock in Fraunces ≈ 25px.
  Clock keeps the existing 12-hour, minute-boundary behaviour.

### 5.2 Navigation (unchanged model, new surface)

- Left/Right moves along the tiles without wrapping; Up enters the top controls
  (Left/Right between them); Down/Back returns to the tiles. OK opens. Focus
  never launches. Saved order comes from `S.c.home`; the existing editor still
  manages membership/order. All key handling continues to go through
  `main.js`'s `press()` and existing panel stack.
- With nine tiles the row fits without scrolling. If Home holds more than fits
  (the cap is 9 today), the row scrolls to keep the selection visible; this is
  not expected with the current cap.

### 5.3 Motion (finesse)

- Painting change: cross-fade ≈ 900ms ease, with the incoming painting settling
  from scale 1.035 → 1 over ≈ 2.4s (transform + opacity only; two stacked image
  layers, the old one keeps the complete previous image until the new one has
  loaded).
- Label change: old text fades/lifts out in ≈ 160ms; new text rises in ≈ 520ms
  with a 30ms stagger per line.
- Tile selection: ≈ 380ms spring-like ease on transform; colour changes ≈ 260ms.
- Reduced motion (`prefers-reduced-motion`): no scaling/movement; opacity only.
- OK and Back act once per press; held arrows auto-repeat (existing behaviour,
  `main.js` keydown handler). Painting cross-fades must tolerate fast repeats:
  only the latest selection's painting is shown once loaded; intermediate ones
  may be skipped.

### 5.4 Handoff loader ("Opening …")

- On OK: the painting stays, dims under a dark radial veil and slowly pushes in;
  label and tiles fade; a loader shows the brand mark in brand colour, a small
  verb line ("Opening" / "Switching to" for HDMI / "Getting ready for" for
  AirPlay), the app name in Fraunces, a thin brand-colour progress line, and a
  quiet "Back · return to Home" hint. AirPlay keeps its Mac instruction line.
- **Dismissal rule (the key fix):** the loader stays up until the launcher is
  actually hidden by the TV (`visibilitychange` → hidden) or an error returns.
  A successful launch *callback* alone does not dismiss it. If neither happens
  within a bounded time (≈ 8s after the success callback, aligned with the
  adapter's existing 8s limits), the loader turns into a quiet inline message
  ("Netflix is taking a while…  Back to return") rather than vanishing.
- Errors from `device.js` show inline in the loader's place, in the same
  language (title, one line, Back), replacing today's separate message panel
  for launch failures. Messages stay truthful; no simulated success.
- Back during loading cancels where possible (`FrameDevice.cancelSource()` for
  HDMI) and returns Home; an already-sent native request may not be
  cancellable, and the copy must not claim otherwise.
- On return to the launcher (visible again), Home shows with the same selection,
  painting and no loader.
- Xbox remains a source switch (HDMI 2 via `FrameDevice.setSource(2, …)`).

Required changes to today's wiring (verified against the code; builder decides
exact names):
- **Split the launch hook.** Today `launch()` calls `FrameCinema.finishLaunch()`
  for both success and error (`main.js` ~475–479), closing the loader on the
  callback. Replace with separate success (keep loader, start the new
  post-success timer owned by the Home module) and failure (show inline error)
  hooks. The post-success timer is new; worst case the loader lasts ≈ 16s
  (≤ 8s adapter bound + ≈ 8s post-success) before the "taking a while" state.
- **Launch token.** Each launch gets a token; Back, hidden, or a newer launch
  makes it stale, and any late callback for a stale token is ignored.
- **Errors inline, not via `perform()`'s message panel.** Home launches get
  their own run wrapper (or a `perform` option) that releases `busy` and hands
  the error to the Home module. `perform()`/`message()` stay for Art Mode,
  Samsung Home and TV settings. Update `check-cinema-live.mjs` accordingly.
- **Back works on the TV.** Today live-mode `handleKey` swallows every key while
  loading. Back must: call `FrameDevice.cancelSource()` (harmless for apps),
  close the loader, stale the token and release `busy`. Copy must not claim an
  app launch was cancelled ("Returning to Home").
- **No false "Input change cancelled".** `cancelSource()` runs on
  `visibilitychange`→hidden and on window `focus` (`main.js` ~1900–1903). When
  tv-viewer hides the launcher before the success callback, the Xbox launch
  ends with `{cancelled:true}`. Treat `err.cancelled`, and any error arriving
  while `document.hidden`, as non-errors for Home launches (mirrors the Inputs
  panel guard at `main.js` ~957). While the loader is active the focus handler
  must not cancel the source.
- **Preview** (`?cinema=1`, or its successor flag) keeps its truthful "Preview
  only" wording and simulates "hidden" after ≈ 2.6s, so the stay-until-hidden
  path is testable without device calls; a second preview flag (builder's
  choice) simulates a slow launch to exercise the "taking a while" state.
- **Device fact still to confirm:** that `visibilitychange`→hidden fires on this
  TV for an app launch, the tv-viewer HDMI switch and AirPlay. This is checked
  early on the TV (see §7) before the loader is finalised; if one path never
  hides, that path ends on the post-success timer with a truthful message.

### 5.5 Ambient state

- After a period with no input on Home, top controls, label and tiles fade out
  (≈ 700ms); the tone layer lightens; only the painting remains. Any key wakes
  the UI **without** acting on that first key.
- Ambient never triggers during the loader, in panels, or while a remote key is
  held. `heldKeys` only tracks OK/Back, so the Home module tracks key activity
  itself: the idle timer resets on every keydown, runs only while the top panel
  is Home and no loader is active, and is cleared on `visibilitychange`→hidden.
  The waking key is swallowed by returning true from the module's `handleKey`
  (which `press()` consults first).
- Idle delay: **builder's call, start at 20s** (prototype used 8s for demo).

### 5.6 Art: per-tile paintings

Each Home tile has one bundled 1920×1080 JPEG painting (quality ≈ 88–90,
target ≤ ~600 KB each). Composition rules for every painting: brand mark and
focal subject in the right half / upper-centre; lower-left third and the bottom
fifth dark, calm and low-detail; no text other than the mark; no watermark or
signature; no real-person likeness.

Approved so far (in the brainstorm folder, to be moved into `app/`):

| Tile | Style | Scene | Status |
|---|---|---|---|
| Netflix | Luminous light-ribbon motion art (owner's references) | Red/orange/gold/white ribbons sweep in and fold into the N | approved (`gpt-image-2.6-sunburst`) |
| Spotify | Art Deco poster | Mark as green moon over a Deco skyline; turntable and headphones | approved |
| Xbox | Bauhaus geometric | Green sphere-and-X; two geometric friends on a sofa under it | approved (v2) |

Proposed for the remaining six (owner may change any style):

| Tile | Style | Scene with the mark worked in |
|---|---|---|
| AirPlay | Swiss modernist poster | A laptop beaming a soft-blue triangle onto a wall |
| Prime Video | Luminous American landscape | A river at blue dusk whose bend traces the smile-arrow |
| Apple TV | Dutch Golden Age still life | A single apple on black under a soft screen-glow |
| YouTube | Pop art | Red play-triangle as a stage spotlight over a crowd |
| SonyLIV | Indian miniature painting | A cricket ground; the mark as a pavilion banner |
| JioHotstar | Kalighat-style bold line | Indigo-and-violet star motif over a festive movie night |

Art pipeline (offline, owner-approved spend on the owner's OpenAI key):
1. Render a 1536×1024 reference from the real brand mark SVG in brand colour at
   the intended position on the brand's dark ground (Playwright).
2. OpenAI `images/edits` with model **`gpt-image-2.6-sunburst`** (flare as
   alternate), quality high, the reference image (+ optional style references),
   and a prompt = style + scene + brand colours + composition rules.
3. Independent art-direction review (mark recognisable, brand colours, style,
   activity, calm label areas, no stray text). Max 2 tries per tile; fall back
   to compositing the real mark if the shape won't hold.
4. Crop/scale to 1920×1080 JPEG; record prompt, model, date and source mark in
   a `SOURCES.json` next to the art. Generation scripts/prompts live in
   `scripts/` (or `.local/` for anything containing private paths); the API key
   is only ever read from the environment.
- Cost so far ≈ $1. Remaining six at high quality ≈ $0.25 each (≈ $1.50, up to
  ≈ $3 with retries). The owner approves spend per batch.

Order of work and approval: the UI is built first against the three approved
paintings plus brand-colour placeholders, so nothing blocks on art. The six
remaining paintings are a separate batch that needs the owner's explicit
go-ahead for the spend (≈ $1.50–3 on the owner's OpenAI key) before any
generation call. After an agent art-direction review, the owner sees them in
the browser preview and approves them before they are committed.

SonyLIV and JioHotstar marks: the builder sources each brand's official logo
(brand/press page or Wikimedia Commons) as a local SVG/PNG for both the tile
icon and the art reference. If no clean mark can be found, that tile's painting
uses the composite fallback (scene generated without the mark, real mark laid in
afterwards) and the tile keeps the Fraunces wordmark. Never ask the image model
to letter a wordmark.

Tiles that are not one of the nine (apps added later from All apps) get a
**fallback**: a neutral gallery painting (one bundled generic artwork) with the
app's installed icon or initials as the tile mark.

Brand marks are used only for this personal installation; trademark notices are
recorded alongside the existing icon licences. Nothing here is published.

### 5.7 Typefaces

Bundle **Fraunces** (variable, roman + italic; axes SOFT/WONK/opsz/wght) and
**Hanken Grotesk** (variable) under `app/assets/fonts/`, both OFL, with
`SOURCES.json` entries (source URL, sha256) and OFL texts, following the Geist
and Newsreader pattern. Home, loader and (phase 2) restyled panels use them.
Subsetting to Latin is the builder's call if file size matters on the TV.

### 5.8 How gallery Home is switched on (decided)

Gallery Home replaces the cinematic layer and is **the Home of this personal
build**: active in the packaged widget (file entry) and in the browser preview
with a flag (`?cinema=1` today; the builder may rename it, e.g. `?gallery=1`,
and keep `?cinema=tv` style flag for live-path tests). The plain preview URL
without a flag keeps the classic List/Dock Home **untouched**, so the existing
`check:browser` regression suite keeps exercising classic paths. There is no
user-facing switch in Settings. Mode is still decided by the presence of the
Home module object (as `window.FrameCinema` does today); the builder may keep
that global name or rename it at all call sites.

### 5.9 Phase 2: Settings, All apps, Apps-on-Home editor, messages

Restyle the existing panels into the gallery language without changing their
behaviour or navigation: the selected tile's painting stays behind, heavily
darkened (baked darkened variant per painting, no live blur); Fraunces headings,
Hanken body; cream pills for focus; same spacing scale. Behaviour, preferences,
migrations and the browser regression suite stay as they are. Detailed panel
layouts are left to the builder within this language, then reviewed with the
owner in the browser before shipping.

The old appearance options that no longer apply to the gallery Home (List/Dock
layout, wallpaper/rotation, material, glass) remain stored but are hidden from
Settings while gallery Home is active, so preferences still migrate if the
classic UI is ever used again.

## 6. What stays from today's code

- `device.js` (launch, HDMI source switching, Art Mode, Samsung screens,
  installed-app discovery) unchanged except where the loader needs a hook.
- `main.js` state, panel stack, `press()` dispatch, preferences, migrations,
  editor, All apps, clock. The new Home is a module like `cinema.js` today
  (render(model) + loader start/finish + handleKey), replacing it.
- Packaging/signing/install tools, `.local/signing.json` identity, checks.
- The nine personalised shortcuts and their IDs (Xbox HDMI 2, AirPlay, Netflix,
  Prime Video, Apple TV, Spotify, YouTube, SonyLIV, JioHotstar).

## 7. Verification

- `npm run check` (ES5 lint, CSS guards, bundled resources, device adapter).
- Update `scripts/check-cinema.mjs` / `check-cinema-live.mjs` (or successors)
  for: tile order from preferences, selection/label sync, painting layer swap,
  loader stays until hidden/error, Back cancels, ambient wake swallows first
  key, no device calls in preview, reduced motion. Existing
  `CLEANFRAME_PUBLIC_FONTS=1 npm run check:browser` must still pass.
- Screenshots at 1920×1080 and 1280×720 into `.local/qa/`.
- No automated check enforces the no-blur rule; the builder adds a
  `backdrop-filter` / `filter: blur` assertion to `scripts/check.py`.
- **Early device check (needs the owner's go-ahead as a separate, announced
  device task):** install a build with the new loader wiring and confirm on the
  TV that leaving for Netflix, Xbox (HDMI 2) and AirPlay hides the launcher and
  that returning restores Home with no stale loader or false error.
- **Final device check** (separate, announced device task): install, launch,
  owner confirms look, motion smoothness and that each tile opens the right
  app/input.

## 8. Left to the builder

- Exact module/file names and how the loader hooks into `perform()`/`launch()`.
- Image-loading strategy (preload neighbours vs all nine) as long as a painting
  never shows half-loaded.
- Ambient idle delay (start 20s) and exact easing curves within the ranges above.
- Whether marks render via CSS mask or inline SVG, and font subsetting.
- Panel layouts in phase 2 within the stated language (reviewed with owner).
