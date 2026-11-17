# Gallery Home, round 2: design

Follows `2026-11-15-gallery-home-design.md` and the v6 "Quiet Wall" build the owner installed on 2026-11-17 and called "epic". Constraints are unchanged: ES5 on Tizen 6.5, transform/opacity animation only, no live blur, fixed 1920×1080 stage, `npm run check` and the browser checks must pass, and native Home/startup is left alone.

## Intent

The owner wants the gallery Home to stay as beautiful as it is and to become more complete:
- fix the rough edges found on the TV;
- make the wall feel even more like Art Mode;
- let any app the owner adds get its own paintings.

All Apps polish is wanted but is low priority.

**Anti-goals:**
- Never break the calm "framed painting" look at rest. No new chrome on the art, and nothing permanently dark on the mat by day.
- No API keys on the TV.

## Batches (owner-approved order)

### 1. Quick fixes

- **All Apps Back.** Gallery key handling (`FrameCinema.handleKey`) only runs while Home is the top view, and its idle timer stops when another view opens.
  - Cause: the 12 s idle timer kept running under All Apps, put the gallery to "rest", and the rest state then swallowed Back and arrows.
- **Stale scroll line.** The editor's "Then scroll" divider comes from the old 5-visible dock. It is removed when the gallery is active.
- **Samsung Home on the top bar.** The bar reads Art Mode · All apps · Samsung Home · Settings. It reuses the existing `FrameDevice.home` (com.samsung.tv.csfs) and the existing perform/error handling.
- **Faster painting changes.**
  - Measure first: log the time from the request to the decoded image, then to the swap, in preview and on the TV.
  - Then decode before swapping, so the art layer only fades in a fully decoded image.
  - Keep the decoded next painting for the selected app and its two neighbours in memory.
  - If decode is still slow on the TV, ship paintings at a smaller size. That option is the builder's call once the numbers are in.

### 2. The wall

- **Breathing mat.**
  - At rest the painting grows to an even mat on all four sides. My call: about 120 px each side, as in Art Mode.
  - On wake it eases back to the current window so the icon row has room. Leaving to rest reverses this.
  - Implementation: scale/translate of the art layer plus a cross-fade between an even mat and the current mat. Duration about 600 ms; no motion with reduced motion.
- **Clock.** Three settings:
  - Off;
  - Small (current);
  - Gallery: a larger clock with the weekday and date in the display face, on the top mat.

  The clock is never drawn on the art.
- **Mat colour.** Instead of a global dark/light mode, a mat setting:
  - Warm white (current, per-brand tint);
  - Charcoal;
  - Auto: warm white by day, charcoal after the existing night threshold (22:30 to 06:00).

  The night veil stays.
- **Depth.** Three settings:
  - Flat (no shadowbox or bevel);
  - Shadowbox (current);
  - Deep (stronger inner shadow at the top edge and a deeper bevel, still static gradients).
- **Where settings live.** My call: a new "Gallery" row in Settings, holding Clock, Mat and Depth. It uses the existing settings choice views and saved-preference migration. The defaults equal today's look, so nothing changes until the owner picks.
- **Ambient light.** Not built. No public web API on this TV exposes the light sensor. The TV's own brightness optimisation already dims all content, Home included. The time-of-day night veil remains our part.

### 3. Paintings for any app

- **Stand-in.** An app with no paintings shows a generated stand-in instead of the plain mat. Behaviour:
  - It is drawn once on a canvas from the app's icon and a sampled or brand colour, as a soft colour-field composition.
  - It is cached as a data URL in memory for the session.
  - Builder's call on the exact composition; it must sit calmly in the mat and never look like an error.
- **Themes by name.** THEMES can also be found by normalised app name, so art for an app whose Tizen ID we don't know yet (e.g. Crunchyroll) still matches.
- **Mac command.** `npm run art -- <key> "<App name>" "<brand description>"` makes the four paintings, crops them and installs them under `app/assets/gallery/`. It uses the proven recipe:
  - /images/generations;
  - the mark described in words as a small detail;
  - the four locked styles;
  - more abstract compositions.

  The key is read from `.local/` or the environment and never printed. Raw outputs and rejects go to `.local/art/`. The command never runs on the TV.
- **Crunchyroll** is generated and included in the next build: orange (#F47521) and the stylised crescent/eye mark, anime motifs.

### 4. All Apps redesign (later)

All Apps redesign is out of scope here. It gets its own design later.

## Approaches considered

- **New-app paintings:**
  - Generating on the TV was rejected: the key would sit inside the widget, it costs money on each add, and each painting takes about a minute.
  - Stand-in only was rejected: it is below the quality bar.
  - Chosen: the Mac command plus a stand-in.
- **Dark/light:**
  - A global dark theme was rejected because it recreates the v5 "TV on a panel" look.
  - Chosen: a mat colour setting, which is how Art Mode does it.
- **Breathing mat:**
  - Re-laying out the mat borders was rejected because it animates layout.
  - Chosen: transform plus cross-faded mats.

## Verification

- `npm run check` and `CLEANFRAME_PUBLIC_FONTS=1 npm run check:browser` pass.
- `scripts/check-gallery-live.mjs` gains these cases:
  - Back closes All Apps after more than 12 s;
  - the Samsung Home util item calls csfs;
  - rest/wake transforms;
  - settings persistence;
  - the stand-in for an unthemed app.
- On the TV, announced, the owner confirms:
  - Back from All Apps;
  - Samsung Home;
  - the painting change speed;
  - the breathing mat;
  - the three settings;
  - Crunchyroll's paintings, if Crunchyroll is installed.
