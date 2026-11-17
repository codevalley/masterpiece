# Gallery Home Round 2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix the gallery Home's rough edges, make the wall breathe like Art Mode with clock/mat/depth choices, and give every app paintings (Crunchyroll first).

**Architecture:** `app/gallery.js` / `app/gallery.css` own the wall. `app/main.js` owns state, keys, Settings and saved preferences, and passes them to `FrameCinema.render(parent, model)`. The new preferences ride the existing `look` save path (`LOOK_VALUES`, `clean()`, `lookOf()`, `setLook()`). Paintings for new apps come from a Node script run on the Mac; the TV only draws a canvas stand-in.

**Tech Stack:** ES5 + CSS for the TV (Chromium-85 class); Node ESM + Playwright for checks and the art script; ffmpeg for crops; OpenAI `gpt-image-2.6-sunburst` via `/v1/images/generations`.

**Spec:** `docs/superpowers/specs/2026-11-17-gallery-home-round2-design.md`

## Global Constraints

- **Code rules:**
  - TV code is ES5. Eslint runs via `npm run check`.
  - No CSS `inset`, no flex `gap`, and every CSS `url()` must exist (`scripts/check.py`).
  - Animate only `transform` and `opacity`. No live blur. Fixed 1920×1080 stage.
- **Checks:** `npm run check`, `CLEANFRAME_PUBLIC_FONTS=1 npm run check:browser` and `node scripts/check-gallery-live.mjs` must pass after every task.
- **Defaults:** they reproduce today's look exactly: clock `small`, mat `warm`, depth `shadowbox`.
- **OpenAI key:** read from `OPENAI_API_KEY` only. Never print it, write it to disk, or ship it in `app/`.
- **Device:** no native Home/startup writes. Installs and launches are announced and confirmed by the owner. `dist/CleanFrame.wgt` is copied to `.local/rollback/` before any `npm run package`.
- **Commits:** none unless the owner asks (round-1 work is still uncommitted).

## Review Focus

