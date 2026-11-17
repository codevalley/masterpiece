# Gallery Home, Phase 2: "the gallery's catalogue" — design

Approved direction (2026-11-17): the owner said "Perfect", with one exception: no shadow or emboss on the All apps frames. The mockup is at the session scratchpad `p2mock/index.html` (served on 127.0.0.1:47392 while this session runs). Screenshots are described below, so this doc stands alone.

## Intent

Under the gallery Home, the other screens still look like the old dark, glassy CleanFrame: All apps, Settings (list and details), Apps on Home (the editor), Inputs and the message dialogs. The owner wants them to feel like part of the same gallery: printed matter on the same paper as the wall.

All apps must stay a tiled, functional grid, just designed better.

**Anti-goals:**
- Shadows, emboss or bevels on the small frames: the owner called them "tacky".
- Anything that slows the TV. Measured on this TV: full-screen CSS gradients over moving content cost about 270 ms per frame.
- Breaking remote navigation, which has 421 browser checks.

## Constraints

- **Code:**
  - ES5 TV code; animate only transform and opacity; no live blur; fixed 1920×1080 stage.
  - No CSS `inset` and no flex `gap`; every CSS `url()` must exist (`scripts/check.py`).
- **TV performance:** no full-screen CSS gradients. Small images are fine. Thumbnails must be small files, never the 1920×1080 paintings.
- **Scope:** everything applies only while the gallery is active (`window.FrameCinema`). The dock and list layouts and their tests are unchanged.
- **Checks:** `npm run check`, `CLEANFRAME_PUBLIC_FONTS=1 npm run check:browser` and `node scripts/check-gallery-live.mjs` must pass.

## Approaches

- **Chosen: restyle the existing screens.**
  - A gallery-scoped stylesheet (`app/gallery-sheets.css`) applies under a stage class set when the gallery is active.
  - Gallery geometry constants in `main.js` (grid pitch, row heights) apply under the same condition.
  - Small content changes go in the existing renderers (tile HTML, section headings, hints).
  - The point: keep the navigation, focus, undo and catalogue logic that is already tested.
- **Rejected: new screens owned by `gallery.js`.** It would duplicate the navigation, editor and catalogue logic, and lose the existing test coverage.

## The look (all four screens)

- **Paper:**
  - the background is the mat colour: warm white `#E4DED2`, or charcoal `#2E2B28` when the wall's resolved mat is charcoal (Mat = Charcoal, or Auto at night);
  - ink `#2B2622`, secondary `#6E6458`, tertiary `#9a8f80` and rules `#cfc6b6`;
  - charcoal inks `#EDE6DA`, `#B9AE9C`, `#8a8070`, `#45403a`;
  - no photo backdrop and no veil.
- **Header:**
  - a small kicker in Hanken, 18 px, 600 weight, `.2em` tracking, uppercase, tertiary ink, at (192, 72);
  - the title in Fraunces at 76 px and 380 weight, at (190, 100);
  - an optional italic Fraunces subline at 24 px, at (192, 196);
  - header actions in Hanken at 22 px, right-aligned to x=1728, at top 118;
  - a Fraunces clock at 24 px, at (right 192, top 40).
- **Focus:** the brass underline from the wall: a 2 px `#A88A55` underline, offset 8–9 px, and ink darkening. There are no filled pills, glass or plates. A focused tile lifts 8 px (transform), with no shadow.
- **Hints:** at (192, bottom 44): key caps as small outlined boxes, with Hanken 19 px tertiary text.

### All apps: "the collection"

