import { access, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';

const origin = 'https://moments-template.modulify.website';
const media = 'https://moments-template.cdn.modulify.website/photos/';
const targets = ['moments', 'moments-about', 'moments-contact'];
const root = 'targets/moments/clone';
const cache = '.capture-cache';
const paths = new Set();
const photos = new Set();
const routes = [];
const localPath = path => path.replaceAll('~', '-');

async function save(path, content) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, content);
}

async function cached(url) {
  const remote = new URL(url);
  const path = join(cache, remote.hostname, remote.pathname, remote.pathname.endsWith('/') ? 'index.html' : '');
  try {
    return await readFile(path);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  const response = await fetch(remote, { signal: AbortSignal.timeout(45000) });
  if (!response.ok) throw Error(`${remote.pathname} returned ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  await save(path, bytes);
  return bytes;
}

function localize(text) {
  return text.replaceAll(media, '/assets/media/').replaceAll(origin + '/', '/')
    .replace(/[\w.~-]*~[\w.~-]*\.(?:js|css|woff2)/g, localPath);
}

for (const target of targets) {
  const directory = join('targets', target);
  const capture = await readFile(join(directory, 'dom.html'), 'utf8');
  const data = capture.match(/<script id="__NEXT_DATA__"[^>]*>[\s\S]*?<\/script>/)[0];
  const state = JSON.parse(data.replace(/^<script[^>]*>|<\/script>$/g, ''));
  const route = state.page;
  const original = (await cached(origin + route)).toString();
  const boot = original.match(/<script src="\/_next\/[^"]+" defer=""[^>]*><\/script>/g);
  const shell = original.match(/<body[^>]*>([\s\S]*?)<script id="__NEXT_DATA__"/)[1];
  for (const match of capture.matchAll(/(?:href|src)="(\/_next\/static\/[^"]+|\/[^"/]+\.png)"/g)) paths.add(match[1]);
  for (const photo of state.props.pageProps.photos ?? []) {
    photos.add(photo.thumbUrl);
    photos.add(photo.imageUrl);
  }
  routes.push({ directory, route, state, data, boot, shell });
}

for (const path of paths) {
  let content = await cached(origin + path);
  if (/\.(?:js|css)$/.test(path)) {
    const text = content.toString();
    for (const match of text.matchAll(/["'(](?:\/?_next\/)?(static\/(?:chunks|media)\/[\w.~-]+\.(?:js|woff2|css))["')]/g)) paths.add('/_next/' + match[1]);
    for (const match of text.matchAll(/\.\.\/media\/([\w.~-]+\.woff2)/g)) paths.add('/_next/static/media/' + match[1]);
    content = localize(text).replace('let t="/_next/",', 'let t=(globalThis.momentsPrefix||"")+"/_next/",');
  }
  for (const { directory } of routes) await save(join(directory, 'clone', localPath(path)), content);
}

const queue = [...photos];
async function downloadPhotos() {
  while (queue.length) {
    const url = queue.pop();
    if (!url.startsWith(media)) throw Error(`Unexpected photo URL ${url}`);
    const dest = join(root, 'assets/media', basename(url));
    try { await access(dest); }
    catch { await save(dest, await cached(url)); }
  }
}
await Promise.all(Array.from({ length: 6 }, downloadPhotos));

for (const { directory, route, state, data, boot, shell } of routes) {
  const clone = join(directory, 'clone/index.html');
  let html = await readFile(clone, 'utf8');
  let headScripts = boot.join('');
  let bodyScripts = data;
  if (route === '/') {
    const sources = boot.map(tag => localPath(tag.match(/src="([^"]+)"/)[1]));
    await save(join(root, 'fixes.js'), `for (const source of ${JSON.stringify(sources, null, 2)}) {
  const script = document.createElement('script');
  script.src = (window.momentsPrefix || '') + source;
  script.async = false;
  document.head.appendChild(script);
}
`);
    headScripts = '';
    bodyScripts += '<script src="/fixes.js" defer></script>';
  }
  const prefixScript = `<script>
const draftPath = location.pathname.match(/^\\/d\\/[^/]+/);
if (draftPath) {
  window.momentsPrefix = draftPath[0];
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const destination = new URL(link.href);
    if (destination.origin !== location.origin || !['/', '/about', '/contact'].includes(destination.pathname)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    location.href = window.momentsPrefix + destination.pathname.replace(/\\/$/, '') + '/index.html';
  }, true);
}
</script>`;
  const configure = `<script>
if (window.momentsPrefix) {
  const node = document.getElementById('__NEXT_DATA__');
  const state = JSON.parse(node.textContent);
  state.assetPrefix = window.momentsPrefix;
  for (const photo of state.props.pageProps.photos || []) {
    for (const key of ['thumbUrl', 'imageUrl']) {
      if (!photo[key].startsWith(window.momentsPrefix + '/')) photo[key] = window.momentsPrefix + photo[key];
    }
  }
  node.textContent = JSON.stringify(state);
}
</script>`;
  html = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/(<body\b[^>]*>)[\s\S]*?(?=<style[^>]*>\s*\[data-modulify-badge\])/, (_, body) => body + shell + data + configure)
    .replace(/<next-route-announcer\b[\s\S]*?<\/next-route-announcer>/, '')
    .replace('<head>', '<head>' + prefixScript).replace('</head>', headScripts + '</head>')
    .replace('</body>', bodyScripts.slice(data.length) + '</body>');
  const relative = route === '/' ? './' : '../';
  html = localize(html).replace(/\b(href|src)="(?:\.\/|\.\.\/|\/)(?=assets\/|_next\/|favicon-|apple-touch-icon|fixes\.js)/g, `$1="${relative}`);
  for (const file of await readdir(join(directory, 'clone/assets/css'))) {
    const path = join(directory, 'clone/assets/css', file);
    await save(path, (await readFile(path, 'utf8')).replaceAll('url(/assets/fonts/', 'url(../fonts/'));
  }
  await save(clone, html);
  if (route !== '/') await save(join(root, route, 'index.html'), html);
  if (state.gssp) {
    const file = join(root, '_next/data', state.buildId, 'index.json');
    await save(file, localize(JSON.stringify(state.props)));
  }
}
console.log(`Restored ${routes.length} routes, ${paths.size} runtime assets, and ${photos.size} photo URLs.`);
