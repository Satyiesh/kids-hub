/* Grown-ups page: nickname, voice, levels, which tiles show, updates. */
(function () {
  'use strict';
  var s = K.settings();
  function $(id) { return document.getElementById(id); }
  function persist() { K.saveSettings(s); }

  // Nickname
  $('nick').value = s.nickname || '';
  $('nick').addEventListener('input', function () { s.nickname = $('nick').value.trim(); persist(); });

  // Voice (iOS fills the list a moment after load)
  function fillVoices() {
    var sel = $('voice');
    var voices = K.englishVoices();
    while (sel.options.length > 1) sel.remove(1);
    voices.forEach(function (v) {
      var o = document.createElement('option');
      o.value = v.name;
      o.textContent = v.name + ' (' + v.lang + ')';
      if (v.name === s.voiceName) o.selected = true;
      sel.appendChild(o);
    });
  }
  fillVoices();
  setTimeout(fillVoices, 800);
  $('voice').addEventListener('change', function () { s.voiceName = $('voice').value; persist(); });
  K.tap($('testVoice'), function () { K.speak('Hello! A is for apple. Let us count: one, two, three!'); });

  // Marathi (off until the family has checked the words)
  $('marathi').checked = !!s.marathi;
  $('marathi').addEventListener('change', function () { s.marathi = $('marathi').checked; persist(); });

  // Sketch colouring level (levels are listed in games/sketch/game.js, COLOURS)
  $('fillLevel').value = K.level('sketchFill');
  $('fillLevel').addEventListener('change', function () { K.setLevel('sketchFill', parseInt($('fillLevel').value, 10)); });

  // Drawing in Sketch (off = tap-to-fill colouring only)
  $('drawing').checked = !!s.sketchDrawing;
  $('drawing').addEventListener('change', function () { s.sketchDrawing = $('drawing').checked; persist(); });

  // Auto levels
  $('auto').checked = s.autoLevel !== false;
  $('auto').addEventListener('change', function () { s.autoLevel = $('auto').checked; persist(); });

  // Per-game levels and show/hide
  K.getJSON('data/tiles.json').then(function (d) {
    var tiles = d.tiles || [];
    tiles.forEach(function (t) {
      if (t.enabled === false) return;

      var show = K.el('div', 'row', '<div>' + t.emoji + ' ' + t.label + '</div>');
      var box = document.createElement('input');
      box.type = 'checkbox';
      box.checked = !(s.hidden && s.hidden[t.id]);
      box.addEventListener('change', function () {
        s.hidden = s.hidden || {};
        if (box.checked) delete s.hidden[t.id]; else s.hidden[t.id] = true;
        persist();
      });
      show.appendChild(box);
      $('shown').appendChild(show);

      if (!t.levels) return;
      var st = K.gameState(t.id);
      var row = K.el('div', 'row',
        '<div>' + t.emoji + ' ' + t.label +
        '<div class="sub">Played ' + st.played + ', right first time ' + st.correct + '</div></div>');
      var sel = document.createElement('select');
      for (var i = 1; i <= t.levels; i++) {
        var o = document.createElement('option');
        o.value = i;
        o.textContent = 'Level ' + i;
        if (i === st.level) o.selected = true;
        sel.appendChild(o);
      }
      sel.addEventListener('change', function () { K.setLevel(t.id, parseInt(sel.value, 10)); });
      row.appendChild(sel);
      $('levels').appendChild(row);
    });
  }).catch(function () {
    $('levels').textContent = 'Connect to the internet to see game settings.';
  });

  // Updates
  K.tap($('update'), function () {
    var btn = $('update');
    // Clearing the saved copy while offline would leave nothing to show.
    if (navigator.onLine === false) { window.alert('Connect to Wi-Fi first, then try again.'); return; }
    btn.textContent = 'Updating…';
    var done = function () { location.reload(); };
    if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) {
      navigator.serviceWorker.getRegistration().then(function (reg) {
        return reg ? reg.update() : null;
      }).then(function () {
        return window.caches ? caches.keys().then(function (keys) {
          return Promise.all(keys.map(function (k) { return caches.delete(k); }));
        }) : null;
      }).then(done, done);
    } else {
      done();
    }
  });

  K.tap($('reset'), function () {
    if (window.confirm('Reset all progress? Every game goes back to level 1, and her Learn to draw stars are cleared.')) {
      K.resetProgress();
      location.reload();
    }
  });

  // Sketch gallery: only a grown-up can clear it
  function showGallery() {
    var n = K.load('sketchGallery', []).length;
    $('galleryCount').textContent = n + ' of 20 kept on this iPad. When it is full, the oldest makes room for the newest.';
    $('clearGallery').disabled = !n;
  }
  showGallery();
  K.tap($('clearGallery'), function () {
    if (window.confirm('Delete all her saved paintings? This cannot be undone.')) {
      K.save('sketchGallery', []);
      showGallery();
    }
  });

  $('ver').textContent = 'Kids Hub v' + K.VERSION;
})();
