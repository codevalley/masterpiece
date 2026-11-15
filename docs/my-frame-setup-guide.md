# Set up your own Frame launcher

This is a reproducible guide to this customized CleanFrame checkout, based on our
2026-11-15 setup. Upstream: https://github.com/nthnclrk/CleanFrame at commit
`845f332d083502fab39be49869052966103b564a` (0.7.0). The cinematic design and personal
shortcuts are local changes; cloning upstream alone will not reproduce them.
Keep a copy of this checkout, including its new source files. Do not publish its
ignored `.local/` or `dist/` directories.

## What we actually established

- Owner's TV: Samsung QA43LS03BAKLXL, 2022, 43-inch.
- Owner-reported firmware: T-PTMUABC-1720.7, BT - S.
- SDB reported Tizen 6.5, ARMv7, 32-bit.
- Host: Apple Silicon Mac; Intel SDB required Rosetta.
- Developer Mode connected after a full mains power cycle.
- Samsung certificate creation, official SDK signing, initial installation and
  app launch succeeded. Owner confirmed the initial launcher was visible.
- Native AirPlay was launched and the owner confirmed Mac mirroring worked.
  The receiver initially showed a blank screen; this is not proof of failure.
- Native Home/startup settings were not changed. The physical Home button still
  opens Samsung's interface.
- The cinematic update passed local automated validation and was subsequently
  installed and launched successfully through SDB on 2026-11-15. Its receipt
  is recorded separately in `.local/setup-record.md`. Visual acceptance on the TV
  is a separate owner check, not established by browser tests or launch output.

Another model, region or firmware needs fresh verification. The manifest's Tizen
5.0 minimum is only an installation floor. Do not reuse the native Home helper
for a different TV just because its processor or Tizen version matches.

## 1. Prepare the project and Mac

Install Git, Python 3.10+ and Node 22.13+ (22 LTS) or 24+. In your project folder:

```sh
npm ci
npx playwright install chromium
npm run dev:public
```

Open http://127.0.0.1:4795/home/?cinema=1 for the cinematic design preview.
Left/Right selects, Enter previews launching, Escape goes back. That URL simulates
launching and does not control a TV. The ordinary `/home/` URL retains the original
CleanFrame design for comparison. The signed widget activates cinema automatically
at its file entry point.

Use the official Samsung TV/Tizen SDK and Certificate Manager. We downloaded
Tizen CLI 6.1 for macOS, installed under `.local/tizen-studio`, then added Samsung
certificate extension 2.0.75 and Samsung TV Extension Tools/Resources 10.0 through
the SDK package manager. Versions may change; use official supported downloads.
Our SDK data is under `.local/tizen-studio-data`. On Apple Silicon, install Apple's
Rosetta if the Intel SDB binary requires it. Avoid third-party certificate tools.

Official starting points:
- https://developer.samsung.com/smarttv/develop/getting-started/setting-up-sdk/installing-tv-sdk.html
- https://developer.samsung.com/smarttv/develop/getting-started/using-sdk/tv-device.html
- https://developer.samsung.com/smarttv/develop/getting-started/setting-up-sdk/creating-certificates.html

## 2. Enable developer access on the TV

1. Record the model and full software version under Settings → Support → About
   This TV. Record its local IP under Network Status → IP Settings.
2. Put the Mac and TV on the same local network. Find the Mac's local address
   (System Settings → Network). Use the active interface, not a VPN address.
3. Open the TV's Apps screen and enter 12345 to reach Developer Mode. The exact
   remote/menu sequence varies by model. Enable it and enter the **Mac's IP**
   as Host PC IP, not the TV's IP.
4. Restart as directed. Our TV refused developer connections until a full mains
   power cycle. Do not interrupt a firmware update. A short Power press can enter
   Art Mode rather than restart the TV.
5. Connect using your installed SDK's SDB:

