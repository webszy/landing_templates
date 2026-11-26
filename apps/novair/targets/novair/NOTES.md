# novair — https://novair-template.modulify.website/ @ 1728px

Cloned with CopyAnything (`pingfusi`) 0.18.0 on Node 24.18.0. Capture-built bundle in
`clone/`, one hand-written vanilla reproduction script (`clone/fixes.js`), and the two
reasoning files the behavior gate reads (`behavior-opts.json`, `behavior-deviations.json`).

Preview: `npm run dev:novair` from the repo root (or `npm run dev` in this workspace) —
`scripts/static-site.mjs serve` on `config.port` (**3012** for novair; an explicit `PORT` env
var still wins, which is how `scripts/dev.mjs` hands each app its own port for the all-at-once
`npm run dev` launch). The shared server previously ignored `config.port` and fell back to a
random 3100–3200 port — that was fixed in `scripts/static-site.mjs` + `scripts/listen-preview.cjs`
so the dev command is reproducible. `checkRoutes: false` because a single-page capture keeps
the original site's internal links (`/projects/…`, `/blog/…`) but those routes are not part of
the deliverable.

## Gate status

| phase | result |
|-------|--------|
| target | ✓ 1728px fixed |
| assets | ✓ attested — 13 woff2 validated, 1 stylesheet, 503 media self-hosted |
| measure | ✓ 647 leaves |
| build | ✓ capture-built, scripts stripped, doctype preserved |
| visual | ✓ 7456 comparisons, 0 fails (84 marks excluded — unfreezable rAF movers) |
| coverage | ✓ 647/647 |
| strict | ✓ 0 structural deltas |
| behavior | ✓ 71 live behaviors — 32 reproduced in tolerance, 7 documented deviations, 24 declared rows disposed (14 reproduced / 10 excused) |
| review | ✗ blocked — review service answers `Insufficient credits (0)` (account quota, not code) |

## Iteration log

