/* Replicam — site interactions: nav, reveals, page switcher, team bios */
if (/[?&]pt-preview\b/.test(location.search)) document.documentElement.classList.add('pt-preview');
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Nav: compact capsule after the hero, mobile toggle */
  var nav = document.querySelector('.nav');
  if (nav) {
    // Compact capsule, animated with transforms only (no layout work per frame):
    //  · the dark background is its own layer that glides/resizes from the old box to the new one
    //  · the logo travels between the page corner and the capsule as one object
    //  · buttons that stay slide to their new place; links that leave fade out where they were
    var inner = nav.querySelector('.nav-inner'), bar = nav.querySelector('.nav-bar'), logo = nav.querySelector('.nav-logo');
    var bg = document.createElement('span'); bg.className = 'nav-bg'; bg.setAttribute('aria-hidden', 'true');
    inner.insertBefore(bg, inner.firstChild);
    var compact = null, D = 650, EASE = 'cubic-bezier(.6,.05,.2,1)';
    // the capsule's logo is display:none until the first scroll; decode it now so its first frame is never blank
    var symImg = bar.querySelector('.nav-symbol img');
    if (symImg) { symImg.decoding = 'sync'; if (symImg.decode) symImg.decode().catch(function () {}); }
    function placeBg() {
      var ir = inner.getBoundingClientRect(), r = bar.getBoundingClientRect();
      bg.style.left = (r.left - ir.left) + 'px'; bg.style.top = (r.top - ir.top) + 'px';
      bg.style.width = r.width + 'px'; bg.style.height = r.height + 'px';
    }
    function units() { return [bar.querySelector('.nav-symbol')].concat(Array.prototype.slice.call(bar.querySelectorAll('.nav-links > li')), [bar.querySelector('.nav-cta'), bar.querySelector('.nav-toggle')]).filter(Boolean); }
    function box(el) { if (!el || el.offsetParent === null) return null; var r = el.getBoundingClientRect(); return r.width > 0 ? r : null; }
    // play(): pin the element at its first keyframe with an inline style BEFORE animating, so even if the
    // browser starts the animation a frame late (Safari), the first painted frame is the start, never the end
    var PINNED = ['transform', 'opacity'];
    function unpin(el) { PINNED.forEach(function (k) { el.style[k] = ''; }); }
    function play(el, frames, timing) {
      PINNED.forEach(function (k) { if (frames[0][k] !== undefined) el.style[k] = frames[0][k]; });
      var a = el.animate(frames, Object.assign({}, timing, { fill: 'both' }));
      a.onfinish = function () { unpin(el); a.cancel(); };
      return a;
    }
    function cleanup() {
      [bg, logo].concat(units()).forEach(function (el) { if (el) { el.getAnimations().forEach(function (a) { a.cancel(); }); unpin(el); } });
      inner.querySelectorAll('.nav-ghost').forEach(function (g) { g.remove(); });
      logo.style.visibility = '';
    }
    // a copy of a nav item that leaves: either fades out in place, or (the capsule logo) travels to the corner logo
    function ghost(el, r, home) {
      var ir = inner.getBoundingClientRect(), g = el.cloneNode(true);
      g.classList.add('nav-ghost'); g.setAttribute('aria-hidden', 'true');
      Object.assign(g.style, { display: 'flex', alignItems: 'center', position: 'absolute', margin: '0', listStyle: 'none',
        padding: getComputedStyle(el).padding, pointerEvents: 'none', visibility: 'visible', transform: 'none',
        left: (r.left - ir.left) + 'px', top: (r.top - ir.top) + 'px', width: r.width + 'px', height: r.height + 'px' });
      inner.appendChild(g);
      if (home) {   // fully opaque all the way; on landing the corner logo (same pixels) takes over: no cross-fade
        var gi = g.querySelector('img').getBoundingClientRect(), li = logo.querySelector('img').getBoundingClientRect();
        g.animate([{ transform: 'none' }, { transform: 'translate(' + (li.left - gi.left) + 'px,' + (li.top - gi.top) + 'px)' }],
          { duration: D, easing: EASE, fill: 'forwards' }).onfinish = function () { setTimeout(function () { g.remove(); }, 60); };
      } else {
        g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: 'ease-out', fill: 'forwards' }).onfinish = function () { g.remove(); };
      }
    }
    function setCompact(c, instant) {
      if (c === compact) return;
      var animate = !instant && compact !== null && !reduce && !!bg.animate;
      compact = c;
      if (!animate) { cleanup(); nav.classList.toggle('is-compact', c); placeBg(); return; }
      cleanup();
      var first = bar.getBoundingClientRect(), us = units();
      var before = us.map(box), logoBefore = box(logo);
      var logoImgBefore = logoBefore ? logo.querySelector('img').getBoundingClientRect() : null;
      nav.classList.toggle('is-compact', c);
      placeBg();
      var last = bar.getBoundingClientRect(), after = us.map(box), logoAfter = box(logo);
      var opts = { duration: D, easing: EASE };
      play(bg, [
        { transform: 'translate(' + (first.left - last.left) + 'px,' + (first.top - last.top) + 'px) scale(' + (first.width / last.width) + ',' + (first.height / last.height) + ')' },
        { transform: 'none' }
      ], opts);
      us.forEach(function (u, n) {
        var b = before[n], a = after[n];
        var isSymbol = u.classList.contains('nav-symbol');
        if (b && a) {
          play(u, [{ transform: 'translate(' + (b.left - a.left) + 'px,' + (b.top - a.top) + 'px)' }, { transform: 'none' }], opts);
        } else if (a) {
          if (isSymbol && logoImgBefore) {            // logo flies from its corner into the capsule, fully opaque:
            var si = u.querySelector('img').getBoundingClientRect();   // it starts on the corner logo's exact pixels
            // overlap for exactly one painted frame (both logos on identical pixels), so the hand-off is never blank
            logo.style.visibility = 'visible';
            requestAnimationFrame(function () { requestAnimationFrame(function () { logo.style.visibility = ''; }); });
            play(u, [
              { transform: 'translate(' + (logoImgBefore.left - si.left) + 'px,' + (logoImgBefore.top - si.top) + 'px)' },
              { transform: 'none' }
            ], opts);
          } else {                                    // appearing item fades in once the capsule has moved a little
            play(u, [{ opacity: 0 }, { opacity: 1 }], { duration: 320, delay: D * 0.45, easing: 'ease-out' });
          }
        } else if (b) {
          var home = isSymbol && !!logoAfter;
          ghost(u, b, home);
          if (home) play(logo, [{ opacity: 0 }, { opacity: 0 }], { duration: D });   // hidden while the travelling logo is on its way
        }
      });
    }
    // compact while the header is still over the (dark) hero, so the white logo's flight is always visible;
    // short heroes (e.g. Articles) therefore compact earlier
    var hero = document.querySelector('main > section.hero, body > main section.hero');
    function threshold() {
      var t = window.innerHeight * 0.6;
      if (hero) t = Math.min(t, hero.offsetTop + hero.offsetHeight - 280);
      return Math.max(80, t);
    }
    // Docking: when the footer comes into view, the full bar flies down and takes the place of the footer's own
    // logo, links and Contact us button (a slot the bar's size is made for it); scrolling back up, it flies home.
    // Docked, the bar is positioned in the page (absolute), so it scrolls with the footer like part of it.
    var foot = document.querySelector('.footer'), slot = null, docked = false, flight = null, started = false;
    if (foot) {
      slot = document.createElement('div'); slot.className = 'footer-dock'; slot.setAttribute('aria-hidden', 'true');
      foot.insertBefore(slot, foot.firstChild);
      document.documentElement.classList.add('has-dock');
    }
    function slotTop() { return slot.getBoundingClientRect().top + window.scrollY; }
    // under the docked bar, the LinkedIn link sits centred under the Home button (when the page links show).
    // Measured from layout offsets, which ignore the bar's running animations.
    var footLinks = foot && foot.querySelector('nav'), homeLink = bar.querySelector('.nav-links a');
    function alignFoot() {
      if (!footLinks) return;
      footLinks.style.marginLeft = '';
      var li = footLinks.querySelector('a[href*="linkedin"]');
      if (!docked || !li || !homeLink || homeLink.offsetParent !== inner) return;
      var x = homeLink.offsetLeft + homeLink.offsetWidth / 2 - li.offsetWidth / 2;
      footLinks.style.marginLeft = Math.max(0, x) + 'px';
    }
    function wantDock() {
      var r = slot.getBoundingClientRect(), vh = window.innerHeight;
      return docked ? r.top < vh + 24 : r.bottom < vh - 8;        // in: the slot is fully in view; out: it has left it
    }
    // How the bar gets there: 'beam' (default: it dissolves in a shimmer and materialises at the other end) or
    // 'fly' (it flies across the page). ?dock=beam or ?dock=fly on any address chooses, remembered in that browser.
    var DOCK = 'beam';
    try {
      var dq = /[?&]dock=(beam|fly)\b/.exec(location.search);
      if (dq) localStorage.setItem('pt-dock', dq[1]);
      DOCK = localStorage.getItem('pt-dock') || DOCK;
    } catch (e) {}
    var beam = null;
    function setDock(d) {
      docked = d;
      var from = nav.getBoundingClientRect().top;                 // where the bar is now, mid-flight included
      if (flight) { flight.cancel(); flight = null; }
      if (beam) beam.stop();
      var useBeam = started && DOCK === 'beam' && !reduce && !!nav.animate;
      var echo = useBeam ? beamEcho() : null;                     // a copy of the bar where it was, to dissolve
      nav.classList.toggle('is-docked', d);
      if (d) {
        setCompact(false, useBeam);
        nav.style.position = 'absolute'; nav.style.top = slotTop() + 'px';
        alignFoot();
      } else {
        nav.style.position = ''; nav.style.top = '';
        var y = window.scrollY, t = threshold();
        setCompact(y > t, useBeam);
      }
      if (useBeam) { beam = beamUp(echo); return; }
      if (!started || !nav.animate) return;
      var to = nav.getBoundingClientRect().top;
      if (reduce) { flight = nav.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' }); return; }
      flight = nav.animate([
        { transform: 'translate3d(0,' + (from - to) + 'px,0)' },
        { transform: 'translate3d(0,0,0)' }
      ], { duration: 420, easing: 'cubic-bezier(.65,0,.35,1)' });
      flight.onfinish = function () { flight = null; };
    }
    // ---- the transporter effect (1 s): the old bar shimmers away, the new one shimmers into being ----
    function beamEcho() {
      var e = nav.cloneNode(true);
      e.classList.add('nav-echo'); e.setAttribute('aria-hidden', 'true'); e.inert = true;
      e.querySelectorAll('.nav-ghost').forEach(function (g) { g.remove(); });
      e.querySelectorAll('[id]').forEach(function (n) { n.removeAttribute('id'); });
      e.querySelectorAll('[style]').forEach(function (n) { n.style.transform = ''; n.style.opacity = ''; });
      var lg = e.querySelector('.nav-logo'); if (lg) lg.style.visibility = '';
      if (nav.style.position === 'absolute') { e.style.position = 'absolute'; e.style.top = nav.style.top; }
      document.body.appendChild(e);
      return e;
    }
    function parts(n) {                                         // the visible pieces of a bar: its background and the full logo
      var out = [], b = n.querySelector('.nav-bg'), l = n.querySelector('.nav-logo');
      if (b) out.push(b);
      if (l && getComputedStyle(l).visibility !== 'hidden' && l.offsetWidth) out.push(l);
      return out;
    }
    function beamUp(echo) {
      var T = 1000, OUT = [0, 500], IN = [380, 1000];
      var col = Math.random() < 0.5 ? [142, 238, 255] : [253, 146, 163];   // CryoGlow or Quark Blush, at random
      var cv = document.createElement('canvas'); cv.className = 'nav-beam'; cv.setAttribute('aria-hidden', 'true');
      document.body.appendChild(cv);
      var dpr = Math.min(window.devicePixelRatio || 1, 2), ctx = cv.getContext('2d');
      function size() { cv.width = Math.round(window.innerWidth * dpr); cv.height = Math.round(window.innerHeight * dpr); }
      size();
      function specks(n) { var a = []; for (var i = 0; i < n; i++) a.push({ u: Math.random(), v: Math.random(), r: 0.6 + Math.random() * 1.6, ph: Math.random() * 6.28, sp: 6 + Math.random() * 10, dr: (Math.random() - 0.5) * 0.25 }); return a; }
      var groups = [{ el: echo, span: OUT, out: true }, { el: nav, span: IN, out: false }];
      groups.forEach(function (g) { g.parts = parts(g.el).map(function (p) { var w = p.offsetWidth; return { el: p, s: specks(Math.max(30, Math.round(w / 5))), c: specks(Math.max(8, Math.round(w / 14))) }; }); });
      // the bars themselves: the old one brightens, blurs and fades; the new one arrives bright and blurred, then settles
      var aOut = echo.animate([
        { opacity: 1, filter: 'brightness(1) blur(0px)' },
        { opacity: 1, filter: 'brightness(1.6) blur(0px)', offset: 0.3 },
        { opacity: 0, filter: 'brightness(2.2) blur(3px)' }
      ], { duration: OUT[1] - OUT[0], easing: 'ease-in', fill: 'forwards' });
      var aIn = nav.animate([
        { opacity: 0, filter: 'brightness(2.2) blur(3px)' },
        { opacity: 0, filter: 'brightness(2.2) blur(3px)', offset: 0.2 },
        { opacity: 1, filter: 'brightness(1.5) blur(0px)', offset: 0.75 },
        { opacity: 1, filter: 'brightness(1) blur(0px)' }
      ], { duration: IN[1] - IN[0], delay: IN[0], easing: 'ease-out', fill: 'backwards' });
      var t0 = performance.now(), raf = 0, done = false;
      function env(t, span) {                                    // 0 → 1 → 0 over the span
        var k = (t - span[0]) / (span[1] - span[0]); if (k <= 0 || k >= 1) return 0;
        return Math.sin(Math.PI * Math.min(1, k * 1.25));
      }
      function frame(now) {
        if (done) return;
        var t = now - t0;
        if (t >= T) { stop(); return; }
        if (cv.width !== Math.round(window.innerWidth * dpr)) size();
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalCompositeOperation = 'lighter';
        groups.forEach(function (g) {
          var e = env(t, g.span); if (!e) return;
          var k = (t - g.span[0]) / (g.span[1] - g.span[0]);
          g.parts.forEach(function (p) {
            var r = p.el.getBoundingClientRect(); if (!r.width) return;
            // shimmering vertical streaks of light over the piece
            var gr = ctx.createLinearGradient(0, r.top - 14, 0, r.bottom + 14);
            gr.addColorStop(0, 'rgba(' + col + ',0)'); gr.addColorStop(0.5, 'rgba(' + col + ',1)'); gr.addColorStop(1, 'rgba(' + col + ',0)');
            ctx.fillStyle = gr;
            p.c.forEach(function (q) {
              var tw = 0.5 + 0.5 * Math.sin(q.ph + t / 1000 * q.sp * 1.6);
              ctx.globalAlpha = 0.32 * e * tw;
              ctx.fillRect(r.left + q.u * r.width - q.r, r.top - 14, q.r * 2, r.height + 28);
            });
            ctx.globalAlpha = 1;
            // twinkling specks that drift up (leaving) or settle down (arriving)
            p.s.forEach(function (q) {
              var tw = 0.5 + 0.5 * Math.sin(q.ph + t / 1000 * q.sp), a = e * tw;
              if (a < 0.04) return;
              var x = r.left + q.u * r.width + q.dr * k * 40, y = r.top + q.v * r.height + (g.out ? -1 : 1) * (1 - (g.out ? 1 - k : k)) * 14;
              ctx.fillStyle = 'rgba(' + col + ',' + (0.35 * a) + ')'; ctx.beginPath(); ctx.arc(x, y, q.r * 2.6, 0, 6.283); ctx.fill();
              ctx.fillStyle = 'rgba(255,255,255,' + (0.9 * a) + ')'; ctx.beginPath(); ctx.arc(x, y, q.r * 0.7, 0, 6.283); ctx.fill();
            });
          });
        });
        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);
      function stop() {
        if (done) return; done = true; cancelAnimationFrame(raf);
        aOut.cancel(); aIn.cancel(); echo.remove(); cv.remove();
        if (beam && beam.stop === stop) beam = null;
      }
      return { stop: stop };
    }

    var onScroll = function () {
      if (slot && wantDock() !== docked) setDock(!docked);
      if (docked) return;
      var y = window.scrollY, t = threshold();
      setCompact(compact ? y > t - 80 : y > t);                  // small hysteresis: no flicking at the threshold
    };
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll(); started = true;
    // the page can change height under a docked bar (more blog posts, a team bio, late fonts): keep it in its slot
    if (slot && window.ResizeObserver) new ResizeObserver(function () {
      if (docked && !(document.documentElement.classList.contains('pt-active'))) { nav.style.top = slotTop() + 'px'; alignFoot(); }
      onScroll();
    }).observe(document.body);
    window.addEventListener('resize', placeBg);
    window.addEventListener('load', placeBg);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeBg);
    var toggle = nav.querySelector('.nav-toggle');
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.querySelectorAll('.nav-links a').forEach(function (a) {
      a.addEventListener('click', function () { nav.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false'); });
    });
  }

  /* Reveal on scroll */
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { threshold: 0.15 });
  document.querySelectorAll('.reveal, .panel').forEach(function (el) { io.observe(el); });

  var y = document.getElementById('year'); if (y) y.textContent = new Date().getFullYear();
})();