```sh
.local/tizen-studio/tools/sdb connect YOUR_TV_IP:26101
.local/tizen-studio/tools/sdb devices
.local/tizen-studio/tools/sdb -s YOUR_TV_IP:26101 capability
.local/tizen-studio/tools/sdb -s YOUR_TV_IP:26101 shell 0 applist
```

These are the commands that worked on this TV. If the connection fails, check IPs,
Developer Mode, local network isolation and restart first. If the port is reachable
but an old SDB server is stuck, `sdb kill-server` followed by `sdb connect` helped
once in our setup. It disconnects other SDB sessions on that Mac.

Save capability/app-list output privately, not in public source. Repeat this
inventory for every TV: installed application IDs and capabilities can differ.

## 3. Create your identity and Samsung certificate

Use the official Tizen project wizard (`tizen create web-project` or the IDE's TV
web-project wizard) to generate your own package and application identity. Record
the generated `<tizen:application id="..." package="...">` values from its manifest.
Do not copy the upstream maintainer's IDs. Keep the same identity for updates to
one installation.

In Certificate Manager, create a **Samsung TV** certificate profile, sign in to
Samsung as prompted, and include the target TV's DUID in its distributor
certificate. We named the profile `nyn-frame`; another owner may choose any name.
A generic Tizen/emulator certificate is not sufficient evidence of consumer-TV
installability. Keep the author certificate/password securely backed up. For
another TV, ensure its DUID is included in the distributor certificate; never
assume the first TV's certificate covers it.

Verify the saved profile:

```sh
.local/tizen-studio/tools/ide/bin/tizen security-profiles list
```

The official SDK should retain password access. Do not put passwords in source,
shell history, a README or chat. Our signing used saved SDK access, with no extra
plaintext password file.

Copy `signing.example.json` to `.local/signing.json`, then fill in your SDK path,
profile and generated IDs. Follow that file's schema exactly. Set `password_file`
to null or omit it when SDK-managed access works. The package builder rewrites
only the generated widget's identity; it does not change the tracked upstream
manifest. See `docs/development.md` for the full signing contract.

Create `.local/device.json`:

```json
{"host":"YOUR_TV_IP"}
```

These files are ignored. Use your own values, never values copied from another
person's TV. No native Home settings are configured by these files.

## 4. Choose shortcuts and customize the design

Our order is:

| Tile | Target on our TV |
| --- | --- |
| Xbox | Physical console, HDMI 2 |
| AirPlay | com.samsung.tv.airplay-app-2 |
| Netflix | org.tizen.netflix-app |
| Prime Video | org.tizen.primevideo |
| Apple TV | com.samsung.tv.aria-video |
| Spotify | rJeHak5zRg.Spotify |
| YouTube | 9Ur5IzDKqV.TizenYouTube |
| SonyLIV | EUKHUxrGQA.SonyLIV |
| JioHotstar | fiZNCxMH9Y.Hotstar |

The Apple TV tile opens the built-in streaming app, not the old Apple TV box on
HDMI 4. AirPlay opens the receiver; start mirroring from the Mac's Control Centre
→ Screen Mirroring and select the TV. It does not make the Mac cast automatically.
Xbox switches to an actual reported HDMI 2 source and launches the TV viewer;
it does not promise to power on the console.

Check your own installed list before reusing any app ID. In `app/main.js`, the
personal additions live in `APPS`, initial order in `DEFAULT_HOME`, and Xbox's
HDMI routing in `launch`. `refreshCatalog` retains Xbox and AirPlay in All apps.
Existing saved preferences override defaults, so changing DEFAULT_HOME alone
will not reorder an already configured TV. Use Settings → Apps on Home to edit
membership/order without clearing all preferences.

Design files:
- `app/cinema.js`: labels, backgrounds, card artwork, loading state.
- `app/cinema.css`: sizing, typography, transitions and reduced motion.
- `app/assets/cinema/`: original illustrations and baked JPEG backgrounds.
- `scripts/cinema/build-art.py`: regenerates the vector illustrations.
- `scripts/cinema/rasterize.mjs`: renders SVG backgrounds into JPEGs.
- `app/index.html`: loads the cinematic module/styles before main.js.

