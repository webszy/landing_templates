/* fixes.js — re-drives what the capture measured on the live page.
 *
 * Every value here comes from targets/quayside/live.json or a measured probe of
 * the live page, never from eyeballing. One guarded block per behavior: a failure
 * in one must not take the others down.
 */
(function () {
  'use strict';

  /* 1. Story-tab progress bar.
   *
   * The page ships `animation: 7000ms linear 0s 1 normal forwards paused
   * quayside-progress` inline, so the capture's phase-freeze deliberately leaves it
   * alone ("already paused — page-authored"). Its paused currentTime is simply how
   * far the auto-advancing tab timer had got when the page was captured.
   *
   * live.json records the bar at 37.17px of its 433.656px track (transform
   * scaleX(0.085714) → 600ms of the 7000ms run). The static clone starts that
   * paused animation at 0, so the bar collapses to 0px wide — which also drops it
   * from the painted-leaf enumeration and shifts every following duplicate-named
   * target by one. Reproduce the measured width against the bar's real track.
   */
  var PROGRESS_BAR_WIDTH_PX = 37.17; // targets/quayside/live.json → span_absolute_8 rect.w
  var PROGRESS_BAR_DURATION_MS = 7000;

  try {
    var bars = document.querySelectorAll('[style*="quayside-progress"]');
    Array.prototype.forEach.call(bars, function (el) {
      // Measure the untransformed track: the animation is paused at scaleX(0), so
      // the live rect width is 0 at this instant.
      var inlineAnimation = el.style.animation;
      el.style.animation = 'none';
      var trackWidth = el.getBoundingClientRect().width;
      el.style.animation = inlineAnimation;

      var animations = el.getAnimations ? el.getAnimations() : [];
      if (animations.length && trackWidth > 0) {
        var ratio = PROGRESS_BAR_WIDTH_PX / trackWidth;
        animations.forEach(function (animation) {
          animation.currentTime = ratio * PROGRESS_BAR_DURATION_MS;
        });
        return;
      }
      // No WAAPI: drop the paused animation and apply the same transform by hand.
      el.style.animation = 'none';
      el.style.transform = 'scaleX(' + (PROGRESS_BAR_WIDTH_PX / (trackWidth || 433.656)) + ')';
    });
  } catch (error) {
    /* keep the captured state rather than break the page */
  }

  /* 2. Header "Platform" mega-menu.
   *
   * The live page opens this panel from JS (no stylesheet rule mentions
   * #platform-menu, and the build has no `.group:hover` rules), so the static
   * clone ships it permanently shut: `invisible translate-y-1.5 opacity-0` plus
   * `inert`. The panel's own declaration names the three properties its JS
   * toggles — `transition-[opacity,translate,visibility] duration-300` — and the
   * trigger carries `aria-controls="platform-menu"` / `aria-expanded`. So the
   * open state is the captured markup MINUS those three classes: no value here is
   * invented, the transition names what moves.
   *
   * Opened on pointerenter/focus of the trigger, kept open while the pointer is
   * over the panel, closed on pointerleave/Escape/blur.
   */
  try {
    var menuTrigger = document.querySelector('button[aria-controls="platform-menu"]');
    var menuPanel = document.getElementById('platform-menu');
    if (menuTrigger && menuPanel) {
      var CLOSED_CLASSES = ['invisible', 'opacity-0', 'translate-y-1.5'];
      var closeTimer = null;

      var openMenu = function () {
        if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
        CLOSED_CLASSES.forEach(function (name) { menuPanel.classList.remove(name); });
        menuPanel.removeAttribute('inert');
        menuTrigger.setAttribute('aria-expanded', 'true');
      };
      var closeMenu = function () {
        if (closeTimer) clearTimeout(closeTimer);
        closeTimer = setTimeout(function () {
          CLOSED_CLASSES.forEach(function (name) { menuPanel.classList.add(name); });
          menuPanel.setAttribute('inert', '');
          menuTrigger.setAttribute('aria-expanded', 'false');
          closeTimer = null;
        }, 120);
      };

      menuTrigger.addEventListener('pointerenter', openMenu);
      menuTrigger.addEventListener('focus', openMenu);
      menuTrigger.addEventListener('pointerleave', closeMenu);
      menuTrigger.addEventListener('blur', closeMenu);
      menuPanel.addEventListener('pointerenter', openMenu);
      menuPanel.addEventListener('pointerleave', closeMenu);
      menuPanel.addEventListener('focusout', function (event) {
        if (!menuPanel.contains(event.relatedTarget)) closeMenu();
      });
      document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && menuTrigger.getAttribute('aria-expanded') === 'true') {
          if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
          CLOSED_CLASSES.forEach(function (name) { menuPanel.classList.add(name); });
          menuPanel.setAttribute('inert', '');
          menuTrigger.setAttribute('aria-expanded', 'false');
        }
      });
    }
  } catch (error) {
    /* the menu stays shut rather than break the page */
  }
})();
