/* Moira Web 星盘圆盘渲染：二十八宿 / 十二宫 / 七政四余 / 命度身度 / 中心星徽 */
(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';
  var seq = 0;

  var XIANG = {};
  ('角亢氐房心尾箕').split('').forEach(function (c) { XIANG[c] = 'east'; });
  ('斗牛女虚危室壁').split('').forEach(function (c) { XIANG[c] = 'north'; });
  ('奎娄胃昴毕觜参').split('').forEach(function (c) { XIANG[c] = 'west'; });
  ('井鬼柳星张翼轸').split('').forEach(function (c) { XIANG[c] = 'south'; });

  var PALETTE = {
    light: {
      bgOuter: 'none',
      ring: '#b6935a', ringSoft: 'rgba(182,147,90,.35)', ringFaint: 'rgba(160,130,85,.22)',
      text: '#4a3b2a', muted: '#93826b', faint: '#b3a58f',
      xiuBg: '#fbf5e8', branchBg: '#f7f0e1',
      innerA: '#fbf7ec', innerB: '#f2ead8',
      orbit: '#c19a55', orbitOp: '.8', dash: '#5d9a92',
      starA: '#4aa79d', starB: '#1f6f68', glow: '#7fc3b9', glowOp: '.42',
      accent: '#b0803a', sel: '#a9762d',
      four: '#3f938a',
      planets: { sun: '#d98f3c', moon: '#465068', venus: '#c9a24a', jupiter: '#6f9a70', mercury: '#4f7ba3', mars: '#c25b4b', saturn: '#a67c52' },
      branch: { '火': '#b8483c', '金': '#ab8238', '水': '#3f6b98', '木': '#3f7d5d', '土': '#8a6a4a', '日': '#c0643a', '月': '#5f7391' },
      halo: '#fbf7ec',
      xiang: { east: '#4b9a91', north: '#4c5b8c', west: '#c09a54', south: '#b24e45' },
      xiuBandOp: '.9', houseHi: 'rgba(196,157,88,.10)'
    },
    dark: {
      bgOuter: 'none',
      ring: '#a39070', ringSoft: 'rgba(163,144,112,.34)', ringFaint: 'rgba(150,140,115,.16)',
      text: '#dcd4c2', muted: '#959083', faint: '#6c6a62',
      xiuBg: '#1b2132', branchBg: '#181e2e',
      innerA: '#1c2337', innerB: '#151b2b',
      orbit: '#c4a35e', orbitOp: '.72', dash: '#5aa8a0',
      starA: '#57bdb2', starB: '#226f6b', glow: '#3f9e96', glowOp: '.30',
      accent: '#d9b36a', sel: '#f0c97a',
      four: '#5fb8ad',
      planets: { sun: '#e7b15e', moon: '#e8e2d4', venus: '#e2bd78', jupiter: '#8fbc8f', mercury: '#7ea7d8', mars: '#e07565', saturn: '#c39a74' },
      branch: { '火': '#e07565', '金': '#e2bd78', '水': '#7ea7d8', '木': '#7fbe9b', '土': '#c39a74', '日': '#e0905f', '月': '#a7b9d2' },
      halo: '#121622',
      xiang: { east: '#3f9a90', north: '#465a94', west: '#c19a55', south: '#b8504a' },
      xiuBandOp: '.85', houseHi: 'rgba(217,179,106,.08)'
    }
  };

  function mk(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    if (attrs) for (var k in attrs) if (attrs.hasOwnProperty(k)) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function txt(parent, x, y, s, attrs) {
    var t = mk('text', { x: x, y: y, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, parent);
    if (attrs) for (var k in attrs) if (attrs.hasOwnProperty(k))
      t.setAttribute(k, k === 'textContent' ? null : attrs[k]);
    t.textContent = s;
    return t;
  }
  function title(parent, s) {
    var t = mk('title', null, parent);
    t.textContent = s;
    return t;
  }

  // 黄经 → 屏幕方位角（自正上方顺时针，度）
  function bearing(lon) { return 135 - lon; }
  function rad(d) { return d * Math.PI / 180; }
  function polar(r, deg) {
    var a = rad(deg);
    return [500 + r * Math.sin(a), 500 - r * Math.cos(a)];
  }
  function ptStr(p) { return p[0].toFixed(2) + ' ' + p[1].toFixed(2); }

  // 圆环扇形：lon1 < lon2
  function sectorPath(rIn, rOut, lon1, lon2) {
    var b1 = bearing(lon1), b2 = bearing(lon2);
    var span = lon2 - lon1;
    if (span <= 0) span = 0.0001;
    var large = span > 180 ? 1 : 0;
    var p1 = polar(rOut, b1), p2 = polar(rOut, b2);
    var p3 = polar(rIn, b2), p4 = polar(rIn, b1);
    return 'M' + ptStr(p1) +
      ' A' + rOut + ' ' + rOut + ' 0 ' + large + ' 0 ' + ptStr(p2) +
      ' L' + ptStr(p3) +
      ' A' + rIn + ' ' + rIn + ' 0 ' + large + ' 1 ' + ptStr(p4) + ' Z';
  }
  function ringLine(parent, r, attrs) {
    return mk('circle', Object.assign({ cx: 500, cy: 500, r: r, fill: 'none' }, attrs || {}), parent);
  }

  // 椭圆轨道点：rx/ry/rotation，degFromTop 为方位角
  function ellipsePoint(rx, ry, rotDeg, degFromTop) {
    var a = rad(degFromTop), r = rad(rotDeg);
    var x = rx * Math.sin(a), y = -ry * Math.cos(a);
    return [500 + x * Math.cos(r) - y * Math.sin(r), 500 + x * Math.sin(r) + y * Math.cos(r)];
  }
  function ellipsePath(rx, ry, rotDeg, cx, cy) {
    cx = cx == null ? 500 : cx; cy = cy == null ? 500 : cy;
    return 'M' + (cx - rx) + ' ' + cy +
      ' A' + rx + ' ' + ry + ' ' + rotDeg + ' 1 1 ' + (cx + rx) + ' ' + cy +
      ' A' + rx + ' ' + ry + ' ' + rotDeg + ' 1 1 ' + (cx - rx) + ' ' + cy + ' Z';
  }

  // 宿度字符串（如「07亢金18'52」）→ 度°分′秒″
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
  var _mwCanvas = null;
  function measureText(s, fs) {
    var str = String(s == null ? '' : s);
    if (!_mwCanvas) {
      try { _mwCanvas = document.createElement('canvas'); } catch (e) { _mwCanvas = null; }
    }
    var ctx = _mwCanvas && _mwCanvas.getContext ? _mwCanvas.getContext('2d') : null;
    if (!ctx) return str.length * fs * 0.62;
    ctx.font = '600 ' + fs + 'px "Noto Serif CJK SC","Songti SC","STSong","SimSun",serif';
    return ctx.measureText(str).width;
  }
  function rectHit(a, b, pad) {
    return !(a.x2 + pad < b.x1 || b.x2 + pad < a.x1 || a.y2 + pad < b.y1 || b.y2 + pad < a.y1);
  }
  function modernRectOk(b) {
    var pts = [[b.x1, b.y1], [b.x2, b.y1], [b.x1, b.y2], [b.x2, b.y2]];
    for (var i = 0; i < pts.length; i++) {
      if (Math.hypot(pts[i][0] - 500, pts[i][1] - 500) > 340) return false;
    }
    var cx = Math.max(b.x1, Math.min(500, b.x2));
    var cy = Math.max(b.y1, Math.min(500, b.y2));
    if (Math.hypot(cx - 500, cy - 500) < 78) return false;
    return true;
  }
  function pointLon(px, py) {
    var b = Math.atan2(px - 500, -(py - 500)) * 180 / Math.PI;
    return ((135 - b) % 360 + 360) % 360;
  }
  function layoutModernLabels(items, restarts) {
    var radii = [];
    for (var rr = 330; rr >= 90; rr -= 6) radii.push(rr);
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
      var L = ((it.p.lon % 360) + 360) % 360;
      var idx = Math.floor(L / 30) % 12;
      var sb = { start: idx * 30, end: idx * 30 + 30 };
      var lo = sb.start + 1.5, hi = sb.end - 1.5;
      var cands = [];
      for (var ri = 0; ri < radii.length; ri++) {
        for (var dlon = -14; dlon <= 14; dlon += 2) {
          var candL = L + dlon;
          if (candL < lo || candL > hi) continue;
          var pp = polar(radii[ri], bearing(candL));
          var nameY = T.degTxt ? pp[1] - (T.degH + 2) / 2 : pp[1];
          var degY = T.degTxt ? pp[1] + (T.nameH + 2) / 2 : pp[1];
          var nl = pointLon(pp[0], nameY);
          if (nl < sb.start + 0.8 || nl > sb.end - 0.8) continue;
          if (T.degTxt) {
            var dl = pointLon(pp[0], degY);
            if (dl < sb.start + 0.8 || dl > sb.end - 0.8) continue;
          }
          var b = { x1: pp[0] - T.w / 2, x2: pp[0] + T.w / 2, y1: pp[1] - T.h / 2, y2: pp[1] + T.h / 2 };
          if (!modernRectOk(b)) continue;
          var dist = Math.hypot(pp[0] - it.pt[0], pp[1] - it.pt[1]);
          var cost = dist + Math.abs(dlon) * 2.5;
          cands.push({ x: pp[0], y: pp[1], box: b, cost: cost,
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
      var L = ((it.p.lon % 360) + 360) % 360;
      groups[Math.floor(L / 30) % 12].push(it);
    });
    var active = groups.filter(function (g) { return g.length; });
    active.forEach(function (g) { g.sort(function (a, b) { return a.deg - b.deg; }); });
    active.sort(function (a, b) { return b.length - a.length || a[0].deg - b[0].deg; });
    var seed = 20261218;
    function rnd() { seed = (seed * 1664525 + 1013904223) & 0x7fffffff; return seed / 0x7fffffff; }
    function shuffle(arr) {
      for (var i = arr.length - 1; i > 0; i--) {
        var j = Math.floor(rnd() * (i + 1));
        var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
      }
      return arr;
    }
    var placedBoxes = [];
    var levels = items.length ? Math.ceil(items[0]._tiers.length / 2) : 0;
    function findFor(it, ti, boxes) {
      var cands = tierCands(it, ti);
      for (var ci = 0; ci < cands.length; ci++) {
        var cand = cands[ci];
        var hit = false;
        for (var j = 0; j < boxes.length; j++) {
          if (rectHit(boxes[j], cand.box, 3)) { hit = true; break; }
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
            chosen = findFor(it, ti, placedBoxes.concat(added));
        } else if (numOnly) {
          // 仅纯数字宿度：避免先放的星占满全称宽框
          var tn = level * 2 + 1;
          if (tn < it._tiers.length) chosen = findFor(it, tn, placedBoxes.concat(added));
        } else {
          // 同档内先试全称宿度，再试纯数字
          for (var k = 0; k < 2 && !chosen; k++) {
            var tk = level * 2 + k;
            if (tk >= it._tiers.length) break;
            chosen = findFor(it, tk, placedBoxes.concat(added));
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
        placedBoxes.push(c.box);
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
    if (placedBoxes.length === items.length) return true;
    // 布局失败：恢复最小档字段，配合上层兜底
    items.forEach(function (it) {
      var last = it._tiers[it._tiers.length - 1];
      it.nameFs = last.nameFs; it.degFs = last.degFs; it.nameH = last.nameH;
      it.degTxt = last.degTxt; it.degH = last.degH; it.w = last.w; it.h = last.h;
    });
    return false;
  }

  function render(svg, data, opts) {
    opts = opts || {};
    var theme = opts.theme === 'light' ? 'light' : 'dark';
    var C = PALETTE[theme];
    var uid = 'mw' + (++seq);
    var doc = svg.ownerDocument;

    var showNowOuter = !!(opts.showNow && data && data.nowPlanets && data.nowPlanets.length);
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    svg.setAttribute('viewBox', showNowOuter ? '-92 -92 1184 1184' : '0 0 1000 1000');
    svg.setAttribute('role', 'img');
    if (!svg.getAttribute('aria-label')) svg.setAttribute('aria-label', '七政四余星盘');

    var defs = mk('defs', null, svg);

    // 中心柔光
    var glowG = mk('radialGradient', { id: uid + 'glow', cx: '50%', cy: '50%', r: '50%' }, defs);
    mk('stop', { offset: '0%', 'stop-color': C.glow, 'stop-opacity': C.glowOp }, glowG);
    mk('stop', { offset: '55%', 'stop-color': C.glow, 'stop-opacity': (parseFloat(C.glowOp) * 0.35).toFixed(3) }, glowG);
    mk('stop', { offset: '100%', 'stop-color': C.glow, 'stop-opacity': '0' }, glowG);

    var starG = mk('linearGradient', { id: uid + 'star', x1: '0', y1: '0', x2: '1', y2: '1' }, defs);
    mk('stop', { offset: '0%', 'stop-color': C.starA }, starG);
    mk('stop', { offset: '100%', 'stop-color': C.starB }, starG);

    var innerG = mk('radialGradient', { id: uid + 'inner', cx: '50%', cy: '46%', r: '62%' }, defs);
    mk('stop', { offset: '0%', 'stop-color': C.innerA }, innerG);
    mk('stop', { offset: '100%', 'stop-color': C.innerB }, innerG);

    // ===== 内圆底色 =====
    mk('circle', { cx: 500, cy: 500, r: 317, fill: 'url(#' + uid + 'inner)' }, svg);

    // ===== 星宿环 =====
    var gXiu = mk('g', { 'class': 'mw-xiu' }, svg);
    var xiu = (data && data.xiu) || [];
    if (xiu.length) {
      var n = xiu.length;
      for (var i = 0; i < n; i++) {
        var x = xiu[i];
        var x2 = xiu[(i + 1) % n];
        var lon1 = x.lon;
        var lon2 = x2.lon;
        if (lon2 <= lon1) lon2 += 360;
        if (lon2 - lon1 > 180) { lon2 = lon1 + 1; }
        var xg = mk('g', null, gXiu);
        var xi = XIANG[x.name] || 'east';
        var col = C.xiang[xi];

        mk('path', {
          d: sectorPath(404, 468, lon1, lon2),
          fill: C.xiuBg, stroke: C.ringFaint, 'stroke-width': 0.8
        }, xg);
        // 四象色带
        mk('path', {
          d: sectorPath(451, 462, lon1 + 0.12, lon2 - 0.12),
          fill: col, 'fill-opacity': C.xiuBandOp
        }, xg);
        // 内侧细线
        mk('path', {
          d: sectorPath(404, 408, lon1, lon2),
          fill: C.ringSoft
        }, xg);

        var mid = (lon1 + lon2) / 2;
        var span = lon2 - lon1;
        var lp = polar(429, bearing(mid));
        var fs = span < 2 ? 13 : (span < 6 ? 17 : 26);
        var label = txt(xg, lp[0], lp[1], x.name, {
          fill: C.text, 'font-size': fs,
          'font-family': "'Noto Serif CJK SC','Songti SC','STSong','SimSun',serif",
          'font-weight': span < 6 ? '500' : '600'
        });
        if (span < 1.6) label.setAttribute('transform', 'translate(' + lp[0] + ' ' + lp[1] + ') scale(.72) translate(' + (-lp[0]) + ' ' + (-lp[1]) + ')');
        title(xg, x.full + '宿 · 黄经 ' + x.lon.toFixed(2) + '°');
      }
    }

    // 外框
    ringLine(svg, 470, { stroke: C.ring, 'stroke-opacity': '.55', 'stroke-width': 1.2 });
    ringLine(svg, 475, { stroke: C.ring, 'stroke-opacity': '.28', 'stroke-width': 1 });
    ringLine(svg, 468, { stroke: C.ring, 'stroke-opacity': '.5', 'stroke-width': 1 });

    // ===== 刻度环 =====
    var gTick = mk('g', { stroke: C.ring, 'stroke-linecap': 'round' }, svg);
    for (var d = 0; d < 360; d++) {
      var major = d % 30 === 0, mid = d % 5 === 0;
      var r1 = 400, r2 = major ? 381 : (mid ? 388 : 394);
      var a = polar(r1, d), b = polar(r2, d);
      mk('line', {
        x1: a[0].toFixed(1), y1: a[1].toFixed(1), x2: b[0].toFixed(1), y2: b[1].toFixed(1),
        'stroke-opacity': major ? '.62' : (mid ? '.38' : '.22'),
        'stroke-width': major ? 1.2 : (mid ? 0.9 : 0.6)
      }, gTick);
    }

    // ===== 十二宫环 =====
    var gBranch = mk('g', { 'class': 'mw-branch' }, svg);
    var branches = (data && data.branches) || [];
    var houses = (data && data.houses) || [];
    var houseByBranch = {};
    houses.forEach(function (h) { houseByBranch[h.branchIndex] = h; });

    for (var bi = 0; bi < 12; bi++) {
      var br = branches[bi];
      if (!br) break;
      var blo = br.lon;
      var bgp = mk('g', null, gBranch);
      mk('path', { d: sectorPath(322, 386, blo, blo + 30), fill: C.branchBg, opacity: '0.55' }, bgp);
      var h = houseByBranch[br.index];
      if (h && h.index === 0) {
        mk('path', { d: sectorPath(322, 386, blo, blo + 30), fill: C.houseHi, stroke: C.ring, 'stroke-opacity': '.35', 'stroke-width': 1 }, bgp);
      }
      // 宫名
      if (h && opts.showHouses !== false) {
        var hp = polar(333, bearing(blo + 15));
        txt(bgp, hp[0], hp[1], h.name, {
          fill: h.index === 0 ? C.accent : C.muted,
          'font-size': h.index === 0 ? 12 : 11,
          'font-weight': h.index === 0 ? '700' : '400',
          'letter-spacing': '1',
          'font-family': "'Noto Serif CJK SC','Songti SC',serif"
        });
      }
      // 地支
      var bp = polar(358, bearing(blo + 15));
      var bcol = C.branch[br.element] || C.text;
      var bt = txt(bgp, bp[0], bp[1], br.name, {
        fill: bcol, 'font-size': 31, 'font-weight': '600',
        'font-family': "'Noto Serif CJK SC','Songti SC','STSong','SimSun',serif"
      });
      title(bgp, br.name + br.element + ' · ' + (h ? h.name : '') + ' · 黄经 ' + blo + '°–' + (blo + 30) + '°');
    }
    // 十二宫分隔线
    for (var s = 0; s < 12; s++) {
      var bp0 = polar(322, bearing(s * 30)), bp1 = polar(386, bearing(s * 30));
      mk('line', {
        x1: bp0[0].toFixed(1), y1: bp0[1].toFixed(1), x2: bp1[0].toFixed(1), y2: bp1[1].toFixed(1),
        stroke: C.ring, 'stroke-opacity': '.34', 'stroke-width': 0.9
      }, gBranch);
    }
    ringLine(svg, 386, { stroke: C.ring, 'stroke-opacity': '.5', 'stroke-width': 1.1 });
    ringLine(svg, 322, { stroke: C.ring, 'stroke-opacity': '.55', 'stroke-width': 1.2 });
    ringLine(svg, 404, { stroke: C.ring, 'stroke-opacity': '.4', 'stroke-width': 1 });

    // ===== 内区（星曜）=====
    var gInner = mk('g', { 'class': 'mw-inner' }, svg);
    // 轨道椭圆
    mk('path', {
      d: ellipsePath(300, 186, -24), fill: 'none', stroke: C.orbit,
      'stroke-opacity': C.orbitOp, 'stroke-width': 1.6
    }, gInner);
    mk('path', {
      d: ellipsePath(194, 118, -24), fill: 'none', stroke: C.dash,
      'stroke-opacity': '.5', 'stroke-width': 1.2, 'stroke-dasharray': '2 7', 'stroke-linecap': 'round'
    }, gInner);
    // 中心柔光
    mk('circle', { cx: 500, cy: 500, r: 132, fill: 'url(#' + uid + 'glow)' }, gInner);

    // 命度 / 身度 虚线 + 标记
    var meta = (data && data.meta) || {};
    function drawLifePoint(seg, label, color) {
      if (!seg || typeof seg.lon !== 'number') return;
      var t = bearing(seg.lon);
      var pt = ellipsePoint(300, 186, -24, t);
      mk('line', {
        x1: 500, y1: 500, x2: pt[0].toFixed(1), y2: pt[1].toFixed(1),
        stroke: color, 'stroke-opacity': '.30', 'stroke-width': 1, 'stroke-dasharray': '1 5', 'stroke-linecap': 'round'
      }, gInner);
      var g = mk('g', { 'class': 'mw-lifepoint' }, gInner);
      mk('circle', { cx: pt[0], cy: pt[1], r: 8, fill: C.innerB, stroke: color, 'stroke-width': 2.2 }, g);
      mk('circle', { cx: pt[0], cy: pt[1], r: 2.6, fill: color }, g);
      // 标签放在标记外侧
      var dx = pt[0] - 500, dy = pt[1] - 500, len = Math.sqrt(dx * dx + dy * dy) || 1;
      var lx = pt[0] + dx / len * 24, ly = pt[1] + dy / len * 24;
      txt(g, lx, ly, label, {
        fill: color, 'font-size': 12, 'font-weight': '700',
        'font-family': "'Noto Serif CJK SC','Songti SC',serif"
      });
      title(g, label + '度 ' + seg.lon.toFixed(2) + '° · ' + (seg.xiu || '') + ' · ' + (seg.palace || ''));
    }
    drawLifePoint(meta.life, '命', C.accent);
    if (!meta.self || Math.abs((meta.self.lon || 0) - (meta.life ? meta.life.lon : 9999)) > 0.5)
      drawLifePoint(meta.self, '身', C.accent);

    // 行星
    var gPlanetLines = mk('g', { 'class': 'mw-plines' }, gInner);
    var gPlanets = mk('g', { 'class': 'mw-planets' }, gInner);
    var planets = (data && data.planets) || [];
    var placed = []; // {orbit, deg, pt, name}

    function planetColor(p) {
      if (p.index <= 6) {
        var k = p.key;
        return C.planets[k] || C.accent;
      }
      return C.four;
    }

    planets.forEach(function (p) {
      var outer = p.index <= 6;
      var rx = outer ? 300 : 194, ry = outer ? 186 : 118;
      var t = bearing(p.lon);
      var pt = ellipsePoint(rx, ry, -24, t);
      var col = planetColor(p);
      var g = mk('g', {
        'class': 'mw-planet' + (opts.highlight === p.key ? ' mw-sel' : ''),
        'data-key': p.key,
        style: opts.onPlanetClick ? 'cursor:pointer' : ''
      }, gPlanets);
      if (opts.highlight === p.key) {
        mk('circle', { cx: pt[0], cy: pt[1], r: 14, fill: 'none', stroke: C.sel, 'stroke-width': 1.8, 'stroke-opacity': '.9' }, g);
        mk('circle', { cx: pt[0], cy: pt[1], r: 22, fill: C.sel, 'fill-opacity': '.12' }, g);
      }
      if (outer) {
        mk('circle', { cx: pt[0], cy: pt[1], r: 5.2, fill: col, stroke: C.innerB, 'stroke-width': 1 }, g);
      } else {
        mk('circle', { cx: pt[0], cy: pt[1], r: 4.6, fill: 'none', stroke: col, 'stroke-width': 1.8 }, g);
        mk('circle', { cx: pt[0], cy: pt[1], r: 1.4, fill: col }, g);
      }
      placed.push({ p: p, pt: pt, deg: ((t % 360) + 360) % 360, outer: outer });
      if (opts.onPlanetClick) {
        g.addEventListener('click', function () { opts.onPlanetClick(p.key); });
      }
      title(g, p.name + ' · ' + fmtXiuFull(p.palace) + ' · ' + fmtXiuFull(p.xiu) +
        (p.status && p.status.length ? ' · ' + p.status.join('') : '') +
        ' · 黄经 ' + p.lon.toFixed(2) + '°' + (p.house ? ' · ' + p.house + '宫' : ''));
    });

    // 行星标签：星名 + 宿度（按宫独立选择最大可放下的字号，同宫统一字号，标签始终留在本宫扇区内）
    var modernLevels = [
      [27, 16, 15],
      [24, 14, 13],
      [20, 12, 11],
      [16, 10, 9],
      [13, 8, 8]
    ];
    placed.forEach(function (it) {
      var sel = opts.highlight === it.p.key;
      it.sel = sel;
      it._tiers = [];
      modernLevels.forEach(function (lv) {
        var nameFs = sel ? lv[0] + 4 : lv[0];
        var degFs = it.outer ? lv[1] : lv[2];
        var nameH = nameFs + 2;
        // 同字号下先试全称「宿名+五行 度°分′秒″」，再试纯数字
        [true, false].forEach(function (full) {
          var degTxt = full ? fmtXiuFull(it.p.xiu, false) : fmtXiuFull(it.p.xiu, true);
          var degH = degTxt ? Math.round(degFs * 1.18) : 0;
          var w = Math.max(measureText(it.p.name, nameFs), measureText(degTxt, degFs)) + 12;
          var h = nameH + (degTxt ? degH + 2 : 0) + 4;
          it._tiers.push({ nameFs: nameFs, degFs: degFs, nameH: nameH, degTxt: degTxt, degH: degH, w: w, h: h });
        });
      });
      delete it.pick;
    });
    var laidOut = layoutModernLabels(placed, 30);
    if (!laidOut) {
      // 兜底：旧式近邻错层
      placed.sort(function (a, b) { return a.deg - b.deg; });
      var lastDeg = [-999, -999], tier = [0, 0];
      placed.forEach(function (it) {
        var oi = it.outer ? 0 : 1;
        var gap = it.deg - lastDeg[oi];
        if (gap < 14) tier[oi] = (tier[oi] + 1) % 3; else tier[oi] = 0;
        lastDeg[oi] = it.deg;
        var dx = 500 - it.pt[0], dy = 500 - it.pt[1];
        var len = Math.sqrt(dx * dx + dy * dy) || 1;
        var off = (it.outer ? 24 : 22) + tier[oi] * 22;
        var lx = it.pt[0] + dx / len * off;
        var ly = it.pt[1] + dy / len * off;
        if (it.outer) {
          var rdx = lx - 500, rdy = ly - 500, rr = Math.sqrt(rdx * rdx + rdy * rdy);
          if (rr > 304) { lx = 500 + rdx / rr * 304; ly = 500 + rdy / rr * 304; }
        }
        it.pick = { x: lx, y: ly };
      });
    }
    // 引线统一先画，避免压字
    placed.forEach(function (it) {
      var dx = it.pick.x - it.pt[0], dy = it.pick.y - it.pt[1];
      var L = Math.sqrt(dx * dx + dy * dy);
      var stop = Math.min(it.w, it.h) / 2 + 2;
      if (L <= stop + 2) return;
      var ex = it.pick.x - dx / L * stop, ey = it.pick.y - dy / L * stop;
      mk('line', {
        x1: it.pt[0].toFixed(1), y1: it.pt[1].toFixed(1),
        x2: ex.toFixed(1), y2: ey.toFixed(1),
        stroke: it.sel ? C.sel : (it.outer ? C.orbit : C.dash),
        'stroke-opacity': '.45', 'stroke-width': 0.9
      }, gPlanetLines);
    });
    placed.forEach(function (it) {
      var sel = it.sel;
      var lx = it.pick.x, ly = it.pick.y;
      var col = sel ? C.sel : planetColor(it.p);
      var lg = mk('g', {
        'class': 'mw-pgroup',
        style: opts.onPlanetClick ? 'cursor:pointer' : ''
      }, gPlanets);
      var nameY = it.degTxt ? ly - (it.degH + 2) / 2 : ly;
      txt(lg, lx, nameY, it.p.name, {
        fill: col,
        'font-size': it.nameFs,
        'font-weight': sel ? '700' : '600',
        stroke: C.halo,
        'stroke-width': 4,
        'stroke-linejoin': 'round',
        'paint-order': 'stroke',
        'font-family': "'Noto Serif CJK SC','Songti SC','STSong','SimSun',serif",
        'class': 'mw-plabel',
        'data-key': it.p.key
      });
      if (it.degTxt) {
        txt(lg, lx, ly + (it.nameH + 2) / 2, it.degTxt, {
          fill: col,
          'font-size': it.degFs,
          'font-weight': '600',
          stroke: C.halo,
          'stroke-width': 3,
          'stroke-linejoin': 'round',
          'paint-order': 'stroke',
          'font-family': "'Noto Serif CJK SC','Songti SC','STSong','SimSun',serif",
          'class': 'mw-pdeg',
          'data-key': it.p.key
        });
      }
      if (opts.onPlanetClick) {
        lg.addEventListener('click', function () { opts.onPlanetClick(it.p.key); });
      }
      title(lg, it.p.name + ' · ' + fmtXiuFull(it.p.palace) + ' · ' + fmtXiuFull(it.p.xiu) +
        (it.p.status && it.p.status.length ? ' · ' + it.p.status.join('') : '') +
        ' · 黄经 ' + it.p.lon.toFixed(2) + '°' + (it.p.house ? ' · ' + it.p.house + '宫' : ''));
    });

    // 流年行星（置于星盘外侧，按实际黄经方位落点；邻近角度分层避让）
    if (showNowOuter) {
      var gNow = mk('g', { 'class': 'mw-now' }, svg);
      var nowCol = theme === 'dark' ? '#7ea7d8' : '#35659b';
      var outerR = 475;
      var dotR = outerR + 12;
      var items = data.nowPlanets.map(function (p) {
        var b = ((bearing(p.lon) % 360) + 360) % 360;
        return { p: p, b: b };
      }).sort(function (a, b) { return a.b - b.b; });
      var taken = [];
      var MIN_GAP = 10.5;
      items.forEach(function (it) {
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
        var g = mk('g', { 'class': 'mw-now-item' }, gNow);
        var dp = polar(dotR, it.b);
        var ringP = polar(outerR - 1, it.b);
        mk('line', {
          x1: ringP[0].toFixed(1), y1: ringP[1].toFixed(1),
          x2: dp[0].toFixed(1), y2: dp[1].toFixed(1),
          stroke: nowCol, 'stroke-opacity': '.65', 'stroke-width': 1.5
        }, g);
        mk('circle', {
          cx: dp[0].toFixed(1), cy: dp[1].toFixed(1), r: 4.4,
          fill: C.halo, stroke: nowCol, 'stroke-width': 2
        }, g);
        var lr = outerR + 30 + tier * 18;
        var lp = polar(lr, it.b);
        txt(g, lp[0], lp[1], p.name, {
          fill: nowCol,
          'font-size': 25,
          'font-weight': '700',
          stroke: C.halo,
          'stroke-width': 4,
          'stroke-linejoin': 'round',
          'paint-order': 'stroke',
          'font-family': "'Noto Serif CJK SC','Songti SC','STSong','SimSun',serif",
          'class': 'mw-now-label'
        });
        title(g, '流年' + p.name + ' · 黄经 ' + p.lon.toFixed(2) + '°');
      });
    }

    // ===== 中心四角星徽 =====
    var gStar = mk('g', { 'class': 'mw-star' }, gInner);
    var R = 54, r0 = 10;
    var star = 'M500 ' + (500 - R) +
      ' Q' + (500 + r0) + ' ' + (500 - r0) + ' ' + (500 + R) + ' 500' +
      ' Q' + (500 + r0) + ' ' + (500 + r0) + ' 500 ' + (500 + R) +
      ' Q' + (500 - r0) + ' ' + (500 + r0) + ' ' + (500 - R) + ' 500' +
      ' Q' + (500 - r0) + ' ' + (500 - r0) + ' 500 ' + (500 - R) + ' Z';
    mk('path', { d: star, fill: 'url(#' + uid + 'star)', opacity: '0.95' }, gStar);
    mk('circle', { cx: 500, cy: 500, r: 2.2, fill: '#ffffff', 'fill-opacity': '.55' }, gStar);

    if (opts.showCaption) {
      var cap = mk('text', {
        x: 500, y: 966, 'text-anchor': 'middle',
        fill: C.muted, 'font-size': 15, 'letter-spacing': '2',
        'font-family': "'Noto Serif CJK SC','Songti SC',serif"
      }, svg);
      cap.textContent = opts.showCaption;
    }
    return svg;
  }

  window.MoiraWheel = { render: render, PALETTE: PALETTE, XIANG: XIANG };
})();
