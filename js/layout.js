/* MIRVO — общая шапка, мобильное меню и футер для всех страниц.
   Тексты здесь украинские; английские — в i18n.js (ключи data-i18n). */
(function () {
  var PHONE = '+380 00 000 00 00', TEL = '+380000000000';
  /* Сайт одностраничный: все пункты ведут к блокам главной.
     #s-… — полоса «Послуг» (main.js раскрывает её после прокрутки) */
  var MENU = [
    ['#s-remont', 'm.remont', 'Ремонт під ключ', 'від 8 500 ₴/м²'],
    ['#s-build', 'm.build', 'Будівництво будинків', 'від 26 000 ₴/м²'],
    ['#s-arch', 'm.arch', 'Архітектурний проєкт', 'від 650 ₴/м²'],
    ['#s-design', 'm.design', 'Дизайн-проєкт', 'від 900 ₴/м²'],
    ['#calc', 'm.calc', 'Калькулятор вартості', '']
  ];
  var EXTRA = [
    ['#works', 'x.portfolio', 'Портфоліо'],
    ['#why', 'x.about', 'Про нас'],
    ['#request', 'x.contacts', 'Контакти']
  ];
  var cur = function () { return ''; };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var chev = '<svg width="10" height="6" viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
  var arrow = '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 12L12 2M4.5 2H12v7.5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';

  var menuLinks = MENU.map(function (m, i) {
    return '<a class="dd__link' + (m[1] === 'm.calc' ? ' dd__link--calc' : '') + '" href="' + m[0] + '"' + cur(m[0]) + ' style="--i:' + i + '">' +
      '<i>' + pad(i + 1) + '</i><b data-i18n="' + m[1] + '">' + m[2] + '</b>' +
      (m[3] ? '<small data-i18n="' + m[1] + 'P">' + m[3] + '</small>' : '<small class="dd__go">' + arrow + '</small>') + '</a>';
  }).join('');
  var extraLinks = EXTRA.map(function (m, i) {
    return '<a class="dd__link" href="' + m[0] + '"' + cur(m[0]) + ' style="--i:' + i + '"><i>' + pad(i + 1) + '</i><b data-i18n="' + m[1] + '">' + m[2] + '</b></a>';
  }).join('');

  var header =
    '<header class="hdr">' +
      '<div class="hdr__in wrap">' +
        '<a class="logo" href="#top" aria-label="MIRVO">MIRVO<span class="logo__sq"></span></a>' +
        '<nav class="hdr__nav" aria-label="Main">' +
          '<div class="dd"><button class="dd__btn" type="button" aria-expanded="false"><span data-i18n="nav.menu">Меню</span>' + chev + '</button>' +
            '<div class="dd__panel"><p class="dd__title" data-i18n="nav.services">Послуги</p>' + menuLinks + '</div></div>' +
          '<div class="dd"><button class="dd__btn" type="button" aria-expanded="false"><span data-i18n="nav.extra">Додатково</span>' + chev + '</button>' +
            '<div class="dd__panel dd__panel--sm"><p class="dd__title" data-i18n="nav.company">Компанія</p>' + extraLinks + '</div></div>' +
        '</nav>' +
        '<div class="hdr__right">' +
          '<a class="hdr__tel" href="tel:' + TEL + '">' + PHONE + '</a>' +
          '<div class="lang" role="group" aria-label="Language"><button type="button" data-lang="uk">UA</button><button type="button" data-lang="en">EN</button></div>' +
          '<a class="btn btn--accent btn--sm hdr__cta" href="#calc"><span data-i18n="cta.calc">Розрахувати вартість</span></a>' +
          '<button class="burger" type="button" aria-label="Menu" aria-expanded="false"><span></span><span></span></button>' +
        '</div>' +
      '</div>' +
    '</header>' +
    '<div class="mmenu" aria-hidden="true">' +
      '<div class="mmenu__in wrap">' +
        '<div class="mmenu__group"><p class="mmenu__title" data-i18n="nav.menu">Меню</p>' +
          MENU.map(function (m, i) { return '<a href="' + m[0] + '"' + cur(m[0]) + ' style="--i:' + i + '"><span><i>' + pad(i + 1) + '</i><b data-i18n="' + m[1] + '">' + m[2] + '</b></span></a>'; }).join('') +
        '</div>' +
        '<div class="mmenu__group mmenu__group--sm"><p class="mmenu__title" data-i18n="nav.extra">Додатково</p>' +
          EXTRA.map(function (m, i) { return '<a href="' + m[0] + '"' + cur(m[0]) + ' style="--i:' + (i + 5) + '"><span><b data-i18n="' + m[1] + '">' + m[2] + '</b></span></a>'; }).join('') +
        '</div>' +
        '<div class="mmenu__foot">' +
          '<a class="mmenu__tel" href="tel:' + TEL + '">' + PHONE + '</a>' +
          '<div class="lang" role="group" aria-label="Language"><button type="button" data-lang="uk">UA</button><button type="button" data-lang="en">EN</button></div>' +
        '</div>' +
      '</div>' +
    '</div>';

  var footer =
    '<footer class="ftr">' +
      '<div class="ftr__bg" aria-hidden="true"><img src="https://images.unsplash.com/photo-1757524492552-d47a66a2b63e?w=1800&q=72&auto=format&fit=crop" alt="" decoding="async"><span class="ftr__shade"></span></div>' +
      '<div class="ftr__cta wrap">' +
        '<p class="label label--light" data-reveal><span data-i18n="ftr.label">Перший крок</span></p>' +
        '<h2 class="h2 ftr__title" data-split data-i18n="ftr.title">Почнемо<br class="d"> з <em>безкоштовного</em> заміру</h2>' +
        '<div class="ftr__btns" data-reveal><a class="btn btn--accent" href="#request"><span data-i18n="cta.measure">Замовити замір</span></a>' +
        '<a class="btn btn--light" href="#calc"><span data-i18n="cta.calc">Розрахувати вартість</span></a></div>' +
      '</div>' +
      '<div class="ftr__grid wrap">' +
        '<div class="ftr__col"><p class="ftr__h" data-i18n="nav.menu">Меню</p>' + MENU.map(function (m) { return '<a href="' + m[0] + '" data-i18n="' + m[1] + '">' + m[2] + '</a>'; }).join('') + '</div>' +
        '<div class="ftr__col"><p class="ftr__h" data-i18n="nav.extra">Додатково</p>' + EXTRA.map(function (m) { return '<a href="' + m[0] + '" data-i18n="' + m[1] + '">' + m[2] + '</a>'; }).join('') + '</div>' +
        '<div class="ftr__col"><p class="ftr__h" data-i18n="ftr.kyiv">Київ</p><p data-i18n="ftr.kyivAddr">вул. Велика Васильківська, 72<br>Пн–Сб, 9:00–19:00</p>' +
          '<p class="ftr__h ftr__h--gap" data-i18n="ftr.lviv">Львів</p><p data-i18n="ftr.lvivAddr">вул. Городоцька, 120<br>Пн–Пт, 9:00–18:00</p></div>' +
        '<div class="ftr__col"><p class="ftr__h" data-i18n="ftr.contact">Зв’язок</p><a class="ftr__tel" href="tel:' + TEL + '">' + PHONE + '</a>' +
          '<a href="mailto:hello@mirvo.demo">hello@mirvo.demo</a>' +
          '<button class="ftr__top" type="button"><span data-i18n="ftr.top">Нагору</span><svg width="12" height="14" viewBox="0 0 12 14" aria-hidden="true"><path d="M6 13V1M1 6l5-5 5 5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></button></div>' +
      '</div>' +
      '<div class="ftr__plate">' +
      '<div class="ftr__word wrap" aria-hidden="true">MIRVO</div>' +
      '<div class="ftr__bottom wrap"><span>© 2026 MIRVO</span><span data-i18n="ftr.demo">Концепт-сайт для портфоліо. Компанія, ціни й контакти — демонстраційні.</span></div>' +
      '</div>' +
    '</footer>';

  var h = document.getElementById('site-header');
  if (h) h.outerHTML = header;
  var f = document.getElementById('site-footer');
  if (f) f.outerHTML = footer;
})();
