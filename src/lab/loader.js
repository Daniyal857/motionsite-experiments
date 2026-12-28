// The loader, inlined into every experiment's HTML by vite.config.js so it can run before the bundle
// arrives. It draws the first moment of that experiment's own world and fades into the real one.
// Only shown when the page isn't ready after 250 ms; then for at least 450 ms, so it never flickers.
// Plain script on purpose: no imports, nothing exported. `SLUG` is replaced at build time.
(function (slug) {
  var root = document.documentElement;
  var ask = new URLSearchParams(location.search);
  if (ask.has('freeze') || ask.has('t') || ask.has('nogl') || ask.has('webgpu')) return;
  var still = ask.get('motion') === 'reduce' || matchMedia('(prefers-reduced-motion: reduce)').matches;
  var c, g, w, h, born, gone, help;
  var noise = function (i) {
    var s = Math.sin(i * 127.1) * 43758.5453;
    return s - Math.floor(s);
  };
  var clamp = function (v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
  };
  var ease = function (v) {
    v = clamp(v);
    return 1 - (1 - v) * (1 - v) * (1 - v);
  };
  var line = function (x, y, a, b, e) {
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (a - x) * e, y + (b - y) * e);
    g.stroke();
  };
  var glow = function (x, y, r, rgb, a) {
    var f = g.createRadialGradient(x, y, 0, x, y, r);
    f.addColorStop(0, 'rgba(' + rgb + ',' + a + ')');
    f.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = f;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  };
  // One frost stem with its barbs.
  var fern = function (x, y, a, len, e, k) {
    for (var i = 0, n = 26; i < n * e; i++) {
      var s = (len / n) * i;
      var px = x + Math.cos(a + i * 0.012 * k) * s;
      var py = y + Math.sin(a + i * 0.012 * k) * s;
      var b = len * 0.24 * Math.sin((Math.PI * (i + 2)) / (n + 3)) * clamp((n * e - i) / 7);
      line(px, py, px + Math.cos(a) * (len / n), py + Math.sin(a) * (len / n), 1);
      line(px, py, px + Math.cos(a + 0.95) * b, py + Math.sin(a + 0.95) * b, 1);
      line(px, py, px + Math.cos(a - 0.95) * b, py + Math.sin(a - 0.95) * b, 1);
    }
  };
  var DRESS = {
    'light-harp': ['#05060A', function (t) {
      for (var i = 0; i < 9; i++) {
        var e = ease((t - i * 0.12) / 0.9);
        var x = w * (0.04 + i * 0.13);
        var shine = 0.45 + 0.3 * Math.sin(t * 2.4 - i * 0.7);
        g.strokeStyle = 'rgba(120,150,255,' + shine * e + ')';
        g.lineWidth = 1;
        line(x - h * 0.3, h * 1.02, x + h * 0.42, -h * 0.02, e);
        glow(x - h * 0.3 + h * 0.72 * e, h * 1.02 - h * 1.04 * e, 26, '255,120,70', 0.35 * (1 - clamp((t - i * 0.12) / 1.2)));
      }
    }],
    'break-the-ice': ['#070B16', function (t) {
      for (var i = 0; i < 6; i++) glow(w * (0.14 + 0.15 * i), h * (0.42 + 0.22 * noise(i + 3)), h * (0.05 + 0.05 * noise(i)), i % 3 === 2 ? '110,160,255' : '255,170,90', 0.55 + 0.12 * Math.sin(t * 1.3 + i));
      g.strokeStyle = 'rgba(190,212,245,0.62)';
      g.lineWidth = 1;
      for (i = 0; i < 24; i++) {
        var top = i % 2;
        var x = w * ((i + noise(i)) / 24);
        fern(x, top ? 0 : h, (top ? 1 : -1) * (Math.PI / 2 + (noise(i + 9) - 0.5) * 0.9), h * (0.14 + 0.32 * noise(i + 5) * noise(i + 2) + 0.06), ease((t - noise(i + 20) * 0.3) / 1.6), noise(i + 7) - 0.5);
      }
    }],
    overgrown: ['#E6E6DA', function (t) {
      var x = w / 2;
      var y = h * 0.62;
      var e = ease(t / 0.8);
      var sway = Math.sin(t * 2) * 3;
      glow(w * 0.24 + Math.sin(t * 0.8) * 10, h * 0.3, h * 0.42, '120,126,120', 0.22);
      g.strokeStyle = '#4C7A25';
      g.lineWidth = 3;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + sway * 0.4, y - 34 * e, x + sway, y - 66 * e);
      g.stroke();
      [-1, 1].forEach(function (s, i) {
        var o = ease((t - 0.45 - i * 0.18) / 0.6);
        g.save();
        g.translate(x + sway * 0.8, y - (46 + i * 14) * e);
        g.rotate(s * (0.95 + Math.sin(t * 2 + i) * 0.05) - Math.PI / 2 + (s < 0 ? 0 : 0));
        g.scale(o, o);
        g.fillStyle = i ? '#7FB03C' : '#5E9A2A';
        g.beginPath();
        g.moveTo(0, 0);
        g.quadraticCurveTo(17, -13, 38, 0);
        g.quadraticCurveTo(17, 13, 0, 0);
        g.fill();
        g.restore();
      });
    }],
  };
  var dress = DRESS[slug] || ['#0B0D10', function (t) {
    for (var i = 0; i < 3; i++) glow(w / 2 + (i - 1) * 26, h / 2, 13, '124,242,200', 0.35 + 0.4 * clamp(Math.sin(t * 4 - i * 0.8)));
  }];
  var ready = function () {
    return root.dataset.labReady;
  };
  var leave = function () {
    if (gone) return;
    gone = true;
    c.style.opacity = 0;
    if (help) help.remove();
    setTimeout(function () {
      c.remove();
    }, 420);
  };
  // The page can't start (a file is missing after an update, or the connection is gone): say so.
  var stuck = function () {
    if (ready() || help) return;
    help = document.createElement('button');
    help.type = 'button';
    help.textContent = 'This is taking too long. Reload';
    help.style.cssText = 'position:fixed;left:50%;bottom:12vh;transform:translateX(-50%);z-index:10;min-height:46px;padding:0 22px;font:600 1rem/1 system-ui,sans-serif;color:#0B0D10;background:#fff;border:0;border-radius:999px;box-shadow:0 6px 24px rgb(0 0 0/.3);cursor:pointer';
    help.onclick = function () {
      location.reload();
    };
    document.body.append(help);
  };
  addEventListener('error', function (e) {
    if (e.target && e.target.tagName === 'SCRIPT') setTimeout(stuck, 600);
  }, true);
  setTimeout(stuck, 20000);
  var draw = function () {
    if (!c.isConnected) return;
    var t = (performance.now() - born) / 1000;
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = dress[0];
    g.fillRect(0, 0, w, h);
    dress[1](still ? 1.4 : t);
    if (ready() && t > 0.45) leave();
    if (still && !ready()) setTimeout(draw, 120);
    else requestAnimationFrame(draw);
  };
  setTimeout(function () {
    if (ready()) return;
    c = document.createElement('canvas');
    c.className = 'lab-loader';
    c.setAttribute('role', 'img');
    c.setAttribute('aria-label', 'Loading');
    c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:9;pointer-events:none;transition:opacity .4s ease';
    var d = Math.min(2, devicePixelRatio || 1);
    w = innerWidth;
    h = innerHeight;
    c.width = w * d;
    c.height = h * d;
    g = c.getContext('2d');
    g.scale(d, d);
    document.body.append(c);
    born = performance.now();
    draw();
  }, 250);
})('SLUG');
