/* 灵台星海 · 传统密排盘渲染（流年/神煞/二十八宿/彩色十二宫/星曜/命度） */
(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';

  var XIANG = {};
  ('角亢氐房心尾箕').split('').forEach(function (c) { XIANG[c] = 'east'; });
  ('斗牛女虚危室壁').split('').forEach(function (c) { XIANG[c] = 'north'; });
  ('奎娄胃昴毕觜参').split('').forEach(function (c) { XIANG[c] = 'west'; });
  ('井鬼柳星张翼轸').split('').forEach(function (c) { XIANG[c] = 'south'; });

  var C = {
    bg: '#101522',
    ring: '#a98d5c',
    ringSoft: 'rgba(169,141,92,.42)',
    ringFaint: 'rgba(169,141,92,.20)',
    gold: '#d9b36a',
    gold2: '#f0d193',
    text: '#e0d8c6',
    muted: '#a09a8b',
    faint: '#777267',
    xiuBg: '#151b2d',
    innerA: '#171e31',
    innerB: '#111727',
    halo: '#101522',
    accent: '#d9b36a',
    sel: '#ffe0a3',
    elem: { '火': '#b84a3b', '金': '#c19848', '水': '#3d6c9f', '木': '#3c8565', '土': '#8f6b4a', '日': '#c9713c', '月': '#6a7fa5' },
    planet: {
      sun: '#e7b15e', moon: '#eee6d4', venus: '#e2bd78', jupiter: '#8fbc8f',
      mercury: '#7ea7d8', mars: '#e07565', saturn: '#c39a74',
      ketu: '#5fb8ad', rahu: '#5fb8ad', ziqi: '#5fb8ad', yuebei: '#5fb8ad'
    },
    xiang: { east: '#3f9a90', north: '#465a94', west: '#c19a55', south: '#b8504a' }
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
  function branchStd(y) { return ((y - 4) % 12 + 12) % 12; }
  // 标准地支序（子=0..亥=11）→ 本盘地支环索引（戌=0..亥=11）
  function lonIndexOfBranchStd(std) { return (((10 - std) % 12) + 12) % 12; }

  function render(svg, data, opts) {
    opts = opts || {};
    var doc = svg.ownerDocument;
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    svg.setAttribute('viewBox', '0 0 1000 1000');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', '七政四余传统星盘');

    var defs = mk('defs', null, svg);
    var uid = 'mc' + Math.floor(Math.random() * 1e9);
    var grad = mk('radialGradient', { id: uid + 'bg', cx: '50%', cy: '46%', r: '58%' }, defs);
    mk('stop', { offset: '0%', 'stop-color': C.innerA }, grad);
    mk('stop', { offset: '62%', 'stop-color': C.bg }, grad);
    mk('stop', { offset: '100%', 'stop-color': '#0b0f1a' }, grad);

    var meta = (data && data.meta) || {};
    var planets = (data && data.planets) || [];
    var houses = (data && data.houses) || [];
    var branches = (data && data.branches) || [];
    var xiu = (data && data.xiu) || [];
    var houseByBranch = {};
    houses.forEach(function (h) { houseByBranch[h.branchIndex] = h; });

    // 背景圆盘
    mk('circle', { cx: 500, cy: 500, r: 497, fill: 'url(#' + uid + 'bg)' }, svg);
    ring(svg, 496, { stroke: C.ring, 'stroke-opacity': '.85', 'stroke-width': 2 });
    ring(svg, 489, { stroke: C.ring, 'stroke-opacity': '.45', 'stroke-width': 1 });
    ring(svg, 452, { stroke: C.ring, 'stroke-opacity': '.6', 'stroke-width': 1.2 });
    ring(svg, 400, { stroke: C.ring, 'stroke-opacity': '.55', 'stroke-width': 1.1 });
    ring(svg, 362, { stroke: C.ring, 'stroke-opacity': '.55', 'stroke-width': 1.1 });
    ring(svg, 326, { stroke: C.gold, 'stroke-opacity': '.62', 'stroke-width': 1.3 });
    ring(svg, 112, { stroke: C.gold, 'stroke-opacity': '.72', 'stroke-width': 1.4 });

    // ===== 外圈刻度 & 流年环 =====
    var gYear = mk('g', { 'class': 'mc-year' }, svg);
    var nowYear = (function () {
      if (data.hasNow && meta.nowDate) return parseInt(meta.nowDate.slice(0, 4), 10) || new Date().getFullYear();
      return new Date().getFullYear();
    })();
    // 外圈 60 年刻度（按流年起始的 60 年）
    for (var yi = 0; yi < 60; yi++) {
      var yAngle = yi * 6;
      var q1 = polar(490, yAngle), q2 = polar(yi % 5 === 0 ? 481 : 485, yAngle);
      mk('line', { x1: q1[0].toFixed(1), y1: q1[1].toFixed(1), x2: q2[0].toFixed(1), y2: q2[1].toFixed(1),
        stroke: C.gold, 'stroke-opacity': yi % 5 === 0 ? '.5' : '.25', 'stroke-width': yi % 5 === 0 ? 1.1 : 0.7 }, gYear);
    }
    // 12 个地支宫位上的年份标注（每 5 年一个，共覆盖 60 年）
    for (var k = 0; k < 12; k++) {
      var yv = nowYear + k * 5;
      var std = branchStd(yv);
      var bi = lonIndexOfBranchStd(std);
      var centerLon = bi * 30 + 15;
      var bdeg = bearing(centerLon);
      var yp = polar(468, bdeg);
      var rot = bdeg;
      var flip = (bdeg > 90 && bdeg < 270);
      if (flip) rot += 180;
      var gy = mk('g', { transform: 'rotate(' + rot.toFixed(1) + ' ' + yp[0].toFixed(1) + ' ' + yp[1].toFixed(1) + ')' }, gYear);
      var isNow = yv === nowYear;
      if (isNow) {
        mk('path', { d: sectorPath(454, 486, bi * 30, bi * 30 + 30), fill: C.gold, 'fill-opacity': '.13' }, gYear);
      }
      txt(gy, yp[0], yp[1] - 5, String(yv), {
        fill: isNow ? C.gold2 : C.text, 'font-size': isNow ? 14 : 12.5,
        'font-weight': isNow ? '700' : '500',
        'font-family': "'Noto Serif CJK SC','Songti SC',serif"
      });
      txt(gy, yp[0], yp[1] + 9, ganzhiOfYear(yv), {
        fill: isNow ? C.gold : C.muted, 'font-size': 10.5,
        'font-family': "'Noto Serif CJK SC','Songti SC',serif"
      });
    }
    // 流年起点指针
    (function () {
      var yv = nowYear;
      var std = branchStd(yv);
      var bi = lonIndexOfBranchStd(std);
      var ang = bearing(bi * 30 + 15);
      var p1 = polar(486, ang), p2 = polar(497, ang);
      mk('line', { x1: p1[0].toFixed(1), y1: p1[1].toFixed(1), x2: p2[0].toFixed(1), y2: p2[1].toFixed(1),
        stroke: C.sel, 'stroke-width': 1.8 }, gYear);
    })();

    // ===== 神煞环 =====
    var gSha = mk('g', { 'class': 'mc-shensha' }, svg);
    for (var sb = 0; sb < 12; sb++) {
      var h = houseByBranch[sb];
      if (!h) continue;
      var l0 = sb * 30;
      mk('path', { d: sectorPath(400, 452, l0, l0 + 30), fill: (sb % 2 === 0) ? 'rgba(255,255,255,.018)' : 'rgba(0,0,0,.08)' }, gSha);
      var items = [];
      (h.shensha || []).forEach(function (s) { if (s && s !== h.stage && items.indexOf(s) < 0) items.push(s); });
      if (h.stage) items.unshift(h.stage);
      items = items.slice(0, 8);
      var half = Math.ceil(items.length / 2);
      items.forEach(function (s, idx) {
        var row = idx < half ? 0 : 1;
        var rowIdx = row === 0 ? idx : idx - half;
        var rowCount = row === 0 ? half : (items.length - half);
        var frac = (rowIdx + 0.5) / Math.max(rowCount, 1);
        var lx = l0 + 3 + frac * 24;
        var rr = row === 0 ? 438 : 416;
        var ang = bearing(lx);
        var pp = polar(rr, ang);
        var rt = ang;
        if (ang > 90 && ang < 270) rt += 180;
        var tg = mk('g', { transform: 'rotate(' + rt.toFixed(1) + ' ' + pp[0].toFixed(1) + ' ' + pp[1].toFixed(1) + ')' }, gSha);
        var fs = s.length > 2 ? 8.4 : 9.6;
        txt(tg, pp[0], pp[1], s, {
          fill: idx === 0 ? C.gold : (idx % 3 === 0 ? '#8fb7b2' : C.muted),
          'font-size': fs, 'font-family': "'Noto Serif CJK SC','Songti SC',serif"
        });
      });
      var sp0 = polar(400, bearing(l0)), sp1 = polar(452, bearing(l0));
      mk('line', { x1: sp0[0].toFixed(1), y1: sp0[1].toFixed(1), x2: sp1[0].toFixed(1), y2: sp1[1].toFixed(1),
        stroke: C.ring, 'stroke-opacity': '.25', 'stroke-width': 0.8 }, gSha);
    }

    // ===== 二十八宿环 =====
    var gXiu = mk('g', { 'class': 'mc-xiu' }, svg);
    var xn = xiu.length;
    for (var xi = 0; xi < xn; xi++) {
      var x = xiu[xi];
      var x2 = xiu[(xi + 1) % xn];
      var xl1 = x.lon, xl2 = x2.lon;
      if (xl2 <= xl1) xl2 += 360;
      if (xl2 - xl1 > 180) xl2 = xl1 + 1;
      var xg = mk('g', null, gXiu);
      var xiang = XIANG[x.name] || 'east';
      mk('path', { d: sectorPath(362, 400, xl1, xl2), fill: C.xiuBg, stroke: C.ringFaint, 'stroke-width': 0.7 }, xg);
      mk('path', { d: sectorPath(390, 398, xl1 + 0.12, xl2 - 0.12), fill: C.xiang[xiang], 'fill-opacity': '.85' }, xg);
      var mid = (xl1 + xl2) / 2;
      var xp = polar(376, bearing(mid));
      var span = xl2 - xl1;
      var fs = span < 2 ? 10 : (span < 6 ? 11.5 : 13.5);
      txt(xg, xp[0], xp[1], x.name, {
        fill: C.text, 'font-size': fs, 'font-weight': span < 6 ? '500' : '600',
        'font-family': "'Noto Serif CJK SC','Songti SC',serif"
      });
      title(xg, x.full + '宿 · 黄经 ' + x.lon.toFixed(2) + '°');
    }

    // ===== 彩色十二宫环 + 内盘十二宫 =====
    var gHouse = mk('g', { 'class': 'mc-houses' }, svg);
    for (var hi = 0; hi < 12; hi++) {
      var hh = houseByBranch[hi];
      var l0h = hi * 30, l1h = l0h + 30, midh = l0h + 15;
      var elemCol = C.elem[hh ? hh.element : ''] || '#6c6f7c';
      mk('path', {
        d: sectorPath(326, 362, l0h, l1h),
        fill: elemCol, 'fill-opacity': hh && hh.index === 0 ? '.95' : '.74',
        stroke: hh && hh.index === 0 ? C.gold2 : 'rgba(10,12,20,.55)', 'stroke-width': hh && hh.index === 0 ? 1.6 : 0.8
      }, gHouse);
      // 内盘扇形底色
      mk('path', {
        d: sectorPath(112, 326, l0h, l1h),
        fill: (hi % 2 === 0) ? 'rgba(255,255,255,.018)' : 'rgba(0,0,0,.05)'
      }, gHouse);
      // 宫名（彩色环上）
      var np = polar(344, bearing(midh));
      var nrot = bearing(midh);
      if (nrot > 90 && nrot < 270) nrot += 180;
      var ng = mk('g', { transform: 'rotate(' + nrot.toFixed(1) + ' ' + np[0].toFixed(1) + ' ' + np[1].toFixed(1) + ')' }, gHouse);
      txt(ng, np[0], np[1], hh ? hh.name : '', {
        fill: '#fff7e6', 'font-size': 14, 'font-weight': '700',
        stroke: 'rgba(20,14,6,.62)', 'stroke-width': 2.2, 'paint-order': 'stroke',
        'font-family': "'Noto Serif CJK SC','Songti SC',serif"
      });
      // 地支大字
      var bp = polar(300, bearing(midh));
      var brName = hh ? hh.branch : (branches[hi] ? branches[hi].name : '');
      txt(gHouse, bp[0], bp[1], brName, {
        fill: hh && hh.index === 0 ? C.gold2 : C.text,
        'font-size': 25, 'font-weight': '600',
        stroke: C.halo, 'stroke-width': 3, 'paint-order': 'stroke',
        'font-family': "'Noto Serif CJK SC','Songti SC',serif"
      });
      // 宫主 + 长生
      var rp = polar(274, bearing(midh));
      var metaTxt = hh && hh.ruler ? ('宫主 ' + hh.ruler) : '';
      if (hh && hh.stage) metaTxt += (metaTxt ? ' · ' : '') + hh.stage;
      if (metaTxt) {
        txt(gHouse, rp[0], rp[1], metaTxt, {
          fill: C.muted, 'font-size': 9.5,
          'font-family': "'Noto Sans CJK SC','PingFang SC',sans-serif"
        });
      }
      // 分隔线
      var d1 = polar(112, bearing(l0h)), d2 = polar(326, bearing(l0h));
      mk('line', { x1: d1[0].toFixed(1), y1: d1[1].toFixed(1), x2: d2[0].toFixed(1), y2: d2[1].toFixed(1),
        stroke: C.ring, 'stroke-opacity': '.32', 'stroke-width': 0.9 }, gHouse);
      if (hh) title(gHouse, hh.name + ' · ' + hh.branch + hh.element + ' · 宫主 ' + (hh.ruler || '—'));
    }

    // 命度 / 身度 指针
    function lifePointer(seg, label, color) {
      if (!seg || typeof seg.lon !== 'number') return;
      var ang = bearing(seg.lon);
      var p0 = polar(112, ang), p1 = polar(326, ang);
      mk('line', { x1: p0[0].toFixed(1), y1: p0[1].toFixed(1), x2: p1[0].toFixed(1), y2: p1[1].toFixed(1),
        stroke: color, 'stroke-opacity': '.55', 'stroke-width': 1.2, 'stroke-dasharray': '3 3' }, svg);
      var pm = polar(326, ang);
      var diamond = 'M' + pm[0].toFixed(1) + ' ' + (pm[1] - 5).toFixed(1) +
        ' L' + (pm[0] + 4).toFixed(1) + ' ' + pm[1].toFixed(1) +
        ' L' + pm[0].toFixed(1) + ' ' + (pm[1] + 5).toFixed(1) +
        ' L' + (pm[0] - 4).toFixed(1) + ' ' + pm[1].toFixed(1) + ' Z';
      mk('path', { d: diamond, fill: color, stroke: C.halo, 'stroke-width': 1 }, svg);
    }
    lifePointer(meta.life, '命', C.gold2);
    if (meta.self && (!meta.life || Math.abs(meta.self.lon - meta.life.lon) > 0.5))
      lifePointer(meta.self, '身', '#7ea7d8');

    // ===== 星曜 =====
    var gPlanets = mk('g', { 'class': 'mc-planets' }, svg);
    var placed = [];
    planets.forEach(function (p) {
      var outer = p.index <= 6;
      var baseR = outer ? 220 : 176;
      var ang = bearing(p.lon);
      var dot = polar(baseR, ang);
      var col = p.index <= 6 ? (C.planet[p.key] || C.gold) : '#5fb8ad';
      placed.push({ p: p, ang: ang, baseR: baseR, dot: dot, outer: outer, col: col });
    });
    placed.sort(function (a, b) { return a.ang - b.ang; });
    var lastAng = { '1': -999, '0': -999 }, tier = { '1': 0, '0': 0 };
    placed.forEach(function (it) {
      var oi = it.outer ? '1' : '0';
      var gap = it.ang - lastAng[oi];
      if (gap < 13) tier[oi] = (tier[oi] + 1) % 3; else tier[oi] = 0;
      lastAng[oi] = it.ang;
      var lr = Math.max(128, it.baseR - tier[oi] * 34);
      var lp = polar(lr, it.ang);
      var sel = opts.highlight === it.p.key;
      var g = mk('g', { 'class': 'mc-planet', 'data-key': it.p.key, style: opts.onPlanetClick ? 'cursor:pointer' : '' }, gPlanets);
      if (sel) {
        mk('circle', { cx: lp[0], cy: lp[1], r: 17, fill: 'none', stroke: C.sel, 'stroke-width': 1.8 }, g);
        mk('circle', { cx: lp[0], cy: lp[1], r: 24, fill: C.sel, 'fill-opacity': '.12' }, g);
      }
      if (tier[oi] > 0) {
        mk('line', { x1: it.dot[0].toFixed(1), y1: it.dot[1].toFixed(1), x2: lp[0].toFixed(1), y2: lp[1].toFixed(1),
          stroke: it.col, 'stroke-opacity': '.45', 'stroke-width': 0.9 }, g);
      }
      if (it.outer) {
        mk('circle', { cx: it.dot[0].toFixed(1), cy: it.dot[1].toFixed(1), r: 4.2, fill: it.col, stroke: C.halo, 'stroke-width': 1 }, g);
      } else {
        mk('circle', { cx: it.dot[0].toFixed(1), cy: it.dot[1].toFixed(1), r: 4, fill: 'none', stroke: it.col, 'stroke-width': 1.6 }, g);
        mk('circle', { cx: it.dot[0].toFixed(1), cy: it.dot[1].toFixed(1), r: 1.3, fill: it.col }, g);
      }
      txt(g, lp[0], lp[1], it.p.name, {
        fill: sel ? C.sel : it.col,
        'font-size': sel ? 31 : (it.outer ? 27 : 23),
        'font-weight': sel ? '700' : '600',
        stroke: C.halo, 'stroke-width': 4, 'stroke-linejoin': 'round', 'paint-order': 'stroke',
        'font-family': "'Noto Serif CJK SC','Songti SC','STSong','SimSun',serif",
        'class': 'mw-plabel'
      });
      if (opts.onPlanetClick) {
        g.addEventListener('click', function () { opts.onPlanetClick(it.p.key); });
      }
      title(g, it.p.name + ' · ' + it.p.palace + ' · ' + it.p.xiu +
        (it.p.house ? ' · ' + it.p.house + '宫' : '') +
        ' · 黄经 ' + it.p.lon.toFixed(2) + '°');
    });

    // ===== 中心 =====
    var gc = mk('g', { 'class': 'mc-center' }, svg);
    mk('circle', { cx: 500, cy: 500, r: 111, fill: C.bg, stroke: 'none' }, gc);
    ring(gc, 112, { stroke: C.gold, 'stroke-opacity': '.8', 'stroke-width': 1.5 });
    ring(gc, 104, { stroke: C.gold, 'stroke-opacity': '.22', 'stroke-width': 1 });
    txt(gc, 500, 462, '命度', { fill: C.gold, 'font-size': 11, 'letter-spacing': '3', 'font-family': "'Noto Serif CJK SC','Songti SC',serif" });
    txt(gc, 500, 484, meta.life ? meta.life.palace : '', {
      fill: C.gold2, 'font-size': 18, 'font-weight': '700',
      'font-family': "'Noto Serif CJK SC','Songti SC',serif"
    });
    mk('line', { x1: 448, y1: 502, x2: 552, y2: 502, stroke: C.ring, 'stroke-opacity': '.35', 'stroke-width': 0.8 }, gc);
    txt(gc, 500, 516, '身度', { fill: C.muted, 'font-size': 10, 'letter-spacing': '2', 'font-family': "'Noto Serif CJK SC','Songti SC',serif" });
    txt(gc, 500, 534, meta.self ? meta.self.palace : '', {
      fill: C.text, 'font-size': 13.5,
      'font-family': "'Noto Serif CJK SC','Songti SC',serif"
    });
    if (meta.life) {
      txt(gc, 500, 556, meta.life.house + ' · ' + meta.life.branch + '宫', {
        fill: C.faint, 'font-size': 9.5, 'font-family': "'Noto Serif CJK SC','Songti SC',serif"
      });
    }
    return svg;
  }

  window.MoiraClassicWheel = { render: render, PALETTE: C };
})();
