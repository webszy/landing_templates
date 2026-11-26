# shipany — https://dir.shipany.site/?utm_source=shipany.ai&utm_medium=referral&utm_campaign=template @ 1728px

Tool: `pingfusi` 0.18.0, Node 24.18.0. Viewport fixed at **1728 × 982 @2x** on both sides.

## Iteration log
Record each loop: what a reviewer/you flagged, whether the **gate** caught it, and the fix.
A flag the gate MISSED is the valuable one — it becomes a tool check + fixture (see docs/DEVELOP.md).

| round | flagged | gate caught it? | fix | kit change (tool/fixture/instruction) |
|-------|---------|-----------------|-----|----------------------------------------|
|       | (none yet — see phase log below) | — | — | — |

## Phase log

| phase | result | evidence |
|---|---|---|
| target | pass | 1728px pinned |
| assets | pass | 30 fonts self-hosted (24 woff2 + 6 woff, `wOF2` magic verified), 20 media localized, no redrawn icons |
| measure | pass | 424 live elements @1728 |
| build | pass | `capture-build` from the captured post-hydration DOM, doctype preserved |
| visual | pass | `--visual PASS — 5314 comparisons, 0 fails` |
| coverage | pass | all 424 enumerated painted leaves covered |
| strict | pass | 0 structural deltas |
| behavior | pass | no dynamic behaviors; discovery ran: 884 elements scanned, scroll swept 0→2399px in 6 steps, 1500ms observed, rAF 64Hz |
| review | see `review-qa.json` | independent reviewer round |

## Environment findings (needed to re-run here)

1. **Chrome must be launched with `--no-sandbox`.** `capture-run`'s own launch dies instantly
   in this environment (`sandbox initialization failed: Operation not permitted` → `GPU process
   isn't usable. Goodbye.` → `CDP Page.enable: CDP connection closed`). Every capture in this
   run used a manually launched Chrome plus `--attach`:

   ```sh
   env -u HTTP_PROXY -u HTTPS_PROXY -u http_proxy -u https_proxy \
   "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
     --headless=new --no-sandbox --disable-gpu --disable-dev-shm-usage --hide-scrollbars \
     --disable-background-timer-throttling --disable-backgrounding-occluded-windows \
     --disable-renderer-backgrounding --remote-debugging-port=9336 \
     --user-data-dir=/tmp/pf-attach-profile2 --window-size=1728,982 about:blank
   ```

   then `pingfusi capture-run shipany --attach 9336` / `pingfusi behavior-capture shipany --attach 9336`.
   The Chrome process must be started as a background task — it does not survive a foreground
   shell command here.

2. **`HTTP(S)_PROXY=http://127.0.0.1:53369` is set and also proxies localhost**, so any CDP
   call to `127.0.0.1:<port>` returns 502 through it. Every pingfusi command in this run ran
   with the proxy vars unset and `NO_PROXY=127.0.0.1,localhost`. Direct internet access works
   without the proxy (verified 200 against the origin).

## Site-specific findings / deliberate deviations

- **Internal route links rewritten to `#`, except `/submit`.** The captured DOM carries 106
  occurrences of 54 Next.js route links (`/tools`, `/categories/coding`, `/sign-in`, …). A
  single-page static export has no such pages, and the repo `check` script requires every
  local href to resolve. Only `href` values were changed — `/`, `/assets/**` and external
  URLs are untouched. No measured property is affected; `--visual` was re-run after each edit
  and stayed green (5314 comparisons, 0 fails).
- **`/submit` is a real route.** The second target `shipany-submit` is routed into
  `clone/submit/` (assets merged: all 32 files were byte-identical by sha256, zero
  conflicts), and the five live `/submit` anchors — sidebar "Submit a tool", two "Submit"
  buttons, footer "Submit your tool" / "Submit a tool" — point at it.
- **Do not rewrite anchors by tag-string matching.** Stripping `href` from an anchor tag
  makes every identically-styled nav/button anchor collide, so a first attempt turned 35
  anchors (Tools, Categories, Feed, ChatGPT, Claude, …) into `/submit` links. And rewriting
  anchors by in-place string splicing with cached offsets corrupts the document once the
  first replacement changes length — it silently dropped 10 leaves (424 → 414) and failed
  `--visual` with 129/5125 deltas. The working method: `capture-build` to regenerate the
  file, then ONE `re.sub` pass over anchors with a counter indexing the live href list
  (anchor counts matched exactly, 109 vs 109). Verified by leaf count (back to 424) and the
  paint ratio (0.0907 = live).
- **`clone-lint` reports one `empty-mount-point` FAIL**: `<section aria-label="Notifications
  alt+T" … data-react-aria-top-layer="true">` (the react-aria/sonner toast layer). Checked
  against `dom.html`: the live DOM's own toast section is **also empty** (inner length 0), so
  this is an empty live-region container by design, not a capture hole. Removing it would
  deviate from live; left as captured on purpose.
- Stylesheet defines `@keyframes drift-a/b/c` but no element applies them; `motion-doc.json`
  recorded 0 tracks and the capture's ongoing-motion sweep (4 scroll depths) found no
  unexplained movers.
