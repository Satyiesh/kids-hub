/* Home screen: tiles from data/tiles.json on two pages (1 = Learn, 2 = Play).
   Opens on Learn; coming straight back from a game returns to that game's page. */
(function () {
  'use strict';
  var BACK_WINDOW_MS = 10 * 60 * 1000; // "straight back" = within 10 minutes
  var s = K.settings();
  var hello = document.getElementById('hello');
  hello.textContent = s.nickname ? 'Hi, ' + s.nickname + '!' : 'Hi!';
  K.tap(hello, function () { K.speak(hello.textContent + ' What shall we play?'); });

  K.hold(document.getElementById('grownup'), 3000, function () {
    location.href = 'grownups/index.html';
  });

  var pager = document.getElementById('pager');
  var track = document.getElementById('track');
  var prev = document.getElementById('prev');
  var next = document.getElementById('next');
  var dots = document.getElementById('dots');
  var page = 0, pageCount = 1;

  K.getJSON('data/tiles.json').then(function (data) {
    render(data.tiles || []);
  }).catch(function () {
    K.notice(pager, '📶', 'Please connect to Wi-Fi once to load the games.');
  });

  // Tiles that were not there when this iPad first opened Kids Hub get a "New!" badge until tapped.
  function newTiles(tiles) {
    var known = K.load('knownTiles', null);
    if (!known) {
      known = {};
      tiles.forEach(function (t) { known[t.id] = true; });
      K.save('knownTiles', known);
    }
    var seen = K.load('seen', {}), out = {};
    tiles.forEach(function (t) { if (!known[t.id] && !seen[t.id]) out[t.id] = true; });
    return out;
  }

  function render(tiles) {
    var hidden = s.hidden || {};
    var isNew = newTiles(tiles);
    var groups = [];
    tiles.forEach(function (t) {
      if (t.enabled === false || hidden[t.id]) return;
      var p = Math.max(1, t.page || 1) - 1;
      (groups[p] = groups[p] || []).push(t);
    });
    groups = groups.filter(function (g) { return g && g.length; });
    pageCount = Math.max(1, groups.length);

    track.innerHTML = '';
    track.style.width = (pageCount * 100) + '%';
    groups.forEach(function (list, p) {
      var box = K.el('div', 'tiles');
      box.style.width = (100 / pageCount) + '%';
      list.forEach(function (t) { box.appendChild(tile(t, p, isNew[t.id])); });
      track.appendChild(box);
    });

    dots.innerHTML = '';
    for (var i = 0; i < pageCount; i++) dots.appendChild(K.el('span'));

    var back = K.load('hubPage', null);
    var start = back && Date.now() - back.t < BACK_WINDOW_MS ? back.page : 0;
    go(Math.min(start, pageCount - 1), false);
  }

  function tile(t, p, fresh) {
    var a = K.el('a', 'tile btn', '<span class="em">' + t.emoji + '</span><span class="label">' + t.label + '</span>');
    a.href = t.path;
    a.style.background = t.color;
    if (fresh) a.appendChild(K.el('span', 'badge-new', 'New!'));
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var seen = K.load('seen', {});
      seen[t.id] = true;
      K.save('seen', seen);
      K.save('hubPage', { page: p, t: Date.now() });
      a.classList.add('go');
      K.sfx.pop();
      K.speak(t.say || t.label);
      setTimeout(function () { location.href = t.path; }, 650);
    });
    return a;
  }

  function go(n, animate) {
    page = Math.max(0, Math.min(pageCount - 1, n));
    var shift = 'translateX(-' + (page * 100 / pageCount) + '%)';
    track.style.webkitTransition = track.style.transition = animate === false ? 'none' : '';
    track.style.webkitTransform = track.style.transform = shift;
    prev.classList.toggle('off', page === 0);
    next.classList.toggle('off', page >= pageCount - 1);
    // The arrow wiggles until she has found the second page a few times.
    next.classList.toggle('hint', K.load('pagerUses', 0) < 5);
    var spans = dots.children;
    for (var i = 0; i < spans.length; i++) spans[i].classList.toggle('on', i === page);
  }

  function turn(dir) {
    var target = page + dir;
    if (target < 0 || target >= pageCount) return;
    if (dir > 0) K.save('pagerUses', K.load('pagerUses', 0) + 1);
    K.sfx.pop();
    K.speak(dir > 0 ? 'More games!' : 'Back!');
    go(target);
  }
  K.tap(next, function () { turn(1); });
  K.tap(prev, function () { turn(-1); });

  // Swipe left / right.
  var x0 = null, y0 = null;
  pager.addEventListener('touchstart', function (e) {
    x0 = e.touches[0].clientX;
    y0 = e.touches[0].clientY;
  });
  pager.addEventListener('touchend', function (e) {
    if (x0 === null) return;
    var t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0;
    x0 = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) turn(dx < 0 ? 1 : -1);
  });
})();
