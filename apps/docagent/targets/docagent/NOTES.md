# docagent — https://docagent-template.modulify.website/ @ 1728px

## Iteration log
Record each loop: what a reviewer/you flagged, whether the **gate** caught it, and the fix.
A flag the gate MISSED is the valuable one — it becomes a tool check + fixture (see docs/DEVELOP.md).

| round | flagged | gate caught it? | fix | kit change (tool/fixture/instruction) |
|-------|---------|-----------------|-----|----------------------------------------|
| 1 | Hero word rotator mismatched after a second live capture | visual, 42 fails | Rebuilt from the DOM that matches live.json. Clone-only recapture | |
| 1 | “Files touched” and the settings line ink boxes wider by one space | visual, 4 fails | Split the trailing space back into its own text node in fixes.js | |
| 1 | Marquee and typing-dot sampled at different phases | behavior, out of tolerance | Park infinite animations only during behavior discovery. Do not rewind them before the pixel freeze | |
| 1 | 30 declared markers never changed on the live sweep | behavior | Excused in behavior-deviations.json with the measured start state. Temporal rows were not written there | |

## Site-specific findings

- HTML parsing merges a React trailing-space text node into the previous node. `textBox` then measures a wider ink box while the element box stays put. The two measured cases are the settings sentence and “Files touched”.
- Parking every animation at load rewinds finite fades before the kit freeze and shifts section boxes. Pixel capture must keep the kit freeze. Behavior discovery is the only place infinite loops are paused.
- View-timeline tracks in motion-doc.json use loose nth-of-type selectors. They were not replayed.
- The hero rotator was captured on “agents”. The sweep did not observe a word change, so no cycle was invented.
- Two canvases are decorative and scriptless. clone-lint warns dead-canvas. Visual does not compare their pixels.
- Review and done were not advanced. The repository decision is to not recharge or file a review round.
