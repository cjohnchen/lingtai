/* 星海琼林 · Windows 桌面版 WebView 适配
 * 1) 内嵌 WebView2 的 fetch 直连 DeepSeek 会被 CORS 阻断，改写为本地 /api/deepseek 流式代理；
 * 2) Blob 导出转为 POST /api/save，由本地服务直接保存到 下载\XinghaiQionglin 并返回路径；
 * 3) Moira 传统盘 SVG 依赖 jFreeSVG/AWT，与 APK 版一致不提供，点击时给出提示。
 */
(function () {
  'use strict';
  if (window.AndroidMoira) return;

  var origFetch = window.fetch;
  if (typeof origFetch === 'function') {
    window.fetch = function (input, init) {
      var url = '';
      try {
        url = typeof input === 'string' ? input : (input && input.url) || '';
      } catch (e) { }
      if (/^https:\/\//i.test(url)) {
        var clean = url.split('#')[0];
        var qi = clean.indexOf('?');
        var path = qi >= 0 ? clean.slice(0, qi) : clean;
        if (/\/chat\/completions\/?$/i.test(path)) {
          var opts = init || {};
          var headers = {};
          var h = opts.headers || {};
          try {
            if (typeof Headers !== 'undefined' && h instanceof Headers) {
              h.forEach(function (v, k) { headers[k] = v; });
            } else if (Object.prototype.toString.call(h) === '[object Array]') {
              h.forEach(function (p) { headers[p[0]] = p[1]; });
            } else {
              for (var k in h) {
                if (Object.prototype.hasOwnProperty.call(h, k)) headers[k] = h[k];
              }
            }
          } catch (e) { }
          headers['X-Xinghai-Request'] = 'desktop';
          var next = { method: opts.method || 'POST', headers: headers };
          if (opts.body !== undefined) next.body = opts.body;
          if (opts.signal) next.signal = opts.signal;
          if (opts.credentials) next.credentials = opts.credentials;
          return origFetch.call(window,
            '/api/deepseek?url=' + encodeURIComponent(url), next);
        }
      }
      return origFetch.apply(this, arguments);
    };
  }

  // Blob 导出 -> 本地保存接口
  var blobByUrl = {};
  var origCreateObjectURL = window.URL && URL.createObjectURL;
  if (typeof origCreateObjectURL === 'function') {
    URL.createObjectURL = function (blob) {
      var url = origCreateObjectURL.call(URL, blob);
      try { blobByUrl[url] = blob; } catch (e) { }
      return url;
    };
  }

  function readBlobText(blob, cb) {
    if (blob && typeof blob.text === 'function') {
      blob.text().then(function (t) { cb(null, t); }, function (e) { cb(e); });
      return;
    }
    try {
      var fr = new FileReader();
      fr.onload = function () { cb(null, String(fr.result || '')); };
      fr.onerror = function () { cb(fr.error || new Error('读取失败')); };
      fr.readAsText(blob);
    } catch (e) { cb(e); }
  }

  function showSaveResult(ok, saved, err) {
    var hint = document.getElementById('castHint');
    if (hint && /已导出/.test(hint.textContent || '')) {
      if (ok) {
        hint.textContent = hint.textContent.replace(/（已保存.*）$/, '') +
          '（已保存：' + saved + '）';
        hint.className = 'ctrl-msg ok';
      } else {
        hint.textContent = '导出失败：' + err;
        hint.className = 'ctrl-msg';
      }
    }
    var st = document.getElementById('aiStatus');
    if (st && /已导出/.test(st.textContent || '')) {
      if (ok) {
        st.textContent = '已导出 TXT：' + saved;
        st.className = 'ai-status ok';
      } else {
        st.textContent = '导出失败：' + err;
        st.className = 'ai-status err';
      }
    }
  }

  function findDownloadAnchor(target) {
    var a = target;
    while (a && a !== document) {
      if (a.tagName === 'A' && a.hasAttribute && a.hasAttribute('download'))
        return a;
      a = a.parentNode;
    }
    return null;
  }

  document.addEventListener('click', function (ev) {
    var a = findDownloadAnchor(ev.target);
    if (!a) return;
    var href = a.getAttribute('href') || '';
    var blob = blobByUrl[href];
    if (!blob) return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    var name = a.getAttribute('download') || 'xinghai-export.txt';
    var mime = blob.type || 'application/octet-stream';
    readBlobText(blob, function (err, text) {
      if (err) {
        showSaveResult(false, '', (err && err.message) || String(err));
        return;
      }
      fetch('/api/save?name=' + encodeURIComponent(name) +
        '&mime=' + encodeURIComponent(mime), {
        method: 'POST',
        headers: {
          'X-Xinghai-Request': 'desktop',
          'Content-Type': 'text/plain;charset=UTF-8'
        },
        body: text == null ? '' : String(text)
      }).then(function (r) { return r.json(); }).then(function (res) {
        if (!res || !res.ok) throw new Error((res && res.error) || '保存失败');
        showSaveResult(true, res.saved || res.name || name, '');
      }).catch(function (e) {
        showSaveResult(false, '', (e && e.message) || String(e));
      });
    });
  }, true);

  function isMoiraSvgButton(target) {
    var t = target;
    while (t && t !== document) {
      if (t.id === 'btnMoiraSvg') return true;
      t = t.parentNode;
    }
    return false;
  }
  document.addEventListener('click', function (ev) {
    if (!isMoiraSvgButton(ev.target)) return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    var hint = document.getElementById('castHint');
    if (hint) {
      hint.textContent = 'Windows 版暂不支持 Moira 传统盘 SVG，请使用「盘面 SVG」或「JSON」导出';
      hint.className = 'ctrl-msg';
    }
  }, true);
})();
