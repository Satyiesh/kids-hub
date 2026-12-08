/*
 * Kids Hub - shared helpers used by every page.
 * Written in plain ES5 on purpose: the target device is an iPad mini 3
 * (iOS 12 Safari), which has no Pointer Events, no optional chaining, etc.
 */
var K = (function () {
  'use strict';

  var VERSION = '1.0.0';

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

  var DEFAULTS = { nickname: '', voiceName: '', autoLevel: true, hidden: {} };
  function settings() {
    var s = load('settings', {}), out = {};
    for (var k in DEFAULTS) {
      if (DEFAULTS.hasOwnProperty(k)) {
        out[k] = s.hasOwnProperty(k) ? s[k] : JSON.parse(JSON.stringify(DEFAULTS[k]));
      }
    }
    return out;
  }
  function saveSettings(s) { save('settings', s); voice = null; }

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
    speechSynthesis.onvoiceschanged = function () { voice = null; };
  }
  function englishVoices() {
    if (!window.speechSynthesis) return [];
    return (speechSynthesis.getVoices() || []).filter(function (v) {
      return (v.lang || '').toLowerCase().indexOf('en') === 0;
    });
  }

  function speak(text, onend) {
    var done = false;
    function finish() { if (!done) { done = true; if (onend) onend(); } }
    var synth = window.speechSynthesis;
    if (!synth || !text) { setTimeout(finish, 0); return; }
    try {
      synth.cancel();
      var u = new SpeechSynthesisUtterance(String(text));
      var v = chooseVoice();
      if (v) { u.voice = v; u.lang = v.lang; } else { u.lang = 'en-IN'; }
      u.rate = 0.9;
      u.pitch = 1.1;
      u.onend = finish;
      u.onerror = finish;
      synth.speak(u);
      // Safety net: iOS sometimes never fires onend.
      setTimeout(finish, 900 + String(text).length * 110);
    } catch (e) { finish(); }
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
  function resetProgress() { save('progress', {}); }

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
    speak: speak, englishVoices: englishVoices, sfx: sfx,
    level: level, setLevel: setLevel, record: record, gameState: gameState, resetProgress: resetProgress,
    el: el, tap: tap, hold: hold, wobble: wobble, celebrate: celebrate, notice: notice, setBack: setBack,
    randInt: randInt, pick: pick, shuffle: shuffle
  };
})();
