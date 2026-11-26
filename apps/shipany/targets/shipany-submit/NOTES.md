# shipany-submit — https://dir.shipany.site/submit @ 1728px

Second target of `apps/shipany`: the "Submit a tool" page. Public, no login wall
(anonymous visitors get the "Please sign in to submit a tool" card, which is what the
capture reproduces).

## Iteration log

| round | flagged | gate caught it? | fix | kit change |
|-------|---------|-----------------|-----|------------|
| —     | none    | —               | —   | —          |

## Phase log

| phase | result | evidence |
|---|---|---|
| target | pass | 1728px pinned |
| assets | pass | 30 fonts self-hosted (24 woff2 + 6 woff), 1 media localized |
| measure | pass | 107 live elements @1728 |
| build | pass | capture-build from captured post-hydration DOM |
| visual | pass | `--visual PASS — 1304 comparisons, 0 fails` |
| coverage | pass | all 107 enumerated painted leaves covered |
| strict | pass | 0 structural deltas |
| behavior | pass | no dynamic behaviors; discovery ran: 259 elements scanned, scroll 0→450px in 6 steps, 1500ms observed, rAF 64Hz |
| review | blocked | `pingfusi review` → `Insufficient credits (0)` |

## How it is served

The rendered copy lives at `../shipany/clone/submit/index.html` (routed copy), so the main
clone serves `/submit` as a real route and the five `/submit` anchors in the home page
(sidebar "Submit a tool", two "Submit" buttons, footer "Submit your tool" and "Submit a
tool") point at it.

- Assets are shared: all 32 of this page's asset files were already byte-identical to the
  home clone's (verified by sha256 before merging — zero conflicts).
- Internal route links in the routed copy were rewritten to `#` with the same policy as the
  home page: only `href` values, never `/`, `/assets/**`, `/submit` or external URLs.
- `styles.css` in this clone is the `new-target` scaffold file, unreferenced by
  `index.html`; it is not shipped into the routed copy.

## Static-clone limits (honest)

The page's form has no backend here: submission, sign-in and the FAQ accordion are
non-functional in a script-stripped capture. The FAQ items are `<details>`-like markup
captured in its closed state; the visual result matches live exactly.

## Environment

Same as the home target — see `../shipany/NOTES.md`: Chrome needs `--no-sandbox` and
`--attach`, and the shell's `HTTP(S)_PROXY` must be unset for localhost CDP.
