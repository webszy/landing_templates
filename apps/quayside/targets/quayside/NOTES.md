# quayside — https://quayside-template.modulify.website/ @ 1728px

CopyAnything (pingfusi 0.18.0) clone. Viewport 1728×982 @2x, Node 24.18.0.

## Iteration log

| round | flagged | gate caught it? | fix | kit change (tool/fixture/instruction) |
|-------|---------|-----------------|-----|----------------------------------------|
| 0 | `--visual` 36/7008 over 0.5px on `span_absolute_8…16` | yes (`score`) | Root cause was NOT those spans: the story-tab progress bar ships `animation: … paused`, so the phase-freeze correctly left it alone, the clone started it at currentTime 0 → 0px wide → the bar dropped out of the painted-leaf enumeration → every later duplicate-named `span_absolute_*` shifted by one. `fixes.js` reproduces the bar's measured width (37.17px, from live.json). 36 → 2 → 0. | candidate: `capture-run` could record a page-authored `paused` animation's `currentTime` in `motion-doc.json` so the draft starts where the capture was, instead of at 0 |
| 0 | `--visual` 2/7014 on `span_absolute_8` (progress bar width) | yes | Same bar, second facet: my first probe measured a different page load (22.72px) than live.json recorded (37.17px). Fixed by deriving the phase from the recorded snapshot, not from a fresh load. | — |
| 0 | behavior: 5 rows out of tolerance (pulse-ring / wash-a,b,c / float-soft) | yes | All are infinite CSS loops sampled at different phases; the keyframes are in the self-hosted CSS, so they are reproduced by construction. Documented in `behavior-deviations.json` with the live/clone matrices. | candidate: the behavior gate could skip end-state comparison for rows whose element carries an infinite `animation-name` (phase is not a stable value) |
| 0 | behavior: 23 declared rows with no disposition | yes | One-shot `fade-soft` / `hero-line` / `quayside-draw` / `chip-pop` animations and `data-reveal` transitions: clone-side discovery attaches after they have finished, so it cannot re-observe them; live's pre-navigation recorder caught them at startup. Each documented with its animation name and duration. | candidate: clone-side discovery could reuse live's pre-navigation recorder window so one-shot startup motion is observable on both sides |
| 0 | Header "Platform" mega-menu never opened in the clone | **no** — no gate covers it (live's probe cannot fire a JS hover menu either) | Reproduced in `fixes.js`: the panel's own `transition-[opacity,translate,visibility]` names the three properties its JS toggles, so the open state is the captured markup minus `invisible` / `opacity-0` / `translate-y-1.5` (+ `inert`). Verified with a real CDP pointer: opacity 0→1, visibility hidden→visible, translate −50% 6px → −50%, aria-expanded false→true. | candidate: a `hover:` row could be gated by driving a REAL pointer (`Input.dispatchMouseEvent`), not a synthetic event — the current probe cannot see this class of menu at all |

## Site-specific findings

- **Next.js SSR + hydration.** `dom.html` is the post-hydration DOM (239KB); `capture-build` preserves the
  `<!doctype html>` (standards mode) and self-hosts 2 stylesheets + 8 woff2 faces. No `<img>`/`<video>` at all —
  every graphic is inline SVG, so the media tier is empty by fact, not by omission.
- **Animated "route map" hero.** 8 SVG `path.route-path` lanes (`#_R_4h76_-lane-0…7`) with dots travelling along
  them via rAF. Not freezable → 14 movers / 1383 marks excluded from the pixel gates with a per-mark receipt.
  The motion pass sampled them (`motion/auto-sample.json`); 3 series were fitted, 1 re-classified as a marquee.
- **Customer belt.** `div.flex.w-max` inside `overflow-hidden.mask-fade-x` — a real translate3d marquee,
  reproduced by the sampled motion track `pass-sampled-fe3fbe3a` (satisfied-by-motion on the behavior gate).
- **Auto-advancing story tabs.** `#story-tab-0…5` + `#story-panel`, each tab carrying its own
  `quayside-progress` bar (see the round-0 row above).
- **Live counters.** "containers released / gate appointments rebooked / …" roll their digits; the digits live in
  the excluded rAF-mover subtrees, so they are receipted rather than pixel-compared.
- **Fonts.** Plus Jakarta Sans (heading + body), JetBrains Mono for the numeric/eyebrow labels.
- **Rendering environment.** This machine denies Chrome's own sandbox (`sandbox initialization failed` → the GPU
  process dies and Chrome exits), so every kit-launched Chrome goes through
  `~/.pingfusi/bin/chrome-no-sandbox.sh` (adds `--no-sandbox --disable-gpu`, `PPK_CHROME`). Both sides are
  captured in that same environment, so the comparison stays like-for-like; a reviewer's browser will render with
  GPU rasterisation and may show sub-pixel differences the 0.5px tolerance is designed to absorb.
