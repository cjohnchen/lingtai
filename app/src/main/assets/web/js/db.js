/* 灵台星海 · 七政四余知识库（按《课程纲要》八部分 47 条细目组织的离线数据库） */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var S = {
    db: null, parts: null, items: null, itemList: null, docs: null, docsById: null,
    ready: false, loading: null, view: 'outline', type: 'all', part: 0,
    query: '', results: [], reader: null
  };
  var STATUS_LABEL = { '●': '已覆盖', '○': '部分覆盖', '✗': '待补' };

  // ---------- helpers ----------
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function escRe(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function termsOf(q) {
    return String(q || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
  }
  function partName(pid) {
    if (!S.parts) return '';
    for (var i = 0; i < S.parts.length; i++)
      if (S.parts[i].id === pid) return '第' + S.parts[i].no + '部分 · ' + S.parts[i].name;
    return '';
  }
  function partShort(pid) {
    if (!S.parts) return '';
    for (var i = 0; i < S.parts.length; i++)
      if (S.parts[i].id === pid) return S.parts[i].name;
    return '';
  }
  function fmtChars(n) {
    n = Number(n) || 0;
    if (n >= 10000) return (n / 10000).toFixed(1) + ' 万字';
    return n + ' 字';
  }
  function hl(s, q) {
    var html = esc(s);
    termsOf(q).forEach(function (t) {
      if (!t) return;
      var re = new RegExp(escRe(esc(t)), 'gi');
      html = html.replace(re, function (m) { return '<mark>' + m + '</mark>'; });
    });
    return html;
  }
  function stripMd(s) {
    return String(s || '').replace(/[#>*`|_-]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function countOcc(hay, needle, cap) {
    if (!needle) return 0;
    var n = 0, i = 0;
    while (true) {
      var k = hay.indexOf(needle, i);
      if (k < 0) break;
      n++;
      if (cap && n >= cap) break;
      i = k + needle.length;
    }
    return n;
  }
  function snippetFrom(text, terms, radius, knownPos) {
    if (!text) return '';
    var lc = text.toLowerCase(), p = knownPos;
    if (p == null || p < 0) {
      p = -1;
      for (var i = 0; i < terms.length; i++) {
        var k = lc.indexOf(terms[i]);
        if (k >= 0 && (p < 0 || k < p)) p = k;
      }
    }
    if (p < 0) p = 0;
    var a = Math.max(0, p - radius), b = Math.min(text.length, p + radius);
    var s = text.slice(a, b).replace(/\s+/g, ' ').trim();
    return (a > 0 ? '…' : '') + s + (b < text.length ? '…' : '');
  }

  // ---------- lightweight markdown renderer ----------
  function inlineMd(s) {
    s = esc(s);
    s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<span class="db-link">$1</span>');
    return s;
  }
  function parseRow(ln) {
    return ln.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(function (c) { return c.trim(); });
  }
  function isSepRow(ln) {
    return /^\s*\|?[\s:|-]+\|?\s*$/.test(ln) && ln.indexOf('-') >= 0;
  }
  function mdToHtml(md) {
    var lines = String(md || '').replace(/\r/g, '').split('\n');
    var out = [], i = 0;
    while (i < lines.length) {
      var ln = lines[i];
      if (!ln.trim()) { i++; continue; }
      var hm = /^(#{1,4})\s+(.*)$/.exec(ln);
      if (hm) {
        var lv = Math.min(hm[1].length + 2, 5);
        out.push('<h' + lv + ' class="db-md-h">' + inlineMd(hm[2]) + '</h' + lv + '>');
        i++; continue;
      }
      if (/^\s*(-{3,}|\*{3,})\s*$/.test(ln)) { out.push('<hr>'); i++; continue; }
      if (/^\s*>/.test(ln)) {
        var bq = [];
        while (i < lines.length && /^\s*>/.test(lines[i])) {
          bq.push(lines[i].replace(/^\s*>\s?/, '')); i++;
        }
        out.push('<blockquote>' + mdToHtml(bq.join('\n')) + '</blockquote>');
        continue;
      }
      if (/^\s*\|/.test(ln) && i + 1 < lines.length && isSepRow(lines[i + 1])) {
        var head = parseRow(ln), rows = [];
        i += 2;
        while (i < lines.length && /^\s*\|/.test(lines[i])) {
          if (!isSepRow(lines[i])) rows.push(parseRow(lines[i]));
          i++;
        }
        var h = '<div class="db-table-wrap"><table class="db-md-table"><thead><tr>';
        head.forEach(function (c) { h += '<th>' + inlineMd(c) + '</th>'; });
        h += '</tr></thead><tbody>';
        rows.forEach(function (r) {
          h += '<tr>';
          for (var k = 0; k < head.length; k++) h += '<td>' + inlineMd(r[k] || '') + '</td>';
          h += '</tr>';
        });
        h += '</tbody></table></div>';
        out.push(h);
        continue;
      }
      if (/^\s*[-*]\s+/.test(ln)) {
        var items = [];
        while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
          items.push(lines[i].replace(/^\s*[-*]\s+/, '')); i++;
        }
        out.push('<ul>' + items.map(function (t) { return '<li>' + inlineMd(t) + '</li>'; }).join('') + '</ul>');
        continue;
      }
      if (/^\s*\d+[.)]\s+/.test(ln)) {
        var oitems = [];
        while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
          oitems.push(lines[i].replace(/^\s*\d+[.)]\s+/, '')); i++;
        }
        out.push('<ol>' + oitems.map(function (t) { return '<li>' + inlineMd(t) + '</li>'; }).join('') + '</ol>');
        continue;
      }
      var para = [];
      while (i < lines.length && lines[i].trim() &&
        !/^(#{1,4})\s|^\s*\||^\s*>|^\s*[-*]\s|^\s*\d+[.)]\s|^\s*(-{3,})\s*$/.test(lines[i])) {
        para.push(lines[i]); i++;
      }
      if (!para.length) { para.push(lines[i]); i++; }
      out.push('<p>' + inlineMd(para.join(' ')) + '</p>');
    }
    return out.join('\n');
  }

  // ---------- data loading ----------
  function initData() {
    var raw = window.KNOWLEDGE_DB;
    if (!raw || !raw.parts) throw new Error('知识库数据格式错误');
    S.db = raw;
    S.parts = raw.parts;
    S.items = {};
    S.itemList = [];
    raw.parts.forEach(function (p) {
      p.items.forEach(function (it) {
        it._part = p;
        S.items[it.id] = it;
        S.itemList.push(it);
      });
    });
    S.docs = raw.docs || [];
    S.docsById = {};
    S.docs.forEach(function (d) { S.docsById[d.id] = d; d._lc = null; });
    S.ready = true;
  }
  function ensureLoaded() {
    if (S.ready) return Promise.resolve();
    if (window.KNOWLEDGE_DB) { initData(); return Promise.resolve(); }
    if (S.loading) return S.loading;
    S.loading = new Promise(function (resolve, reject) {
      var sc = document.createElement('script');
      sc.src = 'data/knowledge.js';
      sc.onload = function () {
        try {
          if (!window.KNOWLEDGE_DB) throw new Error('知识库数据为空');
          initData();
          S.loading = null;
          resolve();
        } catch (e) {
          S.loading = null;
          reject(e);
        }
      };
      sc.onerror = function () {
        S.loading = null;
        reject(new Error('无法加载 data/knowledge.js'));
      };
      document.head.appendChild(sc);
    });
    return S.loading;
  }

  // ---------- search ----------
  function searchAll(q, opts) {
    opts = opts || {};
    var type = opts.type || S.type;
    var part = opts.part != null ? opts.part : S.part;
    var terms = termsOf(q);
    if (!terms.length || !S.ready) return [];
    function matchAll(s) {
      for (var i = 0; i < terms.length; i++)
        if (s.indexOf(terms[i]) < 0) return false;
      return true;
    }
    var res = [];
    if (type === 'all' || type === '细目') {
      S.itemList.forEach(function (it) {
        if (part && it.part !== part) return;
        var detail = it.detail || {};
        var detailText = (detail.intro || '') + ' ' + (detail.subs || []).map(function (sub) {
          return sub.heading + ' ' + sub.text;
        }).join(' ');
        var hay = (it.id + ' ' + it.title + ' ' + (it.coverageTitle || '') + ' ' +
          (it.evidence || '') + ' ' + detailText).toLowerCase();
        if (!matchAll(hay)) return;
        var titleHit = matchAll((it.title + ' ' + (it.coverageTitle || '')).toLowerCase());
        var score = (titleHit ? 100 : 0) + (it.status === '●' ? 10 : 0);
        res.push({
          kind: 'item', itemId: it.id, part: it.part, title: it.title, status: it.status,
          score: score, snippet: snippetFrom(detailText, terms, 90) || it.evidence || ''
        });
      });
    }
    var docTypes = [];
    if (type === 'all') docTypes = ['纲要', '总索引', '纲目详解', '学习笔记', '原文', '星案', '看盘入手'];
    else if (type === '细目' || type === '术语') docTypes = [];
    else docTypes = [type];
    if (docTypes.length) {
      S.docs.forEach(function (d) {
        if (part && d.part !== part) return;
        if (docTypes.indexOf(d.type) < 0) return;
        if (!d.content) return;
        if (!d._lc) d._lc = d.content.toLowerCase();
        if (!matchAll(d._lc)) return;
        var cnt = 0, pos = -1;
        for (var i = 0; i < terms.length; i++) {
          cnt += countOcc(d._lc, terms[i], 50);
          if (pos < 0) pos = d._lc.indexOf(terms[i]);
        }
        var titleLc = (d.title + ' ' + (d.path || '')).toLowerCase();
        var score = (matchAll(titleLc) ? 80 : 0) + Math.min(cnt, 30);
        res.push({
          kind: 'doc', docId: d.id, part: d.part, title: d.title, dtype: d.type,
          path: d.path, score: score, offset: Math.max(0, pos),
          snippet: snippetFrom(d.content, terms, 100, pos)
        });
      });
    }
    if (type === 'all' || type === '术语') {
      (S.db.glossary || []).forEach(function (g) {
        (g.terms || []).forEach(function (t) {
          var hay = (t.term + ' ' + t.def).toLowerCase();
          if (!matchAll(hay)) return;
          res.push({
            kind: 'term', group: g.group, title: t.term, def: t.def,
            snippet: snippetFrom(t.def, terms, 100) || t.def,
            score: matchAll(t.term.toLowerCase()) ? 90 : 20
          });
        });
      });
    }
    res.sort(function (a, b) { return b.score - a.score; });
    return res;
  }

  // ---------- rendering: stats / outline / docs / terms / api ----------
  function renderStats() {
    if (!S.ready) return;
    var m = S.db.meta || {};
    var el = $('dbStats');
    if (el) el.textContent = (m.parts || 8) + ' 板块 · ' + (m.items || 47) +
      ' 细目 · ' + S.docs.length + ' 文档 · ' + fmtChars(m.chars);
  }
  function renderPartOptions() {
    var sel = $('dbPart');
    if (!sel || !S.parts || sel.options.length > 1) return;
    var html = '<option value="0">全部板块</option>';
    S.parts.forEach(function (p) {
      html += '<option value="' + p.id + '">' + esc('第' + p.no + '部分 · ' + p.name) + '</option>';
    });
    sel.innerHTML = html;
  }
  function statusClass(st) { return st === '●' ? 'ok' : (st === '○' ? 'part' : 'none'); }

  function renderOutline() {
    var el = $('dbOutline');
    if (!el) return;
    var html = '';
    S.parts.forEach(function (p) {
      if (S.part && p.id !== S.part) return;
      html += '<section class="db-part">';
      html += '<header class="db-part-head"><span class="db-part-no">第' + esc(p.no) +
        '部分</span><b>' + esc(p.name) + '</b>' +
        (p.subtitle ? '<em>' + esc(p.subtitle) + '</em>' : '') +
        '<span class="db-part-count">' + p.items.length + ' 条</span></header>';
      if (p.sourceLine) html += '<div class="db-part-src">' + esc(p.sourceLine) + '</div>';
      html += '<div class="db-items">';
      p.items.forEach(function (it) {
        html += '<button class="db-item-row" data-item="' + esc(it.id) + '">' +
          '<span class="db-st ' + statusClass(it.status) + '">' + esc(it.status || '·') + '</span>' +
          '<span class="db-item-id">' + esc(it.id) + '</span>' +
          '<span class="db-item-title">' + esc(it.title) + '</span>' +
          '<span class="db-item-arrow">›</span></button>';
      });
      html += '</div></section>';
    });
    el.innerHTML = html || '<div class="empty-note">无匹配板块</div>';
  }
  function renderDocsView() {
    var el = $('dbDocs');
    if (!el) return;
    var order = { '纲要': 1, '总索引': 2, '纲目详解': 3, '学习笔记': 4, '原文': 5, '星案': 6, '看盘入手': 7 };
    var typeFilter = (S.type && S.type !== 'all' && S.type !== '细目' && S.type !== '术语') ? S.type : '';
    var list = S.docs.filter(function (d) {
      if (S.part && d.part !== S.part) return false;
      if (typeFilter && d.type !== typeFilter) return false;
      return true;
    }).slice().sort(function (a, b) {
      return (a.part - b.part) || ((order[a.type] || 9) - (order[b.type] || 9));
    });
    var html = '<div class="db-doc-list">';
    list.forEach(function (d) {
      var badge = d.type;
      html += '<button class="db-doc-row" data-doc="' + esc(d.id) + '">' +
        '<span class="db-doc-title">' + esc(d.title) + '</span>' +
        '<span class="db-doc-meta">' +
        (d.part ? '<span class="db-badge">' + esc(partShort(d.part)) + '</span>' : '') +
        '<span class="db-badge">' + esc(badge) + '</span>' +
        '<span>' + fmtChars(d.chars) + '</span>' +
        (d.note ? '<span class="db-doc-note">' + esc(d.note) + '</span>' : '') +
        '</span>' +
        '<span class="db-doc-path">' + esc(d.path || '') + '</span></button>';
    });
    html += '</div>';
    el.innerHTML = html || '<div class="empty-note">暂无文档</div>';
  }
  function renderTermsView() {
    var el = $('dbTerms');
    if (!el) return;
    var gl = S.db.glossary || [];
    var html = '';
    gl.forEach(function (g) {
      html += '<section class="db-term-group"><header class="db-term-group-title">' + esc(g.group) + '</header>';
      if (g.terms && g.terms.length) {
        html += '<div class="db-term-grid">';
        g.terms.forEach(function (t) {
          html += '<div class="db-term"><b>' + esc(t.term) + '</b><span>' + inlineMd(t.def) + '</span></div>';
        });
        html += '</div>';
      }
      if (!g.terms || !g.terms.length) {
        html += '<div class="db-md">' + mdToHtml(g.text) + '</div>';
      }
      html += '</section>';
    });
    if (!html) html = '<div class="empty-note">暂无术语</div>';
    el.innerHTML = html;
  }
  function renderApiView() {
    var el = $('dbApi');
    if (!el) return;
    el.innerHTML =
      '<div class="db-api-doc">' +
      '<p>知识库已内嵌于 App，可在当前页面（WebView）或调试控制台通过全局对象 <code>window.KnowledgeDB</code> 同步调用：</p>' +
      '<pre class="db-api-pre">' +
      'KnowledgeDB.load()                              // 预加载（返回 Promise）\n' +
      'KnowledgeDB.stats()                             // 统计\n' +
      'KnowledgeDB.outline()                           // 八部分 · 47 条细目\n' +
      'KnowledgeDB.getItem("05-1")                     // 细目 + 详解七略 + 相关资料\n' +
      'KnowledgeDB.getPart(5)                          // 按板块取细目\n' +
      'KnowledgeDB.search("洞微大限", {part: 5})       // 全文检索\n' +
      'KnowledgeDB.getDoc("detail-05")                 // 取原始文档（含 markdown 全文）\n' +
      'KnowledgeDB.docs({type:"星案"})                 // 按类型列文档（另有 看盘入手）\n' +
      'KnowledgeDB.glossary("天官")                    // 术语速查</pre>' +
      '<div class="db-api-btns">' +
      '<button class="mini" data-api="stats">查看 stats()</button>' +
      '<button class="mini" data-api="item">getItem("05-1")</button>' +
      '<button class="mini" data-api="search">search("飞限")</button>' +
      '<button class="mini" data-api="outline">outline() 概览</button>' +
      '</div>' +
      '<pre id="dbApiOut" class="db-api-pre db-api-out">点击上方按钮查看调用输出。数据未加载时会自动加载。</pre>' +
      '</div>';
  }
  function renderView() {
    if (!S.ready) return;
    var views = ['outline', 'docs', 'terms', 'api'];
    views.forEach(function (v) {
      var visible = (S.view === v);
      var el = $('db' + v.charAt(0).toUpperCase() + v.slice(1));
      if (el) el.hidden = !visible;
    });
    if (S.view === 'outline') renderOutline();
    else if (S.view === 'docs') renderDocsView();
    else if (S.view === 'terms') renderTermsView();
    else if (S.view === 'api') renderApiView();
    Array.prototype.forEach.call(document.querySelectorAll('#dbView button'), function (b) {
      b.classList.toggle('on', b.getAttribute('data-v') === S.view);
    });
  }
  function renderResults() {
    var card = $('dbResultsCard');
    if (!card) return;
    if (!S.query) { card.hidden = true; return; }
    if (!S.ready) return;
    var res = searchAll(S.query);
    S.results = res;
    card.hidden = false;
    $('dbResultCount').textContent = res.length + ' 条结果';
    if (!res.length) {
      $('dbResults').innerHTML = '<div class="empty-note">没有匹配“' + esc(S.query) + '”的条目</div>';
      return;
    }
    var html = '';
    res.slice(0, 150).forEach(function (r, i) {
      var badge = '', meta = '';
      if (r.kind === 'item') {
        badge = '<span class="db-st ' + statusClass(r.status) + '">' + esc(r.status) + '</span>' +
          '<span class="db-badge">细目</span>';
        meta = esc(partName(r.part)) + ' · ' + esc(r.itemId);
      } else if (r.kind === 'doc') {
        badge = '<span class="db-badge">' + esc(r.dtype) + '</span>';
        meta = (r.part ? esc(partName(r.part)) + ' · ' : '') + esc(r.path || '');
      } else {
        badge = '<span class="db-badge">术语</span>';
        meta = esc(r.group || '');
      }
      html += '<div class="db-res" data-idx="' + i + '">' +
        '<div class="db-res-head"><span class="db-res-title">' +
        (r.kind === 'item' ? esc(r.itemId + ' ') : '') + esc(r.title) + '</span>' +
        '<span class="db-res-badges">' + badge + '</span></div>' +
        '<div class="db-res-meta">' + meta + '</div>' +
        '<div class="db-res-snip">' + hl(r.snippet, S.query) + '</div></div>';
    });
    $('dbResults').innerHTML = html;
  }
  function doSearch() {
    var inp = $('dbQuery');
    S.query = inp ? inp.value.trim() : '';
    var card = $('dbResultsCard');
    if (!S.query) {
      if (card) card.hidden = true;
      if (S.ready) renderView();
      return;
    }
    if (!S.ready) {
      ensureLoaded().then(function () { renderStats(); renderPartOptions(); renderResults(); })
        .catch(function (e) {
          var st = $('dbStatus'); if (st) st.textContent = '知识库加载失败：' + e.message;
        });
      return;
    }
    renderResults();
  }

  // ---------- overlays ----------
  function overlayEl() {
    var ov = $('dbOverlay');
    if (ov) return ov;
    ov = document.createElement('div');
    ov.id = 'dbOverlay';
    ov.className = 'db-overlay';
    ov.hidden = true;
    ov.innerHTML = '<div class="db-sheet" id="dbSheet" role="dialog" aria-modal="true"></div>';
    document.body.appendChild(ov);
    ov.addEventListener('click', function (e) {
      if (e.target === ov) { closeOverlay(); return; }
      var cl = e.target.closest('.db-sheet-close');
      if (cl) { closeOverlay(); return; }
      var dl = e.target.closest('[data-doc]');
      if (dl) { e.preventDefault(); openDoc(dl.getAttribute('data-doc')); return; }
    });
    return ov;
  }
  function showOverlay(html) {
    var ov = overlayEl();
    var sheet = $('dbSheet');
    sheet.innerHTML = html;
    sheet.scrollTop = 0;
    ov.hidden = false;
    document.body.classList.add('db-modal-open');
  }
  function closeOverlay() {
    var ov = $('dbOverlay');
    if (ov) ov.hidden = true;
    document.body.classList.remove('db-modal-open');
    S.reader = null;
  }
  function copyText(text, msg) {
    function done(ok) {
      var st = $('dbStatus');
      if (st) { st.textContent = ok ? (msg || '已复制到剪贴板') : '复制失败'; }
      var toast = $('dbToast');
      if (!toast) {
        toast = document.createElement('div');
        toast.id = 'dbToast';
        toast.className = 'db-toast';
        document.body.appendChild(toast);
      }
      toast.textContent = ok ? (msg || '已复制到剪贴板') : '复制失败';
      toast.classList.add('show');
      setTimeout(function () { toast.classList.remove('show'); }, 1500);
    }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { done(true); },
          function () { fallback(); });
      } else fallback();
    } catch (e) { fallback(); }
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        done(!!ok);
      } catch (e2) { done(false); }
    }
  }

  function docItemHtml(d) {
    return '<button class="db-doc-link" data-doc="' + esc(d.id) + '">' +
      '<span class="db-doc-title">' + esc(d.title) + '</span>' +
      '<span class="db-doc-meta"><span class="db-badge">' + esc(d.type) + '</span>' +
      fmtChars(d.chars) + (d.note ? ' · ' + esc(d.note) : '') + '</span>' +
      '<span class="db-doc-path">' + esc(d.path || '') + '</span></button>';
  }

  function openItem(id) {
    var it = S.items && S.items[id];
    if (!it) return;
    var detail = it.detail || {};
    var p = it._part || {};
    var html = '<div class="db-sheet-head"><div class="db-sheet-badges">' +
      '<span class="db-item-id">' + esc(it.id) + '</span>' +
      '<span class="db-badge">' + esc(partName(it.part)) + '</span>' +
      '<span class="db-st ' + statusClass(it.status) + '">' + esc(it.status) + ' ' +
      esc(STATUS_LABEL[it.status] || '') + '</span></div>' +
      '<button class="db-sheet-close" title="关闭">✕ 关闭</button></div>';
    html += '<h2 class="db-sheet-title">' + esc(it.title) + '</h2>';
    if (it.coverageTitle && it.coverageTitle !== it.title)
      html += '<div class="db-alias">总表细目：' + esc(it.coverageTitle) + '</div>';
    html += '<div class="db-evidence"><div class="db-k">覆盖依据（README · 47 条覆盖总表）</div>' +
      '<div>' + esc(it.evidence || '（暂无）') + '</div></div>';
    if (detail.heading) {
      html += '<div class="db-detail">';
      if (detail.intro) html += '<div class="db-md">' + mdToHtml(detail.intro) + '</div>';
      (detail.subs || []).forEach(function (sub) {
        html += '<details class="db-sub" open><summary>' + esc(sub.heading) + '</summary>' +
          '<div class="db-md">' + mdToHtml(sub.text) + '</div></details>';
      });
      html += '</div>';
    } else {
      html += '<div class="empty-note">该细目暂无纲目详解。</div>';
    }
    var detailDoc = detail.docId ? S.docsById[detail.docId] : null;
    var notes = S.docs.filter(function (d) {
      return d.type === '学习笔记' && (d.part === it.part || (d.itemLinks || []).indexOf(it.id) >= 0);
    });
    var raws = S.docs.filter(function (d) { return d.part === it.part && d.type === '原文'; });
    html += '<div class="db-related"><div class="db-k">相关资料</div>';
    if (detailDoc) html += docItemHtml(detailDoc);
    notes.forEach(function (d) { html += docItemHtml(d); });
    raws.forEach(function (d) { html += docItemHtml(d); });
    html += '</div>';
    html += '<div class="db-sheet-actions">' +
      '<button class="tool" id="dbCopyItem">复制细目全文</button>' +
      (detailDoc ? '<button class="tool" data-doc="' + esc(detailDoc.id) + '">查看详解原文</button>' : '') +
      '</div>';
    html += '<div class="db-api-hint">可调用：<code>KnowledgeDB.getItem("' + esc(it.id) + '")</code></div>';
    showOverlay(html);
    var btn = $('dbCopyItem');
    if (btn) btn.onclick = function () {
      var txt = '【' + it.id + '】' + it.title + '\n\n覆盖依据：' + (it.evidence || '') + '\n\n';
      if (detail.intro) txt += stripMd(detail.intro) + '\n\n';
      (detail.subs || []).forEach(function (sub) {
        txt += '## ' + sub.heading + '\n' + sub.text + '\n';
      });
      copyText(txt, '已复制细目全文');
    };
  }

  function chunkText(text, size) {
    var paras = String(text || '').split(/\n+/);
    var chunks = [], cur = '';
    paras.forEach(function (p) {
      if (cur.length + p.length + 1 > size && cur) {
        chunks.push(cur);
        cur = p;
      } else {
        cur = cur ? (cur + '\n' + p) : p;
      }
    });
    if (cur) chunks.push(cur);
    return chunks.length ? chunks : [''];
  }
  function findChunkIndex(chunks, offset) {
    var acc = 0;
    for (var i = 0; i < chunks.length; i++) {
      acc += chunks[i].length + 1;
      if (offset < acc) return i;
    }
    return chunks.length - 1;
  }
  function renderReaderPage() {
    var r = S.reader;
    if (!r) return;
    var info = $('dbChunkInfo');
    if (info) info.textContent = (r.page + 1) + ' / ' + r.chunks.length + ' 段';
    var pv = $('dbPrevChunk'), nx = $('dbNextChunk');
    if (pv) pv.disabled = r.page <= 0;
    if (nx) nx.disabled = r.page >= r.chunks.length - 1;
    var body = $('dbDocBody');
    if (!body) return;
    var c = r.chunks[r.page];
    if (r.query) body.innerHTML = '<pre class="db-raw">' + hl(c, r.query) + '</pre>';
    else body.innerHTML = '<pre class="db-raw">' + esc(c) + '</pre>';
    var mk = body.querySelector('mark');
    if (mk && mk.scrollIntoView) {
      try { mk.scrollIntoView({ block: 'center' }); } catch (e) { }
    }
  }
  function openDoc(id, offset, query) {
    var d = S.docsById && S.docsById[id];
    if (!d) return;
    var isRaw = d.type === '原文';
    var html = '<div class="db-sheet-head"><div class="db-sheet-badges">' +
      '<span class="db-badge">' + esc(d.type) + '</span>' +
      (d.part ? '<span class="db-badge">' + esc(partName(d.part)) + '</span>' : '') +
      '<span class="db-sheet-chars">' + fmtChars(d.chars) + '</span>' +
      '</div><button class="db-sheet-close" title="关闭">✕ 关闭</button></div>';
    html += '<h2 class="db-sheet-title">' + esc(d.title) + '</h2>';
    html += '<div class="db-doc-path">来源：' + esc(d.path || '') +
      (d.note ? ' · <em>' + esc(d.note) + '</em>' : '') + '</div>';
    html += '<div class="db-sheet-actions"><button class="tool" id="dbCopyDoc">复制全文</button></div>';
    var paginate = isRaw && d.content && d.content.length > 60000;
    if (paginate) {
      var chunks = chunkText(d.content, 9000);
      S.reader = {
        docId: d.id, chunks: chunks, query: query || '',
        page: offset ? findChunkIndex(chunks, offset) : 0
      };
      html += '<div class="db-reader-nav"><button class="mini" id="dbPrevChunk">上一段</button>' +
        '<span id="dbChunkInfo" class="db-chunk-info"></span>' +
        '<button class="mini" id="dbNextChunk">下一段</button></div>' +
        '<div id="dbDocBody" class="db-doc-body raw"></div>';
    } else {
      S.reader = null;
      html += '<div id="dbDocBody" class="db-doc-body">' +
        (isRaw ? '<pre class="db-raw">' + esc(d.content || '（无文字）') + '</pre>'
          : '<div class="db-md">' + mdToHtml(d.content) + '</div>') + '</div>';
    }
    html += '<div class="db-api-hint">可调用：<code>KnowledgeDB.getDoc("' + esc(d.id) + '")</code></div>';
    showOverlay(html);
    var btn = $('dbCopyDoc');
    if (btn) btn.onclick = function () { copyText(d.content || '', '已复制《' + d.title + '》全文'); };
    if (paginate) {
      renderReaderPage();
      var pv = $('dbPrevChunk'), nx = $('dbNextChunk');
      if (pv) pv.onclick = function () { if (S.reader && S.reader.page > 0) { S.reader.page--; renderReaderPage(); } };
      if (nx) nx.onclick = function () {
        if (S.reader && S.reader.page < S.reader.chunks.length - 1) { S.reader.page++; renderReaderPage(); }
      };
    }
  }
  function openTerm(group, term, def) {
    showOverlay('<div class="db-sheet-head"><div class="db-sheet-badges">' +
      '<span class="db-badge">术语 · ' + esc(group) + '</span></div>' +
      '<button class="db-sheet-close">✕ 关闭</button></div>' +
      '<h2 class="db-sheet-title">' + esc(term) + '</h2>' +
      '<div class="db-md">' + mdToHtml(def) + '</div>');
  }

  // ---------- events / API ----------
  function bindUi() {
    var query = $('dbQuery');
    var timer = null;
    if (query) {
      query.addEventListener('input', function () {
        clearTimeout(timer);
        timer = setTimeout(doSearch, 180);
      });
      query.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { clearTimeout(timer); doSearch(); }
      });
    }
    var searchBtn = $('dbSearch');
    if (searchBtn) searchBtn.addEventListener('click', function () {
      clearTimeout(timer);
      doSearch();
      if (query) query.focus();
    });
    var clr = $('dbClear');
    if (clr) clr.addEventListener('click', function () {
      clearTimeout(timer);
      if (query) query.value = '';
      S.query = '';
      doSearch();
    });
    var typeSeg = $('dbType');
    if (typeSeg) typeSeg.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-t]');
      if (!b) return;
      S.type = b.getAttribute('data-t');
      Array.prototype.forEach.call(typeSeg.querySelectorAll('button'), function (x) {
        x.classList.toggle('on', x === b);
      });
      if (S.query) renderResults();
      if (!S.query && (S.view === 'outline' || S.view === 'docs')) renderView();
    });
    var partSel = $('dbPart');
    if (partSel) partSel.addEventListener('change', function () {
      S.part = parseInt(this.value, 10) || 0;
      if (S.ready) { renderView(); renderResults(); }
    });
    var viewSeg = $('dbView');
    if (viewSeg) viewSeg.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-v]');
      if (!b) return;
      S.view = b.getAttribute('data-v');
      renderView();
    });
    var outline = $('dbOutline');
    if (outline) outline.addEventListener('click', function (e) {
      var b = e.target.closest('.db-item-row');
      if (b) openItem(b.getAttribute('data-item'));
    });
    var docsEl = $('dbDocs');
    if (docsEl) docsEl.addEventListener('click', function (e) {
      var b = e.target.closest('.db-doc-row');
      if (b) openDoc(b.getAttribute('data-doc'));
    });
    var results = $('dbResults');
    if (results) results.addEventListener('click', function (e) {
      var cardEl = e.target.closest('.db-res');
      if (!cardEl) return;
      var r = S.results[parseInt(cardEl.getAttribute('data-idx'), 10)];
      if (!r) return;
      if (r.kind === 'item') openItem(r.itemId);
      else if (r.kind === 'doc') openDoc(r.docId, r.offset, S.query);
      else if (r.kind === 'term') openTerm(r.group, r.title, r.def);
    });
    var api = $('dbApi');
    if (api) api.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-api]');
      if (!b) return;
      var out = $('dbApiOut');
      var run = function () {
        var v;
        if (b.getAttribute('data-api') === 'stats') v = window.KnowledgeDB.stats();
        else if (b.getAttribute('data-api') === 'item') v = window.KnowledgeDB.getItem('05-1');
        else if (b.getAttribute('data-api') === 'search') v = window.KnowledgeDB.search('飞限', { part: 5 }).slice(0, 4);
        else if (b.getAttribute('data-api') === 'outline') v = window.KnowledgeDB.outline().map(function (p) {
          return { part: p.id, name: p.name, items: p.items.map(function (it) { return it.id + ' ' + it.title; }) };
        });
        if (out) out.textContent = JSON.stringify(v, null, 1).slice(0, 6000);
      };
      if (!S.ready) ensureLoaded().then(function () { renderStats(); renderPartOptions(); renderView(); run(); })
        .catch(function (err) { if (out) out.textContent = '加载失败：' + err.message; });
      else run();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeOverlay();
    });
  }

  // Public API (可调用)
  window.KnowledgeDB = {
    get loaded() { return S.ready; },
    load: function () { return ensureLoaded().then(function () { return true; }); },
    stats: function () {
      if (!S.ready) return null;
      return {
        parts: S.parts.length, items: S.itemList.length, docs: S.docs.length,
        chars: S.db.meta.chars, status: S.itemList.reduce(function (a, it) {
          a[it.status] = (a[it.status] || 0) + 1; return a;
        }, {})
      };
    },
    outline: function () {
      if (!S.ready) return null;
      return S.parts.map(function (p) {
        return {
          id: p.id, no: p.no, name: p.name, subtitle: p.subtitle,
          sourceLine: p.sourceLine || '',
          items: p.items.map(function (it) {
            return { id: it.id, seq: it.seq, title: it.title, status: it.status,
              coverageTitle: it.coverageTitle || '', evidence: it.evidence || '' };
          })
        };
      });
    },
    getPart: function (id) {
      if (!S.ready) return null;
      var p = null;
      for (var i = 0; i < S.parts.length; i++) if (S.parts[i].id === Number(id)) p = S.parts[i];
      return p || null;
    },
    getItem: function (id) {
      if (!S.ready) return null;
      var it = S.items[id];
      if (!it) return null;
      var d = it.detail || {};
      var notes = S.docs.filter(function (x) {
        return x.type === '学习笔记' && (x.part === it.part || (x.itemLinks || []).indexOf(it.id) >= 0);
      }).map(function (x) { return { id: x.id, title: x.title, path: x.path }; });
      var raws = S.docs.filter(function (x) { return x.part === it.part && x.type === '原文'; })
        .map(function (x) { return { id: x.id, title: x.title, path: x.path, chars: x.chars, note: x.note || '' }; });
      return {
        id: it.id, part: it.part, seq: it.seq, title: it.title, status: it.status,
        coverageTitle: it.coverageTitle, evidence: it.evidence,
        detail: {
          heading: d.heading || '', intro: d.intro || '', docId: d.docId || '',
          subs: (d.subs || []).map(function (s) { return { heading: s.heading, text: s.text }; })
        },
        notes: notes, rawDocs: raws
      };
    },
    getDoc: function (id) {
      if (!S.ready) return null;
      var d = S.docsById[id];
      if (!d) return null;
      return { id: d.id, type: d.type, part: d.part, title: d.title, path: d.path,
        chars: d.chars, note: d.note || '', content: d.content };
    },
    docs: function (filter) {
      if (!S.ready) return [];
      filter = filter || {};
      return S.docs.filter(function (d) {
        if (filter.type && d.type !== filter.type) return false;
        if (filter.part && d.part !== filter.part) return false;
        return true;
      }).map(function (d) {
        return { id: d.id, type: d.type, part: d.part, title: d.title, path: d.path, chars: d.chars };
      });
    },
    search: function (q, opts) { return searchAll(q, opts || {}); },
    glossary: function (q) {
      if (!S.ready) return [];
      var terms = termsOf(q);
      var out = [];
      (S.db.glossary || []).forEach(function (g) {
        (g.terms || []).forEach(function (t) {
          var hay = (t.term + ' ' + t.def).toLowerCase();
          var ok = !terms.length || terms.every(function (x) { return hay.indexOf(x) >= 0; });
          if (ok) out.push({ group: g.group, term: t.term, def: t.def });
        });
      });
      return out;
    }
  };

  window.MoiraDB = {
    onOpen: function () {
      var status = $('dbStatus');
      if (S.ready) { renderStats(); renderPartOptions(); renderView(); if (S.query) renderResults(); return; }
      if (status) status.textContent = '正在加载离线知识库（约 3 MB）…';
      ensureLoaded().then(function () {
        if (status) status.textContent = '';
        renderStats(); renderPartOptions(); renderView();
        if (S.query) renderResults();
      }).catch(function (e) {
        if (status) status.textContent = '知识库加载失败：' + e.message;
      });
    },
    openItem: function (id) {
      return ensureLoaded().then(function () { openItem(id); return true; });
    },
    openDoc: function (id, offset, query) {
      return ensureLoaded().then(function () { openDoc(id, offset, query); return true; });
    }
  };

  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', bindUi);
  else bindUi();
})();
