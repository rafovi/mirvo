/* MIRVO — калькулятор вартості (блок #calc на главной).
   Шаги: услуга → уровень → площадь (рулетка) → доп. работы.
   Цены демонстрационные. Тексты на двух языках прямо здесь. */
(function () {
  var M = window.MIRVO, d = document;
  var quiz = d.querySelector('[data-quiz]');
  if (!quiz || !M) return;
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  var q = function (k) { return $('[data-q="' + k + '"]'); };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var IMG = function (id) { return 'https://images.unsplash.com/photo-' + id + '?w=700&q=72&auto=format&fit=crop'; };
  var fmt = function (n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); };

  /* ---------- Данные (демо) ---------- */
  var DATA = {
    remont: {
      n: ['Ремонт під ключ', 'Turnkey renovation'], img: '1517581177682-a085bb7ffb15',
      alt: ['Майстер на драбині у кімнаті під час ремонту', 'Craftsman on a ladder in a room under renovation'],
      area: [20, 250, 60], chips: [45, 60, 85, 120], areaL: ['Площа квартири', 'Apartment area'],
      levels: [
        ['cosm', 4500, ['Косметичний', 'Cosmetic'], ['Фарбування, підлога, двері — без перепланування', 'Painting, flooring, doors — no layout changes']],
        ['cap', 8500, ['Капітальний', 'Full'], ['Нова електрика, сантехніка, стяжка й плитка', 'New wiring, plumbing, screed and tiles']],
        ['des', 13500, ['Дизайнерський', 'Designer'], ['За дизайн-проєктом: складні рішення й нагляд дизайнера', 'Based on a design project: complex details and supervision']]
      ],
      extras: [
        ['floor', 'm2', 450, ['Тепла підлога', 'Underfloor heating']],
        ['ac', 'fix', 36000, ['Кондиціонери: 3 шт. з трасами', 'Air conditioning: 3 units with piping']],
        ['plan', 'fix', 45000, ['Перепланування з погодженням', 'Layout change with approval']],
        ['noise', 'm2', 600, ['Шумоізоляція стін', 'Wall soundproofing']],
        ['smart', 'fix', 60000, ['Розумний дім: світло й клімат', 'Smart home: lighting and climate']],
        ['trash', 'm2', 120, ['Вивіз будівельного сміття', 'Construction waste removal']],
        ['clean', 'm2', 90, ['Клінінг після ремонту', 'Post-renovation cleaning']]
      ]
    },
    build: {
      n: ['Будівництво будинків', 'House construction'], img: '1785585508871-ba4cf66d6728',
      alt: ['Каркас будинку під час будівництва', 'House frame under construction'],
      area: [60, 400, 150], chips: [100, 150, 200, 250], areaL: ['Площа будинку', 'House area'],
      levels: [
        ['box', 26000, ['Коробка', 'Shell'], ['Фундамент, стіни, перекриття й дах', 'Foundation, walls, floor slabs and roof']],
        ['pre', 34000, ['Під чистове', 'Ready for finishing'], ['Коробка + вікна, фасад, інженерні мережі, стяжка', 'Shell + windows, facade, utilities, screed']],
        ['key', 42000, ['Під ключ', 'Turnkey'], ['Можна заїжджати: оздоблення, сантехніка, світло', 'Move-in ready: finishing, plumbing, lighting']]
      ],
      extras: [
        ['well', 'fix', 180000, ['Свердловина', 'Water well']],
        ['septic', 'fix', 95000, ['Септик', 'Septic tank']],
        ['hp', 'fix', 420000, ['Тепловий насос', 'Heat pump']],
        ['fence', 'fix', 150000, ['Паркан і ворота', 'Fence and gates']],
        ['terrace', 'fix', 160000, ['Тераса', 'Terrace']],
        ['land', 'fix', 120000, ['Благоустрій ділянки', 'Landscaping']]
      ]
    },
    arch: {
      n: ['Архітектурний проєкт', 'Architectural design'], img: '1503387762-592deb58ef4e',
      alt: ['Архітектор креслить план олівцем і лінійкою', 'Architect drawing a plan with a pencil and ruler'],
      area: [60, 400, 150], chips: [100, 150, 200, 300], areaL: ['Площа будинку', 'House area'],
      levels: [
        ['sketch', 650, ['Ескізний проєкт', 'Concept design'], ['Планування, фасади, 3D-модель будинку', 'Floor plans, facades, 3D model of the house']],
        ['work', 1100, ['Робочий проєкт', 'Working drawings'], ['Ескіз + конструктив, інженерні розділи, специфікації', 'Concept + structure, utilities, specifications']],
        ['permit', 1500, ['Проєкт + дозвіл', 'Design + permit'], ['Робочий проєкт і супровід дозвільних документів', 'Working drawings and permit paperwork']]
      ],
      extras: [
        ['geo', 'fix', 18000, ['Геологія ділянки', 'Soil survey']],
        ['topo', 'fix', 12000, ['Топографічна зйомка', 'Topographic survey']],
        ['viz', 'fix', 24000, ['Фотореалістичні візуалізації фасадів', 'Photorealistic facade renders']],
        ['cost', 'm2', 150, ['Кошторисна документація', 'Cost estimate documents']],
        ['site', 'fix', 30000, ['Генплан ділянки', 'Site master plan']]
      ]
    },
    design: {
      n: ['Дизайн-проєкт', 'Interior design'], img: '1664638413302-d1ca29ac885b',
      alt: ['Дизайнер підбирає зразки матеріалів', 'Designer selecting material samples'],
      area: [20, 250, 60], chips: [45, 60, 85, 120], areaL: ['Площа приміщення', 'Floor area'],
      levels: [
        ['plan', 900, ['Планувальне рішення', 'Space planning'], ['Обмірний план, варіанти планування, розстановка меблів', 'Measured plan, layout options, furniture layout']],
        ['full', 1600, ['Повний дизайн-проєкт', 'Full design project'], ['Планування + 3D-візуалізації + креслення для бригади', 'Planning + 3D renders + drawings for the crew']],
        ['sup', 2300, ['Проєкт + авторський нагляд', 'Design + supervision'], ['Повний проєкт і виїзди дизайнера на об’єкт', 'Full project and the designer’s site visits']]
      ],
      extras: [
        ['light', 'm2', 150, ['Світлотехнічний проєкт', 'Lighting design']],
        ['furn', 'fix', 18000, ['Креслення меблів на замовлення', 'Custom furniture drawings']],
        ['pick', 'm2', 300, ['Комплектація меблями й декором', 'Furniture and decor sourcing']],
        ['views', 'fix', 8000, ['Додаткові 3D-ракурси, 10 шт.', 'Extra 3D views, 10 pcs']],
        ['textile', 'fix', 9000, ['Підбір текстилю', 'Textile selection']]
      ]
    }
  };
  var ORDER = ['remont', 'build', 'arch', 'design'];
  var T = {
    next: ['Далі', 'Next'], finish: ['Отримати точний кошторис', 'Get an exact estimate'],
    from: ['від', 'from'], m2: ['м²', 'm²'], uahm2: ['₴/м²', '₴/m²'], cur: ['₴', '₴'],
    none: ['не обрано', 'none selected'], to: ['до', 'to'], items: ['поз.', 'items'],
    sumMsg: ['Розрахунок з калькулятора', 'Calculator estimate'], extras: ['Додатково', 'Extras']
  };

  /* ---------- Состояние ---------- */
  var S = { service: null, level: null, area: 60, extras: {}, step: 0 };
  var L = function () { return M.lang() === 'en' ? 1 : 0; };
  var t = function (k) { return T[k][L()]; };

  var panes = $$('.qpane', quiz), stepLis = $$('.quiz__steps li', quiz);
  var bar = $('.quiz__bar i', quiz), cnt = $('.quiz__count b', quiz);
  var back = $('[data-back]', quiz), next = $('[data-next]', quiz);
  var boxSrv = $('[data-opts="service"]', quiz), boxLvl = $('[data-opts="level"]', quiz), boxEx = $('[data-opts="extras"]', quiz);

  /* ---------- Отрисовка вариантов ---------- */
  function renderServices() {
    var l = L();
    boxSrv.innerHTML = ORDER.map(function (k, i) {
      var s = DATA[k], min = s.levels[0][1];
      return '<label class="qopt qopt--srv' + (S.service === k ? ' is-on' : '') + '" style="--i:' + i + '">' +
        '<input type="radio" name="q-service" value="' + k + '"' + (S.service === k ? ' checked' : '') + '>' +
        '<span class="qopt__img"><img src="' + IMG(s.img) + '" alt="' + s.alt[l] + '" decoding="async"></span>' +
        '<span class="qopt__body"><i class="qopt__num">0' + (i + 1) + '</i><b class="qopt__name">' + s.n[l] + '</b>' +
        '<span class="qopt__price">' + t('from') + ' ' + fmt(min) + ' ' + t('uahm2') + '</span></span><span class="qopt__tick" aria-hidden="true"></span></label>';
    }).join('');
  }
  function renderLevels() {
    var l = L();
    if (!S.service) { boxLvl.innerHTML = ''; return; }
    boxLvl.innerHTML = DATA[S.service].levels.map(function (v, i) {
      return '<label class="qopt qopt--lvl' + (S.level === v[0] ? ' is-on' : '') + '" style="--i:' + i + '">' +
        '<input type="radio" name="q-level" value="' + v[0] + '"' + (S.level === v[0] ? ' checked' : '') + '>' +
        '<i class="qopt__num">0' + (i + 1) + '</i><b class="qopt__name">' + v[2][l] + '</b>' +
        '<span class="qopt__desc">' + v[3][l] + '</span>' +
        '<span class="qopt__rate"><b>' + fmt(v[1]) + '</b> ' + t('uahm2') + '</span><span class="qopt__tick" aria-hidden="true"></span></label>';
    }).join('');
  }
  function exPrice(x) { return x[1] === 'm2' ? '+ ' + fmt(x[2]) + ' ' + t('uahm2') : '+ ' + fmt(x[2]) + ' ' + t('cur'); }
  function exSum(x) { return x[1] === 'm2' ? x[2] * S.area : x[2]; }
  function renderExtras() {
    var l = L();
    if (!S.service) { boxEx.innerHTML = ''; return; }
    boxEx.innerHTML = DATA[S.service].extras.map(function (x, i) {
      var on = !!S.extras[x[0]];
      return '<label class="qcheck' + (on ? ' is-on' : '') + '" style="--i:' + i + '">' +
        '<input type="checkbox" value="' + x[0] + '"' + (on ? ' checked' : '') + '>' +
        '<span class="qcheck__box" aria-hidden="true"></span><span class="qcheck__name">' + x[3][l] + '</span>' +
        '<span class="qcheck__price">' + exPrice(x) + '</span></label>';
    }).join('');
  }
  function renderChips() {
    var box = q('chips'); if (!S.service) return;
    box.innerHTML = DATA[S.service].chips.map(function (a) {
      return '<button type="button" data-area="' + a + '"' + (a === S.area ? ' class="is-active"' : '') + '>' + a + ' <span>' + t('m2') + '</span></button>';
    }).join('');
    q('areaLabel').textContent = DATA[S.service].areaL[L()];
  }

  /* ---------- Рулетка ---------- */
  var tapeEl = $('[data-tape]', quiz), tapeOut = false;
  var tape = M.tape(tapeEl, {
    retracted: !reduce,
    onChange: function (v) { setArea(v); },
    onSettle: function (v) { setArea(v); }
  });
  function setArea(v) {
    S.area = v;
    q('areaVal').textContent = v;
    $$('button', q('chips')).forEach(function (c) { c.classList.toggle('is-active', +c.dataset.area === v); });
    $$('.qcheck', boxEx).forEach(function (lb) {
      var x = DATA[S.service] && DATA[S.service].extras.filter(function (e) { return e[0] === $('input', lb).value; })[0];
      if (x) $('.qcheck__price', lb).textContent = exPrice(x);
    });
    sumSoon();
  }
  q('chips').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) tape.set(+b.dataset.area); });

  /* ---------- Итог ---------- */
  var odoFrom = q('from'), odoTo = q('to'), sumTimer;
  M.odo(odoFrom, 0, true); M.odo(odoTo, 0, true);
  function calc() {
    if (!S.service) return null;
    var s = DATA[S.service];
    var lv = s.levels.filter(function (v) { return v[0] === S.level; })[0];
    var base = lv ? lv[1] * S.area : 0;
    var ex = s.extras.filter(function (x) { return S.extras[x[0]]; });
    var exTotal = ex.reduce(function (a, x) { return a + exSum(x); }, 0);
    var from = Math.round((base + exTotal) / 1000) * 1000;
    var to = Math.round((base * 1.15 + exTotal * 1.1) / 1000) * 1000;
    return { s: s, lv: lv, base: base, ex: ex, exTotal: exTotal, from: from, to: to };
  }
  function sumSoon() { clearTimeout(sumTimer); sumTimer = setTimeout(renderSum, 140); }
  function renderSum() {
    var r = calc(), l = L();
    q('sService').textContent = r ? r.s.n[l] : '—';
    q('sLevel').textContent = r && r.lv ? r.lv[2][l] + ' · ' + fmt(r.lv[1]) + ' ' + t('uahm2') : '—';
    q('sArea').textContent = r ? S.area + ' ' + t('m2') : '—';
    q('sBase').textContent = r && r.lv ? fmt(r.base) + ' ' + t('cur') : '—';
    q('sExtra').textContent = r && r.ex.length ? fmt(r.exTotal) + ' ' + t('cur') + ' · ' + r.ex.length + ' ' + t('items') : (r ? t('none') : '—');
    q('sExtraList').innerHTML = r ? r.ex.map(function (x) { return '<li><span>' + x[3][l] + '</span><b>' + fmt(exSum(x)) + ' ' + t('cur') + '</b></li>'; }).join('') : '';
    var from = r && r.lv ? r.from : 0, to = r && r.lv ? r.to : 0;
    M.odo(odoFrom, from); M.odo(odoTo, to);
    quiz.classList.toggle('has-price', !!(r && r.lv));
  }

  /* ---------- Шаги ---------- */
  function canGo(k) { return k <= 0 || (k === 1 && S.service) || (k >= 2 && S.service && S.level); }
  function go(k, force) {
    if (!force && (!canGo(k) || k === S.step)) return;
    var prev = S.step; S.step = k;
    panes.forEach(function (p, i) {
      p.classList.toggle('is-past', i < k);
      p.classList.toggle('is-active', i === k);
      p.toggleAttribute('inert', i !== k);
    });
    stepLis.forEach(function (li, i) { li.classList.toggle('is-active', i === k); li.classList.toggle('is-done', i !== k && isDone(i)); li.querySelector('button').disabled = !canGo(i); });
    if (bar) bar.style.transform = 'scaleX(' + ((k + 1) / panes.length) + ')';
    if (cnt) cnt.textContent = '0' + (k + 1);
    back.disabled = k === 0;
    q('nextLabel').textContent = k === panes.length - 1 ? t('finish') : t('next');
    updNext();
    if (k === 2 && !tapeOut) { tapeOut = true; setTimeout(function () { tape.reveal(); }, 350); }
    /* на телефоне — к началу калькулятора */
    if (prev !== k && innerWidth <= 1024) {
      var top = quiz.getBoundingClientRect().top;
      if (top < 0 || top > innerHeight * .5) M.scrollTo(quiz, { duration: .9 });
    }
  }
  function isDone(i) { return i === 0 ? !!S.service : i === 1 ? !!S.level : i === 2 ? !!S.level && tapeOut : false; }
  function stepState() { stepLis.forEach(function (li, i) { li.classList.toggle('is-done', i !== S.step && isDone(i)); li.querySelector('button').disabled = !canGo(i); }); }
  function updNext() { next.disabled = !canGo(S.step + 1) && S.step < panes.length - 1; }

  boxSrv.addEventListener('change', function (e) {
    var k = e.target.value;
    if (S.service !== k) {
      S.service = k; S.level = null; S.extras = {};
      var a = DATA[k].area;
      tape.range(a[0], a[1], a[2]); S.area = a[2];
      renderLevels(); renderExtras(); renderChips(); setArea(a[2]);
    }
    $$('.qopt', boxSrv).forEach(function (o) { o.classList.toggle('is-on', $('input', o).checked); });
    renderSum(); updNext(); stepState();
    setTimeout(function () { go(1); }, reduce ? 0 : 380);
  });
  boxLvl.addEventListener('change', function (e) {
    S.level = e.target.value;
    $$('.qopt', boxLvl).forEach(function (o) { o.classList.toggle('is-on', $('input', o).checked); });
    renderSum(); updNext(); stepState();
    setTimeout(function () { go(2); }, reduce ? 0 : 380);
  });
  boxEx.addEventListener('change', function (e) {
    var k = e.target.value;
    if (e.target.checked) S.extras[k] = 1; else delete S.extras[k];
    e.target.closest('.qcheck').classList.toggle('is-on', e.target.checked);
    renderSum();
  });
  next.addEventListener('click', function () { if (S.step < panes.length - 1) go(S.step + 1); else openForm(); });
  back.addEventListener('click', function () { if (S.step > 0) go(S.step - 1); });
  stepLis.forEach(function (li, i) { $('button', li).addEventListener('click', function () { go(i); }); });

  /* ---------- Окно с формой ---------- */
  var modal = $('.qmodal'), lastFocus = null;
  function summaryText() {
    var r = calc(), l = L();
    if (!r || !r.lv) return t('sumMsg') + ': —';
    var s = t('sumMsg') + ': ' + r.s.n[l] + ', ' + r.lv[2][l] + ', ' + S.area + ' ' + t('m2') +
      '. ' + t('from') + ' ' + fmt(r.from) + ' — ' + fmt(r.to) + ' ₴';
    if (r.ex.length) s += '. ' + t('extras') + ': ' + r.ex.map(function (x) { return x[3][l]; }).join(', ');
    return s;
  }
  function openForm() {
    lastFocus = d.activeElement;
    var txt = summaryText();
    var r = calc();
    q('mSum').textContent = r && r.lv ? r.s.n[L()] + ' · ' + t('from') + ' ' + fmt(r.from) + ' ' + T.to[L()] + ' ' + fmt(r.to) + ' ₴' : '';
    var msg = modal.querySelector('[name="msg"]');
    if (msg && !msg.value) { msg.value = txt; msg.dispatchEvent(new Event('input')); }
    modal.classList.add('is-open'); modal.setAttribute('aria-hidden', 'false');
    d.documentElement.classList.add('modal-open');
    var ln = M.lenis(); if (ln) ln.stop();
    setTimeout(function () { var f = modal.querySelector('[name="name"]'); if (f) f.focus({ preventScroll: true }); }, 450);
  }
  function closeForm() {
    if (!modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open'); modal.setAttribute('aria-hidden', 'true');
    d.documentElement.classList.remove('modal-open');
    var ln = M.lenis(); if (ln) ln.start();
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  }
  $$('[data-open-form]').forEach(function (b) { b.addEventListener('click', openForm); });
  $$('[data-close]', modal).forEach(function (b) { b.addEventListener('click', closeForm); });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeForm(); });

  /* ---------- Язык ---------- */
  function renderAll() {
    renderServices(); renderLevels(); renderExtras(); renderChips(); renderSum();
    q('nextLabel').textContent = S.step === panes.length - 1 ? t('finish') : t('next');
  }
  d.addEventListener('mirvo:lang', renderAll);

  renderAll();
  go(0, true);
  /* выбор услуги снаружи (полоса «Послуг» на главной) */
  M.pickService = function (k) {
    if (!DATA[k]) return;
    var inp = $('input[value="' + k + '"]', boxSrv);
    if (inp) { inp.checked = true; inp.dispatchEvent(new Event('change', { bubbles: true })); }
  };
  /* ссылка вида ?s=build сразу выбирает услугу */
  M.pickService(new URLSearchParams(location.search).get('s'));
})();