| round | flagged | gate caught it? | fix | kit change |
|-------|---------|-----------------|-----|------------|
| 1 | `clone-lint` FAIL `frozen-reveal` (9 elements left at inline `opacity:0`) | yes | added `clone/fixes.js`, wired with `wire-fixes.mjs` | — |
| 2 | `--visual` 6 fails `glyph.painted false→true` on `li_border_b*`, `ul_relative`, `section_services` | yes | capture-build had force-rewritten `loading=lazy`→eager on the four `md:hidden` previews, which never load at 1728px on live; `fix-hidden-previews.mjs` restored `lazy` | — |
| 3 | `--visual` 172 fails (hero cards shifted) | yes | rewrote the card stack as rAF tweens with explicit numeric opacity and element-resolved matrices | — |
| 4 | behavior gate: 6 rows out of tolerance | yes | all six were sampling-phase artifacts of infinite CSS animations; `behavior-deviations.json` (LEARNINGS #38) | — |
| 5 | behavior gate: 24 declared rows with no disposition | yes | re-armed every `[data-reveal]` block to its measured START state so the clone plays the reveal live plays (the captured DOM holds the END state) | — |
| 6 | after the re-arm: `--visual` 34 fails | yes | two root causes, both measured: (a) a committed identity matrix is not a no-op — it makes the block a containing block for the sr-only labels inside the word masks, moving their used `top`/`left`; (b) the IntersectionObserver samples, and the capture's ~2600px scroll jumps skipped 4 blocks | `fixes.js`: `tween(..., {clear})` drops `transform`/`clipPath` once the tween lands, plus a rAF-throttled scroll sweep that mirrors ScrollTrigger's per-scroll re-check |
| 7 | behavior gate: 3 rows out of tolerance | yes | live's end state differs per reveal kind — `fade` blocks KEEP the identity matrix, `words`/`stagger`/`image` end with none; and only words that carry a visually-hidden label are left untransformed | `fixes.js` reproduces both measured end states |
| 8 | behavior gate: 12 declared rows with no disposition | yes | 3 are `novair-intro-failsafe` (`@keyframes … {to{opacity:1}}` — a no-op failsafe on an already-visible hero), the rest are `will-change`/`class-marker`/pointer/click-driven with nothing to sample; each documented with its evidence | — |

## Site-specific findings

* **GSAP pins are baked into the captured DOM.** `<section id="hero">` and
  `#selected-work` arrive wrapped in `div.pin-spacer` with `position:fixed` and the track
  already translated. `fixes.js` re-drives them from scroll progress (never from a clock), so
  the capture's pose is reproduced exactly at every scroll position — including the hero card
  cycle, which is why the pixel gate sits at 0 fails.
* **Reveal end states are not uniform** (round 7). A `data-reveal="fade"` block keeps
  `transform: matrix(1,0,0,1,0,0)`; `words` / `stagger` / `image` blocks end with `transform:
  none`. The difference is observable: an identity matrix still creates a containing block, so
  the `sr-only` label inside a word mask resolves its used `top` against the word instead of
  the section.
* **Two `<link rel="preload" as="image" imagesrcset="…">` still point at the live CDN.** They
  are preload hints, not rendered images, so nothing paints wrong — but a local load attempts
  `/ _next/image?…` and 404s. Left as captured (byte-honest); a re-capture would have to
  rewrite them.
* **The hosting service rewrites only the first URL of a `srcset` value.** Every other
  candidate stays root-absolute `/assets/…` and 404s on the host, which publishes a page with
  silently broken images. The review bundle therefore carries one candidate per image (see
  below).

## Review bundle (`dist/`)

`targets/novair/prune-review-bundle.mjs` builds the uploadable copy in `dist/`:

* the clone is 520 files / 55 MB; the hosting service caps a draft at **300 files**
  (`drafts.MAX_FILES`), so the full capture cannot be pushed at all;
* the pruner keeps, per `srcset`, exactly the candidate the browser selects at the target's
  DPR 2 (read from `img.currentSrc` in `review-chosen-dpr1/2.json` — selection is driven by
  `sizes`, not by the rendered width, so a width-derived rule picks the wrong file), then
  collapses byte-identical files to one canonical copy (171 of them here);
* result: **73 files / 7.7 MB**, and the published page renders the same pixels the clone
  shows at 1728×982 @2x;
* **`targets/novair/clone` is untouched** — the complete, gate-verified bundle stays on disk;
  only the uploaded copy is pruned.

Re-run: `node targets/novair/prune-review-bundle.mjs && pingfusi publish dist --target novair`.

## Helper scripts (all under `targets/novair/`)

| script | what it does |
|--------|--------------|
| `fetch-missing-media.mjs` | retries the two media files capture-build lost to HTTP 502 |
| `rewrite-media-refs.mjs` | points the 5 remaining `_next/image` `<img src>` at those local files |
| `fix-hidden-previews.mjs` | restores `loading="lazy"` on the four `md:hidden` service previews |
| `wire-fixes.mjs` | inserts `<script src="fixes.js" defer>` before `</body>` without a re-capture |
| `prune-review-bundle.mjs` | builds the uploadable `dist/` (see above) |
| `review-chosen-dpr1.json`, `review-chosen-dpr2.json`, `review-srcset.json` | the measurements the pruner reads |

## Known gaps

* **Parallax bands are reproduced as their captured pose, not as a law.** Live's own samples
  are a scale ramp (1.32 → 1.0), never a translate curve; inventing one would replace a
  measured behaviour with a guess. Both sides' bands are receipted as unfreezable movers and
  their subtrees are excluded from the pixel gate (84 marks), so this is a stated risk, not a
  hidden one.
* **84 marks are excluded from the pixel gate** — inside rAF-driven movers whose phase cannot
  be frozen. Receipted per mark in the snapshots' `freeze` field.
* **The reviewer verdict is missing.** Every machine gate is green, but `done` requires an
  approving review round, and the review service answers `Insufficient credits (0)`.
  The published draft is at `https://pingfusi.com/d/PKssimmAAAos` (expires 2026-11-01); once
  credits are topped up, `pingfusi review novair file` files the round against it.
