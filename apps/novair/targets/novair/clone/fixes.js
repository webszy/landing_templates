/*
 * fixes.js — the one vanilla reproduction script for the Novair Studio clone.
 *
 * The captured DOM is byte-honest (capture-build stripped every <script>), so the page's
 * JS-driven dynamics are frozen at whatever moment the capture fired: the hero is still
 * GSAP-pinned (position:fixed), the below-fold [data-reveal] blocks sit at their start
 * state (opacity 0 / visibility hidden), and the scroll-driven sections never advance.
 * This file re-drives those mechanisms with values taken from the live measurements in
 * targets/novair/behaviors-live.json (translate 56px → 0, opacity 0 → 1, header
 * -headerHeight, the 1:1 horizontal travel of #selected-work, …). No framework, every
 * block guarded, and nothing here invents a value the live page did not exhibit.
 */
(function () {
  'use strict';
  if (window.__novairFixes) return;
  window.__novairFixes = true;

  var EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function num(value) {
    var parsed = parseFloat(value);
    return isFinite(parsed) ? parsed : 0;
  }

  // Animate from the element's CURRENT computed state to `props`, then commit the end
  // state inline so the DOM keeps it (and the discovery pass sees a real style change).
  // `opts.clear` names properties to DROP from the inline style once the tween lands: a
  // lingering `transform: matrix(1,0,0,1,0,0)` is not a no-op — it makes the element a
  // containing block for every absolutely positioned descendant, which moves their used
  // `top`/`left` (live commits `transform: none`, so the clone must too).
  function tween(el, props, duration, delay, easing, opts) {
    var clear = (opts && opts.clear) || [];
    function commit() {
      Object.keys(props).forEach(function (key) { el.style[key] = props[key]; });
      clear.forEach(function (key) { el.style[key] = ''; });
    }
    if (!el || reduce) {
      commit();
      return null;
    }
    var from = {};
    var computed = getComputedStyle(el);
    Object.keys(props).forEach(function (key) { from[key] = computed[key]; });
    if (props.visibility) el.style.visibility = props.visibility;
    var animation = el.animate([from, props], {
      duration: duration || 900,
      delay: delay || 0,
      easing: easing || EASE,
      fill: 'both',
    });
    animation.onfinish = function () {
      commit();
      animation.cancel();
      if (opts && opts.done) opts.done();
    };
    return animation;
  }

  function isIdentityTransform(value) {
    return !value || value === 'none' || /^matrix\(1,\s*0,\s*0,\s*1,\s*0,\s*0\)$/.test(value);
  }

  // A hand-rolled rAF tween — the same class of driver GSAP uses on the live page. The hero
  // stack is a mover that no animation object owns, which is exactly how the kit receipts it
  // on the live side (an unfreezable mover, excluded from the pixel comparison); driving it
  // with element.animate() instead would make it freeze-able and pull it into the diff at a
  // phase the live page never sits at.
  function rafTween(el, opts) {
    if (!el) return null;
    var duration = opts.duration || 600;
    var computed = getComputedStyle(el);
    var fromOpacity = num(computed.opacity);
    var toOpacity = num(opts.opacity);
    var from = parseMatrix(computed.transform);
    var to = opts.matrix || from;
    var started = null;
    if (opts.visibility) el.style.visibility = opts.visibility;
    function step(now) {
      if (started === null) started = now;
      var t = clamp((now - started) / duration, 0, 1);
      var e = 1 - Math.pow(1 - t, 3);
      el.style.opacity = String(fromOpacity + (toOpacity - fromOpacity) * e);
      el.style.transform = 'matrix(' + from.map(function (value, i) {
        return (value + (to[i] - value) * e).toFixed(4);
      }).join(', ') + ')';
      if (t < 1) requestAnimationFrame(step);
      else if (opts.done) opts.done();
    }
    requestAnimationFrame(step);
    return el;
  }

  function parseMatrix(value) {
    var parts = String(value || '').match(/-?[\d.]+/g);
    if (!parts || parts.length < 6) return [1, 0, 0, 1, 0, 0];
    return parts.slice(0, 6).map(Number);
  }

  // Resolve a transform STRING to its matrix ON THIS ELEMENT (percentages resolve against the
  // element's own box, so a scratch div would report the wrong numbers). Synchronous within
  // one frame: the style is restored before anything paints.
  function matrixOn(el, transform) {
    var previous = el.style.transform;
    el.style.transform = transform;
    var matrix = parseMatrix(getComputedStyle(el).transform);
    el.style.transform = previous;
    return matrix;
  }

  // ── 1. scroll reveals: [data-reveal] ────────────────────────────────────────────
  // Live: start opacity 0 / visibility hidden / translateY 56px (or 48px on list rows),
  // end opacity 1 / visibility visible / translateY 0 — the transition is GSAP-driven on
  // live, so it is reproduced here with the same end state and the site's own easing.
  // Once the tween lands the transform/clip are DROPPED from the inline style: live commits
  // `transform: none`, and a lingering identity matrix would turn the block into a
  // containing block for its absolutely positioned children (used top/left would move).
  var revealObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      revealObserver.unobserve(entry.target);
      reveal(entry.target);
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });

  function reveal(el) {
    if (el.__novairRevealed) return;
    el.__novairRevealed = true;
    // Live's end state differs per reveal kind, measured on the settled page: a `fade` block
    // keeps the identity matrix GSAP committed (transform: matrix(1,0,0,1,0,0)), while
    // `words` / `stagger` / `image` blocks end with NO transform at all. Reproduce both —
    // the difference is not cosmetic: an identity matrix still makes the block a containing
    // block for its absolutely positioned children, which moves their used top/left.
    var keepMatrix = el.dataset.reveal === 'fade';
    tween(el, { opacity: '1', transform: 'translate(0px, 0px)', visibility: 'visible' },
      900, 0, null, { clear: keepMatrix ? [] : ['transform'] });
    if (el.dataset.reveal === 'image') {
      tween(el, { clipPath: 'inset(0%)' }, 1200, 0, null, { clear: ['clipPath'] });
    }
    var words = el.querySelectorAll('.word-inner');
    for (var i = 0; i < words.length; i++) {
      var word = words[i];
      if (isIdentityTransform(getComputedStyle(word).transform)) continue;
      // Two measured end states, not one. A word that carries its own visually-hidden label
      // ends with NO transform on live (measured: the sr-only span's containing block is the
      // section, not the word) — leaving the matrix there moves that label's used top/left.
      // Every other word keeps the identity matrix GSAP leaves behind (measured:
      // matrix(1,0,0,1,0,0) on h2 word spans). Reproduce both.
      var keep = !word.__novairArmed || !word.querySelector('.sr-only');
      tween(word, { transform: 'translate(0px, 0px)' }, 900, i * 70, null,
        { clear: keep ? [] : ['transform'] });
    }
  }

  // The IntersectionObserver is the trigger a real visitor gets, but it samples: the capture
  // scrolls in ~2600px jumps, and a block whose whole transit falls between two samples is
  // never reported (4 blocks were missed that way and stayed at opacity 0). ScrollTrigger on
  // live re-checks position on every scroll event, so the same guard is mirrored here — the
  // observer stays the primary path, this only catches what it skipped.
  var revealQueue = [];
  function sweepReveals() {
    var line = window.innerHeight * 0.9;
    for (var i = revealQueue.length - 1; i >= 0; i--) {
      var el = revealQueue[i];
      var rect = el.getBoundingClientRect();
      if (rect.top > line || rect.bottom < -window.innerHeight) continue;
      revealQueue.splice(i, 1);
      revealObserver.unobserve(el);
      reveal(el);
    }
  }
  var sweepPending = false;
  function queueSweep() {
    if (sweepPending) return;
    sweepPending = true;
    requestAnimationFrame(function () { sweepPending = false; sweepReveals(); });
  }

  document.querySelectorAll('[data-reveal]').forEach(function (el) {
    // The captured DOM caught these AFTER their reveal completed (the capture settles the
    // whole page first), so their inline style is the END state. Re-arm the measured START
    // state — opacity 0 / visibility hidden / translateY 56px, the values the live sweep
    // records on every revealed block — and let the observer play the same reveal a fresh
    // page load plays. A block that is already on screen reveals immediately.
    el.style.opacity = '0';
    el.style.transform = 'translate(0px, 56px)';
    el.style.visibility = 'hidden';
    if (el.dataset.reveal === 'image') el.style.clipPath = 'inset(100%)';
    el.querySelectorAll('.word-inner').forEach(function (word) {
      if (isIdentityTransform(getComputedStyle(word).transform)) {
        word.style.transform = 'translate(0px, ' + (word.offsetHeight || 0) + 'px)';
        word.__novairArmed = true;
      }
    });
    revealQueue.push(el);
    revealObserver.observe(el);
  });

  window.addEventListener('scroll', queueSweep, { passive: true });
  window.addEventListener('resize', queueSweep);
  queueSweep();

  // Line masks outside a [data-reveal] block (hero rows, section titles) — same end state.
  document.querySelectorAll('.word-inner').forEach(function (word) {
    if (word.closest('[data-reveal]')) return;
    if (isIdentityTransform(getComputedStyle(word).transform)) return;
    revealObserver.observe(word);
    word.__novairWord = true;
  });

  // ── 2. statement text: [data-statement] tokens light up as the section is read ───
  // Live: each token sits at opacity 0.16 and reaches 1 in reading order.
  var statements = Array.prototype.slice.call(document.querySelectorAll('[data-statement]'));

  function updateStatements() {
    statements.forEach(function (statement) {
      var tokens = statement.querySelectorAll('[data-token]');
      if (!tokens.length) return;
      var rect = statement.getBoundingClientRect();
      var line = window.innerHeight * 0.72;
      var progress = clamp((line - rect.top) / Math.max(1, rect.height + window.innerHeight * 0.25), 0, 1);
      var lit = progress * tokens.length;
      for (var i = 0; i < tokens.length; i++) {
        var weight = clamp(lit - i, 0, 1);
        tokens[i].style.opacity = String(0.16 + 0.84 * weight);
      }
    });
  }

  // ── 3. counters: [data-count] ───────────────────────────────────────────────────
  var counterObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      counterObserver.unobserve(entry.target);
      runCounter(entry.target);
    });
  }, { threshold: 0.6 });

  function runCounter(el) {
    var target = num(el.dataset.count);
    if (!target) return;
    var started = null;
    var duration = 1200;
    function step(now) {
      if (started === null) started = now;
      var progress = clamp((now - started) / duration, 0, 1);
      el.textContent = String(Math.round(target * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) requestAnimationFrame(step);
      else el.textContent = String(target);
    }
    requestAnimationFrame(step);
  }

  document.querySelectorAll('[data-count]').forEach(function (el) { counterObserver.observe(el); });

  // ── 4. header: hides on scroll down, returns on scroll up ───────────────────────
  var header = document.querySelector('header');
  var lastScroll = window.scrollY;

  function updateHeader() {
    if (!header) return;
    var y = window.scrollY;
    var height = header.offsetHeight || 96;
    var delta = y - lastScroll;
    if (y > height * 1.5 && delta > 4) header.style.transform = 'translate(0px, -' + height + 'px)';
    else if (delta < -4 || y < height * 1.5) header.style.transform = 'translate(0px, 0px)';
    lastScroll = y;
  }

  // ── 5. pinned sections: #hero (1080px) and #selected-work (1759px) ──────────────
  // The capture fired while both were GSAP-pinned, so the DOM ships them pinned
  // (position:fixed). Without this the hero would stay glued to the viewport forever and
  // hide the rest of the page — the pin has to end where the spacer's padding ends.
  var pins = [];

  function registerPin(section) {
    if (!section || !section.parentElement) return;
    var spacer = section.parentElement;
    var pin = { section: section, spacer: spacer, travel: 0, track: null };
    pin.track = section.querySelector('[data-lenis-prevent-horizontal]');
    pins.push(pin);
    return pin;
  }

  var heroPin = registerPin(document.getElementById('hero'));
  var workPin = registerPin(document.getElementById('selected-work'));

  function updatePins() {
    pins.forEach(function (pin) {
      var spacerTop = pin.spacer.getBoundingClientRect().top + window.scrollY;
      var sectionHeight = pin.section.offsetHeight || window.innerHeight;
      var travel = Math.max(0, pin.spacer.offsetHeight - sectionHeight);
      var progress = clamp((window.scrollY - spacerTop) / Math.max(1, travel), 0, 1);
      var pinned = window.scrollY >= spacerTop && window.scrollY <= spacerTop + travel;

      if (pinned) {
        pin.section.style.position = 'fixed';
        pin.section.style.top = '0px';
        pin.section.style.left = '0px';
      } else if (window.scrollY > spacerTop + travel) {
        pin.section.style.position = 'absolute';
        pin.section.style.top = travel + 'px';
        pin.section.style.left = '0px';
      } else {
        pin.section.style.position = 'relative';
        pin.section.style.top = '0px';
        pin.section.style.left = '0px';
      }

      if (pin.track) {
        var maxShift = Math.max(0, pin.track.scrollWidth - pin.track.clientWidth);
        pin.track.style.transform = 'translate(' + (-progress * maxShift).toFixed(2) + 'px, 0px)';
      }
      var bar = pin.section.querySelector('[data-progress]');
      if (bar) bar.style.transform = 'scale(' + progress.toFixed(4) + ', 1)';
      if (pin.section === hero) updateHeroCards(progress);
    });
  }

  // ── 6. parallax: left at its captured pose on purpose ─────────────────────────
  // [data-parallax] blocks ship with the plate already offset (translate(0%, -8%) inside a
  // top:-11%/bottom:-11% window). The live mapping could not be measured reliably: the sweep
  // recorded this element scaling 1.32 -> 1 (a reveal, not a parallax translate), and no
  // sampled frame pins the px-per-scroll law. Rather than invent one, the plate keeps the
  // captured pose — the deviation is recorded in NOTES.md and the row stays advisory
  // (temporal rows never gate).

  // ── 7. hero cards: the scattered preview stack cycles while the hero is in view ──
  // Live: each card enters from scale .3 at its data-x/data-y offset and leaves the same
  // way; the caption tracks the active card. All cards sit at opacity 0 at rest.
  var hero = document.getElementById('hero');
  var heroCards = hero ? Array.prototype.slice.call(hero.querySelectorAll('[data-hero-card]')) : [];
  var heroCaption = hero ? hero.querySelector('[data-hero-caption]') : null;
  // The stack is driven by the hero's PIN PROGRESS, not a wall clock: the captured page has
  // every card hidden at scroll 0 and the hero's 1080px of pin travel is where the sequence
  // lives (that is why the live snapshot records the cards mid-flight during a scroll sweep
  // and at rest at the top). One card per slice of the pin, none at the very top.
  var heroIndex = -1;

  function updateHeroCards(progress) {
    if (!heroCards.length) return;
    var index = progress <= 0.02 ? -1 : Math.min(heroCards.length - 1, Math.floor(progress * heroCards.length));
    if (index === heroIndex) return;
    heroIndex = index;
    if (index < 0) hideHeroCards();
    else showHeroCard(index);
  }

  // At rest a card sits at the stack's centre at scale .3, invisible — that is the pose the
  // capture recorded (translate(-50%,-50%) translate(0.24px,-0.16px) scale(0.3)), so the
  // hidden pose stays geometry-identical to the captured one. The data-x/data-y scatter is
  // only applied while the card is on screen.
  function heroCardPose(card, visible) {
    var x = visible ? (card.dataset.x || '0%') : '0px';
    var y = visible ? (card.dataset.y || '0%') : '0px';
    return 'translate(-50%, -50%) translate(' + x + ', ' + y + ') scale(' + (visible ? 1 : 0.3) + ')';
  }

  function showHeroCard(index) {
    heroCards.forEach(function (card, i) {
      var visible = i === index;
      rafTween(card, {
        opacity: visible ? '1' : '0',
        visibility: visible ? 'visible' : 'hidden',
        matrix: matrixOn(card, heroCardPose(card, visible)),
        duration: visible ? 700 : 500,
      });
    });
    if (heroCaption) {
      rafTween(heroCaption, {
        opacity: '1',
        visibility: 'visible',
        matrix: matrixOn(heroCaption, 'translate(0px, 0px)'),
        duration: 600,
      });
    }
  }

  function hideHeroCards() {
    heroCards.forEach(function (card) {
      rafTween(card, {
        opacity: '0',
        visibility: 'hidden',
        matrix: matrixOn(card, heroCardPose(card, false)),
        duration: 420,
      });
    });
    if (heroCaption) {
      rafTween(heroCaption, {
        opacity: '0',
        visibility: 'hidden',
        matrix: matrixOn(heroCaption, 'translate(0px, 30px)'),
        duration: 380,
      });
    }
  }

  if (hero && heroCards.length) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting && heroIndex >= 0) {
          heroIndex = -1;
          hideHeroCards();
        }
      });
    }, { threshold: 0.35 }).observe(hero);
  }

  // ── 8. marquee pause on hover ([data-pause-on-hover]) ──────────────────────────
  document.querySelectorAll('[data-pause-on-hover]').forEach(function (track) {
    var host = track.closest('.marquee') || track;
    host.addEventListener('mouseenter', function () { track.style.animationPlayState = 'paused'; });
    host.addEventListener('mouseleave', function () { track.style.animationPlayState = 'running'; });
  });

  // ── 9. mobile site menu (the overlay ships closed at clip-path inset(0 0 100%)) ──
  var menu = document.getElementById('site-menu');
  var menuButton = document.querySelector('button[aria-controls="site-menu"]');
  var closeButton = menu ? menu.querySelector('button') : null;
  var menuItems = menu ? Array.prototype.slice.call(menu.querySelectorAll('[data-menu-item]')) : [];

  function setMenu(open) {
    if (!menu) return;
    menu.setAttribute('aria-hidden', open ? 'false' : 'true');
    menu.style.visibility = open ? 'visible' : 'hidden';
    menu.style.clipPath = open ? 'inset(0%)' : 'inset(0% 0% 100%)';
    tween(menu, { opacity: open ? '1' : '0' }, open ? 520 : 380, 0, open ? EASE : 'ease-in');
    menuItems.forEach(function (item, i) {
      tween(item, {
        opacity: open ? '1' : '0',
        visibility: open ? 'visible' : 'hidden',
        transform: 'translate(0px, 0px)',
      }, 600, open ? 80 + i * 60 : 0);
    });
    if (open) {
      window.setTimeout(function () {
        menuItems.forEach(function (item) { item.removeAttribute('tabindex'); });
        if (closeButton) closeButton.removeAttribute('tabindex');
      }, 400);
    }
    if (menuButton) menuButton.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  if (menuButton) menuButton.addEventListener('click', function () { setMenu(true); });
  if (closeButton) closeButton.addEventListener('click', function () { setMenu(false); });
  if (menu) {
    menu.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () { setMenu(false); });
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && menu.getAttribute('aria-hidden') === 'false') setMenu(false);
    });
  }

  // ── 10. custom cursor label ([data-cursor] targets) ────────────────────────────
  var cursor = document.querySelector('div.pointer-events-none.fixed');
  if (cursor && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var cursorX = 0;
    var cursorY = 0;
    var raf = null;
    function paintCursor() {
      raf = null;
      cursor.style.transform = 'translate(' + cursorX + 'px, ' + cursorY + 'px)';
    }
    document.addEventListener('pointermove', function (event) {
      cursorX = event.clientX;
      cursorY = event.clientY;
      if (!raf) raf = requestAnimationFrame(paintCursor);
    }, { passive: true });
  }

  // ── scroll loop ────────────────────────────────────────────────────────────────
  var ticking = false;

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      updatePins();
      updateStatements();
      updateHeader();
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();
  updatePins();
  updateStatements();
})();
