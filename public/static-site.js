/*
 * Helper for the static (non-WordPress) version of this site.
 *
 * The pages were exported from WordPress and their scripts still expect a
 * WordPress server. This file answers those background calls in the browser:
 *   - enquiry forms are sent to /api/form
 *   - other WordPress calls (view counters, cart refreshes) get an empty reply
 *   - shop buttons explain that online ordering is not available
 *   - the blog search box searches a prebuilt index of the site's pages
 */
(function (window, document) {
  'use strict';

  var $ = window.jQuery;
  var loadedAt = Date.now();
  var FORM_ENDPOINT = '/api/form';
  var CONTACT = 'Please call +61 452 284 141 or email support@wellcarepodiatry.com.au.';

  function isBackendUrl(url) {
    return /\/wp-admin\/admin-ajax\.php|[?&]wc-ajax=|\/wp-json\/|\/wp-comments-post\.php|\/xmlrpc\.php/.test(String(url || ''));
  }

  function actionOf(options) {
    var m = /[?&](?:action|wc-ajax)=([^&#]+)/.exec(String(options.url || ''));
    if (m) return decodeURIComponent(m[1]);
    var data = options.data;
    if (typeof data === 'string') {
      m = /(?:^|&)action=([^&]*)/.exec(data);
      return m ? decodeURIComponent(m[1].replace(/\+/g, ' ')) : '';
    }
    if (window.FormData && data instanceof window.FormData) return String(data.get('action') || '');
    if (data && typeof data === 'object') return String(data.action || '');
    return '';
  }

  function stubFor(action, url) {
    if (action === 'forminator_get_nonce') return '{"success":true,"data":"static"}';
    if (/[?&]wc-ajax=/.test(url)) return '{"fragments":{},"cart_hash":""}';
    if (/\/wp-json\//.test(url)) return '{}';
    return '{"success":false,"data":{}}';
  }

  if ($ && $.ajaxPrefilter) {
    $.ajaxPrefilter(function (options) {
      if (!isBackendUrl(options.url)) return;
      var action = actionOf(options);
      if (action === 'forminator_submit_form_custom-forms') {
        var params = new window.URLSearchParams();
        var data = options.data;
        if (window.FormData && data instanceof window.FormData) {
          data.forEach(function (value, key) {
            if (typeof value === 'string') params.append(key, value);
          });
        } else if (typeof data === 'string') {
          params = new window.URLSearchParams(data);
        } else if (data && typeof data === 'object') {
          Object.keys(data).forEach(function (key) { params.append(key, data[key]); });
        }
        params.set('_t', String(Date.now() - loadedAt));
        options.url = FORM_ENDPOINT;
        options.type = options.method = 'POST';
        options.data = params.toString();
        options.processData = false;
        options.contentType = 'application/x-www-form-urlencoded; charset=UTF-8';
        options.dataType = 'json';
        options.dataTypes = ['json'];
        return;
      }
      options.staticSiteReply = stubFor(action, String(options.url));
    });

    $.ajaxTransport('+*', function (options) {
      if (typeof options.staticSiteReply !== 'string') return;
      var timer;
      return {
        send: function (headers, complete) {
          timer = window.setTimeout(function () {
            complete(200, 'OK', { text: options.staticSiteReply }, 'Content-Type: application/json');
          }, 0);
        },
        abort: function () { window.clearTimeout(timer); }
      };
    });
  }

  /* ---- small on-page notice ------------------------------------------------ */
  var noticeTimer;
  function notice(text) {
    var el = document.getElementById('static-site-notice');
    if (!el) {
      el = document.createElement('div');
      el.id = 'static-site-notice';
      el.setAttribute('role', 'status');
      el.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:100000;max-width:min(92vw,520px);' +
        'padding:14px 20px;border-radius:8px;background:#1d2733;color:#fff;font:15px/1.45 inherit;box-shadow:0 8px 30px rgba(0,0,0,.25);text-align:center';
      document.body.appendChild(el);
    }
    el.textContent = text;
    el.style.display = 'block';
    window.clearTimeout(noticeTimer);
    noticeTimer = window.setTimeout(function () { el.style.display = 'none'; }, 7000);
  }

  /* ---- shop: no online ordering -------------------------------------------- */
  var SHOP_MESSAGE = 'Online ordering is not available on this website. ' + CONTACT;
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest && e.target.closest('a.add_to_cart_button, a[href*="add-to-cart="], button.single_add_to_cart_button, button[name="add-to-cart"]');
    if (!t) return;
    e.preventDefault();
    e.stopPropagation();
    notice(SHOP_MESSAGE);
  }, true);

  /* ---- search --------------------------------------------------------------- */
  var indexPromise;
  function loadIndex() {
    if (!indexPromise) {
      indexPromise = window.fetch('/search-index.json').then(function (r) { return r.json(); });
    }
    return indexPromise;
  }

  function el(tag, css, text) {
    var n = document.createElement(tag);
    if (css) n.style.cssText = css;
    if (text) n.textContent = text;
    return n;
  }

  function showSearch(query) {
    var old = document.getElementById('static-site-search');
    if (old) old.remove();
    var back = el('div', 'position:fixed;inset:0;z-index:100001;background:rgba(15,23,32,.55);display:flex;align-items:flex-start;justify-content:center;padding:6vh 16px;overflow:auto');
    back.id = 'static-site-search';
    var panel = el('div', 'background:#fff;color:#1d2733;width:100%;max-width:640px;border-radius:10px;padding:24px 26px;box-shadow:0 20px 60px rgba(0,0,0,.3);font-size:16px;line-height:1.5');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-label', 'Search results');
    var close = el('button', 'float:right;border:0;background:none;font-size:26px;line-height:1;cursor:pointer;color:inherit;padding:0 4px', '×');
    close.type = 'button';
    close.setAttribute('aria-label', 'Close search results');
    var heading = el('h2', 'margin:0 0 14px;font-size:20px', 'Search results for “' + query + '”');
    var list = el('div', '', 'Searching…');
    panel.appendChild(close);
    panel.appendChild(heading);
    panel.appendChild(list);
    back.appendChild(panel);
    document.body.appendChild(back);
    function shut() {
      back.remove();
      document.removeEventListener('keydown', onKey);
    }
    function onKey(e) { if (e.key === 'Escape') shut(); }
    close.addEventListener('click', shut);
    back.addEventListener('click', function (e) { if (e.target === back) shut(); });
    document.addEventListener('keydown', onKey);
    close.focus();

    var terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    loadIndex().then(function (pages) {
      var hits = [];
      pages.forEach(function (p) {
        var title = p.t.toLowerCase();
        var text = p.x.toLowerCase();
        var score = 0;
        for (var i = 0; i < terms.length; i++) {
          var inTitle = title.indexOf(terms[i]) >= 0;
          if (!inTitle && text.indexOf(terms[i]) < 0) return;
          score += inTitle ? 5 : 1;
        }
        hits.push({ page: p, score: score });
      });
      hits.sort(function (a, b) { return b.score - a.score; });
      list.textContent = '';
      if (!hits.length) {
        list.textContent = 'Nothing matched your search.';
        return;
      }
      hits.slice(0, 20).forEach(function (h) {
        var item = el('div', 'padding:10px 0;border-top:1px solid #e6e9ed');
        var link = el('a', 'font-weight:600;color:inherit;text-decoration:underline', h.page.t || h.page.u);
        link.href = h.page.u;
        var at = Math.max(0, h.page.x.toLowerCase().indexOf(terms[0]) - 60);
        var excerpt = el('div', 'font-size:14px;color:#5b6672', (at > 0 ? '…' : '') + h.page.x.substr(at, 160) + '…');
        item.appendChild(link);
        item.appendChild(excerpt);
        list.appendChild(item);
      });
    }).catch(function () {
      list.textContent = 'Search is not available right now.';
    });
  }

  document.addEventListener('submit', function (e) {
    var form = e.target;
    if (!form || !form.matches) return;
    if (form.matches('form.cart, form.woocommerce-cart-form, form.checkout')) {
      e.preventDefault();
      e.stopPropagation();
      notice(SHOP_MESSAGE);
      return;
    }
    var box = form.querySelector('input[name="s"]');
    if (box && (form.getAttribute('method') || 'get').toLowerCase() === 'get') {
      e.preventDefault();
      e.stopPropagation();
      var q = box.value.trim();
      if (q) showSearch(q);
    }
  }, true);

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  ready(function () {
    // A field visitors never see. Automated form fillers complete it, which lets the server discard them.
    var forms = document.querySelectorAll('form.forminator-custom-form');
    for (var i = 0; i < forms.length; i++) {
      var trap = document.createElement('input');
      trap.type = 'text';
      trap.name = 'company_website';
      trap.tabIndex = -1;
      trap.autocomplete = 'off';
      trap.setAttribute('aria-hidden', 'true');
      trap.style.cssText = 'position:absolute!important;left:-9999px!important;width:1px;height:1px;opacity:0';
      forms[i].appendChild(trap);
    }
    // Old search links (/?s=term) still show results.
    var m = /[?&]s=([^&#]+)/.exec(window.location.search);
    if (m) {
      var q = decodeURIComponent(m[1].replace(/\+/g, ' ')).trim();
      if (q) showSearch(q);
    }
  });
})(window, document);
