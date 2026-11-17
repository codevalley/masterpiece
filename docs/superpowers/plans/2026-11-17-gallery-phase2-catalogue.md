# Gallery Phase 2 ("the gallery's catalogue") Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Under the gallery Home, restyle All apps, Settings (list and details, including Inputs), Apps on Home and the message dialogs as printed matter on the wall's paper, keeping all navigation logic.

**Architecture:**
- `main.js` sets a stage class `g-cat` (and `g-cat-charcoal`) while the gallery is active.
- A new `app/gallery-sheets.css` styles the existing sheet and appearance DOM under that class.
- Gallery-only geometry constants and small renderer branches (kickers, sections, thumbnails, ordering) live in `main.js`.
- `gallery.js` exposes the art lookups that `main.js` needs: thumbnails, stand-ins, kind labels and the mat mode.

**Tech Stack:** ES5 and CSS on the TV, Node with Playwright for checks, and ffmpeg for thumbnails.

**Spec:** `docs/superpowers/specs/2026-11-17-gallery-phase2-catalogue-design.md`. Values and copy in the tasks come from its sections "The look", "All apps", "Settings", "Apps on Home", "Inputs and messages" and "Builder questions settled".

## Global Constraints

- **Code rules:**
  - ES5 TV code; animate only transform and opacity; no live blur; fixed 1920×1080 stage.
  - No CSS `inset` and no flex `gap`; every CSS `url()` must exist.
  - No full-screen CSS gradients under `g-cat`.
- **Scope:** everything is gated on `window.FrameCinema`. The dock and list layouts and `check:browser` (421 checks) must stay unchanged.
- **Paper colours:**
  - warm `#E4DED2`, ink `#2B2622` / `#6E6458` / `#9a8f80`, rules `#cfc6b6`, card `#efe9dd`;
  - charcoal `#2E2B28`, ink `#EDE6DA` / `#B9AE9C` / `#8a8070`, rules `#45403a`, card `#36322e`;
  - brass `#A88A55`.
- **Fonts:** GalleryDisplay (Fraunces) for titles, keys and names; GalleryText (Hanken) for kickers, hints and credits.
- **Focus:** a 2 px brass underline plus darker ink; tiles lift 8 px. No pills, plates, glass, shadows, outlines or bevels on frames.
- **Checks:** run `npm run check`, `CLEANFRAME_PUBLIC_FONTS=1 npm run check:browser` and `node scripts/check-gallery-live.mjs` after each task. New gallery tests go in `scripts/check-gallery-live.mjs`.
- **Commits:** commit per task; the owner asked for commits.

## Review Focus

1. **Catalogue changes while All apps is open,** for example an app installed or removed. Focus must stay on the same app and the separator must move correctly (Task 3 test: catalogue refresh keeps focus by ID).
2. **Long app names.** "Spotify - Music and Podcasts" must ellipsise inside the 280 px label without overlapping the next tile (Task 3 test: label scrollWidth > clientWidth and the tile's right edge ≤ the next tile's left).
3. **The wall is full or empty.** At 9/9 the collection rows say "Take one down first" and OK does nothing harmful. At 1/9, "Take down" is refused with the existing last-app message (Task 5 tests).
4. **Charcoal by night with Settings open.** Mat set to Auto crosses 22:30 while Settings is showing; the paper must follow the wall's resolved mat on the next render (Task 1 test: flip `FrameCinema.state().mat` and render).
5. **Thumbnail missing or slow.** A painting without a thumbnail file, or a 404, falls back to the stand-in drawing, never a broken image (Task 2 test: a theme with no thumbnail on disk gets a canvas).

---

### Task 1: The paper — the stage class, base sheet look, headers and messages

**Files:**
- Create: `app/gallery-sheets.css`
- Modify: `app/index.html` (link it after `gallery.css`); `app/main.js` (`render()` stage classes, the `FRAMES` header markup, `FRAMES.message`, `FILLS.message`); `app/gallery.js` (`state().mat`)
- Test: `scripts/check-gallery-live.mjs`

**Interfaces:**
- Produces:
  - stage classes `g-cat` and `g-cat-charcoal`;
  - `FrameCinema.state().mat` is `'warm'` or `'charcoal'` (the resolved `matMode`);
  - every sheet frame under the gallery starts with `<p class="s-kicker">KICKER</p>`; kickers are hidden outside `g-cat`;
  - a helper `galleryOn(): boolean` in `main.js`, returning `!!window.FrameCinema`.

