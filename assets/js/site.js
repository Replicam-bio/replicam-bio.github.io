/* Replicam — site interactions: nav, reveals, page switcher, team bios */
if (/[?&]pt-preview\b/.test(location.search)) document.documentElement.classList.add('pt-preview');

/* Pages are changed in place (see the page switcher): the parts of the site that belong to one page are set up
   by bootPage() and register anything that outlives their elements (window/document listeners, observers) here,
   so it can all be taken down before the next page's content goes in. */
var ReplicamPage = (function () {
  var offs = [];
  return {
    on: function (t, type, fn, o) {
      if (t.addEventListener) { t.addEventListener(type, fn, o); offs.push(function () { t.removeEventListener(type, fn, o); }); }
      else if (t.addListener) { t.addListener(fn); offs.push(function () { t.removeListener(fn); }); }   // older Safari media queries
    },
    keep: function (ob) { offs.push(function () { ob.disconnect(); }); return ob; },
    end: function () { offs.splice(0).forEach(function (f) { try { f(); } catch (e) {} }); }
  };
})();
function bootPage() { pageNav(); pageTeam(); pagePanels(); }

// The big panel pictures (Technology) are fetched shortly after the page is up, not when they scroll into view,
// so they are complete by the time you reach them. Not in the page-switch preview, which only shows the top.
function pagePanels() {
  if (document.documentElement.classList.contains('pt-preview')) return;
  if (navigator.connection && navigator.connection.saveData) return;     // the visitor asked to save data
  var imgs = document.querySelectorAll('.panel-media img[loading="lazy"]');
  if (!imgs.length) return;
  setTimeout(function () {
    Array.prototype.forEach.call(imgs, function (im) { if (im.isConnected) { im.loading = 'eager'; if (im.decode) im.decode().catch(function () {}); } });
  }, 1200);
}