/* ---------- Page switcher: folder stack in menu order ----------
   Home → Products → Technology → Articles → Blog → Team.
   Leave: the page shrinks into its place in the stack, the stack moves to the destination
   (forward: sheets in front drop away downward; backward: they come back up from below),
   the destination settles in front. Enter: the new page grows from that sheet to full screen. */
(function () {
  if (document.documentElement.classList.contains('pt-preview') || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !document.body.animate) {
    document.documentElement.classList.remove('pt-entering'); return;
  }
  var root = document.documentElement, body = document.body, nav = document.querySelector('.nav');
  var ORDER = ['index.html', 'products.html', 'technology.html', 'articles.html', 'blog.html', 'team.html'];
  var LAST = ORDER.length - 1;                   // the stack ends with Team
  var busy = false;
  // Which page switcher: 'logo' (the Replicam mark lifts out of the page in brand colour and the two sides part along its
  // diagonal), 'tiles' (the screen breaks into a grid of tiles that twist away to the sides) or 'stack' (the folder stack).
  // Adding ?switcher=logo, ?switcher=tiles or ?switcher=stack to any address overrides this, and is remembered in that browser.
  var MODE = 'logo';
  try {
    var qm = /[?&]switcher=(stack|tiles|logo)\b/.exec(location.search);
    if (qm) localStorage.setItem('pt-switcher-2', qm[1]);
    MODE = localStorage.getItem('pt-switcher-2') || MODE;
  } catch (e) {}

  function pageIndex(url) {
    var name = (url.pathname.split('/').pop() || 'index.html').toLowerCase();
    return ORDER.indexOf(name);
  }
  function snapSrc(i) { return 'assets/img/snap-' + ORDER[i].replace('.html', '') + (window.innerWidth < 700 ? '-m' : '-d') + '.jpg'; }

  // stack geometry: k = (sheet index − front position). k ≥ 0 sits in the stack (further back = smaller, higher);
  // −1 < k < 0 is a sheet dropping away below; k ≤ −1 is off screen.
  function slot(k, vh) {
    if (k >= 0) return { ty: vh * (0.13 - 0.03 * k), s: 0.88 - 0.035 * k };   // all five edges stay on screen
    var p = Math.min(1, -k);
    return { ty: vh * (0.13 + 1.05 * p), s: 0.88 };
  }
  function easeInOut(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }

  function layer(cls, html) {
    var el = document.createElement('div');
    el.className = 'pt-layer ' + cls; if (html) el.innerHTML = html;
    root.appendChild(el); return el;           // outside <body>, so body transforms don't move it
  }
  // A sheet = a snapshot of the page (taken without its header) + a real header, laid out by the same CSS
  // as the live one, so the logo and buttons sit exactly where they do on the page at any window size.
  function sheetNav(i) {
    var n = nav.cloneNode(true);
    n.className = 'nav'; n.removeAttribute('style'); n.setAttribute('aria-hidden', 'true'); n.inert = true;
    n.querySelectorAll('.nav-bg, .nav-ghost').forEach(function (x) { x.remove(); });
    n.querySelectorAll('[style]').forEach(function (x) { x.removeAttribute('style'); });
    n.querySelectorAll('[id]').forEach(function (x) { x.removeAttribute('id'); });
    n.querySelectorAll('[aria-current]').forEach(function (x) { x.removeAttribute('aria-current'); });
    n.querySelectorAll('.is-current').forEach(function (x) { x.classList.remove('is-current'); });
    n.querySelectorAll('a.nav-link').forEach(function (a) {
      if (pageIndex(new URL(a.getAttribute('href'), location.href)) !== i) return;
      a.setAttribute('aria-current', 'page');
      if (a.parentNode.tagName === 'LI') a.parentNode.classList.add('is-current');
    });
    return n;
  }
  function sheet(i) {
    var el = layer('pt-sheet', '<img class="pt-snap" alt="" src="' + snapSrc(i) + '">');
    if (nav) el.appendChild(sheetNav(i));
    return el;
  }
  function pinNav() {                           // a transformed body re-anchors position:fixed children
    if (!nav || nav.classList.contains('is-docked')) return;   // a bar docked in the footer is already part of the page
    nav.style.position = 'absolute'; nav.style.top = (window.scrollY + 16) + 'px';
  }

  // the destination sheet carries a live preview of the page over its snapshot (loaded on hover)
  var pending = null;
  function previewUrl(href) {
    var u = new URL(href, location.href);
    u.search = (u.search ? u.search + '&' : '?') + 'pt-preview';
    return u.href;
  }
  function makeNext(href) {
    if (pending && pending.href === href) return pending.el;
    if (pending) pending.el.remove();
    var i = pageIndex(new URL(href, location.href));
    var el = sheet(i < 0 ? 0 : i);
    el.insertAdjacentHTML('beforeend', '<iframe class="pt-frame" tabindex="-1" aria-hidden="true" title="" scrolling="no"></iframe>');
    el.style.visibility = 'hidden';
    var fr = el.querySelector('iframe');
    fr.addEventListener('load', function () { el.classList.add('is-loaded'); });
    fr.src = previewUrl(href);
    pending = { href: href, el: el };
    return el;
  }

  function leave(href, ev) {
    if (MODE === 'logo') { leaveLogo(href); return; }
    if (MODE === 'tiles') { leaveTiles(href); return; }
    if (busy) return; busy = true;
    var to = pageIndex(new URL(href, location.href)), from = pageIndex(location);
    if (to < 0) to = 0;
    if (from < 0 || from === to) from = to > 0 ? to - 1 : to + 1;
    var vh = window.innerHeight, y = window.scrollY, docH = body.scrollHeight;
    var clip = function (r) { return 'inset(' + y + 'px 0 ' + Math.max(0, docH - y - vh) + 'px 0 round ' + r + 'px)'; };
    body.style.transformOrigin = '50% ' + y + 'px';
    pinNav(); root.classList.add('pt-active');
    var back = layer('pt-backdrop');

    // build the stack: the real page stands in for its own sheet
    var dest = makeNext(href); dest.style.visibility = ''; pending = null;
    var sheets = [];
    for (var i = 0; i <= LAST; i++) {
      if (i === from) { sheets[i] = body; continue; }
      sheets[i] = i === to ? dest : sheet(i);
    }
    // Travel: the stack behind advances with f; each sheet that leaves (forward) or returns (backward)
    // has its own drop, started a fraction of a drop after the previous one, so they overlap.
    var DROP = 650, STAG = 280, steps = Math.abs(to - from), dir = to > from ? 1 : -1;
    var TRAVEL = DROP + STAG * (steps - 1), OFF = vh * 1.18;
    function lerp(a, b, t) { return a + (b - a) * t; }
    function drop(n, t) { return easeInOut(Math.max(0, Math.min(1, (t - n * STAG) / DROP))); }
    function apply(el, ty, sc, z, shrink) {
      if (el === body) {
        body.style.transform = 'translateY(' + ty + 'px) scale(' + sc + ')';
        body.style.clipPath = clip(16 * shrink); body.style.zIndex = z;
      } else { el.style.transform = 'translateY(' + ty + 'px) scale(' + sc + ')'; el.style.zIndex = z; }
    }
    function place(f, shrink, t) {             // shrink: 0 = page still full screen, 1 = in the stack
      for (var i = 0; i <= LAST; i++) {
        var k = Math.max(0, i - f), s = slot(k, vh), ty = s.ty, sc = s.s, z = 100 - Math.round((i - f) * 10);
        if (i < Math.min(from, to)) { apply(sheets[i], OFF, s.s, 0, 1); continue; }   // earlier pages not on the route stay out of sight below
        if (t !== undefined) {
          if (dir > 0 && i >= from && i < to) ty = lerp(s.ty, OFF, drop(i - from, t));            // falls away
          if (dir < 0 && i >= to && i < from) { ty = lerp(OFF, s.ty, drop(from - 1 - i, t)); z = 100 - Math.round((i - to) * 10) + 50; } // comes back up
        } else if (dir < 0 && i >= to && i < from) ty = OFF;                                       // waiting below
        if (sheets[i] === body) apply(body, ty * shrink, 1 - (1 - sc) * shrink, z, shrink);
        else apply(sheets[i], ty, sc, z, 1);
      }
    }
    place(from, 0);
    back.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, fill: 'forwards' });

    var SHRINK = 480, t0 = performance.now();
    (function frame(now) {
      var t = now - t0;
      if (t < SHRINK) { place(from, easeOut(t / SHRINK)); }
      else {
        var tt = Math.min(TRAVEL, t - SHRINK), p = tt / TRAVEL;
        place(from + (to - from) * easeInOut(p), 1, tt);
        if (p >= 1) {
          setTimeout(function () {
            try { sessionStorage.setItem('pt-enter', JSON.stringify({ to: to })); } catch (e) {}
            window.location.href = href;
            // if the navigation never happens (offline, stopped), put the page back instead of leaving it in the stack
            setTimeout(function () { try { sessionStorage.removeItem('pt-enter'); } catch (e) {} cleanup(); }, 5000);
          }, 60);
          return;
        }
      }
      requestAnimationFrame(frame);
    })(t0);
  }

  function enter(info) {
    if (info && info.mode === 'tiles') { enterTiles(); return; }
    var vh = window.innerHeight, to = info && typeof info.to === 'number' ? info.to : pageIndex(location);
    root.classList.add('pt-active');
    var back = layer('pt-backdrop');
    // the rest of the stack, behind the arriving page
    if (to >= 0) for (var i = to + 1; i <= LAST; i++) {
      var s = slot(i - to, vh), el = sheet(i);
      el.style.transform = 'translateY(' + s.ty + 'px) scale(' + s.s + ')'; el.style.zIndex = 100 - (i - to) * 10;
    }
    // land exactly where the preview card was showing (anchor target, sections already revealed).
    // html.pt-entering keeps every section revealed from the very first paint; the ones on screen are
    // fixed as revealed before that class goes, so nothing blinks during the hand-over
    var target = location.hash && hashTarget();
    if (target) {                                  // measured from offsets: the page is still transformed here
      for (var top = 0, n = target; n && n !== body; n = n.offsetParent) top += n.offsetTop;
      window.scrollTo({ top: top, behavior: 'instant' });
    }
    document.querySelectorAll('.reveal').forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < vh * 1.1 && r.bottom > 0) { el.style.transition = 'none'; el.classList.add('is-in'); requestAnimationFrame(function () { requestAnimationFrame(function () { el.style.transition = ''; }); }); }
      else { el.style.transition = 'none'; requestAnimationFrame(function () { requestAnimationFrame(function () { el.style.transition = ''; }); }); }
    });
    root.classList.remove('pt-entering');
    pinNav();
    var y = window.scrollY, rest = Math.max(0, body.scrollHeight - y - vh);
    body.style.transformOrigin = '50% ' + y + 'px';
    body.style.zIndex = 200;
    var a = body.animate([
      { transform: 'translateY(' + vh * 0.13 + 'px) scale(.88)', clipPath: 'inset(' + y + 'px 0 ' + rest + 'px 0 round 16px)' },
      { transform: 'translateY(0) scale(1)', clipPath: 'inset(' + y + 'px 0 ' + rest + 'px 0 round 0px)' }
    ], { duration: 700, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'both' });
    a.onfinish = function () { cleanup(); };
  }

  /* ---------- Tiles switcher: the screen breaks into a grid of tiles that twist away to the sides ----------
     Each tile is a copy of the page cut to one cell of the grid, so together they look exactly like the
     screen; the tiles part down the middle: the left half flies out to the left, the right half to the
     right, the middle first. Each tile turns like a card as it goes (outer edge away going forward, toward
     you going back), and some catch a brand-tinted gleam (Quark Blush on the left, CryoGlow on the right).
     Behind them the next page waits at 92% size, and grows into place once it has loaded.
     Speed: the tiles are built ahead while the pointer rests on a link (for a tap, as they go), and they
     take over the screen a few per frame, middle first, the real page still showing where a tile hasn't
     yet: so a click starts moving at once, and no frame has the whole grid to draw. */
  var CARD = 0.92;                               // size of the waiting page
  var prep = null;                               // tiles built ahead for the screen as it is now

  function gridSpec() {
    var vw = window.innerWidth, vh = window.innerHeight, phone = vw < 700;
    var cols = phone ? 6 : 12, rows = phone ? 10 : 8, xs = [], ys = [], i, j;
    if (MODE === 'logo') { cols = 1; rows = 1; }
    // whole-pixel cell edges, so neighbouring tiles meet without a seam
    for (i = 0; i <= cols; i++) xs.push(Math.round(vw * i / cols));
    for (j = 0; j <= rows; j++) ys.push(Math.round(vh * j / rows));
    var mainEl = body.querySelector('main'), cells = [];
    if (MODE === 'logo') cells = [-1, 1].map(function (sd, n) {   // logo switcher: two whole-screen copies, the left and right sides
      return { i: n, j: 0, box: { left: 0, right: vw, top: 0, bottom: vh }, side: sd, mid: 0 };
    });
    else for (j = 0; j < rows; j++) for (i = 0; i < cols; i++) {
      var cx = (xs[i] + xs[i + 1]) / 2;
      cells.push({ i: i, j: j, box: { left: xs[i], right: xs[i + 1], top: ys[j], bottom: ys[j + 1] },
        side: cx < vw / 2 ? -1 : 1, mid: Math.abs(cx - vw / 2) / (vw / 2) });
    }
    cells.sort(function (a, b) { return a.mid - b.mid; });          // middle first: the order they are built and leave
    return {
      vw: vw, vh: vh, y: window.scrollY, phone: phone, pageW: document.documentElement.clientWidth, cells: cells,
      pageBg: getComputedStyle(body).backgroundColor,
      navTop: nav ? nav.getBoundingClientRect().top + window.scrollY : 0,   // the fixed header, pinned in the copies
      sections: mainEl ? Array.prototype.map.call(mainEl.children, function (c) { var r = c.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, h: r.height }; }) : []
    };
  }

  // one tile: a copy of the page, shifted so this cell's piece shows, in a layer the size of the cell
  function buildCell(spec, cell) {
    var box = cell.box, page = document.createElement('div');
    page.className = 'pt-page';
    Object.assign(page.style, { left: -box.left + 'px', top: -(spec.y + box.top) + 'px', width: spec.pageW + 'px', background: spec.pageBg });
    Array.prototype.forEach.call(body.children, function (c) { if (!c.classList.contains('pt-layer') && !c.classList.contains('nav-echo') && !c.classList.contains('nav-beam')) page.appendChild(c.cloneNode(true)); });
    var m = page.querySelector('main');
    if (m) spec.sections.forEach(function (s, n) {   // only the sections this row shows are laid out and painted
      if ((s.bottom < box.top - 2 || s.top > box.bottom + 2) && m.children[n]) { m.children[n].style.height = s.h + 'px'; m.children[n].style.contentVisibility = 'hidden'; }
    });
    var nv = page.querySelector('.nav');
    if (nv) Object.assign(nv.style, { position: 'absolute', top: spec.navTop + 'px' });
    // nothing in a copy needs to run or stay hidden: drop scripts and hidden content (less to copy and lay out)
    page.querySelectorAll('script, [hidden], .team-bios').forEach(function (n) { n.remove(); });
    page.querySelectorAll('img').forEach(function (n) { n.decoding = 'sync'; n.loading = 'eager'; });
    page.querySelectorAll('[id]').forEach(function (n) { n.removeAttribute('id'); });
    page.querySelectorAll('.org-data').forEach(function (n) { n.style.display = 'none'; });   // in the hero's snapshot
    cell.gl = page.querySelector('.org-gl');     // filled with this cell's piece of the hero at the moment of the click
    if (cell.gl) cell.gl.style.visibility = 'hidden';
    var tile = layer('pt-tile');
    Object.assign(tile.style, { left: box.left + 'px', top: box.top + 'px', width: (box.right - box.left) + 'px', height: (box.bottom - box.top) + 'px',
      overflow: 'hidden', transformOrigin: '50% 50%', visibility: 'hidden', zIndex: 100 });
    tile.appendChild(page);
    cell.tile = tile;
  }

  function paintHero(cell, snap, hr) {
    var gl = cell.gl; if (!gl) return;
    if (!snap) { gl.style.visibility = ''; return; }      // no live hero: the copy shows the still image as it is
    var b = cell.box, l = Math.max(b.left, hr.left), t = Math.max(b.top, hr.top), r = Math.min(b.right, hr.right), bt = Math.min(b.bottom, hr.bottom);
    if (r <= l || bt <= t) { gl.style.display = 'none'; return; }
    var k = snap.canvas.width / hr.width, c = document.createElement('canvas');
    c.width = Math.max(1, Math.round((r - l) * k)); c.height = Math.max(1, Math.round((bt - t) * k));
    c.getContext('2d').drawImage(snap.canvas, (l - hr.left) * k, (t - hr.top) * k, c.width, c.height, 0, 0, c.width, c.height);
    c.className = 'org-gl';
    Object.assign(c.style, { left: (l - hr.left) + 'px', top: (t - hr.top) + 'px', width: (r - l) + 'px', height: (bt - t) + 'px', right: 'auto', bottom: 'auto' });
    gl.replaceWith(c); cell.gl = c;
  }

  // Build the tiles ahead, a few at a time between frames, while the pointer rests on a link.
  // Anything that changes the screen (scrolling, resizing, any change to the page) throws them away.
  function discardPrep() {
    if (!prep) return;
    prep.dead = true; prep.mo.disconnect(); clearTimeout(prep.timer);
    prep.spec.cells.forEach(function (c) { if (c.tile) c.tile.remove(); });
    prep = null;
  }
  function prepareTiles() {
    if (MODE === 'stack' || busy || prep) return;
    var p = { spec: gridSpec(), built: 0, dead: false };
    p.mo = new MutationObserver(function () { if (!busy) discardPrep(); });
    p.mo.observe(body, { subtree: true, childList: true, attributes: true, characterData: true });
    prep = p;
    (function chunk() {
      if (p.dead || busy) return;
      var t = performance.now();
      while (p.built < p.spec.cells.length && performance.now() - t < 6) buildCell(p.spec, p.spec.cells[p.built++]);
      if (p.built < p.spec.cells.length) p.timer = setTimeout(chunk, 16);
    })();
  }
  window.addEventListener('scroll', function () { if (prep && !busy) discardPrep(); }, { passive: true });
  window.addEventListener('resize', function () { if (prep && !busy) discardPrep(); });

  function leaveTiles(href) {
    if (busy) return; busy = true;
    var to = pageIndex(new URL(href, location.href)), from = pageIndex(location);
    var dir = from >= 0 && to >= 0 && to < from ? -1 : 1;            // back in the menu order: the tiles turn toward you
    var heroEl = document.querySelector('[data-organoid]');
    var snap = heroEl && heroEl.ptSnapshot ? heroEl.ptSnapshot() : null, hr = heroEl && heroEl.getBoundingClientRect();
    var p = prep;
    if (p) { p.mo.disconnect(); clearTimeout(p.timer); prep = null; }
    root.classList.add('pt-active', 'pt-tiles');
    // the tiles built ahead fit only the screen as it still is (hiding the scrollbar can change the width)
    if (p && (p.spec.y !== window.scrollY || p.spec.vw !== window.innerWidth || p.spec.vh !== window.innerHeight || p.spec.pageW !== document.documentElement.clientWidth)) {
      prep = p; p.dead = false; discardPrep(); p = null;
    }
    var spec = p ? p.spec : gridSpec(), cells = spec.cells, vw = spec.vw, phone = spec.phone;
    layer('pt-backdrop');
    var card = makeNext(href); card.style.visibility = ''; pending = null;
    card.classList.add('pt-card'); card.style.zIndex = 2; card.style.transform = 'scale(' + CARD + ')';

    // timing: the middle parts first and the gap widens to the edges, with a little randomness
    var SPREAD = phone ? 190 : 250;
    function rnd() { return Math.random(); }
    cells.forEach(function (c) {
      c.delay = c.mid * SPREAD + rnd() * 70;
      c.dur = (420 + rnd() * 140) * (phone ? 0.85 : 1);
    });
    var t0 = performance.now(), launched = 0, rank = 0, ends = [];

    function launch(c) {
      var w = c.box.right - c.box.left, h = c.box.bottom - c.box.top, s = c.side;
      paintHero(c, snap, hr);
      c.tile.style.visibility = '';
      var wait = Math.max(0, c.delay - (performance.now() - t0)), z = 1000 + rank++;
      // out past its own edge of the screen, drifting a little up or down
      var dx = s < 0 ? -(c.box.right + w * 0.4 + 40 + rnd() * 60) : vw - c.box.left + w * 0.4 + 40 + rnd() * 60;
      var dy = (rnd() - 0.5) * h * 0.5 + dir * h * 0.15;
      // turn like a card: rotateY(+) sends the right edge away, so the outer edge goes away with s * angle
      var ry = s * dir * (40 + rnd() * 25), rz = s * (1 + rnd() * 4) * (rnd() < 0.75 ? 1 : -1);
      // a leaving tile passes in front of those still in place
      setTimeout(function () { c.tile.style.zIndex = z; }, wait);
      c.tile.animate([
        { transform: 'perspective(1400px) translate3d(0,0,0) rotateY(0deg) rotateZ(0deg)' },
        { transform: 'perspective(1400px) translate3d(' + dx + 'px,' + dy + 'px,0) rotateY(' + ry + 'deg) rotateZ(' + rz + 'deg)' }
      ], { duration: c.dur, delay: wait, easing: 'cubic-bezier(.45,0,.8,.4)', fill: 'forwards' });
      ends.push(performance.now() + wait + c.dur);
      // the gleam, on one tile in four in a staggered pattern: a tinted band of light that sweeps outward
      // across the tile, brightest as it turns most
      if ((c.i + 2 * c.j) % 4 === 0) {
        var g = document.createElement('span');
        g.className = 'pt-gleam ' + (s < 0 ? 'is-blush' : 'is-cryo');
        Object.assign(g.style, { left: 0, top: 0, width: w + 'px', height: h + 'px' });
        c.tile.appendChild(g);
        g.animate([
          { transform: 'translateX(' + (-s * w * 1.1) + 'px)', opacity: 0 },
          { transform: 'translateX(' + (-s * w * 0.1) + 'px)', opacity: 0.65, offset: 0.55 },
          { transform: 'translateX(' + (s * w * 1.1) + 'px)', opacity: 0.2 }
        ], { duration: c.dur, delay: wait, easing: 'ease-in-out', fill: 'both' });
      }
      launched++;
    }
    // until every tile is ready, the page itself stays visible except where a tile already covers it
    function holes() {
      if (launched >= cells.length) { body.style.clipPath = ''; body.style.visibility = 'hidden'; return; }
      var d = 'M0 0H' + spec.pageW + 'V' + body.scrollHeight + 'H0Z';
      for (var n = 0; n < launched; n++) { var b = cells[n].box; d += 'M' + b.left + ' ' + (b.top + spec.y) + 'H' + b.right + 'V' + (b.bottom + spec.y) + 'H' + b.left + 'Z'; }
      body.style.clipPath = 'path(evenodd, "' + d + '")';
    }
    function done() {
      setTimeout(function () { leaveNow(href, to); }, Math.max(0, Math.max.apply(null, ends) - performance.now()));
    }
    // a few tiles go each frame, middle first (each frame then only has a few new tiles to draw);
    // tiles not built ahead are built as they go
    var BATCH = phone ? 12 : 16;
    (function step() {
      if (!busy) return;
      for (var n = 0; n < BATCH && launched < cells.length; n++) {
        var c = cells[launched];
        if (!c.tile) buildCell(spec, c);
        launch(c);
      }
      holes();
      if (launched < cells.length) requestAnimationFrame(step); else done();
    })();
  }

  /* ---------- Logo switcher: a fissure in the shape of the Replicam mark opens, the two sides part along its diagonal ----------
     A fissure in the shape of a large Replicam mark opens in the middle of the screen, showing the next page early,
     while a see-through Quark Blush mark over it pulses once and fades; a moment later the page splits along the
     mark's own diagonal and the two sides fly off to the left and right, turning like the tiles do. Behind them the
     next page waits at 92% size and grows into place, as with the tiles.
     The two sides are whole-screen copies of the page (built ahead on hover, like the tiles), each cut to its side of
     the seam, with the mark's shape cut out of it. */
  // the mark (from favicon.svg), in its 32×32 box; its centre, size and the slope of its diagonal (ball to ball)
  var MARK = 'M19.0855 15.3808C19.5964 15.2652 19.9845 15.1183 20.4269 14.6859C20.775 14.3463 21.2259 13.5957 21.0775 12.6854C21.0333 12.4128 20.7508 11.1914 19.4308 10.8033C18.2565 10.458 17.3261 10.2482 16.6098 9.52332C15.9177 8.8227 15.9477 8.34468 15.4882 6.60955C15.0173 4.82876 13.3977 4.75456 12.8255 4.83875C11.9051 4.9743 11.0518 5.69918 10.8963 6.77079C10.8107 7.36154 10.8963 8.90404 12.8483 9.45483C13.5889 9.66316 14.4679 9.78016 15.3826 10.6235C16.1546 11.3355 16.3444 12.2402 16.3829 12.8794C16.44 13.7955 15.9905 14.7173 15.2742 15.4165C14.3695 16.2998 13.3235 16.5452 12.8655 16.6237C12.2034 16.7378 11.243 17.1202 10.9362 18.3873C10.7122 19.3134 11.1531 20.2024 11.624 20.6133C11.9465 20.8959 12.3874 21.1413 13.0524 21.3011C13.4448 21.3953 14.5578 21.6122 15.3826 22.4769C16.2074 23.3402 16.3843 24.8185 16.4742 25.2109C16.9166 27.1372 18.5675 27.2499 19.1583 27.1629C19.6563 27.0887 20.1058 26.8518 20.4497 26.5079C20.7922 26.1626 21.0305 25.7131 21.1047 25.2166C21.1917 24.6258 21.0733 23.0605 19.2425 22.5282C18.3706 22.2743 17.0393 22.0759 16.2887 21.0328C15.2656 19.6073 15.5082 17.8151 16.283 16.9019C17.1563 15.8717 18.1951 15.5849 19.0841 15.3851L19.0855 15.3808Z';
  var MARK_C = [16.05, 16.0], MARK_H = 22.5, MARK_W = 10.36, MARK_K = 0.337;
  function markPath(cx, cy, sc) {                // the mark centred on (cx, cy), sc screen pixels per unit
    var n = 0;
    return MARK.replace(/-?\d*\.?\d+/g, function (v) {
      var r = n++ % 2 ? cy + (v - MARK_C[1]) * sc : cx + (v - MARK_C[0]) * sc;
      return r.toFixed(1);
    });
  }

  function leaveLogo(href) {
    if (busy) return; busy = true;
    var to = pageIndex(new URL(href, location.href)), from = pageIndex(location);
    var dir = from >= 0 && to >= 0 && to < from ? -1 : 1;            // back in the menu order: the sides turn toward you
    var heroEl = document.querySelector('[data-organoid]');
    var snap = heroEl && heroEl.ptSnapshot ? heroEl.ptSnapshot() : null, hr = heroEl && heroEl.getBoundingClientRect();
    var p = prep;
    if (p) { p.mo.disconnect(); clearTimeout(p.timer); prep = null; }
    root.classList.add('pt-active', 'pt-tiles');
    if (p && (p.spec.y !== window.scrollY || p.spec.vw !== window.innerWidth || p.spec.vh !== window.innerHeight || p.spec.pageW !== document.documentElement.clientWidth)) {
      prep = p; p.dead = false; discardPrep(); p = null;
    }
    var spec = p ? p.spec : gridSpec(), vw = spec.vw, vh = spec.vh;
    layer('pt-backdrop');
    var card = makeNext(href); card.style.visibility = ''; pending = null;
    card.classList.add('pt-card'); card.style.zIndex = 2; card.style.transform = 'scale(' + CARD + ')';

    // the mark: 62% of the screen height (narrow screens: 55% of the width), in the middle
    var sc = Math.min(vh * 0.62 / MARK_H, vw * 0.55 / MARK_W), cx = vw / 2, cy = vh / 2, mark = markPath(cx, cy, sc), E = 300;
    function seamX(y) { return cx + MARK_K * (y - cy); }             // the seam runs along the mark's diagonal
    var O = 2, sides = [                                            // the sides overlap by a few pixels: no hairline at the seam
      'M' + -E + ' ' + -E + 'H' + (seamX(-E) + O) + 'L' + (seamX(vh + E) + O) + ' ' + (vh + E) + 'H' + -E + 'Z',
      'M' + (seamX(-E) - O) + ' ' + -E + 'H' + (vw + E) + 'V' + (vh + E) + 'H' + (seamX(vh + E) - O) + 'Z'
    ];
    var frame = 'M' + -E + ' ' + -E + 'H' + (vw + E) + 'V' + (vh + E) + 'H' + -E + 'Z', inners = [];
    function hole(q) { return 'path(evenodd, "' + frame + markPath(cx, cy, sc * q) + '")'; }   // the fissure at size q
    spec.cells.forEach(function (c, n) {
      if (!c.tile) buildCell(spec, c);
      paintHero(c, snap, hr);
      var w = document.createElement('div');                       // inner layer: the page with the mark cut out
      w.style.cssText = 'position:absolute;inset:0;overflow:hidden';
      w.style.clipPath = hole(0.04);
      inners.push(w);
      while (c.tile.firstChild) w.appendChild(c.tile.firstChild);
      c.tile.appendChild(w);
      // the page copy is its own layer: as the fissure opens only its outline is redrawn, never the page itself
      // (redrawing a whole page every frame made Chrome skip frames, so the next page flickered through)
      if (w.firstChild) w.firstChild.style.willChange = 'transform';
      // outer layer: this side of the seam. Until the sides move apart the left copy covers the whole screen
      // under the right one, so there is no seam to see (Safari otherwise shows a hairline there)
      if (n === 1) c.tile.style.clipPath = 'path("' + sides[1] + '")';
      c.tile.style.transformOrigin = '50% 50%';
      c.tile.style.zIndex = 1000 + n;
      c.tile.style.visibility = '';
    });
    body.style.visibility = 'hidden';
    var m = layer('pt-mark');
    m.innerHTML = '<svg width="' + vw + '" height="' + vh + '" viewBox="0 0 ' + vw + ' ' + vh + '" aria-hidden="true"><path d="' + mark + '"/></svg>';
    // the mark is Quark Blush or CryoGlow at random, but never the same colour three switches running
    // (the last two colours are kept for the visit, since each switch loads a new page)
    var hist = '';
    try { hist = sessionStorage.getItem('pt-mark-hist') || ''; } catch (e) {}
    var cryo = Math.random() < 0.5;
    if (hist === 'bb') cryo = true; else if (hist === 'cc') cryo = false;
    try { sessionStorage.setItem('pt-mark-hist', (hist + (cryo ? 'c' : 'b')).slice(-2)); } catch (e) {}
    if (cryo) m.classList.add('is-cryo');
    m.style.transformOrigin = cx + 'px ' + cy + 'px';

    // the fissure opens from a sliver to the full mark (each frame redraws the outline of the two copies' cut-out)
    var FD = 220, f0 = performance.now();
    (function open(now) {
      var t = Math.min(1, (now - f0) / FD), q = 0.04 + 0.96 * easeOut(t);
      var h = hole(q);
      inners.forEach(function (w) { w.style.clipPath = h; });
      if (t < 1 && busy) requestAnimationFrame(open);
    })(f0);
    // over it, a see-through Quark Blush mark pulses once and fades
    var MD = 420;
    m.animate([
      { transform: 'scale(.9)', opacity: 0 },
      { transform: 'scale(1.06)', opacity: cryo ? 0.8 : 0.55, offset: 0.3 },   // the paler CryoGlow needs more to show over the cyan heroes
      { transform: 'scale(1.16)', opacity: 0 }
    ], { duration: MD, easing: 'ease-out', fill: 'forwards' });
    // then the sides part along the seam: the left goes left and a little down, the right right and a little up,
    // each turning like a card (outer edge away going forward, toward you going back)
    var SD = 460, SDEL = 230, reach = vw / 2 + MARK_K * vh / 2;
    setTimeout(function () { if (busy) spec.cells[0].tile.style.clipPath = 'path("' + sides[0] + '")'; }, SDEL);   // the left copy takes its side as they part
    spec.cells.forEach(function (c) {
      var s = c.side, dx = s * (reach + vw * 0.3), dy = -s * vh * 0.1;
      c.tile.animate([
        { transform: 'perspective(1600px) translate3d(0,0,0) rotateY(0deg) rotateZ(0deg)' },
        { transform: 'perspective(1600px) translate3d(' + dx + 'px,' + dy + 'px,0) rotateY(' + s * dir * 38 + 'deg) rotateZ(' + s * 4 + 'deg)' }
      ], { duration: SD, delay: SDEL, easing: 'cubic-bezier(.45,0,.8,.4)', fill: 'forwards' });
    });
    // leave once the sides are off screen, with only the waiting page showing (see leaveNow)
    setTimeout(function () { leaveNow(href, to); }, Math.max(MD, SDEL + SD));
  }

  // Go to the next page once the pieces are off screen. They are hidden first: Safari can repaint a leaving
  // page while the next one loads, and pieces still in the page then flash back on screen in mid-flight.
  function leaveNow(href, to) {
    document.querySelectorAll('.pt-tile, .pt-mark').forEach(function (el) { el.getAnimations().forEach(function (a) { a.cancel(); }); el.style.display = 'none'; });
    try { sessionStorage.setItem('pt-enter', JSON.stringify({ to: to, mode: 'tiles' })); } catch (e) {}
    window.location.href = href;
    // if the navigation never happens (offline, stopped), put the page back
    setTimeout(function () { try { sessionStorage.removeItem('pt-enter'); } catch (e) {} cleanup(); }, 5000);
  }

  function enterTiles() {
    var vh = window.innerHeight;
    root.classList.add('pt-active');
    layer('pt-backdrop');
    var target = location.hash && hashTarget();
    if (target) {
      for (var top = 0, n = target; n && n !== body; n = n.offsetParent) top += n.offsetTop;
      window.scrollTo({ top: top, behavior: 'instant' });
    }
    document.querySelectorAll('.reveal').forEach(function (el) {
      var r = el.getBoundingClientRect();
      el.style.transition = 'none';
      if (r.top < vh * 1.1 && r.bottom > 0) el.classList.add('is-in');
      requestAnimationFrame(function () { requestAnimationFrame(function () { el.style.transition = ''; }); });
    });
    pinNav();
    var y = window.scrollY, rest = Math.max(0, body.scrollHeight - y - vh);
    body.style.transformOrigin = '50% ' + (y + vh / 2) + 'px';
    body.style.zIndex = 200;
    root.classList.remove('pt-entering', 'pt-tiles');
    var a = body.animate([
      { transform: 'scale(' + CARD + ')', clipPath: 'inset(' + y + 'px 0 ' + rest + 'px 0 round 16px)' },
      { transform: 'scale(1)', clipPath: 'inset(' + y + 'px 0 ' + rest + 'px 0 round 0px)' }
    ], { duration: 400, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'both' });
    a.onfinish = function () { cleanup(); };
  }

  // the element a #link points at, if any (a malformed # in the address must not stop the page arriving)
  function hashTarget() {
    try { return location.hash.length > 1 ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null; } catch (e) { return null; }
  }

  function cleanup() {
    body.getAnimations().forEach(function (a) { a.cancel(); });
    body.style.transformOrigin = ''; body.style.transform = ''; body.style.clipPath = ''; body.style.zIndex = ''; body.style.visibility = '';
    if (nav && !nav.classList.contains('is-docked')) { nav.style.position = ''; nav.style.top = ''; }
    document.querySelectorAll('.pt-layer').forEach(function (el) { el.remove(); });
    root.classList.remove('pt-active', 'pt-entering', 'pt-tiles');
    if (prep) { prep.dead = true; prep.mo.disconnect(); clearTimeout(prep.timer); prep = null; }
    busy = false; pending = null;
  }

  // Internal page links get the transition
  function samePath(p) { return p.replace(/\/index\.html?$/i, '/'); }
  function pageLink(target) {
    var a = target && target.closest && target.closest('a[href]');
    if (!a || (a.target && a.target !== '_self')) return null;
    var raw = a.getAttribute('href');
    if (!raw || raw.charAt(0) === '#' || /^(mailto:|tel:|javascript:)/i.test(raw)) return null;
    var url = new URL(a.href, location.href);
    if (location.protocol === 'file:' ? url.protocol !== 'file:' : url.origin !== location.origin) return null;
    if (samePath(url.pathname) === samePath(location.pathname)) return null;   // same page ("/" and "/index.html" are one page), let anchors scroll
    if (!/\.html?$|\/$/.test(url.pathname)) return null;
    return url.href;
  }
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    // a link to the page we are already on (no anchor): go to the top instead of reloading
    var same = e.target.closest && e.target.closest('a[href]');
    if (same && !same.hash && same.getAttribute('href').charAt(0) !== '#' && (!same.target || same.target === '_self') &&
        same.protocol === location.protocol && same.host === location.host && samePath(same.pathname) === samePath(location.pathname)) {
      e.preventDefault(); window.scrollTo({ top: 0 }); return;
    }
    var href = pageLink(e.target); if (!href) return;
    e.preventDefault();
    leave(href, e);
  });
  // Preload the destination's preview when a link is hovered for a moment or focused: not on touch
  // (it would fire while scrolling) and not when the visitor asked to save data
  var saveData = navigator.connection && navigator.connection.saveData, hoverT = 0;
  if (!saveData) {
    document.addEventListener('pointerover', function (e) {
      clearTimeout(hoverT);
      if (busy || e.pointerType === 'touch') return;
      var href = pageLink(e.target);
      if (href) hoverT = setTimeout(function () { if (!busy) { makeNext(href); prepareTiles(); } }, 120);
    }, { passive: true });
    ['focusin', 'pointerdown'].forEach(function (type) {      // pressing starts the preview at once, ahead of the click
      document.addEventListener(type, function (e) {
        if (busy || e.pointerType === 'touch') return;      // a touch may be the start of a scroll
        var href = pageLink(e.target); if (href) { makeNext(href); prepareTiles(); }
      }, { passive: true });
    });
  }

  // Coming back via the back button restores a frozen page: reset it
  window.addEventListener('pageshow', function (e) { if (e.persisted) cleanup(); });

  var info = null;
  try { var raw = sessionStorage.getItem('pt-enter'); sessionStorage.removeItem('pt-enter'); if (raw) info = JSON.parse(raw); } catch (e) {}
  // if anything goes wrong while arriving, show the page as it is rather than leave it shrunk and unscrollable
  if (info) { try { enter(info); } catch (e) { cleanup(); } } else root.classList.remove('pt-entering');
})();

