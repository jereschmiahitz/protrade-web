// {{NAME}} website: phone menu, Features tabs, scroll reveals (copied from protrade.work). No libraries.
(function () {
  // Phone menu
  var burger = document.querySelector('.burger'), menu = document.getElementById('menu');
  if (burger && menu) {
    var set = function (open) { burger.setAttribute('aria-expanded', open); menu.classList.toggle('open', open); };
    burger.addEventListener('click', function () { set(burger.getAttribute('aria-expanded') !== 'true'); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) set(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
  }

  // Features tabs (arrow keys move between them, like any tab list)
  var tabs = [].slice.call(document.querySelectorAll('[role=tab]'));
  var pick = function (t, focus) {
    tabs.forEach(function (x) {
      var on = x === t;
      x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1;
      document.getElementById(x.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) t.focus();
    if (t.scrollIntoView && t.parentNode.scrollWidth > t.parentNode.clientWidth) t.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  };
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { pick(t); });
    t.addEventListener('keydown', function (e) {
      var n = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (e.key === 'Home') n = -i; if (e.key === 'End') n = tabs.length - 1 - i;
      if (n === undefined) return; e.preventDefault();
      pick(tabs[(i + n + tabs.length) % tabs.length], true);
    });
  });

  // Monthly / yearly
  var per = [].slice.call(document.querySelectorAll('.period button'));
  per.forEach(function (b) {
    b.addEventListener('click', function () {
      var k = b.getAttribute('data-per');
      per.forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      [].forEach.call(document.querySelectorAll('.amt[data-mo]'), function (a) {
        a.querySelector('b').textContent = a.getAttribute('data-' + k);
        var s = a.querySelector('span'); s.textContent = s.getAttribute('data-' + k);
        a.classList.remove('flip'); void a.offsetWidth; a.classList.add('flip');
      });
    });
  });

  // Scroll reveals: things below the first screen fade and slide up as they come into view.
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!still && 'IntersectionObserver' in window) {
    var sel = '.row, .feat, .grid > .card, .tgrid > .trade, .plans > .plan, .gstep, .gcards > a, .addons > *, .cmp-wrap, .faq, .cta, .tgroup h2, section h2, .trades, .gtip, .tother .card';
    var vh = window.innerHeight;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -6% 0px' });
    [].forEach.call(document.querySelectorAll(sel), function (el) {
      if (el.closest('.rv') || el.getBoundingClientRect().top < vh) return;
      var sibs = [].filter.call(el.parentNode.children, function (x) { return x.matches(sel); });
      var i = sibs.indexOf(el) % 3;
      if (i > 0) el.style.setProperty('--rv-d', (i * 0.06) + 's');
      el.classList.add('rv'); io.observe(el);
    });
  }

  // Pricing compare table on phones: pick one plan at a time.
  var cw = document.querySelector('.cmp-wrap');
  if (cw) {
    var heads = cw.querySelectorAll('thead th');
    var pick = document.createElement('div');
    pick.className = 'cmp-pick';
    pick.setAttribute('role', 'group');
    pick.setAttribute('aria-label', 'Show plan');
    var showCol = function (c) {
      cw.querySelectorAll('tr').forEach(function (tr) {
        Array.prototype.forEach.call(tr.children, function (cell, i) { cell.classList.toggle('sel', i === c); });
      });
      pick.querySelectorAll('button').forEach(function (b, i) { b.setAttribute('aria-pressed', i + 1 === c ? 'true' : 'false'); });
    };
    for (var h = 1; h < heads.length; h++) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = heads[h].textContent;
      b.addEventListener('click', (function (c) { return function () { showCol(c); }; })(h));
      pick.appendChild(b);
    }
    cw.parentNode.insertBefore(pick, cw);
    cw.classList.add('one');
    var popI = Array.prototype.indexOf.call(heads, cw.querySelector('thead .pop'));
    showCol(popI > 0 ? popI : 1);
  }
})();
