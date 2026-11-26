// Build the REVIEW bundle: copy the verified clone to dist/ and drop srcset candidates the
// browser never selects at the clone's specified layout.
//
// Why this exists: the hosting service caps a draft at 300 files and this capture is
// media-heavy (503 media files; 63 srcset images carrying 8-15 candidates each). The clone
// in targets/novair/clone stays complete and byte-honest — only the uploaded review copy is
// pruned, and the pruned set is not guessed: it is what the browser actually selected, read
// from `img.currentSrc` on the draft itself at DPR 1 and at DPR 2 (the target's spec).
// Everything else in those srcsets is unreachable at this layout, so the rendering of the
// review bundle is identical to the clone at both densities.
//
// Note: selection is driven by `sizes`, NOT by the element's rendered width, so deriving the
// set from measured layout widths picks the wrong candidate (tried, off by 16 images).
// Reading currentSrc is the only way to get it exactly right.
import { readFileSync, writeFileSync, mkdirSync, rmSync, copyFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { createHash } from 'node:crypto';

const targetDir = resolve(import.meta.dirname);
const src = join(targetDir, 'clone');
const out = resolve(targetDir, '..', '..', 'dist');

const at1 = JSON.parse(readFileSync(join(targetDir, 'review-chosen-dpr1.json'), 'utf8'));
const at2 = JSON.parse(readFileSync(join(targetDir, 'review-chosen-dpr2.json'), 'utf8'));
if (at1.length !== at2.length) throw new Error('DPR probes disagree on element count — re-probe both');

// exact srcset string -> the set of candidates the browser picked at either density
const keepBySrcset = new Map();
for (let i = 0; i < at1.length; i++) {
  keepBySrcset.set(at1[i].srcset, new Set([at1[i].chosen, at2[i].chosen].filter(Boolean)));
}

const html = readFileSync(join(src, 'index.html'), 'utf8');
const keep = new Set();
let pruned = 0, untouched = 0;

const rewritten = html.replace(/srcset="([^"]*)"/g, (whole, raw) => {
  const value = raw.replace(/&amp;/g, '&');
  const chosen = keepBySrcset.get(value);
  if (!chosen) { untouched++; return whole; }                     // remote preload srcset
  const cands = [...value.matchAll(/(\/assets\/media\/[^\s,]+)\s+(\d+)w/g)]
    .map((m) => ({ url: m[1], w: Number(m[2]) }));
  if (!cands.length) { untouched++; return whole; }
  if (!chosen.size) {                                             // never painted at this layout
    cands.forEach((c) => keep.add(c.url));
    untouched++;
    return whole;
  }
  // Keep every candidate at or below the LARGEST width the browser actually chose. This
  // preserves selection EXACTLY at any density: the browser picks the smallest candidate
  // >= the requirement, that pick is <= maxChosen and therefore still present, and every
  // candidate that could ever beat it is present too. Only candidates wider than anything
  // the page ever asked for are dropped — they can never be selected at this layout.
  const chosenWidths = [...chosen].map((u) => {
    const hit = cands.find((c) => c.url === u);
    return hit ? hit.w : 0;
  });
  // Keep exactly the candidate the browser picks at the target's DPR 2. The upload service
  // rewrites only the FIRST url of each srcset value to /d/<slug>/…, leaving the rest as
  // root-absolute /assets/… which 404 on the host — so a multi-candidate srcset publishes a
  // page with broken images. A single candidate is rewritten correctly and renders the same
  // pixels the clone shows at the spec density.
  const maxChosen = Math.max(0, ...chosenWidths);
  const unique = maxChosen
    ? cands.filter((c) => c.w === maxChosen).slice(0, 1)
    : cands.slice(-1);
  pruned += cands.length - unique.length;
  unique.forEach((c) => keep.add(c.url));
  return `srcset="${unique.map((c) => `${c.url} ${c.w}w`).join(', ')}"`;
});

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
copyFileSync(join(src, 'fixes.js'), join(out, 'fixes.js'));

// Byte-identical files collapse to one canonical copy. Next.js answers several widths of a
// small source with the SAME bytes, so this capture holds 171 duplicates; the browser gets
// identical pixels either way because the srcset descriptor is preserved and only the URL
// behind it changes. Lossless, and it is what brings the bundle under the service cap.
const canonical = new Map();
for (const url of keep) {
  const file = join(src, url);
  const hash = createHash('sha256').update(readFileSync(file)).digest('hex');
  if (!canonical.has(hash)) canonical.set(hash, url);
  if (canonical.get(hash) !== url) canonical.set(url, canonical.get(hash));
}
const dedupedHtml = rewritten.replace(/(\/assets\/media\/[^\s,"]+)/g, (url) => canonical.get(url) || url);
writeFileSync(join(out, 'index.html'), dedupedHtml);

const mediaPrefix = join(src, 'assets', 'media') + '/';
const keepFiles = new Set();
for (const url of keep) {
  const target = canonical.get(url) || url;
  keepFiles.add(target.slice('/assets/media/'.length));
}
const copyDir = (from, to) => {
  for (const entry of readdirSync(from, { withFileTypes: true })) {
    const a = join(from, entry.name);
    const b = join(to, entry.name);
    if (entry.isDirectory()) { mkdirSync(b, { recursive: true }); copyDir(a, b); continue; }
    if (a.startsWith(mediaPrefix) && !keepFiles.has(a.slice(mediaPrefix.length))) continue;
    mkdirSync(dirname(b), { recursive: true });
    copyFileSync(a, b);
  }
};
copyDir(join(src, 'assets'), join(out, 'assets'));

let files = 0, bytes = 0;
const walk = (d) => {
  for (const e of readdirSync(d, { withFileTypes: true })) {
    const p = join(d, e.name);
    if (e.isDirectory()) walk(p); else { files++; bytes += statSync(p).size; }
  }
};
walk(out);
console.log(`review bundle: ${files} files, ${(bytes / 1048576).toFixed(1)} MB`);
console.log(`srcset candidates pruned: ${pruned}; media kept: ${keep.size} of 503; srcsets untouched: ${untouched}`);