/* ---------- Team: press a person to open their bio under their row ----------
   One requestAnimationFrame loop drives the drawer's height, the slide of its content and any scroll
   compensation together, on one easing curve, so nothing drifts apart or jumps. */
(function () {
  var team = document.querySelector('[data-team]');
  if (!team) return;
  var panel = team.querySelector('.team-bio'), notch = panel.querySelector('.team-bio-notch'), inner = panel.querySelector('.team-bio-inner');
  var nameEl = panel.querySelector('.team-bio-name'), roleEl = panel.querySelector('.team-bio-role'), textEl = panel.querySelector('.team-bio-text');
  var members = Array.prototype.slice.call(team.querySelectorAll('.member'));
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var D = reduce ? 0 : 620;
  var openCard = null, running = [];
  team.style.overflowAnchor = 'none';                       // we manage scroll ourselves

  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }   // smooth cubic in-out
  function rowEnd(card) {
    var top = card.offsetTop, last = card;
    members.forEach(function (m) { if (m.offsetTop === top) last = m; });
    return last;
  }
  function notchTo(card, instant) {
    // centre under the person's full name (titles included), measured from the text itself
    var tr = team.getBoundingClientRect(), nm = card.querySelector('.member-name');
    var rg = document.createRange(); rg.selectNodeContents(nm);
    var rs = Array.prototype.slice.call(rg.getClientRects());
    var l = Math.min.apply(null, rs.map(function (r) { return r.left; })), rr = Math.max.apply(null, rs.map(function (r) { return r.right; }));
    var x = Math.round((l + rr) / 2 - tr.left - 10);
    if (instant) { notch.style.transition = 'none'; notch.style.transform = 'translateX(' + x + 'px) rotate(45deg)'; void notch.offsetWidth; notch.style.transition = ''; }
    else notch.style.transform = 'translateX(' + x + 'px) rotate(45deg)';
  }
  function fill(card) {
    nameEl.textContent = card.querySelector('.member-name').textContent;
    roleEl.textContent = card.querySelector('.member-role').textContent;
    var src = document.getElementById(card.getAttribute('data-bio'));
    textEl.innerHTML = src ? src.innerHTML : '';
  }
  function setActive(card) {
    members.forEach(function (m) {
      var on = m === card;
      m.classList.toggle('is-active', on);
      if (m.hasAttribute('aria-expanded')) m.setAttribute('aria-expanded', on ? 'true' : 'false');
    });
  }
  function naturalH(p) { var keep = p.style.height; p.style.height = 'auto'; var h = p.getBoundingClientRect().height; p.style.height = keep; return h; }
  function stopAll() { running.forEach(function (r) { r.stopped = true; }); running = []; }

  // drive one drawer: height from→to, content (box + lip) slides with the opening edge, optional opacity
  // and a scroll offset that is applied in the same frame
  function drive(p, from, to, opts) {
    var full = opts.full, clip = p.querySelector('.team-bio-clip'), box = p.querySelector('.team-bio-inner');
    var job = { stopped: false }; running.push(job);
    function set(e) {
      var h = from + (to - from) * e;
      p.style.height = h + 'px';
      clip.style.transform = opts.slide ? 'translateY(' + (h - full) + 'px)' : '';
      if (opts.fade) box.style.opacity = opts.fade[0] + (opts.fade[1] - opts.fade[0]) * e;
      if (opts.scroll) window.scrollTo({ top: opts.scroll[0] + (opts.scroll[1] - opts.scroll[0]) * e, behavior: 'instant' });   // instant: the site's smooth scrolling would lag behind
    }
    if (!D) { set(1); if (opts.done) opts.done(); return; }
    var t0 = performance.now();
    set(0);
    requestAnimationFrame(function step(now) {
      if (job.stopped) return;
      var t = Math.min(1, (now - t0) / (opts.dur || D));
      set(ease(t));
      if (t < 1) requestAnimationFrame(step);
      else { clip.style.transform = ''; box.style.opacity = ''; if (opts.done) opts.done(); }
    });
  }

  // how far to scroll so the pressed card's top stays below the header and its drawer fits on screen
  function viewDelta(cardTop, cardH, drawerH) {
    var vh = window.innerHeight, top = 96, bottom = vh - 24;
    if (cardTop < top) return cardTop - top;
    var over = cardTop + cardH + drawerH - bottom;
    return over > 0 ? Math.min(over, cardTop - top) : 0;
  }
  function open(card) {
    stopAll();
    var vh = window.innerHeight, y0 = window.scrollY;

    if (openCard && rowEnd(openCard) === rowEnd(card)) {             // same row: resize to the new bio
      var hA = panel.getBoundingClientRect().height;
      fill(card); setActive(card); openCard = card; notchTo(card, false);
      var hB = naturalH(panel);
      var d0 = viewDelta(card.getBoundingClientRect().top, card.offsetHeight, hB);
      drive(panel, hA, hB, { full: hB, scroll: Math.abs(d0) > 1 ? [y0, Math.max(0, y0 + d0)] : null, done: function () { panel.style.height = 'auto'; } });
      if (D) inner.animate([{ opacity: .4 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' });
      return;
    }

    var old = null, oldH = 0, oldAbove = false;
    if (openCard) {                                                  // an open drawer elsewhere closes as a copy
      oldH = panel.getBoundingClientRect().height;
      oldAbove = panel.getBoundingClientRect().top < card.getBoundingClientRect().top;
      old = panel.cloneNode(true); old.removeAttribute('id'); old.setAttribute('aria-hidden', 'true');
      old.querySelectorAll('[id]').forEach(function (n) { n.removeAttribute('id'); });
      team.insertBefore(old, panel);
    }
    fill(card); setActive(card); openCard = card;
    panel.hidden = false; panel.style.height = '0px';
    var end = rowEnd(card);
    if (end.nextElementSibling !== panel) team.insertBefore(panel, end.nextElementSibling);
    notchTo(card, true);
    var full = naturalH(panel);

    // scroll: keep the pressed card still while a drawer above it closes, and bring the new drawer into view
    var yEnd = y0 - (oldAbove ? oldH : 0);                     // keeps the pressed card still while a drawer above closes
    yEnd += viewDelta(card.getBoundingClientRect().top, card.offsetHeight, full);
    var scroll = Math.abs(yEnd - y0) > 1 ? [y0, Math.max(0, yEnd)] : null;

    if (old) drive(old, oldH, 0, { full: oldH, slide: true, fade: [1, .35], done: function () { old.remove(); } });
    drive(panel, 0, full, { full: full, slide: true, fade: [.35, 1], scroll: scroll, done: function () { panel.style.height = 'auto'; } });
  }

  function close(focusBack) {
    if (!openCard) return;
    stopAll();
    var card = openCard; openCard = null;
    setActive(null);
    var h = panel.getBoundingClientRect().height;
    drive(panel, h, 0, { full: h, slide: true, fade: [1, .35], dur: D * 0.85, done: function () {
      if (openCard) return;
      panel.hidden = true; panel.style.height = '0px';
    } });
    if (focusBack) card.focus();
  }

  members.forEach(function (m) {
    if (!m.hasAttribute('data-bio')) return;
    m.addEventListener('click', function () { if (openCard === m) close(false); else open(m); });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && openCard) close(true); });
  // a press anywhere outside the drawer closes it (pressing another person with a bio switches instead)
  document.addEventListener('click', function (e) {
    if (!openCard || panel.contains(e.target)) return;
    if (e.target.closest && e.target.closest('button.member[data-bio]')) return;
    close(false);
  });
  var rt; window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () {
      if (!openCard) return;
      var end = rowEnd(openCard);
      if (end.nextElementSibling !== panel) team.insertBefore(panel, end.nextElementSibling);
      notchTo(openCard, true); panel.style.height = 'auto';
    }, 100);
  });
})();
