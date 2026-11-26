// Restore `loading="lazy"` on the four mobile-only service preview images.
//
// capture-build rewrites every `loading="lazy"` to `eager` so a lazy image in a hidden
// container still loads on a static page. These four sit inside
// `.relative.aspect-[16/10].overflow-hidden.md:hidden`, which is `display:none` at the
// 1728px measurement width — live never loads them at desktop either (naturalWidth 0),
// so the eager rewrite makes the clone's paint state diverge from live's for no visual
// gain. Restoring lazy matches live exactly at both widths.
import { readFile, writeFile } from 'node:fs/promises';

const file = new URL('./clone/index.html', import.meta.url);
const pattern = /(<div class="relative aspect-\[16\/10\] overflow-hidden md:hidden"><img[^>]*?)loading="eager"/g;

let html = await readFile(file, 'utf8');
let count = 0;
html = html.replace(pattern, (match, prefix) => { count++; return `${prefix}loading="lazy"`; });
await writeFile(file, html);
console.log(`restored loading="lazy" on ${count} md:hidden preview image(s)`);
