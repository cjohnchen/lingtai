/* 星海琼林 · 排盘台逻辑 */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var STORE_KEY = 'moira-web-params-v1';
  var WHEEL_STORE_KEY = 'moira-wheel-mode-v1';
  var BRIDGE = (typeof window.AndroidMoira !== 'undefined') ? window.AndroidMoira : null;

  var DEFAULT_PLACE = { country: '中国', city: '上海', zone: 'Asia/Shanghai', lon: 121.47, lat: 31.23 };
  var DEFAULTS = {
    date: '1990-06-15', time: '12:00', name: '', sex: 'male',
    place: DEFAULT_PLACE, custom: false, lon: 121.47, lat: 31.23, zone: 'Asia/Shanghai',
    useNow: false, now: '', zodiac: 'tropical', childPeriod: 10
  };

  var ELEM_COLOR = {
    '火': '#e07565', '金': '#e2bd78', '水': '#7ea7d8', '木': '#7fbe9b',
    '土': '#c39a74', '日': '#e0905f', '月': '#a7b9d2'
  };

  var state = {
    params: null,
    data: null,
    charts: null,
    highlight: null,
    tableMode: 'natal',
    huayaoMode: 'star',
    wheelMode: 'modern',
    busy: false
  };

  // ---------- helpers ----------
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function nowLocalInput() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) +
      'T' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  var MIN_YEAR = 1700, MAX_YEAR = 2300;
  function splitDateTime(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/.exec(s || '');
    if (!m) return null;
    return { y: +m[1], mo: +m[2], d: +m[3], h: m[4] ? +m[4] : 0, mi: m[5] ? +m[5] : 0 };
  }
  function daysInMonth(y, m) { return new Date(y, m, 0).getDate(); }
  function buildDateSelects(prefix) {
    var ySel = $(prefix + 'Year');
    if (!ySel || ySel.options.length) return;
    var html = '';
    for (var y = MIN_YEAR; y <= MAX_YEAR; y++) html += '<option value="' + y + '">' + y + '年</option>';
    ySel.innerHTML = html;
    html = '';
    for (var mo = 1; mo <= 12; mo++) html += '<option value="' + pad2(mo) + '">' + mo + '月</option>';
    $(prefix + 'Month').innerHTML = html;
    html = '';
    for (var h = 0; h < 24; h++) html += '<option value="' + pad2(h) + '">' + h + '时</option>';
    $(prefix + 'Hour').innerHTML = html;
    html = '';
    for (var mi = 0; mi < 60; mi++) html += '<option value="' + pad2(mi) + '">' + pad2(mi) + '分</option>';
    $(prefix + 'Minute').innerHTML = html;
  }
  function fillDayOptions(prefix, keep) {
    var y = parseInt($(prefix + 'Year').value, 10) || 2000;
    var mo = parseInt($(prefix + 'Month').value, 10) || 1;
    var n = daysInMonth(y, mo);
    var daySel = $(prefix + 'Day');
    var cur = keep || parseInt(daySel.value, 10) || 1;
    if (cur > n) cur = n;
    var html = '';
    for (var i = 1; i <= n; i++) html += '<option value="' + pad2(i) + '">' + i + '日</option>';
    daySel.innerHTML = html;
    daySel.value = pad2(cur);
  }
  function setDateParts(prefix, dateStr, timeStr) {
    buildDateSelects(prefix);
    var dt = splitDateTime(timeStr ? dateStr + 'T' + timeStr : dateStr) || splitDateTime(nowLocalInput());
    if (!dt) return;
    var ySel = $(prefix + 'Year');
    if (dt.y < MIN_YEAR || dt.y > MAX_YEAR) {
      var o = document.createElement('option');
      o.value = String(dt.y); o.textContent = dt.y + '年';
      ySel.insertBefore(o, ySel.firstChild);
    }
    ySel.value = String(dt.y);
    $(prefix + 'Month').value = pad2(dt.mo);
    $(prefix + 'Hour').value = pad2(dt.h);
    $(prefix + 'Minute').value = pad2(dt.mi);
    fillDayOptions(prefix, dt.d);
  }
  function readDateParts(prefix) {
    return {
      date: $(prefix + 'Year').value + '-' + $(prefix + 'Month').value + '-' + $(prefix + 'Day').value,
      time: $(prefix + 'Hour').value + ':' + $(prefix + 'Minute').value
    };
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function loadParams() {
    var p = null;
    try { p = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch (e) { p = null; }
    if (!p || typeof p !== 'object') p = clone(DEFAULTS);
    var d = clone(DEFAULTS);
    for (var k in d) if (p[k] !== undefined) d[k] = p[k];
    if (!d.place || !d.place.city) d.place = clone(DEFAULT_PLACE);
    if (!d.zone) d.zone = 'Asia/Shanghai';
    d.zodiac = p.zodiac === 'sidereal' ? 'sidereal' : 'tropical';
    d.childPeriod = Number(p.childPeriod) === 9 ? 9 : 10;
    return d;
  }
  function saveParams(p) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(p)); } catch (e) { }
  }

  // ---------- 星空背景 ----------
  function drawStars() {
    var c = $('stars');
    if (!c) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = window.innerWidth, h = window.innerHeight;
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    var ctx = c.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#131828'); g.addColorStop(.55, '#111623'); g.addColorStop(1, '#0e121d');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    var seed = 20261217;
    function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
    var n = Math.floor(w * h / 3400);
    for (var i = 0; i < n; i++) {
      var x = rnd() * w, y = rnd() * h, r = rnd() * 1.05 + 0.2, a = rnd() * 0.5 + 0.1;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832);
      ctx.fillStyle = 'rgba(208,218,244,' + a.toFixed(3) + ')';
      ctx.fill();
    }
    for (var j = 0; j < 14; j++) {
      var sx = rnd() * w, sy = rnd() * h, ss = rnd() * 2.2 + 1.2;
      ctx.fillStyle = 'rgba(226,236,255,' + (0.30 + rnd() * 0.35).toFixed(3) + ')';
      ctx.beginPath();
      ctx.moveTo(sx, sy - ss); ctx.quadraticCurveTo(sx + ss * 0.18, sy - ss * 0.18, sx + ss, sy);
      ctx.quadraticCurveTo(sx + ss * 0.18, sy + ss * 0.18, sx, sy + ss);
      ctx.quadraticCurveTo(sx - ss * 0.18, sy + ss * 0.18, sx - ss, sy);
      ctx.quadraticCurveTo(sx - ss * 0.18, sy - ss * 0.18, sx, sy - ss);
      ctx.fill();
    }
  }

  // ---------- 状态条 ----------
  function setStatus(kind, text) {
    var pill = $('statusPill'), t = $('statusText');
    pill.classList.remove('busy', 'error');
    if (kind === 'busy') pill.classList.add('busy');
    if (kind === 'error') pill.classList.add('error');
    t.textContent = text;
  }
  function castHint(msg, ok) {
    var h = $('castHint');
    h.textContent = msg || '';
    h.className = 'ctrl-msg' + (ok ? ' ok' : '');
  }

  // ---------- 表单 ----------
  function fillInputs() {
    var p = state.params;
    setDateParts('in', p.date, p.time);
    setDateParts('inNow', p.now || nowLocalInput());
    $('inName').value = p.name || '';
    $('inSex').value = p.sex || 'male';
    if ($('inSexTop')) $('inSexTop').value = p.sex || 'male';
    $('inUseNow').checked = !!p.useNow;
    $('inZodiac').value = p.zodiac === 'sidereal' ? 'sidereal' : 'tropical';
    if ($('inChildPeriod')) $('inChildPeriod').value = p.childPeriod === 9 ? '9' : '10';
    $('inCity').value = (p.place && p.place.city) || '';
    $('inCustom').checked = !!p.custom;
    $('inLon').value = p.lon != null ? p.lon : (p.place ? p.place.lon : 121.47);
    $('inLat').value = p.lat != null ? p.lat : (p.place ? p.place.lat : 31.23);
    setZoneSelect(p.custom ? (p.zone || 'Asia/Shanghai') : ((p.place && p.place.zone) || 'Asia/Shanghai'));
    updateLocSummary();
  }
  function setZoneSelect(zone) {
    var sel = $('inZone');
    if (!sel) return;
    if (!sel.options.length) {
      sel.innerHTML = '<option value="Asia/Shanghai">Asia/Shanghai</option>';
    }
    var found = false;
    for (var i = 0; i < sel.options.length; i++) if (sel.options[i].value === zone) { found = true; break; }
    if (!found) {
      var o = document.createElement('option'); o.value = zone; o.textContent = zone; sel.appendChild(o);
    }
    sel.value = zone;
  }
  function updateLocSummary() {
    var p = state.params;
    var el = $('locSummary');
    if ($('inCustom').checked) {
      var lon = parseFloat($('inLon').value), lat = parseFloat($('inLat').value);
      var z = $('inZone').value || p.zone || 'Asia/Shanghai';
      el.textContent = '自定义 ' + (isNaN(lon) ? '—' : fmtDeg(lon, 'E', 'W')) + ' · ' +
        (isNaN(lat) ? '—' : fmtDeg(lat, 'N', 'S')) + ' · ' + z;
    } else if (p.place) {
      el.textContent = p.place.country + ' ' + p.place.city + ' · ' + p.place.zone + ' · ' +
        fmtDeg(p.place.lon, 'E', 'W') + ' ' + fmtDeg(p.place.lat, 'N', 'S');
    } else {
      el.textContent = '请选择出生地点';
    }
  }
  function fmtDeg(v, pos, neg) {
    v = Number(v);
    if (isNaN(v)) return '—';
    return Math.abs(v).toFixed(2) + '°' + (v >= 0 ? pos : neg);
  }
  function fmtDegreeText(s) {
    if (!s) return '';
    var m = /^\s*(\d+)\s*([\u4e00-\u9fff])([木金土日月火水])(?:(\d+)['\u2032]?(\d+)?)?/.exec(String(s));
    if (!m) return String(s);
    var deg = parseInt(m[1], 10);
    var min = m[4] ? parseInt(m[4], 10) : 0;
    var sec = m[5] != null ? parseInt(m[5], 10) : 0;
    return m[2] + m[3] + ' ' + deg + '\u00b0' + pad2(min) + '\u2032' + pad2(sec) + '\u2033';
  }
  function syncParamsFromForm() {
    var p = state.params;
    var bd = readDateParts('in');
    p.date = bd.date;
    p.time = bd.time;
    p.name = $('inName').value.trim();
    p.sex = $('inSexTop') ? $('inSexTop').value : $('inSex').value;
    p.useNow = $('inUseNow').checked;
    var nd = readDateParts('inNow');
    p.now = nd.date + 'T' + nd.time;
    p.zodiac = $('inZodiac').value === 'sidereal' ? 'sidereal' : 'tropical';
    p.childPeriod = ($('inChildPeriod') && $('inChildPeriod').value === '9') ? 9 : 10;
    p.custom = $('inCustom').checked;
    if (p.custom) {
      var lon = parseFloat($('inLon').value), lat = parseFloat($('inLat').value);
      if (isNaN(lon) || lon < -180 || lon > 180) throw new Error('经度应为 -180 ~ 180');
      if (isNaN(lat) || lat < -90 || lat > 90) throw new Error('纬度应为 -90 ~ 90');
      p.lon = lon; p.lat = lat;
      p.zone = $('inZone').value || p.zone || 'Asia/Shanghai';
    }
    if (!p.custom && (!p.place || !p.place.city)) throw new Error('请先搜索并选择出生地点');
    return p;
  }
  function buildForm(p, extra) {
    var fd = new URLSearchParams();
    fd.set('date', p.date);
    fd.set('time', p.time);
    fd.set('name', p.name || '');
    fd.set('sex', p.sex || 'male');
    fd.set('zodiac', p.zodiac || 'tropical');
    fd.set('childPeriod', p.childPeriod === 9 ? '9' : '10');
    if (p.custom) {
      fd.set('lon', p.lon); fd.set('lat', p.lat); fd.set('zone', p.zone);
    } else {
      fd.set('city', p.place.city);
      fd.set('country', p.place.country);
      fd.set('zone', p.place.zone);
    }
    if (p.useNow && p.now) fd.set('now', p.now);
    if (extra) for (var k in extra) fd.set(k, extra[k]);
    return fd;
  }

  // ---------- 数据接口（浏览器 fetch / APK 同步桥） ----------
  function apiCompute(body) {
    if (BRIDGE) {
      return new Promise(function (resolve, reject) {
        setTimeout(function () {
          try { resolve(JSON.parse(BRIDGE.compute(body))); }
          catch (e) { reject(e); }
        }, 20);
      });
    }
    return fetch('/api/compute', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body: body
    }).then(function (r) { return r.json(); });
  }
  function apiCities(q, limit) {
    if (BRIDGE) {
      return new Promise(function (resolve, reject) {
        setTimeout(function () {
          try { resolve(JSON.parse(BRIDGE.cities(q, String(limit || 12)))); }
          catch (e) { reject(e); }
        }, 10);
      });
    }
    return fetch('/api/cities?q=' + encodeURIComponent(q) + '&limit=' + (limit || 12))
      .then(function (r) { return r.json(); });
  }
  function apiZones() {
    if (BRIDGE) {
      return new Promise(function (resolve, reject) {
        setTimeout(function () {
          try { resolve(JSON.parse(BRIDGE.zones())); }
          catch (e) { reject(e); }
        }, 10);
      });
    }
    return fetch('/api/zones').then(function (r) { return r.json(); });
  }

  // ---------- 计算 ----------
  function compute(extra) {
    if (state.busy) return;
    var p;
    try { p = syncParamsFromForm(); } catch (e) { castHint(e.message); return; }
    saveParams(p);
    updateLocSummary();
    state.busy = true;
    $('btnCast').disabled = true;
    setStatus('busy', '正在排盘（黄道今宿盘 + 赤道恒星盘）…');
    castHint('');
    var pT = clone(p); pT.zodiac = 'tropical';
    var pS = clone(p); pS.zodiac = 'sidereal';
    Promise.all([
      apiCompute(buildForm(pT, extra).toString()),
      apiCompute(buildForm(pS, extra).toString())
    ]).then(function (results) {
      var rt = results[0], rs = results[1];
      if (!rt || !rt.ok) throw new Error((rt && rt.error) || '黄道今宿盘计算失败');
      if (!rs || !rs.ok) throw new Error((rs && rs.error) || '赤道恒星盘计算失败');
      state.charts = { tropical: rt, sidereal: rs };
      state.data = p.zodiac === 'sidereal' ? rs : rt;
      state.highlight = null;
      $('wheelEmpty').hidden = true;
      setStatus('ok', '本地引擎就绪 · 黄道今宿盘 + 赤道恒星盘双盘已计算');
      renderAll();
    }).catch(function (e) {
      setStatus('error', '排盘失败：' + e.message);
      castHint('排盘失败：' + e.message);
    }).then(function () {
      state.busy = false;
      $('btnCast').disabled = false;
    });
  }

  // ---------- 渲染 ----------
  function renderWheel() {
    if (!state.data) return;
    var showNow = !!(state.params.useNow && state.data.hasNow);
    var opts = {
      theme: 'dark',
      highlight: state.highlight,
      showNow: showNow,
      showHouses: true,
      onPlanetClick: function (key) { toggleHighlight(key); }
    };
    var lgNow = $('lgNow');
    if (lgNow) lgNow.style.display = showNow ? '' : 'none';
    if (state.wheelMode === 'classic' && window.MoiraClassicWheel) {
      window.MoiraClassicWheel.render($('chart'), state.data, opts);
    } else {
      window.MoiraWheel.render($('chart'), state.data, opts);
    }
  }
  function applyWheelMode(mode, silent) {
    state.wheelMode = mode === 'classic' ? 'classic' : 'modern';
    try { localStorage.setItem(WHEEL_STORE_KEY, state.wheelMode); } catch (e) { }
    document.body.classList.toggle('classic-mode', state.wheelMode === 'classic');
    var seg = $('wheelMode');
    if (seg) {
      Array.prototype.forEach.call(seg.querySelectorAll('button[data-m]'), function (b) {
        b.classList.toggle('on', b.getAttribute('data-m') === state.wheelMode);
      });
    }
    if (!silent) { renderWheel(); renderClassicInfo(); }
  }
  function toggleHighlight(key) {
    state.highlight = state.highlight === key ? null : key;
    renderWheel();
    renderPlanetTable();
  }

  function renderAll() {
    renderWheel();
    renderStageInfo();
    renderClassicInfo();
    renderPlanetTable();
    renderHuayao();
    renderHouses();
    renderPatterns();
    renderTerms();
    renderLifeTab();
    if (window.MoiraInterpret) window.MoiraInterpret.render(state.data, state.charts);
    if (window.MoiraAI) window.MoiraAI.onChart(state.data, state.charts);
  }

  function termWindow(dateStr, terms) {
    if (!terms || !terms.length) return null;
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr || '');
    if (!m) return null;
    var key = (+m[2]) * 100 + (+m[3]);
    var list = [];
    terms.forEach(function (t) {
      var mm = /^(\d{2})-(\d{2})/.exec(t.time || '');
      if (!mm) return;
      list.push({ name: t.name, time: t.time, key: (+mm[1]) * 100 + (+mm[2]) });
    });
    if (list.length < 2) return null;
    var pair = null;
    for (var i = 1; i < list.length - 1; i++) {
      if (list[i].key <= key && list[i + 1].key > key) { pair = [list[i], list[i + 1]]; break; }
    }
    if (!pair) {
      if (key >= list[list.length - 2].key) pair = [list[list.length - 2], list[list.length - 1]];
      else pair = [list[0], list[1]];
    }
    return pair;
  }
  function fmtLonLat(lon, lat) {
    if (lon == null || lat == null) return '';
    var lonS = Math.abs(lon).toFixed(2) + '°' + (lon >= 0 ? 'E' : 'W');
    var latS = Math.abs(lat).toFixed(2) + '°' + (lat >= 0 ? 'N' : 'S');
    return '经度 ' + lonS + ' · 纬度 ' + latS;
  }
  function renderClassicInfo() {
    var card = $('classicInfo');
    if (!card) return;
    var show = state.wheelMode === 'classic' && !!state.data;
    card.hidden = !show;
    var topEl = $('classicTop');
    if (topEl) topEl.hidden = !show;
    if (!show) return;
    var d = state.data, m = d.meta, inp = d.input || {};
    $('classicModeLabel').textContent = (m.zodiac || '黄道今宿制') +
      (d.hasNow ? ' · 流年 ' + m.nowDate : '');
    // 顶部深色条信息
    var top = $('classicTop');
    if (top) {
      top.hidden = false;
      var birthYear = parseInt((inp.date || '').slice(0, 4), 10) ||
        parseInt((m.childLimit && m.childLimit.endDate || '').slice(0, 4), 10) || 0;
      var nowY = d.hasNow && m.nowDate ? parseInt(m.nowDate.slice(0, 4), 10) : new Date().getFullYear();
      var nowGZ = (d.hasNow && m.nowPillars && m.nowPillars[0]) || '';
      var sexLabel0 = inp.sex === 'female' ? '坤造' : '乾造';
      var cter = $('ctLeft'); if (cter) cter.textContent = m.zodiac || '黄道今宿制';
      var ctr = $('ctRight'); if (ctr) ctr.textContent = d.hasNow && m.nowDate ? ('流年 ' + m.nowDate.slice(0, 10)) : (m.dayNight || '');
      function shortDeg(seg) {
        if (!seg) return '';
        var lon = Number(seg.lon) || 0;
        var dd = ((lon % 30) + 30) % 30;
        var total = Math.round(dd * 3600);
        var a = Math.floor(total / 3600);
        var rem = total - a * 3600;
        var mi = Math.floor(rem / 60);
        var sec = rem - mi * 60;
        return (seg.branch || '') + ' ' + a + '\u00b0' + (mi < 10 ? '0' : '') + mi + '\u2032' +
          (sec < 10 ? '0' : '') + sec + '\u2033';
      }
      var pls = m.pillars || [];
      var stems = pls.map(function (p) { return (p.ganzhi || '').slice(0, 1); }).join('');
      var brs = pls.map(function (p) { return (p.ganzhi || '').slice(1, 2); }).join('');
      var ctb = $('ctBirth');
      if (ctb) ctb.innerHTML = '<div><b>四柱</b> ' + esc(stems) + '</div>' +
        '<div class="ct-sub">' + esc(brs) + ' · ' + sexLabel0 + '</div>';
      var ctm = $('ctMid');
      if (ctm) ctm.innerHTML = (m.childLimit ? '<div><b>童限</b> ' + esc(m.childLimit.text) + '</div>' : '') +
        '<div class="ct-sub">' + esc(String(nowY)) + (nowGZ ? esc(nowGZ) : '') +
        (m.nowAge ? ' · ' + esc(m.nowAge) + '岁' : (birthYear ? ' · ' + (nowY - birthYear + 1) + '岁' : '')) + '</div>';
      var ctl = $('ctLife');
      if (ctl) ctl.innerHTML = '<div><b>命宫</b> ' + esc(shortDeg(m.life)) + '</div>' +
        '<div class="ct-sub">身宫 ' + esc(shortDeg(m.self)) + '</div>';
    }
    var rows = [];
    var pillars = (m.pillars || []).map(function (p) { return p.ganzhi; }).join(' ');
    var dayNy = (m.pillars && m.pillars[2] && m.pillars[2].nayin) || '';
    var sexLabel = inp.sex === 'female' ? '坤造' : '乾造';
    rows.push(['四柱', '<span class="c-dim">' + sexLabel + '</span> <b>' + esc(pillars) + '</b>' + (dayNy ? ' <span class="c-dim">' + esc(dayNy) + '命</span>' : '')]);
    var tw = termWindow(inp.date, m.solarTerms);
    if (tw) rows.push(['节气', esc(tw[0].name + ' ' + tw[0].time) + ' · ' + esc(tw[1].name + ' ' + tw[1].time)]);
    var dateCN = (inp.date || '').replace(/^(\d+)-(\d+)-(\d+)$/, '$1年$2月$3日');
    rows.push(['阳历', dateCN + ' ' + (inp.time || '')]);
    if (m.lunar) rows.push(['农历', esc(m.lunar.full || m.lunar.text || '')]);
    if (m.solidHouses && m.solidHouses.length) rows.push(['实宫', '<b>' + esc(m.solidHouses.join(' ')) + '</b>']);
    if (m.weakHouses && m.weakHouses.length) rows.push(['虚宫', '<b>' + esc(m.weakHouses.join(' ')) + '</b>']);
    if (m.childLimit) rows.push(['童限', esc(m.childLimit.text) + ' · 出限 ' + esc(m.childLimit.endDate)]);
    $('classicRows').innerHTML = rows.map(function (r) {
      return '<div class="c-row"><span class="c-k">' + r[0] + '</span><span class="c-v">' + r[1] + '</span></div>';
    }).join('');

    // 大限 · 流年限度与太岁/小限/月限/躔月
    var limitEl = $('classicLimit');
    if (limitEl) {
      var limBits = [];
      if (m.limitStart && m.limitStart.text) limBits.push(['大限', m.limitStart.text]);
      if (m.taiSui) limBits.push(['太岁', m.taiSui]);
      if (m.xiaoXian && m.xiaoXian.branch) limBits.push(['小限', m.xiaoXian.branch]);
      if (m.yueXian && m.yueXian.branch) limBits.push(['月限', m.yueXian.branch]);
      if (m.chanYue && m.chanYue.element) limBits.push(['躔月', m.chanYue.element]);
      limitEl.innerHTML = limBits.length ? limBits.map(function (b) {
        return '<span class="cl-item"><i>' + esc(b[0]) + '</i><b>' + esc(b[1]) + '</b></span>';
      }).join('') : '';
      limitEl.hidden = !limBits.length;
    }
    var dx = m.daXian || [];
    var nowY = d.hasNow && m.nowDate ? parseInt(m.nowDate.slice(0, 4), 10) : new Date().getFullYear();
    $('classicDaXian').innerHTML = dx.length ? dx.map(function (x) {
      var on = (m.nowDate && x.startDate && x.endDate)
        ? (m.nowDate >= x.startDate && m.nowDate < x.endDate)
        : (nowY >= x.startYear && nowY < x.endYear);
      var palace = x.child ? '命宫·童限' : ((x.name || '') + ' ' + (x.branch || ''));
      return '<div class="dx-cell' + (on ? ' on' : '') + '">' +
        '<div class="dx-y">' + esc(x.startYear) + '</div>' +
        '<div class="dx-a">' + esc(x.startAge) + '–' + esc(x.endAge) + '岁</div>' +
        '<div class="dx-h">' + esc(palace) + '</div></div>';
    }).join('') : '<div class="empty-note">暂无大限数据</div>';

    // 大限年份行：生年逢十年龄刻度（10岁 1981 … 90岁 2061）
    var decEl = $('classicDecade');
    if (decEl) {
      var bYear = parseInt(((d.input || {}).date || '').slice(0, 4), 10) ||
        parseInt(((m.childLimit && m.childLimit.endDate) || '').slice(0, 4), 10) || 0;
      if (bYear) {
        var curAge = m.nowAge || (nowY - bYear + 1);
        var cells = '';
        for (var a = 10; a <= 90; a += 10) {
          var cellOn = curAge >= a && curAge < a + 10;
          cells += '<div class="dec-cell' + (cellOn ? ' on' : '') + '">' +
            '<b>' + (bYear + a) + '</b><span>' + a + '岁</span></div>';
        }
        decEl.innerHTML = cells;
        decEl.hidden = false;
      } else {
        decEl.innerHTML = '';
        decEl.hidden = true;
      }
    }

    // 附加信息（昼夜、日出日没、经纬度）
    var rs = m.riseSet || {};
    var loc = m.location || {};
    var bits = [];
    bits.push(['昼夜', m.dayNight || '—']);
    if (m.trueSolar) bits.push(['真太阳时', m.trueSolar.slice(11)]);
    if (rs.sunRise || rs.sunSet) bits.push(['日出 / 日落', (rs.sunRise || '—') + ' / ' + (rs.sunSet || '—')]);
    if (rs.moonRise || rs.moonSet) bits.push(['月出 / 月落', (rs.moonRise || '—') + ' / ' + (rs.moonSet || '—')]);
    if (loc.lon != null) bits.push(['经纬度', Math.abs(loc.lon).toFixed(2) + '°' + (loc.lon >= 0 ? 'E' : 'W') + ' ' + Math.abs(loc.lat).toFixed(2) + '°' + (loc.lat >= 0 ? 'N' : 'S')]);
    bits.push(['星制', m.zodiac || '黄道今宿制']);
    var rowsEl = $('classicRows');
    if (rowsEl && rowsEl.parentNode) {
      var oldGrid = rowsEl.parentNode.querySelector('.c-meta-grid');
      if (oldGrid) oldGrid.parentNode.removeChild(oldGrid);
      var grid = document.createElement('div');
      grid.className = 'c-meta-grid';
      grid.innerHTML = bits.map(function (b) {
        return '<div class="m-item"><span>' + esc(b[0]) + '</span><b>' + esc(b[1]) + '</b></div>';
      }).join('');
      rowsEl.parentNode.insertBefore(grid, rowsEl.nextSibling);
    }
  }

  function renderStageInfo() {
    var d = state.data, m = d.meta, chips = [];
    if (m.pillars && m.pillars.length === 4) {
      chips.push('<span class="chip-info"><b>四柱</b>' +
        m.pillars.map(function (p) { return p.ganzhi; }).join(' ') + '</span>');
    }
    chips.push('<span class="chip-info"><b>命度</b>' + esc(fmtDegreeText(m.life.palace)) + ' · ' + esc(fmtDegreeText(m.life.xiu)) + '</span>');
    chips.push('<span class="chip-info"><b>身度</b>' + esc(fmtDegreeText(m.self.palace)) + ' · ' + esc(fmtDegreeText(m.self.xiu)) + '</span>');
    chips.push('<span class="chip-info"><b>' + esc(m.dayNight) + '</b>' + esc(m.moonPhase.name) + ' · ' + esc(m.method) + '</span>');
    chips.push('<span class="chip-info"><b>星制</b>' + esc(m.zodiac || '黄道今宿制') + '</span>');
    if (d.hasNow) chips.push('<span class="chip-info"><b>流年</b>' + esc(m.nowDate) + '</span>');
    $('stageInfo').innerHTML = chips.join('');
  }

  function renderPlanetTable() {
    var d = state.data;
    var tbody = $('planetRows');
    var nowMode = state.tableMode === 'now';
    if (nowMode && !d.hasNow) {
      tbody.innerHTML = '<tr><td colspan="6" class="empty-note">未启用流年：请勾选「流年」并重新排盘</td></tr>';
      return;
    }
    var list = nowMode ? d.nowPlanets : d.planets;
    var html = list.map(function (p) {
      var sel = state.highlight === p.key && !nowMode;
      var st = (p.status || []).join('');
      var retro = p.state && p.state !== '顺';
      return '<tr data-key="' + esc(p.key) + '"' +
        (nowMode ? ' class="is-now"' : (sel ? ' class="sel"' : '')) +
        (nowMode ? ' style="cursor:default"' : '') + '>' +
        '<td class="p-name">' + esc(p.name) + '</td>' +
        '<td>' + esc(fmtDegreeText(p.xiu)) + '</td>' +
        '<td>' + esc(fmtDegreeText(p.palace)) + '</td>' +
        '<td>' + esc(p.house) + '</td>' +
        '<td class="p-status' + (st ? '' : ' empty') + '">' + esc(st || '—') + '</td>' +
        '<td class="p-state' + (retro ? ' retro' : '') + '">' + esc(p.state || '顺') + '</td>' +
        '</tr>';
    }).join('');
    tbody.innerHTML = html;
    if (!nowMode) {
      Array.prototype.forEach.call(tbody.querySelectorAll('tr[data-key]'), function (tr) {
        tr.addEventListener('click', function () { toggleHighlight(tr.getAttribute('data-key')); });
      });
    }
  }

  function renderHuayao() {
    var d = state.data, body = $('huayaoBody');
    if (state.huayaoMode === 'star') {
      body.innerHTML = d.planets.map(function (p) {
        var chips = [];
        (p.huayao || []).forEach(function (h) {
          chips.push('<span class="chip ' + (h.charAt(0) === '天' ? 'yao' : 'sha') + '">' + esc(h) + '</span>');
        });
        (p.shensha || []).forEach(function (s) {
          chips.push('<span class="chip sha">' + esc(s) + '</span>');
        });
        if (!chips.length) chips.push('<span class="chip empty">—</span>');
        return '<div class="hy-row" data-key="' + esc(p.key) + '">' +
          '<div class="hy-name">' + esc(p.name) + '<small>' + esc(p.house) + '</small></div>' +
          '<div class="hy-chips">' + chips.join('') + '</div></div>';
      }).join('');
    } else {
      var map = {}, order = [];
      d.planets.forEach(function (p) {
        (p.huayao || []).forEach(function (h) {
          if (h.charAt(0) !== '天') return;
          if (!map[h]) { map[h] = []; order.push(h); }
          map[h].push(p.name);
        });
      });
      if (!order.length) {
        body.innerHTML = '<div class="empty-note">本盘无天星化曜数据</div>';
        return;
      }
      body.innerHTML = order.map(function (yao) {
        return '<div class="hy-row"><div class="hy-name">' + esc(yao) + '</div>' +
          '<div class="hy-chips">' +
          map[yao].map(function (n) { return '<span class="chip planet">' + esc(n) + '</span>'; }).join('') +
          '</div></div>';
      }).join('');
    }
  }

  function descBody(desc) {
    if (!desc) return '';
    var i = desc.indexOf(':');
    var s = i >= 0 ? desc.slice(i + 1) : desc;
    return s.replace(/\s+/g, ' ').trim();
  }

  function renderHouses() {
    var d = state.data;
    $('houseList').innerHTML = d.houses.map(function (h) {
      var planets = h.planets || [];
      var sha = (h.shensha || []).filter(function (s) { return s !== h.stage; });
      var pchips = planets.map(function (n) { return '<span class="chip planet">' + esc(n) + '</span>'; }).join('');
      var schips = sha.map(function (s) { return '<span class="chip sha">' + esc(s) + '</span>'; }).join('');
      var desc = descBody(h.desc);
      return '<details class="house"' + (h.index === 0 ? ' open' : '') + '>' +
        '<summary>' +
        '<span class="h-arrow">▶</span>' +
        '<span class="h-name">' + esc(h.name) + '</span>' +
        '<span class="h-branch" style="color:' + (ELEM_COLOR[h.element] || '#ccc') + '">' + esc(h.branch) + '</span>' +
        '<span class="h-stage">' + esc(h.stage || '') + '</span>' +
        (pchips ? '<span class="h-planets">' + pchips + '</span>' : '') +
        '</summary>' +
        '<div class="house-body">' +
        '<div class="h-meta">' +
        '<span>宫主 <b>' + esc(h.ruler || '—') + '</b></span>' +
        (h.purity ? '<span>' + esc(h.purity) + '宫</span>' : '') +
        (h.strength ? '<span>' + esc(h.strength) + '</span>' : '') +
        '<span>长生 <b>' + esc(h.stage || '—') + '</b></span>' +
        '</div>' +
        (desc ? '<p class="h-desc">' + esc(desc) + '</p>' : '') +
        '<div class="h-chips">' + (schips || '<span class="chip empty">无神煞</span>') + '</div>' +
        '</div></details>';
    }).join('');
  }

  function renderPatterns() {
    var pat = (state.data && state.data.patterns) || {};
    function group(title, arr, cls) {
      var chips = (arr || []).length
        ? arr.map(function (s) { return '<span class="chip ' + cls + '">' + esc(s) + '</span>'; }).join('')
        : '<span class="chip empty">无</span>';
      return '<div class="pat-group"><div class="pat-title">' + title + '</div><div class="pat-chips">' + chips + '</div></div>';
    }
    $('patternBody').innerHTML = group('吉格', pat.good, 'good') + group('凶格', pat.bad, 'bad');
  }

  function renderTerms() {
    var terms = (state.data && state.data.meta && state.data.meta.solarTerms) || [];
    $('termsBody').innerHTML = terms.map(function (t) {
      return '<div class="term"><b>' + esc(t.name) + '</b><span class="t-time">' + esc(t.time) + '</span></div>';
    }).join('');
  }

  function renderLifeTab() {
    var d = state.data, m = d.meta;
    function pillarCards(list, small) {
      return list.map(function (p) {
        return '<div class="pillar"><div class="pl-label">' + esc(p.label) + '</div>' +
          '<div class="pl-gz">' + esc(p.ganzhi) + '</div>' +
          (p.nayin ? '<div class="pl-ny">' + esc(p.nayin) + '</div>' : '') + '</div>';
      }).join('');
    }
    $('pillars').innerHTML = pillarCards(m.pillars || []);

    var kvs = [];
    kvs.push(['昼夜', m.dayNight + (m.day ? '（太阳在地平上）' : '（太阳在地平下）')]);
    kvs.push(['月相', m.moonPhase.name + ' · ' + Number(m.moonPhase.angle).toFixed(1) + '°']);
    kvs.push(['分宫制', m.method || '—']);
    kvs.push(['星制', m.zodiac || '黄道今宿制']);
    kvs.push(['计算法', m.mode || '—']);
    if (d.hasNow) kvs.push(['流年日期', m.nowDate]);
    kvs.push(['命宫', m.life.branch + '宫']);
    $('lifeMeta').innerHTML = kvs.map(function (kv) {
      return '<div class="kv"><span class="k">' + esc(kv[0]) + '</span><span class="v">' + esc(kv[1]) + '</span></div>';
    }).join('');

    var selfKv = [
      ['命度 · 宫度', fmtDegreeText(m.life.palace), true],
      ['命度 · 宿度', fmtDegreeText(m.life.xiu), false],
      ['命宫地支', m.life.branch + m.life.element + ' · ' + (m.life.house || '命宫'), false],
      ['身度 · 宫度', fmtDegreeText(m.self.palace), true],
      ['身度 · 宿度', fmtDegreeText(m.self.xiu), false],
      ['身宫地支', m.self.branch + m.self.element + ' · ' + (m.self.house || ''), false]
    ];
    $('lifeSelf').innerHTML = selfKv.map(function (kv) {
      return '<div class="kv"><span class="k">' + esc(kv[0]) + '</span><span class="v' + (kv[2] ? ' serif' : '') + '">' + esc(kv[1]) + '</span></div>';
    }).join('');

    if (d.hasNow && m.nowPillars && m.nowPillars.length) {
      $('nowCard').hidden = false;
      var labels = ['年柱', '月柱', '日柱', '时柱'];
      $('nowPillars').innerHTML = m.nowPillars.map(function (gz, i) {
        return '<div class="pillar"><div class="pl-label">' + labels[i] + '</div>' +
          '<div class="pl-gz">' + esc(gz) + '</div></div>';
      }).join('');
    } else {
      $('nowCard').hidden = true;
    }
  }

  // ---------- 城市搜索 ----------
  var cityTimer = null, cityItems = [], cityHl = -1;
  function showCityDrop() {
    var q = $('inCity').value.trim();
    apiCities(q, 12)
      .then(function (res) {
        cityItems = (res && res.cities) || [];
        cityHl = -1;
        var drop = $('cityDrop');
        drop.innerHTML = '';
        if (!cityItems.length) {
          var e = document.createElement('div');
          e.className = 'city-item empty';
          e.textContent = '未找到匹配城市，可在「设置」中启用自定义经纬度';
          drop.appendChild(e);
        } else {
          cityItems.forEach(function (c, i) {
            var d = document.createElement('div');
            d.className = 'city-item';
            d.setAttribute('data-i', i);
            var n = document.createElement('span'); n.className = 'ci-name'; n.textContent = c.city;
            var co = document.createElement('span'); co.className = 'ci-country'; co.textContent = c.country;
            var z = document.createElement('span'); z.className = 'ci-zone'; z.textContent = c.zone;
            d.appendChild(n); d.appendChild(co); d.appendChild(z);
            d.addEventListener('mousedown', function (ev) { ev.preventDefault(); pickCity(c); });
            drop.appendChild(d);
          });
        }
        drop.hidden = false;
      })
      .catch(function () { });
  }
  function hideCityDrop() { $('cityDrop').hidden = true; cityHl = -1; }
  function pickCity(c) {
    state.params.place = { country: c.country, city: c.city, zone: c.zone, lon: c.lon, lat: c.lat };
    state.params.custom = false;
    $('inCustom').checked = false;
    $('inCity').value = c.city;
    setZoneSelect(c.zone);
    updateLocSummary();
    hideCityDrop();
  }
  function keyCityDrop(e) {
    var drop = $('cityDrop');
    if (drop.hidden) return;
    var nodes = drop.querySelectorAll('.city-item:not(.empty)');
    if (!nodes.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      cityHl = (cityHl + (e.key === 'ArrowDown' ? 1 : -1) + nodes.length) % nodes.length;
      Array.prototype.forEach.call(nodes, function (n, i) { n.classList.toggle('hl', i === cityHl); });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      var idx = cityHl < 0 ? 0 : cityHl;
      var c = cityItems[idx];
      if (c) pickCity(c);
    } else if (e.key === 'Escape') {
      hideCityDrop();
    }
  }

  // ---------- 导出 ----------
  function download(name, text, mime) {
    if (BRIDGE) {
      try {
        var r = JSON.parse(BRIDGE.exportFile(name, mime || 'application/octet-stream', text));
        if (!r || !r.ok) throw new Error((r && r.error) || '保存失败');
        return r.saved || name;
      } catch (e) {
        castHint('导出失败：' + e.message);
        return null;
      }
    }
    var blob = new Blob([text], { type: mime || 'application/octet-stream' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 300);
    return name;
  }
  function exportWheelSvg() {
    if (!state.data) return;
    var svg = $('chart').cloneNode(true);
    svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    var bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    bg.setAttribute('x', '0'); bg.setAttribute('y', '0');
    bg.setAttribute('width', '1000'); bg.setAttribute('height', '1000');
    bg.setAttribute('fill', '#131722');
    svg.insertBefore(bg, svg.firstChild);
    var text = new XMLSerializer().serializeToString(svg);
    var saved = download('moira-wheel.svg', '<?xml version="1.0" encoding="UTF-8"?>\n' + text, 'image/svg+xml');
    if (saved) castHint('已导出盘面 SVG：' + saved, true);
  }
  function exportMoiraSvg() {
    if (BRIDGE) {
      castHint('离线 App 版暂不支持 Moira 传统盘 SVG，请使用「盘面 SVG」或「JSON」导出');
      return;
    }
    if (state.busy) return;
    var p;
    try { p = syncParamsFromForm(); } catch (e) { castHint(e.message); return; }
    if (state.data && state.data.moiraSvg) {
      download('moira-traditional.svg', state.data.moiraSvg, 'image/svg+xml');
      castHint('已导出 Moira 传统盘 SVG', true);
      return;
    }
    castHint('正在生成 Moira 传统盘…', true);
    fetch('/api/compute', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body: buildForm(p, { moiraSvg: '1' }).toString()
    }).then(function (r) { return r.json(); }).then(function (res) {
      if (!res || !res.ok || !res.moiraSvg) throw new Error((res && res.error) || '生成失败');
      state.data.moiraSvg = res.moiraSvg;
      download('moira-traditional.svg', res.moiraSvg, 'image/svg+xml');
      castHint('已导出 Moira 传统盘 SVG', true);
    }).catch(function (e) { castHint('传统盘导出失败：' + e.message); });
  }
  function exportJson() {
    if (!state.data) return;
    var copy = clone(state.data);
    if (copy.moiraSvg) delete copy.moiraSvg;
    var saved = download('moira-chart.json', JSON.stringify(copy, null, 1), 'application/json');
    if (saved) castHint('已导出 JSON：' + saved, true);
  }

  // ---------- 事件绑定 ----------
  function activateTab(tab) {
    if (['chart', 'life', 'interpret', 'ai', 'db', 'settings', 'about'].indexOf(tab) < 0) tab = 'chart';
    Array.prototype.forEach.call(document.querySelectorAll('#mainTabs .tab'), function (b) {
      b.classList.toggle('active', b.getAttribute('data-tab') === tab);
    });
    ['chart', 'life', 'interpret', 'ai', 'db', 'settings', 'about'].forEach(function (t) {
      $('tab-' + t).hidden = (t !== tab);
    });
    if (tab === 'interpret' && window.MoiraInterpret) window.MoiraInterpret.onOpen(state.data, state.charts);
    if (tab === 'ai' && window.MoiraAI) window.MoiraAI.onOpen(state.data, state.charts);
    if (tab === 'db' && window.MoiraDB) window.MoiraDB.onOpen();
  }
  function bind() {
    $('mainTabs').addEventListener('click', function (e) {
      var btn = e.target.closest('.tab');
      if (!btn) return;
      activateTab(btn.getAttribute('data-tab'));
    });
    window.addEventListener('hashchange', function () {
      activateTab(location.hash.replace('#', ''));
    });

    $('subtabs').addEventListener('click', function (e) {
      var btn = e.target.closest('.sub');
      if (!btn) return;
      Array.prototype.forEach.call(this.querySelectorAll('.sub'), function (b) { b.classList.toggle('active', b === btn); });
      var sec = $(btn.getAttribute('data-sec'));
      if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    $('btnCast').addEventListener('click', function () { compute(); });

    $('btnBirthNow').addEventListener('click', function () {
      setDateParts('in', nowLocalInput());
    });
    $('btnNowFill').addEventListener('click', function () {
      setDateParts('inNow', nowLocalInput());
      $('inUseNow').checked = true;
      if (state.data) compute();
    });
    $('inUseNow').addEventListener('change', function () {
      if (state.data) compute();
    });
    ['in', 'inNow'].forEach(function (prefix) {
      $(prefix + 'Year').addEventListener('change', function () { fillDayOptions(prefix); });
      $(prefix + 'Month').addEventListener('change', function () { fillDayOptions(prefix); });
    });
    $('inZodiac').addEventListener('change', function () {
      state.params.zodiac = this.value === 'sidereal' ? 'sidereal' : 'tropical';
      if (state.data) compute();
    });
    if ($('inChildPeriod')) $('inChildPeriod').addEventListener('change', function () {
      state.params.childPeriod = this.value === '9' ? 9 : 10;
      if (state.data) compute();
    });

    $('inCity').addEventListener('input', function () {
      clearTimeout(cityTimer);
      cityTimer = setTimeout(showCityDrop, 180);
    });
    $('inCity').addEventListener('focus', function () {
      if (!$('cityDrop').hidden) return;
      clearTimeout(cityTimer);
      cityTimer = setTimeout(showCityDrop, 60);
    });
    $('inCity').addEventListener('keydown', keyCityDrop);
    document.addEventListener('mousedown', function (e) {
      if (!e.target.closest('.city-box')) hideCityDrop();
    });

    $('inCustom').addEventListener('change', function () {
      state.params.custom = this.checked;
      updateLocSummary();
    });
    ['inLon', 'inLat', 'inZone'].forEach(function (id) {
      $(id).addEventListener('input', updateLocSummary);
      $(id).addEventListener('change', updateLocSummary);
    });

    ['inName'].forEach(function (id) {
      $(id).addEventListener('keydown', function (e) { if (e.key === 'Enter') compute(); });
    });
    function syncSex(val) {
      var v = val === 'female' ? 'female' : 'male';
      if ($('inSex')) $('inSex').value = v;
      if ($('inSexTop')) $('inSexTop').value = v;
      if (state.params) state.params.sex = v;
    }
    if ($('inSexTop')) $('inSexTop').addEventListener('change', function () {
      syncSex(this.value);
      if (state.data) compute();
    });
    $('inSex').addEventListener('change', function () {
      syncSex(this.value);
      if (state.data) compute();
    });

    $('tableMode').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-m]');
      if (!b) return;
      state.tableMode = b.getAttribute('data-m');
      Array.prototype.forEach.call(this.querySelectorAll('button'), function (x) { x.classList.toggle('on', x === b); });
      renderPlanetTable();
    });
    $('huayaoMode').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-m]');
      if (!b) return;
      state.huayaoMode = b.getAttribute('data-m');
      Array.prototype.forEach.call(this.querySelectorAll('button'), function (x) { x.classList.toggle('on', x === b); });
      renderHuayao();
    });

    $('wheelMode').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-m]');
      if (!b) return;
      applyWheelMode(b.getAttribute('data-m'));
    });

    $('btnSvg').addEventListener('click', exportWheelSvg);
    $('btnMoiraSvg').addEventListener('click', exportMoiraSvg);
    $('btnJson').addEventListener('click', exportJson);

    $('btnReset').addEventListener('click', function () {
      try { localStorage.removeItem(STORE_KEY); } catch (e) { }
      state.params = clone(DEFAULTS);
      state.params.now = '';
      fillInputs();
      compute();
    });

    var rzTimer = null;
    window.addEventListener('resize', function () {
      clearTimeout(rzTimer);
      rzTimer = setTimeout(drawStars, 150);
    });
  }

  function loadZones() {
    apiZones().then(function (res) {
      var sel = $('inZone');
      if (!sel || !res || !res.zones) return;
      var cur = sel.value || state.params.zone || 'Asia/Shanghai';
      sel.innerHTML = res.zones.map(function (z) {
        return '<option value="' + esc(z) + '">' + esc(z) + '</option>';
      }).join('');
      var found = false;
      for (var i = 0; i < sel.options.length; i++) if (sel.options[i].value === cur) { found = true; break; }
      if (!found && cur) {
        var o = document.createElement('option'); o.value = cur; o.textContent = cur; sel.appendChild(o);
      }
      sel.value = cur;
    }).catch(function () { });
  }

  function init() {
    if (BRIDGE) {
      var mb = $('btnMoiraSvg');
      if (mb) mb.style.display = 'none';
    }
    state.params = loadParams();
    var wm = 'modern';
    try { wm = localStorage.getItem(WHEEL_STORE_KEY) || 'modern'; } catch (e) { wm = 'modern'; }
    applyWheelMode(wm === 'classic' ? 'classic' : 'modern', true);
    drawStars();
    fillInputs();
    bind();
    loadZones();
    if (location.hash) activateTab(location.hash.replace('#', ''));
    compute();
  }

  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', init);
  else init();
})();