To regenerate artwork after editing its generator:

```sh
python3 scripts/cinema/build-art.py
node scripts/cinema/rasterize.mjs
```

We used the owner's three reference screenshots for composition. Agent Reach read
the linked SnazzyLabs post; a yt-dlp video download timed out. We did not analyze
the complete video or establish the original creator's code lineage. Illustrations
were created locally rather than extracted from that video. Existing bundled
brand marks retain their third-party notices.

Runtime JavaScript stays ES5-compatible. Background lighting is baked into images;
there is no live image analysis or blur during TV animation. Public fonts are
bundled. Keep paid font files and signing materials out of public exports.

## 5. Validate, sign, install and launch

```sh
npm run check
CLEANFRAME_PUBLIC_FONTS=1 npm run check:browser
node scripts/check-cinema.mjs
node scripts/check-cinema-live.mjs
npm run package
```

The browser live check mocks public Tizen APIs; it does not contact a TV. It checks
HDMI 2 routing, app IDs, duplicate launch suppression, error/timeout handling and
the packaged entry point. The preview check verifies all nine tiles and simulated
launches. Browser passes do not establish TV rendering speed or physical results.

Require a successful package exit status before continuing. The signer validates
manifest identity and signatures; a failed build intentionally preserves the
previous good widget, so blindly installing after a failed build installs old code.
Back up `dist/CleanFrame.wgt` privately before replacing a known-good installation.
Then, with the TV on and the owner ready for the screen to change:

```sh
npm run tv:install
npm run tv:launch
```

Installation uses Samsung's `vd_appinstall`, not plain `sdb install` (which only
uploaded on this TV). The script confirms `install completed` and app-list
presence. Launch requires the SDK's success message. Keep the same package ID,
application ID and author certificate for an in-place update. Do not uninstall
first merely to update the UI.

The cinematic loading indicator follows real device callbacks; it is not a
percentage or proof the destination is visible. A denied/missing/timed-out launch
shows the existing error panel. The browser `?cinema=1` remains a simulation.

## 6. Verify on the actual screen

Confirm the new green Xbox screen is visible, then use the physical remote:

1. Browse all nine tiles; check titles, artwork and focus scrolling.
2. Select Xbox; verify the actual console is shown on HDMI 2.
3. Reopen CleanFrame and test at least two streaming apps, then the remaining
   shortcuts. Account sign-in stays inside each service.
4. Test AirPlay using Mac Screen Mirroring.
5. Test All apps, Settings, Back and your route to Samsung's normal interface.
6. Record Art Mode, sleep/wake and restart results separately if you test them.

The Samsung Home button still goes to stock Home. This is expected: installing a
web app does not assign the system Home button. Reopen CleanFrame from Samsung's
Apps interface or use `npm run tv:launch` while developing.

## Native Home is a separate project

Neither our initial install nor the cinematic update changes Home/startup routing.
Do not run `scripts/native-home/run.py apply` on a new TV by analogy. The upstream
reference implementation is guarded for different hardware/firmware. Any native
experiment needs exact compatibility review, original typed settings, a tested
execution/restore path and explicit approval. See `docs/agent-tv-setup-guide.md`.
A new firmware version needs a new review. No universal sticky-Home claim is made.

## Keep a private recovery kit

Keep your author certificate and password in secure storage, your distributor
profile/DUID records, `.local/signing.json`, your generated identity, a known-good
signed widget, this source checkout and your installation notes. The SDK itself
can be reinstalled. To revert only the UI, reinstall your saved known-good widget
with the same identity/certificate using the reviewed install tooling. Preserve
saved settings unless you explicitly intend to reset them.

For a public unsigned export, run `npm run check:public` and
`npm run export:public`; retain licenses. An unsigned export must still be signed
for its new owner's TV. Never share your private signed build or certificate kit
as a generic installer.
