/*
 * Kids Hub - shared helpers used by every page.
 * Written in plain ES5 on purpose: the target device is an iPad mini 3
 * (iOS 12 Safari), which has no Pointer Events, no optional chaining, etc.
 */
var K = (function () {
  'use strict';

  var VERSION = '2.5.0';

  // Path from the current page back to the site root ("" on the hub, "../../" in a game).
  var me = document.currentScript;
  var ROOT = me ? me.getAttribute('src').replace(/js\/core\.js.*$/, '') : '';

  var COLORS = ['#ff8787', '#ffc078', '#ffe066', '#8ce99a', '#63e6be', '#74c0fc', '#b197fc', '#faa2c1'];
  var CHEERS = ['Great job!', 'Yay!', 'You did it!', 'Well done!', 'Super!', 'Brilliant!'];

  /* ---------- storage (stays on this iPad only) ---------- */
  var PREFIX = 'kidshub.';
  function load(key, fallback) {
    try {
      var v = localStorage.getItem(PREFIX + key);
      return v === null ? fallback : JSON.parse(v);
    } catch (e) { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch (e) { /* private mode */ }
  }

  var DEFAULTS = { nickname: '', voiceName: '', autoLevel: true, marathi: false, sketchDrawing: false, hidden: {} };
  function settings() {
    var s = load('settings', {}), out = {};
    for (var k in DEFAULTS) {
      if (DEFAULTS.hasOwnProperty(k)) {
        out[k] = s.hasOwnProperty(k) ? s[k] : JSON.parse(JSON.stringify(DEFAULTS[k]));
      }
    }
    return out;
  }
  function saveSettings(s) { save('settings', s); voice = null; mrVoice = undefined; }

  if (!load('firstRun', null)) save('firstRun', today());
  function today() { return new Date().toISOString().slice(0, 10); }

  /* ---------- data ---------- */
  function getJSON(path) {
    return fetch(ROOT + path, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }

  /* ---------- speech (built-in iPad voice) ---------- */
  var voice = null;
  function chooseVoice() {
    if (voice || !window.speechSynthesis) return voice;
    var list = speechSynthesis.getVoices() || [];
    var wanted = settings().voiceName;
    var prefs = ['en-in', 'en-gb', 'en-au', 'en-us'];
    var best = null, bestRank = 99;
    for (var i = 0; i < list.length; i++) {
      var v = list[i];
      if (wanted && v.name === wanted) { voice = v; return v; }
      var lang = (v.lang || '').toLowerCase().replace('_', '-');
      var rank = prefs.indexOf(lang);
      if (rank === -1 && lang.indexOf('en') === 0) rank = 10;
      if (rank !== -1 && rank < bestRank) { best = v; bestRank = rank; }
    }
    voice = best;
    return voice;
  }
  if (window.speechSynthesis && 'onvoiceschanged' in speechSynthesis) {
    speechSynthesis.onvoiceschanged = function () { voice = null; mrVoice = undefined; };
  }
  function englishVoices() {
    if (!window.speechSynthesis) return [];
    return (speechSynthesis.getVoices() || []).filter(function (v) {
      return (v.lang || '').toLowerCase().indexOf('en') === 0;
    });
  }

  // Marathi: use a Marathi voice if the iPad has one, otherwise Hindi (same Devanagari script).
  var mrVoice; // undefined = not looked up yet, null = none available
  function marathiVoice() {
    if (mrVoice !== undefined) return mrVoice;
    if (!window.speechSynthesis) return null;
    var list = speechSynthesis.getVoices() || [];
    if (!list.length) return null; // voices not loaded yet; try again next time
    var wanted = ['mr-in', 'hi-in'];
    mrVoice = null;
    for (var w = 0; w < wanted.length && !mrVoice; w++) {
      for (var i = 0; i < list.length; i++) {
        if ((list[i].lang || '').toLowerCase().replace('_', '-') === wanted[w]) { mrVoice = list[i]; break; }
      }
    }
    return mrVoice;
  }
  function marathiOn() { return !!settings().marathi; }
  // English line, plus the Marathi word when the grown-ups switched Marathi on.
  function both(en, mr) { return marathiOn() && mr ? [en, { mr: mr }] : [en]; }

  // speak('Hello') or speak(['Cat!', { mr: 'मांजर' }]) - parts are said one after another.
  function speak(parts, onend) {
    var done = false;
    function finish() { if (!done) { done = true; if (onend) onend(); } }
    if (!(parts instanceof Array)) parts = [parts];
    var list = [];
    parts.forEach(function (p) {
      if (!p) return;
      if (typeof p === 'string') list.push({ text: p, mr: false });
      else if (p.mr && marathiVoice()) list.push({ text: p.mr, mr: true });
    });
    var synth = window.speechSynthesis;
    if (!synth || !list.length) { setTimeout(finish, 0); return; }
    try {
      synth.cancel();
      var chars = 0;
      list.forEach(function (p, i) {
        var u = new SpeechSynthesisUtterance(p.text);
        var v = p.mr ? marathiVoice() : chooseVoice();
        if (v) { u.voice = v; u.lang = v.lang; } else { u.lang = 'en-IN'; }
        u.rate = p.mr ? 0.8 : 0.9;
        u.pitch = 1.1;
        if (i === list.length - 1) { u.onend = finish; u.onerror = finish; }
        chars += p.text.length;
        synth.speak(u);
      });
      // Safety net: iOS sometimes never fires onend.
      setTimeout(finish, 900 * list.length + chars * 110);
    } catch (e) { finish(); }
  }

  /* ---------- pictures: emoji, colour blobs, drawn shapes ---------- */
  function starPoints() {
    var pts = [];
    for (var i = 0; i < 10; i++) {
      var r = i % 2 ? 19 : 46, a = -Math.PI / 2 + i * Math.PI / 5;
      pts.push((50 + r * Math.cos(a)).toFixed(1) + ',' + (54 + r * Math.sin(a)).toFixed(1));
    }
    return pts.join(' ');
  }
  var SHAPES = {
    circle: '<circle cx="50" cy="50" r="43"/>',
    oval: '<ellipse cx="50" cy="50" rx="46" ry="30"/>',
    square: '<rect x="9" y="9" width="82" height="82" rx="4"/>',
    rectangle: '<rect x="3" y="26" width="94" height="48" rx="4"/>',
    diamond: '<polygon points="50,3 88,50 50,97 12,50"/>',
    triangle: '<polygon points="50,8 95,90 5,90"/>',
    star: '<polygon points="' + starPoints() + '"/>',
    heart: '<path d="M50 90 C22 70 4 52 4 31 C4 16 15 6 29 6 C39 6 46 12 50 20 C54 12 61 6 71 6 C85 6 96 16 96 31 C96 52 78 70 50 90Z"/>'
  };
  var BLOB = '<path d="M50 5 C69 3 91 15 93 36 C97 55 88 79 67 90 C49 99 25 94 13 78 C1 61 4 37 16 21 C25 10 36 6 50 5Z"/>';
  var SHAPE_COLORS = ['#e03131', '#fd7e14', '#f59f00', '#2f9e44', '#1c7ed6', '#7048e8', '#e64980', '#0c8599'];

  // item.emoji -> emoji; item.color -> paint blob; item.shape -> drawn shape in `color` (or a random one).
  function picture(item, color) {
    var span = document.createElement('span');
    if (item.emoji) {
      span.className = 'pic pic-emoji';
      span.textContent = item.emoji;
      return span;
    }
    var body, fill, stroke = 'none';
    if (item.color) {
      body = BLOB;
      fill = item.color;
      if (/^#f{3}(f{3})?$/i.test(item.color)) stroke = '#adb5bd'; // white needs an outline
    } else {
      body = SHAPES[item.shape] || SHAPES.circle;
      fill = color || pick(SHAPE_COLORS);
    }
    span.className = 'pic pic-svg';
    span.innerHTML = '<svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">' +
      '<g fill="' + fill + '" stroke="' + stroke + '" stroke-width="3" stroke-linejoin="round">' + body + '</g></svg>';
    return span;
  }

  /* ---------- sound effects (Web Audio, no files) ---------- */
  var ctx = null;
  function audio() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) { try { ctx = new AC(); } catch (e) { return null; } }
    if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
    return ctx;
  }
  // iOS only allows audio after a touch, so wake the audio engine on the first touch.
  function unlockAudio() {
    var c = audio();
    if (c) {
      var src = c.createBufferSource();
      src.buffer = c.createBuffer(1, 1, 22050);
      src.connect(c.destination);
      src.start(0);
    }
    document.removeEventListener('touchend', unlockAudio, true);
    document.removeEventListener('mousedown', unlockAudio, true);
  }
  document.addEventListener('touchend', unlockAudio, true);
  document.addEventListener('mousedown', unlockAudio, true);

  function tone(freq, when, dur, type, vol) {
    var c = audio();
    if (!c) return;
    var t = c.currentTime + (when || 0);
    var o = c.createOscillator(), g = c.createGain();
    o.type = type || 'triangle';
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.25, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  var sfx = {
    tap: function () { tone(660, 0, 0.12, 'sine', 0.2); },
    pop: function () { tone(520, 0, 0.08, 'sine', 0.25); tone(880, 0.06, 0.12, 'sine', 0.2); },
    yes: function () {
      [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { tone(f, i * 0.09, 0.3, 'triangle', 0.22); });
    },
    soft: function () { tone(330, 0, 0.25, 'sine', 0.15); tone(294, 0.12, 0.3, 'sine', 0.12); },
    note: function (freq, dur) {
      tone(freq, 0, dur || 1.1, 'triangle', 0.3);
      tone(freq * 2, 0, (dur || 1.1) * 0.6, 'sine', 0.06);
    }
  };

  /* ---------- levels: games grow with her ---------- */
  // Last 5 answers at a level: 4+ right -> level up, 0-1 right -> level down.
  function gameState(id) {
    var st = load('progress', {})[id] || {};
    return { level: st.level || 1, recent: st.recent || [], played: st.played || 0, correct: st.correct || 0 };
  }
  function putState(id, st) {
    var all = load('progress', {});
    all[id] = st;
    save('progress', all);
  }
  function level(id) { return gameState(id).level; }
  function setLevel(id, n) {
    var st = gameState(id);
    st.level = n;
    st.recent = [];
    putState(id, st);
  }
  function record(id, ok, maxLevel) {
    var st = gameState(id), change = 0;
    st.played++;
    if (ok) st.correct++;
    st.recent.push(ok ? 1 : 0);
    while (st.recent.length > 5) st.recent.shift();
    if (settings().autoLevel && st.recent.length === 5) {
      var right = st.recent.reduce(function (a, b) { return a + b; }, 0);
      if (right >= 4 && st.level < maxLevel) change = 1;
      else if (right <= 1 && st.level > 1) change = -1;
      if (change) { st.level += change; st.recent = []; }
    }
    putState(id, st);
    return change;
  }
  function resetProgress() { save('progress', {}); save('sketchStars', {}); }

  /* ---------- small UI helpers ---------- */
  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html !== undefined) n.innerHTML = html;
    return n;
  }
  function tap(node, fn) {
    node.addEventListener('click', function (e) { audio(); fn(e); });
  }
  // Swipe left / right: fn(1) = next, fn(-1) = back.
  function swipe(node, fn) {
    var x0 = null, y0 = null;
    node.addEventListener('touchstart', function (e) {
      x0 = e.touches[0].clientX;
      y0 = e.touches[0].clientY;
    });
    node.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) fn(dx < 0 ? 1 : -1);
    });
  }
  // Press and hold (used for the grown-ups lock).
  function hold(node, ms, fn) {
    var timer = null;
    function start(e) {
      if (e.type === 'touchstart') e.preventDefault();
      node.classList.add('holding');
      timer = setTimeout(function () { stop(); fn(); }, ms);
    }
    function stop() {
      if (timer) clearTimeout(timer);
      timer = null;
      node.classList.remove('holding');
    }
    node.addEventListener('touchstart', start, { passive: false });
    node.addEventListener('mousedown', start);
    ['touchend', 'touchcancel', 'mouseup', 'mouseleave'].forEach(function (t) { node.addEventListener(t, stop); });
  }
  function wobble(node) {
    node.classList.remove('wobble');
    void node.offsetWidth; // restart the animation
    node.classList.add('wobble');
  }
  function celebrate(text, then) {
    var party = el('div', 'party');
    var bits = ['⭐️', '🌟', '🎉', '✨', '🎈', '💖'];
    for (var i = 0; i < 14; i++) {
      var s = el('span', '', pick(bits));
      s.style.left = randInt(5, 90) + 'vw';
      s.style.top = randInt(20, 80) + 'vh';
      s.style.webkitAnimationDelay = s.style.animationDelay = (Math.random() * 0.4).toFixed(2) + 's';
      party.appendChild(s);
    }
    party.appendChild(el('div', 'party-star', '🌟'));
    document.body.appendChild(party);
    sfx.yes();
    speak(text || pick(CHEERS));
    setTimeout(function () {
      if (party.parentNode) party.parentNode.removeChild(party);
      if (then) then();
    }, 2000);
  }
  function notice(container, emoji, text, sayText) {
    container.innerHTML = '';
    var n = el('div', 'notice', '<div class="em">' + emoji + '</div><div>' + text + '</div>');
    tap(n, function () { speak(sayText || text); });
    container.appendChild(n);
  }

  // Back button (next to the home button) for games with more than one screen.
  var backBtn = null;
  function setBack(fn) {
    if (!backBtn) {
      backBtn = el('button', 'back-btn', '⬅️');
      backBtn.setAttribute('aria-label', 'Back');
      document.body.appendChild(backBtn);
      tap(backBtn, function () { if (backBtn._fn) { sfx.tap(); backBtn._fn(); } });
    }
    backBtn._fn = fn;
    backBtn.style.display = fn ? '' : 'none';
  }

  /* ---------- random helpers ---------- */
  function randInt(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }
  function shuffle(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  }

  /* ---------- page setup ---------- */
  // Stop pinch-zoom so little fingers don't get lost.
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });

  // Offline support: cache the site after the first visit.
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register(ROOT + 'sw.js').catch(function () {});
    });
  }

  return {
    VERSION: VERSION, ROOT: ROOT, COLORS: COLORS,
    load: load, save: save, today: today,
    settings: settings, saveSettings: saveSettings,
    getJSON: getJSON,
    speak: speak, both: both, marathiOn: marathiOn, marathiVoice: marathiVoice, englishVoices: englishVoices, sfx: sfx,
    picture: picture, SHAPE_COLORS: SHAPE_COLORS,
    level: level, setLevel: setLevel, record: record, gameState: gameState, resetProgress: resetProgress,
    el: el, tap: tap, swipe: swipe, hold: hold, wobble: wobble, celebrate: celebrate, notice: notice, setBack: setBack,
    randInt: randInt, pick: pick, shuffle: shuffle
  };
})();
