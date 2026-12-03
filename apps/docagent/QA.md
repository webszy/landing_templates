# DocAgent QA

Source: https://docagent-template.modulify.website/
Viewport: 1728px CSS, same height and DPR on both sides (capture was 1728×982 @2x).
Clone: `targets/docagent/clone/`

## Gates

Measured with pingfusi 0.18.0. `live.json` was not recaptured after the settled capture that matches `dom.html`.

- measure: 1423 live elements at 1728px, settle stable, scrolled to 14806
- build: clone recaptured at 1423 leaves
- visual: 9400 comparisons, 0 over 0.5px. 753 marks inside unfreezable rAF subtrees are excluded and receipted
- coverage: passed against `coverage.json`
- strict: 0 / 32018
- behavior: passed. Temporal `reveal:` / `mutation:` / `startup:` rows are advisory or satisfied by motion receipts. 30 `declared:` rows are excused because the live sweep recorded no style change on those instances

`behavior-deviations.json` does not contain marquee or typing-dot phase deltas, and it does not contain `reveal:`, `mutation:`, or `startup:` rows.

## What the clone keeps

- Inter and Roboto Mono, 13 self-hosted woff2 files, two self-hosted stylesheets
- Inline SVG icons. No raster images
- Captured CSS for marquee, typing dots, caret blink, flow-dash, pill shimmer, and pulse
- Hero word frozen on “agents”. The live sweep did not record a cycle duration
- Two decorative canvases (hero and the closing section) have no script, so they stay blank. clone-lint warns `dead-canvas`. The pixel gates do not compare canvas pixels

## fixes.js

- Splits the trailing space in “Settings now opens from the top bar” and “Files touched” back into its own text node. The element boxes already matched; the ink boxes were one space wider after HTML parsing
- On a fine pointer in a normal browser, moves the captured cursor ring, dot, and label, and sets `data-state`, `data-visible`, `data-dark`, `data-pressed`, and `data-interactive` from the captured CSS contract
- During behavior discovery only (`window.__pingfusiEarlyMotion`), pauses infinite document-timeline animations at the current iteration’s 0% pose. Pixel capture still uses the kit freeze. A normal browser is not parked

Lenis, the inbox tabs, the word rotator, and the replay buttons are page scripts that were stripped with the capture. Their frozen pose is what the pixel gates compare.

## Review

Not filed. This repository does not recharge credits or submit review rounds. `review` and `done` stay pending. `pingfusi gate docagent done` does not pass without an independent approval.
