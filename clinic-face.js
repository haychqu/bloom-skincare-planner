/* Glow Up Clinic: portrait drawing and the skin-condition model */
(function (G) {
  'use strict';
  var PI = Math.PI;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  G.clamp = clamp;
  G.rng = function (seed) { var s = (seed >>> 0) || 1; return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };
  function hexA(hex, a) {
    var h = hex.replace('#', ''), n = parseInt(h.length === 3 ? h.replace(/./g, '$&$&') : h, 16);
    return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function mix(a, b, t) {
    var x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
    var r = Math.round((x >> 16 & 255) * (1 - t) + (y >> 16 & 255) * t), g = Math.round((x >> 8 & 255) * (1 - t) + (y >> 8 & 255) * t), bl = Math.round((x & 255) * (1 - t) + (y & 255) * t);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1);
  }
  G.hexA = hexA; G.mix = mix;

  /* ---------- face geometry ---------- */
  var pathCache = {};
  G.facePath = function (L) {
    var key = (L.fw || 1) + '|' + (L.jaw || 1);
    if (pathCache[key]) return pathCache[key];
    var fw = L.fw || 1, j = L.jaw || 1, X = function (x) { return 180 + (x - 180) * fw; };
    var p = new Path2D();
    p.moveTo(180, 80);
    p.bezierCurveTo(X(246), 80, X(288), 126, X(288), 200);
    p.bezierCurveTo(X(288), 262, X(266 - (j - 1) * 30), 316, X(226 + (j - 1) * 10), 341);
    p.bezierCurveTo(X(208), 353, X(194), 358, 180, 358);
    p.bezierCurveTo(X(166), 358, X(152), 353, X(134 - (j - 1) * 10), 341);
    p.bezierCurveTo(X(94 + (j - 1) * 30), 316, X(72), 262, X(72), 200);
    p.bezierCurveTo(X(72), 126, X(114), 80, 180, 80);
    p.closePath();
    pathCache[key] = p;
    return p;
  };
  G.regionAt = function (x, y) {
    var best = null, bd = 1e9;
    G.REG_KEYS.forEach(function (k) {
      var r = G.REG[k], d = Math.pow((x - r.x) / (r.rx + 14), 2) + Math.pow((y - r.y) / (r.ry + 14), 2);
      if (d < bd) { bd = d; best = k; }
    });
    return bd < 2.6 ? best : null;
  };
  function randIn(R, reg, pad) {
    var r = G.REG[reg], a = R() * PI * 2, d = Math.sqrt(R()) * (1 - (pad || 0));
    return { x: r.x + Math.cos(a) * r.rx * d, y: r.y + Math.sin(a) * r.ry * d };
  }

  /* ---------- condition generation ---------- */
  G.makeCond = function (client, seed, sev) {
    var R = G.rng(seed), regs = {}, marks = [];
    sev = sev || 1;
    G.REG_KEYS.forEach(function (k) {
      regs[k] = { grime: 0.5 + R() * 0.25, oil: 0.12, dull: 0.12, dry: 0.08, hydro: 0.6, exf: 0, moist: 0, serum: 0, spf: 0, mist: 0, specks: [] };
      for (var i = 0; i < 9; i++) regs[k].specks.push(randIn(R, k, 0.05));
    });
    function add(k, reg, r, v, extra) { var p = randIn(R, reg, 0.12); var m = { k: k, x: p.x, y: p.y, r: r, v: v, reg: reg, patch: 0, seed: R() }; if (extra) for (var e in extra) m[e] = extra[e]; marks.push(m); }
    function n(base) { return Math.max(1, Math.round(base * sev)); }
    var c = client.concerns;
    if (c.indexOf('acne') > -1) { var na = n(5 + R() * 2); for (var i = 0; i < na; i++) add('acne', ['cheekL', 'cheekR', 'chin', 'forehead', 'cheekL', 'cheekR'][Math.floor(R() * 6)], 3.6 + R() * 2, 1); }
    if (c.indexOf('blackheads') > -1) { var nb = n(15 + R() * 5); for (i = 0; i < nb; i++) add('bh', R() < 0.72 ? 'nose' : 'chin', 1.3 + R() * 0.5, 1); }
    if (c.indexOf('oil') > -1) { ['forehead', 'nose', 'chin'].forEach(function (k) { regs[k].oil = clamp(0.72 + 0.12 * sev + R() * 0.08, 0, 1); }); regs.cheekL.oil = regs.cheekR.oil = 0.38; }
    if (c.indexOf('dryness') > -1) { ['cheekL', 'cheekR', 'forehead', 'chin'].forEach(function (k) { regs[k].dry = 0.72; }); var nf = n(8); for (i = 0; i < nf; i++) add('flake', ['cheekL', 'cheekR', 'forehead', 'chin', 'cheekL', 'cheekR'][Math.floor(R() * 6)], 7 + R() * 5, 1); }
    if (c.indexOf('dullness') > -1) G.REG_KEYS.forEach(function (k) { regs[k].dull = clamp(0.62 + 0.1 * sev, 0, 1); });
    if (c.indexOf('dehydration') > -1) G.REG_KEYS.forEach(function (k) { regs[k].hydro = 0.14; regs[k].dull = Math.max(regs[k].dull, 0.35); });
    if (c.indexOf('redness') > -1) { add('red', 'cheekL', 22 + R() * 5, 0.95); add('red', 'cheekR', 22 + R() * 5, 0.95); add('red', 'nose', 13, 0.8); if (sev > 1.1) add('red', 'chin', 14, 0.8); add('red', R() < 0.5 ? 'cheekL' : 'cheekR', 15, 0.8); }
    if (c.indexOf('irritation') > -1) { var ni = n(3); for (i = 0; i < ni; i++) add('irr', ['chin', 'forehead', 'cheekL', 'cheekR'][Math.floor(R() * 4)], 9 + R() * 4, 1); }
    if (c.indexOf('texture') > -1 || c.indexOf('congestion') > -1) { var nt = n(c.indexOf('texture') > -1 ? 20 : 14); for (i = 0; i < nt; i++) add('bump', ['cheekL', 'cheekR', 'forehead', 'chin'][Math.floor(R() * 4)], 1.8 + R() * 0.8, 1); }
    if (c.indexOf('congestion') > -1) G.REG_KEYS.forEach(function (k) { regs[k].grime = clamp(regs[k].grime + 0.2, 0, 1); });
    if (c.indexOf('pores') > -1) { var np = n(30); for (i = 0; i < np; i++) add('pore', ['nose', 'cheekL', 'cheekR', 'nose'][Math.floor(R() * 4)], 1.2, 1); }
    if (c.indexOf('lines') > -1) {
      marks.push({ k: 'line', reg: 'forehead', v: 0.95, pts: [[132, 136], [180, 130], [228, 136]] });
      marks.push({ k: 'line', reg: 'forehead', v: 0.85, pts: [[142, 152], [180, 147], [218, 152]] });
      marks.push({ k: 'line', reg: 'eyeL', v: 0.9, pts: [[116, 229], [136, 235], [156, 230]] });
      marks.push({ k: 'line', reg: 'eyeR', v: 0.9, pts: [[204, 230], [224, 235], [244, 229]] });
      marks.push({ k: 'line', reg: 'eyeL', v: 0.8, pts: [[96, 200], [92, 207], [95, 214]] });
      marks.push({ k: 'line', reg: 'eyeR', v: 0.8, pts: [[264, 200], [268, 207], [265, 214]] });
      marks.forEach(function (m) { if (m.k === 'line') { m.x = m.pts[1][0]; m.y = m.pts[1][1]; m.r = 22; } });
    }
    if (c.indexOf('uneven') > -1) { var nu = n(5); for (i = 0; i < nu; i++) add('tone', ['cheekL', 'cheekR', 'forehead', 'cheekL', 'cheekR'][Math.floor(R() * 5)], 13 + R() * 9, 0.9); }
    return { regs: regs, marks: marks };
  };
  G.cloneCond = function (c) { return JSON.parse(JSON.stringify(c)); };

  function avg(cond, key, list) { list = list || G.REG_KEYS; var s = 0; list.forEach(function (k) { s += cond.regs[k][key]; }); return s / list.length; }
  function msum(cond, kind) { var s = 0; cond.marks.forEach(function (m) { if (m.k === kind) s += m.v; }); return s; }
  G.avgReg = avg;
  /* how much of each concern is still visible (higher = worse) */
  G.sevOf = function (cond, c) {
    switch (c) {
      case 'acne': return msum(cond, 'acne');
      case 'blackheads': return msum(cond, 'bh');
      case 'oil': return avg(cond, 'oil', ['forehead', 'nose', 'chin']);
      case 'dryness': return msum(cond, 'flake') * 0.12 + avg(cond, 'dry');
      case 'dullness': return avg(cond, 'dull');
      case 'dehydration': return 1 - avg(cond, 'hydro');
      case 'redness': return msum(cond, 'red');
      case 'irritation': return msum(cond, 'irr');
      case 'texture': return msum(cond, 'bump');
      case 'pores': return msum(cond, 'pore');
      case 'congestion': return msum(cond, 'bump') * 0.5 + avg(cond, 'grime') * 4;
      case 'lines': return msum(cond, 'line');
      case 'uneven': return msum(cond, 'tone');
    }
    return 0;
  };
  G.improveOf = function (init, cond, c) {
    var a = G.sevOf(init, c), b = G.sevOf(cond, c);
    if (c === 'dehydration') { a = Math.max(0.01, a - 0.08); b = Math.max(0, b - 0.08); }
    return a <= 0.0001 ? 1 : clamp(1 - b / a, 0, 1);
  };
  G.regionFindings = function (cond, k, pro) {
    var r = cond.regs[k], out = [], pct = function (v) { return pro ? ' <b>' + Math.round(clamp(v, 0, 1) * 100) + '%</b>' : ''; };
    var cnt = function (kind) { return cond.marks.filter(function (m) { return m.reg === k && m.k === kind && m.v > 0.2; }).length; };
    if (r.grime > 0.3) out.push('Surface buildup from the day' + pct(r.grime));
    if (r.oil > 0.45) out.push('Shiny, oily surface' + pct(r.oil));
    if (r.dull > 0.4) out.push('Looks dull and flat' + pct(r.dull));
    if (r.hydro < 0.35) out.push('Low hydration, lacks bounce' + pct(1 - r.hydro));
    var f = cnt('flake'); if (f || r.dry > 0.45) out.push((f ? f + ' dry, flaky patch' + (f > 1 ? 'es' : '') : 'Feels dry and tight') + pct(r.dry));
    var a = cnt('acne'); if (a) out.push(a + ' blemish' + (a > 1 ? 'es' : ''));
    var b = cnt('bh'); if (b) out.push(b + ' blackhead' + (b > 1 ? 's' : ''));
    if (cnt('red')) out.push('Visible redness');
    if (cnt('irr')) out.push('Irritated-looking patches');
    var bu = cnt('bump'); if (bu) out.push('Bumpy texture (' + bu + ' small bumps)');
    if (cnt('pore')) out.push('Enlarged-looking pores');
    if (cnt('line')) out.push('Fine lines');
    if (cnt('tone')) out.push('Darker, uneven patches');
    return out;
  };

  /* ---------- drawing ---------- */
  function hairBack(ctx, L) {
    var c = L.hair, fw = L.fw || 1, g = ctx.createLinearGradient(0, 60, 0, 420);
    g.addColorStop(0, mix(c, '#ffffff', 0.08)); g.addColorStop(1, L.hair2 || c);
    ctx.fillStyle = g;
    ctx.beginPath();
    var s = L.style;
    if (s === 'long' || s === 'braids') {
      ctx.moveTo(180 - 132 * fw, 200);
      ctx.bezierCurveTo(180 - 140 * fw, 60, 180 + 140 * fw, 60, 180 + 132 * fw, 200);
      ctx.bezierCurveTo(180 + 140 * fw, 300, 180 + 150 * fw, 380, 180 + 120 * fw, 440);
      ctx.lineTo(180 - 120 * fw, 440);
      ctx.bezierCurveTo(180 - 150 * fw, 380, 180 - 140 * fw, 300, 180 - 132 * fw, 200);
      ctx.fill();
      if (s === 'braids') {
        ctx.strokeStyle = hexA('#000000', 0.25); ctx.lineWidth = 1.5;
        for (var i = -6; i <= 6; i++) { if (Math.abs(i) < 4) continue; ctx.beginPath(); ctx.moveTo(180 + i * 21 * fw, 150); ctx.quadraticCurveTo(180 + i * 23 * fw, 300, 180 + i * 19 * fw, 440); ctx.stroke(); }
      }
    } else if (s === 'bob') {
      ctx.moveTo(180 - 128 * fw, 200);
      ctx.bezierCurveTo(180 - 136 * fw, 62, 180 + 136 * fw, 62, 180 + 128 * fw, 200);
      ctx.bezierCurveTo(180 + 128 * fw, 260, 180 + 122 * fw, 300, 180 + 112 * fw, 318);
      ctx.lineTo(180 - 112 * fw, 318);
      ctx.bezierCurveTo(180 - 122 * fw, 300, 180 - 128 * fw, 260, 180 - 128 * fw, 200);
      ctx.fill();
    } else if (s === 'curly') {
      ctx.ellipse(180, 190, 138 * fw, 140, 0, 0, PI * 2); ctx.fill();
      for (var a = 0; a < PI * 2; a += 0.32) {
        var x = 180 + Math.cos(a) * 138 * fw, y = 190 + Math.sin(a) * 140;
        if (y > 300) continue;
        ctx.beginPath(); ctx.arc(x, y, 30, 0, PI * 2); ctx.fill();
      }
    } else if (s === 'bun' || s === 'braid') {
      ctx.ellipse(180, 175, 120 * fw, 128, 0, 0, PI * 2); ctx.fill();
      if (s === 'bun') { ctx.beginPath(); ctx.arc(180, 58, 38, 0, PI * 2); ctx.fill(); }
    } else {
      ctx.ellipse(180, 170, 116 * fw, 112, 0, 0, PI * 2); ctx.fill();
    }
  }
  function hairFront(ctx, L) {
    var c = L.hair, fw = L.fw || 1, s = L.style;
    ctx.fillStyle = c;
    if (s === 'long' || s === 'bob' || s === 'braids') {
      var low = s === 'bob' ? 300 : 360;
      [-1, 1].forEach(function (d) {
        ctx.beginPath();
        ctx.moveTo(180 + d * 96 * fw, 128);
        ctx.quadraticCurveTo(180 + d * 70 * fw, 190, 180 + d * 92 * fw, low);
        ctx.quadraticCurveTo(180 + d * 128 * fw, low - 40, 180 + d * 120 * fw, 160);
        ctx.closePath(); ctx.fill();
      });
    } else if (s === 'braid') {
      ctx.fillStyle = c;
      for (var i = 0; i < 9; i++) { var t = i / 8, x = 262 + t * 34, y = 160 + t * 250; ctx.beginPath(); ctx.ellipse(x, y, 15, 18, 0.3, 0, PI * 2); ctx.fill(); }
      ctx.strokeStyle = hexA('#000000', 0.3); ctx.lineWidth = 1.2;
      for (i = 0; i < 9; i++) { var t2 = i / 8; ctx.beginPath(); ctx.arc(262 + t2 * 34, 160 + t2 * 250, 12, 0.4, 2.4); ctx.stroke(); }
    } else if (s === 'pixie') {
      ctx.beginPath(); ctx.moveTo(84 * fw + 180 - 180 * fw, 150); ctx.quadraticCurveTo(110, 96, 200, 104); ctx.quadraticCurveTo(140, 128, 92, 178); ctx.closePath(); ctx.fill();
    } else if (s === 'curly') {
      for (var a = PI * 1.12; a < PI * 1.9; a += 0.14) { ctx.beginPath(); ctx.arc(180 + Math.cos(a) * 112 * fw, 190 + Math.sin(a) * 118, 13, 0, PI * 2); ctx.fill(); }
    }
  }
  function headband(ctx, L) {
    var fw = L.fw || 1;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = L.band || '#f6cfc9'; ctx.lineWidth = 30;
    ctx.beginPath(); ctx.ellipse(180, 192, 114 * fw, 118, 0, PI * 1.08, PI * 1.92); ctx.stroke();
    ctx.strokeStyle = hexA('#ffffff', 0.45); ctx.lineWidth = 2; ctx.setLineDash([2, 5]);
    ctx.beginPath(); ctx.ellipse(180, 192, 104 * fw, 108, 0, PI * 1.1, PI * 1.9); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(180, 192, 124 * fw, 128, 0, PI * 1.1, PI * 1.9); ctx.stroke();
    ctx.setLineDash([]);
    /* bow */
    ctx.fillStyle = L.band || '#f6cfc9';
    ctx.beginPath(); ctx.ellipse(160, 70, 22, 13, -0.35, 0, PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(200, 70, 22, 13, 0.35, 0, PI * 2); ctx.fill();
    ctx.fillStyle = mix(L.band || '#f6cfc9', '#000000', 0.08);
    ctx.beginPath(); ctx.arc(180, 73, 9, 0, PI * 2); ctx.fill();
    ctx.restore();
  }
  function eye(ctx, cx, cy, s, closed, iris, flip) {
    ctx.save();
    if (closed) {
      ctx.strokeStyle = '#2a1c17'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx - 22 * s, cy - 1); ctx.quadraticCurveTo(cx, cy + 9 * s, cx + 22 * s, cy - 1); ctx.stroke();
      for (var i = 0; i < 4; i++) { var t = 0.25 + i * 0.18, x = cx + (t - 0.5) * 44 * s * flip, y = cy + 4 * s + Math.sin(t * PI) * 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 2 * flip, y + 5); ctx.stroke(); }
      ctx.restore(); return;
    }
    var p = new Path2D();
    p.moveTo(cx - 23 * s, cy + 1); p.quadraticCurveTo(cx - 2 * flip, cy - 18 * s, cx + 23 * s, cy - 1); p.quadraticCurveTo(cx + 2 * flip, cy + 13 * s, cx - 23 * s, cy + 1); p.closePath();
    ctx.fillStyle = '#fbf6f1'; ctx.fill(p);
    ctx.save(); ctx.clip(p);
    var ig = ctx.createRadialGradient(cx, cy - 1, 2, cx, cy - 1, 10 * s);
    ig.addColorStop(0, mix(iris, '#ffffff', 0.25)); ig.addColorStop(1, mix(iris, '#000000', 0.35));
    ctx.fillStyle = ig; ctx.beginPath(); ctx.arc(cx, cy - 1, 9.8 * s, 0, PI * 2); ctx.fill();
    ctx.fillStyle = '#120c0a'; ctx.beginPath(); ctx.arc(cx, cy - 1, 4.6 * s, 0, PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.arc(cx + 3 * s, cy - 4 * s, 2.2 * s, 0, PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(80,50,40,0.18)'; ctx.fillRect(cx - 30, cy - 20, 60, 8);
    ctx.restore();
    ctx.strokeStyle = '#2a1c17'; ctx.lineWidth = 2.8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - 23 * s, cy + 1); ctx.quadraticCurveTo(cx - 2 * flip, cy - 18 * s, cx + 23 * s, cy - 1); ctx.stroke();
    ctx.lineWidth = 1.8;
    var ox = cx + 23 * s * flip;
    for (var k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(ox - flip * k * 5, cy - 2 - k * 1.5); ctx.lineTo(ox + flip * (4 - k), cy - 7 - k * 2.5); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(60,35,25,0.22)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(cx - 20 * s, cy - 10 * s); ctx.quadraticCurveTo(cx, cy - 22 * s, cx + 20 * s, cy - 11 * s); ctx.stroke();
    ctx.restore();
  }

  /* draws a full portrait; o: { t, closed, mood (-1..1), effects: fn, overlay: fn, chair, small } */
  G.drawPortrait = function (ctx, client, cond, o) {
    o = o || {};
    var L = client.look, fw = L.fw || 1, t = o.t || 0, face = G.facePath(L);
    ctx.save();
    if (o.chair) {
      var cg = ctx.createLinearGradient(0, 30, 0, 440);
      cg.addColorStop(0, '#f4e9dc'); cg.addColorStop(1, '#e6d3bf');
      ctx.fillStyle = cg; ctx.beginPath(); ctx.ellipse(180, 210, 162, 196, 0, 0, PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(176,140,98,0.35)'; ctx.lineWidth = 2; ctx.setLineDash([4, 6]);
      ctx.beginPath(); ctx.ellipse(180, 210, 150, 184, 0, 0, PI * 2); ctx.stroke(); ctx.setLineDash([]);
    }
    hairBack(ctx, L);
    /* neck and gown */
    var ng = ctx.createLinearGradient(0, 300, 0, 400);
    ng.addColorStop(0, mix(L.skin, L.shade, 0.75)); ng.addColorStop(0.4, mix(L.skin, L.shade, 0.25)); ng.addColorStop(1, L.skin);
    ctx.fillStyle = ng; ctx.beginPath(); ctx.moveTo(146, 300); ctx.lineTo(214, 300); ctx.lineTo(220, 410); ctx.lineTo(140, 410); ctx.closePath(); ctx.fill();
    ctx.fillStyle = L.gown || '#f7efe6';
    ctx.beginPath(); ctx.moveTo(10, 440); ctx.bezierCurveTo(22, 396, 84, 372, 140, 368); ctx.lineTo(180, 430); ctx.lineTo(220, 368); ctx.bezierCurveTo(276, 372, 338, 396, 350, 440); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(176,140,98,0.4)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(140, 368); ctx.lineTo(180, 430); ctx.lineTo(220, 368); ctx.stroke();
    /* ears */
    ctx.fillStyle = mix(L.skin, L.shade, 0.35);
    [-1, 1].forEach(function (d) { ctx.beginPath(); ctx.ellipse(180 + d * 107 * fw, 222, 13, 25, d * 0.15, 0, PI * 2); ctx.fill(); });
    /* face */
    var fg = ctx.createRadialGradient(180, 200, 40, 180, 215, 175);
    fg.addColorStop(0, mix(L.skin, '#ffffff', 0.06)); fg.addColorStop(0.65, L.skin); fg.addColorStop(1, L.shade);
    ctx.fillStyle = fg; ctx.fill(face);
    ctx.save(); ctx.clip(face);
    /* soft contour and blush */
    [[118, 275], [242, 275]].forEach(function (p) { var b = ctx.createRadialGradient(p[0], p[1], 2, p[0], p[1], 38); b.addColorStop(0, hexA(L.blush, 0.32)); b.addColorStop(1, hexA(L.blush, 0)); ctx.fillStyle = b; ctx.fillRect(p[0] - 40, p[1] - 40, 80, 80); });
    if (L.freckles) { ctx.fillStyle = hexA(L.shade, 0.55); var FR = G.rng(7); for (var i = 0; i < 38; i++) { var fx = 120 + FR() * 120, fy = 236 + FR() * 46; if (Math.abs(fx - 180) < 14 && fy < 250) continue; ctx.beginPath(); ctx.arc(fx, fy, 0.9 + FR() * 0.9, 0, PI * 2); ctx.fill(); } }
    if (L.age) { ctx.strokeStyle = hexA(L.shade, 0.35); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(160, 268); ctx.quadraticCurveTo(146, 290, 152, 312); ctx.moveTo(200, 268); ctx.quadraticCurveTo(214, 290, 208, 312); ctx.stroke(); }
    G.drawCond(ctx, client, cond, t);
    ctx.restore();
    /* features */
    var mood = o.mood || 0, by = 172 - (mood > 0.5 ? 2 : 0);
    ctx.strokeStyle = L.brow; ctx.lineCap = 'round';
    [-1, 1].forEach(function (d) {
      ctx.lineWidth = 5.5; ctx.beginPath();
      var inner = 180 + d * 20, outer = 180 + d * 68, wince = mood < -0.3 ? -4 : 0;
      ctx.moveTo(inner, by + 4 + wince); ctx.quadraticCurveTo(180 + d * 46, by - 8, outer, by + 2); ctx.stroke();
      ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(180 + d * 46, by - 5); ctx.lineTo(outer + d * 4, by + 4); ctx.stroke();
    });
    var es = L.eye || 1;
    eye(ctx, 136, 203, es, o.closed, L.iris, -1);
    eye(ctx, 224, 203, es, o.closed, L.iris, 1);
    ctx.strokeStyle = hexA(L.shade, 0.75); ctx.lineWidth = 1.8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(171, 212); ctx.quadraticCurveTo(166, 238, 165, 256); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(163, 262); ctx.quadraticCurveTo(170, 273, 180, 271); ctx.quadraticCurveTo(190, 273, 197, 262); ctx.stroke();
    ctx.fillStyle = hexA(L.shade, 0.55); ctx.beginPath(); ctx.ellipse(172, 266, 3.6, 2, 0.3, 0, PI * 2); ctx.ellipse(188, 266, 3.6, 2, -0.3, 0, PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.beginPath(); ctx.ellipse(181, 254, 6, 4, 0, 0, PI * 2); ctx.fill();
    /* lips */
    var w = 27 * (L.lw || 1), cy = 307, sm = mood, cyC = cy - sm * 3.5;
    ctx.fillStyle = L.lip;
    ctx.beginPath(); ctx.moveTo(180 - w, cyC); ctx.bezierCurveTo(180 - w * 0.6, cy - 9, 180 - 7, cy - 12, 180, cy - 7); ctx.bezierCurveTo(180 + 7, cy - 12, 180 + w * 0.6, cy - 9, 180 + w, cyC); ctx.quadraticCurveTo(180, cy + 3 + sm * 4, 180 - w, cyC); ctx.fill();
    ctx.fillStyle = mix(L.lip, '#ffffff', 0.12);
    ctx.beginPath(); ctx.moveTo(180 - w, cyC); ctx.quadraticCurveTo(180, cy + 3 + sm * 4, 180 + w, cyC); ctx.quadraticCurveTo(180, cy + 15 + sm * 4, 180 - w, cyC); ctx.fill();
    ctx.strokeStyle = mix(L.lip, '#000000', 0.4); ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(180 - w, cyC); ctx.quadraticCurveTo(180, cy + 3 + sm * 4, 180 + w, cyC); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.beginPath(); ctx.ellipse(180, cy + 7 + sm * 3, 8, 2.4, 0, 0, PI * 2); ctx.fill();
    hairFront(ctx, L);
    headband(ctx, L);
    if (o.overlay) { ctx.save(); ctx.clip(face); o.overlay(ctx, face); ctx.restore(); }
    if (o.effects) o.effects(ctx);
    ctx.restore();
  };

  /* soft elliptical glow that fades fully to transparent, so no edges show */
  function glowE(ctx, cx, cy, rx, ry, rgb, a, ox, oy) {
    ctx.save(); ctx.translate(cx, cy); ctx.scale(1, ry / rx);
    var g = ctx.createRadialGradient(ox || 0, (oy || 0) * rx / ry, 0.5, 0, 0, rx);
    g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(0.55, 'rgba(' + rgb + ',' + (a * 0.45) + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, PI * 2); ctx.fill(); ctx.restore();
  }
  /* draws every visible concern on the skin (already clipped to the face) */
  G.drawCond = function (ctx, client, cond, t) {
    var L = client.look, dark = mix(L.shade, '#000000', 0.35), i;
    var deep = parseInt(L.skin.slice(1, 3), 16) < 140;
    G.REG_KEYS.forEach(function (k) {
      var r = G.REG[k], s = cond.regs[k];
      if (s.grime > 0.02) {
        glowE(ctx, r.x, r.y, r.rx * 1.3, r.ry * 1.45, '120,98,78', 0.2 * s.grime);
        ctx.fillStyle = 'rgba(95,78,62,' + (0.32 * s.grime) + ')';
        s.specks.forEach(function (p) { ctx.beginPath(); ctx.arc(p.x, p.y, 0.9, 0, PI * 2); ctx.fill(); });
      }
      if (s.dry > 0.1) {
        glowE(ctx, r.x, r.y, r.rx * 1.2, r.ry * 1.3, '250,240,232', 0.2 * s.dry);
      }
    });
    /* dullness veil, then radiance from hydration */
    var dull = G.avgReg(cond, 'dull'), hyd = G.avgReg(cond, 'hydro');
    if (dull > 0.01) { ctx.fillStyle = 'rgba(150,140,132,' + (0.22 * dull) + ')'; ctx.fillRect(40, 60, 280, 320); }
    var glow = clamp((hyd - 0.35) * 1.4, 0, 1) * (1 - dull * 0.7);
    if (glow > 0.02) {
      [[124, 250, 40], [236, 250, 40], [180, 140, 46], [180, 230, 18]].forEach(function (p) {
        var g = ctx.createRadialGradient(p[0], p[1], 1, p[0], p[1], p[2]);
        g.addColorStop(0, 'rgba(255,250,240,' + (0.34 * glow) + ')'); g.addColorStop(1, 'rgba(255,250,240,0)');
        ctx.fillStyle = g; ctx.fillRect(p[0] - p[2], p[1] - p[2], p[2] * 2, p[2] * 2);
      });
    }
    var tone = cond.marks;
    for (i = 0; i < tone.length; i++) {
      var m = tone[i]; if (m.v < 0.01) continue;
      if (m.k === 'tone') {
        var tg = ctx.createRadialGradient(m.x, m.y, 1, m.x, m.y, m.r);
        tg.addColorStop(0, hexA(dark, 0.34 * m.v)); tg.addColorStop(1, hexA(dark, 0));
        ctx.fillStyle = tg; ctx.fillRect(m.x - m.r, m.y - m.r, m.r * 2, m.r * 2);
      } else if (m.k === 'red' || m.k === 'irr') {
        var col = deep ? '150,40,50' : '226,74,74', rr = m.k === 'irr' ? m.r * (0.8 + 0.2 * Math.sin(t * 2 + m.seed * 6)) : m.r;
        var rg = ctx.createRadialGradient(m.x, m.y, 1, m.x, m.y, rr);
        rg.addColorStop(0, 'rgba(' + col + ',' + ((m.k === 'irr' ? 0.55 : 0.42) * m.v) + ')'); rg.addColorStop(1, 'rgba(' + col + ',0)');
        ctx.fillStyle = rg; ctx.fillRect(m.x - rr, m.y - rr, rr * 2, rr * 2);
      }
    }
    /* oil shine */
    G.REG_KEYS.forEach(function (k) {
      var r = G.REG[k], s = cond.regs[k];
      if (s.oil > 0.15) {
        glowE(ctx, r.x, r.y, r.rx * 0.95, r.ry * 0.95, '255,255,250', 0.55 * s.oil, -r.rx * 0.2, -r.ry * 0.25);
      }
      if (s.moist > 0.05 || s.serum > 0.05) {
        var dew = clamp(s.moist * 0.6 + s.serum * 0.4, 0, 1);
        glowE(ctx, r.x, r.y, r.rx, r.ry, '255,248,235', 0.22 * dew, r.rx * 0.2, -r.ry * 0.3);
      }
    });
    for (i = 0; i < tone.length; i++) {
      var q = tone[i]; if (q.v < 0.01 && !q.patch) continue;
      if (q.k === 'flake') {
        var FR = G.rng(Math.floor(q.seed * 1e6));
        ctx.fillStyle = 'rgba(253,247,240,' + (0.9 * q.v) + ')'; ctx.strokeStyle = 'rgba(200,180,165,' + (0.5 * q.v) + ')'; ctx.lineWidth = 0.6;
        for (var f = 0; f < 6; f++) {
          var fx = q.x + (FR() - 0.5) * q.r * 1.6, fy = q.y + (FR() - 0.5) * q.r * 1.2, fs = 1.5 + FR() * 2.4;
          ctx.beginPath(); ctx.moveTo(fx - fs, fy); ctx.lineTo(fx, fy - fs * 0.7); ctx.lineTo(fx + fs, fy + 0.3); ctx.lineTo(fx + fs * 0.2, fy + fs * 0.6); ctx.closePath(); ctx.fill(); ctx.stroke();
        }
      } else if (q.k === 'bump' || q.k === 'pore') {
        ctx.fillStyle = hexA(q.k === 'pore' ? dark : mix(L.skin, L.shade, 0.6), (q.k === 'pore' ? 0.5 : 0.6) * q.v);
        ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, PI * 2); ctx.fill();
        if (q.k === 'bump') { ctx.fillStyle = 'rgba(255,255,255,' + (0.35 * q.v) + ')'; ctx.beginPath(); ctx.arc(q.x - 0.6, q.y - 0.7, q.r * 0.45, 0, PI * 2); ctx.fill(); }
      } else if (q.k === 'bh') {
        ctx.fillStyle = 'rgba(48,32,26,' + (0.9 * q.v) + ')'; ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, PI * 2); ctx.fill();
      } else if (q.k === 'line') {
        ctx.strokeStyle = hexA(dark, 0.42 * q.v); ctx.lineWidth = 1.3; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(q.pts[0][0], q.pts[0][1]); ctx.quadraticCurveTo(q.pts[1][0], q.pts[1][1], q.pts[2][0], q.pts[2][1]); ctx.stroke();
      } else if (q.k === 'acne') {
        var ar = q.r * (0.55 + 0.45 * q.v);
        var ag = ctx.createRadialGradient(q.x, q.y, 0.5, q.x, q.y, ar * 2.1);
        ag.addColorStop(0, deep ? 'rgba(140,40,45,' + (0.85 * q.v) + ')' : 'rgba(214,72,72,' + (0.9 * q.v) + ')'); ag.addColorStop(1, 'rgba(214,72,72,0)');
        ctx.fillStyle = ag; ctx.fillRect(q.x - ar * 2.2, q.y - ar * 2.2, ar * 4.4, ar * 4.4);
        ctx.fillStyle = deep ? 'rgba(120,45,45,' + (0.8 * q.v) + ')' : 'rgba(200,80,78,' + (0.85 * q.v) + ')';
        ctx.beginPath(); ctx.arc(q.x, q.y, ar, 0, PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,230,225,' + (0.5 * q.v) + ')'; ctx.beginPath(); ctx.arc(q.x - ar * 0.3, q.y - ar * 0.35, ar * 0.35, 0, PI * 2); ctx.fill();
      }
      if (q.patch) {
        var pa = clamp(q.patch, 0, 1);
        ctx.fillStyle = 'rgba(244,232,214,' + (0.82 * pa) + ')'; ctx.strokeStyle = 'rgba(205,180,150,' + (0.9 * pa) + ')'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(q.x, q.y, q.r + 4.5, 0, PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,' + (0.4 * pa) + ')'; ctx.beginPath(); ctx.arc(q.x - 2, q.y - 2, 2.2, 0, PI * 2); ctx.fill();
      }
    }
    /* sunscreen: a light veil that settles in */
    var spf = G.avgReg(cond, 'spf');
    if (spf > 0.02) { ctx.fillStyle = 'rgba(255,255,255,' + (0.06 * spf) + ')'; ctx.fillRect(60, 70, 240, 300); }
  };
})(window.GUC);
