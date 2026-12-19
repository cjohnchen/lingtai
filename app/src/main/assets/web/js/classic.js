/* 星海琼林 · 传统密排盘（浅色纸本 · 大字号 · 流年/神煞/28宿/彩宫/星曜/命度） */
(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';

  var XIANG = {};
  ('角亢氐房心尾箕').split('').forEach(function (c) { XIANG[c] = 'east'; });
  ('斗牛女虚危室壁').split('').forEach(function (c) { XIANG[c] = 'north'; });
  ('奎娄胃昴毕觜参').split('').forEach(function (c) { XIANG[c] = 'west'; });
  ('井鬼柳星张翼轸').split('').forEach(function (c) { XIANG[c] = 'south'; });

  var C = {
    bgOuter: '#f3ead5',
    bgInner: '#fffdf6',
    paper: '#fbf6e8',
    halo: '#fffaf0',
    ink: '#32220f',
    ink2: '#594225',
    ink3: '#7d6441',
    line: '#8a6a3b',
    lineSoft: 'rgba(122,89,44,.55)',
    lineFaint: 'rgba(122,89,44,.26)',
    gold: '#a8762a',
    red: '#ae3729',
    blue: '#35659b',
    teal: '#1d756f',
    petalA: '#fffbf2',
    petalB: '#f7eedb',
    xiuA: '#fbf3e2',
    xiuB: '#f5ebd5',
    sectorA: '#fffbf2',
    sectorB: '#f9f1df',
    palace: ['#b8513f', '#c67b3a', '#b6973c', '#6f9049', '#3f8a7d',
      '#477aa5', '#5b66a4', '#7c5b98', '#9d517f', '#a95f49', '#7f7d46', '#4f8577'],
    xiang: { east: '#3f8a80', north: '#3f5b93', west: '#b08a45', south: '#a84b40' },
    planet: {
      sun: '#bf641b', moon: '#5668a6', venus: '#a27627', jupiter: '#3b784b',
      mercury: '#2f629a', mars: '#ad3a2b', saturn: '#7a5938',
      ketu: '#9c3628', rahu: '#853a72', ziqi: '#1d756f', yuebei: '#78468a'
    }
  };

  var STEMS = '甲乙丙丁戊己庚辛壬癸';
  var BRANCHES = '子丑寅卯辰巳午未申酉戌亥';

  function mk(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    if (attrs) for (var k in attrs) if (attrs.hasOwnProperty(k) && attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function txt(parent, x, y, s, attrs) {
    var t = mk('text', { x: x, y: y, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, parent);
    if (attrs) for (var k in attrs) if (attrs.hasOwnProperty(k)) t.setAttribute(k, attrs[k]);
    t.textContent = s;
    return t;
  }
  function title(parent, s) {
    var t = mk('title', null, parent);
    t.textContent = s;
    return t;
  }
  function rad(d) { return d * Math.PI / 180; }
  function bearing(lon) { var b = (135 - lon) % 360; if (b < 0) b += 360; return b; }
  function polar(r, deg) {
    var a = rad(deg);
    return [500 + r * Math.sin(a), 500 - r * Math.cos(a)];
  }
  function pt(p) { return p[0].toFixed(2) + ' ' + p[1].toFixed(2); }
  function sectorPath(rIn, rOut, lon1, lon2) {
    var b1 = bearing(lon1), b2 = bearing(lon2);
    var span = lon2 - lon1;
    if (span <= 0) span = 0.0001;
    var large = span > 180 ? 1 : 0;
    var p1 = polar(rOut, b1), p2 = polar(rOut, b2);
    var p3 = polar(rIn, b2), p4 = polar(rIn, b1);
    return 'M' + pt(p1) + ' A' + rOut + ' ' + rOut + ' 0 ' + large + ' 0 ' + pt(p2) +
      ' L' + pt(p3) + ' A' + rIn + ' ' + rIn + ' 0 ' + large + ' 1 ' + pt(p4) + ' Z';
  }
  function ring(parent, r, attrs) {
    return mk('circle', Object.assign({ cx: 500, cy: 500, r: r, fill: 'none' }, attrs || {}), parent);
  }
  function ganzhiOfYear(y) {
    var idx = ((y - 4) % 60 + 60) % 60;
    return STEMS.charAt(idx % 10) + BRANCHES.charAt(idx % 12);
  }
  function ymdNum(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || '');
    return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : 0;
  }
  function rotText(parent, x, y, s, bdeg, attrs) {
    var rot = bdeg;
    if (rot > 90 && rot < 270) rot += 180;
    var g = mk('g', { transform: 'rotate(' + rot.toFixed(1) + ' ' + x.toFixed(2) + ' ' + y.toFixed(2) + ')' }, parent);
    var t = txt(g, x, y, s, attrs);
    return t;
  }
  function fmtDegShort(seg) {
    if (!seg) return '';
    var lon = typeof seg.lon === 'number' ? seg.lon : 0;
    var d = ((lon % 30) + 30) % 30;
    var total = Math.round(d * 3600);
    var a = Math.floor(total / 3600);
    var rem = total - a * 3600;
    var m = Math.floor(rem / 60);
    var sec = rem - m * 60;
    var s = seg.branch ? (seg.branch + ' ') : '';
    return s + a + '°' + (m < 10 ? '0' : '') + m + '\u2032' + (sec < 10 ? '0' : '') + sec + '\u2033';
  }
  function parseDegStr(s) {
    var m = /^(\d+)\s*([\u4e00-\u9fff])([木金土日月火水])(?:(\d+)['\u2032]?(\d+)?)?/.exec(String(s == null ? '' : s).trim());
    if (!m) return null;
    return {
      name: m[2], elem: m[3], deg: parseInt(m[1], 10),
      min: m[4] ? parseInt(m[4], 10) : 0,
      sec: m[5] != null ? parseInt(m[5], 10) : 0
    };
  }
  function fmtXiuFull(s, numOnly) {
    if (!s) return '';
    var d = parseDegStr(s);
    if (!d) return String(s).replace(/^\d+/, '').trim();
    function p2(n) { return n < 10 ? '0' + n : '' + n; }
    var out = d.deg + '\u00b0' + p2(d.min) + '\u2032' + p2(d.sec) + '\u2033';
    return numOnly ? out : (d.name + d.elem + ' ' + out);
  }
  function fmtXiuShort(s) {
    if (!s) return '';
    return fmtXiuFull(s, false);
  }
  var _mcCanvas = null;
  function measureText(s, fs) {
    var str = String(s == null ? '' : s);
    if (!_mcCanvas) {
      try { _mcCanvas = document.createElement('canvas'); } catch (e) { _mcCanvas = null; }
    }
    var ctx = _mcCanvas && _mcCanvas.getContext ? _mcCanvas.getContext('2d') : null;
    if (!ctx) return str.length * fs * 0.62;
    ctx.font = '600 ' + fs + 'px "Noto Serif CJK SC","Songti SC","STSong","SimSun",serif';
    return ctx.measureText(str).width;
  }
  function rectHit(a, b, pad) {
    return !(a.x2 + pad < b.x1 || b.x2 + pad < a.x1 || a.y2 + pad < b.y1 || b.y2 + pad < a.y1);
  }
  function classicRectOk(b) {
    var pts = [[b.x1, b.y1], [b.x2, b.y1], [b.x1, b.y2], [b.x2, b.y2]];
    for (var i = 0; i < pts.length; i++) {
      if (Math.hypot(pts[i][0] - 500, pts[i][1] - 500) > 298) return false;
    }
    if (!(b.x2 < 409 || b.x1 > 591 || b.y2 < 410 || b.y1 > 594)) return false;
    var cx = Math.max(b.x1, Math.min(500, b.x2));
    var cy = Math.max(b.y1, Math.min(500, b.y2));
    if (Math.hypot(cx - 500, cy - 500) < 135) return false;
    return true;
  }
  function pointLon(px, py) {
    var b = Math.atan2(px - 500, -(py - 500)) * 180 / Math.PI;
    return ((135 - b) % 360 + 360) % 360;
  }
  function sectorBounds(lon) {
    var L = ((lon % 360) + 360) % 360;
    var idx = Math.floor(L / 30) % 12;
    return { start: idx * 30, end: idx * 30 + 30 };
  }
  function layoutClassicLabels(items, restarts) {
    var radii = [];
    for (var rr = 288; rr >= 122; rr -= 4) radii.push(rr);
    items.forEach(function (it) {
      var nT = it._tiers.length;
      it._tierCands = [];
      // 兜底先用最小档，保证即使布局失败也有合法字号
      var last = it._tiers[nT - 1];
      it.nameFs = last.nameFs; it.degFs = last.degFs; it.nameH = last.nameH;
      it.degTxt = last.degTxt; it.degH = last.degH; it.w = last.w; it.h = last.h;
    });
    function tierCands(it, ti) {
      var cached = it._tierCands[ti];
      if (cached) return cached;
      var T = it._tiers[ti];
      var L = ((it.lon % 360) + 360) % 360;
      var sb = sectorBounds(L);
      var lo = sb.start + 1.5, hi = sb.end - 1.5;
      var cands = [];
      for (var ri = 0; ri < radii.length; ri++) {
        for (var dlon = -15; dlon <= 15; dlon += 1) {
          var candL = L + dlon;
          if (candL < lo || candL > hi) continue;
          var p = polar(radii[ri], bearing(candL));
          var nameY = T.degTxt ? p[1] - (T.degH + 2) / 2 : p[1];
          var degY = T.degTxt ? p[1] + (T.nameH + 2) / 2 : p[1];
          var nl = pointLon(p[0], nameY);
          if (nl < sb.start + 0.8 || nl > sb.end - 0.8) continue;
          if (T.degTxt) {
            var dl = pointLon(p[0], degY);
            if (dl < sb.start + 0.8 || dl > sb.end - 0.8) continue;
          }
          var b = { x1: p[0] - T.w / 2, x2: p[0] + T.w / 2, y1: p[1] - T.h / 2, y2: p[1] + T.h / 2 };
          if (!classicRectOk(b)) continue;
          var cost = Math.abs(dlon) * 2.8 + Math.abs(radii[ri] - (it.main ? 242 : 218)) * 1.2;
          cands.push({ x: p[0], y: p[1], ang: bearing(candL), r: radii[ri], da: dlon, box: b, cost: cost,
            nameFs: T.nameFs, degFs: T.degFs, nameH: T.nameH, degTxt: T.degTxt, degH: T.degH, w: T.w, h: T.h });
        }
      }
      cands.sort(function (a, b) { return a.cost - b.cost; });
      it._tierCands[ti] = cands;
      return cands;
    }
    // 按宫分组：同宫统一字号（先选能容纳全宫的最大字号），各宫互不拖累
    var groups = [];
    for (var s = 0; s < 12; s++) groups.push([]);
    items.forEach(function (it) {
      var L = ((it.lon % 360) + 360) % 360;
      groups[Math.floor(L / 30) % 12].push(it);
    });
    var active = groups.filter(function (g) { return g.length; });
    active.forEach(function (g) { g.sort(function (a, b) { return a.ang - b.ang; }); });
    active.sort(function (a, b) { return b.length - a.length || a[0].ang - b[0].ang; });
    var seed = 20261218;
    function rnd() { seed = (seed * 1664525 + 1013904223) & 0x7fffffff; return seed / 0x7fffffff; }
    function shuffle(arr) {
      for (var i = arr.length - 1; i > 0; i--) {
        var j = Math.floor(rnd() * (i + 1));
        var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
      }
      return arr;
    }
    var placed = [];
    var levels = items.length ? Math.ceil(items[0]._tiers.length / 2) : 0;
    function findFor(it, ti, boxes) {
      var cands = tierCands(it, ti);
      for (var ci = 0; ci < cands.length; ci++) {
        var cand = cands[ci];
        var hit = false;
        for (var j = 0; j < boxes.length; j++) {
          if (rectHit(boxes[j], cand.box, 1)) { hit = true; break; }
        }
        if (!hit) return cand;
      }
      return null;
    }
    function tryGroup(order, level, mixed, numOnly) {
      var added = [];
      var picks = [];
      for (var i = 0; i < order.length; i++) {
        var it = order[i];
        var chosen = null;
        if (mixed) {
          // 保证不超过保底档位的前提下，优先给该星选更大的字号
          var maxTi = Math.min(it._tiers.length - 1, level * 2 + 1);
          for (var ti = 0; ti <= maxTi && !chosen; ti++)
            chosen = findFor(it, ti, placed.concat(added));
        } else if (numOnly) {
          // 仅纯数字宿度：避免先放的星占满全称宽框
          var tn = level * 2 + 1;
          if (tn < it._tiers.length) chosen = findFor(it, tn, placed.concat(added));
        } else {
          // 同档内先试全称宿度，再试纯数字
          for (var k = 0; k < 2 && !chosen; k++) {
            var tk = level * 2 + k;
            if (tk >= it._tiers.length) break;
            chosen = findFor(it, tk, placed.concat(added));
          }
        }
        if (!chosen) return null;
        picks.push({ it: it, c: chosen });
        added.push(chosen.box);
      }
      return picks;
    }
    function commit(picks) {
      for (var i = 0; i < picks.length; i++) {
        var it = picks[i].it, c = picks[i].c;
        it.pick = c;
        it.nameFs = c.nameFs; it.degFs = c.degFs; it.nameH = c.nameH;
        it.degTxt = c.degTxt; it.degH = c.degH; it.w = c.w; it.h = c.h;
        placed.push(c.box);
      }
    }
    function ordersOf(group) {
      if (group.length <= 1) return [group];
      if (group.length <= 5) {
        // 小宫直接枚举所有放置顺序，保证能找到可行排法
        var perms = [];
        var arr = group.slice();
        (function gen(a, l) {
          if (l === a.length) { perms.push(a.slice()); return; }
          for (var i = l; i < a.length; i++) {
            var t = a[l]; a[l] = a[i]; a[i] = t;
            gen(a, l + 1);
            t = a[l]; a[l] = a[i]; a[i] = t;
          }
        })(arr, 0);
        return perms;
      }
      var out = [group, group.slice().reverse()];
      var extra = Math.min(restarts, 12);
      for (var e = out.length; e < extra; e++) out.push(shuffle(group.slice()));
      return out;
    }
    for (var gi = 0; gi < active.length; gi++) {
      var group = active[gi];
      var done = false;
      var uniPicks = null;
      for (var level = 0; level < levels && !done; level++) {
        var orders = ordersOf(group);
        // 先尽量保留全称宿度，再全部退回纯数字（字号不降）
        for (var mo = 0; mo < 2 && !done; mo++) {
          for (var oi = 0; oi < orders.length && !done; oi++) {
            var picks = tryGroup(orders[oi], level, false, mo === 1);
            if (picks) { done = true; uniPicks = picks; }
          }
        }
      }
      if (done) {
        commit(uniPicks);
      } else {
        // 极拥挤时退化为同宫逐星选档
        var orders2 = ordersOf(group);
        for (var o2 = 0; o2 < orders2.length && !done; o2++) {
          var picks2 = tryGroup(orders2[o2], levels - 1, true, false);
          if (picks2) { commit(picks2); done = true; }
        }
      }
      if (!done) break;
    }
    if (placed.length === items.length) return true;
    // 布局失败：恢复最小档字段，配合上层兜底
    items.forEach(function (it) {
      var last = it._tiers[it._tiers.length - 1];
      it.nameFs = last.nameFs; it.degFs = last.degFs; it.nameH = last.nameH;
      it.degTxt = last.degTxt; it.degH = last.degH; it.w = last.w; it.h = last.h;
    });
    return false;
  }
  function currentLimit(meta, nowY) {
    var dx = meta.daXian || [];
    for (var i = 0; i < dx.length; i++) {
      if (nowY >= dx[i].startYear && nowY < dx[i].endYear) return dx[i];
    }
    return dx.length ? dx[dx.length - 1] : null;
  }

  function render(svg, data, opts) {
    opts = opts || {};
    var showNowOuter = !!(opts.showNow && data && data.nowPlanets && data.nowPlanets.length);
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    svg.setAttribute('viewBox', showNowOuter ? '-92 -92 1184 1184' : '0 0 1000 1000');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', '七政四余传统星盘');

    var defs = mk('defs', null, svg);
    var uid = 'mc' + Math.floor(Math.random() * 1e9);
    var grad = mk('radialGradient', { id: uid + 'bg', cx: '50%', cy: '46%', r: '62%' }, defs);
    mk('stop', { offset: '0%', 'stop-color': '#fffef8' }, grad);
    mk('stop', { offset: '68%', 'stop-color': C.paper }, grad);
    mk('stop', { offset: '100%', 'stop-color': C.bgOuter }, grad);

    var meta = (data && data.meta) || {};
    var planets = (data && data.planets) || [];
    var houses = (data && data.houses) || [];
    var xiu = (data && data.xiu) || [];
    var houseByBranch = {};
    houses.forEach(function (h) { houseByBranch[h.branchIndex] = h; });

    var nowYear = (function () {
      if (data && data.hasNow && meta.nowDate) return parseInt(meta.nowDate.slice(0, 4), 10) || new Date().getFullYear();
      return new Date().getFullYear();
    })();
    var curLimit = currentLimit(meta, nowYear);

    // ===== 盘底 =====
    mk('circle', { cx: 500, cy: 500, r: 497, fill: 'url(#' + uid + 'bg)' }, svg);
    ring(svg, 496, { stroke: C.line, 'stroke-width': 3 });
    ring(svg, 492, { stroke: C.lineSoft, 'stroke-width': 1.2 });

    // ===== 外圈：洞微大限圈（十二宫限段起始年 + 逐年刻度 + 流年限度条） =====
    var gLimit = mk('g', { 'class': 'mc-limit' }, svg);
    var dx = meta.daXian || [];
    var dxByBranch = {};
    dx.forEach(function (x) { if (x.branchIndex != null) dxByBranch[x.branchIndex] = x; });
    mk('circle', { cx: 500, cy: 500, r: 492, fill: '#fdf8ec' }, gLimit);
    for (var lb = 0; lb < 12; lb++) {
      var lx = dxByBranch[lb];
      var ll0 = lb * 30, ll1 = ll0 + 30, lmid = ll0 + 15;
      var on = curLimit && lx && curLimit.index === lx.index;
      mk('path', { d: sectorPath(446, 492, ll0, ll1),
        fill: on ? 'rgba(174,55,41,.12)' : ((lx && lx.child) ? 'rgba(168,118,42,.09)' : 'none'),
        stroke: on ? C.red : C.lineSoft, 'stroke-width': on ? 2.6 : 1.1 }, gLimit);
      if (lx) {
        var yp = polar(479, bearing(lmid));
        rotText(gLimit, yp[0], yp[1], String(lx.startYear), bearing(lmid), {
          fill: on ? C.red : C.ink,
          'font-size': on ? 25 : 22.5,
          'font-weight': '700',
          'font-family': "'Noto Serif CJK SC','Songti SC','STSong','SimSun',serif"
        });
        var np = polar(461, bearing(lmid));
        rotText(gLimit, np[0], np[1], (lx.name || '') + (lx.child ? '·童限' : ''), bearing(lmid), {
          fill: on ? C.red : C.ink2,
          'font-size': 13.5, 'font-weight': '600',
          'font-family': "'Noto Serif CJK SC','Songti SC','STSong','SimSun',serif"
        });
        var sT = ymdNum(lx.startDate), eT = ymdNum(lx.endDate);
        if (sT && eT && eT > sT) {
          for (var yy = lx.startYear + 1; yy <= lx.endYear; yy++) {
            var jan = Date.UTC(yy, 0, 1);
            if (jan > sT && jan < eT) {
              var fr = (jan - sT) / (eT - sT);
              var tlon = ll0 + 30 * fr;
              var tp0 = polar(492, bearing(tlon)), tp1 = polar(484, bearing(tlon));
              mk('line', { x1: tp0[0].toFixed(1), y1: tp0[1].toFixed(1),
                x2: tp1[0].toFixed(1), y2: tp1[1].toFixed(1),
                stroke: on ? C.red : C.line, 'stroke-opacity': on ? '.6' : '.35',
                'stroke-width': 1 }, gLimit);
            }
          }
        }
        title(gLimit, (lx.name || '') + '限 ' + lx.branch + ' · ' +
          lx.startDate + ' → ' + lx.endDate + '（' + lx.years + '年）');
      }
    }
    ring(gLimit, 492, { stroke: C.line, 'stroke-width': 1.6 });
    ring(gLimit, 446, { stroke: C.line, 'stroke-width': 1.3 });
    // 流年限度蓝条：岁首 → 次年岁首在限环上的区间
    if (meta.limitStart && meta.limitEnd && typeof meta.limitStart.lon === 'number') {
      var sLon = meta.limitStart.lon, eLon = meta.limitEnd.lon;
      function drawLimitArc(a, b) {
        if (b - a > 0.01)
          mk('path', { d: sectorPath(447, 454, a, b), fill: 'rgba(53,101,155,.62)' }, gLimit);
      }
      if (sLon >= eLon) drawLimitArc(eLon, sLon);
      else { drawLimitArc(eLon, 360); drawLimitArc(0, sLon); }
      if (meta.limitNow && typeof meta.limitNow.lon === 'number') {
        var bNow = bearing(meta.limitNow.lon);
        var np0 = polar(446, bNow), np1 = polar(462, bNow);
        mk('line', { x1: np0[0].toFixed(1), y1: np0[1].toFixed(1),
          x2: np1[0].toFixed(1), y2: np1[1].toFixed(1),
          stroke: C.red, 'stroke-width': 2.2 }, gLimit);
      }
    }

    // ===== 神煞花瓣环 =====
    var gSha = mk('g', { 'class': 'mc-shensha' }, svg);
    for (var sb = 0; sb < 12; sb++) {
      var h = houseByBranch[sb];
      var l0 = sb * 30, l1 = l0 + 30, mid = l0 + 15;
      // 花瓣形轮廓
      var a0 = polar(397, bearing(l0 + 0.8));
      var a1 = polar(440, bearing(l0 + 1.0));
      var ctrl = polar(452, bearing(mid));
      var a2 = polar(440, bearing(l1 - 1.0));
      var a3 = polar(397, bearing(l1 - 0.8));
      var petal = 'M' + pt(a0) + ' L' + pt(a1) + ' Q' + pt(ctrl) + ' ' + pt(a2) +
        ' L' + pt(a3) + ' A397 397 0 0 1 ' + pt(a0) + ' Z';
      mk('path', { d: petal, fill: sb % 2 === 0 ? C.petalA : C.petalB,
        stroke: C.lineSoft, 'stroke-width': 1.4 }, gSha);
      // 十二宫分界线
      var sp0 = polar(396, bearing(l0)), sp1 = polar(446, bearing(l0));
      mk('line', { x1: sp0[0].toFixed(1), y1: sp0[1].toFixed(1), x2: sp1[0].toFixed(1), y2: sp1[1].toFixed(1),
        stroke: C.line, 'stroke-opacity': '.45', 'stroke-width': 1.1 }, gSha);
      // 两列神煞
      var items = [];
      if (h) {
        if (h.stage) items.push(h.stage);
        (h.shensha || []).forEach(function (s) {
          if (s && items.indexOf(s) < 0) items.push(s);
        });
      }
      items = items.slice(0, 6);
      var cols = [l0 + 8.8, l0 + 21.2];
      items.forEach(function (s, idx) {
        var col = idx % 2;
        var row = Math.floor(idx / 2);
        var rr = [438, 421, 404][row];
        var lp = polar(rr, bearing(cols[col]));
        var fs = s.length > 2 ? 14.5 : (s.length > 1 ? 17 : 18.5);
        rotText(gSha, lp[0], lp[1], s, bearing(cols[col]), {
          fill: idx === 0 ? C.red : (idx === 1 ? C.ink : C.ink2),
          'font-size': fs, 'font-weight': idx === 0 ? '700' : '500',
          'font-family': "'Noto Serif CJK SC','Songti SC','STSong','SimSun',serif"
        });
      });
    }
    ring(gSha, 397, { stroke: C.line, 'stroke-width': 1.4 });

    // ===== 二十八宿环（按各宿实际黄经起讫，宿度长短不一） =====
    var gXiu = mk('g', { 'class': 'mc-xiu' }, svg);
    var xn = xiu.length || 28;
    var xStep = 360 / xn;
    for (var xi = 0; xi < xn; xi++) {
      var x = xiu[xi] || { name: '', full: '', lon: 0 };
      var xl1, xl2;
      if (xiu.length) {
        xl1 = Number(x.lon) || 0;
        var nx = xiu[(xi + 1) % xn];
        xl2 = Number(nx && nx.lon) || 0;
        if (xl2 <= xl1) xl2 += 360;
      } else {
        xl1 = xi * xStep;
        xl2 = xl1 + xStep;
      }
      var xm = (xl1 + xl2) / 2;
      var span = xl2 - xl1;
      var xiang = XIANG[x.name] || 'east';
      mk('path', { d: sectorPath(357, 396, xl1, xl2),
        fill: xi % 2 === 0 ? C.xiuA : C.xiuB, stroke: C.lineFaint, 'stroke-width': 1 }, gXiu);
      mk('path', { d: sectorPath(391, 397, xl1 + 0.15, xl2 - 0.15), fill: C.xiang[xiang] }, gXiu);
      var xp = polar(373, bearing(xm));
      var xfs = span < 2 ? 12 : (span < 6 ? 16 : 22);
      rotText(gXiu, xp[0], xp[1], x.name, bearing(xm), {
        fill: C.ink, 'font-size': xfs, 'font-weight': span < 6 ? '500' : '600',
        'font-family': "'Noto Serif CJK SC','Songti SC','STSong','SimSun',serif"
      });
      title(gXiu, x.full + '宿 · 黄经 ' + Number(x.lon || 0).toFixed(2) + '° · 宿度 ' + span.toFixed(2) + '°');
    }
    ring(gXiu, 357, { stroke: C.line, 'stroke-width': 1.6 });

    // ===== 彩色十二宫环 =====
    var gHouse = mk('g', { 'class': 'mc-houses' }, svg);
    for (var hb = 0; hb < 12; hb++) {
      var hh = houseByBranch[hb];
      var hl0 = hb * 30, hl1 = hl0 + 30, hmid = hl0 + 15;
      var col = C.palace[hb % C.palace.length];
      var isLife = hh && hh.index === 0;
      var isCur = curLimit && curLimit.branchIndex === hb;
      mk('path', {
        d: sectorPath(300, 357, hl0, hl1),
        fill: col, stroke: C.line, 'stroke-width': isCur ? 3 : 1.2,
        'stroke-opacity': isCur ? '1' : '.55'
      }, gHouse);
      if (isLife) {
        mk('path', { d: sectorPath(355, 357, hl0 + 0.3, hl1 - 0.3), fill: '#ffe9a8' }, gHouse);
      }
      // 宫名
      var np = polar(347, bearing(hmid));
      rotText(gHouse, np[0], np[1], hh ? hh.name : '', bearing(hmid), {
        fill: '#fff9ec', 'font-size': 18.5, 'font-weight': '700',
        stroke: 'rgba(46,27,10,.72)', 'stroke-width': 2.6, 'paint-order': 'stroke',
        'font-family': "'Noto Serif CJK SC','Songti SC','STSong','SimSun',serif"
      });
      // 地支大字
      var bgp = polar(326, bearing(hmid));
      txt(gHouse, bgp[0], bgp[1], hh ? hh.branch : '', {
        fill: '#fff9ec', 'font-size': 30, 'font-weight': '700',
        stroke: 'rgba(46,27,10,.78)', 'stroke-width': 3.4, 'paint-order': 'stroke',
        'font-family': "'Noto Serif CJK SC','Songti SC','STSong','SimSun',serif"
      });
      if (hh) title(gHouse, hh.name + ' · ' + hh.branch + hh.element +
        ' · 宫主 ' + (hh.ruler || '—') + (hh.stage ? ' · ' + hh.stage : '') +
        (isCur ? ' · 当前大限' : ''));
    }
    ring(gHouse, 300, { stroke: C.line, 'stroke-width': 1.8 });

    // ===== 内盘底 =====
    var gi = mk('g', { 'class': 'mc-inner' }, svg);
    ring(gi, 300, { fill: C.bgInner, stroke: 'none' });
    for (var ib = 0; ib < 12; ib++) {
      if (ib % 2 === 0) {
        mk('path', { d: sectorPath(132, 300, ib * 30, ib * 30 + 30), fill: C.sectorB, 'fill-opacity': '.75' }, gi);
      }
      var dl0 = polar(132, bearing(ib * 30)), dl1 = polar(300, bearing(ib * 30));
      mk('line', { x1: dl0[0].toFixed(1), y1: dl0[1].toFixed(1), x2: dl1[0].toFixed(1), y2: dl1[1].toFixed(1),
        stroke: C.line, 'stroke-opacity': '.24', 'stroke-width': 1 }, gi);
    }
    ring(gi, 300, { stroke: C.line, 'stroke-width': 1.8 });

    // 命度 / 身度 指针
    function lifePointer(seg, color) {
      if (!seg || typeof seg.lon !== 'number') return;
      var ang = bearing(seg.lon);
      var p0 = polar(132, ang), p1 = polar(298, ang);
      mk('line', { x1: p0[0].toFixed(1), y1: p0[1].toFixed(1), x2: p1[0].toFixed(1), y2: p1[1].toFixed(1),
        stroke: color, 'stroke-width': 2.2, 'stroke-opacity': '.65', 'stroke-dasharray': '5 4' }, gi);
      var pm = polar(293, ang);
      var diamond = 'M' + pm[0].toFixed(1) + ' ' + (pm[1] - 9).toFixed(1) +
        ' L' + (pm[0] + 7).toFixed(1) + ' ' + pm[1].toFixed(1) +
        ' L' + pm[0].toFixed(1) + ' ' + (pm[1] + 9).toFixed(1) +
        ' L' + (pm[0] - 7).toFixed(1) + ' ' + pm[1].toFixed(1) + ' Z';
      mk('path', { d: diamond, fill: color, stroke: C.halo, 'stroke-width': 1.5 }, gi);
    }
    lifePointer(meta.life, C.gold);
    if (meta.self && (!meta.life || Math.abs(meta.self.lon - meta.life.lon) > 0.5))
      lifePointer(meta.self, C.blue);

    // ===== 星曜 =====
    var gPlanets = mk('g', { 'class': 'mc-planets' }, svg);
    var placed = [];
    planets.forEach(function (p) {
      var main = p.index <= 6;
      var ang = bearing(p.lon);
      placed.push({ p: p, ang: ang, lon: p.lon, main: main,
        col: main ? (C.planet[p.key] || C.ink) : (C.planet[p.key] || C.teal) });
    });
    // 按角度排序，同角度范围分圈层避让
    placed.sort(function (a, b) { return a.ang - b.ang; });
    function pickTier(item, tiers, minGap) {
      for (var t = 0; t < tiers.length; t++) {
        var ok = true;
        for (var j = 0; j < placed.length; j++) {
          var o = placed[j];
          if (!o.r) continue;
          if (Math.abs(o.r - tiers[t]) > 1) continue;
          var d = Math.abs(o.ang - item.ang);
          if (d > 180) d = 360 - d;
          if (d < minGap) { ok = false; break; }
        }
        if (ok) return tiers[t];
      }
      return tiers[tiers.length - 1];
    }
    // 宿度标签：按宫独立选择最大可放下的字号（同宫统一字号，各宫互不拖累；标签始终留在本宫扇区内）
    var classicLevels = [
      [40, 34, 18, 16],
      [36, 32, 16, 15],
      [32, 28, 14, 13],
      [28, 25, 13, 12],
      [23, 21, 11, 10],
      [19, 18, 9, 9],
      [16, 15, 8, 8]
    ];
    placed.forEach(function (it) {
      var sel = opts.highlight === it.p.key;
      it.sel = sel;
      it._tiers = [];
      classicLevels.forEach(function (lv) {
        var nameFs = sel ? (it.main ? lv[0] + 4 : lv[1] + 4) : (it.main ? lv[0] : lv[1]);
        var degFs = it.main ? lv[2] : lv[3];
        var nameH = nameFs + 2;
        // 同字号下先试全称「宿名+五行 度°分′秒″」，再试纯数字
        [true, false].forEach(function (full) {
          var degTxt = full ? fmtXiuFull(it.p.xiu, false) : fmtXiuFull(it.p.xiu, true);
          var degH = degTxt ? Math.round(degFs * 1.18) : 0;
          var w = Math.max(measureText(it.p.name, nameFs), measureText(degTxt, degFs)) + 10;
          var h = nameH + (degTxt ? degH + 2 : 0) + 4;
          it._tiers.push({ nameFs: nameFs, degFs: degFs, nameH: nameH, degTxt: degTxt, degH: degH, w: w, h: h });
        });
      });
      delete it.pick;
    });
    var laidOut = layoutClassicLabels(placed, 40);
    if (!laidOut) {
      // 兜底：旧式分圈，保证每颗星仍有星名与宿度
      placed.forEach(function (it) {
        var tiers = it.main ? [276, 240, 204, 170] : [236, 198, 160];
        it.r = pickTier(it, tiers, it.main ? 16 : 15);
      });
      placed.forEach(function (it) {
        var lp = polar(it.r, it.ang);
        it.pick = { x: lp[0], y: lp[1], ang: it.ang };
      });
    }
    // 引线统一先画，避免压字
    var gLines = mk('g', { 'class': 'mc-plines' }, gPlanets);
    placed.forEach(function (it) {
      var dotP = polar(296, it.ang);
      var dx = it.pick.x - dotP[0], dy = it.pick.y - dotP[1];
      var L = Math.sqrt(dx * dx + dy * dy);
      var stop = Math.min(it.w, it.h) / 2 + 3;
      if (L <= stop + 3) return;
      var ex = it.pick.x - dx / L * stop, ey = it.pick.y - dy / L * stop;
      mk('line', { x1: dotP[0].toFixed(1), y1: dotP[1].toFixed(1),
        x2: ex.toFixed(1), y2: ey.toFixed(1),
        stroke: it.col, 'stroke-opacity': '.45', 'stroke-width': 1.4 }, gLines);
    });
    placed.forEach(function (it) {
      var p = it.p;
      var ang = it.ang;
      var dotP = polar(296, ang);
      var lx = it.pick.x, ly = it.pick.y;
      var sel = it.sel;
      var g = mk('g', { 'class': 'mc-planet', 'data-key': p.key,
        style: opts.onPlanetClick ? 'cursor:pointer' : '' }, gPlanets);
      // 黄经点
      mk('circle', { cx: dotP[0].toFixed(1), cy: dotP[1].toFixed(1), r: 4.4,
        fill: it.main ? it.col : C.halo, stroke: it.col, 'stroke-width': 2 }, g);
      if (sel) {
        mk('rect', {
          x: (lx - it.w / 2 - 4).toFixed(1), y: (ly - it.h / 2 - 2).toFixed(1),
          width: (it.w + 8).toFixed(1), height: (it.h + 4).toFixed(1), rx: 12,
          fill: 'rgba(174,55,41,.10)', stroke: C.red, 'stroke-width': 2.2
        }, g);
      }
      var nameY = it.degTxt ? ly - (it.degH + 2) / 2 : ly;
      txt(g, lx, nameY, p.name, {
        fill: sel ? C.red : it.col,
        'font-size': it.nameFs,
        'font-weight': '700',
        stroke: C.halo, 'stroke-width': 6, 'stroke-linejoin': 'round', 'paint-order': 'stroke',
        'font-family': "'Noto Serif CJK SC','Songti SC','STSong','SimSun',serif",
        'class': 'mw-plabel'
      });
      if (it.degTxt) {
        txt(g, lx, ly + (it.nameH + 2) / 2, it.degTxt, {
          fill: sel ? C.red : it.col,
          'font-size': it.degFs,
          'font-weight': '600',
          stroke: C.halo, 'stroke-width': 4, 'stroke-linejoin': 'round', 'paint-order': 'stroke',
          'font-family': "'Noto Serif CJK SC','Songti SC','STSong','SimSun',serif",
          'class': 'mc-pdeg'
        });
      }
      if (opts.onPlanetClick) {
        g.addEventListener('click', function () { opts.onPlanetClick(p.key); });
      }
      title(g, p.name + ' · ' + fmtXiuFull(p.palace) + ' · ' + fmtXiuFull(p.xiu) +
        (p.house ? ' · ' + p.house + '宫' : '') +
        ' · 黄经 ' + p.lon.toFixed(2) + '°');
    });

    // ===== 流年星（星盘外侧，按实际黄经方位落点；邻近角度分层避让） =====
    if (showNowOuter) {
      var gNow = mk('g', { 'class': 'mc-now' }, svg);
      var nowCol = C.blue;
      var outerR = 497;
      var dotR = outerR + 12;
      var nowItems = data.nowPlanets.map(function (p) {
        var b = ((bearing(p.lon) % 360) + 360) % 360;
        return { p: p, b: b };
      }).sort(function (a, b) { return a.b - b.b; });
      var taken = [];
      var MIN_GAP = 10.5;
      nowItems.forEach(function (it) {
        var tier = 0;
        for (; tier < 3; tier++) {
          var ok = true;
          for (var k = 0; k < taken.length; k++) {
            if (taken[k].tier !== tier) continue;
            var d = Math.abs(taken[k].b - it.b);
            if (d > 180) d = 360 - d;
            if (d < MIN_GAP) { ok = false; break; }
          }
          if (ok) break;
        }
        if (tier > 2) tier = 2;
        taken.push({ b: it.b, tier: tier });
        var p = it.p;
        var g = mk('g', { 'class': 'mc-now-item' }, gNow);
        var dp = polar(dotR, it.b);
        var ringP = polar(outerR - 1, it.b);
        mk('line', {
          x1: ringP[0].toFixed(1), y1: ringP[1].toFixed(1),
          x2: dp[0].toFixed(1), y2: dp[1].toFixed(1),
          stroke: nowCol, 'stroke-opacity': '.7', 'stroke-width': 1.6
        }, g);
        mk('circle', {
          cx: dp[0].toFixed(1), cy: dp[1].toFixed(1), r: 4.6,
          fill: C.halo, stroke: nowCol, 'stroke-width': 2.2
        }, g);
        var lr = outerR + 30 + tier * 18;
        var lp = polar(lr, it.b);
        txt(g, lp[0], lp[1], p.name, {
          fill: nowCol,
          'font-size': 26,
          'font-weight': '700',
          stroke: C.halo,
          'stroke-width': 4,
          'stroke-linejoin': 'round',
          'paint-order': 'stroke',
          'font-family': "'Noto Serif CJK SC','Songti SC','STSong','SimSun',serif",
          'class': 'mc-now-label'
        });
        title(g, '流年' + p.name + ' · 黄经 ' + p.lon.toFixed(2) + '°');
      });
    }

    // ===== 中心信息格 =====
    var gc = mk('g', { 'class': 'mc-center' }, svg);
    mk('circle', { cx: 500, cy: 500, r: 132, fill: C.halo, stroke: C.line, 'stroke-width': 2.4 }, gc);
    ring(gc, 124, { stroke: C.lineSoft, 'stroke-width': 1 });
    var bx = 413, by = 414, bw = 174, bh = 176, rh = bh / 4;
    mk('rect', { x: bx, y: by, width: bw, height: bh, rx: 5, fill: '#fffcf3',
      stroke: C.line, 'stroke-width': 1.4 }, gc);
    for (var li = 1; li < 4; li++) {
      mk('line', { x1: bx, y1: (by + li * rh).toFixed(1), x2: bx + bw, y2: (by + li * rh).toFixed(1),
        stroke: C.lineSoft, 'stroke-width': 0.9 }, gc);
    }
    var rows = [
      ['命宫', fmtDegShort(meta.life)],
      ['身宫', fmtDegShort(meta.self)],
      ['命度', fmtXiuShort(meta.life && meta.life.xiu)],
      ['大限', curLimit ? ((curLimit.name || '') + (curLimit.branch ? ' ' + curLimit.branch : '')) : '—']
    ];
    rows.forEach(function (r, idx) {
      var cy = by + idx * rh + rh / 2;
      txt(gc, bx + 8, cy, r[0], {
        'text-anchor': 'start', fill: C.ink3, 'font-size': 15.5,
        'font-family': "'Noto Serif CJK SC','Songti SC',serif"
      });
      var val = r[1] || '';
      var fs = val.length >= 8 ? 16 : (val.length >= 6 ? 18 : 20.5);
      txt(gc, bx + bw - 7, cy, val, {
        'text-anchor': 'end', fill: C.ink, 'font-size': fs, 'font-weight': '700',
        'font-family': "'Noto Serif CJK SC','Songti SC',serif"
      });
    });

    return svg;
  }

  window.MoiraClassicWheel = { render: render, PALETTE: C };
})();