1. Returning from All Apps/Settings after more than 12 s. The wall must be awake with focus where the owner left it, and must not swallow Back or arrows (Task 1 test).
2. A new preference with an old save. Saves without `clock`/`mat`/`depth` load the defaults, and unknown values fall back (Task 5 test).
3. Charcoal mat legibility. The placard, icons, util labels and clock must stay readable on charcoal (Task 5 visual check in preview at night + charcoal).
4. A stand-in when the icon is cross-origin or missing. Canvas tainting or a 404 icon must fall back to a name-seeded palette, never throw (Task 6 test with a missing icon).
5. A painting swap requested while the previous one is still decoding. The last selection wins; there is no flash of an older painting (Task 3 test: rapid left/right lands on the final app's painting).

---

### Task 1: The wall only handles keys when Home is on top

**Files:**
- Modify: `app/main.js:1010` (`press`), `app/main.js:1094` (home render)
- Modify: `app/gallery.js` (new `setCovered`)
- Test: `scripts/check-gallery-live.mjs`

**Interfaces:**
- Produces: `FrameCinema.setCovered(covered: boolean): void`.
  - `true` clears the idle timer and stops idle-to-rest.
  - `false` calls `wake()` (no-op during launch/away/closing).
  - `state().covered` reports the flag.

- [ ] **Step 1: Write the failing test.** In `check-gallery-live.mjs`, after the Back test:
  - install `page.clock` before `goto`;
  - wake, press Up to reach the util zone, move to "All apps", press Enter;
  - `await page.clock.fastForward(13000)`;
  - press Escape and assert `ShoreQA.state().view === 'home'`;
  - assert `FrameCinema.state().mode === 'awake'`.
- [ ] **Step 2:** Run `node scripts/check-gallery-live.mjs`. Expected: FAIL (view stays `apps`).
- [ ] **Step 3: Implement.**
  - `press()` routes to `FrameCinema.handleKey` only when `top().id === 'home'`.
  - `render()` calls `FrameCinema.setCovered(top().id !== 'home')` whenever it changes.
  - In gallery.js, `setCovered` as in Interfaces; `bumpIdle` does nothing while covered.
- [ ] **Step 4:** Run the gallery-live check and `npm run check`. Expected: PASS.

### Task 2: Samsung Home on the top bar; no stale scroll line

**Files:**
- Modify: `app/main.js:59` (`UTIL`), `:513` (`utils`), `:519` (`utilAction`), `:736` (`editorCut`)
- Modify: `app/gallery.js:80` (top bar markup)
- Test: `scripts/check-gallery-live.mjs`

**Interfaces:**
- Produces:
  - `utils()` returns `['art','apps','samsung','settings']` when `window.FrameCinema`, otherwise unchanged.
  - `utilAction('samsung')` → `perform('Samsung Home', FrameDevice.home)`.
  - Gallery top-bar spans: data-i 0..3 = Art Mode, All apps, Samsung Home, Settings.

- [ ] **Step 1: Write the failing tests.**
  - (a) Util zone: move to index 2 and press Enter. Assert `calls.at(-1) === 'com.samsung.tv.csfs'`.
  - (b) Open the editor with 9 apps on Home. Assert `.ed-order-break` lacks `is-on`.
  - (c) Assert row 6 sits directly under row 5: the `editorHomeY` gap is 0, so the row-6 transform y is 5×`ED_ROW`.
- [ ] **Step 2:** Run the test. Expected: FAIL on (a), with `calls` lacking csfs.
- [ ] **Step 3: Implement.**
  - Add `samsung: ['Samsung Home', 'home']` to `UTIL`. Use the existing `home` icon name if it exists in `icon()`, else `'right'`.
  - `editorCut()` returns `CAP` when `window.FrameCinema`.
- [ ] **Step 4:** Run gallery-live, `npm run check` and `check:browser`. Expected: PASS.
  - The dock layout's tests must still see 3 utils, because the dock path has no `FrameCinema`.

### Task 3: Paintings swap only when decoded; neighbours stay ready

**Files:**
- Modify: `app/gallery.js` (`styleFor`, `preload`, `hang`, `render`, `state`)
- Test: `scripts/check-gallery-live.mjs`

**Interfaces:**
- Produces:
  - `ready(url: string, cb: function(ok: boolean)): void` keeps a decoded `Image` in `held[url]`.
  - `keepNear(index: number): void` retains held images only for apps at `index-1..index+1` plus the hung painting.
  - `state().swapMs` is the time from the hang request to the swap, in ms (number, or null before the first swap).

- [ ] **Step 1: Write the failing tests.**
  - After the first dwell hang, assert `typeof state().swapMs === 'number'`.
  - Press Right three times quickly. Assert that the final `.g-art.is-on` background URL contains the final selected app's art key.
- [ ] **Step 2:** Run the test. Expected: FAIL (`swapMs` undefined).
- [ ] **Step 3: Implement.**
  - `ready` loads via `new Image()` and then `img.decode()` when present, else `onload`.
  - `hang` builds the URL and calls `ready`. The token-guarded callback does the existing swap (`hang`'s body after the URL) only if it is still the latest request.
  - If not ready within 1200 ms, swap anyway.
  - `render` calls `keepNear(m.index)` on selection change.
  - Log `console.log('[gallery] swap ' + ms + 'ms ' + url)` once per swap, for the on-TV measurement.
- [ ] **Step 4:** Run the checks. Expected: PASS.

### Task 4: The breathing mat

**Files:**
- Modify: `app/gallery.js:77` (mat markup), `hang()` mat colour, `init()`
- Modify: `app/gallery.css` (mat, art, box/bevel, rest/awake transforms, reduced motion)
- Test: `scripts/check-gallery-live.mjs`

**Geometry (exact):**

| State | Window (left, top, right, bottom) | Art transform |
|---|---|---|
| Rest | 120, 120, 1800, 960 | `translate3d(0,0,0) scale(.875)` (art overflows top and bottom by 52 px under the mat) |
| Awake | 192, 80, 1728, 944 (today) | `translate3d(0,-28px,0) scale(.8)` (today) |

Duration 600 ms, `cubic-bezier(.16,1,.3,1)`. Launch from rest or awake still goes full-bleed (`transform:none`).

**Interfaces:**
- Produces:
  - Each `.g-matc` contains four slabs `.g-slab.s-t/.s-b/.s-l/.s-r`.
  - Mat colour is set as `background-color` on the slabs at hang time, never transitioned; the existing opacity cross-fade between the two `.g-matc` containers stays.
  - Slabs move by `translate3d` only.
  - `.g-box`/`.g-bevel` exist twice, as `.g-depth.at-rest` and `.g-depth.at-awake`, cross-faded by opacity.

- [ ] **Step 1: Write the failing tests.**
  - At rest, the computed transform of `.g-art.is-on` has scale 0.875.
  - The `.s-t` slab's bottom edge (`getBoundingClientRect().bottom`) is 120±1.
  - After wake plus 700 ms, the scale is 0.8 and the `.s-t` bottom is 80±1.
- [ ] **Step 2:** Run the test. Expected: FAIL.
- [ ] **Step 3: Implement** the markup and CSS.
  - Slabs are sized so that no gap appears in either state. For example, `.s-t` is 1920×200 positioned at top -80 and translated.
  - `.is-pre` gets a rest variant (`translate3d(36px,0,0) scale(.875)`).
  - Under reduced motion there is no transition.
- [ ] **Step 4:** Run the checks. Then screenshot the preview at rest and awake (`?gallery=1` on `scripts/preview.py --public-fonts`) and inspect: no seams, mat edges straight, bevel aligned.

### Task 5: Gallery settings — Clock, Mat, Depth

**Files:**
- Modify in `app/main.js`:
  - `LOOK_VALUES`, `LOOK_NAMES`, `VALUE_NAMES` (:56-58);
  - `lookOf` (:97), `clean()` return (:362);
  - `openAppearance` (:527), `settingsRows` (:836), `DETAIL_NAMES` and `detailSections` (:863-897);
  - the home render model (:1095).
- Modify: `app/gallery.js` (`render` applies classes; gallery clock), `app/gallery.css`
- Test: `scripts/check-gallery-live.mjs`

**Interfaces:**
- Produces:
  - **Values:**
    - `LOOK_VALUES.clock = ['off','small','gallery']`;
    - `LOOK_VALUES.mat = ['warm','charcoal','auto']`;
    - `LOOK_VALUES.depth = ['flat','shadowbox','deep']`.
    - Defaults are `small`/`warm`/`shadowbox`.
  - **Names:** `VALUE_NAMES` adds Off, Small, Gallery, Warm white, Charcoal, Auto, Flat, Shadowbox, Deep.
  - **Settings row:** `{ id: 'gallery', label: 'Gallery', value: '<Clock> clock, <Mat> mat' }`, listed first when `window.FrameCinema`. The detail group `'gallery'` has three horizontal sections: Clock, Mat, Depth.
  - **Render model:** `FrameCinema.render` model gains `look: { clock, mat, depth }`.
  - **Gallery root classes:** `c-<clock> m-<mat> d-<depth>`. `m-auto` resolves to charcoal when `nightLevel() >= 0.18`, re-evaluated on each render and minute tick.
- **Gallery clock text:** `'21:40 · Tuesday 17 November'`, 24-hour time as `clockText()` already formats it, followed by `en-GB` weekday, day and month.
  - At rest it is centred on the bottom mat: italic GalleryDisplay 30 px, colour `#6E6458`; on charcoal, `#B9AE9C`.
  - Awake, it fades to today's top-right clock position.
- **Charcoal:**
  - slabs `#2E2B28`;
  - bevel `#3a3632 #34302c #2a2724 #312d29`;
  - placard name `#EDE6DA`, credit and util `#B9AE9C`;
  - unselected icon ink `#B9AE9C`;
  - the brand tint is ignored.
- **Depth:**
  - flat hides `.g-depth`;
  - deep sets the top shadow to `rgba(40,28,16,.5)` fading over 40 px and the left one to `.34` over 24 px, with a 10 px bevel.

- [ ] **Step 1: Write the failing tests.**
  - Settings → Gallery → choose Clock: Gallery.
  - Assert `JSON.parse(localStorage['cleanframe.home.v1']).look.clock === 'gallery'`.
  - Assert the gallery root has `c-gallery`.
  - Reload, and assert it still has it.
  - Seed an old save without the fields. Assert `c-small m-warm d-shadowbox`.
  - Seed `look.mat = 'neon'`. Assert `m-warm`.
- [ ] **Step 2:** Run the test. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** Run the checks, then screenshot the preview for each mat × depth, and the gallery clock at rest. Verify legibility on charcoal.

### Task 6: Stand-in paintings and themes by name

**Files:**
- Modify: `app/gallery.js` (`theme`, `hang`, new `standIn`)
- Test: `scripts/check-gallery-live.mjs`

**Interfaces:**
- **Theme lookup:** `THEMES` entries may carry `names: ['crunchyroll']`. `theme(a)` matches by id first, then by `a.name.toLowerCase().replace(/[^a-z0-9]/g,'')` against `names`.
- **`standIn(a): HTMLCanvasElement`** is cached per `a.id`. It draws a 960×540 canvas (CSS-scaled to the 1920×1080 art layer):
  - a warm paper ground `#F1EBDF`;
  - 3–5 large soft shapes (overlapping discs or bands at 0.35–0.7 alpha) in the app colour and two tints of it;
  - the app icon at 12% width, placed off-centre at the golden-ratio point.
- **Colour and randomness:**
  - The app colour is the average opaque, non-near-white, non-near-black pixel of the icon drawn at 16×16.
  - If `getImageData` throws, or the icon fails to load, the colour comes from the palette `['#C2563A','#3B6EA5','#4F8A5B','#B88A2E','#7A4E9A','#2E8C8C']`, indexed by a hash of `a.id`.
  - Randomness is seeded from the hash, so a given app always looks the same.
- **Hang:** `hang()` uses the stand-in for apps without `art`, in place of `.g-blank`. `state().standIn` is true when the hung app uses one.

- [ ] **Step 1: Write the failing tests.**
  - Add an app via the mocked catalogue with id `X.Crunchy`, name `Crunchyroll`, and no art files yet. Assert that `theme` resolves to art key `crunchyroll`: the hung URL contains `crunchyroll-`.
  - Add an app `Y.Plain` named `Plain`, with an icon path that 404s, to Home. Select it, then assert `state().standIn === true`, that `.g-art.is-on canvas` exists, and that there are no page errors.
- [ ] **Step 2:** Run the test. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** Run the checks. Screenshot a stand-in in the preview and check that it sits calmly in the mat.

### Task 7: `npm run art` — paintings for any app, made on the Mac

**Files:**
- Create: `scripts/make-art.mjs`
- Create: `art/recipes/crunchyroll.json`
- Modify: `package.json` (`"art": "node scripts/make-art.mjs"`), `.gitignore` (`.local/art/` is already covered by `.local/`; verify)
- Test: `scripts/test-make-art.mjs` (node --test), added to `check:tools`

**Interfaces:**
- **Command:** `npm run art -- <key> [--only <style>] [--force] [--dry-run]`.
- **Recipe JSON:** `{ name, cues, mark, scenes: { watercolour, gouache, impressionist, japanese }, titles: [4], brand, mat, veil, kind }`.
- **Prompt:** built exactly as the round-1 working prompt, from these parts:
  - `BASE` (with `{brand}` = name and `{cues}`);
  - `"The scene is the subject; the brand mark is a small, discovered detail inside it, never a big flat logo in the middle of an empty background. The " + name + " logo (" + mark + ") appears exactly once, painted in the same medium and hand as everything else: " + scene + " Keep its silhouette faithful and in its brand colour, about 8-15% of the canvas width. Apart from that mark: no text, no letters, no numbers, no signature, no watermark, no UI, no screens. "`;
  - `STYLE[style]`.

  Copy `BASE` and `STYLE` verbatim from `scratchpad/style2/prompts2.py` (see the req JSON in round 1).
- **Request:** POST `https://api.openai.com/v1/images/generations` with `{model:'gpt-image-2.6-sunburst', quality:'high', size:'1536x1024', prompt}`.
- **Outputs:**
  - raw PNG to `.local/art/<key>/raw-<style>.png`;
  - crop via `ffmpeg -vf "scale=1920:1280:flags=lanczos,crop=1920:1080" -q:v 4` to `app/assets/gallery/<key>-<style>.jpg`.
  - Existing outputs are skipped unless `--force`.
- **At the end:** print the `THEMES` entry to paste, with `names: [normalised name]`.
- **Errors:** print the key name only (`OPENAI_API_KEY missing`) and the API's `error.message`, never headers.

- [ ] **Step 1: Write the failing tests.** `test-make-art.mjs`:
  - run `--dry-run crunchyroll`, with `OPENAI_API_KEY` unset;
  - assert it exits 0 and prints 4 prompts;
  - assert each contains `8-15% of the canvas width`, the recipe's mark, and its style sentence;
  - assert stdout never contains `Bearer`.
- [ ] **Step 2:** Run `node --test scripts/test-make-art.mjs`. Expected: FAIL (no script).
- [ ] **Step 3: Implement** the script and write the Crunchyroll recipe.
  - Colours: orange `#F47521` on light peach and cream.
  - Mark: the white crescent/eye mark in an orange circle.
  - Scenes:
    - watercolour: an orange sun-disc bleeding into wet washes, with the crescent left as paper;
    - gouache: overlapping orange and peach arcs, one of which forms the mark;
    - impressionist: a rooftop at dusk in an anime-like city, with an orange moon bearing the crescent;
    - japanese: an orange balloon with the mark over the little house, the sky full of tiny shooting stars, onigiri and cats.
  - Titles: 'Orange Moon, Wet Paper', 'Arcs in Persimmon', 'Rooftops at Dusk', 'The Orange Balloon'. Kind 'anime'.
- [ ] **Step 4:** Run the test and `npm run check:tools`. Expected: PASS.

### Task 8: Crunchyroll paintings and theme (paid generation, owner-approved)

**Files:**
- Create: `app/assets/gallery/crunchyroll-{watercolour,gouache,impressionist,japanese}.jpg`
- Create: `app/assets/icons/crunchyroll.svg` (simple-icons tag 11.0.0, `fill="#ffffff"`, title removed)
- Modify: `app/assets/icons/SOURCES.json`, `app/gallery.js` (`THEMES`)

- [ ] **Step 1:** Run `npm run art -- crunchyroll`. Expected: 4 jpgs written and the `THEMES` entry printed.
- [ ] **Step 2: Inspect the four paintings visually.**
  - Each must be light and painterly, the mark must be small but recognisable, and there must be no text.
  - Regenerate a failing one with `--only <style> --force`, with the recipe scene reworded. At most 2 retries each, then show the owner.
- [ ] **Step 3:** Add the icon with its SOURCES record, matching the existing xbox record. Paste the `THEMES` entry with `icon: ICON + 'crunchyroll.svg'`.
- [ ] **Step 4:** Run `npm run check` and the gallery-live check (the Task 6 name-match test now finds the real files). Expected: PASS.

### Task 9: Build, install, owner check

- [ ] **Step 1:** Run `npm run check`, `CLEANFRAME_PUBLIC_FONTS=1 npm run check:browser` and `node scripts/check-gallery-live.mjs`. All must pass.
- [ ] **Step 2:** `cp dist/CleanFrame.wgt .local/rollback/CleanFrame-gallery-v6.wgt`, then `npm run package`.
- [ ] **Step 3:** Announce, then run `npm run tv:install` and `npm run tv:launch`.
  - If SDB fails to connect, ask the owner for a mains power cycle and retry once.
- [ ] **Step 4: Ask the owner to check:**
  - Back from All Apps after waiting;
  - Samsung Home on the top bar;
  - the breathing mat;
  - Gallery settings (clock, mat, depth);
  - the speed of painting changes;
  - Crunchyroll, if installed.

  Read the `[gallery] swap` timings, if the owner can share a console log. Otherwise judge by the owner's report, and decide on 1536-wide assets in a follow-up.
- [ ] **Step 5:** Append the install outcome to `.local/setup-record.md`.
