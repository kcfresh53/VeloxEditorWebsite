/* Velox Editor website: behaviour shared by every page. Loaded with `defer`. */
(function () {
  'use strict';

  // Mobile navigation toggle.
  var nav = document.querySelector('.nav');
  var toggle = document.querySelector('.nav-toggle');
  if (nav && toggle) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('.nav-links a')) {
        nav.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // Copy buttons on code blocks.
  document.querySelectorAll('.copy-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var pre = btn.closest('.codeblock').querySelector('pre');
      var label = btn.querySelector('span');
      function flash(text, ok) {
        label.textContent = text;
        btn.classList.toggle('done', ok);
        setTimeout(function () { label.textContent = 'Copy'; btn.classList.remove('done'); }, 1600);
      }
      if (!navigator.clipboard) { flash('Select & copy', false); return; }
      navigator.clipboard.writeText(pre.innerText.replace(/\n$/, '')).then(
        function () { flash('Copied', true); },
        function () { flash('Copy failed', false); }
      );
    });
  });

  // Tabs (installation instructions per OS). Picks the visitor's OS by default.
  document.querySelectorAll('.tabs').forEach(function (tabs) {
    var buttons = [].slice.call(tabs.querySelectorAll('[role="tab"]'));
    function select(btn, focus) {
      buttons.forEach(function (b) {
        var on = b === btn;
        b.setAttribute('aria-selected', on ? 'true' : 'false');
        b.tabIndex = on ? 0 : -1;
        document.getElementById(b.getAttribute('aria-controls')).hidden = !on;
      });
      if (focus) btn.focus();
    }
    buttons.forEach(function (b, i) {
      b.addEventListener('click', function () { select(b); });
      b.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (d) { e.preventDefault(); select(buttons[(i + d + buttons.length) % buttons.length], true); }
      });
    });
    var ua = navigator.userAgent;
    var os = /Windows/i.test(ua) ? 'windows' : /Linux/i.test(ua) && !/Android/i.test(ua) ? 'linux' : 'macos';
    var preferred = tabs.querySelector('[data-os="' + os + '"]');
    if (preferred) select(preferred);
  });

  // Table of contents: highlight the section being read. The handler only
  // reads layout, at most once per animation frame, while the page scrolls.
  var tocLinks = [].slice.call(document.querySelectorAll('.toc a[href^="#"]'));
  if (tocLinks.length) {
    var targets = tocLinks.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
    var ticking = false;
    var update = function () {
      ticking = false;
      var doc = document.documentElement;
      var atBottom = window.innerHeight + window.scrollY >= doc.scrollHeight - 4;
      // The TOC isn't always in document order, so pick by position: the
      // section whose top is closest above the reading line wins. At the very
      // bottom, the last section on screen wins even if it can't reach the line.
      var line = atBottom ? window.innerHeight - 40 : 120, current = 0, best = -Infinity;
      for (var i = 0; i < targets.length; i++) {
        if (!targets[i]) continue;
        var top = targets[i].getBoundingClientRect().top;
        if (top <= line && top > best) { best = top; current = i; }
      }
      tocLinks.forEach(function (a, i) { a.classList.toggle('active', i === current); });
    };
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener('hashchange', function () { setTimeout(update, 400); });
    update();
  }
})();
