/* Piano: 8 coloured animal keys. Free play, or pick a song:
   ▶️ plays it, then the next key to tap glows. */
(function () {
  'use strict';
  var KEYS = [
    { id: 'C', f: 261.63, c: '#ff8787', a: '🐱' },
    { id: 'D', f: 293.66, c: '#ffc078', a: '🐶' },
    { id: 'E', f: 329.63, c: '#ffe066', a: '🐥' },
    { id: 'F', f: 349.23, c: '#8ce99a', a: '🐸' },
    { id: 'G', f: 392.00, c: '#63e6be', a: '🐢' },
    { id: 'A', f: 440.00, c: '#74c0fc', a: '🐳' },
    { id: 'B', f: 493.88, c: '#b197fc', a: '🦄' },
    { id: 'c', f: 523.25, c: '#faa2c1', a: '🐷' }
  ];
  var BEAT = 420; // ms per beat when the song plays itself
  var app = document.getElementById('app');
  var keyEls = {}, songBtns = [];
  var song = null, step = 0, listening = false, playId = 0;

  var keys = K.el('div', 'keys');
  KEYS.forEach(function (k) {
    var n = K.el('div', 'key', k.a);
    n.style.background = k.c;
    n.setAttribute('data-id', k.id);
    keyEls[k.id] = n;
    keys.appendChild(n);
  });
  app.appendChild(keys);

  var bar = K.el('div', 'topbar');
  var listenBtn = K.el('button', 'pill', '▶️');
  listenBtn.style.display = 'none';
  K.tap(listenBtn, function () { if (song) playSong(); });
  bar.appendChild(listenBtn);
  document.body.appendChild(bar);

  K.getJSON('data/songs.json').then(function (d) {
    (d.songs || []).forEach(function (s) {
      s.parsed = s.notes.split(/\s+/).map(function (t) {
        return { id: t.charAt(0), len: parseInt(t.slice(1), 10) || 1 };
      });
      var b = K.el('button', 'pill', s.emoji);
      b.setAttribute('aria-label', s.name);
      K.tap(b, function () { choose(s, b); });
      songBtns.push(b);
      bar.appendChild(b);
    });
  }).catch(function () { /* free play still works offline */ });

  /* ----- touch handling: fast and multi-finger ----- */
  function keyAt(x, y) {
    var n = document.elementFromPoint(x, y);
    while (n && n !== keys) {
      if (n.getAttribute && n.getAttribute('data-id')) return n.getAttribute('data-id');
      n = n.parentNode;
    }
    return null;
  }
  keys.addEventListener('touchstart', function (e) {
    e.preventDefault();
    for (var i = 0; i < e.changedTouches.length; i++) {
      var t = e.changedTouches[i];
      var id = keyAt(t.clientX, t.clientY);
      if (id) press(id);
    }
  }, { passive: false });
  keys.addEventListener('mousedown', function (e) {
    var id = keyAt(e.clientX, e.clientY);
    if (id) press(id);
  });

  function keyById(id) {
    for (var i = 0; i < KEYS.length; i++) if (KEYS[i].id === id) return KEYS[i];
    return null;
  }

  function sound(id) {
    var k = keyById(id), n = keyEls[id];
    if (!k) return;
    K.sfx.note(k.f);
    n.classList.add('down');
    setTimeout(function () { n.classList.remove('down'); }, 180);
  }

  function press(id) {
    sound(id);
    if (!song || listening) return;
    if (id === song.parsed[step].id) {
      step++;
      if (step >= song.parsed.length) {
        var name = song.name;
        stopSong();
        setTimeout(function () { K.celebrate('You played ' + name + '!'); }, 400);
      } else {
        glow();
      }
    }
  }

  /* ----- songs ----- */
  function choose(s, btn) {
    if (song === s) { stopSong(); return; }
    song = s;
    step = 0;
    songBtns.forEach(function (b) { b.classList.remove('on'); });
    btn.classList.add('on');
    listenBtn.style.display = '';
    K.speak(s.say || s.name, function () { playSong(); });
  }

  function stopSong() {
    playId++;
    song = null;
    step = 0;
    listening = false;
    songBtns.forEach(function (b) { b.classList.remove('on'); });
    listenBtn.style.display = 'none';
    glow();
  }

  // Play the tune once with the keys lighting up, then let her play along.
  function playSong() {
    if (!song || listening) return;
    var my = ++playId, t = 0;
    listening = true;
    glow();
    song.parsed.forEach(function (note) {
      setTimeout(function () { if (playId === my) sound(note.id); }, t);
      t += note.len * BEAT;
    });
    setTimeout(function () {
      if (playId !== my) return;
      listening = false;
      step = 0;
      K.speak('Your turn! Tap the shiny key.');
      glow();
    }, t + 300);
  }

  function glow() {
    KEYS.forEach(function (k) { keyEls[k.id].classList.remove('next'); });
    if (song && !listening) keyEls[song.parsed[step].id].classList.add('next');
  }
})();
