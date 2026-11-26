// Wire clone/fixes.js into clone/index.html (what `capture-build --fixes` does), without
// rebuilding the captured DOM — re-running capture-build would re-download 500 media files
// and undo the two media patches applied after it (see NOTES.md).
import { readFile, writeFile } from 'node:fs/promises';

const file = new URL('./clone/index.html', import.meta.url);
const tag = '<script src="fixes.js" defer></script>';
let html = await readFile(file, 'utf8');

if (html.includes('src="fixes.js"')) {
  console.log('fixes.js already wired');
} else {
  html = html.replace('</body>', `${tag}</body>`);
  await writeFile(file, html);
  console.log('wired fixes.js before </body>');
}
