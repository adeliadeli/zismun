/* =====================================================================
   ZIS MUN — логика сайта: язык, отсчёты, регистрация, карточки.
   Тексты берём из js/i18n.js, даты и ссылки из js/data.js.
   ===================================================================== */
(function () {
  'use strict';

  var D = window.ZISMUN_DATA;
  var I = window.ZISMUN_I18N;
  var LANGS = ['ru', 'kz', 'en'];
  var DEFAULT_LANG = 'ru';
  var STORE_KEY = 'zismun-lang';
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Текущее время ----------
     Для проверки можно открыть сайт со ссылкой вида  ?now=2026-12-21T10:00:00+05:00
     — часы страницы «перескочат» на это время (и пойдут дальше). Видно только вам. */
  var clockShift = 0;
  (function () {
    try {
      var p = new URLSearchParams(location.search).get('now');
      if (p) {
        var t = Date.parse(p);
        if (!isNaN(t)) clockShift = t - Date.now();
      }
    } catch (e) { /* ничего */ }
  })();
  function now() { return Date.now() + clockShift; }

  /* ---------- Язык ---------- */
  var lang = DEFAULT_LANG;

  function normLang(v) {
    if (!v) return null;
    v = String(v).toLowerCase();
    if (v === 'kk' || v === 'kz' || v === 'kaz') return 'kz';
    return LANGS.indexOf(v) >= 0 ? v : null;
  }
  function detectLang() {
    var fromUrl = null;
    try { fromUrl = normLang(new URLSearchParams(location.search).get('lang')); } catch (e) { /* ничего */ }
    if (fromUrl) return fromUrl;
    try { var saved = normLang(localStorage.getItem(STORE_KEY)); if (saved) return saved; } catch (e) { /* ничего */ }
    return DEFAULT_LANG;
  }
  function saveLang(l) {
    try { localStorage.setItem(STORE_KEY, l); } catch (e) { /* ничего */ }
    try {
      var u = new URL(location.href);
      u.searchParams.set('lang', l);
      history.replaceState(null, '', u.pathname + u.search + u.hash);
    } catch (e) { /* ничего */ }
  }

  function dict(l) { return I[l || lang]; }
  function raw(key, l) {
    var d = dict(l);
    if (d && key in d) return d[key];
    if (I[DEFAULT_LANG] && key in I[DEFAULT_LANG]) {
      if (window.console) console.warn('[i18n] нет перевода «' + key + '» для ' + (l || lang));
      return I[DEFAULT_LANG][key];
    }
    if (window.console) console.warn('[i18n] нет ключа «' + key + '»');
    return key;
  }
  function fill(str, vars) {
    return String(str).replace(/\{(\w+)\}/g, function (m, k) {
      return vars && k in vars ? vars[k] : m;
    });
  }
  function t(key, vars) { return fill(raw(key), vars); }

  function plural(forms, n) {
    if (!Array.isArray(forms)) return String(forms);
    if (lang === 'ru') {
      var a = Math.abs(n) % 100, b = a % 10, i = 2;
      if (a > 10 && a < 20) i = 2;
      else if (b > 1 && b < 5) i = 1;
      else if (b === 1) i = 0;
      return forms[i];
    }
    if (lang === 'en') return forms[n === 1 ? 0 : 1] || forms[0];
    return forms[0];
  }

  /* ---------- Даты ---------- */
  function ymd(s) {
    var p = s.split('-');
    return { y: +p[0], m: +p[1], d: +p[2] };
  }
  function monthWord(m) { return raw('date.months')[m - 1]; }
  function monthDat(m) {
    var d = dict();
    return (d['date.monthsDat'] || d['date.months'])[m - 1];
  }
  function vars(o) {
    return { d: o.d, m: monthWord(o.m), md: monthDat(o.m), y: o.y };
  }
  function dateFull(s) { return t('date.full', vars(ymd(s))); }
  function dateDmUntil(s) {
    var o = ymd(s), v = vars(o);
    return t('date.dmUntil', v);
  }
  function dateUntilFull(s) { return t('date.untilFull', vars(ymd(s))); }
  function dateRange(a, b) {
    var x = ymd(a), y = ymd(b);
    if (x.y === y.y && x.m === y.m) {
      return t('date.range', { d1: x.d, d2: y.d, m: monthWord(x.m), y: x.y });
    }
    return dateFull(a) + ' – ' + dateFull(b);
  }
  function deadlineMs(day) { return Date.parse(day + 'T' + D.deadlineTime + D.utcOffset); }
  function money(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ' + D.fees.currency;
  }

  /* ---------- Мелкие помощники для DOM ---------- */
  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'text') el.textContent = v;
      else el.setAttribute(k, v === true ? '' : v);
    });
    (kids || []).forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return el;
  }
  function icon(id) {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'icon');
    svg.setAttribute('aria-hidden', 'true');
    var use = document.createElementNS(ns, 'use');
    use.setAttribute('href', '#' + id);
    svg.appendChild(use);
    return svg;
  }
  function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ---------- Отсчёт ---------- */
  function split(ms) {
    var s = Math.max(0, Math.floor(ms / 1000));
    return {
      d: Math.floor(s / 86400),
      h: Math.floor((s % 86400) / 3600),
      m: Math.floor((s % 3600) / 60),
      s: s % 60
    };
  }
  function two(n) { return n < 10 ? '0' + n : String(n); }

  /* Строит 4 ячейки отсчёта и возвращает функцию update(ms). */
  function buildCountdown(container, mini) {
    clear(container);
    var cells = ['d', 'h', 'm', 's'].map(function (k) {
      var num = h('span', { class: 'cd__n', text: '0' });
      var unit = h('span', { class: 'cd__u' });
      container.appendChild(h('div', { class: 'cd cd--' + k }, [num, unit]));
      return { k: k, num: num, unit: unit };
    });
    return function update(ms) {
      var p = split(ms);
      cells.forEach(function (c) {
        var v = p[c.k];
        c.num.textContent = c.k === 'd' ? String(v) : two(v);
        c.unit.textContent = mini
          ? raw('unit.short' + c.k.toUpperCase())
          : plural(raw('unit.' + c.k), v);
      });
    };
  }

  var heroUpdate = null;
  var heroPhase = null;
  var liveTickets = [];   // { update, target, kind }

  /* ---------- Первый экран ---------- */
  function renderHero() {
    var ev = D.event;
    $('#heroDates').textContent = dateRange(ev.startDate, ev.endDate);
    $('#aboutDates').textContent = dateRange(ev.startDate, ev.endDate);
    $('#footerDates').textContent = dateRange(ev.startDate, ev.endDate);
    heroPhase = null;     // заставим перерисовать подписи
    updateHero(true);
  }

  function updateHero(force) {
    var ev = D.event;
    var startsAt = Date.parse(ev.startsAt), endsAt = Date.parse(ev.endsAt);
    var n = now();
    var phase = n < startsAt ? 'before' : (n <= endsAt ? 'live' : 'over');
    var box = $('#heroCountdown');
    var title = $('#heroCountTitle');
    var note = $('#heroCountNote');

    if (phase !== heroPhase || force) {
      heroPhase = phase;
      if (phase === 'before') {
        title.textContent = t('hero.until');
        note.textContent = t('hero.timeNote', { date: dateFull(ev.startDate) });
        heroUpdate = buildCountdown(box, false);
        box.hidden = false;
        note.hidden = false;
      } else {
        title.textContent = t(phase === 'live' ? 'hero.live' : 'hero.over');
        heroUpdate = null;
        clear(box);
        box.hidden = true;
        note.hidden = true;
      }
    }
    if (phase === 'before' && heroUpdate) heroUpdate(startsAt - n);
  }

  /* ---------- Факты ---------- */
  function renderFacts() {
    var ev = D.event;
    var a = ymd(ev.startDate), b = ymd(ev.endDate);
    var days = Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 86400000) + 1;
    var langs = {};
    D.committees.forEach(function (c) { if (c.agendaLang) langs[c.agendaLang] = true; });
    var items = [
      [days, 'fact.days'],
      [D.committees.length, 'fact.committees'],
      [Object.keys(langs).length, 'fact.langs']
    ];
    var ul = $('#facts');
    clear(ul);
    items.forEach(function (it) {
      ul.appendChild(h('li', { class: 'fact' }, [
        h('span', { class: 'fact__n', text: String(it[0]) }),
        h('span', { class: 'fact__l', text: plural(raw(it[1]), it[0]) })
      ]));
    });
  }

  /* ---------- Комитеты ---------- */
  function renderCommittees() {
    var off = $('#wallOffline'), on = $('#wallOnline');
    clear(off); clear(on);
    var tilt = [-1.4, 1.1, -0.7, 1.3, -1];
    var offIdx = 0, onIdx = 0;

    D.committees.forEach(function (c) {
      var online = c.type === 'online';
      var idx = online ? onIdx++ : offIdx++;
      var locker = h('article', {
        class: 'locker locker--' + c.type + ' reveal',
        style: '--tilt:' + tilt[idx % tilt.length] + 'deg;--delay:' + (idx * 70) + 'ms'
      });
      locker.appendChild(h('span', { class: 'locker__vents', 'aria-hidden': 'true' }));
      locker.appendChild(h('span', { class: 'locker__latch', 'aria-hidden': 'true' }));

      var note = h('div', { class: 'note' });
      note.appendChild(h('span', { class: 'nail', 'aria-hidden': 'true' }));

      if (c.type === 'secret') {
        locker.appendChild(h('span', { class: 'locker__padlock', 'aria-hidden': 'true' }, [icon('i-lock')]));
        note.appendChild(h('div', { class: 'note__tab' }, [h('h4', { class: 'note__acr note__acr--secret', text: t('secret.title') })]));
        note.appendChild(h('div', { class: 'redact', 'aria-hidden': 'true' }, [h('i'), h('i'), h('i')]));
        note.appendChild(h('p', { class: 'note__secret', text: t('secret.text') }));
      } else {
        note.appendChild(h('div', { class: 'note__tab' }, [h('h4', { class: 'note__acr', text: c.acronym })]));
        note.appendChild(h('p', { class: 'note__org', text: t('c.' + c.id + '.name') }));
        /* повестка всегда на языке оригинала (из data.js), не переводится */
        note.appendChild(h('p', { class: 'note__topic', lang: dict(c.agendaLang)['lang.htmlLang'], text: c.topic }));
        if (D.committeePagesReady) {
          note.appendChild(h('a', {
            class: 'note__link', 'data-keeplang': true,
            href: 'committee.html?id=' + encodeURIComponent(c.id)
          }, [h('span', { text: t('card.page') }), icon('i-arrow')]));
        }
        if (online) {
          locker.appendChild(h('span', { class: 'locker__tag' }, [icon('i-wifi'), h('span', { text: t('committees.online.title') })]));
        }
      }
      locker.appendChild(note);
      (online ? on : off).appendChild(locker);
    });
    observeReveals();
  }

  /* ---------- Регистрация ---------- */
  function regState(r) {
    if (!r.url) return 'soon';
    var dl = r.deadline ? deadlineMs(r.deadline) : null;
    if (dl !== null) {
      var left = dl - now();
      if (left <= 0) return 'closed';
      if (left < 72 * 3600 * 1000) return 'urgent';
    }
    return 'open';
  }

  function renderTickets() {
    var box = $('#tickets');
    clear(box);
    liveTickets = [];

    D.registration.forEach(function (r) {
      var state = regState(r);
      var badge = h('span', { class: 'badge badge--' + state, text: t('status.' + state) });
      var card = h('article', { class: 'ticket ticket--' + state + ' reveal' });
      card.dataset.regId = r.id;

      card.appendChild(h('div', { class: 'ticket__top' }, [
        h('h3', { class: 'ticket__title', text: t('reg.' + r.id + '.title') }),
        badge
      ]));
      card.appendChild(h('p', { class: 'ticket__text', text: t('reg.' + r.id + '.text') }));

      var mid = h('div', { class: 'ticket__mid' });
      if (!r.deadline) {
        mid.appendChild(h('p', { class: 'ticket__deadline', text: t('reg.noDeadline') }));
      } else if (state === 'closed') {
        mid.appendChild(h('p', { class: 'ticket__deadline', text: t('reg.closedOn', { date: dateFull(r.deadline) }) }));
      } else {
        mid.appendChild(h('p', { class: 'ticket__deadline', text: t('reg.deadline', { date: dateUntilFull(r.deadline) }) }));
        mid.appendChild(h('p', { class: 'ticket__cdlabel', text: t('reg.countdown') }));
        var cd = h('div', { class: 'countdown countdown--mini', role: 'timer', 'aria-live': 'off' });
        mid.appendChild(cd);
        var up = buildCountdown(cd, true);
        var target = deadlineMs(r.deadline);
        liveTickets.push({ update: up, target: target });
        up(target - now());
      }
      card.appendChild(mid);

      var foot = h('div', { class: 'ticket__foot' });
      if (state === 'open' || state === 'urgent') {
        foot.appendChild(h('a', {
          class: 'btn btn--primary btn--block', href: r.url,
          target: '_blank', rel: 'noopener noreferrer'
        }, [h('span', { text: t('reg.btnOpen') }), icon('i-external')]));
        foot.appendChild(h('p', { class: 'ticket__note', text: t('reg.formNote') }));
      } else {
        foot.appendChild(h('button', {
          class: 'btn btn--disabled btn--block', type: 'button', disabled: true
        }, [h('span', { text: t(state === 'closed' ? 'reg.btnClosed' : 'reg.btnSoon') })]));
      }
      card.appendChild(foot);
      box.appendChild(card);
    });
    observeReveals();
  }

  /* ---------- Взнос ---------- */
  function renderFees() {
    var grid = $('#feeGrid');
    clear(grid);
    var f = D.fees, off = f.offline;
    var discountOn = off.studentUntil && now() <= deadlineMs(off.studentUntil);

    /* офлайн: две строки — обычная цена и цена для учеников Zerdeli School */
    function tier(who, priceNodes, note, extra) {
      return h('div', { class: 'tier' + (extra ? ' ' + extra : '') }, [
        h('p', { class: 'tier__who', text: who }),
        h('div', { class: 'price' }, priceNodes),
        note ? h('p', { class: 'tier__note', text: note }) : null
      ]);
    }
    var tiers = h('div', { class: 'tiers' });
    tiers.appendChild(tier(
      t(discountOn ? 'fee.tierOthers' : 'fee.tierAll'),
      [h('span', { class: 'price__now', text: money(off.regular) })]
    ));
    if (discountOn) {
      tiers.appendChild(tier(
        t('fee.tierStudents'),
        [
          h('s', { class: 'price__old', text: money(off.regular) }),
          h('span', { class: 'price__now', text: money(off.student) }),
          h('span', { class: 'price__badge', text: '\u2212' + off.studentDiscountPercent + '%' })
        ],
        t('fee.discount', { percent: off.studentDiscountPercent, date: dateDmUntil(off.studentUntil) }),
        'tier--student'
      ));
    }
    grid.appendChild(h('article', { class: 'tag reveal' }, [
      h('span', { class: 'tag__hole', 'aria-hidden': 'true' }),
      h('h3', { class: 'tape', text: t('fee.offline') }),
      tiers
    ]));

    /* онлайн */
    grid.appendChild(h('article', { class: 'tag tag--online reveal' }, [
      h('span', { class: 'tag__hole', 'aria-hidden': 'true' }),
      h('h3', { class: 'tape tape--dark' }, [icon('i-wifi'), h('span', { text: t('fee.online') })]),
      h('div', { class: 'tiers' }, [
        tier(t('fee.tierAll'), [h('span', { class: 'price__now', text: money(f.online.regular) })])
      ])
    ]));
    observeReveals();
  }

  /* ---------- Контакты ---------- */
  var CONTACT_ORDER = ['instagram', 'telegram', 'whatsapp', 'email', 'phone', 'website'];

  function cleanUrl(v) {
    v = String(v || '').trim();
    return /^https?:\/\/[^\s]+$/i.test(v) ? v : null;
  }
  function shortUrl(u) {
    try {
      var x = new URL(u);
      var parts = x.pathname.split('/').filter(Boolean);
      if (/instagram\.com$|t\.me$/i.test(x.hostname) && parts.length === 1) return '@' + parts[0].replace(/^@/, '');
      return x.hostname.replace(/^www\./, '') + (parts.length ? '/' + parts.join('/') : '');
    } catch (e) { return u; }
  }

  function renderContacts() {
    var list = $('#contactList');
    clear(list);
    var c = D.contacts || {};
    var count = 0;

    CONTACT_ORDER.forEach(function (key) {
      var val = String(c[key] || '').trim();
      if (!val) return;
      var href = null, text = val;
      if (key === 'email') {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) return;
        href = 'mailto:' + val;
      } else if (key === 'phone') {
        var digits = val.replace(/[^\d+]/g, '');
        if (digits.replace(/\D/g, '').length < 6) return;
        href = 'tel:' + digits;
      } else {
        href = cleanUrl(val);
        if (!href) return;
        text = shortUrl(href);
      }
      var ext = /^https?:/.test(href);
      var personName = key === 'phone' && c.phoneName ? (c.phoneName[lang] || c.phoneName.ru || '') : '';
      list.appendChild(h('li', null, [
        h('a', { class: 'contact', href: href, target: ext ? '_blank' : false, rel: ext ? 'noopener noreferrer' : false }, [
          h('span', { class: 'contact__ico' }, [icon('i-' + key)]),
          h('span', { class: 'contact__txt' }, personName
            ? [
                h('span', { class: 'contact__label', text: t('contact.organizer') }),
                h('span', { class: 'contact__value', text: personName }),
                h('span', { class: 'contact__sub', text: text })
              ]
            : [
                h('span', { class: 'contact__label', text: t('contact.' + key) }),
                h('span', { class: 'contact__value', text: text })
              ])
        ])
      ]));
      count++;
    });

    $('#contactsLead').textContent = t(count ? 'contacts.lead' : 'contacts.soon');
    list.hidden = count === 0;
  }

  /* ---------- Применение языка ---------- */
  function applyStatic() {
    document.documentElement.lang = raw('lang.htmlLang');
    document.title = raw('meta.title');
    var md = $('meta[name="description"]');
    if (md) md.setAttribute('content', raw('meta.description'));

    $$('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    $$('[data-i18n-attr]').forEach(function (el) {
      el.getAttribute('data-i18n-attr').split(';').forEach(function (pair) {
        var i = pair.indexOf(':');
        if (i > 0) el.setAttribute(pair.slice(0, i).trim(), t(pair.slice(i + 1).trim()));
      });
    });
    $$('.lang__btn').forEach(function (b) {
      var on = b.getAttribute('data-lang') === lang;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.classList.toggle('is-active', on);
    });
    syncBurgerLabel();
    $$('a[data-keeplang]').forEach(function (a) {
      try {
        var u = new URL(a.getAttribute('href'), location.href);
        u.searchParams.set('lang', lang);
        a.setAttribute('href', u.pathname.split('/').pop() + u.search + u.hash);
      } catch (e) { /* ничего */ }
    });
  }

  function renderAll() {
    applyStatic();
    renderHero();
    renderFacts();
    renderCommittees();
    renderTickets();
    renderFees();
    renderContacts();
    applyStatic();   // второй проход: ссылки внутри только что созданных карточек
  }

  function setLang(l, persist) {
    l = normLang(l) || DEFAULT_LANG;
    lang = l;
    if (persist) saveLang(l);
    renderAll();
  }

  /* ---------- Секундный тик ---------- */
  var lastSignature = '';
  function signature() {
    return D.registration.map(regState).join(',') + '|' +
      (D.fees.offline.studentUntil && now() <= deadlineMs(D.fees.offline.studentUntil) ? '1' : '0');
  }
  function tick() {
    updateHero(false);
    var n = now();
    liveTickets.forEach(function (it) { it.update(it.target - n); });
    var sig = signature();
    if (sig !== lastSignature) {      // дедлайн прошёл или скидка закончилась
      lastSignature = sig;
      renderTickets();
      renderFees();
    }
  }

  /* ---------- Появление при прокрутке ---------- */
  var revealObserver = null;
  function observeReveals() {
    if (!revealObserver) return;
    $$('.reveal:not(.is-in)').forEach(function (el) { revealObserver.observe(el); });
  }
  function initReveal() {
    if (REDUCED || !('IntersectionObserver' in window)) return;
    document.documentElement.classList.add('anim');
    revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          revealObserver.unobserve(e.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    observeReveals();
    // Страховка: если что-то не сработало, через 4 секунды показываем всё.
    setTimeout(function () {
      var vh = window.innerHeight;
      $$('.reveal:not(.is-in)').forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < vh) el.classList.add('is-in');
      });
    }, 4000);
  }

  /* ---------- Конверт ---------- */
  function initEnvelope() {
    var env = $('#envelope'), btn = $('#envelopeBtn');
    if (!env || !btn) return;
    function set(open) {
      env.setAttribute('data-state', open ? 'open' : 'closed');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    btn.addEventListener('click', function () {
      set(env.getAttribute('data-state') !== 'open');
    });
    if (REDUCED || !('IntersectionObserver' in window)) return;   // остаётся открытым
    set(false);
    var io = new IntersectionObserver(function (entries) {
      if (entries.some(function (e) { return e.isIntersecting; })) {
        io.disconnect();
        setTimeout(function () { set(true); }, 450);
      }
    }, { threshold: 0.35 });
    io.observe(env);
    setTimeout(function () { if (env.getAttribute('data-state') === 'closed') { io.disconnect(); set(true); } }, 9000);
  }

  /* ---------- Шапка и меню ---------- */
  var header, burger;
  function syncBurgerLabel() {
    if (!burger) return;
    var open = header.classList.contains('nav-open');
    burger.setAttribute('aria-label', t(open ? 'nav.menuClose' : 'nav.menu'));
  }
  function setNav(open) {
    header.classList.toggle('nav-open', open);
    document.body.classList.toggle('nav-locked', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    syncBurgerLabel();
  }
  function initHeader() {
    header = $('#siteHeader'); burger = $('#burger');
    burger.addEventListener('click', function () { setNav(!header.classList.contains('nav-open')); });
    $$('#siteNav a').forEach(function (a) { a.addEventListener('click', function () { setNav(false); }); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && header.classList.contains('nav-open')) { setNav(false); burger.focus(); }
    });
    document.addEventListener('click', function (e) {
      if (header.classList.contains('nav-open') && !header.contains(e.target)) setNav(false);
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth >= 960 && header.classList.contains('nav-open')) setNav(false);
    });
    var onScroll = function () { header.classList.toggle('is-stuck', window.scrollY > 8); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* язык */
    $$('.lang__btn').forEach(function (b) {
      b.addEventListener('click', function () { setLang(b.getAttribute('data-lang'), true); });
    });

    /* подсветка текущего раздела в меню */
    if ('IntersectionObserver' in window) {
      var links = {};
      $$('#siteNav a').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
      var spy = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          Object.keys(links).forEach(function (k) {
            if (k === e.target.id) links[k].setAttribute('aria-current', 'true');
            else links[k].removeAttribute('aria-current');
          });
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      Object.keys(links).forEach(function (id) { var s = document.getElementById(id); if (s) spy.observe(s); });
    }
  }

  /* ---------- Флаги за лентой на первом экране ----------
     Порядок = порядок слева направо. Казахстан, ООН и постоянные члены Совбеза
     стоят ближе к центру, чтобы на телефоне были видны. Файлы: assets/flags/код.svg */
  var FLAGS = ['pl', 'at', 'co', 'ar', 'ro', 'be', 'vn', 'dk', 'id', 'cl', 'hu', 'gr',
    'ca', 'de', 'br', 'kr', 'jp', 'kz', 'fr', 'gb', 'it', 'cn', 'ch', 'se', 'ru', 'us', 'un',
    'in', 'es', 'ua', 'ie', 'nl', 'th', 'ge', 'au', 'no', 'fi', 'lt', 'ee', 'lv', 'am', 'ng', 'bg', 'cz', 'pe'];
  function renderFlags() {
    var box = $('#heroFlags');
    if (!box) return;
    FLAGS.forEach(function (code, i) {
      var li = h('div', { class: 'pole' });
      li.style.setProperty('--i', String(i));
      li.style.setProperty('--lift', String((i * 37) % 5));
      li.style.setProperty('--tilt', (((i * 53) % 9) - 4) * 0.9 + 'deg');
      li.style.setProperty('--skew', (((i * 29) % 5) - 2) * 1.4 + 'deg');
      li.appendChild(h('span', { class: 'pole__rod' }));
      li.appendChild(h('span', { class: 'pole__ball' }));
      var flag = h('span', { class: 'pole__flag' });
      flag.appendChild(h('img', { src: 'assets/flags/' + code + '.svg', alt: '', decoding: 'async' }));
      li.appendChild(flag);
      box.appendChild(li);
    });
  }

  /* ---------- Старт ---------- */
  function start() {
    lang = detectLang();
    initHeader();
    renderFlags();
    renderAll();
    lastSignature = signature();
    initReveal();
    initEnvelope();
    setInterval(tick, 1000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) tick(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