- [ ] **Step 1: Write the failing tests.** Three new tests:
  - **paper:**
    - open All apps under the gallery;
    - assert `getComputedStyle(.sheet).backgroundColor === 'rgb(228, 222, 210)'`;
    - assert `.sheet-bg` and `.sheet-veil` have visibility `hidden`;
    - assert `.s-title` fontFamily includes `GalleryDisplay`;
    - assert `.s-kicker` reads "The collection".
  - **charcoal:**
    - seed `look.mat='charcoal'`;
    - assert the sheet background is `rgb(46, 43, 40)`;
    - set `look.mat='warm'` through `ShoreQA.look({mat:'warm'})`;
    - assert it returns to `rgb(228, 222, 210)` after render.
  - **message:**
    - trigger a failing Art Mode (mock `tizen.application.launchAppControl` to call fail), or use `ShoreQA` to open the `leave` message;
    - assert `.msg-title` fontFamily includes `GalleryDisplay`, and that the message card is centred: rect centre within ±2 px of (960, 540).
- [ ] **Step 2:** Run `node scripts/check-gallery-live.mjs`. Expected: FAIL on the paper background.
- [ ] **Step 3: Implement.**
  - `render()` appends `' g-cat'` plus `(FrameCinema.state().mat === 'charcoal' ? ' g-cat-charcoal' : '')` when `galleryOn()`.
  - Kickers:

    | Frame | Kicker |
    |---|---|
    | apps | "The collection" |
    | editor | "Hanging plan" |
    | settings | "Gallery guide" |
    | message | none |

  - `gallery-sheets.css` sets:
    - CSS variables for the two papers;
    - the header geometry from the spec: kicker (192, 72), title (190, 100) at 76 px and 380 weight, subline (192, 196) in italic, head actions right-aligned to 1728 at top 118;
    - hints at (192, bottom 44) with outlined key caps;
    - `.btn` and `.is-focus` as text with a brass underline;
    - the message card at 960×420, centred, card colour, title in Fraunces at 44 px, line in Hanken at 24 px.
- [ ] **Step 4:** Run the three suites. Expected: PASS, and `check:browser` still 421/0.
- [ ] **Step 5:** Commit: "Gallery catalogue: paper, headers and messages under the gallery".

### Task 2: Thumbnails and art lookups for other screens

**Files:**
- Create: `scripts/make-thumbs.mjs`; `app/assets/gallery/thumbs/*.jpg` (one per existing painting, 40 files)
- Modify:
  - `scripts/make-art.mjs` (calls the thumbnail maker for the new key);
  - `package.json` (`"thumbs": "node scripts/make-thumbs.mjs"`);
  - `app/gallery.js` (new API);
  - `scripts/test-make-art.mjs`
- Test: `scripts/check-gallery-live.mjs`, `scripts/test-make-art.mjs`

**Interfaces:**
- Produces `FrameCinema.artFor(app): { thumb: string|null, kind: string, label: string }`:
  - `thumb` is `'assets/gallery/thumbs/<art>-<style>.jpg'`. The style is `STYLES[hash(app.id) % 4]`.
  - `thumb` is null when the theme has no art.
  - `kind` is the theme kind, or `'your apps'`.
- Produces `FrameCinema.standInThumb(app): HTMLCanvasElement`:
  - a new 256×134 canvas drawn with `drawStand` scaled to fit, cached per `app.id`;
  - a different element from the wall's stand-in canvas.
- Produces `scripts/make-thumbs.mjs [key]`:
  - for each `app/assets/gallery/<key>-<style>.jpg`, it writes `thumbs/<key>-<style>.jpg` with `ffmpeg -vf "scale=256:-2,crop=256:134" -q:v 5`;
  - it skips files that already exist;
  - with no key, it does every painting.

- [ ] **Step 1: Write the failing tests.**
  - **Live:**
    - `FrameCinema.artFor({id:'netflix',name:'Netflix'})` has a `thumb` matching `/thumbs\/netflix-(watercolour|gouache|impressionist|japanese)\.jpg$/`, and `fetch(thumb)` gives 200;
    - the same app always gives the same thumb;
    - `artFor({id:'Z.None',name:'Zzz'}).thumb === null`;
    - `standInThumb(...)` is a canvas of width 256 and height 134.
  - **node --test:** `make-thumbs.mjs --dry-run netflix` prints 4 planned outputs.