- **Header:**
  - kicker "The collection";
  - title "All apps";
  - subline: "<N> apps · <M> hang on the wall" (spelled-out numbers aren't needed; digits are fine);
  - actions: "Apps on Home" and "Back to the wall".
- **Grid:** 5 columns from x=192, column pitch 314 px, row pitch 246 px, 3 visible rows with the existing scroll behaviour.
- **Order (owner, 2026-11-17):**
  - Apps on the wall come first, in wall order.
  - A thin rule then reads "In the collection", in the small kicker style with a hairline in the rule colour. It sits on its own band between rows; my call: 44 px.
  - Every other app follows, alphabetically, starting on a fresh row.
  - Up and Down move between the two sections by column, to the nearest tile in the target row.
  - If nothing is on the wall, or everything is, there is no separator.
- **All tiles are in full colour.** Being on Home is shown only by the label's brass dot.
- **Each tile:**
  - a flat card `#efe9dd` (charcoal `#36322e`), 280×158, with a 12 px mat around a 256×134 window. There is no shadow, outline or bevel.
  - The window shows the app's painting thumbnail. For apps with no paintings, it shows the stand-in, drawn small from the same seeded recipe as the wall.
  - There is no icon overlay on the thumbnail.
- **Label:** the name in Fraunces at 26 px and 420 weight, ellipsised. The credit line is Hanken at 17 px: "● On Home · <kind>", where the dot is brass and only appears when the app is on Home, and the kind comes from the theme or "your apps".
- **Thumbnail style:** a fixed style per app, chosen deterministically from the app ID, so the grid doesn't reshuffle.
- **Thumbnail files:** `app/assets/gallery/thumbs/<art>-<style>.jpg` at 256×134, about 10–15 KB each, made by a script from the full paintings. The script runs automatically from `npm run art` for new apps.

### Settings: "gallery guide"

- **Header:** kicker "Gallery guide", title "Settings".
- **List:** a left column from (192, 276), 700 wide, in three sections. Each section has a small kicker; each row is 62 px with a rule below.
  - **The wall:** Clock, Mat, Depth, each showing its value in italic Fraunces on the right.
  - **Home:** Apps on Home ("9 of 9").
  - **The TV:** Samsung Home ("opens Samsung's launcher"), TV settings ("picture, sound, network") and Inputs ("HDMI"). This flattens the old Samsung group into the main list.
- **Rows:** keys in Fraunces at 32 px; values in italic Fraunces at 24 px, secondary ink. On focus, the key gets the brass underline and the rule turns brass.
- **Preview:** the existing live wall preview (the scaled `.scene`) moves into a flat paper card at (1000, 300), 728×410. The caption "Your wall, as it rests." is set in italic Fraunces under it.
- **Detail views (Clock, Mat, Depth, Inputs):** the same header pattern (kicker "Settings › The wall", or "Settings › The TV" for Inputs) and the same row style, 84 px tall.
  - Mat rows carry a flat 46×30 colour swatch: warm, charcoal, or half and half for Auto.
  - The applied value shows a brass ✓.
  - The explanation goes under the list in italic Fraunces at 22 px.
  - The same preview card sits on the right.
- **Back:** goes from a detail view to Settings, and from Settings to the wall, as today.

### Apps on Home: "hanging plan"

- **Header:** kicker "Hanging plan", title "Apps on Home", actions Undo and Done.
- **Wall strip:** a flat card at (192, 262), 1536×96. It is labelled "THE WALL" and shows the Home index exactly as on the wall: right-aligned icons or words in order, with the focused app in full ink and a brass rule under it. When the wall isn't full, a dashed empty slot appears.
- **Left column, "On the wall · N of 9":** numbered rows of 58 px, each with its icon and the name in Fraunces at 28 px. The focused row shows the action on the right: "OK to lift · ▶ take down". When lifted, the row shows that it is moving, and nothing else about lifting changes.
- **Right column, "In the collection":** rows reading "OK to hang", or "Take one down first" when the wall is full. There is a footnote: "The wall holds nine. Take one down to hang another."
- The wall stays at 9 apps; the owner didn't ask to change it.

### Inputs and messages

- **Inputs:** a detail view in the same style. Rows show HDMI names with "Active", "Connected" or "Asleep" as italic values.
- **Message dialogs** (leave, errors): paper card centred at 960×420. The title is in Fraunces at 44 px and the line in Hanken at 24 px. The actions are text buttons with the brass underline focus.

## What's left to the builder

- Exact CSS selectors and any extra DOM the renderers need (kickers, section headings and swatches), plus how the stage class is named.
- Whether the scaled preview needs a new transform for the 728×410 card. It must keep showing the live resting wall, including the gallery clock.
- How the thumbnail style is picked deterministically from the app ID, and how stand-in thumbnails are drawn and cached. The stand-in is reached through a small new `FrameCinema` API, so `main.js` doesn't duplicate theme logic.
- Copy for loading, empty and error states, in the new voice. Examples: "Reading the apps on your TV…", "Couldn't read the apps on your TV. OK tries again."

## Builder questions settled (my calls, 2026-11-17)

1. **▶ in Apps on Home is never destructive.**
   - ▶ moves focus to a visible "Take down" text button on the focused row (the existing remove target, restyled). OK there takes the app down. Another ▶ crosses to the right column, as today.
   - The focused row's hint reads "OK to lift · ▶ Take down".
2. **Detail views keep their back row.** The kicker line becomes the focusable back row ("‹ Settings" with "› The wall" or "› The TV" in tertiary ink). Up from the first option lands on it; Back works as today.
3. **Messages sit on plain paper.** The sheet replaces the screen behind, as today: a centred card on the paper background, with no veil.
4. **The editor's right column keeps two groups.**
   - "Just taken down" covers recently removed apps, so the Undo path stays obvious. "In the collection" covers the other installed apps.
   - The take-down note reads "<App> is in Just taken down. OK hangs it again."
5. **Inputs stay honest:**
   - "Active", "Connected", or "Disconnected · may be asleep".
   - Not just "Asleep": the TV cannot tell a sleeping device from an unplugged port.
6. **The Settings list renders the live resting wall into the preview card,** like the detail views. Today only detail views render the wall; the list will too, under the gallery.
7. **Testing:** the 421 browser checks run without the gallery, so `scripts/check-gallery-live.mjs` carries every gallery-mode navigation test for these screens.
