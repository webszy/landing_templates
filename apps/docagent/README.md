# DocAgent

AI docs-update landing page cloned from https://docagent-template.modulify.website/.

The captured page is `targets/docagent/clone/`. `fixes.js` splits two trailing spaces that HTML parsing had merged into the measured text nodes, and follows the custom cursor on a fine pointer. Infinite CSS animations stay in the captured stylesheet. Headless behavior discovery holds those loops still so two loads are not compared at unrelated phases. A normal browser keeps them playing.

```sh
npm run dev:docagent
npm run check --workspace=@templates/docagent
npm run build --workspace=@templates/docagent
```

`PORT` pins the preview port. Otherwise the server picks a free port in 3100–3200.
