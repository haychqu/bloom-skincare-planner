/* Glow Up Clinic: game engine and screens */
(function (G) {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = G.clamp, PI = Math.PI;
  var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function starStr(n) { var s = ''; for (var i = 0; i < 5; i++) s += i < n ? '★' : '☆'; return s; }

  /* ---------- save ---------- */
  var KEY = 'bloom-clinic-v1';
  function baseSave() {
    return { v: 1, coins: 120, xp: 0, rep: 0, day: 1, queue: [], tools: G.TOOLS.filter(function (t) { return !t.cost; }).map(function (t) { return t.id; }),
      products: G.PRODUCTS.filter(function (p) { return p.own; }).map(function (p) { return p.id; }), room: 'blush', rooms: ['blush'], decor: [], tech: [],
      history: [], ach: {}, counts: { gentle: 0, order: 0, analyst: 0, treated: 0 }, ch: { day: 0, list: [] }, tut: 0, sfx: true, music: false, seed: Math.floor(Math.random() * 1e9) };
  }
  function load() {
    try {
      var o = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (o && o.v === 1) { var b = baseSave(); for (var k in b) if (o[k] === undefined) o[k] = b[k]; return o; }
    } catch (e) {}
    return baseSave();
  }
  var S = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function levelIdx(xp) { var i = 0; G.LEVELS.forEach(function (l, k) { if (xp >= l.xp) i = k; }); return i; }
  function level() { return levelIdx(S.xp) + 1; }
  function owns(list, id) { return S[list].indexOf(id) > -1; }

  /* ---------- sound (Web Audio, made on the fly) ---------- */
  var AC = null, musicNode = null;
  function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } } if (AC && AC.state !== 'running') AC.resume(); return AC; }
  function tone(f, d, type, vol, when) {
    var a = ac(); if (!a) return;
    var t = a.currentTime + (when || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.08, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + d + 0.05);
  }
  var lastSwish = 0;
  function sfx(n) {
    if (!S.sfx) return;
    if (n === 'tap') tone(660, 0.08, 'triangle', 0.05);
    else if (n === 'pick') { tone(520, 0.08, 'sine', 0.06); tone(780, 0.1, 'sine', 0.05, 0.05); }
    else if (n === 'spark') { tone(1320, 0.18, 'sine', 0.05); tone(1760, 0.22, 'sine', 0.04, 0.06); }
    else if (n === 'warn') { tone(330, 0.18, 'triangle', 0.06); tone(262, 0.22, 'triangle', 0.05, 0.1); }
    else if (n === 'coin') { tone(988, 0.1, 'square', 0.03); tone(1319, 0.18, 'square', 0.03, 0.08); }
    else if (n === 'win') { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.35, 'sine', 0.06, i * 0.11); }); }
    else if (n === 'scan') { tone(880, 0.4, 'sine', 0.03); tone(1100, 0.4, 'sine', 0.02, 0.2); }
    else if (n === 'swish') {
      var now = Date.now(); if (now - lastSwish < 140) return; lastSwish = now;
      var a = ac(); if (!a) return;
      var len = 0.12, buf = a.createBuffer(1, Math.floor(a.sampleRate * len), a.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
      var src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
      f.type = 'bandpass'; f.frequency.value = 2400; g.gain.value = 0.05; src.buffer = buf; src.connect(f); f.connect(g); g.connect(a.destination); src.start();
    }
  }
  function setMusic(on) {
    var a = on ? ac() : AC;
    if (!a) return;
    if (on && !musicNode) {
      var g = a.createGain(); g.gain.value = 0.0001; g.connect(a.destination);
      g.gain.exponentialRampToValueAtTime(0.035, a.currentTime + 2);
      var chords = [[261.6, 329.6, 392, 493.9], [220, 277.2, 329.6, 415.3], [246.9, 311.1, 370, 440], [196, 246.9, 293.7, 370]], ci = 0, oscs = [];
      function play() {
        var t = a.currentTime;
        chords[ci % 4].forEach(function (f, i) {
          var o = a.createOscillator(), og = a.createGain(); o.type = 'sine'; o.frequency.value = f / (i === 0 ? 2 : 1);
          og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(0.25, t + 1.2); og.gain.exponentialRampToValueAtTime(0.0001, t + 5.8);
          o.connect(og); og.connect(g); o.start(t); o.stop(t + 6); oscs.push(o);
        });
        ci++;
      }
      play(); var iv = setInterval(play, 5000);
      musicNode = { g: g, iv: iv };
    } else if (!on && musicNode) {
      clearInterval(musicNode.iv); var mg = musicNode.g; mg.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + 0.8); setTimeout(function () { mg.disconnect(); }, 900); musicNode = null;
    }
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) { if (musicNode) setMusic(false); } else if (S.music) setMusic(true); });

  /* ---------- toast ---------- */
  var toastT = 0;
  function toast(msg) { var t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('show'); }, 2600); }

  /* ---------- day, queue and challenges ---------- */
  function unlockedClients() { return G.CLIENTS.filter(function (c) { return c.lv <= level(); }); }
  function newDay() {
    var R = G.rng(S.seed + S.day * 7919), pool = unlockedClients().slice(), n = level() >= 3 ? 4 : 3, q = [];
    if (S.day === 1) pool = ['maya', 'sophia', 'amelia'].map(function (id) { return byId(G.CLIENTS, id); });
    for (var i = 0; i < n; i++) {
      if (!pool.length) pool = unlockedClients().slice();
      var c = S.day === 1 ? pool.pop() : pool.splice(Math.floor(R() * pool.length), 1)[0];
      var extra = [];
      if (S.day > 2 && R() < Math.min(0.15 + S.day * 0.04, 0.6)) {
        var opts = ['dehydration', 'dullness', 'uneven', 'texture'].filter(function (k) { return c.concerns.indexOf(k) < 0; });
        if (c.type === 'sensitive') opts = opts.filter(function (k) { return k !== 'texture'; });
        if (opts.length) extra.push(opts[Math.floor(R() * opts.length)]);
      }
      q.push({ cid: c.id, seed: Math.floor(R() * 1e9), sev: Math.min(0.85 + (S.day - 1) * 0.05 + (level() - 1) * 0.04, 1.35), extra: extra, done: false });
    }
    S.queue = q;
    var cs = G.CHALLENGES.slice(), list = [];
    for (i = 0; i < 2; i++) { var ch = cs.splice(Math.floor(R() * cs.length), 1)[0]; list.push({ id: ch.id, prog: 0, done: false }); }
    S.ch = { day: S.day, list: list };
    save();
  }
  if (!S.queue.length || S.ch.day !== S.day) newDay();

  /* ---------- session state ---------- */
  var sess = null;
  function clientFor(entry) {
    var b = byId(G.CLIENTS, entry.cid), c = {};
    for (var k in b) c[k] = b[k];
    c.concerns = b.concerns.concat(entry.extra || []);
    return c;
  }
  function startSession(i) {
    var e = S.queue[i]; if (!e || e.done) return;
    var c = clientFor(e), cond = G.makeCond(c, e.seed, e.sev);
    sess = { qi: i, c: c, cond: cond, init: G.cloneCond(cond), phase: 'arrive', t0: performance.now(), scanned: false, scanT: -1, inspected: {}, region: null,
      magnifier: false, typeGuess: null, ticks: {}, tool: null, prod: {}, led: { color: 'blue', run: 0, colorsUsed: {} }, mask: { id: null, stage: 'none', cov: 0, t: 0 },
      used: {}, prodsUsed: {}, notes: {}, issues: { unsuitable: [], aggressive: [], unnecessary: [], order: [] }, maxPhase: 0, log: [], speech: '', speechT: 0, winceT: 0,
      progress: 0, beforeImg: null, cleanseCirc: 0.5, patchCount: 0, initGrime: G.avgReg(cond, 'grime'), exfWarned: {}, holding: false, finished: false, pts: [] };
    sess.beforeImg = snapshot(sess.init, 0);
    say(c.hello, 4.5);
    go('room');
    sfx('pick');
  }
  function snapshot(cond, mood) {
    var cv = document.createElement('canvas'); cv.width = 360; cv.height = 440;
    var x = cv.getContext('2d'); G.drawPortrait(x, sess.c, cond, { chair: false, t: 0, mood: mood });
    return cv.toDataURL('image/png');
  }
  function say(text, secs) { if (!sess) return; sess.speech = text; sess.speechT = performance.now() + (secs || 3) * 1000; var b = $('#bubble'); if (b) { b.textContent = text; b.classList.remove('hide'); } }
  function note(key, text, kind) {
    if (!sess || sess.notes[key]) return false;
    sess.notes[key] = 1; sess.log.unshift({ text: text, kind: kind || 'good' });
    if (kind === 'warn') sfx('warn');
    renderPanel(); return true;
  }
  function issue(type, key, text) {
    if (sess.issues[type].indexOf(key) > -1) return;
    sess.issues[type].push(key);
    note(type + ':' + key, text, type === 'unnecessary' || type === 'order' ? 'tip' : 'warn');
  }

  /* ---------- analysis ---------- */
  function runScan() {
    if (!sess || sess.scanned || sess.scanT >= 0) return;
    sess.scanT = 0; sfx('scan'); say('Ooh, that tickles a little!', 2);
  }
  function inspect(reg) {
    sess.region = reg; sess.inspected[reg] = 1; sfx('tap'); renderPanel();
  }
  function trueConcerns() { return sess.c.concerns.slice(); }
  function makeReport() {
    var tc = trueConcerns(), right = 0, wrong = 0;
    G.CONC_KEYS.forEach(function (k) { if (sess.ticks[k]) { if (tc.indexOf(k) > -1) right++; else wrong++; } });
    sess.report = { typeOk: sess.typeGuess === sess.c.type, right: right, wrong: wrong, total: tc.length, acc: clamp((right - wrong * 0.5) / tc.length, 0, 1) };
    sess.phase = 'report'; sfx('spark'); renderAll();
  }
  function planFor(c) {
    var has = function (k) { return c.concerns.indexOf(k) > -1; }, steps = [], tools = S.tools;
    var suit = function (cat) { var o = G.PRODUCTS.filter(function (p) { return p.cat === cat && owns('products', p.id) && fits(p, c); }); return o.length ? o[0].name : null; };
    var best = function (cat, ids) { for (var i = 0; i < ids.length; i++) { var p = byId(G.PRODUCTS, ids[i]); if (p && owns('products', p.id) && fits(p, c)) return p.name; } return suit(cat); };
    var line = function (tool, text) { var t = byId(G.TOOLS, tool), ok = tools.indexOf(tool) > -1; steps.push({ tool: tool, text: text, locked: !ok, name: t.name }); };
    line('cleanse', 'Cleanse with ' + (best('cleanser', c.type === 'oily' ? ['foamcl', 'gelcl'] : c.type === 'combination' ? ['gelcl'] : ['creamcl', 'balmcl']) || 'a gentle cleanser'));
    if ((has('dryness') || has('texture') || has('dullness')) && c.type !== 'sensitive') line('exfol', 'One light exfoliation pass with ' + (best('exfoliant', c.type === 'dry' || c.type === 'mature' ? ['lactic', 'enzyme'] : ['enzyme']) || 'a gentle exfoliant'));
    if (has('texture') && c.type === 'sensitive') line('exfol', 'A single, very light pass with Gentle Enzyme Polish only');
    if (has('acne')) line('pimple', 'Patch each blemish');
    if (has('blackheads') || has('pores') || has('congestion')) line('blackhead', 'Glide the pore wand over the nose and chin');
    if (has('redness') || has('irritation')) line('cool', 'Calm red areas with the cooling wand');
    if (has('acne') && !has('redness')) line('led', 'Blue LED session');
    else if (has('lines') || has('dullness')) line('led', 'Red LED session');
    else if (has('redness') || has('uneven')) line('led', 'Green LED session');
    if (has('dehydration') || has('dullness') || has('dryness') || has('lines')) line('hydra', 'Mist with ' + (best('toner', ['essence', 'rose']) || 'a hydrating mist'));
    if (has('oil') || has('congestion') || has('pores')) line('mask', 'Purifying Clay Mask');
    else if (has('redness') || has('irritation')) line('mask', 'Soothing Gel Mask');
    else if (has('dehydration') || has('dryness')) line('mask', 'Hydrating Sheet Mask');
    var ser = has('redness') || has('irritation') ? ['cica'] : has('oil') || has('pores') || has('blackheads') || has('acne') ? ['nia'] : has('lines') ? ['peptide', 'ha'] : has('uneven') || has('dullness') ? ['vitc', 'ha'] : ['ha'];
    line('serum', 'Apply ' + (best('serum', ser) || 'a suitable serum'));
    line('moist', 'Moisturise with ' + (best('moisturiser', c.type === 'dry' || c.type === 'mature' ? ['richcream', 'balm'] : c.type === 'sensitive' ? ['balm', 'gelcream'] : ['gelcream']) || 'a suitable moisturiser'));
    line('spf', 'Finish with ' + (best('sunscreen', c.type === 'oily' || c.type === 'combination' ? ['fluid', 'mineral'] : c.type === 'dry' || c.type === 'mature' ? ['dewy', 'mineral'] : ['mineral']) || 'sunscreen'));
    return steps;
  }
  function fits(p, c) { return p.types.indexOf('all') > -1 || p.types.indexOf(c.type) > -1; }

  /* ---------- canvas, pointer and the treatment loop ---------- */
  var cv = $('#face'), ctx = cv.getContext('2d'), dpr = 1, scale = 1, parts = [], ptr = { x: -99, y: -99, over: false, down: false, lx: 0, ly: 0, ang: null, turn: 0 }, raf = 0, last = 0;
  function fit() {
    var box = $('#stagebox'); if (!box) return;
    var w = Math.min(box.clientWidth - 8, 470); if (w < 200) w = 200;
    dpr = Math.min(window.devicePixelRatio || 1, 2); scale = w / 360;
    cv.style.width = w + 'px'; cv.style.height = (w * 440 / 360) + 'px';
    cv.width = Math.round(w * dpr); cv.height = Math.round(w * 440 / 360 * dpr);
  }
  window.addEventListener('resize', function () { if (screen === 'room') fit(); });
  function local(ev) { var r = cv.getBoundingClientRect(); return { x: (ev.clientX - r.left) / r.width * 360, y: (ev.clientY - r.top) / r.height * 440 }; }
  function faceHit(x, y) { var p = G.facePath(sess.c.look); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); var r = ctx.isPointInPath(p, x, y); ctx.restore(); return r; }

  function spawn(type, x, y, n, extra) {
    if (reduce.matches && n > 2) n = 2;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * PI * 2, sp = 10 + Math.random() * 30, p = { type: type, x: x + (Math.random() - 0.5) * 16, y: y + (Math.random() - 0.5) * 16, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, max: 0.6 + Math.random() * 0.7, r: 2 + Math.random() * 4, c: extra || '' };
      if (type === 'mist') { p.vy = 20 + Math.random() * 40; p.vx = (Math.random() - 0.5) * 50; p.r = 1.2 + Math.random() * 1.8; }
      if (type === 'bubble') { p.vy = -8 - Math.random() * 10; p.r = 2 + Math.random() * 5; p.max = 0.9 + Math.random() * 0.8; }
      if (type === 'ring') { p.vx = p.vy = 0; p.x = x; p.y = y; p.r = 4; p.max = 0.6; }
      if (type === 'cream' || type === 'drop' || type === 'veil') { p.vx *= 0.15; p.vy *= 0.15; p.max = 1 + Math.random() * 0.6; p.r = type === 'drop' ? 2.5 + Math.random() * 2 : 6 + Math.random() * 6; }
      parts.push(p);
    }
    if (parts.length > 420) parts.splice(0, parts.length - 420);
  }
  function drawParts(c, dt) {
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i]; p.life += dt;
      if (p.life > p.max) { parts.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; var a = 1 - p.life / p.max;
      c.save();
      if (p.type === 'bubble') { c.strokeStyle = 'rgba(255,255,255,' + (0.9 * a) + ')'; c.fillStyle = 'rgba(255,255,255,' + (0.35 * a) + ')'; c.lineWidth = 1; c.beginPath(); c.arc(p.x, p.y, p.r, 0, PI * 2); c.fill(); c.stroke(); }
      else if (p.type === 'mist') { c.fillStyle = 'rgba(170,215,245,' + (0.85 * a) + ')'; c.beginPath(); c.arc(p.x, p.y, p.r, 0, PI * 2); c.fill(); }
      else if (p.type === 'frost') { c.strokeStyle = 'rgba(210,240,255,' + a + ')'; c.lineWidth = 1.2; var s = p.r; c.beginPath(); c.moveTo(p.x - s, p.y); c.lineTo(p.x + s, p.y); c.moveTo(p.x, p.y - s); c.lineTo(p.x, p.y + s); c.moveTo(p.x - s * 0.7, p.y - s * 0.7); c.lineTo(p.x + s * 0.7, p.y + s * 0.7); c.moveTo(p.x + s * 0.7, p.y - s * 0.7); c.lineTo(p.x - s * 0.7, p.y + s * 0.7); c.stroke(); }
      else if (p.type === 'spark') { c.fillStyle = 'rgba(226,196,139,' + a + ')'; c.beginPath(); c.arc(p.x, p.y, p.r * 0.6, 0, PI * 2); c.fill(); }
      else if (p.type === 'flake') { c.fillStyle = 'rgba(250,244,236,' + a + ')'; c.fillRect(p.x, p.y, p.r * 0.8, p.r * 0.5); p.vy += 60 * dt; }
      else if (p.type === 'ring') { c.strokeStyle = 'rgba(195,154,82,' + a + ')'; c.lineWidth = 2; c.beginPath(); c.arc(p.x, p.y, p.r + p.life * 40, 0, PI * 2); c.stroke(); }
      else if (p.type === 'cream') { c.fillStyle = 'rgba(255,252,246,' + (0.7 * a) + ')'; c.beginPath(); c.ellipse(p.x, p.y, p.r * 1.4, p.r * 0.7, 0.4, 0, PI * 2); c.fill(); }
      else if (p.type === 'veil') { c.fillStyle = 'rgba(255,255,255,' + (0.5 * a) + ')'; c.beginPath(); c.arc(p.x, p.y, p.r, 0, PI * 2); c.fill(); }
      else if (p.type === 'drop') { c.fillStyle = (p.c || 'rgba(240,210,140,') + (0.85 * a) + ')'; c.beginPath(); c.arc(p.x, p.y, p.r, 0, PI * 2); c.fill(); c.fillStyle = 'rgba(255,255,255,' + (0.7 * a) + ')'; c.beginPath(); c.arc(p.x - p.r * 0.3, p.y - p.r * 0.3, p.r * 0.3, 0, PI * 2); c.fill(); }
      c.restore();
    }
  }

  function regionsNear(x, y, R) {
    var out = [];
    G.REG_KEYS.forEach(function (k) {
      var r = G.REG[k], d = Math.pow((x - r.x) / (r.rx + R * 0.7), 2) + Math.pow((y - r.y) / (r.ry + R * 0.7), 2);
      if (d < 1) out.push({ k: k, w: clamp(1.15 - d, 0.2, 1) });
    });
    return out;
  }
  function marksNear(x, y, R, kinds) { return sess.cond.marks.filter(function (m) { return kinds.indexOf(m.k) > -1 && m.v > 0 && Math.hypot(m.x - x, m.y - y) < R + (m.r || 0) * 0.5; }); }
  function bump(m, amt) { m.v = clamp(m.v - amt, 0, 1); }
  function curTool() { return sess && sess.tool ? byId(G.TOOLS, sess.tool) : null; }
  function curProd(t) { return t && t.cat && sess.prod[t.cat] ? byId(G.PRODUCTS, sess.prod[t.cat]) : null; }

  function firstUse(t, p) {
    var c = sess.c, key = t.id + (p ? ':' + p.id : '');
    if (sess.used[key]) return;
    sess.used[key] = 0.0001;
    if (p) sess.prodsUsed[p.id] = 1;
    /* order */
    var ph = t.phase;
    if (ph) {
      if (t.id !== 'cleanse' && !usedTool('cleanse') && ph >= 2) issue('order', 'precleanse', 'Try cleansing first, so treatments go onto clean skin.');
      else if (t.id === 'cleanse' && sess.maxPhase > 1) issue('order', 'lateclean', 'Cleansing works best at the start. Later products are being washed away.');
      else if (sess.maxPhase === 6 && t.id !== 'spf') issue('order', 'afterspf', 'Sunscreen is the final step, so it can protect everything underneath.');
      else if (ph <= 3 && sess.maxPhase >= 5) issue('order', 'aftermoist', 'Treatments work best before moisturiser, so they can reach the skin.');
      else if (t.id === 'exfol' && sess.maxPhase >= 3) issue('order', 'lateexf', 'Exfoliate right after cleansing, before treatments and serums.');
      sess.maxPhase = Math.max(sess.maxPhase, ph);
    }
    /* suitability */
    if (p && !fits(p, c)) {
      var alt = G.PRODUCTS.filter(function (q) { return q.cat === p.cat && owns('products', q.id) && fits(q, c); })[0];
      issue('unsuitable', p.id, p.name + ' is made for ' + p.types.join(', ') + ' skin. ' + c.name + ' has ' + c.type + ' skin' + (alt ? ', so ' + alt.name + ' would suit her better.' : '. Look for a better match on the shelf.').replace('her', c.id === 'kai' ? 'him' : 'her'));
      say(c.type === 'oily' || c.type === 'combination' ? 'Hmm, that feels a little heavy on my skin.' : 'Hmm, that feels a bit tight.', 2.5);
    }
    if (t.id === 'exfol' && c.type === 'sensitive' && p && !p.gentle) issue('unsuitable', 'exf-sens', 'Sensitive skin needs the gentlest exfoliant, or none at all. Gentle Enzyme Polish is kinder.');
    /* relevance */
    var helps = (t.helps || []).concat(p && p.helps ? p.helps : []);
    var relevant = helps.some(function (h) { return c.concerns.indexOf(h) > -1; });
    if (!t.essential && helps.length && !relevant && !(p && p.id === 'ha')) {
      issue('unnecessary', key, c.name + ' doesn’t have ' + helps.map(function (h) { return G.CONC[h].name.toLowerCase(); }).slice(0, 2).join(' or ') + ', so ' + (p ? p.name : t.name) + ' isn’t really needed.');
    } else if (relevant && !(p && !fits(p, c)) && !(t.id === 'exfol' && c.type === 'sensitive' && p && !p.gentle)) note('good:' + key, 'Good choice. ' + (p ? p.name : t.name) + ' suits ' + c.name + '’s ' + helps.filter(function (h) { return c.concerns.indexOf(h) > -1; }).map(function (h) { return G.CONC[h].name.toLowerCase(); }).join(' and ') + '.', 'good');
  }
  function usedTool(id) { for (var k in sess.used) if (k === id || k.indexOf(id + ':') === 0) return true; return false; }

  /* applies a tool at a point. k is the amount of work done (distance or time) */
  function applyAt(t, x, y, k) {
    var p = curProd(t), c = sess.c, C = sess.cond, R = t.r || 30, regs = regionsNear(x, y, R), unsuit = p && !fits(p, c);
    var keyU = t.id + (p ? ':' + p.id : ''); sess.used[keyU] = (sess.used[keyU] || 0) + k;
    if (t.id === 'cleanse') {
      var circ = sess.cleanseCirc, eff = k * (0.35 + 0.65 * circ) * (p && p.fx && p.fx.grime ? p.fx.grime : 1);
      regs.forEach(function (r) { var s = C.regs[r.k]; s.grime = clamp(s.grime - 0.55 * eff * r.w, 0, 1); s.oil = clamp(s.oil - (p && p.fx ? p.fx.oil : 0.2) * eff * r.w, 0, 1); if (unsuit && p.fx && p.fx.harsh) s.dry = clamp(s.dry + 0.08 * eff * r.w, 0, 1); });
      marksNear(x, y, R, ['bump']).forEach(function (m) { if (c.concerns.indexOf('congestion') > -1) bump(m, 0.08 * eff); });
      if (Math.random() < 0.9) spawn('bubble', x, y, 3);
      sfx('swish');
      if (circ < 0.3 && (sess.used[keyU] || 0) > 0.8 && !sess.notes.circles) note('circles', 'Tip: small circular movements cleanse much better than straight lines.', 'tip');
    } else if (t.id === 'blackhead') {
      var f = usedTool('cleanse') ? 1 : 0.5;
      marksNear(x, y, R, ['bh']).forEach(function (m) { bump(m, 0.9 * k * f); if (m.v < 0.05 && !m.burst) { m.burst = 1; spawn('spark', m.x, m.y, 2); } });
      marksNear(x, y, R, ['pore']).forEach(function (m) { bump(m, 0.28 * k * f); });
      marksNear(x, y, R, ['bump']).forEach(function (m) { if (c.concerns.indexOf('congestion') > -1) bump(m, 0.3 * k * f); });
      if (Math.random() < 0.3) spawn('ring', x, y, 1);
    } else if (t.id === 'exfol') {
      var gentle = p && p.gentle, limit = (c.type === 'sensitive' ? 0.6 : 1.4) * (gentle ? 1.6 : 1);
      marksNear(x, y, R, ['flake']).forEach(function (m) { var before = m.v; bump(m, 1.1 * k); if (before > 0.3 && Math.random() < 0.4) spawn('flake', m.x, m.y, 3); });
      marksNear(x, y, R, ['bump']).forEach(function (m) { bump(m, 0.55 * k); });
      marksNear(x, y, R, ['tone']).forEach(function (m) { bump(m, 0.12 * k); });
      if (p && p.fx && p.fx.pores) marksNear(x, y, R, ['bh', 'pore']).forEach(function (m) { bump(m, 0.3 * k); });
      regs.forEach(function (r) {
        var s = C.regs[r.k]; s.dull = clamp(s.dull - 0.3 * k * r.w, 0, 1); s.dry = clamp(s.dry - 0.22 * k * r.w, 0, 1); s.exf += k * r.w;
        if (s.exf > limit && !sess.exfWarned[r.k]) {
          sess.exfWarned[r.k] = 1;
          C.marks.push({ k: 'irr', x: G.REG[r.k].x + (Math.random() - 0.5) * 16, y: G.REG[r.k].y + (Math.random() - 0.5) * 10, r: 13, v: 0.9, reg: r.k, patch: 0, seed: Math.random() });
          s.dry = clamp(s.dry + 0.15, 0, 1);
          issue('aggressive', r.k, 'That’s enough exfoliation for the ' + G.REG[r.k].name.toLowerCase() + '. Over-exfoliating can leave skin red and irritated.');
          sess.winceT = performance.now() + 1600; say('Ow, that’s starting to sting!', 2.2);
        }
      });
      if (Math.random() < 0.5) spawn('flake', x, y, 1);
      sfx('swish');
    } else if (t.id === 'hydra') {
      var boost = p && p.fx && p.fx.hydro ? p.fx.hydro : 1;
      regs.forEach(function (r) { var s = C.regs[r.k]; s.hydro = clamp(s.hydro + 0.55 * k * r.w * boost, 0, 1); s.dull = clamp(s.dull - 0.25 * k * r.w * boost, 0, 1); s.mist += k; if (p && p.fx && p.fx.oil) s.oil = clamp(s.oil - 0.12 * k * r.w, 0, 1); });
      marksNear(x, y, R, ['flake']).forEach(function (m) { bump(m, 0.12 * k); });
      if (p && p.fx && p.fx.calm) marksNear(x, y, R, ['red', 'irr']).forEach(function (m) { bump(m, 0.12 * k); });
      marksNear(x, y, R, ['line']).forEach(function (m) { bump(m, 0.06 * k); });
      spawn('mist', x + (Math.random() - 0.5) * 30, y - 30, 3);
    } else if (t.id === 'cool') {
      marksNear(x, y, R, ['red']).forEach(function (m) { bump(m, 0.7 * k); });
      marksNear(x, y, R, ['irr']).forEach(function (m) { bump(m, 0.55 * k); });
      if (Math.random() < 0.6) spawn('frost', x, y, 2);
    } else if (t.id === 'serum') {
      var h = p ? p.id : 'ha';
      regs.forEach(function (r) {
        var s = C.regs[r.k]; s.serum = clamp(s.serum + 0.7 * k * r.w, 0, 1);
        if (h === 'ha') { s.hydro = clamp(s.hydro + 0.4 * k * r.w, 0, 1); s.dull = clamp(s.dull - 0.12 * k * r.w, 0, 1); }
        if (h === 'nia') s.oil = clamp(s.oil - 0.3 * k * r.w, 0, 1);
        if (h === 'vitc') s.dull = clamp(s.dull - 0.4 * k * r.w, 0, 1);
        if (h === 'peptide') s.hydro = clamp(s.hydro + 0.15 * k * r.w, 0, 1);
      });
      if (h === 'nia') marksNear(x, y, R, ['pore', 'bh', 'tone', 'bump', 'acne']).forEach(function (m) { bump(m, (m.k === 'pore' ? 0.3 : m.k === 'acne' ? 0.05 : 0.12) * k); });
      if (h === 'cica') marksNear(x, y, R, ['red', 'irr']).forEach(function (m) { bump(m, 0.4 * k); });
      if (h === 'vitc') { marksNear(x, y, R, ['tone']).forEach(function (m) { bump(m, 0.32 * k); }); if (c.type === 'sensitive') marksNear(x, y, R, ['red']).forEach(function (m) { m.v = clamp(m.v + 0.05 * k, 0, 1); }); }
      if (h === 'peptide') marksNear(x, y, R + 10, ['line']).forEach(function (m) { bump(m, 0.3 * k); });
      if (h === 'ha') marksNear(x, y, R + 10, ['line']).forEach(function (m) { bump(m, 0.08 * k); });
      if (Math.random() < 0.5) spawn('drop', x, y, 1, p ? 'rgba(' + parseInt(p.color.slice(1, 3), 16) + ',' + parseInt(p.color.slice(3, 5), 16) + ',' + parseInt(p.color.slice(5, 7), 16) + ',' : '');
    } else if (t.id === 'moist') {
      regs.forEach(function (r) {
        var s = C.regs[r.k]; s.moist = clamp(s.moist + 0.8 * k * r.w, 0, 1); s.hydro = clamp(s.hydro + 0.3 * k * r.w, 0, 1); s.dry = clamp(s.dry - 0.4 * k * r.w * (p && p.fx && p.fx.rich ? 1.3 : 1), 0, 1);
        if (unsuit && p.fx && p.fx.rich) s.oil = clamp(s.oil + 0.2 * k * r.w, 0, 1);
      });
      marksNear(x, y, R, ['flake']).forEach(function (m) { bump(m, 0.4 * k); });
      marksNear(x, y, R + 8, ['line']).forEach(function (m) { bump(m, 0.12 * k); });
      if (p && p.fx && p.fx.calm) marksNear(x, y, R, ['red', 'irr']).forEach(function (m) { bump(m, 0.15 * k); });
      if (Math.random() < 0.5) spawn('cream', x, y, 1);
    } else if (t.id === 'spf') {
      regs.forEach(function (r) { var s = C.regs[r.k]; s.spf = clamp(s.spf + 0.85 * k * r.w, 0, 1); if (p && p.id === 'dewy') s.hydro = clamp(s.hydro + 0.08 * k * r.w, 0, 1); });
      if (Math.random() < 0.5) spawn('veil', x, y, 1);
    }
    if (unsuit) regs.forEach(function (r) { var s = C.regs[r.k]; if (c.type === 'oily' || c.type === 'combination') s.oil = clamp(s.oil + 0.03 * k, 0, 1); else s.dry = clamp(s.dry + 0.03 * k, 0, 1); });
  }

  function tapAt(x, y) {
    var t = curTool();
    if (!t || t.id !== 'pimple') return;
    var hit = null, bd = 1e9;
    sess.cond.marks.forEach(function (m) { if (m.k === 'acne' && !m.patch) { var d = Math.hypot(m.x - x, m.y - y); if (d < 16 && d < bd) { bd = d; hit = m; } } });
    firstUse(t, null);
    if (hit) { hit.patch = 1; hit.pt = performance.now(); sess.patchCount++; spawn('ring', hit.x, hit.y, 1); spawn('spark', hit.x, hit.y, 4); sfx('spark'); sess.used.pimple = (sess.used.pimple || 0) + 1; }
    else { sfx('tap'); if (!marksNear(x, y, 40, ['acne']).length && !sess.notes.nospot) note('nospot', 'No blemish there. Tap right on top of a red spot.', 'tip'); }
  }

  function startLed() {
    var t = byId(G.TOOLS, 'led'); if (sess.led.run > 0 || sess.mask.stage !== 'none') return;
    var col = G.LED[sess.led.color], c = sess.c;
    firstUse(t, null);
    sess.led.run = 6; sess.led.colorsUsed[sess.led.color] = 1;
    var rel = col.helps.some(function (h) { return c.concerns.indexOf(h) > -1; });
    if (!rel) issue('unnecessary', 'led-' + sess.led.color, col.name + ' light is for ' + col.helps.map(function (h) { return G.CONC[h].name.toLowerCase(); }).join(' and ') + '. ' + c.name + ' would benefit more from another colour.');
    else note('led-' + sess.led.color, col.name + ' light is a great match. ' + col.purpose, 'good');
    say('This is so relaxing…', 3); sfx('scan'); renderOpts();
  }
  function maskApply() {
    var t = byId(G.TOOLS, 'mask'), p = curProd(t);
    if (!p) { toast('Choose a mask first'); return; }
    if (sess.mask.stage !== 'none' || sess.led.run > 0) return;
    firstUse(t, p);
    sess.mask = { id: p.id, stage: 'on', cov: 0, t: 6 };
    say('Ooh, that feels cool.', 2.5); sfx('pick'); renderOpts();
  }
  function maskRemove() {
    if (sess.mask.stage !== 'ready') return;
    var p = byId(G.PRODUCTS, sess.mask.id), c = sess.c, C = sess.cond, unsuit = !fits(p, c);
    sess.mask.stage = 'off';
    G.REG_KEYS.forEach(function (k) {
      var s = C.regs[k];
      if (p.id === 'clay') { s.oil = clamp(s.oil - 0.5, 0, 1); s.grime = clamp(s.grime - 0.3, 0, 1); if (unsuit) s.dry = clamp(s.dry + 0.3, 0, 1); }
      if (p.id === 'sheet') { s.hydro = clamp(s.hydro + 0.4, 0, 1); s.dull = clamp(s.dull - 0.3, 0, 1); s.dry = clamp(s.dry - 0.2, 0, 1); }
    });
    C.marks.forEach(function (m) {
      if (p.id === 'clay' && (m.k === 'bh' || m.k === 'pore' || m.k === 'bump')) m.v *= m.k === 'bh' ? 0.55 : 0.7;
      if (p.id === 'sheet' && (m.k === 'flake' || m.k === 'line')) m.v *= 0.7;
      if (p.id === 'gelmask' && (m.k === 'red' || m.k === 'irr')) m.v *= 0.5;
    });
    sess.used['mask:' + p.id] = (sess.used['mask:' + p.id] || 0) + 1;
    say(p.id === 'clay' ? 'My skin feels so fresh and clean!' : 'Mmm, so soft!', 2.5); sfx('spark'); renderOpts();
  }

  /* ---------- progress ---------- */
  function concernImprove() {
    var cs = sess.c.concerns, s = 0;
    cs.forEach(function (k) { s += G.improveOf(sess.init, sess.cond, k); });
    return cs.length ? s / cs.length : 1;
  }
  function measures() {
    var C = sess.cond, cle = clamp(1 - G.avgReg(C, 'grime') / Math.max(0.01, sess.initGrime), 0, 1);
    var moi = clamp(G.avgReg(C, 'moist') / 0.75, 0, 1), spf = clamp(G.avgReg(C, 'spf') / 0.8, 0, 1), conc = concernImprove();
    return { cle: cle, moi: moi, spf: spf, conc: conc, p: 0.15 * cle + 0.55 * conc + 0.12 * moi + 0.18 * spf };
  }

  var lastPanel = 0;
  function frame(ts) {
    raf = 0;
    if (screen !== 'room' || !sess) return;
    var dt = Math.min(0.05, (ts - (last || ts)) / 1000); last = ts;
    var now = performance.now(), t = (now - sess.t0) / 1000, C = sess.cond;
    /* timed things */
    if (sess.scanT >= 0 && !sess.scanned) { sess.scanT += dt; if (sess.scanT >= 2.2) { sess.scanned = true; sess.scanT = -1; sfx('spark'); say('So, what do you see?', 2.5); renderAll(); } }
    C.marks.forEach(function (m) { if (m.k === 'acne' && m.patch && m.pt) { var e = (now - m.pt) / 1000; m.v = Math.max(0.12, 1 - e / 2.2); if (e > 2.2) m.v = 0.12; } });
    if (sess.led.run > 0) {
      sess.led.run -= dt; var col = sess.led.color, w = dt * 0.2;
      C.marks.forEach(function (m) {
        if (col === 'blue' && m.k === 'acne') m.v = clamp(m.v - w * 0.8, m.patch ? 0.05 : 0.2, 1);
        if (col === 'red' && m.k === 'line') m.v = clamp(m.v - w, 0, 1);
        if (col === 'green' && (m.k === 'red' || m.k === 'tone' || m.k === 'irr')) m.v = clamp(m.v - w * 0.9, 0, 1);
      });
      G.REG_KEYS.forEach(function (k) { var s = C.regs[k]; if (col === 'blue') s.oil = clamp(s.oil - w * 0.3, 0, 1); if (col === 'red') s.dull = clamp(s.dull - w * 0.5, 0, 1); });
      if (sess.led.run <= 0) { sess.led.run = 0; sfx('spark'); say('That was lovely!', 2); renderOpts(); }
    }
    if (sess.mask.stage === 'on') { sess.mask.cov = Math.min(1, sess.mask.cov + dt * 1.2); sess.mask.t -= dt; if (sess.mask.t <= 0) { sess.mask.stage = 'ready'; sfx('tap'); renderOpts(); } }
    else if (sess.mask.stage === 'off') { sess.mask.cov -= dt * 1.4; if (sess.mask.cov <= 0) { sess.mask = { id: null, stage: 'none', cov: 0, t: 0 }; renderOpts(); } }
    if (sess.holding && ptr.down && sess.phase === 'treat') { var tl = curTool(); if (tl && tl.id === 'hydra' && faceHit(ptr.x, ptr.y)) { firstUse(tl, curProd(tl)); applyAt(tl, ptr.x, ptr.y, dt * 0.9); } }
    /* speech */
    if (sess.speech && now > sess.speechT) { sess.speech = ''; $('#bubble').classList.add('hide'); }
    /* draw */
    var m = measures(); sess.progress = m.p;
    var mood = now < sess.winceT ? -0.7 : sess.phase === 'arrive' ? 0.35 : m.p > 0.7 ? 0.9 : m.p > 0.4 ? 0.45 : 0.1;
    var closed = sess.led.run > 0 || sess.mask.stage === 'on' || sess.mask.stage === 'ready' || (sess.holding && ptr.down && sess.tool === 'hydra' && ptr.y < 260);
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    ctx.clearRect(0, 0, 360, 440);
    G.drawPortrait(ctx, sess.c, C, { chair: true, t: t, mood: mood, closed: closed, overlay: overlay(t), effects: function (c) { drawParts(c, dt); } });
    drawUI(t);
    if (now - lastPanel > 250 && sess.phase === 'treat') { lastPanel = now; updateLive(m); }
    raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }

  function overlay(t) {
    return function (c) {
      if (sess.led.run > 0) {
        var col = G.LED[sess.led.color].color, pulse = 0.5 + 0.5 * Math.sin(t * 4);
        c.fillStyle = 'rgba(255,255,255,0.32)'; c.fillRect(60, 60, 240, 320);
        var g = c.createRadialGradient(180, 220, 20, 180, 220, 180); g.addColorStop(0, G.hexA(col, 0.35 + 0.15 * pulse)); g.addColorStop(1, G.hexA(col, 0.12));
        c.fillStyle = g; c.fillRect(60, 60, 240, 320);
        c.fillStyle = G.hexA(col, 0.85);
        for (var y = 100; y < 360; y += 17) for (var x = 82; x < 280; x += 17) { if (Math.hypot(x - 136, y - 203) < 26 || Math.hypot(x - 224, y - 203) < 26) continue; c.beginPath(); c.arc(x + ((y / 17) % 2) * 8, y, 2.2, 0, PI * 2); c.fill(); }
      }
      if (sess.mask.stage !== 'none') {
        var p = byId(G.PRODUCTS, sess.mask.id), cov = clamp(sess.mask.cov, 0, 1);
        c.save();
        c.beginPath(); c.rect(50, 60, 260, 320 * cov + 10); c.clip();
        var path = new Path2D(); path.rect(50, 60, 260, 330);
        [[136, 203, 27, 15], [224, 203, 27, 15], [180, 307, 33, 14], [180, 266, 12, 7]].forEach(function (h) { path.moveTo(h[0] + h[2], h[1]); path.ellipse(h[0], h[1], h[2], h[3], 0, 0, PI * 2); });
        c.fillStyle = p.id === 'clay' ? 'rgba(160,178,146,0.94)' : p.id === 'sheet' ? 'rgba(246,248,252,0.86)' : 'rgba(185,225,240,0.66)';
        c.fill(path, 'evenodd');
        if (p.id === 'clay') { c.fillStyle = 'rgba(120,140,108,0.35)'; var R = G.rng(5); for (var i = 0; i < 160; i++) { c.beginPath(); c.arc(70 + R() * 220, 80 + R() * 290, 0.8 + R(), 0, PI * 2); c.fill(); } }
        if (p.id === 'sheet') { c.strokeStyle = 'rgba(200,210,225,0.6)'; c.lineWidth = 0.6; for (var yy = 80; yy < 380; yy += 7) { c.beginPath(); c.moveTo(60, yy); c.lineTo(300, yy + 3); c.stroke(); } }
        if (p.id === 'gelmask') { c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.ellipse(140, 150, 40, 12, -0.3, 0, PI * 2); c.fill(); }
        c.restore();
      }
    };
  }

  /* things drawn over the portrait: scanner, region markers, magnifier, tool cursor */
  function drawUI(t) {
    var c = ctx;
    if (sess.scanT >= 0 && !sess.scanned) {
      var y = 70 + (sess.scanT / 2.2) * 300;
      var g = c.createLinearGradient(0, y - 30, 0, y + 4); g.addColorStop(0, 'rgba(195,154,82,0)'); g.addColorStop(1, 'rgba(195,154,82,0.35)');
      c.fillStyle = g; c.fillRect(40, y - 30, 280, 34);
      c.strokeStyle = 'rgba(195,154,82,0.95)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(40, y); c.lineTo(320, y); c.stroke();
      c.fillStyle = 'rgba(195,154,82,0.8)'; c.font = '700 11px Nunito Sans, sans-serif'; c.fillText('SCANNING ' + Math.round(sess.scanT / 2.2 * 100) + '%', 46, y - 8);
    }
    if (sess.scanned && (sess.phase === 'analysis' || sess.phase === 'report')) {
      G.REG_KEYS.forEach(function (k) {
        var r = G.REG[k], f = G.regionFindings(sess.cond, k, false).length, sel = sess.region === k, ins = sess.inspected[k];
        if (!f && !sel) return;
        c.strokeStyle = sel ? 'rgba(58,44,42,0.9)' : ins ? 'rgba(97,119,90,0.8)' : 'rgba(195,154,82,' + (0.55 + 0.35 * Math.sin(t * 3)) + ')';
        c.lineWidth = sel ? 2.5 : 1.8; c.setLineDash(sel ? [] : [5, 4]);
        c.beginPath(); c.ellipse(r.x, r.y, r.rx + 6, r.ry + 6, 0, 0, PI * 2); c.stroke(); c.setLineDash([]);
        if (S.tech.indexOf('pro') > -1 && f) { c.fillStyle = 'rgba(217,143,134,0.12)'; c.beginPath(); c.ellipse(r.x, r.y, r.rx + 6, r.ry + 6, 0, 0, PI * 2); c.fill(); }
      });
    }
    if (ptr.over && sess.phase === 'analysis' && sess.magnifier) {
      var lr = 54, zx = ptr.x, zy = ptr.y;
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
      var px = zx * scale * dpr, py = zy * scale * dpr, LR = lr * scale * dpr, src = LR / 2.2;
      c.beginPath(); c.arc(px, py, LR, 0, PI * 2); c.clip();
      c.drawImage(cv, px - src, py - src, src * 2, src * 2, px - LR, py - LR, LR * 2, LR * 2);
      c.restore();
      c.strokeStyle = '#c39a52'; c.lineWidth = 3; c.beginPath(); c.arc(zx, zy, lr, 0, PI * 2); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 1; c.beginPath(); c.arc(zx, zy, lr - 3, 0, PI * 2); c.stroke();
    }
    if (ptr.over && sess.phase === 'treat' && sess.tool) drawCursor(c, sess.tool, ptr.x, ptr.y, t);
  }
  function drawCursor(c, id, x, y, t) {
    var t2 = byId(G.TOOLS, id), R = t2.r || 18;
    c.save(); c.translate(x, y);
    if (t2.kind === 'brush' || t2.kind === 'hold') { c.strokeStyle = 'rgba(58,44,42,0.35)'; c.lineWidth = 1; c.setLineDash([3, 4]); c.beginPath(); c.arc(0, 0, R, 0, PI * 2); c.stroke(); c.setLineDash([]); }
    if (id === 'cleanse') { c.rotate(ptr.down ? t * 12 : 0); c.fillStyle = '#f2c9c2'; c.beginPath(); c.arc(0, 0, 13, 0, PI * 2); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.4; for (var i = 0; i < 10; i++) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(i) * 11, Math.sin(i) * 11); c.stroke(); } }
    else if (id === 'pimple') { c.strokeStyle = '#c39a52'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 10, 0, PI * 2); c.stroke(); c.beginPath(); c.moveTo(-15, 0); c.lineTo(-6, 0); c.moveTo(6, 0); c.lineTo(15, 0); c.moveTo(0, -15); c.lineTo(0, -6); c.moveTo(0, 6); c.lineTo(0, 15); c.stroke(); }
    else if (id === 'blackhead') { c.fillStyle = '#d8dde3'; c.fillRect(-3, 0, 6, 34); c.strokeStyle = '#c39a52'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, 7, 0, PI * 2); c.stroke(); }
    else if (id === 'exfol') { c.fillStyle = '#f3e6cf'; c.beginPath(); c.arc(0, 0, 14, 0, PI * 2); c.fill(); c.fillStyle = '#d9c4aa'; for (i = 0; i < 14; i++) { c.beginPath(); c.arc(Math.cos(i * 1.7) * 8, Math.sin(i * 2.3) * 8, 1.1, 0, PI * 2); c.fill(); } }
    else if (id === 'hydra') { c.fillStyle = '#e8eef5'; c.fillRect(-7, -40, 14, 26); c.fillStyle = '#9cc7e6'; c.beginPath(); c.arc(0, -14, 5, 0, PI * 2); c.fill(); }
    else if (id === 'cool') { var g = c.createRadialGradient(-4, -4, 1, 0, 0, 13); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#a8cfe6'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 12, 0, PI * 2); c.fill(); c.fillStyle = '#c0c6cc'; c.fillRect(-3, 11, 6, 26); }
    else if (id === 'serum') { c.fillStyle = '#c39a52'; c.fillRect(-5, -38, 10, 12); c.fillStyle = 'rgba(240,220,170,0.9)'; c.fillRect(-3, -26, 6, 22); c.beginPath(); c.arc(0, -2, 3, 0, PI * 2); c.fill(); }
    else if (id === 'moist') { c.rotate(-0.6); c.fillStyle = '#e8d8c2'; c.fillRect(-4, -36, 8, 30); c.fillStyle = '#fffaf2'; c.beginPath(); c.ellipse(0, -2, 9, 6, 0, 0, PI * 2); c.fill(); }
    else if (id === 'spf') { c.rotate(-0.5); c.fillStyle = '#fbf3e4'; c.strokeStyle = '#c39a52'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-9, -40); c.lineTo(9, -40); c.lineTo(5, -6); c.lineTo(-5, -6); c.closePath(); c.fill(); c.stroke(); }
    c.restore();
  }

  cv.addEventListener('pointerdown', function (ev) {
    if (!sess) return;
    ac();
    var p = local(ev); ptr.x = p.x; ptr.y = p.y; ptr.down = true; ptr.lx = p.x; ptr.ly = p.y; ptr.ang = null; ptr.turn = 0; ptr.over = true;
    try { cv.setPointerCapture(ev.pointerId); } catch (e) {}
    if (sess.phase === 'analysis' || sess.phase === 'report') {
      if (!sess.scanned) { if (!sess.notes.scanfirst) { note('scanfirst', 'Run the skin scanner first, then tap areas to inspect them.', 'tip'); } return; }
      var reg = G.regionAt(p.x, p.y); if (reg && faceHit(p.x, p.y)) inspect(reg);
      return;
    }
    if (sess.phase !== 'treat') return;
    var t = curTool();
    if (!t) { if (!sess.notes.picktool) note('picktool', 'Pick a tool from the toolkit first.', 'tip'); return; }
    if (t.cat && t.kind !== 'mask' && !curProd(t)) { toast('Choose a ' + G.CAT_ONE[t.cat] + ' first'); flashOpts(); return; }
    if (t.kind === 'tap') { tapAt(p.x, p.y); return; }
    if (t.kind === 'hold') { sess.holding = true; return; }
    if (t.kind === 'brush' && faceHit(p.x, p.y)) firstUse(t, curProd(t));
  });
  cv.addEventListener('pointermove', function (ev) {
    if (!sess) return;
    var p = local(ev); ptr.x = p.x; ptr.y = p.y; ptr.over = true;
    if (!ptr.down || sess.phase !== 'treat') return;
    var t = curTool(); if (!t || t.kind !== 'brush') return;
    if (t.cat && !curProd(t)) return;
    var dx = p.x - ptr.lx, dy = p.y - ptr.ly, d = Math.hypot(dx, dy);
    if (d < 1.5) return;
    if (t.id === 'cleanse') {
      var a = Math.atan2(dy, dx);
      if (ptr.ang !== null) { var da = a - ptr.ang; while (da > PI) da -= 2 * PI; while (da < -PI) da += 2 * PI; ptr.turn = ptr.turn * 0.85 + Math.abs(da) * 0.15; }
      ptr.ang = a; sess.cleanseCirc = clamp(ptr.turn / 0.35, 0, 1);
    }
    ptr.lx = p.x; ptr.ly = p.y;
    if (!faceHit(p.x, p.y)) return;
    firstUse(t, curProd(t));
    applyAt(t, p.x, p.y, Math.min(d, 30) / 95);
  });
  function up() { ptr.down = false; if (sess) sess.holding = false; }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('pointerleave', function () { ptr.over = false; });
  cv.addEventListener('keydown', function (ev) {
    if (!sess || (sess.phase !== 'analysis' && sess.phase !== 'report') || !sess.scanned) return;
    var i = G.REG_KEYS.indexOf(sess.region);
    if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') { inspect(G.REG_KEYS[(i + 1) % G.REG_KEYS.length]); ev.preventDefault(); }
    if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') { inspect(G.REG_KEYS[(i - 1 + G.REG_KEYS.length) % G.REG_KEYS.length]); ev.preventDefault(); }
  });
  cv.tabIndex = 0;

  /* ---------- icons ---------- */
  var IC = {
    scan: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><path d="M4 12h16"/>',
    cleanse: '<circle cx="12" cy="9" r="5"/><path d="M12 14v7M9.5 6.5l5 5M14.5 6.5l-5 5"/>',
    pimple: '<circle cx="12" cy="12" r="4"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4"/>',
    blackhead: '<circle cx="12" cy="6" r="3"/><path d="M12 9v12"/><path d="M9 21h6"/>',
    exfol: '<circle cx="12" cy="12" r="8"/><circle cx="9" cy="10" r="0.8" fill="currentColor"/><circle cx="14" cy="9" r="0.8" fill="currentColor"/><circle cx="12" cy="14" r="0.8" fill="currentColor"/><circle cx="15.5" cy="13.5" r="0.8" fill="currentColor"/><circle cx="8.5" cy="14.5" r="0.8" fill="currentColor"/>',
    hydra: '<rect x="8" y="9" width="8" height="12" rx="2"/><path d="M10 9V6h4v3M14 6h3"/><path d="M19 3l1-1M20 6h2M19 9l1 1"/>',
    led: '<path d="M12 3a7 8 0 0 0-7 8c0 5 3 10 7 10s7-5 7-10a7 8 0 0 0-7-8z"/><circle cx="9" cy="10" r="1.3"/><circle cx="15" cy="10" r="1.3"/><path d="M9 16h6"/>',
    cool: '<circle cx="12" cy="7" r="4"/><path d="M12 11v10"/><path d="M5 4l1.5 1.5M19 4l-1.5 1.5"/>',
    serum: '<path d="M10 3h4v4h-4z"/><path d="M9 7h6v4l-1 1v6a2 2 0 0 1-4 0v-6l-1-1z"/>',
    mask: '<path d="M5 6c3-2 11-2 14 0 1 6-1 13-7 15-6-2-8-9-7-15z"/><circle cx="9" cy="11" r="1.4"/><circle cx="15" cy="11" r="1.4"/><path d="M10 16h4"/>',
    moist: '<rect x="4" y="11" width="16" height="9" rx="3"/><path d="M6 11V9a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v2"/><path d="M15 4l-3 6"/>',
    spf: '<path d="M8 3h8l-1 15a3 3 0 0 1-6 0z"/><circle cx="12" cy="10" r="2"/><path d="M12 6.5V7M12 13v.5M9 10h-.5M15.5 10H15"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'
  };
  function icon(n, cls) { return '<svg class="' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[n] + '</svg>'; }
  function prodSvg(p) {
    var c = p.color, lab = '#fffdf8', gold = '#c39a52', s;
    if (p.cat === 'cleanser') s = '<rect x="22" y="30" width="36" height="62" rx="10" fill="' + c + '"/><rect x="34" y="14" width="12" height="16" rx="2" fill="' + gold + '"/><path d="M40 14V8h14" stroke="' + gold + '" stroke-width="4" fill="none"/>';
    else if (p.cat === 'toner') s = '<rect x="24" y="34" width="32" height="58" rx="12" fill="' + c + '"/><rect x="33" y="20" width="14" height="14" rx="2" fill="' + gold + '"/><rect x="36" y="10" width="8" height="10" rx="2" fill="#e8dccb"/>';
    else if (p.cat === 'serum') s = '<rect x="26" y="40" width="28" height="52" rx="8" fill="' + c + '"/><rect x="32" y="26" width="16" height="14" rx="3" fill="' + gold + '"/><ellipse cx="40" cy="20" rx="7" ry="9" fill="#2e2a28"/>';
    else if (p.cat === 'moisturiser' || p.cat === 'mask') s = '<rect x="14" y="52" width="52" height="40" rx="12" fill="' + c + '"/><rect x="12" y="40" width="56" height="16" rx="6" fill="' + (p.cat === 'mask' ? '#efe6da' : gold) + '"/>';
    else if (p.cat === 'sunscreen' || p.cat === 'exfoliant') s = '<path d="M24 10h32l-4 70a12 12 0 0 1-24 0z" fill="' + c + '"/><rect x="30" y="80" width="20" height="12" rx="3" fill="' + gold + '"/>';
    return '<svg viewBox="0 0 80 96" aria-hidden="true">' + s + '<rect x="27" y="' + (p.cat === 'moisturiser' || p.cat === 'mask' ? 64 : 52) + '" width="26" height="14" rx="3" fill="' + lab + '" opacity="0.9"/><path d="M31 ' + (p.cat === 'moisturiser' || p.cat === 'mask' ? 71 : 59) + 'h18" stroke="' + gold + '" stroke-width="2"/></svg>';
  }

  /* ---------- treatment room UI ---------- */
  function renderToolbar() {
    var h = '', treat = sess && sess.phase === 'treat', plan = sess && sess.phase === 'treat' && S.tech.indexOf('ai') > -1 ? nextPlanTool() : null;
    G.TOOLS.forEach(function (t) {
      var own = owns('tools', t.id), pressed = sess && sess.tool === t.id;
      var dis = !sess || !own || (t.id === 'scan' ? !(sess.phase === 'analysis') : !treat);
      h += '<button class="tool' + (plan === t.id ? ' hint' : '') + '" type="button" data-tool="' + t.id + '" aria-pressed="' + !!pressed + '"' + (dis ? ' disabled' : '') + ' title="' + esc(t.name + (own ? ': ' + t.tip : ' (unlock in the Clinic Shop)')) + '">' + icon(t.id) + '<span>' + esc(t.short) + '</span>' + (own ? '' : icon('lock', 'lk')) + '</button>';
    });
    $('#toolbar').innerHTML = h;
  }
  function nextPlanTool() {
    var steps = planFor(sess.c);
    for (var i = 0; i < steps.length; i++) if (!steps[i].locked && !usedTool(steps[i].tool)) return steps[i].tool;
    return null;
  }
  function renderOpts() {
    var el = $('#opts'); if (!sess) { el.innerHTML = ''; return; }
    var h = '';
    if (sess.phase === 'arrive') h = '<span class="lab">' + esc(sess.c.name) + ' has settled into the treatment chair.</span>';
    else if (sess.phase === 'analysis') {
      h = '<span class="lab">' + (sess.scanned ? 'Tap an area of the face to inspect it. Use the magnifier for a closer look.' : 'Start with the skin scanner.') + '</span>' +
        '<button class="btn sm ' + (sess.scanned ? 'ghost' : 'gold') + '" type="button" id="runScan"' + (sess.scanned || sess.scanT >= 0 ? ' disabled' : '') + '>' + icon('scan') + (sess.scanned ? 'Scan complete' : 'Run skin scan') + '</button>' +
        '<button class="btn sm ghost" type="button" id="magBtn" aria-pressed="' + sess.magnifier + '"' + (sess.scanned ? '' : ' disabled') + '>' + (sess.magnifier ? 'Magnifier on' : 'Magnifier') + '</button>';
    } else if (sess.phase === 'report') h = '<span class="lab">Read the skin report, then begin the treatment.</span>';
    else if (sess.phase === 'treat') {
      var t = curTool();
      if (!t) h = '<span class="lab">Choose a tool from the toolkit.</span>';
      else {
        h = '<span class="lab"><b>' + esc(t.name) + '.</b> ' + esc(t.tip) + '</span>';
        if (t.cat) {
          G.PRODUCTS.filter(function (p) { return p.cat === t.cat && owns('products', p.id); }).forEach(function (p) {
            var f = fits(p, sess.c);
            h += '<button class="prod-chip" type="button" data-prod="' + p.id + '" aria-pressed="' + (sess.prod[t.cat] === p.id) + '"' + (t.kind === 'mask' && sess.mask.stage !== 'none' ? ' disabled' : '') + '>' + prodSvg(p) + '<span>' + esc(p.name) + '<br><span class="' + (f ? 'fit' : 'nofit') + '">' + (f ? 'Suits ' + sess.c.type : 'Not for ' + sess.c.type) + '</span></span></button>';
          });
        }
        if (t.kind === 'led') {
          Object.keys(G.LED).forEach(function (k) { var L = G.LED[k]; h += '<button class="led-btn" type="button" data-led="' + k + '" aria-pressed="' + (sess.led.color === k) + '" aria-label="' + L.name + ' light: ' + esc(L.purpose) + '" title="' + L.name + ': ' + esc(L.purpose) + '" style="background:' + L.color + '"' + (sess.led.run > 0 ? ' disabled' : '') + '></button>'; });
          h += '<button class="btn sm gold" type="button" id="ledGo"' + (sess.led.run > 0 || sess.mask.stage !== 'none' ? ' disabled' : '') + '>' + (sess.led.run > 0 ? 'Session running…' : 'Start ' + G.LED[sess.led.color].name + ' session') + '</button>';
          h += '<span class="lab">' + esc(G.LED[sess.led.color].purpose) + '</span>';
        }
        if (t.kind === 'mask') {
          if (sess.mask.stage === 'none') h += '<button class="btn sm gold" type="button" id="maskGo"' + (curProd(t) && !(sess.led.run > 0) ? '' : ' disabled') + '>Apply mask</button>';
          else if (sess.mask.stage === 'on') h += '<button class="btn sm ghost" type="button" disabled>Mask working…</button>';
          else if (sess.mask.stage === 'ready') h += '<button class="btn sm gold" type="button" id="maskOff">Remove mask</button>';
        }
        if (t.cat && !G.PRODUCTS.some(function (p) { return p.cat === t.cat && owns('products', p.id); })) h += '<span class="lab">You don’t own any ' + G.CAT_NAME[t.cat].toLowerCase() + ' yet. Visit the Product Shelf.</span>';
      }
    }
    el.innerHTML = h;
  }
  function flashOpts() { var el = $('#opts'); el.classList.remove('coach-target'); void el.offsetWidth; el.classList.add('coach-target'); setTimeout(function () { el.classList.remove('coach-target'); }, 1400); }
  function renderStageTop() {
    var el = $('#stageTop');
    if (!sess) { el.innerHTML = ''; return; }
    var ph = { arrive: 'Welcome', analysis: 'Skin analysis', report: 'Skin report', treat: 'Treatment' }[sess.phase];
    el.innerHTML = '<span class="tag gold">' + ph + '</span><span class="tag">' + esc(sess.c.name) + ' · ' + sess.c.age + '</span>';
  }
  function renderPanel() {
    var el = $('#panel'); if (!el) return;
    if (!sess) { el.innerHTML = ''; return; }
    var c = sess.c, h = '';
    if (sess.phase === 'arrive') {
      h += '<div class="card"><div class="client-head"><div><p class="eyebrow">New client</p><h2>' + esc(c.name) + '</h2></div></div>' +
        '<p class="muted" style="margin-top:6px">' + esc(c.persona) + '</p><dl class="kv"><dt>Age</dt><dd>' + c.age + '</dd><dt>Story</dt><dd>' + esc(c.story) + '</dd><dt>Goal</dt><dd>' + esc(c.goal) + '</dd></dl>' +
        '<div style="margin-top:14px"><button class="btn gold" id="startAnalysis" type="button">Start skin analysis</button></div></div>';
    } else if (sess.phase === 'analysis') {
      var nIns = Object.keys(sess.inspected).length, findings = sess.region ? G.regionFindings(sess.cond, sess.region, S.tech.indexOf('pro') > -1) : null;
      h += '<div class="card"><div class="steps-a">' +
        '<div class="step-a"><h3><span class="num' + (sess.scanned ? ' ok' : '') + '">' + (sess.scanned ? '✓' : '1') + '</span>Scan the skin</h3><p class="muted">' + (sess.scanned ? 'Scan complete. Highlighted areas need a closer look.' : 'Use the scanner below the face.') + '</p></div>' +
        '<div class="step-a"><h3><span class="num' + (nIns >= 3 ? ' ok' : '') + '">' + (nIns >= 3 ? '✓' : '2') + '</span>Inspect areas (' + nIns + ' of 7)</h3><div class="chips">' +
        G.REG_KEYS.map(function (k) { return '<button class="chip' + (sess.inspected[k] ? ' seen' : '') + '" type="button" data-reg="' + k + '" aria-pressed="' + (sess.region === k) + '"' + (sess.scanned ? '' : ' disabled') + '>' + esc(G.REG[k].name) + '</button>'; }).join('') + '</div>' +
        (findings ? '<div class="region-info"><b>' + esc(G.REG[sess.region].name) + '</b>' + (findings.length ? '<ul>' + findings.map(function (f) { return '<li>' + f + '</li>'; }).join('') + '</ul>' : '<p class="muted">Looks healthy here.</p>') + '</div>' : '') + '</div>' +
        '<div class="step-a"><h3><span class="num' + (sess.typeGuess ? ' ok' : '') + '">' + (sess.typeGuess ? '✓' : '3') + '</span>Skin type</h3><div class="chips types">' +
        G.TYPES.map(function (k) { return '<button class="chip" type="button" data-type="' + k + '" aria-pressed="' + (sess.typeGuess === k) + '" title="' + esc(G.TYPE_INFO[k]) + '">' + cap(k) + '</button>'; }).join('') + '</div>' +
        (sess.typeGuess ? '<p class="muted" style="font-size:.84rem">' + cap(sess.typeGuess) + ': ' + esc(G.TYPE_INFO[sess.typeGuess]) + '</p>' : '') + '</div>' +
        '<div class="step-a"><h3><span class="num">4</span>Concerns you spotted</h3><div class="chips">' +
        G.CONC_KEYS.map(function (k) { return '<button class="chip" type="button" data-tick="' + k + '" aria-pressed="' + !!sess.ticks[k] + '" title="' + esc(G.CONC[k].desc) + '">' + esc(G.CONC[k].name) + '</button>'; }).join('') + '</div></div>' +
        '</div><div style="margin-top:14px"><button class="btn gold" id="makeReport" type="button"' + (sess.scanned && sess.typeGuess ? '' : ' disabled') + '>Create skin report</button>' +
        (sess.scanned && sess.typeGuess ? '' : '<p class="muted" style="font-size:.82rem;margin-top:6px">Scan the skin and choose a skin type first.</p>') + '</div></div>';
    } else if (sess.phase === 'report') {
      var rp = sess.report, tc = trueConcerns(), rows = '';
      tc.forEach(function (k) { rows += '<tr><td><b>' + esc(G.CONC[k].name) + '</b><br><span class="muted">' + esc(G.CONC[k].tip) + '</span></td><td class="' + (sess.ticks[k] ? 'ok-t' : 'miss-t') + '">' + (sess.ticks[k] ? 'Spotted' : 'Missed') + '</td></tr>'; });
      G.CONC_KEYS.forEach(function (k) { if (sess.ticks[k] && tc.indexOf(k) < 0) rows += '<tr><td>' + esc(G.CONC[k].name) + '</td><td class="bad-t">Not present</td></tr>'; });
      var plan = planFor(c);
      h += '<div class="card report"><p class="eyebrow">Digital skin report</p><h2 style="font-size:1.4rem;margin:4px 0 8px">' + esc(c.name) + '</h2>' +
        '<p><b>Skin type:</b> ' + cap(c.type) + ' ' + (rp.typeOk ? '<span class="tag sage">You got it</span>' : '<span class="tag">You guessed ' + esc(sess.typeGuess) + '</span>') + '</p>' +
        '<table style="margin-top:8px"><tbody>' + rows + '</tbody></table>' +
        '<p class="eyebrow" style="margin-top:12px">Suggested plan</p><ol class="plan">' + plan.map(function (s) { return '<li class="' + (s.locked ? 'lockd' : '') + '">' + esc(s.text) + (s.locked ? ' <span class="tag lock">Unlock: ' + esc(s.name) + '</span>' : '') + '</li>'; }).join('') + '</ol>' +
        '<div style="margin-top:14px"><button class="btn gold" id="beginTreat" type="button">Begin treatment</button></div></div>';
    } else if (sess.phase === 'treat') {
      var m = measures();
      h += '<div class="card"><div class="prog"><div class="prog-t"><span>Treatment progress</span><span id="progN">' + Math.round(m.p * 100) + '%</span></div><div class="bigbar" role="progressbar" aria-label="Treatment progress" aria-valuemin="0" aria-valuemax="100"><i id="progF" style="width:' + Math.round(m.p * 100) + '%"></i></div></div>' +
        '<ul class="checks" id="checks" style="margin-top:12px"></ul></div>' +
        '<div class="card"><p class="eyebrow">' + esc(c.name) + '’s concerns</p><div class="meters" id="meters" style="margin-top:8px"></div></div>' +
        '<div class="card"><p class="eyebrow">Notes</p><ul class="log" style="margin-top:8px">' + (sess.log.length ? sess.log.slice(0, 8).map(function (l) { return '<li class="' + l.kind + '">' + esc(l.text) + '</li>'; }).join('') : '<li class="tip">Use the suggested plan from the report. Watch the skin change as you work.</li>') + '</ul></div>' +
        '<div class="card"><button class="btn gold" id="finishBtn" type="button" style="width:100%">Finish treatment</button><p class="muted" style="font-size:.8rem;margin-top:6px;text-align:center" id="finishHint"></p></div>';
    }
    el.innerHTML = h;
    if (sess.phase === 'treat') updateLive(measures(), true);
  }
  var lastLiveKey = '';
  function updateLive(m, force) {
    var pn = $('#progN'); if (!pn) return;
    pn.textContent = Math.round(m.p * 100) + '%'; $('#progF').style.width = Math.round(m.p * 100) + '%';
    var bar = $('.bigbar'); if (bar) bar.setAttribute('aria-valuenow', String(Math.round(m.p * 100)));
    var checks = [['Cleanse the skin', m.cle >= 0.75], ['Treat the concerns', m.conc >= 0.6], ['Moisturise', m.moi >= 0.6], ['Protect with sunscreen', m.spf >= 0.7]];
    var key = checks.map(function (c) { return c[1] ? 1 : 0; }).join('') + sess.c.concerns.map(function (k) { return Math.round(G.improveOf(sess.init, sess.cond, k) * 20); }).join(',');
    if (key === lastLiveKey && !force) return;
    lastLiveKey = key;
    $('#checks').innerHTML = checks.map(function (c) { return '<li class="' + (c[1] ? 'ok' : '') + '"><span class="bx" aria-hidden="true">' + (c[1] ? '✓' : '') + '</span>' + c[0] + (c[1] ? '<span class="sr"> (done)</span>' : '') + '</li>'; }).join('');
    $('#meters').innerHTML = sess.c.concerns.map(function (k) { var v = Math.round(G.improveOf(sess.init, sess.cond, k) * 100); return '<div class="meter"><span>' + esc(G.CONC[k].name) + '</span><b>' + v + '% better</b><div class="mini-bar"><i style="width:' + v + '%"></i></div></div>'; }).join('');
    var fh = $('#finishHint'); if (fh) fh.textContent = m.p < 0.55 ? 'You can finish any time, but ' + sess.c.name + ' would love a little more care first.' : 'Looking great. Finish whenever you’re ready.';
  }
  function renderRoom() {
    var has = !!sess;
    $('#stagebox').hidden = !has; $('#toolbar').hidden = !has;
    var pn = $('#panel');
    if (!has) {
      pn.innerHTML = '<div class="card empty-room"><svg width="90" height="90" viewBox="0 0 90 90" aria-hidden="true"><ellipse cx="45" cy="50" rx="34" ry="38" fill="#efc4bd"/><ellipse cx="45" cy="38" rx="18" ry="20" fill="#f6dcd6"/><path d="M20 84c4-16 46-16 50 0" fill="#eadcca"/></svg><h2>The treatment chair is free</h2><p class="muted">Welcome your next client from Reception.</p><button class="btn gold" type="button" data-go="reception">Go to Reception</button></div>';
      $('.room').style.gridTemplateColumns = '1fr';
      return;
    }
    $('.room').style.gridTemplateColumns = '';
    fit(); renderToolbar(); renderOpts(); renderStageTop(); renderPanel(); kick();
  }
  function renderAll() { if (screen === 'room') { renderToolbar(); renderOpts(); renderStageTop(); renderPanel(); } coachCheck(); }

  document.addEventListener('click', function (ev) {
    var b = ev.target.closest ? ev.target.closest('button, a[data-go]') : null;
    if (!b || b.disabled) return;
    if (b.hasAttribute('data-go')) { go(b.getAttribute('data-go')); sfx('tap'); return; }
    if (!sess) return handleOther(b);
    if (b.id === 'startAnalysis') { sess.phase = 'analysis'; sfx('pick'); say('Let’s see what you find!', 2); renderAll(); }
    else if (b.id === 'runScan') { runScan(); renderOpts(); }
    else if (b.id === 'magBtn') { sess.magnifier = !sess.magnifier; sfx('tap'); renderOpts(); }
    else if (b.hasAttribute('data-reg')) inspect(b.getAttribute('data-reg'));
    else if (b.hasAttribute('data-type')) { sess.typeGuess = b.getAttribute('data-type'); sfx('tap'); renderPanel(); coachCheck(); }
    else if (b.hasAttribute('data-tick')) { var k = b.getAttribute('data-tick'); sess.ticks[k] = !sess.ticks[k]; sfx('tap'); b.setAttribute('aria-pressed', String(!!sess.ticks[k])); }
    else if (b.id === 'makeReport') makeReport();
    else if (b.id === 'beginTreat') { sess.phase = 'treat'; sess.tool = null; sfx('pick'); say('I’m all yours!', 2); renderAll(); }
    else if (b.hasAttribute('data-tool')) {
      var id = b.getAttribute('data-tool');
      if (id === 'scan') { runScan(); renderOpts(); return; }
      sess.tool = sess.tool === id ? null : id; sfx('pick');
      var t = curTool();
      if (t && t.cat && !sess.prod[t.cat]) { var own = G.PRODUCTS.filter(function (p) { return p.cat === t.cat && owns('products', p.id); }); if (own.length === 1) sess.prod[t.cat] = own[0].id; }
      renderToolbar(); renderOpts(); coachCheck();
    }
    else if (b.hasAttribute('data-prod')) { var tt = curTool(); sess.prod[tt.cat] = b.getAttribute('data-prod'); sfx('pick'); renderOpts(); }
    else if (b.hasAttribute('data-led')) { sess.led.color = b.getAttribute('data-led'); sfx('tap'); renderOpts(); }
    else if (b.id === 'ledGo') startLed();
    else if (b.id === 'maskGo') maskApply();
    else if (b.id === 'maskOff') maskRemove();
    else if (b.id === 'finishBtn') finish();
    else handleOther(b);
  });

  /* ---------- finishing, scoring and rewards ---------- */
  function finish() {
    if (!sess || sess.finished) return;
    if (sess.led.run > 0 || sess.mask.stage === 'on') { toast('Let the current treatment finish first'); return; }
    if (sess.mask.stage === 'ready') maskRemove();
    sess.finished = true;
    sess.cond.marks.forEach(function (m) { if (m.k === 'acne' && m.patch) m.patch = 0.35; });
    var c = sess.c, m = measures(), I = sess.issues, rp = sess.report || { typeOk: false, acc: 0 };
    var improve = Math.round(m.conc * 100);
    var relevantUsed = Object.keys(sess.used).some(function (k) { var tid = k.split(':')[0], pid = k.split(':')[1], t = byId(G.TOOLS, tid), p = pid ? byId(G.PRODUCTS, pid) : null; var h = (t.helps || []).concat(p && p.helps ? p.helps : []); return h.some(function (x) { return c.concerns.indexOf(x) > -1; }); });
    var score = 0.55 * improve + (m.cle >= 0.75 ? 12 : m.cle * 8) + (m.moi >= 0.6 ? 10 : m.moi * 6) + (m.spf >= 0.7 ? 12 : m.spf * 6) + (rp.typeOk ? 4 : 0) + rp.acc * 4 + (relevantUsed ? 3 : 0)
      - Math.min(15, I.unsuitable.length * 5) - Math.min(18, I.aggressive.length * 6) - Math.min(9, I.unnecessary.length * 3) - Math.min(9, I.order.length * 3);
    score = Math.round(clamp(score, 0, 100));
    var stars = score >= 88 ? 5 : score >= 74 ? 4 : score >= 58 ? 3 : score >= 40 ? 2 : 1;
    var coins = Math.round(15 + score * 0.5 + stars * 5), xp = Math.round(20 + score * 0.6), rep = Math.max(0, stars * 3 - 3);
    var pool = stars >= 5 ? G.FEEDBACK.great : stars >= 4 ? G.FEEDBACK.good.concat(G.FEEDBACK.great) : stars >= 3 ? G.FEEDBACK.good : stars >= 2 ? G.FEEDBACK.meh : G.FEEDBACK.low;
    var best = c.concerns.slice().sort(function (a, b) { return G.improveOf(sess.init, sess.cond, b) - G.improveOf(sess.init, sess.cond, a); })[0];
    var quote = pool[Math.floor(Math.random() * pool.length)];
    if (stars >= 4 && best) quote += ' ' + ({ acne: 'My breakouts look so much calmer.', blackheads: 'My nose looks so clear!', oil: 'No more shine!', dryness: 'No more flaky patches!', dullness: 'I look so much brighter.', dehydration: 'My skin feels so plump.', redness: 'The redness has really calmed down.', irritation: 'My skin feels so soothed.', texture: 'It feels so smooth!', pores: 'My pores look smaller!', congestion: 'My skin feels so clean.', lines: 'I look so fresh!', uneven: 'My tone looks so even.' })[best];
    var res = { name: c.name, cid: c.id, score: score, stars: stars, improve: improve, coins: coins, xp: xp, rep: rep, quote: quote, unsuitable: I.unsuitable.length, aggressive: I.aggressive.length, order: I.order.length, unnecessary: I.unnecessary.length,
      spfDone: m.spf >= 0.7, analysisPerfect: rp.typeOk && rp.acc >= 0.999, day: S.day, before: sess.beforeImg, after: snapshot(sess.cond, 0.9), m: m };
    /* rewards */
    var lvBefore = level();
    S.coins += coins; S.xp += xp; S.rep += rep;
    S.counts.treated++;
    if (!res.aggressive) S.counts.gentle++;
    if (!res.order) S.counts.order++;
    if (res.analysisPerfect) S.counts.analyst++;
    S.queue[sess.qi].done = true;
    var chDone = [];
    S.ch.list.forEach(function (ch) {
      if (ch.done) return; var def = byId(G.CHALLENGES, ch.id);
      if (def.test(res)) { ch.prog++; if (ch.prog >= def.goal) { ch.done = true; S.coins += 40; S.xp += 30; chDone.push(def.text); } }
    });
    S.history.unshift({ name: c.name, cid: c.id, score: score, stars: stars, quote: quote, day: S.day, tools: Object.keys(sess.used).map(function (k) { return k.split(':')[0]; }).filter(function (v, i, a) { return a.indexOf(v) === i; }) });
    if (S.history.length > 60) S.history.length = 60;
    var newAch = checkAch(res);
    var lvAfter = level();
    if (S.tut >= 0) S.tut = -1;
    save();
    res.chDone = chDone; res.newAch = newAch; res.levelUp = lvAfter > lvBefore ? G.LEVELS[lvAfter - 1].title : null;
    res.toolsUsed = Object.keys(sess.used).map(function (k) { return k.split(':')[0]; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).map(function (id) { return byId(G.TOOLS, id).name; });
    res.prods = Object.keys(sess.prodsUsed).map(function (id) { var p = byId(G.PRODUCTS, id); return p.name + (fits(p, c) ? '' : ' (not ideal)'); });
    res.issues = I; res.c = c;
    say(quote, 4);
    sfx('win');
    showResults(res);
    renderHUD();
  }
  function checkAch(res) {
    var got = [], A = S.ach;
    function give(id) { if (!A[id]) { A[id] = S.day; got.push(byId(G.ACH, id).name); } }
    give('first');
    if (res.stars === 5) give('five');
    if (S.counts.gentle >= 3) give('gentle');
    if (S.counts.order >= 3) give('order');
    if (S.counts.analyst >= 3) give('analyst');
    if (S.counts.treated >= 10) give('ten');
    if (S.products.length >= 15) give('collector');
    if (S.decor.length) give('decor');
    if (S.tools.length === G.TOOLS.length) give('tools');
    if (level() === G.LEVELS.length) give('owner');
    return got;
  }
  function showResults(r) {
    var el = $('#results'), I = r.issues;
    var tipList = [].concat(I.unsuitable.length ? ['Match products to skin type'] : [], I.aggressive.length ? ['Keep exfoliation gentle'] : [], I.order.length ? ['Cleanse first, sunscreen last'] : [], I.unnecessary.length ? ['Skip treatments the client doesn’t need'] : [], r.m.spf < 0.7 ? ['Always finish with sunscreen'] : [], r.m.moi < 0.6 ? ['Moisturise every area'] : []);
    el.innerHTML = '<div class="res"><div class="res-top"><div><p class="eyebrow">Treatment complete</p><h2 id="resH" style="font-size:1.8rem">' + esc(r.name) + '’s glow up</h2></div>' +
      '<div class="score"><div class="ring" style="--p:' + r.score + '"><span>' + r.score + '</span></div><div><div class="stars" style="font-size:1.3rem" aria-label="' + r.stars + ' out of 5 stars">' + starStr(r.stars) + '</div><span class="muted" style="font-size:.85rem">Satisfaction</span></div></div></div>' +
      '<div class="ba"><figure><img src="' + r.before + '" alt="' + esc(r.name) + ' before treatment"><figcaption>Before</figcaption></figure><figure class="after"><img src="' + r.after + '" alt="' + esc(r.name) + ' after treatment"><figcaption>After</figcaption></figure></div>' +
      '<p class="quote">“' + esc(r.quote) + '”</p>' +
      '<div class="rewards"><span class="pill">+' + r.coins + ' coins</span><span class="pill">+' + r.xp + ' XP</span><span class="pill">+' + r.rep + ' reputation</span><span class="pill">Skin improvement ' + r.improve + '%</span></div>' +
      (r.levelUp ? '<div class="lvlup">Level up! You are now a ' + esc(r.levelUp) + '. New clients, tools and products are waiting.</div>' : '') +
      (r.chDone.length ? '<div class="lvlup">Challenge complete: ' + esc(r.chDone.join(', ')) + ' (+40 coins, +30 XP)</div>' : '') +
      (r.newAch.length ? '<div class="lvlup">Badge earned: ' + esc(r.newAch.join(', ')) + '</div>' : '') +
      '<div class="cols"><div><b>Tools used</b><ul>' + (r.toolsUsed.length ? r.toolsUsed.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') : '<li>None</li>') + '</ul></div><div><b>Products selected</b><ul>' + (r.prods.length ? r.prods.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') : '<li>None</li>') + '</ul></div></div>' +
      '<div class="cols"><div><b>Treatment summary</b><ul>' + r.c.concerns.map(function (k) { return '<li>' + esc(G.CONC[k].name) + ': ' + Math.round(G.improveOf(sess.init, sess.cond, k) * 100) + '% better</li>'; }).join('') + '</ul></div><div><b>' + (tipList.length ? 'Next time' : 'Great work') + '</b><ul>' + (tipList.length ? tipList.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') : '<li>Right products, right order, gentle hands.</li>') + '</ul></div></div>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:flex-end"><button class="btn ghost" type="button" id="resRecords">View records</button><button class="btn gold" type="button" id="resNext">Next client</button></div></div>';
    el.hidden = false;
    var nb = $('#resNext'); if (nb) nb.focus();
    coachHide();
  }
  function closeResults(to) { $('#results').hidden = true; sess = null; go(to || 'reception'); }

  /* ---------- other screens ---------- */
  function handleOther(b) {
    if (b.id === 'resNext') { closeResults('reception'); return; }
    if (b.id === 'resRecords') { closeResults('records'); return; }
    if (b.hasAttribute('data-welcome')) { startSession(+b.getAttribute('data-welcome')); return; }
    if (b.id === 'nextDay') { S.day++; newDay(); sfx('win'); toast('Day ' + S.day + ': a new queue of clients has arrived'); renderHUD(); renderReception(); return; }
    if (b.hasAttribute('data-buy')) { buy(b.getAttribute('data-kind'), b.getAttribute('data-buy')); return; }
    if (b.hasAttribute('data-room')) { S.room = b.getAttribute('data-room'); save(); applyRoom(); renderShop(); sfx('pick'); return; }
    if (b.id === 'resetGame') { b.hidden = true; $('#resetConfirm').hidden = false; $('#resetNo').focus(); return; }
    if (b.id === 'resetNo') { $('#resetConfirm').hidden = true; $('#resetGame').hidden = false; return; }
    if (b.id === 'resetYes') { S = baseSave(); newDay(); save(); applyRoom(); renderHUD(); go('reception'); toast('A fresh clinic is ready'); return; }
    if (b.id === 'tutAgain') { S.tut = 0; save(); go('reception'); return; }
  }
  function buy(kind, id) {
    var list = kind === 'tool' ? G.TOOLS : kind === 'product' ? G.PRODUCTS : kind === 'room' ? G.ROOMS : kind === 'decor' ? G.DECOR : G.TECH;
    var it = byId(list, id), key = { tool: 'tools', product: 'products', room: 'rooms', decor: 'decor', tech: 'tech' }[kind];
    if (!it) return;
    if (kind === 'room') { if (!S.rooms) S.rooms = ['blush']; key = 'rooms'; }
    var cost = it.price !== undefined ? it.price : it.cost;
    if (level() < it.lv) { toast('Reach level ' + it.lv + ' to unlock this'); return; }
    if (S.coins < cost) { toast('You need ' + (cost - S.coins) + ' more coins'); sfx('warn'); return; }
    if (S[key].indexOf(id) > -1) return;
    S.coins -= cost; S[key].push(id);
    if (kind === 'room') S.room = id;
    var got = checkAch({ stars: 0 }); if (got.indexOf('First Glow') > -1) { delete S.ach.first; got.splice(got.indexOf('First Glow'), 1); }
    save(); sfx('coin'); applyRoom(); renderHUD();
    toast((it.name) + ' unlocked' + (got.length ? '. Badge: ' + got.join(', ') : ''));
    if (screen === 'shelf') renderShelf(); else if (screen === 'shop') renderShop(); else renderReception();
  }
  function applyRoom() { document.body.className = document.body.className.replace(/room-\w+/g, '').trim() + ' room-' + S.room; }

  function renderHUD() {
    $('#hCoins').textContent = S.coins; $('#hRep').textContent = S.rep; $('#hDay').textContent = 'Day ' + S.day;
    var li = levelIdx(S.xp), cur = G.LEVELS[li], nxt = G.LEVELS[li + 1];
    $('#hLvl').textContent = cur.title + ' · Level ' + (li + 1) + (nxt ? ' · ' + (S.xp - cur.xp) + '/' + (nxt.xp - cur.xp) + ' XP' : ' · Max level');
    var pct = nxt ? Math.round((S.xp - cur.xp) / (nxt.xp - cur.xp) * 100) : 100;
    $('#hXp').style.width = pct + '%'; $('.xpbar').setAttribute('aria-valuenow', String(pct));
    $('#sfxBtn').setAttribute('aria-pressed', String(!!S.sfx)); $('#musBtn').setAttribute('aria-pressed', String(!!S.music));
    $('#roomDot').hidden = !sess;
  }
  function sceneSvg() {
    var d = S.decor, h = '<svg viewBox="0 0 640 400" role="img" aria-label="The clinic reception"><defs><linearGradient id="wl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--wall)"/><stop offset="1" stop-color="var(--wall-2)"/></linearGradient><linearGradient id="dk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7efe4"/><stop offset="1" stop-color="#e5d3bd"/></linearGradient><linearGradient id="win" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dcebf2"/><stop offset="1" stop-color="#f5efe2"/></linearGradient></defs>' +
      '<rect width="640" height="400" fill="url(#wl)"/><rect y="300" width="640" height="100" fill="var(--floor)"/><path d="M0 300h640" stroke="#d9c4aa" stroke-width="2"/>' +
      '<path d="M70 300V120a70 70 0 0 1 140 0v180z" fill="url(#win)" stroke="#e2c48b" stroke-width="4"/><path d="M140 50v250M70 190h140" stroke="#e2c48b" stroke-width="3"/><circle cx="110" cy="130" r="22" fill="#fff6dc" opacity="0.8"/>' +
      '<text x="420" y="92" text-anchor="middle" font-family="Gilda Display, Georgia, serif" font-size="30" fill="#3a2c2a">Glow Up Clinic</text><text x="420" y="116" text-anchor="middle" font-family="Nunito Sans, sans-serif" font-size="12" letter-spacing="3" fill="#c39a52">BY BLOOM</text>' +
      '<rect x="296" y="300" width="250" height="14" fill="#cdb497" opacity="0.4"/><path d="M300 210h240a10 10 0 0 1 10 10v80H290v-80a10 10 0 0 1 10-10z" fill="url(#dk)"/><path d="M290 222h260" stroke="#c39a52" stroke-width="3"/><rect x="330" y="186" width="48" height="26" rx="4" fill="#3a2c2a"/><rect x="334" y="190" width="40" height="18" rx="2" fill="#f6dcd6"/><rect x="460" y="190" width="40" height="22" rx="4" fill="#efc4bd"/><path d="M466 196h28M466 202h20" stroke="#fffdf8" stroke-width="2"/>' +
      '<g><rect x="560" y="236" width="70" height="40" rx="14" fill="#e8c8c0"/><rect x="556" y="268" width="78" height="18" rx="9" fill="#dcb5ab"/><path d="M566 286v14M624 286v14" stroke="#b89a7f" stroke-width="4"/></g>';
    if (d.indexOf('monstera') > -1) h += '<g transform="translate(250 300)"><path d="M-16 0h32l-4-34h-24z" fill="#d6b88d"/><g fill="#6f8c62"><path d="M0-34c-30-10-40-50-20-70 10 20 20 40 20 70z"/><path d="M0-34c30-14 46-50 30-76-14 20-28 44-30 76z"/><path d="M0-34c-10-30 0-70 10-86 10 30 6 60-10 86z"/></g></g>';
    if (d.indexOf('mirror') > -1) h += '<g transform="translate(236 70)"><path d="M0 120V40a30 30 0 0 1 60 0v80z" fill="#eef2f4" stroke="#c39a52" stroke-width="5"/><path d="M14 40l14-14M18 60l26-26" stroke="#fff" stroke-width="3" opacity="0.8"/></g>';
    if (d.indexOf('orchid') > -1) h += '<g transform="translate(520 210)"><rect x="-10" y="-18" width="20" height="18" rx="4" fill="#fffdf8"/><path d="M0-18c0-30 10-46 20-50" stroke="#6f8c62" stroke-width="2" fill="none"/><g fill="#fff"><circle cx="16" cy="-58" r="6"/><circle cx="22" cy="-66" r="6"/><circle cx="10" cy="-44" r="5"/></g><g fill="#e8a8c0"><circle cx="16" cy="-58" r="2"/><circle cx="22" cy="-66" r="2"/><circle cx="10" cy="-44" r="1.6"/></g></g>';
    if (d.indexOf('candles') > -1) h += '<g transform="translate(395 210)" class="cand"><rect x="0" y="-22" width="10" height="22" rx="2" fill="#fffdf8"/><rect x="14" y="-30" width="10" height="30" rx="2" fill="#fffdf8"/><rect x="28" y="-16" width="10" height="16" rx="2" fill="#fffdf8"/><g fill="#f3b63c"><ellipse cx="5" cy="-27" rx="3" ry="5"/><ellipse cx="19" cy="-35" rx="3" ry="5"/><ellipse cx="33" cy="-21" rx="3" ry="5"/></g></g>';
    if (d.indexOf('chandelier') > -1) h += '<g transform="translate(420 0)"><path d="M0 0v40" stroke="#c39a52" stroke-width="2"/><path d="M-30 40h60l-10 24h-40z" fill="#f4e7cb" stroke="#c39a52" stroke-width="2"/><g fill="#fff" opacity="0.9"><circle cx="-18" cy="70" r="3"/><circle cx="0" cy="74" r="3"/><circle cx="18" cy="70" r="3"/></g></g>';
    return h + '</svg>';
  }
  function renderReception() {
    var el = $('#scr-reception'), q = S.queue, done = q.filter(function (e) { return e.done; }).length, h = '';
    h += '<div class="sect-h"><div><p class="eyebrow">Day ' + S.day + '</p><h2>Reception</h2></div><p class="muted">' + (done < q.length ? (q.length - done) + ' client' + (q.length - done > 1 ? 's' : '') + ' waiting' : 'Everyone has been seen today') + '</p></div>';
    h += '<div class="reception"><div class="grid"><div class="scene">' + sceneSvg() + '<div class="scene-cap"><div class="card"><b>' + esc(G.LEVELS[levelIdx(S.xp)].title) + '</b><br><span class="muted" style="font-size:.85rem">' + S.counts.treated + ' clients treated · ' + S.rep + ' reputation</span></div></div></div>';
    h += '<div class="card chal"><p class="eyebrow">Today’s challenges</p><ul>' + S.ch.list.map(function (ch) { var def = byId(G.CHALLENGES, ch.id), pct = Math.round(Math.min(ch.prog, def.goal) / def.goal * 100); return '<li><span>' + (ch.done ? '✓ ' : '') + esc(def.text) + '</span><span class="muted">' + Math.min(ch.prog, def.goal) + '/' + def.goal + '</span><span class="mini-bar"><i style="width:' + pct + '%"></i></span></li>'; }).join('') + '</ul><p class="muted" style="font-size:.82rem">Each challenge pays 40 coins and 30 XP.</p></div></div>';
    h += '<div class="queue"><p class="eyebrow">Today’s queue</p>';
    q.forEach(function (e, i) {
      var c = clientFor(e);
      h += '<div class="q-card' + (e.done ? ' done' : '') + '"><canvas data-por="' + i + '" width="148" height="180" aria-hidden="true"></canvas><div><h3>' + esc(c.name) + ' <span class="muted" style="font-family:var(--font-b);font-size:.85rem">' + c.age + '</span></h3><p class="muted">“' + esc(c.hello) + '”</p><div class="row">' +
        (e.done ? '<span class="tag sage">Treated</span>' : '<button class="btn sm gold" type="button" data-welcome="' + i + '"' + (sess ? ' disabled title="Finish your current client first"' : '') + '>Welcome in</button>') + '<span class="tag">' + c.concerns.length + ' concerns</span>' + (e.extra && e.extra.length ? '<span class="tag gold">Tricky</span>' : '') + '</div></div></div>';
    });
    if (sess) h += '<div class="card"><p>' + esc(sess.c.name) + ' is in the treatment room.</p><div style="margin-top:8px"><button class="btn sm" type="button" data-go="room">Back to the treatment room</button></div></div>';
    if (done === q.length && !sess) h += '<div class="card"><h3>Close up for today?</h3><p class="muted" style="margin:6px 0 10px">Tomorrow brings new clients' + (level() > 1 ? ' and some trickier skin' : '') + '.</p><button class="btn gold" type="button" id="nextDay">Start day ' + (S.day + 1) + '</button></div>';
    h += '</div></div>';
    el.innerHTML = h;
    $$('canvas[data-por]', el).forEach(function (cvv) {
      var e = q[+cvv.getAttribute('data-por')], c = clientFor(e), x = cvv.getContext('2d');
      x.setTransform(148 / 300, 0, 0, 148 / 300, -30 * 148 / 300, -50 * 148 / 300);
      G.drawPortrait(x, c, G.makeCond(c, e.seed, e.sev), { mood: e.done ? 0.9 : 0.2 });
    });
  }
  function prodStatus(p) { if (owns('products', p.id)) return 'own'; if (level() < p.lv) return 'lock'; return 'buy'; }
  function renderShelf() {
    var el = $('#scr-shelf'), h = '<div class="sect-h"><div><p class="eyebrow">Inventory</p><h2>Product Shelf</h2></div><p class="muted">Owned products appear in the treatment room. Match them to each client’s skin type.</p></div>';
    Object.keys(G.CAT_NAME).forEach(function (cat) {
      h += '<div class="shelf-cat"><h3>' + G.CAT_NAME[cat] + '</h3><div class="shelf">';
      G.PRODUCTS.filter(function (p) { return p.cat === cat; }).forEach(function (p) {
        var st = prodStatus(p);
        h += '<article class="p-card' + (st === 'lock' ? ' locked' : '') + '"><div class="art">' + prodSvg(p) + '</div><h4>' + esc(p.name) + '</h4><p>' + esc(p.purpose) + '</p><p><b>Suits:</b> ' + (p.types[0] === 'all' ? 'all skin types' : p.types.join(', ')) + '</p>' +
          '<div class="foot">' + (st === 'own' ? '<span class="tag sage">Owned</span>' : st === 'lock' ? '<span class="tag lock">Level ' + p.lv + '</span><span class="muted">' + p.price + ' coins</span>' : '<span class="muted">' + p.price + ' coins</span><button class="btn sm gold" type="button" data-kind="product" data-buy="' + p.id + '"' + (S.coins < p.price ? ' disabled' : '') + '>Buy</button>') + '</div></article>';
      });
      h += '</div></div>';
    });
    el.innerHTML = h;
  }
  function uCard(kind, it, ownKey, iconHtml, extra) {
    var own = S[ownKey] && S[ownKey].indexOf(it.id) > -1, price = it.price !== undefined ? it.price : it.cost, lock = level() < it.lv;
    var foot = own ? (extra || '<span class="tag sage">Owned</span>') : lock ? '<span class="tag lock">Level ' + it.lv + '</span><span class="muted">' + price + ' coins</span>' : '<span class="muted">' + price + ' coins</span><button class="btn sm gold" type="button" data-kind="' + kind + '" data-buy="' + it.id + '"' + (S.coins < price ? ' disabled' : '') + '>Unlock</button>';
    return '<article class="u-card"><div class="ic">' + iconHtml + '</div><h4 style="margin:0">' + esc(it.name) + '</h4><p class="muted" style="font-size:.86rem">' + esc(it.desc || it.tip) + '</p><div class="foot">' + foot + '</div></article>';
  }
  function renderShop() {
    if (!S.rooms) S.rooms = ['blush'];
    var el = $('#scr-shop'), h = '<div class="sect-h"><div><p class="eyebrow">Upgrades</p><h2>Clinic Shop</h2></div><p class="muted">Spend coins on new tools, rooms, decorations and technology.</p></div>';
    h += '<h3 style="margin:4px 2px 10px">Skincare tools</h3><div class="shop-grid">' + G.TOOLS.filter(function (t) { return t.cost; }).map(function (t) { return uCard('tool', t, 'tools', '<svg viewBox="0 0 24 24" fill="none" stroke="#3a2c2a" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + IC[t.id] + '</svg>'); }).join('') + '</div>';
    h += '<h3 style="margin:22px 2px 10px">Treatment rooms</h3><div class="shop-grid">' + G.ROOMS.map(function (r) { var sw = { blush: '#f2d2ca', sage: '#cfdcc6', gold: '#e5d3b6' }[r.id]; return uCard('room', r, 'rooms', '<span style="width:30px;height:30px;border-radius:50%;background:' + sw + ';display:block;border:2px solid #fff"></span>', S.room === r.id ? '<span class="tag sage">In use</span>' : '<button class="btn sm ghost" type="button" data-room="' + r.id + '">Use this room</button>'); }).join('') + '</div>';
    h += '<h3 style="margin:22px 2px 10px">Decorations</h3><div class="shop-grid">' + G.DECOR.map(function (d) { return uCard('decor', d, 'decor', '<svg viewBox="0 0 24 24" fill="none" stroke="#61775a" stroke-width="1.8" stroke-linecap="round"><path d="M12 21V11M12 11c-4 0-7-3-7-7 4 0 7 3 7 7zM12 13c4 0 7-3 7-7-4 0-7 3-7 7z"/></svg>'); }).join('') + '</div>';
    h += '<h3 style="margin:22px 2px 10px">Analysis technology</h3><div class="shop-grid">' + G.TECH.map(function (t) { return uCard('tech', t, 'tech', '<svg viewBox="0 0 24 24" fill="none" stroke="#c39a52" stroke-width="1.8" stroke-linecap="round">' + IC.scan + '</svg>'); }).join('') + '</div>';
    el.innerHTML = h;
  }
  function badgeSvg(on) { return '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20" fill="' + (on ? '#f4e7cb' : '#eee') + '" stroke="' + (on ? '#c39a52' : '#ccc') + '" stroke-width="3"/><g fill="' + (on ? '#efc4bd' : '#ddd') + '"><ellipse cx="24" cy="16" rx="4" ry="7"/><ellipse cx="24" cy="16" rx="4" ry="7" transform="rotate(72 24 24)"/><ellipse cx="24" cy="16" rx="4" ry="7" transform="rotate(144 24 24)"/><ellipse cx="24" cy="16" rx="4" ry="7" transform="rotate(216 24 24)"/><ellipse cx="24" cy="16" rx="4" ry="7" transform="rotate(288 24 24)"/></g><circle cx="24" cy="24" r="4" fill="' + (on ? '#c39a52' : '#ccc') + '"/></svg>'; }
  function renderRecords() {
    var el = $('#scr-records'), H = S.history, avg = H.length ? (H.reduce(function (s, x) { return s + x.stars; }, 0) / H.length).toFixed(1) : '–';
    var h = '<div class="sect-h"><div><p class="eyebrow">Your clinic</p><h2>Records</h2></div></div><div class="rec">';
    h += '<div class="card"><h3>Clinic stats</h3><div class="statgrid" style="margin-top:10px"><div><b>' + S.counts.treated + '</b><span>Clients treated</span></div><div><b>' + avg + '</b><span>Average rating</span></div><div><b>' + S.rep + '</b><span>Reputation</span></div><div><b>' + S.coins + '</b><span>Coins</span></div><div><b>' + S.tools.length + '/' + G.TOOLS.length + '</b><span>Tools</span></div><div><b>' + S.products.length + '/' + G.PRODUCTS.length + '</b><span>Products</span></div></div></div>';
    h += '<div class="card"><h3>Achievement badges</h3><div class="badges" style="margin-top:10px">' + G.ACH.map(function (a) { var on = !!S.ach[a.id]; return '<div class="badge' + (on ? '' : ' off') + '">' + badgeSvg(on) + '<b>' + esc(a.name) + '</b><span class="muted">' + esc(a.desc) + '</span><span class="sr">' + (on ? 'Earned' : 'Not yet earned') + '</span></div>'; }).join('') + '</div></div>';
    h += '<div class="card"><h3>Treatment history and reviews</h3>' + (H.length ? '<ul class="hist" style="margin-top:10px">' + H.slice(0, 25).map(function (x) { return '<li><b>' + esc(x.name) + ' <span class="muted" style="font-weight:400">· Day ' + x.day + ' · score ' + x.score + '</span></b><span class="stars" aria-label="' + x.stars + ' stars">' + starStr(x.stars) + '</span><q>' + esc(x.quote) + '</q></li>'; }).join('') + '</ul>' : '<p class="muted" style="margin-top:8px">No treatments yet. Your first client is waiting at Reception.</p>') + '</div>';
    h += '<div class="card"><h3>Settings</h3><p class="muted" style="margin:6px 0 10px">Your clinic saves on this device. It is separate from your Bloom skincare planner.</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm ghost" type="button" id="tutAgain">Replay tutorial</button><button class="btn sm ghost" type="button" id="resetGame">Start a new clinic</button></div><div id="resetConfirm" hidden style="margin-top:10px"><p>This clears all coins, levels and unlocks. Continue?</p><div style="display:flex;gap:8px;margin-top:8px"><button class="btn sm" type="button" id="resetYes" style="background:#b5614f">Yes, start fresh</button><button class="btn sm ghost" type="button" id="resetNo">Keep my clinic</button></div></div></div>';
    el.innerHTML = h + '</div>';
  }

  /* ---------- tutorial coach ---------- */
  var COACH = [
    { when: function () { return screen === 'reception' && !sess; }, text: 'Welcome to <b>your own skincare clinic</b>! Your first client is waiting. Press <b>Welcome in</b>.', target: '[data-welcome]' },
    { when: function () { return sess && sess.phase === 'arrive'; }, text: 'Meet your client and read her story. Then press <b>Start skin analysis</b>.', target: '#startAnalysis' },
    { when: function () { return sess && sess.phase === 'analysis' && !sess.scanned; }, text: 'Every treatment starts with a scan. Press <b>Run skin scan</b>.', target: '#runScan' },
    { when: function () { return sess && sess.phase === 'analysis' && sess.scanned && !Object.keys(sess.inspected).length; }, text: 'Tap a <b>highlighted area</b> of the face to inspect it. Try the magnifier too.', target: '#face' },
    { when: function () { return sess && sess.phase === 'analysis' && !sess.typeGuess; }, text: 'Shiny forehead but normal cheeks? Choose the <b>skin type</b> that fits.', target: '.types' },
    { when: function () { return sess && sess.phase === 'analysis'; }, text: 'Tick the <b>concerns</b> you spotted, then press <b>Create skin report</b>.', target: '#makeReport' },
    { when: function () { return sess && sess.phase === 'report'; }, text: 'The report shows a suggested plan. Press <b>Begin treatment</b>.', target: '#beginTreat' },
    { when: function () { return sess && sess.phase === 'treat' && !usedTool('cleanse'); }, text: 'Pick the <b>Cleansing Brush</b> and a cleanser, then move in <b>small circles</b> over the face.', target: '[data-tool="cleanse"]' },
    { when: function () { return sess && sess.phase === 'treat' && measures().conc < 0.5; }, text: 'Now treat her concerns. Try the <b>Blemish</b> tool on red spots and the <b>Pore wand</b> on her nose.', target: '[data-tool="pimple"]' },
    { when: function () { return sess && sess.phase === 'treat'; }, text: 'Finish with <b>serum</b>, <b>moisturiser</b> and <b>SPF</b>, then press <b>Finish treatment</b>.', target: '#finishBtn' }
  ];
  function coachHide() { $('#coach').hidden = true; $$('.coach-target').forEach(function (n) { n.classList.remove('coach-target'); }); }
  function coachCheck() {
    if (S.tut < 0 || !$('#results').hidden) { coachHide(); return; }
    var step = null;
    for (var i = 0; i < COACH.length; i++) if (COACH[i].when()) { step = COACH[i]; break; }
    $$('.coach-target').forEach(function (n) { n.classList.remove('coach-target'); });
    if (!step) { $('#coach').hidden = true; return; }
    var el = $('#coach');
    el.innerHTML = '<div class="av"><svg width="34" height="34" viewBox="-20 -20 40 40" aria-hidden="true"><g fill="#efc4bd"><ellipse cx="0" cy="-10" rx="6" ry="10"/><ellipse cx="0" cy="-10" rx="6" ry="10" transform="rotate(72)"/><ellipse cx="0" cy="-10" rx="6" ry="10" transform="rotate(144)"/><ellipse cx="0" cy="-10" rx="6" ry="10" transform="rotate(216)"/><ellipse cx="0" cy="-10" rx="6" ry="10" transform="rotate(288)"/></g><circle r="5" fill="#c39a52"/></svg></div><div><p>' + step.text + '</p><div class="acts"><button type="button" id="coachSkip">Skip tutorial</button></div></div>';
    el.hidden = false;
    var tg = step.target && $(step.target); if (tg) tg.classList.add('coach-target');
  }
  document.addEventListener('click', function (ev) { if (ev.target && ev.target.id === 'coachSkip') { S.tut = -1; save(); coachHide(); } setTimeout(coachCheck, 0); });
  setInterval(function () { if (S.tut >= 0 && screen === 'room') coachCheck(); }, 700);

  /* ---------- routing ---------- */
  var screen = 'reception', SCREENS = ['reception', 'room', 'shelf', 'shop', 'records'];
  function go(to) {
    if (SCREENS.indexOf(to) < 0) to = 'reception';
    screen = to;
    SCREENS.forEach(function (s) { $('#scr-' + s).hidden = s !== to; });
    $$('.nav button').forEach(function (b) { if (b.getAttribute('data-go') === to) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    if (location.hash !== '#' + to) history.replaceState(null, '', '#' + to);
    if (to === 'reception') renderReception();
    else if (to === 'room') renderRoom();
    else if (to === 'shelf') renderShelf();
    else if (to === 'shop') renderShop();
    else if (to === 'records') renderRecords();
    renderHUD(); coachCheck();
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', function () { var h = location.hash.slice(1); if (h && h !== screen) go(h); });
  $('#sfxBtn').addEventListener('click', function () { S.sfx = !S.sfx; save(); renderHUD(); if (S.sfx) sfx('pick'); });
  $('#musBtn').addEventListener('click', function () { S.music = !S.music; save(); renderHUD(); setMusic(S.music); });
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && !$('#results').hidden) closeResults('reception'); });

  applyRoom();
  go((location.hash || '#reception').slice(1) === 'room' ? 'reception' : (location.hash || '#reception').slice(1));
  window.GUCdebug = { state: function () { return S; }, sess: function () { return sess; }, measures: function () { return sess ? measures() : null; } };
})(window.GUC);
