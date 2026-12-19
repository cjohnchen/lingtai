/* 星海琼林 · Windows 桌面版浏览器适配
 * 1) 浏览器回退的 fetch 直连 DeepSeek 会被 CORS 阻断，改写为本地 /api/deepseek 流式代理；
 * 2) Moira 传统盘 SVG 依赖 jFreeSVG/AWT，与 APK 版一致不提供，点击时给出提示。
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
