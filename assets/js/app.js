/* PPIS — app.js
   Theme, language, navigation, reveal, counters, curriculum, simulator.
   No dependencies. ~7 KB. */
(function () {
  'use strict';

  var root = document.documentElement;
  var STORE_THEME = 'ppis-theme';
  var STORE_LANG = 'ppis-lang';

  /* ---------- theme ---------- */
  function applyTheme(t) {
    root.setAttribute('data-theme', t);
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', t === 'light' ? '#f6f8fc' : '#06080f');
    var b = document.querySelectorAll('[data-theme-toggle]');
    for (var i = 0; i < b.length; i++) {
      b[i].setAttribute('aria-pressed', t === 'light' ? 'true' : 'false');
      b[i].setAttribute('aria-label', t === 'light' ? 'Switch to dark theme' : 'Switch to light theme');
    }
  }
  function initTheme() {
    var saved = null;
    try { saved = localStorage.getItem(STORE_THEME); } catch (e) {}
    var t = saved || (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
    applyTheme(t);
  }
  function toggleTheme() {
    var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    try { localStorage.setItem(STORE_THEME, next); } catch (e) {}
    applyTheme(next);
  }

  /* ---------- language ---------- */
  var enCache = new WeakMap();

  function setLang(lang) {
    var ar = lang === 'ar';
    root.setAttribute('lang', ar ? 'ar' : 'en');
    root.setAttribute('dir', ar ? 'rtl' : 'ltr');
    try { localStorage.setItem(STORE_LANG, lang); } catch (e) {}

    var nodes = document.querySelectorAll('[data-ar]');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!enCache.has(el)) enCache.set(el, el.innerHTML);
      var val = ar ? el.getAttribute('data-ar') : enCache.get(el);
      if (val != null) el.innerHTML = val;
    }

    var title = document.body.getAttribute(ar ? 'data-title-ar' : 'data-title-en');
    if (title) document.title = title;
    document.body.classList.toggle('is-ar', ar);
  }

  /* ---------- nav ---------- */
  function initNav() {
    var header = document.querySelector('.site-header');
    var burger = document.querySelector('[data-nav-toggle]');
    var drawer = document.querySelector('.drawer');
    if (burger && drawer) {
      burger.addEventListener('click', function () {
        var open = drawer.classList.toggle('is-open');
        burger.setAttribute('aria-expanded', open ? 'true' : 'false');
        document.body.classList.toggle('nav-open', open);
      });
      drawer.addEventListener('click', function (e) {
        if (e.target.closest('a')) {
          drawer.classList.remove('is-open');
          burger.setAttribute('aria-expanded', 'false');
          document.body.classList.remove('nav-open');
        }
      });
    }
    if (header) {
      var onScroll = function () {
        header.classList.toggle('is-stuck', window.scrollY > 12);
        var h = document.documentElement.scrollHeight - window.innerHeight;
        var p = h > 0 ? Math.min(1, window.scrollY / h) : 0;
        header.style.setProperty('--progress', p);
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }
  }

  /* ---------- parallax ---------- */
  function initParallax() {
    var els = document.querySelectorAll('[data-parallax]');
    if (!els.length) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    var tick = false;
    function frame() {
      tick = false;
      var y = window.scrollY || 0;
      for (var i = 0; i < els.length; i++) {
        var f = parseFloat(els[i].getAttribute('data-parallax')) || 0.06;
        els[i].style.transform = 'translate3d(0,' + (y * f).toFixed(1) + 'px,0)';
      }
    }
    window.addEventListener('scroll', function () {
      if (!tick) { tick = true; requestAnimationFrame(frame); }
    }, { passive: true });
  }

  /* ---------- reveal (scroll-driven, no observer) ---------- */
  var revealEls = [];
  function checkReveals() {
    if (!revealEls.length) return;
    var vh = window.innerHeight || 800;
    for (var i = 0; i < revealEls.length; i++) {
      var el = revealEls[i];
      if (el.classList.contains('is-in')) continue;
      var r = el.getBoundingClientRect();
      if (r.top < vh * 0.94 && r.bottom > -40) {
        var d = el.getAttribute('data-reveal-delay');
        if (d) el.style.transitionDelay = d + 'ms';
        el.classList.add('is-in');
      }
    }
  }
  var revealTick = false;
  function onScrollReveal() {
    if (revealTick) return;
    revealTick = true;
    requestAnimationFrame(function () { revealTick = false; checkReveals(); });
  }
  function initReveal() {
    revealEls = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
    if (!revealEls.length) return;
    window.addEventListener('scroll', onScrollReveal, { passive: true });
    window.addEventListener('resize', onScrollReveal);
    window.addEventListener('load', checkReveals);
    checkReveals();
    setTimeout(checkReveals, 400);
    setTimeout(checkReveals, 1500);
  }

  /* ---------- counters ---------- */
  var countEls = [];
  function runCounter(el) {
    if (el.dataset.done) return;
    el.dataset.done = '1';
    var to = parseFloat(el.getAttribute('data-count'));
    var suffix = el.getAttribute('data-suffix') || '';
    var final = to + suffix;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !window.requestAnimationFrame) { el.textContent = final; return; }
    var dur = 800, start = null, done = false;
    function finalize() { if (done) return; done = true; el.textContent = final; }
    var step = function (ts) {
      if (done) return;
      if (!start) start = ts;
      var p = Math.min(1, (ts - start) / dur);
      var e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(to * e) + suffix;
      if (p < 1) requestAnimationFrame(step); else finalize();
    };
    requestAnimationFrame(step);
    setTimeout(finalize, dur + 600);
  }
  function checkCounters() {
    var vh = window.innerHeight || 800;
    for (var i = 0; i < countEls.length; i++) {
      var r = countEls[i].getBoundingClientRect();
      if (r.top < vh * 0.98 && r.bottom > 0) runCounter(countEls[i]);
    }
  }
  function initCounters() {
    countEls = Array.prototype.slice.call(document.querySelectorAll('[data-count]'));
    if (!countEls.length) return;
    window.addEventListener('scroll', function () {
      if (revealTick) return;
      revealTick = true;
      requestAnimationFrame(function () { revealTick = false; checkCounters(); });
    }, { passive: true });
    checkCounters();
    setTimeout(checkCounters, 500);
  }

  /* ---------- tabs (generic) ---------- */
  function initTabs() {
    var groups = document.querySelectorAll('[data-tabs]');
    for (var g = 0; g < groups.length; g++) {
      (function (group) {
        var btns = group.querySelectorAll('[data-tab]');
        var panels = document.querySelectorAll('[data-panel="' + group.getAttribute('data-tabs') + '"]');
        var select = function (name) {
          for (var i = 0; i < btns.length; i++) {
            var on = btns[i].getAttribute('data-tab') === name;
            btns[i].classList.toggle('is-active', on);
            btns[i].setAttribute('aria-selected', on ? 'true' : 'false');
            btns[i].tabIndex = on ? 0 : -1;
          }
          for (var j = 0; j < panels.length; j++) {
            var show = panels[j].getAttribute('data-tab-name') === name;
            panels[j].hidden = !show;
            if (show) panels[j].classList.add('is-in');
          }
        };
        group.addEventListener('click', function (e) {
          var b = e.target.closest('[data-tab]');
          if (b) select(b.getAttribute('data-tab'));
        });
        var first = group.querySelector('[data-tab]');
        if (first) select(first.getAttribute('data-tab'));
      })(groups[g]);
    }
  }

  /* ---------- accordion ---------- */
  function initAccordion() {
    var items = document.querySelectorAll('[data-acc]');
    for (var i = 0; i < items.length; i++) {
      (function (item) {
        var btn = item.querySelector('.acc-btn');
        var panel = item.querySelector('.acc-panel');
        if (!btn || !panel) return;
        btn.addEventListener('click', function () {
          var open = item.classList.toggle('is-open');
          btn.setAttribute('aria-expanded', open ? 'true' : 'false');
          panel.style.maxHeight = open ? panel.scrollHeight + 40 + 'px' : '0px';
        });
      })(items[i]);
    }
  }

  /* ---------- decision simulator ---------- */
  var CASES = {
    traffic: {
      title: { en: 'Traffic congestion in Assiut', ar: 'الزحام المروري في أسيوط' },
      data: {
        en: ['GPS traces from ride-hailing trips', 'Traffic-light controller logs', 'Complaint tickets from the governorate portal', 'Road network map with lane counts'],
        ar: ['بيانات GPS من رحلات تطبيقات النقل', 'سجلات إشارات المرور', 'شكاوى المواطنين من بوابة المحافظة', 'خريطة شبكة الطرق وأعداد الحارات']
      },
      indicators: {
        en: ['Average delay per corridor at peak hours', 'Queue length at each signal', 'Accident rate per 10,000 trips'],
        ar: ['متوسط التأخير لكل محور في ساعات الذروة', 'طول الطابور عند كل إشارة', 'معدل الحوادث لكل 10 آلاف رحلة']
      },
      method: {
        en: ['Clean and join the traces to the road graph', 'Cluster congestion hotspots by hour', 'Simulate signal timing scenarios'],
        ar: ['تنظيف البيانات وربطها بشبكة الطرق', 'تجميع نقاط الزحام حسب الساعة', 'محاكاة سيناريوهات توقيت الإشارات']
      },
      options: {
        en: ['Adaptive signal timing on the three worst corridors', 'One-way pair on a parallel street at peak', 'Shift school start times by 30 minutes'],
        ar: ['توقيت إشارات تكيفي على أسوأ ثلاثة محاور', 'تحويل شارع موازٍ إلى اتجاه واحد في الذروة', 'تأخير بدء المدارس نصف ساعة']
      }
    },
    water: {
      title: { en: 'Water losses in the distribution network', ar: 'فاقد المياه في شبكة التوزيع' },
      data: {
        en: ['Meter readings per district', 'Pressure sensors on main lines', 'Pipe age and material records', 'Repair crew reports'],
        ar: ['قراءات العدادات لكل حي', 'حساسات الضغط على الخطوط الرئيسية', 'سجلات عمر ومواد المواسير', 'تقارير فرق الإصلاح']
      },
      indicators: {
        en: ['Non-revenue water percentage per district', 'Night flow as a leak signal', 'Mean time to repair'],
        ar: ['نسبة المياه غير المحاسب عليها لكل حي', 'التدفق الليلي كمؤشر على التسريب', 'متوسط زمن الإصلاح']
      },
      method: {
        en: ['Compare billed volume with produced volume', 'Rank districts by loss and pipe age', 'Model the cost of repair versus water saved'],
        ar: ['مقارنة الحجم المحاسب عليه بالحجم المنتج', 'ترتيب الأحياء حسب الفاقد وعمر المواسير', 'نمذجة تكلفة الإصلاح مقابل المياه الموفرة']
      },
      options: {
        en: ['Replace the oldest 5 km of pipe first', 'District metered areas to isolate leaks', 'Pressure management at night'],
        ar: ['استبدال أقدم 5 كم من المواسير أولاً', 'تقسيم الشبكة لمناطق معزولة لتحديد التسريب', 'إدارة الضغط ليلاً']
      }
    },
    health: {
      title: { en: 'Waiting times in a public hospital', ar: 'أوقات الانتظار في مستشفى حكومي' },
      data: {
        en: ['Registration timestamps per clinic', 'Staff rosters and shift patterns', 'Appointment no-show records', 'Lab turnaround times'],
        ar: ['توقيتات التسجيل لكل عيادة', 'جداول الأطقم الطبية والورديات', 'سجلات عدم حضور المواعيد', 'زمن تحليل المعمل']
      },
      indicators: {
        en: ['Median wait from arrival to consultation', 'No-show rate per clinic', 'Bottleneck stage in the patient path'],
        ar: ['متوسط الانتظار من الوصول للكشف', 'نسبة عدم الحضور لكل عيادة', 'المرحلة الأبطأ في مسار المريض']
      },
      method: {
        en: ['Reconstruct each patient path from the logs', 'Find the stage with the longest queue', 'Test scheduling rules against the data'],
        ar: ['إعادة بناء مسار كل مريض من السجلات', 'تحديد المرحلة الأطول في الطابور', 'اختبار قواعد الجدولة على البيانات']
      },
      options: {
        en: ['Stagger clinic start times', 'Move lab collection before registration', 'SMS reminders to cut no-shows'],
        ar: ['توزيع بدء العيادات على فترات', 'نقل سحب التحاليل قبل التسجيل', 'تنبيهات SMS لتقليل عدم الحضور']
      }
    },
    schools: {
      title: { en: 'School dropout in a rural district', ar: 'تسرب الطلاب من المدارس في مركز ريفي' },
      data: {
        en: ['Enrolment and attendance records', 'Household survey data', 'Distance from home to school', 'Transport subsidy lists'],
        ar: ['سجلات القيد والحضور', 'بيانات مسح الأسر', 'المسافة من المنزل للمدرسة', 'قوائم دعم المواصلات']
      },
      indicators: {
        en: ['Dropout risk score per student', 'Attendance gap by village', 'Distance to the nearest school'],
        ar: ['درجة خطر التسرب لكل طالب', 'فجوة الحضور حسب القرية', 'المسافة لأقرب مدرسة']
      },
      method: {
        en: ['Build a risk model from past cohorts', 'Map risk against distance and income', 'Estimate the effect of each policy lever'],
        ar: ['بناء نموذج خطر من الدفعات السابقة', 'مقارنة الخطر بالمسافة والدخل', 'تقدير أثر كل أداة سياسية']
      },
      options: {
        en: ['Targeted transport support for the highest-risk villages', 'Attendance follow-up by a social worker', 'Evening classes for repeaters'],
        ar: ['دعم مواصلات موجه لأعلى القرى خطراً', 'متابعة الحضور عبر أخصائي اجتماعي', 'فصول مسائية للراسبين']
      }
    }
  };

  function initSim() {
    var wrap = document.querySelector('[data-sim]');
    if (!wrap) return;
    var btns = wrap.querySelectorAll('[data-case]');
    var out = {
      title: wrap.querySelector('[data-sim-title]'),
      data: wrap.querySelector('[data-sim-data]'),
      indicators: wrap.querySelector('[data-sim-indicators]'),
      method: wrap.querySelector('[data-sim-method]'),
      options: wrap.querySelector('[data-sim-options]')
    };
    var current = 'traffic';

    function render(name, lang) {
      var c = CASES[name];
      if (!c) return;
      var L = lang === 'ar' ? 'ar' : 'en';
      if (out.title) out.title.textContent = c.title[L];
      ['data', 'indicators', 'method', 'options'].forEach(function (k) {
        var ul = out[k];
        if (!ul) return;
        ul.innerHTML = '';
        c[k][L].forEach(function (txt, i) {
          var li = document.createElement('li');
          li.textContent = txt;
          li.style.transitionDelay = i * 40 + 'ms';
          ul.appendChild(li);
        });
      });
      var panel = wrap.querySelector('.sim-body');
      if (panel) {
        panel.classList.remove('pulse');
        void panel.offsetWidth;
        panel.classList.add('pulse');
      }
    }

    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        current = b.getAttribute('data-case');
        btns.forEach(function (x) {
          x.classList.toggle('is-active', x === b);
          x.setAttribute('aria-selected', x === b ? 'true' : 'false');
        });
        render(current, root.getAttribute('lang'));
      });
    });
    wrap.addEventListener('ppis:lang', function (e) {
      render(current, e.detail.lang);
    });
    render(current, root.getAttribute('lang'));
  }

  /* ---------- year ---------- */
  function initYear() {
    var els = document.querySelectorAll('[data-year]');
    for (var i = 0; i < els.length; i++) els[i].textContent = new Date().getFullYear();
  }

  /* ---------- boot ---------- */
  function param(name) {
    try { return new URLSearchParams(location.search).get(name); } catch (e) { return null; }
  }

  function boot() {
    var qTheme = param('theme');
    if (qTheme === 'light' || qTheme === 'dark') {
      try { localStorage.setItem(STORE_THEME, qTheme); } catch (e) {}
    }
    initTheme();
    var saved = null;
    try { saved = localStorage.getItem(STORE_LANG); } catch (e) {}
    var qLang = param('lang');
    if (qLang === 'ar' || qLang === 'en') saved = qLang;
    setLang(saved === 'ar' ? 'ar' : 'en');

    document.addEventListener('click', function (e) {
      if (e.target.closest('[data-theme-toggle]')) { toggleTheme(); }
      if (e.target.closest('[data-lang-btn]')) {
        var next = root.getAttribute('lang') === 'ar' ? 'en' : 'ar';
        setLang(next);
        document.dispatchEvent(new CustomEvent('ppis:lang', { detail: { lang: next } }));
        var sim = document.querySelector('[data-sim]');
        if (sim) sim.dispatchEvent(new CustomEvent('ppis:lang', { detail: { lang: next } }));
      }
    });

    initNav();
    initParallax();
    initReveal();
    initCounters();
    initTabs();
    initAccordion();
    initSim();
    initYear();

    // mark current page in nav
    var path = location.pathname.split('/').pop() || 'index.html';
    var links = document.querySelectorAll('[data-nav] a[href]');
    for (var i = 0; i < links.length; i++) {
      var href = links[i].getAttribute('href');
      if (href === path) links[i].setAttribute('aria-current', 'page');
    }
  }

  function safeBoot() {
    try { boot(); } catch (err) {
      var els = document.querySelectorAll('[data-reveal]');
      for (var i = 0; i < els.length; i++) els[i].classList.add('is-in');
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', safeBoot);
  else safeBoot();
})();