- [ ] **Step 2:** Run both. Expected: FAIL.
- [ ] **Step 3: Implement.** Then run `npm run thumbs` to produce the 40 files. Check the total size is under 1 MB (`du -sh app/assets/gallery/thumbs`).
- [ ] **Step 4:** Run the suites and `npm run check:tools`. Expected: PASS.
- [ ] **Step 5:** Commit: "Gallery catalogue: painting thumbnails and art lookups".

### Task 3: All apps — the collection

**Files:**
- Modify in `app/main.js`:
  - `GRID_COL`, `GRID_ROW` (gallery values 314 and 246);
  - `appsItems()`, `V.apps.key`;
  - `FRAMES.apps`, `FILLS.apps`, `gridTileHtml`.
- Modify: `app/gallery-sheets.css`
- Test: `scripts/check-gallery-live.mjs`

**Interfaces:**
- Consumes `FrameCinema.artFor` and `standInThumb` (Task 2).
- Produces `appsLayout(): { items: string[], slots: number[], split: number }`:
  - `items` is the Home IDs present in the catalogue (wall order), then the rest (alphabetical);
  - `slots[i]` is the grid slot of item `i`: collection items start at `ceil(homeCount/5)*5`;
  - `split` is the index of the first collection item, or -1 when there is no separator.
  - Outside the gallery it returns `{items: ALPHA, slots: identity, split: -1}`.
  - The visual Y of slot row `r` is `r*246 + (split>=0 && r >= splitRow ? 44 : 0)`.

- [ ] **Step 1: Write the failing tests.** Use the mocked catalogue: 9 Home apps, plus Crunchyroll, Plex and a long-named "Spotify - Music and Podcasts" duplicate, not on Home.
  - **Order:** the first 9 tile labels equal the Home names in wall order; then the separator `.gt-sep` reads "In the collection"; then the collection, alphabetical.
  - **Tile:** a Home tile contains `img[src*="/thumbs/"]` and `.gt-cred` starting with "On Home ·" with a brass dot. A non-Home tile has no dot. The tile background is `rgb(239, 233, 221)`, the box-shadow is `none` and the outline is `none`.
  - **Navigation:** on the last wall row, column 3, Down lands on the collection item in column 3, or the last one if that row is shorter. Up returns to the wall's last row in column 3 (nearest).
  - **Long name:** the label ellipsises (`scrollWidth > clientWidth`), and the tile's `getBoundingClientRect().right` is at most the next tile's left.
  - **Refresh keeps focus:** focus Plex, then call the catalogue refresh with one more app added. Focus is still Plex: `ShoreQA.state().focusAction` contains Plex.
  - **Edge cases:** when nothing in the catalogue is on Home, or everything is, there is no `.gt-sep`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - **Gallery tile HTML:** `<span class="gt-mat"><span class="gt-win">IMG_OR_CANVAS</span></span><span class="label">Name</span><span class="gt-cred">[<i class="gt-dot"></i>On Home · ]kind</span>`. A canvas stand-in is appended after `setContent` (the HTML has a `.gt-win` placeholder).
  - **Header:** the subline reads "`<N>` apps · `<M>` hang on the wall". The head actions read "Apps on Home" and "Back to the wall"; the second does what Back does.
  - **Navigation:** `V.apps.key` uses `appsLayout()` slots for up and down (nearest item in the target row) and for left and right (within the row).
  - **Copy:** loading reads "Reading the apps on your TV…"; an error reads "Couldn't read the apps on your TV." with "Try again" as the head action.
- [ ] **Step 4:** Run the suites. Then screenshot All apps (warm and charcoal) and compare with the mockup `p2mock` screens 1 and 1+C. Same layout, flat frames.
- [ ] **Step 5:** Commit: "Gallery catalogue: All apps as the collection".

### Task 4: Settings — the gallery guide, details and Inputs

**Files:**
- Modify in `app/main.js`:
  - `settingsRows()` (sections, flattened TV rows);
  - `FILLS.settings`, `settingsOk`, `V.settings.key` (if row ids change);
  - `renderHome` (also renders the wall when `t.id === 'settings'` under the gallery);
  - `renderAppearance` (gallery back row as kicker, swatches, ✓, reasons, Inputs copy);
  - `detailSections('inputs')` copy.
- Modify: `app/gallery-sheets.css`
- Test: `scripts/check-gallery-live.mjs`

