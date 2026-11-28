# Nexagent QA

Source: https://nexagent-template.modulify.website/
Viewport: 1728px CSS, same height and DPR on both sides (capture was 1728×982 @2x).
Clone: `targets/nexagent/clone/`

## Gates

Measured with pingfusi 0.18.0. `live.json` was not recaptured after the first settled capture.

- visual: 31123 comparisons, 0 over 0.5px, after the headless park was corrected to the loop’s 0% keyframe
- coverage: all 2256 painted leaves
- strict: 0 structural deltas
- behavior: 5 scroll-driven rows within tolerance; 24 declared rows excused because the live sweep recorded no style change on those instances

`behavior-deviations.json` does not contain `reveal:`, `mutation:`, or `startup:` rows.

## Interactions in fixes.js

Headless Chrome parks infinite animations and does not start the typewriters or the process stepper, so a measurement stays on the captured frame. A normal browser, including the hosted draft, runs them.

- Hero highlight cycles Operations → run → themselves. every 1500ms
- Prompt typewriter and the Friday quote typewriter, including the “Add more details” chip
- Process steps follow scroll progress of `#process` at 1024px and up
- Pages menu opens on mouse enter and on click, and closes on leave (160ms), Escape, or an outside press

Lenis smooth scroll is not reimplemented. The Pages menu preview reuses art already painted on the page; the blog preview has no matching art node.

## Review

Not filed. The account has 0 credits, and the request was to not top up. `review` and `done` stay pending. A hosted draft is at https://pingfusi.com/d/6N9VtknVE-DL until 2026-11-30.
