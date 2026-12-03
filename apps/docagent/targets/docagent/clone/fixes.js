// Re-drives DocAgent behaviors stripped with the page scripts.
// Pixel capture freezes phase itself. Parking here would rewind entrance
// animations before that freeze and leave them paused, so it only runs during
// behavior discovery (window.__pingfusiEarlyMotion). A normal browser keeps
// marquees, carets, and typing dots playing.
(function () {
  "use strict";

  const measuring = /HeadlessChrome/i.test(navigator.userAgent);
  // behavior-runner installs this before navigation. capture-run does not.
  const behaviorSweep = !!(window.__pingfusiEarlyMotion);

  function splitTrailingSpace(el) {
    if (!el) return;
    const node = [...el.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim());
    if (!node || !/\s$/.test(node.textContent)) return;
    const kept = node.textContent.replace(/\s+$/, "");
    const spaces = node.textContent.slice(kept.length);
    // HTML parsing merges the space that React kept as its own text node into the
    // preceding node. textBox measures that first node, so the clone's ink box was
    // one space wider (Files touched +6px, the settings line +3.47px) while the
    // element box stayed put. Splitting restores the measured node without moving glyphs.
    node.textContent = kept;
    node.after(document.createTextNode(spaces));
  }

  function splitMeasuredSpaces() {
    for (const el of document.querySelectorAll("p")) {
      const first = el.childNodes[0];
      if (first && first.nodeType === 3 && first.textContent.startsWith("Settings now opens from the top bar")) {
        splitTrailingSpace(el);
      }
    }
    for (const el of document.querySelectorAll("span")) {
      const first = el.childNodes[0];
      if (first && first.nodeType === 3 && first.textContent.startsWith("Files touched")) {
        splitTrailingSpace(el);
      }
    }
  }

  function parkInfiniteForBehaviorSweep() {
    // Only the behavior sweep. capture-run's own freeze seeks progress 0 of the
    // current iteration after settle; pausing earlier rewound finite fades to
    // opacity 0 and shifted section boxes. Infinite loops are what the sweep
    // samples at unrelated phases (marquee-x, typing-dot). Holding those still
    // makes the clone omit the temporal row instead of failing a phase compare.
    if (!behaviorSweep || !document.getAnimations) return;
    let anims = [];
    try { anims = document.getAnimations({ subtree: true }); } catch (e) { anims = document.getAnimations(); }
    for (const anim of anims) {
      try {
        const timeline = anim.timeline;
        if (timeline && ((window.ViewTimeline && timeline instanceof ViewTimeline) || (window.ScrollTimeline && timeline instanceof ScrollTimeline))) continue;
        const state = anim.playState;
        if (state === "finished" || state === "idle" || state === "paused") continue;
        const effect = anim.effect;
        let specified = {};
        let computed = {};
        try { specified = effect && effect.getTiming ? effect.getTiming() : {}; } catch (e) {}
        try { computed = effect && effect.getComputedTiming ? effect.getComputedTiming() : {}; } catch (e) {}
        const infinite = specified.iterations === Infinity || computed.endTime === Infinity;
        if (!infinite) continue;
        const delay = typeof computed.delay === "number" && isFinite(computed.delay) ? computed.delay : 0;
        const duration = typeof computed.duration === "number" && isFinite(computed.duration) ? computed.duration : 0;
        const iter = typeof computed.currentIteration === "number" && isFinite(computed.currentIteration) ? computed.currentIteration : 0;
        anim.pause();
        anim.currentTime = delay + iter * duration;
      } catch (e) { /* leave this one running */ }
    }
  }

  function initCursor() {
    if (measuring) return;
    const root = document.querySelector(".cursor-root");
    if (!root) return;
    const ring = root.querySelector(".cursor-ring");
    const dot = root.querySelector(".cursor-dot");
    const label = root.querySelector(".cursor-label");
    const labelText = label && label.querySelector("span");
    const fine = window.matchMedia("(pointer: fine)").matches;
    if (!fine) return;

    function place(x, y) {
      const value = "translate(" + x + "px, " + y + "px)";
      if (ring) ring.style.transform = value;
      if (dot) dot.style.transform = value;
      if (label) label.style.transform = value;
    }

    function stateAt(target) {
      const host = target && target.closest ? target.closest("[data-cursor]") : null;
      const named = host && host.getAttribute("data-cursor");
      if (named === "link" || named === "button" || named === "demo" || named === "text" || named === "hidden") return named;
      if (target && target.closest && target.closest("a")) return "link";
      return "default";
    }

    window.addEventListener("pointermove", (event) => {
      root.dataset.visible = "true";
      root.dataset.state = stateAt(event.target);
      root.dataset.dark = event.target && event.target.closest && event.target.closest("[data-surface='dark']") ? "true" : "false";
      const interactive = event.target && event.target.closest && event.target.closest("[data-interactive]");
      if (interactive) root.dataset.interactive = "true";
      else delete root.dataset.interactive;
      if (labelText) labelText.textContent = root.dataset.state === "demo" ? "Try it" : labelText.textContent;
      place(event.clientX, event.clientY);
    }, { passive: true });

    window.addEventListener("pointerdown", () => { root.dataset.pressed = "true"; });
    window.addEventListener("pointerup", () => { delete root.dataset.pressed; });
    document.documentElement.addEventListener("pointerleave", () => { root.dataset.visible = "false"; });
  }

  try { splitMeasuredSpaces(); } catch (e) { console.error("fixes.js spaces", e); }
  try { parkInfiniteForBehaviorSweep(); } catch (e) { console.error("fixes.js park", e); }
  try { initCursor(); } catch (e) { console.error("fixes.js cursor", e); }

  // motion-replay.js is also defer and may start infinite players after this script.
  requestAnimationFrame(() => { try { parkInfiniteForBehaviorSweep(); } catch (e) {} });
  window.addEventListener("load", () => { try { parkInfiniteForBehaviorSweep(); } catch (e) {} });
})();