function pageNav() {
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
    // 'move' (optional) puts the bar in a new place as part of the same change: everything is measured before it
    // and after it, so the bar's pieces travel from where they were on screen to where they end up
    function setCompact(c, instant, move) {
      if (c === compact) { if (move) move(); return; }
      var animate = !instant && compact !== null && !reduce && !!bg.animate;
      compact = c;
      if (!animate) { cleanup(); if (move) move(); nav.classList.toggle('is-compact', c); placeBg(); return; }
      cleanup();
      var first = bar.getBoundingClientRect(), us = units();
      var before = us.map(box), logoBefore = box(logo);
      var logoImgBefore = logoBefore ? logo.querySelector('img').getBoundingClientRect() : null;
      if (move) move();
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
            // (not when the bar is also changing place: the corner logo is then somewhere else already, and
            // showing it for a frame made the logo flash at the wrong spot)
            if (!move) {
              logo.style.visibility = 'visible';
              requestAnimationFrame(function () { requestAnimationFrame(function () { logo.style.visibility = ''; }); });
            }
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
    // Where the bar is ('pos'):
    //  · desktop: 'top' (pinned at the top of the screen, compact after the hero) or 'dock' (in the footer)
    //  · phones and tablets (up to 1100 px wide): 'top' (part of the page, scrolls away with it), 'float' (compact,
    //    pinned at the bottom of the screen within reach of a thumb, after the hero) or 'dock' (in the footer)
    // Docking: when the footer comes into view, the full bar takes the place of the footer's own logo, links and
    // Contact button (a slot the bar's size is made for it). In the page ('dock', and 'top' on phones) the bar is
    // positioned absolutely, so it scrolls with the page like part of it.
    var phoneMq = window.matchMedia('(max-width: 1100px)');
    function phone() { return phoneMq.matches; }
    var foot = document.querySelector('.footer'), slot = null, pos = null, flight = null, started = false;
    if (foot) {
      slot = document.createElement('div'); slot.className = 'footer-dock'; slot.setAttribute('aria-hidden', 'true');
      foot.insertBefore(slot, foot.firstChild);
      document.documentElement.classList.add('has-dock');
    }
    // from layout offsets, not measured on screen: an arriving page is still scaled down, and a measured
    // position would be scaled too (a bar docked on arrival, after Back, would sit in the wrong place)
    function slotTop() { for (var t = 0, n = slot; n && n !== document.body; n = n.offsetParent) t += n.offsetTop; return t; }
    function wantPos() {
      var y = window.scrollY, vh = window.innerHeight;
      if (slot) {                                                  // in: the slot is fully in view; out: it has left it
        var st = slotTop() - y;
        if (pos === 'dock' ? st < vh + 24 : st + slot.offsetHeight < vh - 8) return 'dock';
      }
      if (!phone()) return 'top';
      // phones: down to the bottom as soon as the bar at the top starts to scroll away, so there is always a bar
      // on screen (the leaving one shimmers out while still partly visible); back into the page at the very top
      if (pos === 'float' || pos === 'dock') return y < 12 ? 'top' : 'float';
      return y > 32 ? 'float' : 'top';
    }
    function place(p) {
      nav.classList.toggle('is-docked', p === 'dock');
      nav.classList.toggle('is-bottom', p === 'float');
      nav.classList.toggle('is-inpage', p === 'dock' || (p === 'top' && phone()));
      if (p === 'dock') { nav.style.position = 'absolute'; nav.style.top = slotTop() + 'px'; }
      else if (p === 'top' && phone()) { nav.style.position = 'absolute'; nav.style.top = '16px'; }
      else { nav.style.position = ''; nav.style.top = ''; }
      nav.style.bottom = '';
    }
    function compactFor(p) { return p === 'float' || (p === 'top' && !phone() && window.scrollY > threshold()); }
    // Moving between places: a transporter effect (the old bar dissolves in a shimmer, the new one materialises),
    // except on phones between the bottom of the screen and the footer, which are next to each other: there the
    // bar moves down and grows into the footer (and back). Reduced motion: a quick fade.
    var beam = null;
    function setPos(p) {
      var prev = pos; pos = p;
      if (flight) { flight.cancel(); flight = null; }
      if (beam) beam.stop();
      nav.classList.remove('is-open'); var tg = nav.querySelector('.nav-toggle'); if (tg) tg.setAttribute('aria-expanded', 'false');
      var animate = started && prev !== null && !!nav.animate;
      var slide = animate && !reduce && phone() && ((prev === 'float' && p === 'dock') || (prev === 'dock' && p === 'float'));
      var useBeam = animate && !reduce && !slide;
      var echo = useBeam ? beamEcho() : null;                     // a copy of the bar where it was, to dissolve
      // (slide: the move and the change of size are one animation, measured before the bar changes place; done
      // separately, the bar's pieces jumped sideways for a moment as it left the footer)
      setCompact(compactFor(p), !slide, function () { place(p); });
      if (useBeam) { beam = beamUp(echo); return; }
      if (!slide && animate) {
        flight = nav.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
      }
      if (flight) flight.onfinish = function () { flight = null; };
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
      // on phones the leaving bar scrolls away with the page, so the new one starts appearing sooner than on a
      // desktop, though still a moment after the old one begins to dissolve
      var OUT = [0, 500], IN = phone() ? [180, 880] : [380, 1000];
      // the sparkles at the destination carry on for half a second after the bar has arrived
      var SPARK = [IN[0], IN[0] + 0.8 * (IN[1] - IN[0]) + 500], T = SPARK[1];
      var col = Math.random() < 0.5 ? [142, 238, 255] : [253, 146, 163];   // CryoGlow or Quark Blush, at random
      var cv = document.createElement('canvas'); cv.className = 'nav-beam'; cv.setAttribute('aria-hidden', 'true');
      document.body.appendChild(cv);
      var dpr = Math.min(window.devicePixelRatio || 1, 2), ctx = cv.getContext('2d');
      // the canvas is sized to the visible window in pixels. (Sized by CSS to 100vh it was taller than the visible
      // area on iPhones, where 100vh counts the space under Safari's toolbar: the drawing was stretched and the
      // sparkles around the bar at the bottom of the screen landed below it, out of sight)
      function size() {
        cv.width = Math.round(window.innerWidth * dpr); cv.height = Math.round(window.innerHeight * dpr);
        cv.style.width = window.innerWidth + 'px'; cv.style.height = window.innerHeight + 'px';
      }
      size();
      function specks(n) { var a = []; for (var i = 0; i < n; i++) a.push({ u: Math.random(), v: Math.random(), r: 0.6 + Math.random() * 1.6, ph: Math.random() * 6.28, sp: 6 + Math.random() * 10, dr: (Math.random() - 0.5) * 0.25 }); return a; }
      var groups = [{ el: echo, span: OUT, out: true }, { el: nav, span: SPARK, out: false }];
      // on phones the bar is small and only one end of the trip is on screen: more and larger specks, spilling a
      // little past the bar, so the effect reads as strongly as on a desktop
      var ph = phone(), big = ph ? 1.5 : 1, pad = ph ? 12 : 0;
      groups.forEach(function (g) { g.parts = parts(g.el).map(function (p) { var w = p.offsetWidth; return { el: p, s: specks(Math.max(ph ? 110 : 30, Math.round(w / 5))) }; }); });
      // the bars themselves: the old one brightens, blurs and fades; the new one arrives bright and blurred, then settles
      var aOut = echo.animate([
        { opacity: 1, filter: 'brightness(1) blur(0px)' },
        { opacity: 1, filter: 'brightness(1.6) blur(0px)', offset: 0.3 },
        { opacity: 0, filter: 'brightness(2.2) blur(3px)' }
      ], { duration: OUT[1] - OUT[0], easing: 'ease-in', fill: 'forwards' });
      var aIn = nav.animate([
        { opacity: 0, filter: 'brightness(2.2) blur(3px)' },
        { opacity: 0, filter: 'brightness(2.2) blur(3px)', offset: phone() ? 0.08 : 0.2 },
        { opacity: 1, filter: 'brightness(1.5) blur(0px)', offset: phone() ? 0.55 : 0.75 },
        { opacity: 1, filter: 'brightness(1) blur(0px)' }
      ], { duration: IN[1] - IN[0], delay: IN[0], easing: 'ease-out', fill: 'backwards' });
      var t0 = performance.now(), raf = 0, done = false;
      function env(t, span, tail) {                              // 0 → 1 → 0 over the span
        var k = (t - span[0]) / (span[1] - span[0]); if (k <= 0 || k >= 1) return 0;
        // tail: a quick rise to full in the first quarter, then a long, slow fade (the arriving bar's sparkles)
        if (tail) return k < 0.25 ? Math.sin(Math.PI / 2 * k / 0.25) : Math.cos(Math.PI / 2 * (k - 0.25) / 0.75);
        return Math.sin(Math.PI * Math.min(1, k * 1.25));
      }
      function frame(now) {
        if (done) return;
        var t = now - t0;
        if (t >= T) { stop(); return; }
        if (cv.width !== Math.round(window.innerWidth * dpr) || cv.height !== Math.round(window.innerHeight * dpr)) size();
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalCompositeOperation = 'lighter';
        groups.forEach(function (g) {
          var e = env(t, g.span, !g.out); if (!e) return;
          var k = (t - g.span[0]) / (g.span[1] - g.span[0]);
          g.parts.forEach(function (p) {
            var r = p.el.getBoundingClientRect(); if (!r.width) return;
            // twinkling specks that drift up (leaving) or settle down (arriving)
            p.s.forEach(function (q) {
              var tw = 0.5 + 0.5 * Math.sin(q.ph + t / 1000 * q.sp), a = e * tw;
              if (a < 0.04) return;
              var x = r.left - pad + q.u * (r.width + 2 * pad) + q.dr * k * 40, y = r.top - pad + q.v * (r.height + 2 * pad) + (g.out ? -1 : 1) * (1 - (g.out ? 1 - k : k)) * 14;
              ctx.fillStyle = 'rgba(' + col + ',' + (0.35 * a) + ')'; ctx.beginPath(); ctx.arc(x, y, q.r * 2.6 * big, 0, 6.283); ctx.fill();
              ctx.fillStyle = 'rgba(255,255,255,' + (0.9 * a) + ')'; ctx.beginPath(); ctx.arc(x, y, q.r * 0.7 * big, 0, 6.283); ctx.fill();
            });
          });
        });
        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);
      // frames stop while the tab is in the background: a timer makes sure the effect's pieces never stay behind
      var late = setTimeout(function () { stop(); }, T + 400);
      function stop() {
        if (done) return; done = true; cancelAnimationFrame(raf); clearTimeout(late);
        aOut.cancel(); aIn.cancel(); echo.remove(); cv.remove();
        if (beam && beam.stop === stop) beam = null;
      }
      return { stop: stop };
    }

    var onScroll = function () {
      var p = wantPos();
      if (p !== pos) setPos(p);
      if (pos !== 'top' || phone()) return;
      var y = window.scrollY, t = threshold();                   // desktop: compact after the hero
      setCompact(compact ? y > t - 80 : y > t);                  // small hysteresis: no flicking at the threshold
    };
    ReplicamPage.on(window, 'scroll', onScroll, { passive: true }); onScroll(); started = true;
    // crossing between the phone and desktop layouts (turning a tablet, resizing a window): put the bar in place at once
    var onMq = function () { started = false; pos = null; onScroll(); placeBg(); started = true; };
    ReplicamPage.on(phoneMq, 'change', onMq);
    // the page can change height under a docked bar (more news posts, a team bio, late fonts): keep it in its slot
    if (slot && window.ResizeObserver) ReplicamPage.keep(new ResizeObserver(function () {
      if (pos === 'dock' && !(document.documentElement.classList.contains('pt-active'))) { nav.style.top = slotTop() + 'px'; }
      onScroll();
    })).observe(document.body);
    ReplicamPage.on(window, 'resize', placeBg);
    ReplicamPage.on(window, 'load', placeBg);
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
  var io = ReplicamPage.keep(new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { threshold: 0.15 }));
  document.querySelectorAll('.reveal, .panel').forEach(function (el) { io.observe(el); });

  var y = document.getElementById('year'); if (y) y.textContent = new Date().getFullYear();
}

