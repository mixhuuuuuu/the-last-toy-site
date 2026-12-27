/* ==========================================================================
   THE LAST TOY — site behaviour (no dependencies)
   - fills release details from assets/js/release.js + release_manifest.json
   - scroll-reveal via IntersectionObserver (respects prefers-reduced-motion)
   - accessible screenshot lightbox (Esc / arrow keys / focus trap / focus return)
   ========================================================================== */
(function () {
  'use strict';

  window.__tltReady = true;

  /* ---------------------------------------------------------------------- */
  /* Release details                                                         */
  /* ---------------------------------------------------------------------- */
  var FALLBACK_RELEASE = {
    version: '1.0.0',
    build_date: '2026-12-27',
    os: 'Windows 10 / 11',
    architecture: 'x86_64',
    engine: 'Godot 4.8',
    package_file: 'THE_LAST_TOY_Windows.zip',
    package_size_bytes: 0,
    package_size_human: '0.0 MB',
    package_sha256: '',
    exe_size_human: '0.0 MB',
    exe_sha256: '',
    download_url: 'downloads/THE_LAST_TOY_Windows.zip'
  };

  function humanSize(bytes) {
    var n = Number(bytes) || 0;
    if (n >= 1e9) { return (n / 1e9).toFixed(2) + ' GB'; }
    if (n >= 1e6) { return (n / 1e6).toFixed(1) + ' MB'; }
    if (n >= 1e3) { return (n / 1e3).toFixed(1) + ' KB'; }
    return n + ' bytes';
  }

  function applyRelease(raw) {
    var data = {};
    var key;
    for (key in FALLBACK_RELEASE) {
      if (Object.prototype.hasOwnProperty.call(FALLBACK_RELEASE, key)) {
        data[key] = FALLBACK_RELEASE[key];
      }
    }
    if (raw && typeof raw === 'object') {
      for (key in raw) {
        if (Object.prototype.hasOwnProperty.call(raw, key) && raw[key] !== undefined && raw[key] !== null) {
          data[key] = raw[key];
        }
      }
    }
    if (raw && raw.package_size_bytes && (!raw.package_size_human)) {
      data.package_size_human = humanSize(raw.package_size_bytes);
    }
    if (raw && raw.exe_size_bytes && (!raw.exe_size_human)) {
      data.exe_size_human = humanSize(raw.exe_size_bytes);
    }
    data.platform_os_arch = String(data.os) + ' \u00b7 ' + String(data.architecture);
    data.download_url = String(data.download_url || ('downloads/' + data.package_file));

    var nodes = document.querySelectorAll('[data-release]');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var field = el.getAttribute('data-release');
      if (field && Object.prototype.hasOwnProperty.call(data, field) && data[field] !== '' && data[field] !== null) {
        el.textContent = String(data[field]);
        if (el.tagName === 'TIME' && field === 'build_date') {
          el.setAttribute('datetime', String(data[field]));
        }
      }
    }
    var links = document.querySelectorAll('a[data-release-link]');
    for (var j = 0; j < links.length; j++) {
      links[j].setAttribute('href', data.download_url);
    }
  }

  applyRelease(window.THE_LAST_TOY_RELEASE);

  /* When served over HTTP(S), refresh from release_manifest.json so the manifest
     is the single source of truth. Skipped on file:// where fetch is blocked. */
  if (window.fetch && (location.protocol === 'http:' || location.protocol === 'https:')) {
    window.fetch('release_manifest.json', { cache: 'no-cache' })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (json) { if (json) { applyRelease(json); } })
      .catch(function () { /* static fallback already applied */ });
  }

  /* ---------------------------------------------------------------------- */
  /* Scroll reveal                                                           */
  /* ---------------------------------------------------------------------- */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
  var reduceMotion = false;
  try {
    reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch (err) { reduceMotion = false; }

  if (!revealEls.length) {
    /* nothing to reveal */
  } else if (reduceMotion || !('IntersectionObserver' in window)) {
    for (var r = 0; r < revealEls.length; r++) { revealEls[r].classList.add('is-visible'); }
  } else {
    var observer = new IntersectionObserver(function (entries) {
      for (var e = 0; e < entries.length; e++) {
        if (entries[e].isIntersecting) {
          entries[e].target.classList.add('is-visible');
          observer.unobserve(entries[e].target);
        }
      }
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    for (var k = 0; k < revealEls.length; k++) { observer.observe(revealEls[k]); }
  }

  /* ---------------------------------------------------------------------- */
  /* Lightbox                                                                */
  /* ---------------------------------------------------------------------- */
  (function initLightbox() {
    var box = document.getElementById('lightbox');
    var img = document.getElementById('lightbox-img');
    var caption = document.getElementById('lightbox-caption');
    var count = document.getElementById('lightbox-count');
    var closeBtn = box ? box.querySelector('.lightbox__close') : null;
    var prevBtn = box ? box.querySelector('[data-lightbox-prev]') : null;
    var nextBtn = box ? box.querySelector('[data-lightbox-next]') : null;
    var triggers = Array.prototype.slice.call(document.querySelectorAll('[data-lightbox]'));
    if (!box || !img || !caption || !count || !closeBtn || !prevBtn || !nextBtn || !triggers.length) {
      return;
    }

    var current = -1;
    var lastFocus = null;
    var preloaded = {};

    function preload(index) {
      var t = triggers[(index + triggers.length) % triggers.length];
      var src = t.getAttribute('href');
      if (!src || preloaded[src]) { return; }
      preloaded[src] = true;
      var probe = new Image();
      probe.src = src;
    }

    function render() {
      var t = triggers[current];
      var thumb = t.querySelector('img');
      img.alt = thumb && thumb.alt ? thumb.alt : '';
      img.src = t.getAttribute('href');
      caption.innerHTML = t.getAttribute('data-caption') || '';
      count.textContent = (current + 1) + ' / ' + triggers.length;
      preload(current + 1);
      preload(current - 1);
    }

    function open(index) {
      current = index;
      lastFocus = document.activeElement;
      render();
      box.hidden = false;
      document.documentElement.classList.add('lightbox-open');
      closeBtn.focus();
    }

    function close() {
      if (box.hidden) { return; }
      box.hidden = true;
      document.documentElement.classList.remove('lightbox-open');
      img.removeAttribute('src');
      img.alt = '';
      current = -1;
      if (lastFocus && typeof lastFocus.focus === 'function') {
        lastFocus.focus();
      }
      lastFocus = null;
    }

    function step(delta) {
      if (current < 0) { return; }
      current = (current + delta + triggers.length) % triggers.length;
      render();
    }

    for (var i = 0; i < triggers.length; i++) {
      (function (index) {
        triggers[index].addEventListener('click', function (event) {
          if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
            return;
          }
          event.preventDefault();
          open(index);
        });
      })(i);
    }

    var closers = box.querySelectorAll('[data-lightbox-close]');
    for (var c = 0; c < closers.length; c++) {
      closers[c].addEventListener('click', function (event) {
        event.preventDefault();
        close();
      });
    }
    prevBtn.addEventListener('click', function () { step(-1); });
    nextBtn.addEventListener('click', function () { step(1); });

    document.addEventListener('keydown', function (event) {
      if (box.hidden) { return; }
      var key = event.key;
      if (key === 'Escape' || key === 'Esc') {
        event.preventDefault();
        close();
      } else if (key === 'ArrowLeft') {
        event.preventDefault();
        step(-1);
      } else if (key === 'ArrowRight') {
        event.preventDefault();
        step(1);
      } else if (key === 'Tab') {
        var focusables = [closeBtn, prevBtn, nextBtn];
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        var active = document.activeElement;
        if (event.shiftKey) {
          if (active === first || focusables.indexOf(active) === -1) {
            event.preventDefault();
            last.focus();
          }
        } else if (active === last || focusables.indexOf(active) === -1) {
          event.preventDefault();
          first.focus();
        }
      }
    });

    /* Simple swipe support on touch screens. */
    var startX = null;
    var startY = null;
    img.addEventListener('touchstart', function (event) {
      if (event.touches.length !== 1) { return; }
      startX = event.touches[0].clientX;
      startY = event.touches[0].clientY;
    }, { passive: true });
    img.addEventListener('touchend', function (event) {
      if (startX === null || !event.changedTouches.length) { return; }
      var dx = event.changedTouches[0].clientX - startX;
      var dy = event.changedTouches[0].clientY - startY;
      startX = null;
      startY = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        step(dx < 0 ? 1 : -1);
      }
    }, { passive: true });
  })();
})();
