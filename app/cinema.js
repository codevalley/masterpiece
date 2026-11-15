/* Cinematic Home: packaged widget plus an isolated browser design preview. */
(function () {
  'use strict';
  var preview = /(?:\?|&)cinema=1(?:&|$)/.test(window.location.search);
  var live = window.location.protocol === 'file:' || /(?:\?|&)cinema=tv(?:&|$)/.test(window.location.search);
  if (!preview && !live) return;
  var ART = 'assets/cinema/', ICON = 'assets/icons/';
  var themes = {
    xbox: { art: 'xbox', label: 'Xbox', type: 'Console · HDMI 2', detail: 'Ready when you are.', action: 'play', color: '#b8d99d', image: ART + 'xbox-icon.svg' },
    'com.samsung.tv.airplay-app-2': { art: 'airplay', label: 'AirPlay', type: 'Screen mirroring', detail: 'A bigger canvas for your Mac.', action: 'connect', color: '#bbdaf1', image: ART + 'airplay-icon.svg' },
    netflix: { art: 'netflix', label: 'Netflix', type: 'Films & series', detail: 'Find your next great story.', action: 'watch', color: '#e33743', image: ICON + 'netflix.svg' },
    primevideo: { art: 'primevideo', label: 'Prime Video', type: 'Films & series', detail: 'Make a night of it.', action: 'watch', color: '#59bfe6', image: ICON + 'primevideo.svg' },
    appletv: { art: 'appletv', label: 'Apple TV', type: 'Films & series', detail: 'Stories worth settling in for.', action: 'watch', color: '#d0c6e3', image: ICON + 'appletv.svg' },
    'rJeHak5zRg.Spotify': { art: 'spotify', label: 'Spotify', type: 'Music & podcasts', detail: 'Set the room to your rhythm.', action: 'listen', color: '#8ad7a3', image: ICON + 'spotify.svg' },
    youtube: { art: 'youtube', label: 'YouTube', type: 'Videos & creators', detail: 'Follow your curiosity.', action: 'watch', color: '#f88669', image: ICON + 'youtube.svg' },
    'EUKHUxrGQA.SonyLIV': { art: 'sonyliv', label: 'SonyLIV', type: 'Series · films · sport', detail: 'For the stories. And the big moments.', action: 'watch', color: '#e7b19a', word: 'SONY', sub: 'LIV' },
    'fiZNCxMH9Y.Hotstar': { art: 'hotstar', label: 'JioHotstar', type: 'Films · series · live sport', detail: 'Big-screen entertainment starts here.', action: 'watch', color: '#b8acf0', word: 'Jio', sub: 'Hotstar' }
  };
  var root, cards, hero, title, kind, detail, hint, backgrounds, transition, switchName, switchVerb, switchArt, switchHint, toast;
  var current = '', request = 0, layer = 0, nodes = {}, previousOrder = '', active = false, timer = 0, toastTimer = 0, lastModel;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function theme(a) { return themes[a.id] || { art: 'appletv', label: a.name, type: 'Your apps', detail: '', action: 'open', color: '#d0c6e3', word: a.name.charAt(0) }; }
  function mark(t) {
    if (t.image) return '<img class="c-mark c-mark-' + t.art + '" src="' + t.image + '" alt="">';
    return '<span class="c-wordmark c-wordmark-' + t.art + '"><span>' + esc(t.word) + '</span>' + (t.sub ? '<strong>' + esc(t.sub) + '</strong>' : '') + '</span>';
  }
  function init(parent) {
    root = document.createElement('section'); root.className = 'cinema'; root.setAttribute('aria-label', 'Cinematic Home preview');
    root.innerHTML = '<div class="c-backgrounds" aria-hidden="true"><img class="c-bg" alt=""><img class="c-bg" alt=""></div>' +
      '<header class="c-header"><div class="c-brand">FRAME<span>HOME</span></div><span class="c-preview">Design preview</span><nav class="c-utils" aria-label="Home controls">' +
      '<button data-z="util" data-i="0" data-action="util.art"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m4 18 5-5 4 3 3-4 5 6"/></svg> Art Mode</button><button data-z="util" data-i="1" data-action="util.apps"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg> All apps</button><button data-z="util" data-i="2" data-action="util.settings"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 3-.6 2.4-2 1.2L4 6l-2 3.5L3.8 11v2L2 14.5 4 18l2.4-.6 2 1.2L9 21h6l.6-2.4 2-1.2 2.4.6 2-3.5-1.8-1.5v-2L22 9.5 20 6l-2.4.6-2-1.2L15 3Z"/><circle cx="12" cy="12" r="3.2"/></svg> Settings</button></nav><time class="c-clock"></time></header>' +
      '<div class="c-hero"><p class="c-kind"></p><h1 class="c-title"></h1><p class="c-detail"></p><p class="c-hint"><span class="c-key">OK</span><span></span></p></div>' +
      '<div class="c-window"><nav class="c-cards" aria-label="Your apps and devices"></nav></div>' +
      '<footer class="c-footer"><span><span class="c-arrow">←</span><span class="c-arrow">→</span> Explore <span class="c-footer-sep"></span><span class="c-key">OK</span> Open</span><span class="c-position"></span></footer>' +
      '<section class="c-switch" aria-live="polite" aria-label="Launch preview" hidden><div class="c-switch-art"></div><p class="c-switch-verb"></p><h2></h2><div class="c-progress" role="progressbar" aria-label="Preview transition"><span></span></div><p class="c-switch-hint"></p><p class="c-cancel"><span class="c-key">Back</span> Cancel</p></section><div class="c-toast" role="status"></div>';
    parent.appendChild(root);
    if (!preview) {
      root.querySelector('.c-preview').hidden = true;
      root.querySelector('.c-cancel').hidden = true;
      root.setAttribute('aria-label', 'Home');
      root.querySelector('.c-switch').setAttribute('aria-label', 'Opening selected app');
      root.querySelector('.c-progress').setAttribute('aria-label', 'Opening');
    }
    cards = root.querySelector('.c-cards'); hero = root.querySelector('.c-hero'); title = root.querySelector('.c-title'); kind = root.querySelector('.c-kind'); detail = root.querySelector('.c-detail'); hint = root.querySelector('.c-hint > span:last-child'); backgrounds = root.querySelectorAll('.c-bg');
    transition = root.querySelector('.c-switch'); switchName = transition.querySelector('h2'); switchVerb = root.querySelector('.c-switch-verb'); switchArt = root.querySelector('.c-switch-art'); switchHint = root.querySelector('.c-switch-hint'); toast = root.querySelector('.c-toast');
    Object.keys(themes).forEach(function (id) { var img = new Image(); img.src = ART + themes[id].art + '.jpg'; });
  }
  function background(t) {
    var token = ++request, img = new Image();
    img.onload = function () {
      if (token !== request) return;
      var next = 1 - layer;
      backgrounds[next].src = img.src; backgrounds[next].className = 'c-bg is-visible';
      backgrounds[layer].className = 'c-bg'; layer = next;
    };
    img.onerror = function () { /* Keep the previous complete background on failure. */ };
    img.src = ART + t.art + '.jpg';
  }
  function render(parent, model) {
    if (!root) init(parent);
    lastModel = model; parent.classList.add('cinematic');
    var a = model.apps[model.index], t = a ? theme(a) : theme({ id: '', name: 'Home' });
    if (current !== (a && a.id)) {
      clearTimeout(toastTimer); toast.classList.remove('is-visible');
      current = a && a.id; root.style.setProperty('--c-accent', t.color); background(t);
      hero.classList.remove('c-enter'); title.textContent = t.label; kind.textContent = t.type; detail.textContent = t.detail; hint.textContent = 'Press to ' + t.action;
      hero.offsetWidth; hero.classList.add('c-enter');
    }
    var order = model.apps.map(function (entry) { return entry.id; }).join('|');
    if (order !== previousOrder) {
      cards.innerHTML = ''; nodes = {};
      model.apps.forEach(function (entry, i) {
        var card = document.createElement('button'), style = theme(entry);
        card.className = 'c-card'; card.type = 'button'; card.tabIndex = -1;
        card.setAttribute('data-z', 'app'); card.setAttribute('data-i', i); card.setAttribute('data-action', 'app.' + entry.id); card.setAttribute('aria-label', style.label);
        card.innerHTML = '<span class="c-card-art">' + mark(style) + '</span><span class="c-card-name">' + esc(style.label) + '</span><span class="c-card-meta">' + (entry.id === 'xbox' ? 'HDMI 2' : style.art === 'airplay' ? 'Mirror your screen' : 'App') + '</span>';
        card.style.left = (i * 310) + 'px'; card.style.setProperty('--card-color', style.color); cards.appendChild(card); nodes[entry.id] = card;
      }); previousOrder = order;
    }
    model.apps.forEach(function (entry, i) {
      nodes[entry.id].className = 'c-card' + (i === model.index ? ' is-selected' : '') + (i === model.index && model.zone === 'apps' ? ' is-focus' : '');
      nodes[entry.id].setAttribute('aria-current', i === model.index ? 'true' : 'false');
    });
    var offset = Math.min(Math.max(0, model.index - 2), Math.max(0, model.apps.length - 5));
    cards.style.transform = 'translate3d(' + (-offset * 310) + 'px,0,0)';
    Array.prototype.forEach.call(root.querySelectorAll('.c-utils button'), function (button, i) { button.className = model.zone === 'util' && model.util === i ? 'is-focus' : ''; });
    root.querySelector('.c-clock').textContent = model.clock;
    root.querySelector('.c-position').textContent = (model.index + 1) + ' / ' + model.apps.length;
  }
  function closeLaunch(note) {
    if (!root) return;
    clearTimeout(timer); active = false; transition.hidden = true; root.classList.remove('c-launching');
    if (note) {
      toast.textContent = note; toast.classList.add('is-visible'); clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { toast.classList.remove('is-visible'); }, 3500);
    }
  }
  function startLaunch(a) {
    if (!root || active) return true;
    var t = theme(a); active = true;
    clearTimeout(toastTimer); toast.classList.remove('is-visible');
    switchArt.innerHTML = mark(t); switchName.textContent = t.label;
    switchVerb.textContent = a.id === 'xbox' ? 'Switching to' : a.id === 'com.samsung.tv.airplay-app-2' ? 'Getting ready for' : 'Opening';
    switchHint.textContent = a.id === 'xbox' ? 'HDMI 2 · Xbox console' : a.id === 'com.samsung.tv.airplay-app-2' ? 'On your Mac, choose Control Centre → Screen Mirroring.' : 'Your entertainment, without the detour.';
    transition.hidden = false; root.classList.add('c-launching');
    if (preview) timer = setTimeout(function () { closeLaunch('Preview only · ' + t.label + ' was not opened on the TV.'); }, reduced ? 1600 : 2600);
    return true;
  }
  window.FrameCinema = {
    render: render,
    previewLaunch: function (a) { if (!preview) return false; return startLaunch(a); },
    startLaunch: startLaunch,
    finishLaunch: function () { closeLaunch(); },
    handleKey: function (key) { if (!active) return false; if (preview && key === 'back') closeLaunch('Launch preview cancelled.'); return true; },
    state: function () { return { active: active, selected: current, count: lastModel ? lastModel.apps.length : 0 }; }
  };
  document.addEventListener('visibilitychange', function () { if (document.hidden && active) closeLaunch(); });
}());
