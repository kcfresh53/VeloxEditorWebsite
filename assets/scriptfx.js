/* Script FX guide: live previews for the examples. Each preview compiles the
   code from the code block next to it, with the same (ctx, t, w, h, fx)
   signature the editor uses, and only animates while it is on screen. */
(function () {
  'use strict';
  var FX = Object.freeze({
    TWO_PI: Math.PI * 2,
    lerp: function (a, b, k) { return a + (b - a) * k; },
    clamp: function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); },
    smooth: function (k) { var x = Math.max(0, Math.min(1, k)); return x * x * (3 - 2 * x); }
  });
  var LOOP = 6; // seconds before each preview restarts at t = 0
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var items = [];

  document.querySelectorAll('.example').forEach(function (ex) {
    var canvas = ex.querySelector('.ex-preview canvas');
    var pre = ex.querySelector('pre');
    if (!canvas || !pre) return;
    var item = { canvas: canvas, ctx: canvas.getContext('2d'), fn: null, visible: false, failed: false };
    try {
      item.fn = new Function('ctx', 't', 'w', 'h', 'fx', '"use strict";\n' + pre.textContent);
    } catch (err) {
      item.failed = true;
    }
    items.push(item);
  });

  function draw(item, t) {
    var c = item.canvas, ctx = item.ctx;
    ctx.clearRect(0, 0, c.width, c.height);
    if (!item.fn || item.failed) return;
    ctx.save();
    try { item.fn(ctx, t, c.width, c.height, FX); } catch (err) { item.failed = true; }
    finally { ctx.restore(); }
  }

  var start = performance.now(), raf = 0;
  function frame(now) {
    raf = 0;
    var t = ((now - start) / 1000) % LOOP, any = false;
    items.forEach(function (it) { if (it.visible) { draw(it, t); any = true; } });
    if (any && !document.hidden) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && !reduce) raf = requestAnimationFrame(frame); }

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var it = items.find(function (x) { return x.canvas === e.target; });
      if (!it) return;
      it.visible = e.isIntersecting;
      if (e.isIntersecting && reduce) draw(it, 2.5);
    });
    kick();
  }, { rootMargin: '150px' });
  items.forEach(function (it) { io.observe(it.canvas); });
  document.addEventListener('visibilitychange', kick);
})();