**Interfaces:**
- Produces settings row ids under the gallery, in this order: `clock`, `mat`, `depth`, `editor`, `samsung-home`, `tv-settings`, `inputs`.
  - Each row has a section: `wall`, `home` or `tv`.
  - The actions are the existing `settings.group.<id>`, `settings.editor`, `samsung.home` → `perform('Samsung Home', FrameDevice.home)`, `samsung.settings` and `samsung.inputs`. The Samsung sub-screen is no longer reachable under the gallery.

- [ ] **Step 1: Write the failing tests.**
  - **Sections:** in Settings under the gallery, the section kickers are `['The wall','Home','The TV']`. The row keys in order are `['Clock','Mat','Depth','Apps on Home','Samsung Home','TV settings','Inputs']`. The values are "Gallery" or "Small" etc., "9 of 9", "opens Samsung's launcher", "picture, sound, network" and "HDMI".
  - **Samsung Home:** OK on Samsung Home calls csfs: `calls.at(-1) === 'com.samsung.tv.csfs'`.
  - **List preview:** on the Settings list, `.home.cinematic` is visible and the preview card rect is about (1000, 300, 728, 410), ±4 px.
  - **Mat detail:**
    - the first focus is the "Warm white" choice, and Up lands on the back row reading "‹ Settings";
    - each choice row contains `.sw` with background `rgb(228, 222, 210)`, `rgb(46, 43, 40)`, or both for Auto;
    - the applied row shows ✓ in brass;
    - the reason text is visible.
  - **Inputs:** a disconnected HDMI reads "Disconnected · may be asleep".
  - **Focus:** the focused row's key has `text-decoration-color` brass and no background fill.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** Run the suites. Screenshot Settings, Mat (charcoal) and Inputs, and compare with mockup screens 2 and 3.
- [ ] **Step 5:** Commit: "Gallery catalogue: Settings as the gallery guide".

### Task 5: Apps on Home — the hanging plan

**Files:**
- Modify in `app/main.js`:
  - `ED_ROW`, `ED_SEP` and `ED_VIEW` (gallery values 60, 48 and 540), plus a new `ED_H` row height (gallery 54, else 72) that replaces the literal `72`s in `FILLS.editor`;
  - `FRAMES.editor` (strip and column kickers);
  - `FILLS.editor` (strip, hints, copy);
  - the take-down note at `main.js:821`.
- Modify: `app/gallery-sheets.css`
- Test: `scripts/check-gallery-live.mjs`

**Interfaces:**
- Consumes the theme marks through the existing app icons. The strip reuses the same mark HTML as the gallery index: expose `FrameCinema.markHtml(app): string`.

- [ ] **Step 1: Write the failing tests.**
  - **Strip:** `.ed-strip` shows 9 marks in wall order, with the focused app's mark in full ink and a brass rule under it. At 8 of 9 there is one `.ed-slot` (dashed).
  - **Column headings:** "On the wall · 9 of 9" and "In the collection".
  - **Groups:** after taking one down, "Just taken down" exists and the note reads "`<App>` is in Just taken down. OK hangs it again."
  - **Take down:**
    - on a focused wall row, ▶ moves focus to `.er-rm` reading "Take down";
    - OK there takes the app down, and Undo restores it;
    - at 1 of 9, the existing last-app text is shown and nothing is removed.
  - **Full wall:** at 9/9, the collection rows' action reads "Take one down first"; OK on one changes nothing and shows the existing full note.
  - **Fit:** all 9 wall rows are inside the stage (`rect.bottom ≤ 1036`).
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** Run the suites. Screenshot the editor and compare with mockup screen 4.
- [ ] **Step 5:** Commit: "Gallery catalogue: Apps on Home as the hanging plan".

### Task 6: Whole-branch review, install, owner check

- [ ] **Step 1:** Run the three suites and `npm run check:tools`. All must pass.
- [ ] **Step 2: Fresh-model whole-branch review.** Fix Critical and Important findings test-first.
- [ ] **Step 3: Build and install.** Copy `dist/CleanFrame.wgt` to `.local/rollback/CleanFrame-gallery-r2.wgt`, then run `npm run package`. Announce, then run `npm run tv:install` and `npm run tv:launch`.
- [ ] **Step 4: Owner check on the TV:** All apps (order, separator, frames, navigation across the rule), Settings, Mat, Inputs, Apps on Home (take down and hang), and a message. Append the outcome to `.local/setup-record.md`.
