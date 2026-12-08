/* My Videos: only the videos listed in data/videos.json. No search, no feed. */
(function () {
  'use strict';
  var app = document.getElementById('app');

  if (navigator.onLine === false) {
    K.notice(app, '📶', 'Videos need the internet.', 'Videos need the internet. Ask a grown-up.');
    return;
  }

  K.getJSON('data/videos.json').then(function (d) {
    var list = (d.videos || []).filter(function (v) { return /^[\w-]{11}$/.test(v.id); });
    if (!list.length) {
      K.notice(app, '📺', 'No videos yet.', 'No videos yet. Ask a grown-up to add some!');
      return;
    }
    var grid = K.el('div', 'vgrid');
    list.forEach(function (v) {
      var card = K.el('button', 'btn vcard',
        '<img src="https://i.ytimg.com/vi/' + v.id + '/mqdefault.jpg" alt="">' +
        '<span class="t"></span>');
      card.querySelector('.t').textContent = v.title || '';
      K.tap(card, function () { play(v); });
      grid.appendChild(card);
    });
    app.appendChild(grid);
  }).catch(function () {
    K.notice(app, '📶', 'Videos need the internet.', 'Videos need the internet. Ask a grown-up.');
  });

  function play(v) {
    K.sfx.pop();
    var box = K.el('div', 'player');
    var frame = document.createElement('iframe');
    frame.src = 'https://www.youtube-nocookie.com/embed/' + v.id +
      '?autoplay=1&playsinline=1&rel=0&modestbranding=1&iv_load_policy=3&fs=0';
    frame.setAttribute('allow', 'autoplay; encrypted-media');
    frame.setAttribute('allowfullscreen', '');
    var close = K.el('button', 'close-btn', '✖️');
    close.setAttribute('aria-label', 'Close video');
    K.tap(close, function () {
      frame.src = 'about:blank'; // stops the sound
      box.parentNode.removeChild(box);
      K.sfx.tap();
    });
    box.appendChild(frame);
    box.appendChild(close);
    document.body.appendChild(box);
  }
})();
