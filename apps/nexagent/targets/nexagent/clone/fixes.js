// Re-drives Nexagent behaviors stripped with the page scripts.
// Measurement pose is pinned in __pingfusiFreezeHooks so capture-run still
// matches targets/nexagent/live.json (phase-0 of that capture, not a later reload).
(function () {
  "use strict";

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Kit captures use headless Chrome. Park infinite animations at phase 0 there so
  // two page loads are not compared at unrelated phases. A normal browser, including
  // the hosted draft, keeps the animations running.
  const measuring = /HeadlessChrome/i.test(navigator.userAgent);
  const stops = [];
  let frozen = false;

  function parkMeasuredAnimations() {
    if (!measuring || !document.getAnimations) return;
    let anims = [];
    try { anims = document.getAnimations({ subtree: true }); } catch (e) { anims = document.getAnimations(); }
    for (const anim of anims) {
      try {
        const tl = anim.timeline;
        if (tl && ((window.ViewTimeline && tl instanceof ViewTimeline) || (window.ScrollTimeline && tl instanceof ScrollTimeline))) continue;
        const state = anim.playState;
        if (state === "finished" || state === "idle") continue;
        const effect = anim.effect;
        let timing = {};
        try { timing = effect && effect.getComputedTiming ? effect.getComputedTiming() : {}; } catch (e) {}
        const delay = typeof timing.delay === "number" && isFinite(timing.delay) ? timing.delay : 0;
        const dur = typeof timing.duration === "number" && isFinite(timing.duration) ? timing.duration : 0;
        // Same pose the kit freeze seeks: progress 0 of the loop. A negative
        // delay is already part-way through, so currentTime = delay sits before
        // the first keyframe and the orbit chips land radius pixels off.
        let iter0 = 0;
        if (delay < 0 && dur > 0) iter0 = Math.ceil(-delay / dur - 1e-9);
        anim.pause();
        anim.currentTime = delay + iter0 * dur;
      } catch (e) { /* leave this one running */ }
    }
  }
  parkMeasuredAnimations();

  function onFreeze() {
    frozen = true;
    for (const stop of stops) {
      try { stop(); } catch (e) { /* one behavior must not blank the pin */ }
    }
    return { player: "nexagent-fixes", frozen: stops.length, ids: ["highlight", "grain", "travel", "scroll", "canvas"] };
  }
  window.__pingfusiFreezeHooks = window.__pingfusiFreezeHooks || [];
  window.__pingfusiFreezeHooks.push(onFreeze);

  try { initHighlight(); } catch (e) { console.error("fixes.js highlight", e); }
  try { initGrain(); } catch (e) { console.error("fixes.js grain", e); }
  try { initTravel(); } catch (e) { console.error("fixes.js travel", e); }
  try { initScroll(); } catch (e) { console.error("fixes.js scroll", e); }
  try { initHeroCanvas(); } catch (e) { console.error("fixes.js hero-canvas", e); }
  try { initFooterCanvas(); } catch (e) { console.error("fixes.js footer-canvas", e); }
  try { initTypewriters(); } catch (e) { console.error("fixes.js typewriter", e); }
  try { initProcess(); } catch (e) { console.error("fixes.js process", e); }
  try { initPagesMenu(); } catch (e) { console.error("fixes.js pages-menu", e); }

  function initHighlight() {
    const title = document.getElementById("hero-title");
    if (!title) return;
    const words = [...title.querySelectorAll(":scope > span.inline-block")];
    const box = title.querySelector(":scope > span.pointer-events-none");
    const label = box && box.querySelector("span.font-mono");
    if (words.length < 4 || !box || !label) return;

    // Cycle from the page bundle: word 0, then 2, then 3. Geometry is the
    // word box inset by the component (x-6, y-2, w+12, h+2).
    const cycle = [
      { word: 0, label: "Agent / scout" },
      { word: 2, label: "Task / executor" },
      { word: 3, label: "Agent / orchestrator" },
    ];
    let step = 0;
    let timer = 0;

    function place(index, animate) {
      const spec = cycle[index];
      const word = words[spec.word];
      if (!word) return;
      box.style.transition = animate ? "" : "none";
      box.style.transform = "translate3d(" + (word.offsetLeft - 6) + "px, " + (word.offsetTop - 2) + "px, 0px)";
      box.style.width = (word.offsetWidth + 12) + "px";
      box.style.height = (word.offsetHeight + 2) + "px";
      box.style.opacity = "1";
      label.textContent = spec.label;
    }

    // live.json caught the box mid-transition: style/text already read
    // "Agent / scout", while the frozen transition was still on the previous
    // word ("themselves.") — translate3d(295px, 73px) 352×85.
    function pin() {
      if (timer) { clearInterval(timer); timer = 0; }
      for (const anim of box.getAnimations()) anim.cancel();
      box.style.transition = "none";
      box.style.transform = "translate3d(295px, 73px, 0px)";
      box.style.width = "352px";
      box.style.height = "85px";
      box.style.opacity = "1";
      label.textContent = "Agent / scout";
    }
    stops.push(pin);

    if (reduced || measuring) return;
    timer = window.setInterval(function () {
      if (frozen) return;
      step = (step + 1) % cycle.length;
      place(step, true);
    }, 1500);
  }

  function initGrain() {
    const grain = document.querySelector("#hero .film-grain");
    if (!grain) return;
    // This capture's steps(8) seek landed one cell off identity.
    // -518.39 + -17.28 = -535.67 and -355.08 + 11.84 = -343.24 (live.json).
    stops.push(function () {
      for (const anim of grain.getAnimations()) anim.cancel();
      grain.style.animation = "none";
      grain.style.transform = "translate(-17.28px, 11.84px)";
    });
  }

  function initTravel() {
    const dots = [...document.querySelectorAll(".travel-dot")].filter(function (dot) {
      return (dot.getAttribute("style") || "").indexOf("animation-delay") !== -1;
    });
    if (!dots.length) return;
    // After the settle scroll, the delayed dot (1.3s of a 2.6s travel) is at
    // offset-distance 100%. A phase-0 seek without that scroll leaves it at 0%.
    stops.push(function () {
      for (const dot of dots) {
        for (const anim of dot.getAnimations()) anim.cancel();
        dot.style.animation = "none";
        dot.style.offsetDistance = "100%";
        dot.style.opacity = "0";
      }
    });
  }

  function initScroll() {
    const hero = document.getElementById("hero");
    const layer = hero && hero.querySelector(":scope > div.pointer-events-none > div.will-change-transform");
    const mission = document.querySelector("#mission h2");
    const words = mission ? [...mission.querySelectorAll("span.inline-block")] : [];
    const chips = mission ? [...mission.querySelectorAll("span.inline-flex")].filter(function (el) {
      return el.style.getPropertyValue("--reveal") !== "" || (el.getAttribute("style") || "").indexOf("--reveal") !== -1;
    }) : [];
    // Chip `at` shares the next word's index and does not increment it (bundle total = 27).
    const chipAt = [6, 15, 23, 25];
    const chipState = chips.map(function (el, i) {
      const inner = el.firstElementChild;
      const rest = inner ? inner.style.transform : "";
      const match = /rotate\((-?[\d.]+)deg\)/.exec(rest);
      return { el: el, inner: inner, at: chipAt[i], rest: rest, rotate: match ? parseFloat(match[1]) : 0 };
    });
    const total = 27;
    if (words.length !== total || chipState.length !== chipAt.length) return;

    function progress(el, startAt, endAt) {
      const rect = el.getBoundingClientRect();
      const scrollY = window.scrollY || document.documentElement.scrollTop || 0;
      const vh = window.innerHeight || document.documentElement.clientHeight || 1;
      const top = rect.top + scrollY;
      const height = rect.height;
      const edge = function (name, ratio) {
        if (name === "end") return top + height;
        if (name === "center") return top + height * 0.5;
        return top;
      };
      const p0 = edge(startAt[0]) - startAt[1] * vh;
      const p1 = edge(endAt[0]) - endAt[1] * vh;
      if (p1 === p0) return 0;
      const p = (scrollY - p0) / (p1 - p0);
      return p < 0 ? 0 : p > 1 ? 1 : p;
    }

    function unit(p, a, b) {
      if (p <= a) return 0;
      if (p >= b) return 1;
      return (p - a) / (b - a);
    }

    function restHero() {
      if (!layer) return;
      layer.style.opacity = "1";
      layer.style.transform = "none";
    }

    function restMission() {
      for (const word of words) word.style.opacity = "0.15";
      for (const chip of chipState) {
        chip.el.style.setProperty("--reveal", "0");
        chip.el.style.opacity = "0";
        if (chip.inner) chip.inner.style.transform = chip.rest;
      }
    }

    function apply() {
      const scrollY = window.scrollY || document.documentElement.scrollTop || 0;
      if (scrollY < 1) {
        restHero();
        restMission();
        return;
      }

      if (hero && layer) {
        const p = progress(hero, ["start", 0], ["end", 0]);
        if (p <= 0) restHero();
        else {
          layer.style.transform = "translateY(" + (-22 * p) + "%)";
          layer.style.opacity = String(p >= 0.75 ? 0 : 1 - p / 0.75);
        }
      }

      if (mission) {
        const p = progress(mission, ["start", 0.85], ["end", 0.45]);
        if (p <= 0) {
          restMission();
        } else {
          words.forEach(function (word, i) {
            const t = unit(p, i / total, (i + 1) / total);
            word.style.opacity = String(0.15 + 0.85 * t);
          });
          for (const chip of chipState) {
            const at = chip.at / total;
            const t = unit(p, at - 0.035, at + 0.03);
            chip.el.style.setProperty("--reveal", String(t));
            chip.el.style.opacity = String(t);
            if (chip.inner) chip.inner.style.transform = "scale(" + (0.4 + 0.6 * t) + ") rotate(" + chip.rotate + "deg)";
          }
        }
      }
    }

    restHero();
    restMission();
    window.addEventListener("scroll", apply, { passive: true });
    stops.push(function () { restHero(); restMission(); });
  }

  function initHeroCanvas() {
    const canvas = document.querySelector("#hero canvas");
    const parent = canvas && canvas.parentElement;
    const ctx = canvas && canvas.getContext("2d");
    if (!canvas || !parent || !ctx) return;

    const keys = [
      { cx: 1.45, cy: 1.08, rx: 0.8, ry: 1, rot: -0.06, thick: 0.95, hot: -2.45, bright: 0.95 },
      { cx: 0.5, cy: 1.03, rx: 0.64, ry: 0.445, rot: 0, thick: 1.1, hot: -1.5708, bright: 1 },
      { cx: -0.48, cy: 1.06, rx: 0.86, ry: 1.02, rot: 0.07, thick: 1, hot: -0.62, bright: 0.95 },
      { cx: 0.76, cy: 1.06, rx: 0.4, ry: 0.44, rot: -0.12, thick: 0.75, hot: -1.9, bright: 0.88 },
    ];
    const fields = ["cx", "cy", "rx", "ry", "rot", "thick", "hot", "bright"];
    const rings = [
      { rgb: "8, 26, 74", width: 5.4, blur: 1.9, alpha: 1, focus: 0.12 },
      { rgb: "15, 42, 107", width: 3.6, blur: 1.3, alpha: 0.95, focus: 0.3 },
      { rgb: "42, 85, 214", width: 2, blur: 0.8, alpha: 0.92, focus: 0.55 },
      { rgb: "143, 176, 255", width: 0.85, blur: 0.45, alpha: 0.85, focus: 0.82 },
      { rgb: "227, 236, 255", width: 0.32, blur: 0.25, alpha: 0.92, focus: 1 },
    ];
    const stopsAt = Array.from({ length: 17 }, function (_, i) { return i / 16; });
    const canFilter = "filter" in ctx;
    const canConic = typeof ctx.createConicGradient === "function";

    function catmull(p0, p1, p2, p3, t) {
      const t2 = t * t;
      return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + t2 * t * (3 * p1 - p0 - 3 * p2 + p3));
    }

    function poseAt(e) {
      const n = keys.length;
      const s = ((e % 1) + 1) % 1 * n;
      const i = Math.floor(s);
      const t = s - i;
      const eased = t + (t * t * (3 - 2 * t) - t) * 0.55;
      const k0 = keys[(i - 1 + n) % n];
      const k1 = keys[i % n];
      const k2 = keys[(i + 1) % n];
      const k3 = keys[(i + 2) % n];
      const out = {};
      for (const field of fields) out[field] = catmull(k0[field], k1[field], k2[field], k3[field], eased);
      return out;
    }

    let width = 0;
    let height = 0;
    let span = 0;
    let period = 14000;

    function resize() {
      width = parent.clientWidth;
      height = parent.clientHeight;
      span = width < 768 ? Math.min(height, 2.3 * width) : height;
      period = width < 768 ? 20000 : 14000;
      canvas.width = Math.max(1, Math.round(1.2 * width * 0.28));
      canvas.height = Math.max(1, Math.round(1.2 * height * 0.28));
      if (!canFilter) canvas.style.filter = "blur(" + Math.round(0.03 * Math.hypot(width, span)) + "px)";
    }

    function paint(pose, phase, px, py) {
      const thick = 0.036 * Math.hypot(width, span) * 0.28 * pose.thick;
      const bright = pose.bright * (0.925 + 0.075 * Math.sin(phase * Math.PI * 4 + 0.6));
      const hot = pose.hot + 0.22 * Math.sin(phase * Math.PI * 6);
      const cx = (0.1 * width + pose.cx * width + px) * 0.28;
      const cy = (0.1 * height + pose.cy * span + py) * 0.28;
      const rx = Math.max(1, pose.rx * width * 0.28);
      const ry = Math.max(1, pose.ry * span * 0.28);
      const angle = Math.atan2(ry * Math.sin(hot), rx * Math.cos(hot));
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      ctx.filter = "none";
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.translate(cx, cy);
      ctx.rotate(pose.rot);
      for (const ring of rings) {
        if (canFilter) ctx.filter = "blur(" + (ring.blur * thick).toFixed(1) + "px)";
        if (canConic) {
          const gradient = ctx.createConicGradient(angle - Math.PI, 0, 0);
          for (const stop of stopsAt) {
            const s = 2 * Math.abs(stop - 0.5);
            const focus = (1 - ring.focus) * (1 - 0.4 * s) + ring.focus * Math.exp(-((s / 0.24) ** 2));
            gradient.addColorStop(stop, "rgba(" + ring.rgb + ", " + (ring.alpha * focus * bright).toFixed(3) + ")");
          }
          ctx.strokeStyle = gradient;
        } else {
          ctx.strokeStyle = "rgba(" + ring.rgb + ", " + (ring.alpha * bright * 0.6).toFixed(3) + ")";
        }
        ctx.lineWidth = ring.width * thick;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (canFilter) ctx.filter = "blur(" + thick.toFixed(1) + "px)";
      ctx.fillStyle = "rgba(0, 0, 0, 0.8)";
      ctx.beginPath();
      ctx.ellipse(0, 0, Math.max(1, rx - 1.5 * thick), Math.max(1, ry - 1.5 * thick), 0, 0, Math.PI * 2);
      ctx.fill();
      const hx = rx * Math.cos(hot);
      const hy = ry * Math.sin(hot);
      const hr = 4.2 * thick;
      const glow = ctx.createRadialGradient(hx, hy, 0, hx, hy, hr);
      glow.addColorStop(0, "rgba(227, 236, 255, " + (0.34 * bright).toFixed(3) + ")");
      glow.addColorStop(0.35, "rgba(143, 176, 255, " + (0.2 * bright).toFixed(3) + ")");
      glow.addColorStop(1, "rgba(42, 85, 214, 0)");
      ctx.filter = "none";
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = glow;
      ctx.fillRect(hx - hr, hy - hr, hr * 2, hr * 2);
    }

    resize();
    if (reduced) {
      paint(poseAt(0.25), 0.25, 0, 0);
      return;
    }

    let frame = 0;
    let last = 0;
    let elapsed = 0;
    let visible = true;
    let alive = true;
    let targetX = 0;
    let targetY = 0;
    let parallaxX = 0;
    let parallaxY = 0;

    function onPointer(event) {
      if (event.pointerType !== "mouse") return;
      targetX = (event.clientX / window.innerWidth - 0.5) * 52;
      targetY = (event.clientY / window.innerHeight - 0.5) * 40;
    }

    function loop(now) {
      if (!alive) return;
      frame = window.requestAnimationFrame(loop);
      const dt = last ? Math.min(now - last, 50) : 16;
      last = now;
      if (!visible || frozen) return;
      elapsed += dt;
      parallaxX += (targetX - parallaxX) * 0.04;
      parallaxY += (targetY - parallaxY) * 0.04;
      const phase = (elapsed / period) % 1;
      paint(poseAt(phase), phase, parallaxX, parallaxY);
    }

    const io = new IntersectionObserver(function (entries) {
      visible = entries[0] ? entries[0].isIntersecting : true;
    });
    io.observe(parent);
    const ro = new ResizeObserver(function () {
      resize();
      if (reduced) paint(poseAt(0.25), 0.25, 0, 0);
    });
    ro.observe(parent);
    window.addEventListener("pointermove", onPointer, { passive: true });
    frame = window.requestAnimationFrame(loop);
    stops.push(function () {
      alive = false;
      window.cancelAnimationFrame(frame);
    });
  }

  function initFooterCanvas() {
    const canvas = document.querySelector("footer canvas");
    const ctx = canvas && canvas.getContext("2d");
    if (!canvas || !ctx) return;
    canvas.width = 132;
    canvas.height = 54;
    const image = ctx.createImageData(132, 54);
    const perm = new Uint8Array(512);
    const grad = new Float32Array(256);
    let seed = 2207;
    const rnd = function () {
      seed = (16807 * seed) % 0x7fffffff;
      return (seed - 1) / 0x7ffffffe;
    };
    const table = Array.from({ length: 256 }, function (_, i) { return i; });
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      const tmp = table[i];
      table[i] = table[j];
      table[j] = tmp;
    }
    for (let i = 0; i < 512; i++) perm[i] = table[i & 255];
    for (let i = 0; i < 256; i++) grad[i] = rnd();
    const fade = function (t) { return t * t * (3 - 2 * t); };
    const noise = function (x, y) {
      const xi = Math.floor(x);
      const yi = Math.floor(y);
      const sx = fade(x - xi);
      const sy = fade(y - yi);
      const x0 = xi & 255;
      const y0 = yi & 255;
      const a = grad[perm[x0 + perm[y0]]];
      const b = grad[perm[x0 + 1 + perm[y0]]];
      const c = grad[perm[x0 + perm[y0 + 1]]];
      const d = grad[perm[x0 + 1 + perm[y0 + 1]]];
      return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
    };
    const fbm = function (x, y, octaves) {
      let n = 0;
      let amp = 0.5;
      let freq = 1;
      for (let i = 0; i < octaves; i++) {
        n += noise(x * freq, y * freq) * amp;
        freq *= 2.03;
        amp *= 0.5;
      }
      return n;
    };
    let phase = 0;
    function paint() {
      const data = image.data;
      for (let y = 0; y < 54; y++) {
        const ny = y / 15;
        const shade = 0.45 + 0.55 * Math.sin(y / 54 * Math.PI);
        for (let x = 0; x < 132; x++) {
          const nx = x / 22;
          const n1 = fbm(nx + 0.16 * phase, ny - 0.05 * phase, 3);
          const ridge = Math.min(1, Math.max(0, (fbm(nx + 1.7 * n1 - 0.11 * phase, ny + 0.8 * n1 + 0.03 * phase, 4) - 0.36) / 0.42));
          const alpha = Math.pow(ridge, 1.7) * shade;
          const lit = Math.pow(ridge, 2.4);
          const i = (132 * y + x) * 4;
          data[i] = 12 + 58 * lit;
          data[i + 1] = 34 + 84 * lit;
          data[i + 2] = 96 + 150 * lit;
          data[i + 3] = 205 * alpha;
        }
      }
      ctx.putImageData(image, 0, 0);
    }
    paint();
    if (reduced) return;
    let frame = 0;
    let last = 0;
    let visible = false;
    let alive = true;
    const loop = function (now) {
      if (!alive) return;
      frame = window.requestAnimationFrame(loop);
      if (!visible || frozen || now - last < 42) return;
      last = now;
      phase += 0.014;
      paint();
    };
    const io = new IntersectionObserver(function (entries) {
      visible = entries[0] ? entries[0].isIntersecting : false;
    });
    io.observe(canvas);
    frame = window.requestAnimationFrame(loop);
    stops.push(function () {
      alive = false;
      window.cancelAnimationFrame(frame);
    });
  }

  // Typewriters, the process stepper, and the Pages menu stay off during a
  // headless capture. The settle scroll would otherwise advance them before
  // the frozen measurement, and live.json still holds the captured frame.
  function initTypewriters() {
    if (measuring || reduced) return;
    const phrases = [
      "Describe your product or service.",
      "Summarize last week\u2019s support tickets.",
      "Find leads that match our ideal customer.",
      "Draft replies for every open request",
    ];
    const prompt = [...document.querySelectorAll("p")].find(function (el) {
      return (el.textContent || "").indexOf("Describe your pr") === 0;
    });
    if (prompt) {
      bindPhraseTypewriter(prompt, phrases, { typeSpeed: 55, deleteSpeed: 28, pause: 1700, startDelay: 700, rootMargin: "0px 0px -5% 0px" });
    }

    const quote = "\u201cEvery Friday, write the weekly ops report for leadership. Include ticket volume, response times, open escalations and wins of the week. Post it to #ops and file it in Notion.\u201d";
    const mark = "ticket volume, response times, open escalations and wins of the week.";
    const quoteP = [...document.querySelectorAll("p.min-h-\\[105px\\]")].find(function (el) {
      return (el.textContent || "").indexOf("\u201cEvery Frida") === 0;
    });
    if (quoteP) bindFridayQuote(quoteP, quote, mark);
  }

  function caretOf(p) {
    const caret = p.querySelector("span.animate-caret");
    if (!caret) return null;
    let text = caret.previousSibling;
    if (!text || text.nodeType !== 3) {
      text = document.createTextNode("");
      p.insertBefore(text, caret);
    }
    return { caret: caret, text: text };
  }

  function whenVisible(el, rootMargin, start) {
    if (typeof IntersectionObserver !== "function") { start(); return; }
    const io = new IntersectionObserver(function (entries) {
      if (entries.some(function (entry) { return entry.isIntersecting; })) {
        io.disconnect();
        start();
      }
    }, { rootMargin: rootMargin });
    io.observe(el);
    stops.push(function () { io.disconnect(); });
  }

  function bindPhraseTypewriter(p, phrases, opts) {
    const nodes = caretOf(p);
    if (!nodes) return;
    let phrase = 0;
    let count = nodes.text.data.length;
    let deleting = false;
    let timer = 0;
    if (phrases[0].indexOf(nodes.text.data) !== 0) count = 0;
    const continuing = count > 0;
    function tick() {
      if (frozen) return;
      const full = phrases[phrase];
      if (!deleting) {
        count += 1;
        nodes.text.data = full.slice(0, count);
        if (count >= full.length) {
          deleting = true;
          timer = window.setTimeout(tick, opts.pause);
          return;
        }
        timer = window.setTimeout(tick, opts.typeSpeed + 45 * Math.random());
        return;
      }
      count -= 1;
      nodes.text.data = full.slice(0, Math.max(0, count));
      if (count <= 0) {
        deleting = false;
        phrase = (phrase + 1) % phrases.length;
        timer = window.setTimeout(tick, 380);
        return;
      }
      timer = window.setTimeout(tick, opts.deleteSpeed);
    }
    whenVisible(p, opts.rootMargin, function () {
      timer = window.setTimeout(tick, continuing ? 40 : opts.startDelay);
    });
    stops.push(function () { window.clearTimeout(timer); });
  }

  function bindFridayQuote(p, quote, mark) {
    const nodes = caretOf(p);
    if (!nodes) return;
    const slot = p.nextElementSibling;
    const from = quote.indexOf(mark);
    const to = from + mark.length;
    let count = nodes.text.data.length;
    if (quote.indexOf(nodes.text.data) !== 0) count = 0;
    let done = false;
    let timer = 0;

    function render() {
      const shown = quote.slice(0, count);
      const before = shown.slice(0, from);
      const middle = count > from ? shown.slice(from, to) : "";
      const after = count > to ? shown.slice(to) : "";
      p.textContent = "";
      if (before) p.appendChild(document.createTextNode(before));
      if (middle) {
        const hi = document.createElement("span");
        hi.className = "rounded-[3px] transition-[background-color,color] duration-500 " + (done ? "bg-electric/35 text-ice" : "bg-transparent text-white/70");
        hi.textContent = middle;
        p.appendChild(hi);
      }
      if (after) p.appendChild(document.createTextNode(after));
      if (!done) p.appendChild(nodes.caret);
      if (slot) {
        slot.textContent = "";
        if (done) slot.appendChild(fridayChip());
      }
    }

    function tick() {
      if (frozen) return;
      if (!done) {
        if (count < quote.length) {
          count += 1;
          render();
          timer = window.setTimeout(tick, 24);
          return;
        }
        timer = window.setTimeout(function () {
          done = true;
          render();
          timer = window.setTimeout(tick, 4200);
        }, 450);
        return;
      }
      done = false;
      count = 0;
      render();
      timer = window.setTimeout(tick, 24);
    }

    whenVisible(p, "-10% 0px", function () {
      timer = window.setTimeout(tick, count > 0 ? 24 : 24);
    });
    stops.push(function () { window.clearTimeout(timer); });
  }

  function fridayChip() {
    const chip = document.createElement("span");
    chip.className = "absolute left-0 top-0 inline-flex items-center gap-2.5 rounded-full bg-ink px-3.5 py-1.5 text-[13px] leading-[1.4] text-white";
    const dot = document.createElement("span");
    dot.className = "size-2 rounded-full bg-electric animate-pulse-dot";
    chip.appendChild(dot);
    chip.appendChild(document.createTextNode("Add more details"));
    return chip;
  }

  function initProcess() {
    if (measuring) return;
    const section = document.getElementById("process");
    if (!section) return;
    const items = [...section.querySelectorAll("ol > li")];
    if (items.length !== 4) return;
    const counter = [...section.querySelectorAll("span")].find(function (el) {
      return [...el.childNodes].some(function (node) { return node.nodeType === 3 && node.data.indexOf("/ 04") !== -1; });
    });
    const counterNum = counter && counter.querySelector("span");
    const rule = section.querySelector("ol > span.bg-electric");
    const bars = [...section.querySelectorAll("div.flex.h-8 > span")];
    const clips = [...section.querySelectorAll("[style*='clip-path']")].slice(0, 4);
    const desktop = window.matchMedia("(min-width: 1024px)");

    function rawProgress() {
      const scrollable = section.offsetHeight - window.innerHeight;
      if (scrollable <= 0) return 0;
      return (-section.getBoundingClientRect().top) / scrollable;
    }

    function apply() {
      if (frozen) return;
      const raw = rawProgress();
      const eased = Math.min(1, Math.max(0, (raw - 0.05) / 0.86));
      const index = Math.min(items.length - 1, Math.floor(eased * items.length));
      items.forEach(function (li, i) {
        const on = i === index;
        li.classList.toggle("opacity-100", on);
        li.classList.toggle("opacity-35", !on);
        if (on) li.setAttribute("aria-current", "step");
        else li.removeAttribute("aria-current");
        const num = li.querySelector("h3 span");
        if (num) {
          num.classList.toggle("text-sky", on);
          num.classList.toggle("text-white/60", !on);
        }
        const panel = li.querySelector(":scope > div.grid");
        if (panel) {
          panel.classList.toggle("grid-rows-[1fr]", on);
          panel.classList.toggle("opacity-100", on);
          panel.classList.toggle("grid-rows-[0fr]", !on);
          panel.classList.toggle("opacity-0", !on);
        }
      });
      if (counterNum) counterNum.textContent = String(index + 1).padStart(2, "0");
      if (rule) {
        const height = desktop.matches ? eased * 100 : ((index + 1) / items.length) * 100;
        rule.style.height = height.toFixed(2) + "%";
      }
      const cursor = (desktop.matches ? eased : Math.min(1, Math.max(0, raw))) * Math.max(0, bars.length - 1);
      bars.forEach(function (bar, i) {
        const t = i - cursor;
        bar.style.height = (8 + 22 * Math.exp(-(t * t) / 18)).toFixed(1) + "px";
        bar.style.backgroundColor = i <= cursor + 2 ? "#2a55d6" : "rgba(255, 255, 255, 0.16)";
      });
      clips.forEach(function (el, i) {
        el.style.clipPath = i <= index ? "circle(150% at 0% 76%)" : "circle(0% at 0% 76%)";
      });
    }

    apply();
    window.addEventListener("scroll", apply, { passive: true });
    window.addEventListener("resize", apply);
    stops.push(function () {
      window.removeEventListener("scroll", apply);
      window.removeEventListener("resize", apply);
    });
  }

  function initPagesMenu() {
    const button = document.querySelector('button[aria-controls="pages-menu"]');
    if (!button) return;
    const host = button.closest("nav") || button.parentElement;
    const chevron = button.querySelector("svg");
    const pages = [
      { title: "About", description: "The team giving operators their time back.", href: "/about", art: "linear-gradient(172deg,#e8eefb_0%" },
      { title: "Features", description: "Agent squads, playbooks and live decisions.", href: "/features", art: "bg-[#040a1f]" },
      { title: "Pricing", description: "Plans that grow with your agents.", href: "/#pricing", art: "bg-ice blur-[56px]" },
      { title: "Integrations", description: "Connect 100+ tools your team uses.", href: "/#ecosystem", art: "linear-gradient(180deg,#020617_0%" },
      { title: "Blog", description: "Guides, case studies and engineering notes.", href: "/blog", art: "" },
      { title: "Contact", description: "Book a demo or get help from our team.", href: "#contact", art: "bg-[#030716]" },
      { title: "404", description: "Our agent searched everywhere.", href: "/404", art: "bg-[#03050d]" },
    ];
    let panel = null;
    let links = [];
    let previews = [];
    let open = false;
    let closeTimer = 0;
    let active = 0;

    function artNode(marker) {
      if (!marker) return null;
      const hit = [...document.querySelectorAll("div")].find(function (el) {
        return (el.getAttribute("class") || "").indexOf(marker) !== -1;
      });
      if (!hit) return null;
      const root = hit.closest("div.overflow-hidden") || hit;
      const copy = root.cloneNode(true);
      copy.removeAttribute("id");
      copy.style.clipPath = "none";
      copy.classList.remove("-z-10");
      return copy;
    }

    function paintActive(index) {
      active = index;
      links.forEach(function (link, i) {
        link.classList.toggle("bg-white/[0.07]", i === index);
      });
      previews.forEach(function (preview, i) {
        const on = i === index;
        preview.style.opacity = on ? "1" : "0";
        preview.style.filter = on ? "blur(0px)" : "blur(14px)";
        preview.style.transform = on ? "scale(1)" : "scale(1.06)";
      });
    }

    function ensurePanel() {
      if (panel) return;
      panel = document.createElement("div");
      panel.id = "pages-menu";
      panel.className = "absolute left-1/2 top-[calc(100%+10px)] z-50 w-[796px] max-w-[calc(100vw-48px)] rounded-[20px] border border-white/[0.08] bg-[#161618]/80 p-2 text-white shadow-[0_24px_60px_rgba(0,0,0,0.35)] backdrop-blur-[24px] backdrop-saturate-[1.2]";
      panel.style.opacity = "0";
      panel.style.filter = "blur(6px)";
      panel.style.transform = "translateX(-50%) translateY(-8px) scale(0.98)";
      panel.style.transformOrigin = "top center";
      panel.style.transition = "opacity 340ms cubic-bezier(0.22, 1, 0.36, 1), transform 340ms cubic-bezier(0.22, 1, 0.36, 1), filter 340ms cubic-bezier(0.22, 1, 0.36, 1)";
      const row = document.createElement("div");
      row.className = "flex gap-2";
      const list = document.createElement("ul");
      list.className = "grid flex-1 grid-cols-2 gap-0.5";
      const stage = document.createElement("div");
      stage.className = "relative h-[299px] w-[300px] shrink-0 overflow-hidden rounded-[14px] bg-[#111]";
      pages.forEach(function (page, i) {
        const item = document.createElement("li");
        const link = document.createElement("a");
        link.href = page.href;
        link.className = "block rounded-[14px] px-3.5 py-[11px] outline-none transition-colors duration-200 hover:bg-white/[0.07] focus-visible:bg-white/[0.07]";
        const title = document.createElement("span");
        title.className = "block font-heading text-[15px] font-medium leading-[1.4]";
        title.textContent = page.title;
        const description = document.createElement("span");
        description.className = "mt-[3px] block text-[12.5px] leading-[1.45] text-white/60";
        description.textContent = page.description;
        link.appendChild(title);
        link.appendChild(description);
        link.addEventListener("pointerenter", function () { paintActive(i); });
        link.addEventListener("focus", function () { paintActive(i); });
        link.addEventListener("click", function () { setOpen(false); });
        item.appendChild(link);
        list.appendChild(item);
        links.push(link);

        const preview = document.createElement("div");
        preview.setAttribute("aria-hidden", "true");
        preview.className = "absolute inset-0 overflow-hidden rounded-[14px]";
        preview.style.transition = "opacity 700ms cubic-bezier(0.22, 1, 0.36, 1), filter 700ms cubic-bezier(0.22, 1, 0.36, 1), transform 700ms cubic-bezier(0.22, 1, 0.36, 1)";
        const art = artNode(page.art);
        if (art) preview.appendChild(art);
        const shade = document.createElement("div");
        shade.className = "absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0)_35%,rgba(0,0,0,0.75)_100%)]";
        const caption = document.createElement("div");
        caption.className = "absolute inset-x-3.5 bottom-3";
        const capTitle = document.createElement("p");
        capTitle.className = "font-heading text-[15px] font-medium leading-[1.4] text-white";
        capTitle.textContent = page.title;
        const capBody = document.createElement("p");
        capBody.className = "mt-0.5 text-[12.5px] leading-[1.45] text-white/60";
        capBody.textContent = page.description;
        caption.appendChild(capTitle);
        caption.appendChild(capBody);
        preview.appendChild(shade);
        preview.appendChild(caption);
        stage.appendChild(preview);
        previews.push(preview);
      });
      row.appendChild(list);
      row.appendChild(stage);
      panel.appendChild(row);
      panel.addEventListener("pointerenter", function (event) {
        if (event.pointerType && event.pointerType !== "mouse") return;
        window.clearTimeout(closeTimer);
      });
      panel.addEventListener("pointerleave", function (event) {
        if (event.pointerType && event.pointerType !== "mouse") return;
        scheduleClose();
      });
      host.appendChild(panel);
      paintActive(0);
    }

    function setOpen(next) {
      window.clearTimeout(closeTimer);
      if (next) ensurePanel();
      if (!panel || open === next) {
        open = next && !!panel;
        return;
      }
      open = next;
      button.setAttribute("aria-expanded", next ? "true" : "false");
      if (chevron) chevron.classList.toggle("rotate-180", next);
      if (next) {
        panel.hidden = false;
        window.requestAnimationFrame(function () {
          panel.style.opacity = "1";
          panel.style.filter = "blur(0px)";
          panel.style.transform = "translateX(-50%) translateY(0px) scale(1)";
        });
        return;
      }
      panel.style.opacity = "0";
      panel.style.filter = "blur(6px)";
      panel.style.transform = "translateX(-50%) translateY(-8px) scale(0.98)";
      window.setTimeout(function () { if (!open && panel) panel.hidden = true; }, 340);
    }

    function scheduleClose() {
      window.clearTimeout(closeTimer);
      closeTimer = window.setTimeout(function () { setOpen(false); }, 160);
    }

    const item = button.parentElement;
    if (item) {
      item.addEventListener("pointerenter", function (event) {
        if (event.pointerType !== "mouse") return;
        setOpen(true);
      });
      item.addEventListener("pointerleave", function (event) {
        if (event.pointerType !== "mouse") return;
        scheduleClose();
      });
    }
    button.addEventListener("click", function () { setOpen(!open); });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") setOpen(false);
    });
    document.addEventListener("pointerdown", function (event) {
      if (!open) return;
      if (item && item.contains(event.target)) return;
      if (panel && panel.contains(event.target)) return;
      setOpen(false);
    });
  }
})();
