/* Gallery Home ("The Quiet Wall"): Home is a matted painting; controls are printed on the mat.
   Exposes the FrameCinema hooks main.js already calls. ES5 only; transform/opacity animation only. */
(function () {
  'use strict';
  var preview = /(?:\?|&)(?:gallery|cinema)=1(?:&|$)/.test(window.location.search);
  var live = window.location.protocol === 'file:' || /(?:\?|&)(?:gallery|cinema)=tv(?:&|$)/.test(window.location.search);
  if (!preview && !live) return;

  var ART = 'assets/gallery/', ICON = 'assets/icons/', OWN = 'assets/cinema/';
  var STYLES = ['watercolour', 'gouache', 'impressionist', 'japanese'];
  var MEDIUM = { watercolour: 'watercolour and ink on paper', gouache: 'gouache on board', impressionist: 'oil on canvas', japanese: 'ink and colour on paper' };
  /* mat: daytime mat colour; veil: deep brand tone for the opening screen; titles follow STYLES order. */
  var THEMES = {
    /* Made with `npm run art -- crunchyroll` (art/recipes/crunchyroll.json); found by name whatever its TV ID. */
    crunchyroll: { art: 'crunchyroll', names: ['crunchyroll'], label: 'Crunchyroll', kind: 'anime', icon: ICON + 'crunchyroll.svg', brand: '#F47521', mat: '#E8DFD3', veil: '#2A1408',
      titles: ['Orange Moon, Wet Paper', 'Arcs in Persimmon', 'Rooftops at Dusk', 'The Orange Balloon'] },
    xbox: { art: 'xbox', label: 'Xbox', kind: 'games · on loan from HDMI 2', icon: ICON + 'xbox.svg', brand: '#107C10', mat: '#E8E5DD', veil: '#0B1409', verb: 'Switching to', note: 'HDMI 2',
      titles: ['Green Bloom, Four Petals', 'Composition with Green Sphere', 'Fairground at Dusk', 'Game Night Sky'] },
    'com.samsung.tv.airplay-app-2': { art: 'airplay', label: 'AirPlay', kind: 'screen mirroring', icon: OWN + 'airplay-icon.svg', brand: '#2a6fb8', mat: '#DEE3DD', veil: '#0A1218', verb: 'Getting ready for', note: 'On your Mac, choose Control Centre, then Screen Mirroring.',
      titles: ['Ripples, Still Water', 'Signal in Blue', 'Harbour, Morning Sail', 'Kite over the Garden'] },
    netflix: { art: 'netflix', label: 'Netflix', kind: 'films & series', icon: ICON + 'netflix.svg', brand: '#B1060F', mat: '#DCCFB6', veil: '#1A0707',
      titles: ['Red Curtain, Wet on Wet', 'Ribbons of Evening', 'The Picture House in Snow', 'Tickets in the Wind'] },
    primevideo: { art: 'prime', label: 'Prime Video', kind: 'films & series', icon: ICON + 'primevideo.svg', brand: '#1477c9', mat: '#DCE1E3', veil: '#071420',
      titles: ['River Curve', 'Blue Loop', 'Bridge at Blue Hour', 'A Smile over the Garden'] },
    appletv: { art: 'appletv', label: 'Apple TV', kind: 'films & series', icon: ICON + 'appletv.svg', brand: '#1d1d1f', mat: '#E2DFD8', veil: '#111113',
      titles: ['Still Life with One Apple', 'Vessels and Apple', 'Apples on White Cloth', 'The Apple Balloon'] },
    'rJeHak5zRg.Spotify': { art: 'spotify', label: 'Spotify', kind: 'music & podcasts', icon: ICON + 'spotify.svg', brand: '#2f8f55', mat: '#D5D9C8', veil: '#07150D',
      titles: ['Green Leaves, Three Arcs', 'Green Rhythm', 'Concert in the Park', 'Records in the Sky'] },
    youtube: { art: 'youtube', label: 'YouTube', kind: 'videos & creators', icon: ICON + 'youtube.svg', brand: '#D8262A', mat: '#E9DFCC', veil: '#1A0606',
      titles: ['Curiosities', 'Red Cut-out', 'Red Kite, Summer Beach', 'Everything Floating'] },
    'EUKHUxrGQA.SonyLIV': { art: 'sonyliv', label: 'SonyLIV', kind: 'series · films · sport', word: 'LIV', brand: '#a8741c', mat: '#E0D3BC', veil: '#150F06',
      titles: ['The Dancer', 'Circles and Arcs', 'Marine Drive, Golden Hour', 'Lanterns and Marigolds'] },
    'fiZNCxMH9Y.Hotstar': { art: 'hotstar', label: 'JioHotstar', kind: 'films · series · live sport', word: 'Jio', brand: '#4b3bc4', mat: '#DDD8E2', veil: '#0F0B24',
      titles: ['One Bright Star', 'Floodlight Bands', 'Night Match', 'Starfall over the Garden'] }
  };
  var CELL = 64, IDLE_MS = 12000, DWELL_MS = 260, SLOW_MS = 8000, RESTYLE_MS = 15 * 60000;
  var reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  var root, arts = [], mats = [], light, nightEl, plac, pName, pCredit, idx, brass, topEl, utEls, clockEl, lp, lMark, lVerb, lName, lNote, lSub, demo;
  var model = null, order = '', hungId = null, sel = -1, ca = 0, cm = 0;
  var mode = 'rest', token = 0, timers = [], dwellTimer = 0, idleTimer = 0, slowTimer = 0, restyleTimer = 0, placTimer = 0;
  var lastStyle = {}, nextStyle = {}, launchedId = null, covered = false;
  var stands = {}, standShown = false;
  var STAND_PALETTE = ['#C2563A', '#3B6EA5', '#4F8A5B', '#B88A2E', '#7A4E9A', '#2E8C8C'];
  var gClockEl, lookCls = ' c-small m-warm d-shadowbox';
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var selId = null, shownId = null, matMode = null, held = {}, artUrl = { requested: null, shown: null, requests: 0 }, swapMs = null, hangReq = 0, SWAP_WAIT_MS = 1200;

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  /* An icon path can come from the TV's app list: quote it and escape what could end the url(). */
  function cssUrl(path) { return 'url("' + String(path).replace(/["'()\\\s]/g, function (c) { return encodeURIComponent(c); }) + '")'; }
  function norm(name) { return String(name || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }
  /* By native ID first; then by app name. A theme's `names` also match inside the TV's app name or ID
     (store names vary: "Crunchyroll: Anime & Drama", "xxxxxxxxxx.CrunchyrollTV"). */
  function theme(a) {
    var t = a && THEMES[a.id], k, n, id;
    if (t) return t;
    n = a ? norm(a.name) : ''; id = a ? norm(a.appId || a.id) : '';
    function named(th) {
      return (th.names || []).some(function (x) { return n.indexOf(x) >= 0 || id.indexOf(x) >= 0; });
    }
    if (n) for (k in THEMES) if (THEMES.hasOwnProperty(k) && (norm(THEMES[k].label) === n || named(THEMES[k]))) return THEMES[k];
    return { art: null, label: a ? a.name : 'Home', kind: 'your apps', icon: a && a.icon ? a.icon : '', word: a ? a.name.charAt(0) : '', brand: '#6E6458', mat: '#E4DED2', veil: '#151310', titles: null };
  }
  function later(fn, ms) { var id = setTimeout(fn, ms); timers.push(id); return id; }
  function clearLater() { while (timers.length) clearTimeout(timers.pop()); }
  function pickStyle(art) {
    var prev = lastStyle[art], s;
    do { s = STYLES[Math.floor(Math.random() * STYLES.length)]; } while (s === prev && STYLES.length > 1);
    return s;
  }
  /* Each hang shows a fresh style; the next one is chosen ahead so it can be decoded before it is needed. */
  function styleFor(art) {
    var s = nextStyle[art] || pickStyle(art);
    lastStyle[art] = s; nextStyle[art] = pickStyle(art);
    return s;
  }
  function urlFor(art, style) { return ART + art + '-' + style + '.jpg'; }
  /* Decoded paintings are held so a swap never waits on the TV's JPEG decoder. Only a few are kept (about 8 MB each). */
  function ready(url, cb) {
    var h = held[url];
    if (!h) {
      h = held[url] = { img: new Image(), done: false, cbs: [] };
      var img = h.img, fin = function () {
        if (h.done) return;
        h.done = true;
        var cbs = h.cbs; h.cbs = [];
        cbs.forEach(function (f) { f(); });
      };
      img.onload = function () { if (img.decode) img.decode().then(fin, fin); else fin(); };
      img.onerror = fin;
      img.src = url;
    }
    if (h.done) cb(); else h.cbs.push(cb);
  }
  function artImage(url) {
    var h = held[url], img = h ? h.img : new Image();
    if (!h) img.src = url;
    img.alt = ''; img.className = 'g-img';
    return img;
  }
  /* Keep the hung painting and the next painting of the selected app and its two neighbours; release the rest. */
  function keepNear(index) {
    if (!model) return;
    var keep = {}, i, a, t, u;
    if (artUrl.shown) keep[artUrl.shown] = 1;
    if (artUrl.requested) keep[artUrl.requested] = 1;
    for (i = index - 1; i <= index + 1; i++) {
      a = model.apps[i]; t = theme(a);
      if (!a || !t.art) continue;
      if (!nextStyle[t.art]) nextStyle[t.art] = pickStyle(t.art);
      u = urlFor(t.art, nextStyle[t.art]); keep[u] = 1; ready(u, function () {});
    }
    for (u in held) if (held.hasOwnProperty(u) && !keep[u]) delete held[u];
  }
  function markHtml(t, cls) {
    if (t.icon) return '<span class="' + cls + ' g-mask" style="-webkit-mask-image:' + esc(cssUrl(t.icon)) + ';mask-image:' + esc(cssUrl(t.icon)) + '"></span>';
    return '<span class="' + cls + ' g-word">' + esc(t.word || '') + '</span>';
  }

  /* A mat is four slabs that slide (transform only) between the even rest window and the awake window. */
  var MATC = '<div class="g-matc g-l"><div class="g-slab s-t"></div><div class="g-slab s-b"></div><div class="g-slab s-l"></div><div class="g-slab s-r"></div></div>';
  function init(parent) {
    root = document.createElement('section');
    root.className = 'gallery'; root.setAttribute('aria-label', 'Home');
    root.innerHTML =
      '<div class="g-art g-l"></div><div class="g-art g-l"></div>' +
      '<div class="g-mat g-l">' + MATC + MATC + '<div class="g-depth g-l"><div class="g-box"></div><div class="g-bevel"></div></div></div>' +
      '<div class="g-light g-l"></div><div class="g-night g-l"></div><div class="g-lveil g-l"></div>' +
      '<div class="g-ui g-l">' +
        '<div class="g-top"><span class="g-ut" data-z="util" data-i="0" data-action="util.art">Art Mode</span><span class="g-ut" data-z="util" data-i="1" data-action="util.apps">All apps</span><span class="g-ut" data-z="util" data-i="2" data-action="util.samsung">Samsung Home</span><span class="g-ut" data-z="util" data-i="3" data-action="util.settings">Settings</span><time class="g-clock"></time></div>' +
        '<time class="g-gclock"></time>' +
        '<div class="g-plac"><div class="g-pn"></div><div class="g-pc"></div></div>' +
        '<nav class="g-idx" aria-label="Your apps"><div class="g-brass"></div></nav>' +
        '<div class="g-lp" aria-live="polite"><div class="g-lmark"></div><div class="g-lv"></div><div><span class="g-ln"><span class="g-lname"></span><span class="g-hl"></span></span></div><div class="g-lnote"></div><div class="g-lsub">Back &nbsp;·&nbsp; return to the wall</div></div>' +
      '</div>' +
      (preview ? '<div class="g-demo g-l"><div></div></div>' : '');
    parent.appendChild(root);
    var q = function (s) { return root.querySelector(s); };
    var all = root.querySelectorAll('.g-art'), m = root.querySelectorAll('.g-matc');
    arts = [all[0], all[1]]; mats = [m[0], m[1]]; mats[1].style.opacity = '0';
    light = q('.g-light'); nightEl = q('.g-night'); drawLight();
    plac = q('.g-plac'); pName = q('.g-pn'); pCredit = q('.g-pc');
    idx = q('.g-idx'); brass = q('.g-brass'); topEl = q('.g-top'); utEls = root.querySelectorAll('.g-ut'); clockEl = q('.g-clock'); gClockEl = q('.g-gclock');
    lp = q('.g-lp'); lMark = q('.g-lmark'); lVerb = q('.g-lv'); lName = q('.g-lname'); lNote = q('.g-lnote'); lSub = q('.g-lsub');
    demo = q('.g-demo');
    document.addEventListener('visibilitychange', onVisibility);
  }

  /* ---------- hanging paintings ---------- */
  function credit(t, style) {
    if (!t.art) return esc(t.kind);
    return '<i>' + esc(t.titles[STYLES.indexOf(style)]) + '</i> · ' + esc(MEDIUM[style]) + ' · ' + esc(t.kind);
  }
  /* Hang a painting: choose its style now (the placard needs it) and swap it in once decoded, or after SWAP_WAIT_MS. */
  function hang(a, instant) {
    var t = theme(a), style = t.art ? styleFor(t.art) : null, url = t.art ? urlFor(t.art, style) : null;
    var my = ++hangReq, t0 = Date.now(), done = false, go;
    hungId = a ? a.id : null;
    artUrl.requested = url; artUrl.requests++;
    go = function () {
      if (done || my !== hangReq) return;
      done = true;
      swapMs = Date.now() - t0;
      if (window.console && url) window.console.log('[gallery] swap ' + swapMs + 'ms ' + url);
      swap(a, t, url, style, instant);
      if (model) keepNear(model.index);
    };
    if (url) { ready(url, go); setTimeout(go, SWAP_WAIT_MS); } else go();
    return style;
  }
  function swap(a, t, url, style, instant) {
    var inc = arts[1 - ca], out = arts[ca];
    artUrl.shown = url; standShown = !url; shownId = a ? a.id : null;
    inc.className = 'g-art g-l' + (url ? '' : ' g-stand');
    inc.innerHTML = '';
    /* The prepared Image element itself goes on the wall, so the TV paints the bitmap it already decoded. */
    inc.appendChild(url ? artImage(url) : standIn(a, t));
    /* Incoming above outgoing, both below the mat (z 5): the rest window crops the painting under the mat. */
    inc.style.zIndex = '2'; out.style.zIndex = '1';
    root.setAttribute('data-style', style || '');
    if (instant || reduced) {
      inc.className += ' is-on';
      out.className = out.className.replace(' is-on', '') + ' is-off';
    } else {
      inc.className += ' is-pre'; void inc.offsetWidth;
      inc.className = inc.className.replace(' is-pre', ' is-on');
      setTimeout(function () { if (out !== arts[ca]) out.className = out.className.replace(' is-on', '') + ' is-off'; }, 500);
    }
    ca = 1 - ca;
    var mi = mats[1 - cm], mo = mats[cm];
    mi.className = 'g-matc g-l' + (matMode === 'charcoal' ? ' is-charcoal' : '');
    mi.style.setProperty('--mat', t.mat); mi.style.zIndex = '2'; mo.style.zIndex = '1';
    if (instant) { mi.style.transition = 'none'; mo.style.transition = 'none'; }
    mi.style.opacity = '1'; mo.style.opacity = '0';
    if (instant) { void mi.offsetWidth; mi.style.transition = ''; mo.style.transition = ''; }
    cm = 1 - cm;
    root.style.setProperty('--g-veil', t.veil);
  }
  function placard(a, style, instant) {
    var t = theme(a);
    function fill() { pName.textContent = t.label; pCredit.innerHTML = credit(t, style || lastStyle[t.art]); }
    clearTimeout(placTimer);
    if (instant) { fill(); plac.className = 'g-plac'; return; }
    plac.className = 'g-plac is-swap';
    placTimer = setTimeout(function () { fill(); plac.className = 'g-plac'; }, 120);
  }

  /* The picture light: a warm glow from above and a soft vignette, drawn once at half size (a smooth gradient scales well). */
  function drawLight() {
    var cv = document.createElement('canvas'), x, W = 960, H = 540;
    cv.width = W; cv.height = H; x = cv.getContext('2d');
    function oval(cx, cy, rx, ry, stops) {
      var g = x.createRadialGradient(0, 0, 0, 0, 0, rx);
      stops.forEach(function (st) { g.addColorStop(st[0], st[1]); });
      x.save(); x.translate(cx, cy); x.scale(1, ry / rx); x.fillStyle = g; x.fillRect(-W * 2, -H * 4, W * 4, H * 8); x.restore();
    }
    oval(W * 0.5, H * 0.4, W * 0.8, H * 0.7, [[0, 'rgba(30,20,10,0)'], [0.6, 'rgba(30,20,10,0)'], [1, 'rgba(30,20,10,.16)']]);
    oval(W * 0.5, -H * 0.08, W * 0.52, H * 0.62, [[0, 'rgba(255,224,182,.20)'], [0.55, 'rgba(255,224,182,.06)'], [0.78, 'rgba(255,224,182,0)'], [1, 'rgba(255,224,182,0)']]);
    light.appendChild(cv);
  }

  /* ---------- stand-ins: a calm colour-field painting for apps that have no paintings yet ---------- */
  function hash(s) { var h = 2166136261, i; for (i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h * 16777619) >>> 0; } return h; }
  function seeded(seed) {
    return function () {
      seed = (seed + 0x6D2B79F5) >>> 0;
      var r = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }
  function rgb(hex) { var n = parseInt(hex.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function mix(c, k) { var g = [241, 235, 223]; return 'rgb(' + [0, 1, 2].map(function (i) { return Math.round(c[i] * (1 - k) + g[i] * k); }).join(',') + ')'; }
  /* The icon's average colour, ignoring transparent, near-white and near-black pixels; null when it can't be read. */
  function iconColour(img) {
    try {
      var c = document.createElement('canvas'), x, d, i, n = 0, sum = [0, 0, 0];
      c.width = c.height = 16; x = c.getContext('2d'); x.drawImage(img, 0, 0, 16, 16);
      d = x.getImageData(0, 0, 16, 16).data;
      for (i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 128 || (d[i] > 235 && d[i + 1] > 235 && d[i + 2] > 235) || (d[i] < 20 && d[i + 1] < 20 && d[i + 2] < 20)) continue;
        sum[0] += d[i]; sum[1] += d[i + 1]; sum[2] += d[i + 2]; n++;
      }
      return n ? [sum[0] / n, sum[1] / n, sum[2] / n] : null;
    } catch (e) { return null; }
  }
  function drawStand(cv, a, t, colour, icon) {
    var x = cv.getContext('2d'), rnd = seeded(hash(a.id)), W = 960, H = 540, i, n, cx, cy, r, g, k, w, h, ix = Math.round(W * 0.618), iy = Math.round(H * 0.382);
    x.globalAlpha = 1; x.fillStyle = '#F1EBDF'; x.fillRect(0, 0, W, H);
    n = 3 + Math.floor(rnd() * 3);
    for (i = 0; i < n; i++) {
      k = [0, 0.35, 0.6][i % 3]; cx = W * (0.15 + rnd() * 0.7); cy = H * (0.2 + rnd() * 0.6); r = H * (0.22 + rnd() * 0.33);
      g = x.createRadialGradient(cx, cy, r * 0.55, cx, cy, r);
      g.addColorStop(0, mix(colour, k)); g.addColorStop(1, 'rgba(241,235,223,0)');
      x.globalAlpha = 0.35 + rnd() * 0.35; x.fillStyle = g;
      x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill();
    }
    /* One feathered wash across the field, like a wide brushstroke. */
    w = 40 + rnd() * 50; g = x.createLinearGradient(0, -w, 0, w);
    g.addColorStop(0, 'rgba(241,235,223,0)'); g.addColorStop(0.5, mix(colour, 0.25)); g.addColorStop(1, 'rgba(241,235,223,0)');
    x.globalAlpha = 0.45; x.fillStyle = g;
    x.save(); x.translate(W / 2, H * (0.55 + rnd() * 0.2)); x.rotate((rnd() - 0.5) * 0.5); x.fillRect(-W, -w, W * 2, w * 2); x.restore();
    x.globalAlpha = 1;
    if (icon) {
      w = W * 0.12; h = w * (icon.naturalHeight || 1) / (icon.naturalWidth || 1);
      x.drawImage(icon, ix - w / 2, iy - h / 2, w, h);
    } else {
      x.fillStyle = mix(colour, 0); x.font = '600 72px GalleryDisplay, Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText((t.label || a.name || '').charAt(0), ix, iy);
    }
  }
  function standIn(a, t) {
    var s = stands[a.id], cv, img;
    if (s) return s;
    cv = stands[a.id] = document.createElement('canvas');
    cv.width = 960; cv.height = 540;
    drawStand(cv, a, t, rgb(STAND_PALETTE[hash(a.id) % STAND_PALETTE.length]), null);
    if (a.icon) {
      img = new Image();
      img.onload = function () { drawStand(cv, a, t, iconColour(img) || rgb(STAND_PALETTE[hash(a.id) % STAND_PALETTE.length]), img); };
      img.src = a.icon;
    }
    return cv;
  }

  /* A 256x134 stand-in for lists: the same seeded painting, drawn large once and cropped down (separate from the wall's canvas). */
  var thumbs = {};
  function standInThumb(a) {
    var c = thumbs[a.id], big;
    if (c) return c;
    big = document.createElement('canvas'); big.width = 960; big.height = 540;
    drawStand(big, a, theme(a), rgb(STAND_PALETTE[hash(a.id) % STAND_PALETTE.length]), null);
    c = thumbs[a.id] = document.createElement('canvas'); c.width = 256; c.height = 134;
    c.getContext('2d').drawImage(big, 0, 16, 960, 502, 0, 0, 256, 134);
    return c;
  }

  /* ---------- states ---------- */
  function setMode(m) {
    mode = m;
    root.className = 'gallery is-' + m + lookCls;
  }
  function bumpIdle() {
    clearTimeout(idleTimer);
    if (covered) return;
    idleTimer = setTimeout(function () { if (mode === 'awake') rest(); }, IDLE_MS);
  }
  function wake() { setMode('awake'); bumpIdle(); }
  /* Another view (All apps, Settings, a message) sits over Home: no idle sleep under it; uncovering wakes the wall. */
  function setCovered(c) {
    c = !!c;
    if (c === covered) return;
    covered = c;
    if (!root) return;
    /* Under Settings the wall rests (its preview shows the resting wall, gallery clock included); uncovering wakes it. */
    if (c) { clearTimeout(idleTimer); if (mode === 'awake') setMode('rest'); }
    else if (mode === 'rest' || mode === 'awake') wake();
  }
  function rest() { clearTimeout(idleTimer); setMode('rest'); restyleLater(); }
  /* While the wall rests, the same app is re-hung in another style now and then (Art Mode-like rotation). */
  function restyleLater() {
    clearTimeout(restyleTimer);
    restyleTimer = setTimeout(function () {
      if (mode !== 'rest' || document.hidden || !model) return;
      var a = model.apps[model.index];
      if (a && theme(a).art) { var s = hang(a); placard(a, s, true); }
      restyleLater();
    }, RESTYLE_MS);
  }
  function nightLevel() {
    var d = new Date(), m = d.getHours() * 60 + d.getMinutes();
    if (m >= 22 * 60 + 30) return 0.18;
    if (m >= 19 * 60 + 30) return 0.1;
    if (m < 6 * 60) return 0.28;
    return 0;
  }

  /* ---------- launch: step through the frame ---------- */
  function startLaunch(a) {
    if (!root || mode === 'launch' || mode === 'away') return true;
    var t = theme(a), my = ++token;
    clearTimeout(dwellTimer); clearTimeout(idleTimer); clearTimeout(slowTimer); clearLater();
    if (a.id !== hungId) { var s = hang(a); placard(a, s, true); }
    launchedId = a.id;
    lMark.innerHTML = markHtml(t, 'g-lm');
    lVerb.textContent = t.verb || 'Opening'; lName.textContent = t.label;
    lNote.textContent = t.note || ''; lNote.style.display = t.note ? 'block' : 'none';
    lSub.innerHTML = 'Back &nbsp;·&nbsp; return to the wall';
    setMode('launch');
    later(function () { if (my === token) lp.className = 'g-lp is-on'; }, reduced ? 200 : 800);
    later(function () {
      if (my !== token || reduced) return;
      var art = arts[ca];
      art.style.transition = 'transform 8000ms linear,opacity 900ms';
      art.style.transform = 'translate3d(0,0,0) scale(1.05)';
    }, 1200);
    return true;
  }
  function slowNote() {
    var t = theme(model && model.apps[model.index]);
    lNote.textContent = t.label + ' is taking a while.'; lNote.style.display = 'block';
  }
  /* Called by main.js with the launch callback's error. Returns true when the gallery reported it. */
  function finishLaunch(err) {
    if (mode !== 'launch') return !!err;
    if (!err) { clearTimeout(slowTimer); slowTimer = setTimeout(slowNote, SLOW_MS); return true; }
    if (err.cancelled || document.hidden) { closeFrame(false); return true; }
    lVerb.textContent = 'Couldn’t open';
    lNote.textContent = err.message || 'The TV could not open this app.'; lNote.style.display = 'block';
    later(function () { if (mode === 'launch') closeFrame(true); }, 4000);
    return true;
  }
  /* The frame closes around the painting again. */
  function closeFrame(endAwake) {
    var my = ++token;
    clearLater(); clearTimeout(slowTimer);
    lp.className = 'g-lp';
    var art = arts[ca]; art.style.transition = ''; art.style.transform = '';
    if (demo) demo.className = 'g-demo g-l';
    setMode('closing');
    later(function () { if (my !== token) return; if (endAwake) wake(); else rest(); }, reduced ? 50 : 1000);
  }
  function onVisibility() {
    if (!root) return;
    if (document.hidden) {
      if (mode === 'launch') { clearLater(); clearTimeout(slowTimer); lp.className = 'g-lp is-on is-done'; setMode('away'); }
      clearTimeout(restyleTimer);
    } else if (mode === 'away' || mode === 'launch') {
      closeFrame(false);
    } else if (mode === 'rest') restyleLater();
  }
  /* Browser preview: no app actually opens; show where it would be, then let Back bring Home back. */
  function previewLaunch(a) {
    if (!preview) return false;
    startLaunch(a);
    later(function () { lp.className = 'g-lp is-on is-done'; }, 3000);
    later(function () { setMode('away'); demo.firstChild.textContent = theme(a).label + ' would be on screen now · press Back to come Home'; demo.className = 'g-demo g-l is-on'; }, 3300);
    return true;
  }

  /* ---------- keys ---------- */
  function handleKey(k) {
    if (!root) return false;
    if (mode === 'launch' || mode === 'away') {
      if (k === 'back') {
        if (window.FrameDevice) window.FrameDevice.cancelSource();
        if (mode === 'away') closeFrame(false);
        else closeFrame(true);
      }
      return true;
    }
    if (mode === 'closing') return true;
    if (mode === 'rest') {
      if (k === 'left' || k === 'right' || k === 'up' || k === 'down') { wake(); return true; }  /* the waking key does nothing else */
      if (k === 'back') return true;                                                      /* the wall stays a wall */
      return false;                                                                       /* OK opens the hung app */
    }
    bumpIdle();
    if (k === 'back' && model && model.zone !== 'util') { rest(); return true; }
    return false;
  }

  /* ---------- render from main.js state ---------- */
  function buildIndex(apps) {
    var cells = idx.querySelectorAll('.g-cell'), i;
    for (i = 0; i < cells.length; i++) idx.removeChild(cells[i]);
    var left = 1728 - apps.length * CELL;
    idx.style.left = left + 'px'; idx.style.width = (apps.length * CELL) + 'px';
    apps.forEach(function (a, n) {
      var t = theme(a), c = document.createElement('div');
      c.className = 'g-cell'; c.style.left = (n * CELL) + 'px'; c.style.color = t.brand;
      c.setAttribute('data-z', 'app'); c.setAttribute('data-i', String(n)); c.setAttribute('data-action', 'app.' + a.id); c.setAttribute('aria-label', t.label);
      c.innerHTML = markHtml(t, 'g-ink') + markHtml(t, 'g-br');
      idx.appendChild(c);
    });
  }
  function render(parent, m) {
    var first = !root;
    if (first) init(parent);
    parent.classList.add('cinematic');
    model = m;
    var o = m.apps.map(function (a) { return a.id; }).join('|');
    if (o !== order) { order = o; buildIndex(m.apps); }
    var a = m.apps[m.index];
    if (first) {
      var s = a ? hang(a, true) : null; placard(a, s, true); sel = m.index; setMode('rest'); restyleLater();
    } else if (m.index !== sel || (a && a.id !== selId)) {
      /* The selection moved, or the app at this place changed (taken down in Apps on Home). */
      sel = m.index;
      placard(a, a && theme(a).art ? nextStyle[theme(a).art] : null);
      clearTimeout(dwellTimer);
      dwellTimer = setTimeout(function () {
        if (mode !== 'awake' && mode !== 'rest') return;
        var cur = model.apps[model.index];
        if (!cur) return;
        /* Back on the app already on the wall: cancel the neighbour's pending painting and keep this one. */
        if (cur.id === shownId) {
          if (hungId !== shownId) { hangReq++; hungId = shownId; artUrl.requested = artUrl.shown; }
          placard(cur, theme(cur).art ? lastStyle[theme(cur).art] : null, true);
          return;
        }
        if (cur.id !== hungId) { var st = hang(cur); placard(cur, st, true); }
      }, DWELL_MS);
    }
    selId = a ? a.id : null;
    var cells = idx.querySelectorAll('.g-cell'), i;
    for (i = 0; i < cells.length; i++) cells[i].className = 'g-cell' + (i === m.index ? ' is-sel' : '');
    brass.style.transform = 'translate3d(' + (m.index * CELL + 18) + 'px,0,0)';
    var util = m.zone === 'util';
    idx.className = 'g-idx' + (util ? ' is-util' : '');
    topEl.className = 'g-top' + (util ? ' is-util' : '');
    for (i = 0; i < utEls.length; i++) utEls[i].className = 'g-ut' + (util && m.util === i ? ' is-focus' : '');
    clockEl.textContent = m.clock;
    applyLook(m.look || {}, m.clock);
    var night = nightLevel();
    nightEl.style.opacity = String(night); nightEl.className = 'g-night g-l' + (night > 0 ? ' is-on' : '');
  }

  /* Mat colour changes cross-fade the two mats (opacity only); the first one is set in place. */
  function matTo(mat) {
    var first = matMode === null, mi = mats[1 - cm], mo = mats[cm], cls = 'g-matc g-l' + (mat === 'charcoal' ? ' is-charcoal' : '');
    matMode = mat;
    if (first) { mo.className = cls; mi.className = cls; return; }
    mi.className = cls; mi.style.setProperty('--mat', mo.style.getPropertyValue('--mat'));
    mi.style.zIndex = '2'; mo.style.zIndex = '1'; mi.style.opacity = '1'; mo.style.opacity = '0';
    cm = 1 - cm;
  }
  /* Owner choices from Settings > Gallery. Auto mat follows the night veil: charcoal from 22:30 to 06:00. */
  function applyLook(look, time) {
    var clock = look.clock || 'small', mat = look.mat || 'warm', depth = look.depth || 'shadowbox', d = new Date();
    if (mat === 'auto') mat = nightLevel() >= 0.18 ? 'charcoal' : 'warm';
    if (mat !== matMode) matTo(mat);
    lookCls = ' c-' + clock + ' m-' + mat + ' d-' + depth;
    root.className = 'gallery is-' + mode + lookCls;
    gClockEl.textContent = time + ' · ' + DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()];
  }

  window.FrameCinema = {
    render: render,
    previewLaunch: previewLaunch,
    startLaunch: startLaunch,
    finishLaunch: finishLaunch,
    handleKey: handleKey,
    setCovered: setCovered,
    /* The paper the other screens print on follows the wall's mat (Auto resolves by the hour). */
    /* Art for other screens (All apps): a small thumbnail, fixed per app so the grid never reshuffles. */
    artFor: function (a) {
      var t = theme(a);
      return { thumb: t.art ? ART + 'thumbs/' + t.art + '-' + STYLES[hash(a.id) % STYLES.length] + '.jpg' : null, kind: t.kind || 'your apps', label: t.label || a.name };
    },
    standInThumb: standInThumb,
    /* The app's mark as drawn in the wall's index (icon mask or word), for the hanging plan's strip. */
    markHtml: function (a) { return markHtml(theme(a), 'g-ink'); },
    resolveMat: function (mat) { return mat === 'auto' ? (nightLevel() >= 0.18 ? 'charcoal' : 'warm') : mat === 'charcoal' ? 'charcoal' : 'warm'; },
    state: function () { return { standIn: standShown, swapMs: swapMs, art: { requested: artUrl.requested, shown: artUrl.shown, requests: artUrl.requests }, covered: covered, active: mode === 'launch' || mode === 'away', mode: mode, selected: hungId, launched: launchedId, style: lastStyle, count: model ? model.apps.length : 0 }; }
  };
}());
