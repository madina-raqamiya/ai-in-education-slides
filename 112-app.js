/* الذكاء الاصطناعي في التعليم: كل شاشة صورة، وكل زر مرسوم عليها منطقة لمس حقيقية */
(function () {
  'use strict';
  var W = 1376, H = 768, KEY = 'aiedu_v1';
  var BY = {}; (window.SLIDES || []).forEach(function (s) { BY[s.id] = s; });
  var elFrame = document.getElementById('frame'), elImg = document.getElementById('slide'),
      elHot = document.getElementById('hot'), elOv = document.getElementById('ov'),
      elRot = document.getElementById('rotate');

  /* ---------- الحفظ ---------- */
  function load() {
    var d = { ans: {}, best: {} };
    try {
      var r = JSON.parse(localStorage.getItem(KEY) || '{}');
      if (r && typeof r === 'object') { d.ans = r.ans || {}; d.best = r.best || {}; }
    } catch (e) {}
    return d;
  }
  var S = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  function starsFor(p) { return p >= 0.85 ? 3 : p >= 0.6 ? 2 : 1; }
  function starHTML(n) {
    var h = '';
    for (var i = 0; i < 3; i++) h += i < n ? '\u2605' : '<span style="opacity:.28">\u2605</span>';
    return h;
  }
  function msgFor(p) {
    if (p >= 1) return 'ممتاز! أجبت كل الأسئلة صح';
    if (p >= 0.8) return 'رائع، مستواك ثابت';
    if (p >= 0.6) return 'جيد، راجع نقطة أو نقطتين وأعد المحاولة';
    if (p >= 0.4) return 'محاولة كويسة، راجع القسم وجرّب تاني';
    return 'لا بأس، اقرأ القسم مرة أخرى ثم أعد المحاولة';
  }

  /* ---------- القياس ---------- */
  function layout() {
    var vw = window.innerWidth, vh = window.innerHeight;
    var sc = Math.min(vw / W, vh / H);
    var w = Math.round(W * sc), h = Math.round(H * sc);
    elFrame.style.width = w + 'px'; elFrame.style.height = h + 'px';
    elFrame.style.left = Math.round((vw - w) / 2) + 'px';
    elFrame.style.top = Math.round((vh - h) / 2) + 'px';
    elFrame.style.setProperty('--k', sc);
    if (elRot) elRot.style.display = (vh > vw) ? 'block' : 'none';
  }
  window.addEventListener('resize', layout);
  window.addEventListener('orientationchange', function () { setTimeout(layout, 120); });

  /* ---------- أدوات العرض ---------- */
  function pctBox(r, cls) {
    var d = document.createElement('div');
    d.className = cls;
    d.style.left = r[0] + '%'; d.style.top = r[1] + '%';
    d.style.width = r[2] + '%'; d.style.height = r[3] + '%';
    return d;
  }
  function hotspot(r, fn, name) {
    var d = pctBox(r, 'hot');
    d.setAttribute('data-n', name);
    d.addEventListener('click', function (e) { e.preventDefault(); fn(); });
    elHot.appendChild(d);
  }

  var cur = null, timers = [];
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }

  /* ---------- الشاشة ---------- */
  function show(id, push) {
    var s = BY[id];
    if (!s) return;
    clearTimers();
    cur = id;
    /* الصورة السابقة تختفي فوراً عند تغيير الشاشة */
    elImg.classList.remove('on');
    elImg.removeAttribute('src');
    elHot.innerHTML = '';
    elOv.innerHTML = '';

    /* الأزرار والنص تظهر فوراً قبل أي صورة */
    var hs = s.hs || {}, k;
    for (k in hs) hotspot(hs[k], action(k, s), k);
    if (s.kind === 'mcq') {
      var fb = document.createElement('div');
      fb.className = 'fb'; fb.id = 'fb';
      fb.style.left = s.q.fb[0] + '%'; fb.style.top = s.q.fb[1] + '%';
      fb.style.width = s.q.fb[2] + '%'; fb.style.height = s.q.fb[3] + '%';
      elOv.appendChild(fb);
      if (S.ans[id] != null) paintFB(s, S.ans[id]);
    }
    if (s.kind === 'res') fillRes(s);
    if (s.kind === 'prog') fillProg();

    /* الصورة: مرة واحدة، ومحاولة ثانية عند الفشل */
    var tries = 0, im = new Image();
    function ok() { if (cur !== id) return; elImg.src = s.img; elImg.classList.add('on'); }
    im.onload = ok;
    im.onerror = function () {
      if (cur !== id) return;
      if (tries++ < 1) { im.src = s.img + '?r=' + Date.now(); }
    };
    im.src = s.img;
    if (push !== false) { try { history.replaceState(null, '', '#' + id); } catch (e) {} }
  }

  function action(name, s) {
    if (name === 'home') return function () { show('home'); };
    if (name === 'next') return function () { show(s.next); };
    if (name === 'prev') return function () { show(s.prev); };
    if (name === 'retry') return function () {
      for (var q = 1; q <= 3; q++) delete S.ans['s' + s.sec + '_q' + q];
      save(); show('s' + s.sec + '_q1');
    };
    if (name === 'start') return function () { show('s1_intro'); };
    if (name === 'prog') return function () { show('prog'); };
    if (/^s[1-5]$/.test(name)) return function () { show('s' + name.slice(1) + '_intro'); };
    if (/^opt[0-2]$/.test(name)) return function () { answer(s, +name.slice(3)); };
    return function () {};
  }

  /* ---------- الأسئلة ---------- */
  function answer(s, k) {
    if (S.ans[s.id] != null) return;
    S.ans[s.id] = k;
    save();
    paintFB(s, k);
  }
  function paintFB(s, k) {
    var fb = document.getElementById('fb');
    if (!fb) return;
    var ok = k === s.q.ans;
    var letter = '\u0623\u0628\u062C'.charAt(s.q.ans);
    fb.className = 'fb ' + (ok ? 'ok' : 'no');
    fb.innerHTML = ok
      ? '<b>إجابة صحيحة.</b> ' + s.q.why
      : '<b>الإجابة الصحيحة (' + letter + ').</b> ' + s.q.why;
  }

  function secScore(sec) {
    var c = 0, t = 0;
    for (var q = 1; q <= 3; q++) {
      var id = 's' + sec + '_q' + q, s = BY[id];
      if (!s || !s.q) continue;
      t++;
      if (S.ans[id] === s.q.ans) c++;
    }
    return { c: c, t: t };
  }

  /* ---------- النتيجة ---------- */
  function fillRes(s) {
    var r = secScore(s.sec), p = r.t ? r.c / r.t : 0;
    var st = starsFor(p);
    var b = S.best[s.sec];
    if (!b || p > b.p) { S.best[s.sec] = { p: p, st: st, c: r.c, t: r.t }; save(); }
    var ring = pctBox(s.score, 'ringtxt');
    ring.innerHTML = '<div class="big">' + r.c + '<span>/' + r.t + '</span></div><div class="cap">إجابات صحيحة</div>';
    elOv.appendChild(ring);
    var sl = document.createElement('div');
    sl.className = 'stars'; sl.innerHTML = starHTML(st);
    elOv.appendChild(sl);
    var m = document.createElement('div');
    m.className = 'rmsg'; m.textContent = msgFor(p);
    elOv.appendChild(m);
  }

  /* ---------- التقدّم ---------- */
  function fillProg() {
    var s = BY['prog'], sl = s && s.slots ? s.slots : {};
    for (var i = 1; i <= 5; i++) {
      var st = sl['st' + (i - 1)], pt = sl['pt' + (i - 1)];
      var b = S.best[i];
      if (st) {
        var d1 = pctBox(st, 'slot starslot');
        d1.innerHTML = starHTML(b ? b.st : 0);
        elOv.appendChild(d1);
      }
      if (pt) {
        var d2 = pctBox(pt, 'slot ptslot');
        d2.textContent = b ? (b.c + '/' + b.t + ' إجابات') : 'لم تبدأ';
        elOv.appendChild(d2);
      }
    }
  }

  /* ---------- البداية ---------- */
  layout();
  var start = (location.hash || '').replace('#', '');
  show(BY[start] ? start : 'home', false);
})();
