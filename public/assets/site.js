/*
 * Helper for the static (non-WordPress) version of this site.
 *
 * The pages were exported from WordPress and their scripts still expect a
 * WordPress server. This file answers those background calls in the browser:
 *   - enquiry forms are sent to /api/form
 *   - other WordPress calls get an empty reply
 * It also loads Google Analytics once the visitor starts using the page (or a few
 * seconds after it has loaded), records a successful enquiry there, and keeps the
 * question-and-answer rows accessible.
 */
(function (window, document) {
  'use strict';

  var $ = window.jQuery;
  var loadedAt = Date.now();
  var FORM_ENDPOINT = '/api/form';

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
    if (/\/wp-json\//.test(url)) return '{}';
    return '{"success":false,"data":{}}';
  }

  function track(name, params) {
    if (typeof window.gtag === 'function') window.gtag('event', name, params || {});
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
        var formId = params.get('form_id') || '';
        var userSuccess = options.success;
        options.success = function (reply) {
          if (reply && reply.success) track('generate_lead', { form_id: formId });
          if (typeof userSuccess === 'function') return userSuccess.apply(this, arguments);
        };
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

  /* ---- Google Analytics: load when the visitor starts using the page, or a few
     seconds after it has finished loading, whichever comes first ------------ */
  var tagId = document.documentElement.getAttribute('data-gtag');
  var tagLoaded = false;
  function loadTag() {
    if (tagLoaded || !tagId) return;
    tagLoaded = true;
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(tagId);
    document.head.appendChild(s);
  }
  function scheduleTag() {
    window.setTimeout(function () {
      if (window.requestIdleCallback) window.requestIdleCallback(loadTag, { timeout: 2000 });
      else loadTag();
    }, 3500);
  }
  if (tagId) {
    if (document.readyState === 'complete') scheduleTag();
    else window.addEventListener('load', scheduleTag);
    ['pointerdown', 'keydown', 'touchstart', 'scroll', 'wheel', 'mousemove'].forEach(function (type) {
      window.addEventListener(type, loadTag, { once: true, passive: true });
    });
  }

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
    // Questions and answers: the question's link is the button. The theme script records the
    // open/closed state on the heading as if it were a tab; move that state onto the button.
    var rows = document.querySelectorAll('.elementor-widget-cmsmasters-toggles__title');
    var stray = ['role', 'tabindex', 'aria-selected', 'aria-expanded', 'aria-controls'];
    function syncRow(row) {
      var btn = row.querySelector('.elementor-widget-cmsmasters-toggles__title-link');
      if (!btn) return;
      var open = row.classList.contains('active-toggle') ? 'true' : 'false';
      if (btn.getAttribute('aria-expanded') !== open) btn.setAttribute('aria-expanded', open);
      for (var k = 0; k < stray.length; k++) {
        if (row.hasAttribute(stray[k])) row.removeAttribute(stray[k]);
      }
    }
    if (rows.length && window.MutationObserver) {
      var watcher = new window.MutationObserver(function (changes) {
        for (var c = 0; c < changes.length; c++) syncRow(changes[c].target);
      });
      for (var r = 0; r < rows.length; r++) {
        syncRow(rows[r]);
        watcher.observe(rows[r], { attributes: true, attributeFilter: ['class'].concat(stray) });
        var link = rows[r].querySelector('.elementor-widget-cmsmasters-toggles__title-link');
        if (link) {
          link.addEventListener('keydown', function (e) {
            if (e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); this.click(); }
          });
        }
      }
    }
    // Service and team cards: a click anywhere on the card follows the card's own link.
    var cards = document.querySelectorAll('.wcp-click');
    for (var n = 0; n < cards.length; n++) {
      cards[n].addEventListener('click', function (e) {
        if (e.defaultPrevented || e.button !== 0 || e.target.closest('a, button, input, select, textarea')) return;
        if (window.getSelection && String(window.getSelection())) return;
        var go = this.querySelector('a[href^="/"]');
        if (!go) return;
        if (e.metaKey || e.ctrlKey) window.open(go.href, '_blank', 'noopener');
        else window.location.href = go.href;
      });
    }
    // The floating "back to top" button fades out while the footer is on screen.
    var foot = document.querySelector('.wcp-footer');
    if (foot && window.IntersectionObserver) {
      new window.IntersectionObserver(function (entries) {
        document.documentElement.classList.toggle('wcp-at-footer', entries[0].isIntersecting);
      }, { rootMargin: '0px 0px -80px 0px' }).observe(foot);
    }
    // Contact page map: pointing at (or tapping) a suburb in the list or on the map highlights it in both.
    var areas = document.querySelector('.wcp-areas');
    if (areas) {
      var showSuburb = function (id) {
        var marked = areas.querySelectorAll('[data-s]');
        for (var k = 0; k < marked.length; k++) marked[k].classList.toggle('is-on', id !== null && marked[k].getAttribute('data-s') === id);
        areas.classList.toggle('has-on', id !== null);
      };
      // a suburb's own page keeps that suburb highlighted when nothing else is pointed at
      var homeSuburb = areas.getAttribute('data-home');
      var pickSuburb = function (e) {
        var hit = e.target && e.target.closest ? e.target.closest('[data-s]') : null;
        if (hit) showSuburb(hit.getAttribute('data-s'));
        else if (e.type === 'click') showSuburb(homeSuburb);
      };
      areas.addEventListener('pointerover', pickSuburb);
      areas.addEventListener('click', pickSuburb);
      areas.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') showSuburb(homeSuburb); });
    }
    // the header gets a soft shadow once the page has been scrolled
    var root = document.documentElement, ticking = false;
    var markScrolled = function () { ticking = false; root.classList.toggle('wcp-scrolled', window.pageYOffset > 8); };
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; window.requestAnimationFrame(markScrolled); } }, { passive: true });
    markScrolled();
    // blocks below the first screen rise into view the first time they are reached (not when the visitor prefers less motion)
    var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (window.IntersectionObserver && !calm) {
      var blocks = document.querySelectorAll('.elementor-widget-cmsmasters-featured-box, .elementor-element-605d2ba section.e-con, .cmsmasters-blog__post, .wcp-svc-cta, .wcp-steps__item, .wcp-acard, .wcp-afaq__list, .wcp-facts li, .wcp-map, .wcp-areas__card, .wcp-areas__other, .wcp-contact__info, .wcp-contact__card, .elementor-widget-cmsmasters-toggles__list, .elementor-element-99bd393 > .e-con, .elementor-element-11269ae .e-con.e-child, .elementor-element-9d75383 .e-con.e-child');
      var fold = window.innerHeight * 0.92, waiting = [];
      for (var q = 0; q < blocks.length; q++) {
        if (blocks[q].closest('.swiper, .swiper-container, .wcp-rv')) continue;
        if (blocks[q].getBoundingClientRect().top > fold) waiting.push(blocks[q]);
      }
      for (q = 0; q < waiting.length; q++) waiting[q].classList.add('wcp-rv');
      if (waiting.length) {
        var seen = new window.IntersectionObserver(function (entries) {
          var order = 0;
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            var el = entry.target, delay = order++ * 80;
            seen.unobserve(el);
            el.style.setProperty('--wcp-rv-d', delay + 'ms');
            el.classList.add('wcp-rv-in');
            window.setTimeout(function () { el.classList.remove('wcp-rv', 'wcp-rv-in'); el.style.removeProperty('--wcp-rv-d'); }, 900 + delay);
          });
        }, { rootMargin: '0px 0px -6% 0px', threshold: 0.04 });
        for (q = 0; q < waiting.length; q++) seen.observe(waiting[q]);
      }
    }
    var years = document.querySelectorAll('.wcp-year');
    for (var y = 0; y < years.length; y++) years[y].textContent = String(new Date().getFullYear());
  });
})(window, document);
