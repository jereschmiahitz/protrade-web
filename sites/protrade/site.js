// protrade.work: phone menu, Features tabs, monthly / yearly prices, scroll reveals. No libraries.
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

// Site search: the search button in the top bar (and "Search" in the phone menu), plus the filter box on /guides/.
// The index (/search-index.json) is made at build time by scripts/search-index.mjs; nothing leaves the site.
(function () {
  var data = null, loading = null;
  var norm = function (s) { return (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9$]+/g, ' ').trim(); };
  var load = function () {
    if (data) return Promise.resolve(data);
    if (!loading) loading = fetch('/search-index.json').then(function (r) { if (!r.ok) throw r; return r.json(); }).then(function (a) {
      data = a.map(function (e) {
        e.n = { t: ' ' + norm(e.t), d: ' ' + norm((e.d || '') + ' ' + (e.m || '')), h: ' ' + norm(e.h), k: ' ' + norm(e.k), x: ' ' + norm(e.x) };
        return e;
      });
      return data;
    }).catch(function (e) { loading = null; throw e; });
    return loading;
  };
  // A word matches where a word in the text starts with it; "estimates" also finds "estimate".
  var words = function (q) {
    return norm(q).split(' ').filter(Boolean).map(function (w) {
      var alt = w.length > 3 ? w.replace(/(ies)$/, 'y').replace(/(es|s)$/, '') : w;
      return { w: w, alt: alt };
    });
  };
  var has = function (f, x) { return f.indexOf(' ' + x.w) >= 0 || (x.alt !== x.w && f.indexOf(' ' + x.alt) >= 0); };
  var W = { t: 12, d: 5, h: 4, k: 2, x: 1 };
  var score = function (e, ws) {
    var s = 0;
    for (var i = 0; i < ws.length; i++) {
      var got = 0;
      for (var f in W) if (has(e.n[f], ws[i])) got += f === 'x' && e.k === 'Page' ? 0.5 : W[f];   // long pages: their sections say it better
      if (!got) return 0;
      s += got;
    }
    var all = norm(ws.map(function (x) { return x.w; }).join(' '));
    if (e.n.t.indexOf(' ' + all) === 0) s += 10; else if (e.n.t.indexOf(' ' + all) > 0) s += 6;
    return s;
  };
  var find = function (q) {
    var ws = words(q); if (!ws.length) return [];
    return data.map(function (e) { return { e: e, s: score(e, ws) }; }).filter(function (r) { return r.s > 0; })
      .sort(function (a, b) { return b.s - a.s; }).map(function (r) { return r.e; });
  };
  // Text with the searched words marked, built as DOM nodes (never as HTML).
  var marked = function (el, str, ws) {
    var parts = ws.map(function (x) { return x.alt.replace(/[$]/g, '\\$'); }).filter(Boolean);
    if (!parts.length) { el.textContent = str; return el; }
    var re = new RegExp('(^|[^a-z0-9])(' + parts.join('|') + ')', 'gi'), last = 0, m;
    while ((m = re.exec(str))) {
      var at = m.index + m[1].length;
      el.appendChild(document.createTextNode(str.slice(last, at)));
      var b = document.createElement('mark'); b.textContent = str.slice(at, at + m[2].length); el.appendChild(b);
      last = at + m[2].length; if (re.lastIndex === m.index) re.lastIndex++;
    }
    el.appendChild(document.createTextNode(str.slice(last)));
    return el;
  };
  // A short piece of the text around the first matching word.
  var snip = function (e, ws) {
    var src = e.d || '';
    var nd = ' ' + norm(src);
    var inD = ws.some(function (x) { return has(nd, x); });
    if (src && (inD || !e.x)) return src;
    var x = e.x || '', lx = x.toLowerCase(), at = -1;
    ws.forEach(function (w) { var i = lx.indexOf(w.alt); if (i >= 0 && (at < 0 || i < at)) at = i; });
    if (at < 0) return src || x.slice(0, 140);
    var from = Math.max(0, x.lastIndexOf(' ', Math.max(0, at - 50)));
    var out = x.slice(from, from + 160).replace(/\s\S*$/, '');
    return (from > 0 ? '…' : '') + out.trim() + (from + 160 < x.length ? '…' : '');
  };

  // ---- Site search window ----
  var dlg, input, list, status, act = -1, shown = [];
  var SUGGEST = [['/guides/send-an-estimate', 'Send an estimate'], ['/guides/schedule-a-job', 'Schedule a job'], ['/guides/run-a-storm', 'Run a snow storm'], ['/pricing', 'Pricing'], ['/features', 'Features'], ['/guides/', 'Every guide']];
  var build = function () {
    dlg = document.createElement('dialog');
    dlg.className = 'srch';
    dlg.setAttribute('aria-label', 'Search protrade.work');
    dlg.innerHTML = '<div class="srch-box" role="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>' +
      '<input type="search" placeholder="Search guides, features, pricing…" autocomplete="off" spellcheck="false" aria-label="Search protrade.work" aria-controls="srch-list" aria-autocomplete="list">' +
      '<button type="button" class="srch-x">Close</button></div><p class="srch-st" role="status" aria-live="polite"></p><ul class="srch-list" id="srch-list" role="listbox" aria-label="Results"></ul>';
    document.body.appendChild(dlg);
    input = dlg.querySelector('input'); list = dlg.querySelector('ul'); status = dlg.querySelector('.srch-st');
    dlg.querySelector('.srch-x').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); if (e.target.closest('a')) dlg.close(); });
    dlg.addEventListener('close', function () { document.documentElement.classList.remove('srch-open'); });
    var t;
    input.addEventListener('input', function () { clearTimeout(t); t = setTimeout(run, 60); });
    input.addEventListener('keydown', function (e) {
      var n = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (n && shown.length) { e.preventDefault(); setAct((act + n + shown.length) % shown.length); }
      else if (e.key === 'Escape') { e.preventDefault(); dlg.close(); }
      else if (e.key === 'Enter') { var a = list.querySelectorAll('a')[act < 0 ? 0 : act]; if (a) { e.preventDefault(); dlg.close(); location.href = a.href; } }
    });
  };
  var setAct = function (i) {
    var as = list.querySelectorAll('a');
    as.forEach(function (a, j) { a.setAttribute('aria-selected', j === i ? 'true' : 'false'); });
    act = i;
    if (as[i]) { input.setAttribute('aria-activedescendant', as[i].id); as[i].scrollIntoView({ block: 'nearest' }); }
  };
  var item = function (href, title, kind, text, ws, i) {
    var li = document.createElement('li'), a = document.createElement('a');
    a.href = href; a.id = 'srch-r' + i; a.setAttribute('role', 'option');
    var k = document.createElement('small'); k.textContent = kind; a.appendChild(k);
    a.appendChild(marked(document.createElement('b'), title, ws));
    if (text) a.appendChild(marked(document.createElement('span'), text, ws));
    li.appendChild(a); list.appendChild(li);
  };
  var run = function () {
    var q = input.value;
    list.textContent = ''; act = -1; shown = []; input.removeAttribute('aria-activedescendant');
    if (!norm(q)) {
      status.textContent = 'Popular';
      SUGGEST.forEach(function (s, i) { item(s[0], s[1], s[0].indexOf('/guides/') === 0 && s[0] !== '/guides/' ? 'Guide' : 'Page', '', [], i); shown.push(s); });
      return;
    }
    if (!data) { status.textContent = 'Loading…'; load().then(run, function () { status.textContent = "Search isn't working right now. Try the Guides page."; }); return; }
    var ws = words(q), r = find(q);
    shown = r.slice(0, 30);
    status.textContent = r.length ? (r.length === 1 ? '1 result' : r.length + ' results') + (r.length > 30 ? ', showing the best 30' : '') : '';
    shown.forEach(function (e, i) { item(e.u, e.t, e.k, snip(e, ws), ws, i); });
    if (!r.length) {
      var li = document.createElement('li'); li.className = 'srch-none';
      li.innerHTML = '<b>Nothing found.</b> Try another word, browse <a href="/guides/">all guides</a>, or write to <a href="mailto:support@proapps.work">support@proapps.work</a>.';
      list.appendChild(li);
    } else setAct(0);
  };
  var open = function () {
    if (!dlg) build();
    if (dlg.open) { input.focus(); return; }
    document.documentElement.classList.add('srch-open');
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    input.select(); input.focus(); run();
    load().catch(function () {});
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-search]');
    if (b) { e.preventDefault(); var m = document.getElementById('menu'), bg = document.querySelector('.burger'); if (m) m.classList.remove('open'); if (bg) bg.setAttribute('aria-expanded', 'false'); open(); var g = document.getElementById('gq'); if (g && b.closest('.gnone')) { input.value = g.value; run(); } }
  });
  document.addEventListener('keydown', function (e) {
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) || document.activeElement.isContentEditable;
    if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) { e.preventDefault(); open(); }
  });

  // ---- Guides page filter ----
  var gq = document.getElementById('gq');
  if (gq) {
    var sec = document.querySelector('.gsteps'), none = document.getElementById('gnone'), cnt = document.getElementById('gcount');
    var areas = [].slice.call(sec.querySelectorAll('.garea'));
    var deepNote = document.getElementById('gdeep');
    var extra = [].slice.call(sec.querySelectorAll('.gall-h, .gall-p, .gtoc, .gcards'));
    var total = sec.querySelectorAll('.glinks > a').length;
    var filter = function () {
      var q = gq.value, ws = words(q), on = ws.length > 0, n = 0, deep = false;
      var match = function (a, ar, inSteps) {
        var e = inSteps && data && data.find(function (x) { return x.u === a.getAttribute('href'); });
        var g = a.parentNode.previousElementSibling, sub = g && g.tagName === 'H3' ? ' ' + g.textContent : '';
        var f = ' ' + norm(a.textContent + ' ' + ar.querySelector('h2').textContent + sub + (e ? ' ' + e.x : ''));
        return ws.every(function (w) { return has(f, w); });
      };
      extra.forEach(function (el) { el.classList.toggle('gx', on); });
      areas.forEach(function (ar) {
        var any = 0;
        ar.querySelectorAll('.glinks > a').forEach(function (a) { a.classList.toggle('gx', on && !match(a, ar, deep)); });
      });
      // Title, summary and topic first; only when none match, look inside the guides' steps too.
      if (on && !sec.querySelector('.glinks > a:not(.gx)') && data) {
        deep = true;
        areas.forEach(function (ar) { ar.querySelectorAll('.glinks > a').forEach(function (a) { a.classList.toggle('gx', !match(a, ar, true)); }); });
      }
      areas.forEach(function (ar) {
        var any = ar.querySelectorAll('.glinks > a:not(.gx)').length;
        ar.classList.toggle('gx', !any); n += any;
        ar.querySelectorAll('h3').forEach(function (h) {     // a sub-group's heading goes when none of its guides match
          var l = h.nextElementSibling;
          h.classList.toggle('gx', !!(l && l.classList.contains('glinks') && !l.querySelector('a:not(.gx)')));
        });
      });
      deepNote.hidden = !(on && deep && n);
      none.hidden = !on || n > 0;
      cnt.textContent = on ? (n === 1 ? '1 guide' : n + ' guides') : '';
      var u = new URL(location.href);
      if (on) u.searchParams.set('q', q); else u.searchParams.delete('q');
      history.replaceState(history.state, '', u);
    };
    var t2;
    gq.addEventListener('input', function () { clearTimeout(t2); t2 = setTimeout(filter, 40); });
    gq.addEventListener('focus', function () { load().then(function () { if (gq.value) filter(); }, function () {}); }, { once: true });
    var startQ = new URL(location.href).searchParams.get('q');
    if (startQ) { gq.value = startQ; filter(); load().then(filter, function () {}); }
    gq.setAttribute('placeholder', 'Search ' + total + ' guides');
  }
})();
