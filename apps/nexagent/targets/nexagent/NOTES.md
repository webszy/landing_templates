# nexagent — https://nexagent-template.modulify.website/ @ 1728px

## Iteration log
Record each loop: what a reviewer/you flagged, whether the **gate** caught it, and the fix.
A flag the gate MISSED is the valuable one — it becomes a tool check + fixture (see docs/DEVELOP.md).

| round | flagged | gate caught it? | fix | kit change (tool/fixture/instruction) |
|-------|---------|-----------------|-----|----------------------------------------|
|       |         |                 |     |                                        |

## Site-specific findings

- Hero highlight, grain, and the delayed travel dot were frozen at this capture’s phase, not at a later reload. The pins live in `clone/fixes.js` and match `live.json`.
- Headless captures park infinite CSS at the 0% keyframe (`delay + ceil(-delay/duration)` when the delay is negative). Seeking to the raw negative delay left the orbit chips a radius off. Normal browsers are not parked.
- The behavior gate’s 24 `declared:` rows are instances whose snapshotted style never changed on the live sweep. Sibling elements that did move are temporal `reveal:` / `mutation:` rows and are not in `behavior-deviations.json`.
- Process steps are scroll-driven (`useScroll` on `#process`, eased `(p - 0.05) / 0.86`), not a click accordion.
- Pages menu markup is created on open. It is absent from the captured DOM.
