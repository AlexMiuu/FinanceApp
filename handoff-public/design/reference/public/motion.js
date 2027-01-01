/* Lively motion: numbers count to their new value, the day's number pops, and shakes when you are over. */
(function () {
  'use strict';
  var still = function () { return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches; };
  var SEP = /[ \u00a0\u202f]/g;
  function roll(el, calm) {
    var node = Array.prototype.find.call(el.childNodes, function (n) { return n.nodeType === 3 && /\d/.test(n.data); });
    if (!node || node._shown === node.data) return;
    var text = node.data, m = text.match(/^(\D*?)(\d+(?:[ \u00a0\u202f]\d{3})*)(.*)$/);
    cancelAnimationFrame(node._raf);
    node._shown = text;
    if (!m) return;
    var to = +m[2].replace(SEP, ''), from = node._val == null ? 0 : node._val, sep = (m[2].match(SEP) || [' '])[0];
    node._val = to;
    if (calm || still() || from === to) return;
    var t0 = performance.now();
    var step = function (t) {
      var k = Math.max(0, Math.min(1, (t - t0) / 650)), e = 1 - Math.pow(1 - k, 3);
      var v = Math.round(from + (to - from) * e);
      node.data = k < 1 ? m[1] + String(v).replace(/\B(?=(\d{3})+(?!\d))/g, sep) + m[3] : text;
      node._shown = node.data;
      if (k < 1) node._raf = requestAnimationFrame(step);
    };
    node.data = m[1] + from + m[3]; node._shown = node.data;
    node._raf = requestAnimationFrame(step);
  }
  function replay(el, cls) { el.classList.remove('fx-pop', 'fx-shake'); void el.offsetWidth; el.classList.add(cls); }

  window.MOTION = {
    app: function (root, logic) {
      var calm = logic.state.calm;
      root.querySelectorAll('.h5 .wkn, .h5 .h5-card .big').forEach(function (el) { roll(el, calm); });
      var tick = logic.state.tick;
      if (logic._seenTick == null) {
        logic._seenTick = tick;
        if (!calm && !still()) logic.roll(0, logic.leftNow(logic.state));
      } else if (tick !== logic._seenTick) {
        logic._seenTick = tick;
        if (calm || still()) return;
        setTimeout(function () {
          var el = root.querySelector('.h5 .h5-num');
          if (el) replay(el, logic.leftNow(logic.state) < 0 ? 'fx-shake' : 'fx-pop');
        }, 420);
      }
    },
    land: function (root) {
      root.querySelectorAll('[data-roll]').forEach(function (el) { roll(el, false); });
      if (still() || !window.IntersectionObserver) return;
      var io = root._io || (root._io = new IntersectionObserver(function (list) {
        list.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('rv-in'); io.unobserve(x.target); } });
      }, { rootMargin: '0px 0px -8% 0px' }));
      root.querySelectorAll('.r3-three .r3-sec, .r3-four .r3-sec').forEach(function (el) {
        if (el._rv) return; el._rv = true; el.classList.add('rv'); io.observe(el);
      });
    }
  };
})();
