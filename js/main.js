/* MIRVO — поведение сайта: языки, плавная прокрутка, меню, появление блоков,
   этапы на липучке, колода карточек, FAQ, форма. */
(function () {
  var d = document, root = d.documentElement;
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  var mouse = matchMedia('(hover: hover)').matches;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  root.classList.add('js');

  /* Кэш высоты экрана: на телефоне меняем только при смене ширины */
  var VH = innerHeight, W = innerWidth;
  addEventListener('resize', function () { if (mouse || innerWidth !== W) { W = innerWidth; VH = innerHeight; onScroll(); } });

  /* ---------- Языки ---------- */
  var UK = {};
  $$('[data-i18n]').forEach(function (el) { var k = el.getAttribute('data-i18n'); if (!(k in UK)) UK[k] = el.innerHTML; });
  var lang = 'uk';
  try { lang = localStorage.getItem('mirvo-lang') || 'uk'; } catch (e) {}
  function applyLang(l) {
    lang = l === 'en' ? 'en' : 'uk';
    var EN = window.I18N_EN || {};
    root.lang = lang;
    $$('[data-i18n]').forEach(function (el) {
      var k = el.getAttribute('data-i18n');
      var v = lang === 'en' && EN[k] != null ? EN[k] : UK[k];
      if (v != null && el.innerHTML !== v) {
        el.innerHTML = v;
        if (el.hasAttribute('data-split')) prepSplit(el);
      }
    });
    $$('[data-i18n-aria]').forEach(function (el) {
      var k = el.getAttribute('data-i18n-aria');
      if (el._ariaUk == null) el._ariaUk = el.getAttribute('aria-label');
      el.setAttribute('aria-label', lang === 'en' && EN[k] ? EN[k] : el._ariaUk);
    });
    $$('[data-i18n-alt]').forEach(function (el) {
      var k = el.getAttribute('data-i18n-alt');
      if (el._altUk == null) el._altUk = el.getAttribute('alt');
      el.setAttribute('alt', lang === 'en' && EN[k] ? EN[k] : el._altUk);
    });
    /* заголовок вкладки и описание для поисковиков */
    var desc = $('meta[name="description"]');
    if (UK._title == null) { UK._title = d.title; UK._desc = desc ? desc.content : ''; }
    var mk = d.body.getAttribute('data-meta') || 'meta';
    d.title = lang === 'en' && EN[mk + '.title'] ? EN[mk + '.title'] : UK._title;
    if (desc) desc.content = lang === 'en' && EN[mk + '.desc'] ? EN[mk + '.desc'] : UK._desc;
    $$('.lang button').forEach(function (b) { b.classList.toggle('is-active', b.dataset.lang === lang); });
    $$('[data-select]').forEach(function (s) { s._sync && s._sync(); });
    try { localStorage.setItem('mirvo-lang', lang); } catch (e) {}
    d.dispatchEvent(new CustomEvent('mirvo:lang', { detail: lang }));
  }
  d.addEventListener('click', function (e) {
    var b = e.target.closest('.lang button');
    if (b) applyLang(b.dataset.lang);
  });

  /* ---------- Плавная прокрутка (Lenis) ---------- */
  var lenis = null;
  if (window.Lenis && !reduce) {
    lenis = new window.Lenis({ duration: 1.15, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); } });
    var raf = function (t) { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }
  var hdr = $('.hdr');
  var hdrH = function () { return hdr ? hdr.offsetHeight + 24 : 0; };
  function scrollToEl(target, opts) {
    if (lenis) lenis.scrollTo(target, Object.assign({ offset: typeof target === 'number' ? 0 : -hdrH() }, opts || {}));
    else if (typeof target === 'number') scrollTo({ top: target, behavior: reduce ? 'auto' : 'smooth' });
    else scrollTo({ top: target.getBoundingClientRect().top + scrollY - hdrH(), behavior: reduce ? 'auto' : 'smooth' });
  }
  /* «/сайт/» и «/сайт/index.html» — одна и та же страница */
  var samePage = function (path) { return path.replace(/index\.html$/, '') === location.pathname.replace(/index\.html$/, ''); };
  /* цель ссылки с #: блок страницы; полоса «Послуг» ещё и раскрывается */
  function goHash(hash, opts) {
    var t = hash === '#top' ? 0 : (function () { try { return $(decodeURIComponent(hash)); } catch (err) { return null; } })();
    if (t == null) return false;
    /* полоса: раскрываем и едем туда, где она окажется ПОСЛЕ анимации
       (на телефоне раскрытая полоса выше сжимается и всё сдвигается вверх) */
    if (t && t._open) { var y = t._y(); t._open(); scrollToEl(y - hdrH(), opts); }
    else scrollToEl(t, opts);
    return true;
  }
  d.addEventListener('click', function (e) {
    if (e.defaultPrevented) return;
    var a = e.target.closest('a[href*="#"]');
    if (!a) return;
    var url = new URL(a.href, location.href);
    if (!samePage(url.pathname) || !url.hash) return;
    closeMenu();
    if (goHash(url.hash)) e.preventDefault();
  });
  var top = $('.ftr__top');
  if (top) top.addEventListener('click', function () { scrollToEl(0, { duration: 2 }); });

  /* ---------- Шапка ---------- */
  var lastY = scrollY;
  var scrollFns = [];
  function onScroll() {
    var y = scrollY;
    if (hdr) {
      hdr.classList.toggle('is-scrolled', y > 10);
      var open = $('.dd.is-open') || root.classList.contains('menu-open');
      hdr.classList.toggle('is-hidden', !open && y > lastY && y > 400);
    }
    if (Math.abs(y - lastY) > 2) $$('.dd.is-open').forEach(function (o) { o.classList.remove('is-open'); $('.dd__btn', o).setAttribute('aria-expanded', 'false'); });
    lastY = y;
    scrollFns.forEach(function (f) { f(y); });
  }
  var ticking = false;
  addEventListener('scroll', function () {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () { ticking = false; onScroll(); });
  }, { passive: true });

  /* Выпадающие меню на ПК */
  $$('.dd').forEach(function (dd) {
    var btn = $('.dd__btn', dd), timer;
    var set = function (v) {
      if (v) $$('.dd.is-open').forEach(function (o) { if (o !== dd) { o.classList.remove('is-open'); $('.dd__btn', o).setAttribute('aria-expanded', 'false'); } });
      dd.classList.toggle('is-open', v); btn.setAttribute('aria-expanded', String(v));
    };
    if (mouse) {
      dd.addEventListener('mouseenter', function () { clearTimeout(timer); set(true); });
      dd.addEventListener('mouseleave', function () { timer = setTimeout(function () { set(false); }, 180); });
    }
    btn.addEventListener('click', function () { set(!dd.classList.contains('is-open')); });
    dd.addEventListener('focusout', function (e) { if (!dd.contains(e.relatedTarget)) set(false); });
  });
  d.addEventListener('click', function (e) {
    if (!e.target.closest('.dd')) $$('.dd.is-open').forEach(function (o) { o.classList.remove('is-open'); $('.dd__btn', o).setAttribute('aria-expanded', 'false'); });
  });

  /* Мобильное меню */
  var burger = $('.burger'), mmenu = $('.mmenu');
  function closeMenu() {
    if (!root.classList.contains('menu-open')) return;
    root.classList.remove('menu-open');
    burger.setAttribute('aria-expanded', 'false'); mmenu.setAttribute('aria-hidden', 'true');
    if (lenis) lenis.start();
  }
  if (burger) burger.addEventListener('click', function () {
    if (root.classList.contains('menu-open')) return closeMenu();
    root.classList.add('menu-open');
    burger.setAttribute('aria-expanded', 'true'); mmenu.setAttribute('aria-hidden', 'false');
    hdr.classList.remove('is-hidden');
    if (lenis) lenis.stop();
  });
  d.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    closeMenu();
    $$('.dd.is-open').forEach(function (o) { o.classList.remove('is-open'); });
  });

  /* ---------- Появление блоков ---------- */
  /* Заголовки: каждое слово в «маске»; строки определяем по факту переноса,
     поэтому эффект строк работает на любой ширине экрана */
  function prepSplit(el) {
    var wrap = function (node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = d.createDocumentFragment();
          n.textContent.split(/([ \t\n\r]+)/).forEach(function (part) {
            if (!part) return;
            if (/^[ \t\n\r]+$/.test(part)) { frag.appendChild(d.createTextNode(' ')); return; }
            var w = d.createElement('span'); w.className = 'w';
            var i = d.createElement('span'); i.className = 'wi'; i.textContent = part;
            w.appendChild(i); frag.appendChild(w);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') wrap(n);
      });
    };
    wrap(el);
    lines(el);
  }
  function lines(el) {
    var top = null, li = -1;
    $$('.w', el).forEach(function (w) {
      var t = w.offsetTop;
      if (top === null || t > top + 4) { li++; top = t; }
      w.firstChild.style.setProperty('--i', li);
    });
  }
  $$('[data-split]').forEach(function (el) { prepSplit(el); });
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { $$('[data-split]').forEach(lines); });
  $$('[data-stagger]').forEach(function (el) {
    Array.prototype.forEach.call(el.children, function (c, i) { c.style.setProperty('--i', i); });
  });
  function whenLoaded(el, cb) {
    var imgs = $$('img', el).filter(function (i) { return !i.complete; });
    if (!imgs.length) return cb();
    var n = imgs.length, done = false;
    var fin = function () { if (!done) { done = true; cb(); } };
    imgs.forEach(function (i) {
      i.loading = 'eager';
      var one = function () { if (--n <= 0) fin(); };
      i.addEventListener('load', one, { once: true });
      i.addEventListener('error', one, { once: true });
    });
    setTimeout(fin, 2500);
  }
  var loading = root.classList.contains('is-loading'), queue = [];
  function show(el) {
    if (loading) { queue.push(el); return; }
    whenLoaded(el, function () {
      if (el.hasAttribute('data-split')) lines(el);
      el.classList.add('in');
      if (el.hasAttribute('data-stagger')) setTimeout(function () { el.classList.add('done'); }, 1000 + el.children.length * 200);
      $$('[data-count]', el).forEach(function (c, i) { setTimeout(function () { countUp(c); }, 250 + i * 200); });
      if (el.classList.contains('calc') && window.__calcShown) window.__calcShown();
    });
  }
  var revealEls = $$('[data-reveal], [data-split], [data-stagger], .label');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); show(e.target); } });
    }, { rootMargin: '0px 0px -60px 0px' });
    revealEls.forEach(function (el) {
      /* первый экран показываем сразу после заставки, не дожидаясь прокрутки */
      if (el.closest('.hero')) queue.push(el); else io.observe(el);
    });
  } else {
    loading = false;
    revealEls.forEach(function (el) { show(el); el.classList.add('done'); });
  }

  /* ---------- Счётчики цифр ---------- */
  function countUp(el) {
    if (el._counted) return; el._counted = true;
    var to = +el.dataset.count, suf = el.dataset.suffix || '', t0 = performance.now(), D = 1800;
    if (reduce) { el.textContent = to + suf; return; }
    (function f(now) {
      var k = Math.min(1, (now - t0) / D), e = 1 - Math.pow(2, -10 * k);
      el.textContent = Math.round(to * e) + suf;
      if (k < 1) requestAnimationFrame(f);
    })(t0);
  }
  if (!reduce) $$('[data-count]').forEach(function (el) { el.textContent = '0' + (el.dataset.suffix || ''); });

  /* ---------- Заставка ---------- */
  var preEl = $('.pre');
  function finishLoading() {
    loading = false;
    root.classList.remove('is-loading');
    if (lenis) lenis.start();
    queue.splice(0).forEach(show);
    predecode();
    /* заход по ссылке с # — прокрутка к блоку после заставки */
    if (location.hash && location.hash !== '#top') setTimeout(function () { goHash(location.hash, { duration: 1.6 }); }, 250);
  }
  /* Заранее распаковываем фото по одному в свободное время — иначе первая
     прокрутка дёргается в момент, когда большое фото впервые появляется */
  function predecode() {
    var list = $$('img').filter(function (i) { return i.decode; });
    var idle = window.requestIdleCallback || function (f) { return setTimeout(f, 60); };
    (function next() {
      var im = list.shift(); if (!im) return;
      idle(function () { im.decode().catch(function () {}).then(next); });
    })();
  }
  if (preEl && !reduce) {
    if (lenis) lenis.stop();
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    scrollTo(0, 0);
    var pnum = $('.pre__num', preEl), pbar = $('.pre__bar i', preEl);
    var pt0 = performance.now(), PMIN = 1500, pready = false;
    var fontsP = d.fonts && d.fonts.ready ? d.fonts.ready : Promise.resolve();
    Promise.race([fontsP, new Promise(function (r) { setTimeout(r, 2500); })]).then(function () { pready = true; });
    var leave = function () {
      preEl.classList.add('is-out');
      setTimeout(function () { preEl.classList.add('is-done'); setTimeout(finishLoading, 300); }, 600);
      setTimeout(function () { preEl.classList.add('is-gone'); }, 1900);
    };
    (function step(now) {
      var k = Math.min(1, (now - pt0) / PMIN);
      if (!pready) k = Math.min(k, .9);
      var e = 1 - Math.pow(1 - k, 3);
      pnum.textContent = Math.round(e * 100);
      pbar.style.transform = 'scaleX(' + e + ')';
      if (k < 1 || !pready) requestAnimationFrame(step); else leave();
    })(pt0);
  } else {
    if (preEl) preEl.classList.add('is-gone');
    finishLoading();
  }

  /* ---------- Этапы на весь экран ---------- */
  var st = $('.stages');
  if (st) {
    var bgs = $$('.stages__bg', st), items = $$('.stages__item', st), nums = $$('.stages__nums span', st);
    var cimgs = $$('.stages__card img', st), lis = $$('.stages__list li', st);
    var N = items.length, cur = -1;
    var countEl = $('.stages__count b', st), bar = $('.stages__track i', st);
    var setStep = function (idx) {
      if (idx === cur) return;
      var prev = cur; cur = idx;
      bgs.forEach(function (s, k) {
        /* слои, полностью закрытые двумя верхними, не рисуем */
        s.classList.toggle('is-buried', k < idx - 1);
        var open = k <= idx, was = s.classList.contains('is-open');
        if (open !== was) {
          s.classList.toggle('is-open', open);
          if (prev >= 0) {
            var edge = $('.stages__edge', s);
            edge.classList.remove('is-in', 'is-out'); void edge.offsetWidth;
            edge.classList.add(open ? 'is-in' : 'is-out');
          }
        }
      });
      items.forEach(function (it, k) { it.classList.toggle('is-active', k === idx); it.classList.toggle('is-past', k < idx); });
      nums.forEach(function (n, k) { n.classList.toggle('is-active', k === idx); n.classList.toggle('is-past', k < idx); });
      cimgs.forEach(function (im, k) { im.classList.toggle('is-on', k === idx); });
      lis.forEach(function (li, k) { li.classList.toggle('is-active', k === idx); });
      if (countEl) countEl.textContent = pad(idx + 1);
    };
    var stUpdate = function () {
      var r = st.getBoundingClientRect();
      var total = r.height - VH;
      var p = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0;
      if (bar) bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      setStep(Math.min(N - 1, Math.floor(p * N)));
    };
    lis.forEach(function (li, k) {
      $('button', li).addEventListener('click', function () {
        var top = st.getBoundingClientRect().top + scrollY, total = st.offsetHeight - VH;
        scrollToEl(top + total * (k + .5) / N, { duration: 1.2 });
      });
    });
    scrollFns.push(stUpdate);
    stUpdate();
  }

  /* ---------- «Послуги»: гармошка ---------- */
  $$('[data-acc]').forEach(function (acc) {
    var items = $$('.srv', acc);
    var narrow = function () { return innerWidth <= 860; };
    /* ширина фото и текста = ширина раскрытой полосы (не меняется во время анимации) */
    var size = function () {
      var w = acc.clientWidth;
      if (narrow()) acc.style.setProperty('--iw', w + 'px');
      else {
        var gap = parseFloat(getComputedStyle(acc).columnGap) || 12;
        acc.style.setProperty('--iw', Math.round((w - gap * (items.length - 1)) * 3.6 / (items.length - 1 + 3.6)) + 'px');
      }
    };
    var open = function (it) { items.forEach(function (x) { x.classList.toggle('is-open', x === it); }); };
    items.forEach(function (it) {
      if (mouse) it.addEventListener('mouseenter', function () { if (!narrow()) open(it); });
      it.addEventListener('focus', function () { if (it.matches(':focus-visible')) open(it); });
      it._open = function () { open(it); };
      /* верх полосы после раскрытия: на телефоне все полосы выше будут сжатыми */
      it._y = function () {
        var y = acc.getBoundingClientRect().top + scrollY;
        if (!narrow()) return y;
        var gap = parseFloat(getComputedStyle(acc).rowGap) || 10;
        var shut = Math.min.apply(null, items.map(function (x) { return x.offsetHeight; }));
        return y + items.indexOf(it) * (shut + gap);
      };
      /* нажатие на закрытую полосу раскрывает её; на открытую — калькулятор с этой услугой */
      it.addEventListener('click', function (e) {
        e.preventDefault();
        if (!it.classList.contains('is-open')) return open(it);
        var M = window.MIRVO, calc = $('#calc');
        if (M && M.pickService) M.pickService(it.dataset.srv);
        if (calc) scrollToEl(calc);
      });
    });
    size();
    /* ширина меняется и без resize окна (например, появляется полоса прокрутки после заставки) */
    if (window.ResizeObserver) new ResizeObserver(size).observe(acc); else addEventListener('resize', size);
  });

  /* ---------- Портфолио-карусель ---------- */
  $$('[data-car]').forEach(function (car) {
    var tabs = $$('.car__tab', car), texts = $$('.car__text', car), slides = $$('.car__slide', car);
    var media = $('.car__media', car), tabsBox = $('.car__tabs', car), cnt = $('.car__count b', car), prog = $('.car__progress i', car);
    var N = slides.length, cur = 0, busy = false;
    if (prog) prog.style.transform = 'scaleX(' + (1 / N) + ')';
    var go = function (k, dir) {
      if (k === cur || busy) return;
      busy = true;
      if (dir == null) dir = k > cur ? 1 : -1;
      var from = slides[cur], to = slides[k], clip = $('.car__clip', to), old = cur;
      from.classList.remove('is-active'); from.classList.add('is-under');
      to.classList.remove('is-anim');
      clip.style.clipPath = dir > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)';
      void clip.offsetWidth;
      to.classList.add('is-anim', 'is-active');
      clip.style.clipPath = 'inset(0 0 0 0)';
      texts[old].classList.remove('is-active'); texts[old].classList.add('is-leaving');
      setTimeout(function () { texts[old].classList.remove('is-leaving'); }, 500);
      texts[k].classList.add('is-active');
      tabs.forEach(function (t, i) { t.classList.toggle('is-active', i === k); t.setAttribute('aria-selected', String(i === k)); });
      if (tabsBox && tabsBox.scrollWidth > tabsBox.clientWidth) tabsBox.scrollTo({ left: tabs[k].offsetLeft - 20, behavior: 'smooth' });
      cur = k;
      if (cnt) cnt.textContent = pad(k + 1);
      if (prog) prog.style.transform = 'scaleX(' + ((k + 1) / N) + ')';
      setTimeout(function () {
        from.classList.remove('is-under'); to.classList.remove('is-anim'); clip.style.clipPath = ''; busy = false;
      }, 1150);
    };
    var next = function () { go((cur + 1) % N, 1); };
    var prevS = function () { go((cur - 1 + N) % N, -1); };
    $('.car__next', car).addEventListener('click', next);
    $('.car__prev', car).addEventListener('click', prevS);
    tabs.forEach(function (t, i) { t.addEventListener('click', function () { go(i); }); });
    car.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); prevS(); }
    });
    var sx = null, sy = null;
    media.addEventListener('pointerdown', function (e) { sx = e.clientX; sy = e.clientY; });
    media.addEventListener('pointerup', function (e) {
      if (sx == null) return;
      var dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { if (dx < 0) next(); else prevS(); }
    });
    if (!mouse && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { media.classList.toggle('is-color', es[0].isIntersecting); }, { rootMargin: '-30% 0px -30% 0px' }).observe(media);
    }
  });

  /* ---------- Калькулятор-линейка и прокрутка цифр ---------- */
  function odoSet(el, value, still) {
    var str = String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    var chars = str.split('');
    if (el._len !== chars.length) {
      el.innerHTML = '';
      chars.forEach(function (ch) {
        if (ch === ' ') { var sp = d.createElement('span'); sp.className = 'odo__s'; el.appendChild(sp); return; }
        var dd = d.createElement('span'); dd.className = 'odo__d';
        var strip = d.createElement('span');
        for (var n = 0; n < 10; n++) { var c = d.createElement('span'); c.textContent = n; strip.appendChild(c); }
        dd.appendChild(strip); el.appendChild(dd);
      });
      el._len = chars.length;
      void el.offsetWidth;
    }
    el.setAttribute('aria-label', str);
    if (still) return;
    var strips = $$('.odo__d > span', el), j = 0;
    chars.forEach(function (ch) {
      if (ch === ' ') return;
      strips[j].style.transitionDelay = (j * .05) + 's';
      strips[j].style.transform = 'translateY(' + (-ch * 10) + '%)';
      j++;
    });
  }
  /* Рулетка строителя: лента едет под неподвижной стрелкой, с инерцией,
     и встаёт на целый м². opts.onChange(v, moving) — при каждом новом целом. */
  var LEAD = 2400; /* пустая лента слева от нуля — чтобы она всегда выходила из корпуса */
  function makeTape(el, opts) {
    opts = opts || {};
    var view = $('.tape__view', el), strip = $('.tape__strip', el), ticks = $('.tape__ticks', el);
    var hook = $('.tape__hook', el), ptr = $('.tape__ptr', el), bub = $('.tape__bubble b', el);
    var min = +el.dataset.min, max = +el.dataset.max, val = +el.dataset.value, shown = null;
    var PX = 16, TOP = 0, P = 0, raf = 0, out = !opts.retracted;
    var build = function () {
      PX = parseFloat(getComputedStyle(el).getPropertyValue('--px')) || 16;
      TOP = Math.ceil((max + 40) / 10) * 10;
      var h = '';
      for (var n = 0; n <= TOP; n += 10) h += '<span' + (n % 50 === 0 && n ? ' class="is-red"' : '') + ' style="left:' + n * PX + 'px">' + n + '</span>';
      ticks.innerHTML = h;
      ticks.style.left = LEAD + 'px'; ticks.style.width = TOP * PX + 2 + 'px';
      hook.style.left = LEAD + TOP * PX + 'px';
      strip.style.width = LEAD + TOP * PX + 12 + 'px';
      P = Math.round(view.clientWidth / 2);
      ptr.style.left = view.offsetLeft + P + 'px';
    };
    var xFor = function (v) { return P - LEAD - v * PX; };
    var xIn = function () { return 14 - LEAD - TOP * PX; }; /* лента смотана: крючок у корпуса */
    var paint = function (x) { strip.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)'; };
    var report = function (moving) {
      var r = Math.round(val);
      if (r !== shown) {
        shown = r; el.dataset.value = r; el.setAttribute('aria-valuenow', r); bub.textContent = r;
        if (opts.onChange) opts.onChange(r, moving);
      }
    };
    var draw = function () { paint(xFor(val)); report(true); };
    var stop = function () { cancelAnimationFrame(raf); raf = 0; };
    var clamp = function (v) { return Math.min(max, Math.max(min, v)); };
    /* плавный переезд к значению; fromX — начать с другой позиции ленты (вытягивание) */
    var animTo = function (to, dur, fromX) {
      stop();
      var startV = val, t0 = performance.now(), x0 = fromX;
      var tick = function (now) {
        var k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        val = startV + (to - startV) * e;
        if (x0 != null) { paint(x0 + (xFor(to) - x0) * e); report(true); } else draw();
        if (k < 1) raf = requestAnimationFrame(tick);
        else { raf = 0; val = to; paint(xFor(to)); report(false); if (opts.onSettle) opts.onSettle(to); }
      };
      raf = requestAnimationFrame(tick);
    };
    var api = {
      value: function () { return Math.round(val); },
      set: function (v, instant) {
        v = Math.round(clamp(v));
        if (instant || reduce || !out) {
          stop(); val = v; report(false);
          if (out) paint(xFor(v));
          if (opts.onSettle) opts.onSettle(v);
          return;
        }
        animTo(v, Math.min(1100, 420 + Math.abs(v - val) * 6));
      },
      range: function (a, b, v) {
        stop();
        min = a; max = b; el.dataset.min = a; el.dataset.max = b;
        el.setAttribute('aria-valuemin', a); el.setAttribute('aria-valuemax', b);
        build(); val = clamp(v == null ? val : v); shown = null; report(false);
        if (out) paint(xFor(val)); else paint(xIn());
      },
      /* лента сама вытягивается из корпуса */
      reveal: function () {
        if (out) return; out = true;
        if (reduce) { paint(xFor(val)); report(false); if (opts.onSettle) opts.onSettle(val); return; }
        var t = val; val = max; animTo(t, 1700, xIn());
      }
    };
    /* перетаскивание с инерцией */
    var drag = null;
    el.addEventListener('pointerdown', function (e) {
      if (!out || e.button > 0) return;
      stop();
      drag = { x: e.clientX, y: e.clientY, v: val, moved: false, hist: [[performance.now(), e.clientX]], id: e.pointerId };
    });
    el.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x;
      if (!drag.moved) {
        var dy = Math.abs(e.clientY - drag.y);
        /* вертикальный жест — это прокрутка страницы, а не лента */
        if (dy > 8 && dy > Math.abs(dx)) { drag = null; return; }
        if (Math.abs(dx) < 5) return;
        drag.moved = true; el.classList.add('is-drag');
        try { el.setPointerCapture(e.pointerId); } catch (err) {}
      }
      val = clamp(drag.v - dx / PX); draw();
      drag.hist.push([performance.now(), e.clientX]);
      if (drag.hist.length > 6) drag.hist.shift();
    });
    var end = function (e) {
      if (!drag || (e && e.pointerId != null && e.pointerId !== drag.id)) return;
      var dr = drag; drag = null; el.classList.remove('is-drag');
      if (!dr.moved) {
        /* нажатие по ленте — едем к этому делению */
        if (e && e.type === 'pointerup' && Math.abs(e.clientX - dr.x) < 8 && Math.abs(e.clientY - dr.y) < 8) {
          var r = view.getBoundingClientRect();
          if (e.clientX > r.left && e.clientY > r.top - 30) api.set(val + (e.clientX - r.left - P) / PX);
        }
        return;
      }
      var h = dr.hist, a = h[0], b = h[h.length - 1], dt = b[0] - a[0];
      var vel = dt > 0 && performance.now() - b[0] < 80 ? -(b[1] - a[1]) / dt / PX : 0; /* м² за мс */
      var target = Math.round(clamp(val + vel * 260));
      var dist = Math.abs(target - val);
      var dur = Math.abs(vel) > .002 ? Math.min(1300, Math.max(320, 3 * dist / Math.abs(vel))) : 320;
      animTo(target, dur);
    };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    el.addEventListener('keydown', function (e) {
      var st = e.shiftKey ? 10 : 1, r = Math.round(val);
      if (!out) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); api.set(r + st); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); api.set(r - st); }
      else if (e.key === 'Home') { e.preventDefault(); api.set(min); }
      else if (e.key === 'End') { e.preventDefault(); api.set(max); }
    });
    build();
    if (out) draw(); else { paint(xIn()); report(false); }
    var vw0 = view.clientWidth;
    var rebuild = function () {
      if (view.clientWidth === vw0) return;
      vw0 = view.clientWidth; build();
      if (!raf) paint(out ? xFor(val) : xIn());
    };
    if (window.ResizeObserver) new ResizeObserver(rebuild).observe(view); else addEventListener('resize', rebuild);
    return api;
  }

  /* Рулетка на главной: площадь → суммы в пакетах */
  var tapeEl = $('.packs [data-tape]');
  if (tapeEl) {
    var calcVal = $('.packs .calc__val span'), chips = $$('.packs .calc__chips button'), odos = $$('.packs .odo'), areas = $$('.pack__area');
    var odoShown = false, odoTimer, area = +tapeEl.dataset.value;
    var updOdos = function () { if (odoShown) odos.forEach(function (o) { odoSet(o, +o.dataset.rate * area); }); };
    var onArea = function (v, moving) {
      area = v;
      if (calcVal) calcVal.textContent = v;
      areas.forEach(function (x) { x.textContent = v; });
      chips.forEach(function (c) { c.classList.toggle('is-active', +c.dataset.area === v); });
      clearTimeout(odoTimer); odoTimer = setTimeout(updOdos, moving ? 160 : 0);
    };
    odos.forEach(function (o) { odoSet(o, +o.dataset.rate * area, true); });
    var tape = makeTape(tapeEl, { retracted: !reduce, onChange: onArea, onSettle: function (v) { onArea(v, false); } });
    window.__calcShown = function () {
      if (odoShown) return;
      odoShown = true;
      setTimeout(function () { tape.reveal(); }, 250);
    };
    chips.forEach(function (c) { c.addEventListener('click', function () { tape.set(+c.dataset.area); }); });
  }

  /* Общие инструменты для других скриптов (калькулятор calc.js) */
  window.MIRVO = {
    tape: makeTape, odo: odoSet,
    scrollTo: function (t, o) { scrollToEl(t, o); },
    lang: function () { return lang; },
    lenis: function () { return lenis; }
  };

  /* ---------- Колода карточек ---------- */
  var deck = $('.deck');
  if (deck) {
    var cards = $$('.deck__card', deck), order = cards.map(function (c, i) { return i; }), busy = false;
    var cnt = $('.why__count b');
    var place = function (c, pos) {
      c.style.zIndex = String(cards.length - pos);
      c.style.transform = 'translateY(' + (-30 * pos) + 'px) scale(' + (1 - .05 * pos) + ')';
      c.style.opacity = pos < 4 ? '1' : '0';
    };
    var layout = function () { order.forEach(function (ci, pos) { place(cards[ci], pos); }); if (cnt) cnt.textContent = order[0] + 1; };
    var next = function () {
      if (busy) return; busy = true;
      var topCard = cards[order[0]];
      order = order.slice(1).concat(order[0]);
      order.slice(0, -1).forEach(function (ci, pos) { place(cards[ci], pos); });
      if (cnt) cnt.textContent = order[0] + 1;
      topCard.classList.add('is-fly');
      topCard.style.transform = 'translateX(-180px) rotate(-3deg)';
      topCard.style.opacity = '0';
      setTimeout(function () {
        topCard.classList.remove('is-fly');
        topCard.style.transition = 'none';
        place(topCard, cards.length - 1);
        topCard.style.opacity = '0';
        void topCard.offsetWidth;
        topCard.style.transition = '';
        busy = false;
      }, 620);
    };
    layout();
    deck.addEventListener('click', function (e) { if (e.target.closest('.deck__card')) next(); });
    var nb = $('.why__next'); if (nb) nb.addEventListener('click', next);
  }

  /* ---------- FAQ ---------- */
  $$('.qa__q').forEach(function (q) {
    q.addEventListener('click', function () {
      var item = q.parentNode, open = !item.classList.contains('is-open');
      item.classList.toggle('is-open', open); q.setAttribute('aria-expanded', String(open));
    });
  });

  /* ---------- Свой выпадающий список ---------- */
  $$('[data-select]').forEach(function (sel) {
    var btn = $('.select__btn', sel), opts = $$('li', sel), input = $('input', sel), label = $('span', btn), fi = -1;
    var phKey = label.getAttribute('data-i18n');
    var open = function (v) {
      sel.classList.toggle('is-open', v); btn.setAttribute('aria-expanded', String(v));
      if (v) { fi = Math.max(0, opts.findIndex(function (o) { return o.getAttribute('aria-selected') === 'true'; })); focus(); }
    };
    var focus = function () { opts.forEach(function (o, i) { o.classList.toggle('is-focus', i === fi); }); };
    var pick = function (o) {
      opts.forEach(function (x) { x.setAttribute('aria-selected', String(x === o)); });
      input.value = o.dataset.value;
      sel._sync();
      sel.closest('.field').classList.remove('has-err');
      open(false);
    };
    sel._sync = function () {
      var o = opts.filter(function (x) { return x.getAttribute('aria-selected') === 'true'; })[0];
      if (o) { label.textContent = o.textContent; label.classList.remove('is-ph'); label.removeAttribute('data-i18n'); }
    };
    sel._pick = function (v) { var o = opts.filter(function (x) { return x.dataset.value === v; })[0]; if (o) pick(o); };
    btn.addEventListener('click', function () { open(!sel.classList.contains('is-open')); });
    opts.forEach(function (o) { o.addEventListener('click', function () { pick(o); }); });
    btn.addEventListener('keydown', function (e) {
      var isOpen = sel.classList.contains('is-open');
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!isOpen) return open(true);
        fi = (fi + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length; focus();
      } else if ((e.key === 'Enter' || e.key === ' ') && isOpen) { e.preventDefault(); pick(opts[fi]); }
      else if (e.key === 'Escape') open(false);
    });
    d.addEventListener('click', function (e) { if (!sel.contains(e.target)) open(false); });
    if (phKey) label.setAttribute('data-i18n', phKey);
  });

  /* ---------- Форма заявки ---------- */
  $$('.input--area').forEach(function (t) {
    var grow = function () { t.style.height = 'auto'; t.style.height = t.scrollHeight + 3 + 'px'; };
    t.addEventListener('input', grow);
  });
  $$('.form').forEach(function (f) {
    var err = function (name, bad) { var el = f.elements[name]; if (el) el.closest('.field').classList.toggle('has-err', bad); return bad; };
    f.addEventListener('input', function (e) { var fl = e.target.closest('.field'); if (fl) fl.classList.remove('has-err'); });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = false;
      bad = err('name', f.elements.name.value.trim().length < 2) || bad;
      bad = err('phone', f.elements.phone.value.replace(/\D/g, '').length < 10) || bad;
      if (bad) { var first = $('.has-err .input, .has-err .select__btn', f); if (first) first.focus(); return; }
      f.classList.add('is-sent');
    });
  });
  /* Кнопки пакетов: выбираем ремонт и пишем пакет в комментарий */
  $$('[data-pack]').forEach(function (b) {
    b.addEventListener('click', function () {
      var form = $('#request .form'); if (!form) return;
      var s = $('[data-select]', form); if (s && s._pick) s._pick('remont');
      var msg = form.elements.msg;
      var rl = $('.packs [data-tape]'), area = rl ? rl.dataset.value : '';
      if (msg) { msg.value = (lang === 'en' ? 'Package: ' : 'Пакет: ') + b.closest('.pack').querySelector('.pack__name').textContent + (area ? ', ' + area + (lang === 'en' ? ' m²' : ' м²') : ''); msg.dispatchEvent(new Event('input')); }
      if (area && form.elements.area) form.elements.area.value = area;
      scrollToEl(innerWidth < 1025 ? form : $('#request'));
    });
  });

  applyLang(lang);
  onScroll();
})();