/* ---------- Page switcher ----------
   A fissure in the shape of a large Replicam mark opens in the middle of the screen, showing the next page early,
   while a see-through mark (Quark Blush or CryoGlow) pulses once over it and fades; a moment later the page splits
   along the mark's own diagonal and the two sides fly off to the left and right, turning like cards. Behind them
   the next page waits at 92% size (a snapshot with a live preview loaded on hover) and grows into place.
   The two sides are whole-screen copies of the page, built ahead while the pointer rests on a link. */
(function () {
  if (document.documentElement.classList.contains('pt-preview') || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !document.body.animate) {
    document.documentElement.classList.remove('pt-entering'); return;
  }
  var root = document.documentElement, body = document.body, nav = document.querySelector('.nav');
  var ORDER = ['index.html', 'products.html', 'technology.html', 'research.html', 'news.html', 'team.html'];
  var busy = false;

  // ---- pages are changed in place: the next page's HTML is fetched (on hover, ahead of the click), and behind
  // the animation its content replaces this page's; the address, title and history are updated as a page
  // load would. Safari then shows no loading bar and keeps its toolbar colour. Anything unexpected (an error,
  // a page that isn't one of ours, a slow network) falls back to an ordinary page load.
  var docs = {}, docT = {};
  function fetchPage(href) {
    var k = previewUrl(href.split('#')[0]);       // the address the preview frame loads: one download serves both
    if (docs[k] && Date.now() - docT[k] > 600000) delete docs[k];   // kept 10 minutes, like the site's own cache
    if (!docs[k]) docT[k] = Date.now();
    if (!docs[k]) docs[k] = fetch(k, { credentials: 'same-origin' }).then(function (r) {
      if (!r.ok || !/text\/html/.test(r.headers.get('content-type') || '')) throw new Error('not a page');
      return r.text();
    }).catch(function (e) { delete docs[k]; throw e; });
    return docs[k];
  }
  var shownPath = location.pathname;
  try { history.scrollRestoration = 'manual'; } catch (e) {}
  function saveY() { try { history.replaceState({ rc: 1, y: window.scrollY }, ''); } catch (e) {} }
  // the scroll position is kept with each history entry, so back and forward return to where you were
  if (history.state && history.state.rc && history.state.y) {
    var navType = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0] || {}).type;
    if (navType && navType !== 'navigate') window.scrollTo({ top: history.state.y, behavior: 'instant' });
  }
  saveY();
  var saveT = 0;
  window.addEventListener('scroll', function () { if (!busy) { clearTimeout(saveT); saveT = setTimeout(saveY, 400); } }, { passive: true });
  window.addEventListener('popstate', function (e) {
    if (samePath(location.pathname) === samePath(shownPath)) return;         // only the #part changed: the browser scrolls
    if (busy) { location.reload(); return; }
    leave(location.href, { pop: true, y: e.state && e.state.rc ? e.state.y : 0 });
  });

  function pageIndex(url) {
    var name = (url.pathname.split('/').pop() || 'index.html').toLowerCase();
    return ORDER.indexOf(name);
  }
  function snapSrc(i) { return 'assets/img/snap-' + ORDER[i].replace('.html', '') + (window.innerWidth < 700 ? '-m' : '-d') + '.jpg'; }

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
    if (!nav || nav.classList.contains('is-inpage')) return;   // a bar that is part of the page already moves with it
    // pinned where it sits on screen: 16px from the top, or (phones) at the bottom. Worked out from the bar's own
    // CSS, not measured: an arriving page is still scaled down here, and a measured position would be scaled too,
    // so the bar would jump when the page reached full size
    var t = nav.classList.contains('is-bottom')
      ? window.innerHeight - nav.offsetHeight - (parseFloat(getComputedStyle(nav).bottom) || 18)
      : 16;
    nav.style.position = 'absolute'; nav.style.top = (window.scrollY + t) + 'px'; nav.style.bottom = 'auto';
  }

  // the destination sheet carries a live preview of the page over its snapshot (loaded on hover)
  var pending = null;
  function previewUrl(href) {
    var u = new URL(href, location.href);
    u.search = (u.search ? u.search + '&' : '?') + 'pt-preview';
    return u.href;
  }
  function makeNext(href) {
    fetchPage(href).catch(function () {});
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

  var CARD = 0.92;                               // size of the waiting page
  var prep = null;                               // the two copies, built ahead for the screen as it is now

  // the screen as it is: two whole-screen copies of the page (the left and right sides of the split)
  function pageSpec() {
    var vw = window.innerWidth, vh = window.innerHeight, mainEl = body.querySelector('main');
    return {
      vw: vw, vh: vh, y: window.scrollY, pageW: document.documentElement.clientWidth,
      cells: [-1, 1].map(function (sd, n) { return { i: n, box: { left: 0, right: vw, top: 0, bottom: vh }, side: sd }; }),
      pageBg: getComputedStyle(body).backgroundColor,
      navTop: nav ? nav.getBoundingClientRect().top + window.scrollY : 0,   // the fixed header, pinned in the copies
      sections: mainEl ? Array.prototype.map.call(mainEl.children, function (c) { var r = c.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, h: r.height }; }) : []
    };
  }

  // one side: a copy of the page as it shows on screen, in a layer the size of the screen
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
    if (nv) Object.assign(nv.style, { position: 'absolute', top: spec.navTop + 'px', bottom: 'auto' });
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

  // Build the copies ahead while the pointer rests on a link. Anything that changes the screen (scrolling,
  // resizing, any change to the page) throws them away.
  function discardPrep() {
    if (!prep) return;
    prep.dead = true; prep.mo.disconnect(); clearTimeout(prep.timer);
    prep.spec.cells.forEach(function (c) { if (c.tile) c.tile.remove(); });
    prep = null;
  }
  function prepare() {
    if (busy || prep) return;
    var p = { spec: pageSpec(), built: 0, dead: false };
    p.mo = new MutationObserver(function () { if (!busy) discardPrep(); });
    p.mo.observe(body, { subtree: true, childList: true, attributes: true, characterData: true });
    prep = p;
    (function chunk() {
      if (p.dead || busy) return;
      buildCell(p.spec, p.spec.cells[p.built++]);
      if (p.built < p.spec.cells.length) p.timer = setTimeout(chunk, 16);
    })();
  }
  window.addEventListener('scroll', function () { if (prep && !busy) discardPrep(); }, { passive: true });
  window.addEventListener('resize', function () { if (prep && !busy) discardPrep(); });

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

  // the see-through mark that pulses once in the middle of the screen and fades (420 ms)
  function pulseMark(mark, vw, vh, cx, cy) {
    var m = layer('pt-mark');
    m.innerHTML = '<svg width="' + vw + '" height="' + vh + '" viewBox="0 0 ' + vw + ' ' + vh + '" aria-hidden="true"><path d="' + mark + '"/></svg>';
    // the mark is Quark Blush or CryoGlow at random, but never the same colour three times running
    var hist = '';
    try { hist = sessionStorage.getItem('pt-mark-hist') || ''; } catch (e) {}
    var cryo = Math.random() < 0.5;
    if (hist === 'bb') cryo = true; else if (hist === 'cc') cryo = false;
    try { sessionStorage.setItem('pt-mark-hist', (hist + (cryo ? 'c' : 'b')).slice(-2)); } catch (e) {}
    if (cryo) m.classList.add('is-cryo');
    m.style.transformOrigin = cx + 'px ' + cy + 'px';
    m.animate([
      { transform: 'scale(.9)', opacity: 0 },
      { transform: 'scale(1.06)', opacity: cryo ? 0.8 : 0.55, offset: 0.3 },   // the paler CryoGlow needs more to show over the cyan heroes
      { transform: 'scale(1.16)', opacity: 0 }
    ], { duration: 420, easing: 'ease-out', fill: 'forwards' });
    return m;
  }
  // pressing the link of the page you are on, at its top or bottom: nothing to go to, so the mark just pulses
  var nodT = 0;
  function nod() {
    if (busy) return;
    document.querySelectorAll('.pt-mark').forEach(function (el) { el.remove(); });
    var vw = window.innerWidth, vh = window.innerHeight;
    var sc = Math.min(vh * 0.62 / MARK_H, vw * 0.55 / MARK_W);
    var m = pulseMark(markPath(vw / 2, vh / 2, sc), vw, vh, vw / 2, vh / 2);
    clearTimeout(nodT); nodT = setTimeout(function () { if (!busy) m.remove(); }, 500);
  }

  function leave(href, pop) {
    if (busy) return; busy = true;
    var to = pageIndex(new URL(href, location.href)), from = pageIndex({ pathname: shownPath });
    var dir = from >= 0 && to >= 0 && to < from ? -1 : 1;            // back in the menu order: the sides turn toward you
    var heroEl = document.querySelector('[data-organoid]');
    var snap = heroEl && heroEl.ptSnapshot ? heroEl.ptSnapshot() : null, hr = heroEl && heroEl.getBoundingClientRect();
    var p = prep;
    if (p) { p.mo.disconnect(); clearTimeout(p.timer); prep = null; }
    root.classList.add('pt-active');
    if (p && (p.spec.y !== window.scrollY || p.spec.vw !== window.innerWidth || p.spec.vh !== window.innerHeight || p.spec.pageW !== document.documentElement.clientWidth)) {
      prep = p; p.dead = false; discardPrep(); p = null;
    }
    var spec = p ? p.spec : pageSpec(), vw = spec.vw, vh = spec.vh;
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
    pulseMark(mark, vw, vh, cx, cy);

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
    // then the sides part along the seam: the left goes left and a little down, the right right and a little up,
    // each turning like a card (outer edge away going forward, toward you going back)
    var SD = 460, SDEL = 230, reach = vw / 2 + MARK_K * vh / 2;
    setTimeout(function () { if (busy) spec.cells[0].tile.style.clipPath = 'path("' + sides[0] + '")'; }, SDEL);   // the left copy takes its side as they part
    spec.cells.forEach(function (c) {
      var s = c.side, dx = s * (reach + vw * 0.3), dy = -s * vh * 0.1;
      // one animation from the click on, holding still until the split: Safari stopped drawing the copies while
      // they waited for a delayed animation to begin, and the next page showed through for a moment
      var rest = 'perspective(1600px) translate3d(0,0,0) rotateY(0deg) rotateZ(0deg)';
      c.tile.animate([
        { transform: rest, easing: 'linear' },
        { transform: rest, offset: SDEL / (SDEL + SD), easing: 'cubic-bezier(.45,0,.8,.4)' },
        { transform: 'perspective(1600px) translate3d(' + dx + 'px,' + dy + 'px,0) rotateY(' + s * dir * 38 + 'deg) rotateZ(' + s * 4 + 'deg)' }
      ], { duration: SDEL + SD, fill: 'forwards' });
    });
    // leave once the sides are off screen, with only the waiting page showing (see leaveNow)
    setTimeout(function () { leaveNow(href, to, pop); }, Math.max(MD, SDEL + SD));
  }

  // Go to the next page once the pieces are off screen. They are hidden first: Safari can repaint a leaving
  // page while the next one loads, and pieces still in the page then flash back on screen in mid-flight.
  function leaveNow(href, to, pop) {
    document.querySelectorAll('.pt-tile, .pt-mark').forEach(function (el) { el.getAnimations().forEach(function (a) { a.cancel(); }); el.style.display = 'none'; });
    var settled = false;
    function load() {                            // the fallback: an ordinary page load, arriving with the same animation
      if (settled) return; settled = true;
      try { sessionStorage.setItem('pt-enter', JSON.stringify({ to: to })); } catch (e) {}
      if (pop) window.location.reload(); else window.location.href = href;
      // if the navigation never happens (offline, stopped), put the page back
      setTimeout(function () { try { sessionStorage.removeItem('pt-enter'); } catch (e) {} cleanup(); }, 5000);
    }
    var slow = setTimeout(load, 4000);
    fetchPage(href).then(function (html) {
      if (settled) return; settled = true; clearTimeout(slow);
      var doc = new DOMParser().parseFromString(html, 'text/html');
      // not one of our pages, or a page from a newer version of the site than the scripts running here: load it properly
      var mine = document.querySelector('script[src*="site.js"]'), theirs = doc.querySelector('script[src*="site.js"]');
      if (!doc.querySelector('main') || !doc.querySelector('.nav') || !mine || !theirs || mine.getAttribute('src') !== theirs.getAttribute('src')) { settled = false; load(); return; }
      if (!pop) { saveY(); history.pushState({ rc: 1, y: 0 }, '', href); }
      try {
        swapIn(doc, pop ? pop.y || 0 : 0);
        enter();
      } catch (e) {                              // half-swapped: start this page afresh
        location.reload();
      }
    }, function () { load(); });
  }

  // put the fetched page's content in place of this one's
  function swapIn(doc, y) {
    // the flown-away copies of the old page go first: the new page's scripts must only find the new page
    document.querySelectorAll('.pt-tile, .pt-mark').forEach(function (el) { el.remove(); });
    if (prep) { prep.dead = true; prep.mo.disconnect(); clearTimeout(prep.timer); prep = null; }
    ReplicamPage.end();
    if (window.ReplicamHero) window.ReplicamHero.stop();
    document.title = doc.title;
    ['meta[name="description"]', 'meta[name="robots"]', 'meta[property^="og:"]', 'meta[name^="twitter:"]', 'link[rel="canonical"]'].forEach(function (sel) {
      document.head.querySelectorAll(sel).forEach(function (n) { n.remove(); });
      doc.head.querySelectorAll(sel).forEach(function (n) { document.head.appendChild(document.importNode(n, true)); });
    });
    root.classList.remove('has-dock', 'has-dialog');
    root.classList.add('pt-entering');           // the new content starts as the waiting card (see site.css)
    body.getAnimations().forEach(function (a) { a.cancel(); });
    body.removeAttribute('style');
    body.className = doc.body.className;
    while (body.firstChild) body.removeChild(body.firstChild);
    Array.prototype.forEach.call(doc.body.childNodes, function (n) { body.appendChild(document.importNode(n, true)); });
    shownPath = location.pathname;
    nav = document.querySelector('.nav');
    // in place before the page's scripts start, and not smoothly (the page's default): the menu bar then sets
    // itself up for where the page is, with nothing to animate on arrival
    var target = y ? null : hashTarget();        // Back and Forward return to where you were instead
    if (target) for (y = 0; target && target !== body; target = target.offsetParent) y += target.offsetTop;
    window.scrollTo({ top: y, behavior: 'instant' });
    // scripts copied into a page don't run: run the page's own ones (not site.js, which is this file)
    var startHero = false;
    Array.prototype.slice.call(body.querySelectorAll('script')).forEach(function (old) {
      var src = old.getAttribute('src') || '';
      if (/site\.js/.test(src)) { return; }      // this file, already running: its tag stays, as the page's version mark
      if (/hero-organoid\.js/.test(src) && window.ReplicamHero) { old.remove(); startHero = true; return; }
      var s = document.createElement('script');
      Array.prototype.forEach.call(old.attributes, function (a) { s.setAttribute(a.name, a.value); });
      s.text = old.text;
      old.parentNode.replaceChild(s, old);
    });
    bootPage();
    if (startHero) window.ReplicamHero.start();
    var m = body.querySelector('main');           // for screen readers: the new page's content is where focus goes
    if (m) { m.setAttribute('tabindex', '-1'); try { m.focus({ preventScroll: true }); } catch (e) {} }
  }

  function enter() {
    var vh = window.innerHeight;
    busy = true;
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
    root.classList.remove('pt-entering');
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
    if (nav && !nav.classList.contains('is-inpage')) { nav.style.position = ''; nav.style.top = ''; nav.style.bottom = ''; }
    document.querySelectorAll('.pt-layer').forEach(function (el) { el.remove(); });
    root.classList.remove('pt-active', 'pt-entering');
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
      e.preventDefault();
      // already at the top or the bottom of the page: the mark pulses; anywhere else, go to the top
      var y = window.scrollY, end = document.documentElement.scrollHeight - window.innerHeight;
      if (y < 8 || y > end - 8) nod(); else window.scrollTo({ top: 0 });
      return;
    }
    var href = pageLink(e.target); if (!href) return;
    e.preventDefault();
    leave(href);
  });
  // Preload the destination's preview when a link is hovered for a moment or focused: not on touch
  // (it would fire while scrolling) and not when the visitor asked to save data
  var saveData = navigator.connection && navigator.connection.saveData, hoverT = 0;
  if (!saveData) {
    document.addEventListener('pointerover', function (e) {
      clearTimeout(hoverT);
      if (busy || e.pointerType === 'touch') return;
      var href = pageLink(e.target);
      if (href) hoverT = setTimeout(function () { if (!busy) { makeNext(href); prepare(); } }, 120);
    }, { passive: true });
    ['focusin', 'pointerdown'].forEach(function (type) {      // pressing starts the preview at once, ahead of the click
      document.addEventListener(type, function (e) {
        if (busy || e.pointerType === 'touch') return;      // a touch may be the start of a scroll
        var href = pageLink(e.target); if (href) { makeNext(href); prepare(); }
      }, { passive: true });
    });
  }

  // Coming back via the back button restores a frozen page: reset it
  window.addEventListener('pageshow', function (e) { if (e.persisted) cleanup(); });

  var info = null;
  try { var raw = sessionStorage.getItem('pt-enter'); sessionStorage.removeItem('pt-enter'); if (raw) info = JSON.parse(raw); } catch (e) {}
  // if anything goes wrong while arriving, show the page as it is rather than leave it shrunk and unscrollable
  if (info) { try { enter(); } catch (e) { cleanup(); } } else root.classList.remove('pt-entering');
})();
/* ---------- Team: press a person to open their bio under their row ----------
   One requestAnimationFrame loop drives the drawer's height, the slide of its content and any scroll
   compensation together, on one easing curve, so nothing drifts apart or jumps. */
function pageTeam() {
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
    var y0 = window.scrollY;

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
  ReplicamPage.on(document, 'keydown', function (e) { if (e.key === 'Escape' && openCard) close(true); });
  // a press anywhere outside the drawer closes it (pressing another person with a bio switches instead)
  ReplicamPage.on(document, 'click', function (e) {
    if (!openCard || panel.contains(e.target)) return;
    if (e.target.closest && e.target.closest('button.member[data-bio]')) return;
    close(false);
  });
  var rt; ReplicamPage.on(window, 'resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () {
      if (!openCard) return;
      var end = rowEnd(openCard);
      if (end.nextElementSibling !== panel) team.insertBefore(panel, end.nextElementSibling);
      notchTo(openCard, true); panel.style.height = 'auto';
    }, 100);
  });
}
bootPage();
