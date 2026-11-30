/* Пошук калькуляторів: підказки у хедері на будь-якій сторінці й результати в hero головної.
   Індекс: /search-index-uk.json і /search-index-en.json (будується з карток головної, див. build-search-index.js).
   Усе локально: запит нікуди не надсилається й не зберігається. */
(function () {
  'use strict';
  if (window.__siteSearch) return;
  window.__siteSearch = true;

  var EN = /^\/en(\/|$)/.test(location.pathname);
  var T = EN
    ? { popular: 'Popular', all: 'All results', none: 'No results for', hint: 'Try another word, for example “loan”, “fuel” or “brick”.', found: ' found', foundShort: ' found', open: 'Open', load: 'Loading…', fixed: 'Showing results for' }
    : { popular: 'Популярне', all: 'Усі результати', none: 'Нічого не знайдено за', hint: 'Спробуйте інше слово, наприклад «кредит», «пальне» чи «цегла».', found: 'Знайдено: ', foundShort: ' знайдено', open: 'Перейти', load: 'Завантаження…', fixed: 'Показано результати для' };
  var INDEX_URL = '/search-index-' + (EN ? 'en' : 'uk') + '.json?v=20261130s3';
  var HOME_URL = EN ? '/en/' : '/';

  /* ---------- індекс ---------- */
  var idxPromise = null;
  function norm(s) { return String(s).toLowerCase().replace(/[’ʼ`´]/g, "'").replace(/ґ/g, 'г').replace(/ё/g, 'е'); }
  function words(s) { return s.split(/[^\p{L}\p{N}']+/u).filter(Boolean); }
  function prepare(j) {
    var byUrl = {};
    var items = j.items.map(function (it, n) {
      var tn = norm(it.t), kn = norm(it.k);
      byUrl[it.u] = it;
      return { it: it, n: n, tn: tn, tw: words(tn), kn: kn, kw: words(kn), dn: norm(it.d) };
    });
    var popSet = {};
    (j.pop || []).forEach(function (u) { popSet[u] = true; });
    return { raw: j, items: items, byUrl: byUrl, popSet: popSet };
  }
  function load() {
    if (!idxPromise) {
      idxPromise = fetch(INDEX_URL).then(function (r) { if (!r.ok) throw new Error('index'); return r.json(); }).then(prepare).catch(function (e) { idxPromise = null; throw e; });
    }
    return idxPromise;
  }

  /* ---------- пошук ---------- */
  function variants(t) {
    var v = [t], L = t.length;
    if (L >= 5) v.push(t.slice(0, L - 1));
    if (L >= 6) v.push(t.slice(0, L - 2));
    if (L >= 8) v.push(t.slice(0, L - 3));
    return v;
  }
  function lev1(a, b) {
    if (a === b) return true;
    var la = a.length, lb = b.length;
    if (Math.abs(la - lb) > 1) return false;
    var i = 0;
    while (i < la && i < lb && a[i] === b[i]) i++;
    if (la === lb) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
    if (la > lb) return a.slice(i + 1) === b.slice(i);
    return b.slice(i + 1) === a.slice(i);
  }
  function tokScore(d, tok) {
    var vs = variants(tok), best = 0, vi, i, j;
    for (vi = 0; vi < vs.length; vi++) {
      var v = vs[vi], s = 0;
      for (i = 0; i < d.tw.length; i++) { if (d.tw[i].indexOf(v) === 0) { s = i === 0 ? 12 : 10; break; } }
      if (s < 10 && v.length >= 4 && d.tn.indexOf(v) > -1) s = Math.max(s, 6);
      if (s < 5) { for (j = 0; j < d.kw.length; j++) { if (d.kw[j].indexOf(v) === 0) { s = Math.max(s, 5); break; } } }
      if (s < 3 && v.length >= 4 && d.kn.indexOf(v) > -1) s = Math.max(s, 3);
      if (s < 2 && v.length >= 4 && d.dn.indexOf(v) > -1) s = Math.max(s, 2);
      if (s > 0) { s -= vi; if (s > best) best = s; }
    }
    if (best > 0) return best;
    if (tok.length >= 5) { /* одна помилка в слові */
      var pool = d.tw.concat(d.kw);
      for (var k = 0; k < pool.length; k++) {
        for (var dl = -1; dl <= 1; dl++) {
          var p = pool[k].slice(0, tok.length + dl);
          if (p.length >= 4 && lev1(tok, p)) return 3;
        }
      }
    }
    return 0;
  }
  function run(ix, q) {
    var ws = words(norm(q)), out = [];
    if (!ws.length) return { list: [], ws: ws };
    var full = ws.join(' ');
    ix.items.forEach(function (d) {
      var tot = 0;
      for (var i = 0; i < ws.length; i++) { var s = tokScore(d, ws[i]); if (!s) { tot = -1; break; } tot += s; }
      if (tot > 0) {
        if (d.tn.indexOf(full) === 0) tot += 6; else if (d.tn.indexOf(full) > -1) tot += 3;
        tot -= d.tw.length * 0.05; /* коротша назва вище за довшу при рівному збігу */
        if (ix.popSet[d.it.u]) tot += 0.5; /* популярні калькулятори трохи вище */
        out.push({ d: d, s: tot });
      }
    });
    out.sort(function (a, b) { return b.s - a.s || a.d.n - b.d.n; });
    return { list: out.map(function (x) { return x.d.it; }), ws: ws };
  }
  /* запит у латинській розкладці -> українська (rhtlbn -> кредит) */
  var LAT = { q: 'й', w: 'ц', e: 'у', r: 'к', t: 'е', y: 'н', u: 'г', i: 'ш', o: 'щ', p: 'з', '[': 'х', ']': 'ї', a: 'ф', s: 'і', d: 'в', f: 'а', g: 'п', h: 'р', j: 'о', k: 'л', l: 'д', ';': 'ж', "'": 'є', z: 'я', x: 'ч', c: 'с', v: 'м', b: 'и', n: 'т', m: 'ь', ',': 'б', '.': 'ю' };
  function fixLayout(q) { return q.toLowerCase().replace(/./g, function (c) { return LAT[c] || c; }); }
  function search(ix, q) {
    var r = run(ix, q);
    r.fixed = '';
    if (!r.list.length && !EN && /^[a-z.,;'\[\]\s-]+$/i.test(q)) {
      var q2 = fixLayout(q), r2 = run(ix, q2);
      if (r2.list.length) { r2.fixed = q2; return r2; }
    }
    return r;
  }

  /* ---------- вивід ---------- */
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function hl(text, ws) {
    var low = norm(text);
    if (low.length !== text.length || !ws.length) return esc(text);
    var rng = [];
    ws.forEach(function (w) {
      var vs = variants(w);
      for (var i = 0; i < vs.length; i++) { var p = low.indexOf(vs[i]); if (p > -1) { rng.push([p, p + vs[i].length]); break; } }
    });
    if (!rng.length) return esc(text);
    rng.sort(function (a, b) { return a[0] - b[0]; });
    var m = [rng[0]];
    for (var k = 1; k < rng.length; k++) { var last = m[m.length - 1]; if (rng[k][0] <= last[1]) last[1] = Math.max(last[1], rng[k][1]); else m.push(rng[k]); }
    var o = '', pos = 0;
    m.forEach(function (r) { o += esc(text.slice(pos, r[0])) + '<mark>' + esc(text.slice(r[0], r[1])) + '</mark>'; pos = r[1]; });
    return o + esc(text.slice(pos));
  }
  function svg(ix, key) {
    var inner = ix.raw.icons[key] || '';
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + '</svg>';
  }

  /* ---------- підказки в хедері ---------- */
  function initHeader() {
    var input = document.getElementById('hubSearch'), box = document.getElementById('headerSearchBox');
    if (!input || !box) return;
    var list = document.createElement('div');
    list.className = 'hs-list'; list.id = 'hsList'; list.setAttribute('role', 'listbox'); list.hidden = true;
    box.appendChild(list);
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-controls', 'hsList');
    input.setAttribute('aria-expanded', 'false');
    input.setAttribute('autocomplete', 'off');
    var cnt = document.createElement('span');
    cnt.className = 'hs-count'; cnt.hidden = true;
    box.appendChild(cnt);
    var shown = [], active = -1;

    function setActive(i) {
      active = i;
      var els = list.querySelectorAll('.hs-item');
      for (var k = 0; k < els.length; k++) els[k].classList.toggle('is-active', k === i);
      if (i >= 0 && els[i]) { input.setAttribute('aria-activedescendant', els[i].id); els[i].scrollIntoView({ block: 'nearest' }); }
      else input.removeAttribute('aria-activedescendant');
    }
    function item(ix, it, ws, n) {
      return '<a class="hs-item" role="option" id="hs-o-' + n + '" href="' + esc(it.u) + '"><span class="hs-ico">' + svg(ix, it.i) + '</span><span class="hs-text"><span class="hs-title">' + hl(it.t, ws) + '</span><span class="hs-desc">' + esc(it.d) + '</span></span><span class="hs-tag">' + esc(ix.raw.themes[it.c] || '') + '</span></a>';
    }
    function popular(ix, from) {
      var h = '<div class="hs-group">' + T.popular + '</div>';
      ix.raw.pop.forEach(function (u) { var it = ix.byUrl[u]; if (it) { shown.push(it.u); h += item(ix, it, [], from + shown.length - 1); } });
      return h;
    }
    function render() {
      var q = input.value.trim();
      load().then(function (ix) {
        if (input.value.trim() !== q) return;
        var h = '', total = null;
        shown = [];
        if (!q) {
          h = popular(ix, 0);
        } else {
          var r = search(ix, q); total = r.list.length;
          var top = r.list.slice(0, window.innerWidth <= 900 ? 5 : 7); /* на телефоні список коротший, щоб шапка не закривала сторінку */
          if (r.fixed) h += '<div class="hs-group">' + T.fixed + ' «' + esc(r.fixed) + '»</div>';
          top.forEach(function (it) { shown.push(it.u); h += item(ix, it, r.ws, shown.length - 1); });
          if (r.list.length > top.length) h += '<a class="hs-all" href="' + HOME_URL + '?q=' + encodeURIComponent(r.fixed || q) + '" data-all="1">' + T.all + ' (' + r.list.length + ') →</a>';
          if (!r.list.length) { h = '<div class="hs-empty">' + T.none + ' «' + esc(q) + '». ' + T.hint + '</div>' + popular(ix, 0); }
        }
        list.innerHTML = h;
        list.hidden = false;
        if (q && typeof total === 'number' && total > 0) { cnt.textContent = (EN ? total + T.foundShort : total + T.foundShort); cnt.hidden = false; } else cnt.hidden = true;
        input.setAttribute('aria-expanded', 'true');
        setActive(-1);
      }).catch(function () { list.hidden = true; });
    }
    function goAll(q) {
      var hs = document.getElementById('homeSearch');
      if (hs) { hs.value = q; hs.dispatchEvent(new Event('input')); box.classList.remove('is-open'); window.scrollTo({ top: 0, behavior: 'smooth' }); hs.focus(); }
      else location.href = HOME_URL + '?q=' + encodeURIComponent(q);
    }
    /* коли фокус пішов із поля й зі списку, список ховаємо (на широких екранах поле видиме завжди) */
    box.addEventListener('focusout', function () {
      setTimeout(function () {
        if (!box.contains(document.activeElement)) { list.hidden = true; input.setAttribute('aria-expanded', 'false'); }
      }, 120);
    });
    input.addEventListener('focus', render);
    input.addEventListener('input', render);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (!shown.length) return;
        e.preventDefault();
        var n = shown.length;
        setActive(e.key === 'ArrowDown' ? (active + 1) % n : (active - 1 + n) % n);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        var q = input.value.trim();
        if (active >= 0 && shown[active]) location.href = shown[active];
        else if (q && shown.length) location.href = shown[0];
        else if (q) goAll(q);
      } else if (e.key === 'Escape') {
        box.classList.remove('is-open');
        input.blur();
      }
    });
    list.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[data-all]');
      if (a && document.getElementById('homeSearch')) { e.preventDefault(); goAll(input.value.trim()); }
    });
  }

  /* ---------- результати в hero головної ---------- */
  function initHome() {
    var inp = document.getElementById('homeSearch');
    if (!inp) return;
    var wrap = document.getElementById('homeResults'), grid = document.getElementById('homeResultsGrid'), empty = document.getElementById('homeResultsEmpty'),
      cnt = document.getElementById('homeSearchCount'), clr = document.getElementById('homeSearchClear'), main = document.querySelector('main.container') || document.body;
    var token = 0;
    function card(ix, it, ws) {
      var cat = it.c === 'main' ? 'misc' : it.c;
      return '<article class="hub-card glass" data-cat="' + esc(cat) + '"><div class="hub-card-top"><div class="hub-pill">' + esc(ix.raw.themes[it.c] || '') + '</div><h3>' + hl(it.t, ws) + '</h3><p>' + esc(it.d) + '</p></div><a href="' + esc(it.u) + '" class="btn">' + T.open + '</a></article>';
    }
    function render() {
      var q = inp.value.trim(), my = ++token, has = q.length > 0, was = main.classList.contains('is-searching');
      main.classList.toggle('is-searching', has);
      /* поле стоїть під калькулятором: коли той ховається (або повертається), утримуємо поле на екрані */
      if (has !== was && window.scrollY > 0) { var bx = document.getElementById('homeSearchBox'); if (bx) requestAnimationFrame(function () { bx.scrollIntoView({ block: 'start' }); }); }
      wrap.hidden = !has;
      clr.hidden = !has;
      if (!has) { cnt.textContent = ''; grid.innerHTML = ''; empty.hidden = true; return; }
      load().then(function (ix) {
        if (my !== token) return;
        var r = search(ix, q);
        cnt.textContent = EN ? r.list.length + T.found : T.found + r.list.length;
        var head = r.fixed ? '<p class="home-results__fixed">' + T.fixed + ' «' + esc(r.fixed) + '»</p>' : '';
        grid.innerHTML = r.list.map(function (it) { return card(ix, it, r.ws); }).join('');
        empty.hidden = r.list.length > 0;
        if (!r.list.length) {
          empty.innerHTML = '<p>' + T.none + ' «' + esc(q) + '». ' + T.hint + '</p>';
        }
        var f = wrap.querySelector('.home-results__fixed');
        if (f) f.remove();
        if (head) wrap.insertAdjacentHTML('afterbegin', head);
      }).catch(function () { cnt.textContent = ''; });
    }
    inp.addEventListener('input', render);
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { inp.value = ''; render(); }
      else if (e.key === 'Enter') { var a = grid.querySelector('a.btn'); if (a) location.href = a.getAttribute('href'); }
    });
    clr.addEventListener('click', function () { inp.value = ''; render(); inp.focus(); });
    var q0 = new URLSearchParams(location.search).get('q');
    if (q0) { inp.value = q0; }
    load().catch(function () {});
    render();
  }

  initHome();
  if (document.getElementById('hubSearch')) initHeader();
  else document.addEventListener('headerReady', initHeader, { once: true });
})();
