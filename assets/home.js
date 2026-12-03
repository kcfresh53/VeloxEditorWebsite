/* Velox Editor website: homepage-only behaviour (Script FX demo, reviews). */
(function () {
  'use strict';

  /* ───────────────────────── Script FX live demo ─────────────────────────
     The code shown is exactly the code that runs: these are three of the
     starter presets that ship in the app (src/lib/scriptfx/presets.ts),
     executed with the same (ctx, t, w, h, fx) signature and helpers. */

  var FX_HELPERS = Object.freeze({
    TWO_PI: Math.PI * 2,
    lerp: function (a, b, k) { return a + (b - a) * k; },
    clamp: function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); },
    smooth: function (k) { var x = Math.max(0, Math.min(1, k)); return x * x * (3 - 2 * x); }
  });

  var PRESETS = {
    bars: {
      file: 'animated-bar-graph.js', loop: 3,
      src: [
        '// Animated bar graph',
        'const bars = [0.8, 0.55, 0.95, 0.4, 0.7, 0.6, 0.85];',
        'const pad = w * 0.08;',
        'const gap = w * 0.02;',
        'const bw = (w - pad * 2 - gap * (bars.length - 1)) / bars.length;',
        'const baseY = h * 0.82;',
        'const maxH = h * 0.6;',
        'for (let i = 0; i < bars.length; i++) {',
        '  const grow = fx.smooth(fx.clamp((t - i * 0.12) / 0.6, 0, 1));',
        '  const wobble = 1 + Math.sin(t * 2 + i) * 0.03;',
        '  const bh = bars[i] * maxH * grow * wobble;',
        '  const x = pad + i * (bw + gap);',
        '  const hue = 180 + i * 14;',
        "  ctx.fillStyle = 'hsl(' + hue + ', 85%, 60%)';",
        '  ctx.fillRect(x, baseY - bh, bw, bh);',
        '}',
        "ctx.strokeStyle = 'rgba(255,255,255,0.25)';",
        'ctx.lineWidth = 2;',
        'ctx.beginPath();',
        'ctx.moveTo(pad, baseY);',
        'ctx.lineTo(w - pad, baseY);',
        'ctx.stroke();'
      ].join('\n')
    },
    wave: {
      file: 'waveform.js', loop: 6.283,
      src: [
        '// Scrolling waveform',
        'const midY = h / 2;',
        'for (let layer = 0; layer < 3; layer++) {',
        '  ctx.beginPath();',
        '  const amp = h * (0.18 - layer * 0.04);',
        '  const freq = 6 + layer * 3;',
        '  for (let x = 0; x <= w; x += 6) {',
        '    const phase = (x / w) * fx.TWO_PI * freq + t * (2 + layer);',
        '    const y = midY + Math.sin(phase) * amp * Math.sin(t + x / w * Math.PI);',
        '    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);',
        '  }',
        "  ctx.strokeStyle = 'hsla(' + (190 + layer * 20) + ', 90%, 62%, ' + (0.9 - layer * 0.25) + ')';",
        '  ctx.lineWidth = 3 - layer * 0.6;',
        '  ctx.stroke();',
        '}'
      ].join('\n')
    },
    lower: {
      file: 'lower-third.js', loop: 3,
      src: [
        '// Animated lower-third title plate',
        'const slide = fx.smooth(fx.clamp(t / 0.5, 0, 1));',
        'const plateW = w * 0.44 * slide;',
        'const x = w * 0.08;',
        'const y = h * 0.74;',
        'const plateH = h * 0.13;',
        "ctx.fillStyle = 'rgba(10, 26, 31, 0.82)';",
        'ctx.fillRect(x, y, plateW, plateH);',
        "ctx.fillStyle = '#3dd6f5';",
        'ctx.fillRect(x, y, 6, plateH);',
        'if (slide > 0.6) {',
        '  const textA = fx.clamp((slide - 0.6) / 0.4, 0, 1);',
        '  ctx.globalAlpha = textA;',
        "  ctx.fillStyle = '#ffffff';",
        "  ctx.font = '600 ' + Math.round(h * 0.045) + 'px sans-serif';",
        "  ctx.textBaseline = 'middle';",
        "  ctx.fillText('YOUR TITLE HERE', x + 22, y + plateH * 0.38);",
        "  ctx.fillStyle = 'rgba(255,255,255,0.6)';",
        "  ctx.font = '400 ' + Math.round(h * 0.028) + 'px sans-serif';",
        "  ctx.fillText('Subtitle line', x + 22, y + plateH * 0.72);",
        '  ctx.globalAlpha = 1;',
        '}'
      ].join('\n')
    }
  };

  // Minimal JavaScript highlighter: escapes everything, then wraps tokens.
  function highlight(src) {
    var esc = function (s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };
    var re = /(\/\/[^\n]*)|('(?:[^'\\\n]|\\.)*')|\b(const|let|for|if|else|return|function)\b|\b(\d+(?:\.\d+)?)\b|\.([A-Za-z_]\w*)(?=\s*\()/g;
    var out = '', last = 0, m;
    while ((m = re.exec(src))) {
      out += esc(src.slice(last, m.index));
      if (m[1]) out += '<span class="c">' + esc(m[1]) + '</span>';
      else if (m[2]) out += '<span class="s">' + esc(m[2]) + '</span>';
      else if (m[3]) out += '<span class="k">' + m[3] + '</span>';
      else if (m[4]) out += '<span class="n">' + m[4] + '</span>';
      else out += '.<span class="f">' + m[5] + '</span>';
      last = re.lastIndex;
    }
    return out + esc(src.slice(last));
  }

  var stage = document.getElementById('fx-canvas');
  if (stage) {
    var ctx = stage.getContext('2d');
    var codeEl = document.getElementById('fx-code');
    var fileEl = document.getElementById('fx-file');
    var timeEl = document.getElementById('fx-time');
    var barEl = document.getElementById('fx-bar');
    var playBtn = document.getElementById('fx-play');
    var playUse = playBtn.querySelector('use');
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var current, fn, t = 0.8, last = 0, playing = !reduce, onScreen = false, raf = 0;

    function size() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var r = stage.getBoundingClientRect();
      var w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
      if (w && (stage.width !== w || stage.height !== h)) { stage.width = w; stage.height = h; }
    }
    function draw() {
      var p = PRESETS[current], lt = t % p.loop;
      ctx.clearRect(0, 0, stage.width, stage.height);
      ctx.save();
      try { fn(ctx, lt, stage.width, stage.height, FX_HELPERS); } finally { ctx.restore(); }
      barEl.style.transform = 'scaleX(' + (lt / p.loop).toFixed(4) + ')';
      timeEl.textContent = lt.toFixed(2) + 's';
    }
    function tick(now) {
      raf = 0;
      if (!playing || !onScreen || document.hidden) return;
      t += Math.min((now - last) / 1000, 0.1);
      last = now;
      draw();
      raf = requestAnimationFrame(tick);
    }
    function start() {
      if (raf || !playing || !onScreen || document.hidden) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
    function load(key) {
      current = key;
      fn = new Function('ctx', 't', 'w', 'h', 'fx', '"use strict";\n' + PRESETS[key].src);
      codeEl.innerHTML = highlight(PRESETS[key].src);
      fileEl.textContent = PRESETS[key].file;
      t = key === 'bars' ? 1.6 : key === 'lower' ? 1.2 : 0.8;
      document.querySelectorAll('[data-fx]').forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-fx') === key ? 'true' : 'false');
      });
      draw();
    }
    function setPlaying(on) {
      playing = on;
      playUse.setAttribute('href', 'assets/icons.svg#' + (on ? 'pause' : 'play'));
      playBtn.setAttribute('aria-label', on ? 'Pause preview' : 'Play preview');
      if (on) start();
    }

    document.querySelectorAll('[data-fx]').forEach(function (b) {
      b.addEventListener('click', function () { load(b.getAttribute('data-fx')); });
    });
    playBtn.addEventListener('click', function () { setPlaying(!playing); });
    document.addEventListener('visibilitychange', start);
    if ('ResizeObserver' in window) new ResizeObserver(function () { size(); draw(); }).observe(stage);
    new IntersectionObserver(function (entries) {
      onScreen = entries[0].isIntersecting;
      start();
    }, { rootMargin: '100px' }).observe(stage);

    size();
    load('bars');
    setPlaying(playing);
  }

  /* ───────────────────────────── Reviews ─────────────────────────────────
     reviews.json is refreshed from Gumroad by .github/workflows/reviews.yml.
     The section stays hidden until at least one review exists. */

  var section = document.getElementById('reviews');
  if (!section || !window.fetch) return;

  var SVG = 'http://www.w3.org/2000/svg';
  function stars(rating, label) {
    var wrap = document.createElement('span');
    wrap.className = 'stars';
    wrap.setAttribute('role', 'img');
    wrap.setAttribute('aria-label', label || (rating + ' out of 5 stars'));
    for (var i = 1; i <= 5; i++) {
      var svg = document.createElementNS(SVG, 'svg');
      svg.setAttribute('class', 'i i-fill' + (i <= Math.round(rating) ? '' : ' off'));
      svg.setAttribute('aria-hidden', 'true');
      var use = document.createElementNS(SVG, 'use');
      use.setAttribute('href', 'assets/icons.svg#star');
      svg.appendChild(use);
      wrap.appendChild(svg);
    }
    return wrap;
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function card(r) {
    var art = el('article', 'review');
    art.appendChild(stars(r.rating));
    if (r.message) art.appendChild(el('blockquote', null, r.message));
    var foot = el('footer');
    var av = el('span', 'avatar');
    var name = (r.name || '').trim() || 'Verified buyer';
    if (r.avatar_url && /^https:\/\/[^/]*(gumroad\.com|gumroad-static\.com|gumroadusercontent\.com|amazonaws\.com|cloudfront\.net)\//.test(r.avatar_url)) {
      var img = new Image();
      img.alt = '';
      img.loading = 'lazy';
      img.referrerPolicy = 'no-referrer';
      img.width = 32; img.height = 32;
      img.onerror = function () { av.textContent = name.charAt(0).toUpperCase(); };
      img.src = r.avatar_url;
      av.appendChild(img);
    } else {
      av.textContent = name.charAt(0).toUpperCase();
    }
    av.setAttribute('aria-hidden', 'true');
    foot.appendChild(av);
    var who = el('span');
    who.appendChild(el('span', 'who', name));
    who.appendChild(document.createElement('br'));
    who.appendChild(el('span', 'verified', 'Verified purchase on Gumroad'));
    foot.appendChild(who);
    art.appendChild(foot);
    if (r.response) {
      var reply = el('div', 'reply');
      reply.appendChild(el('b', null, 'Reply from the developer'));
      reply.appendChild(document.createTextNode(r.response));
      art.appendChild(reply);
    }
    return art;
  }

  fetch('reviews.json', { cache: 'no-cache' })
    .then(function (res) { return res.ok ? res.json() : null; })
    .then(function (data) {
      if (!data || !data.rating || !data.rating.count) return;
      var reviews = (data.reviews || []).filter(function (r) { return r && r.rating >= 1; });
      var summary = document.getElementById('reviews-summary');
      var avg = Number(data.rating.average) || 0;
      summary.appendChild(stars(avg, avg.toFixed(1) + ' out of 5 stars'));
      summary.appendChild(el('span', null, avg.toFixed(1) + ' out of 5 · ' + data.rating.count +
        (data.rating.count === 1 ? ' rating' : ' ratings') + ' on Gumroad'));

      var grid = document.getElementById('reviews-grid');
      var withText = reviews.filter(function (r) { return r.message; });
      var list = withText.length ? withText : reviews;
      var FIRST = 6;
      list.slice(0, FIRST).forEach(function (r) { grid.appendChild(card(r)); });
      var more = document.getElementById('reviews-more-btn');
      if (list.length > FIRST) {
        more.hidden = false;
        more.querySelector('span').textContent = 'Show ' + (list.length - FIRST) + ' more';
        more.addEventListener('click', function () {
          list.slice(FIRST).forEach(function (r) { grid.appendChild(card(r)); });
          more.hidden = true;
        });
      }
      section.hidden = false;
      var navLink = document.querySelector('.nav-links a[href="#reviews"]');
      if (navLink) navLink.hidden = false;
    })
    .catch(function () { /* reviews are optional; leave the section hidden */ });
})();
