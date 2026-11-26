# ShipAny Dir landing page

Standalone static clone of the ShipAny AI tools directory
(`https://dir.shipany.site/`), captured and verified with the `pingfusi`
(CopyAnything) pixel-perfect pipeline at a fixed 1728px viewport.

Two pages are included as separate targets:

| route | target | source |
|---|---|---|
| `/` | `targets/shipany/` | `https://dir.shipany.site/` |
| `/submit` | `targets/shipany-submit/` | `https://dir.shipany.site/submit` |

Both were captured and gate-verified independently; the `/submit` build is routed into the
main clone at `targets/shipany/clone/submit/`, so one static server serves both.

## Run

From the repository root:

```sh
npm run dev -- shipany                      # or: npm run dev --workspace=@templates/shipany
npm run build --workspace=@templates/shipany
npm run check --workspace=@templates/shipany
```

The preview server binds a port in the 3100–3200 range (set `PORT=3011` to pin it);
the actual address is printed on startup.

The deliverable is `targets/shipany/clone/index.html` — one self-contained page with
its stylesheet, 30 font files and 20 media assets under `clone/assets/`. No runtime
dependencies, no build step, no backend.

## How it was made

Built by capture, not by hand: `pingfusi capture-run` measured the settled live page at
1728×982 @2x, `pingfusi capture-build` generated the clone from the captured
post-hydration DOM (doctype preserved, CSS/fonts self-hosted, scripts stripped).

Verified numbers (see `targets/shipany/NOTES.md` and `targets/shipany-submit/NOTES.md`):

- home `visual`: 5314 comparisons, **0 fails**; `coverage`: all **424** painted leaves;
  `strict`: **0** structural deltas
- `/submit` `visual`: 1304 comparisons, **0 fails**; `coverage`: all **107** painted leaves;
  `strict`: **0** structural deltas
- `behavior` on both: no JS-driven dynamics; discovery evidence recorded (home: 884 elements
  scanned, scroll 0→2399px in 6 steps; submit: 259 elements, 0→450px), rAF 64Hz
- `review`: independent reviewer round — **blocked**, the account has 0 credits; see below

## Known adaptations

- Internal Next.js route links are rewritten to `#` **except** `/submit`, which is a real
  route here. `/`, `/assets/**` and external URLs are untouched. Only `href` values change,
  so no measured property moves (`--visual` re-verified green after each edit).
- All styling, type and imagery come from the original capture; nothing was redrawn.
- The `/submit` form has no backend: sign-in and submission are inert in a static export.

## Re-running the pipeline

Each target directory holds its own receipts (`live.json`, `clone.json`, `coverage.json`,
`motion-doc.json`, `behaviors-*.json`, `workflow.jsonl`, `review-qa.json`, `draft.json`).
Resume per target from this directory:

```sh
pingfusi status shipany          # home
pingfusi status shipany-submit   # /submit
```

This machine needs Chrome launched with `--no-sandbox` and attached via `--attach`;
the exact command is in `targets/shipany/NOTES.md`.

## Review status

Both targets are 8/10 — every machine gate is green, `review` and `done` are pending. Filing
the reviewer round fails with `Insufficient credits (0)`; top up at
<https://pingfusi.com/dashboard> and then run, per target:

```sh
pingfusi draft <name> push && pingfusi review <name> file
```
