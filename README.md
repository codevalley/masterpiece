# Masterpiece

*A home screen for Samsung's The Frame that never stops being a painting.*

[![The wall at rest: an impressionist fairground at dusk, with the Xbox mark hanging among the lanterns, matted and framed on a living-room wall. Click to watch the walkthrough.](docs/images/masterpiece-wall.jpg)](docs/media/masterpiece-walkthrough.mp4)

<p align="center"><a href="docs/media/masterpiece-walkthrough.mp4"><b>Watch the walkthrough</b></a> &nbsp;·&nbsp; 67 seconds, the real launcher, driven by the remote</p>

---

The Frame is a television that pretends to be a picture. Hung on the wall, it shows art in a mat, and visitors don't notice it is a TV at all. Then someone presses Home, and the painting turns into a streaming menu: tiles, banners, a row of logos shouting for attention.

Masterpiece keeps the pretence going. Every app on the home screen hangs as a painting of its own, matted like the art around it. The controls are printed on the mat like a gallery label, and when the remote goes quiet they fade until only the art is left.

## In the gallery

**One wall, ten apps, forty paintings.** Each app has four paintings made from its brand colours, one in each of four styles, with its mark painted into the scene in the same hand as everything else, not pasted on as a logo. Here is Netflix:

![Netflix in four styles: a watercolour of red curtains, gouache ribbons, an impressionist picture house in snow, and tickets drifting through a Japanese pop sky](docs/images/masterpiece-four-styles.jpg)

| Watercolour | Gouache | Oil, impressionist | Ink and colour |
| --- | --- | --- | --- |
| *Red Curtain, Wet on Wet* | *Ribbons of Evening* | *The Picture House in Snow* | *Tickets in the Wind* |

- **A label, not a menu.** Under the painting: the app's name, then its title, medium and kind, as a museum would print them. *Kite over the Garden · ink and colour on paper · screen mirroring.*
- **A new hang each visit.** Come back to an app and a different painting goes up. The next one is chosen and decoded in advance, so it arrives whole.
- **The wall breathes.** At rest the painting sits in an even mat, about 120 pixels on every side, as in Art Mode. Wake it and the mat eases back to make room for the icons; leave it for 12 seconds and it breathes out again.
- **Through the frame.** Choosing an app steps through the painting into a quiet handoff (*Switching to* Xbox, *Getting ready for* AirPlay) that stays until the app has really arrived.
- **A wall for the evening.** Settings let you choose a gallery clock under the painting, a warm white or charcoal mat (or Auto, charcoal from 22:30 to 06:00), and the depth of the frame: flat, shadowbox or deep. A picture light falls across it, and a soft veil comes down at night.
- **The rest of the gallery.** All apps becomes *the collection*, Settings becomes *the gallery guide* and the Home editor becomes *the hanging plan*, all printed on the same paper as the wall.

![Back on the wall at night: a watercolour YouTube painting on a charcoal mat, with the gallery clock beneath it](docs/images/masterpiece-charcoal.jpg)

## How it was made

Three days in November 2026, 26 commits, on my own 2022 43-inch Frame, built with a coding agent.

**I. A launcher that wasn't art.** It began on 15 November as a "cinematic" home on top of [CleanFrame](https://github.com/nthnclrk/CleanFrame), after a SnazzyLabs demo of a polished Frame launcher. It worked, but it read as rudimentary: big type, cards that were thumbnails of the background, art that had nothing to do with its tile, and a loader that vanished before the app appeared. The bar was set then: a home screen I would find *lovable*, or the Home button would never point at it.

**II. Borrowed masterpieces.** The first idea was public-domain paintings matched to each app by theme. On the wall they looked "random compared to the tile", and their compositions fought the label. Pushing pictures into Samsung's own Art Mode was ruled out too.

**III. Paintings made to order.** So every app got paintings of its own. Each one is written as a recipe (`art/recipes/`): the brand's colours and feeling, its mark described as an object in a scene, and one scene for each of four locked styles. A single command, `npm run art`, asks an image model for the four paintings, crops them for the wall and files them away. The rules are strict, because the failures are easy to spot from the sofa: the scene is the subject and the mark is a discovered detail of about a tenth of the canvas, painted in the same hand as everything else, with no stray lettering, no glow, no neon, and nothing that looks rendered. Then each painting got a title, as if it had been hung by a curator: *Composition with Green Sphere*, *Marine Drive, Golden Hour*, *Records in the Sky*.

**IV. The Quiet Wall.** The full-bleed canvas gave way to a matted painting with the interface printed on the mat. I installed that version on 17 November and called it "epic".

**V. Making it breathe.** Round two was about the wall feeling like Art Mode: the breathing mat, the clock, the charcoal mat, the depth, the picture light drawn once and the veil switched off when it isn't needed. Paintings now swap only once they are decoded, with the neighbours kept ready. An app with no paintings gets a calm stand-in drawn from its icon and colour, never an empty mat; Crunchyroll got real ones the same day.

**VI. The catalogue.** Last came the screens behind the wall, restyled as printed matter. One request held through it all: no shadows or emboss on the small frames, because they looked "tacky".

**What the TV allowed.** The Frame's browser is a Chromium 85 of 2020, so everything is ES5, animates only transform and opacity, and never uses a live blur. On this TV a full-screen CSS gradient over moving content costs about 270 ms a frame, so the light and the shadowbox are baked into images and nothing moves that doesn't have to. An ambient-light mat was considered and dropped: no web API on this TV can read its light sensor. The navigation that holds it together is covered by 421 browser checks.

## Try it in a browser

You need Node.js 22.13+ (or 24+) and Python 3.10+.

```sh
npm ci
npm run dev:public
```

Open [localhost:4795/home/?gallery=1](http://localhost:4795/home/?gallery=1). Use the arrow keys, Enter and Escape as the remote; Up reaches Art Mode, All apps, Samsung Home and Settings. In the browser, launches are simulated and All apps cannot read a TV's apps, so it reports that. Leave the keys alone for 12 seconds to see the wall rest.

## Paintings for your own apps

Write a recipe in `art/recipes/<key>.json` (see `crunchyroll.json`), then:

```sh
export OPENAI_API_KEY=...        # read from the shell only, never written anywhere
npm run art -- <key> --dry-run   # print the four prompts first
npm run art -- <key>             # make, crop and install the four paintings
```

Raw images and rejects stay in the ignored `.local/art/`. Nothing is generated on the TV, and no key ever goes near it.

## Put it on a TV

Masterpiece installs like CleanFrame: in Developer Mode, signed with your own Samsung certificates. Read the [setup guide](docs/agent-tv-setup-guide.md) and [how I set up my own Frame](docs/my-frame-setup-guide.md) before you start. Use it at your own risk, and change Home and startup settings only once you know how to undo them.

## Built on CleanFrame

Masterpiece is a fork of [CleanFrame](https://github.com/nthnclrk/CleanFrame) by Nathan Clark, a quieter home screen for The Frame. Its device layer, signing, packaging, saved preferences and checks are the ground everything here stands on. [CleanFrame's own README](docs/cleanframe.md) has its features and setup notes.

The code is MIT, like CleanFrame's ([LICENSE](LICENSE)). Fonts, photographs, marks and the paintings keep their own terms; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). The services' names and marks belong to their owners, and appear in the paintings only to identify each app on a personal home screen. Masterpiece is not affiliated with or endorsed by Samsung or any of them.
