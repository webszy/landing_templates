import { readFile, writeFile } from 'node:fs/promises';

const file = 'index.html';
const replacements = [
  ['https://novair-template.modulify.website/_next/image?url=https%3A%2F%2Fnovair-template.cdn.modulify.website%2Fimages%2Fbrand-sunglasses.png&w=1920&q=75', 'assets/media/brand-sunglasses-1920.png'],
  ['https://novair-template.modulify.website/_next/image?url=https%3A%2F%2Fnovair-template.cdn.modulify.website%2Fimages%2Fproject-brew-district.png&w=3840&q=75', 'assets/media/project-brew-district-3840.png'],
];

let html = await readFile(file, 'utf8');
for (const [from, to] of replacements) {
  const count = html.split(from).length - 1;
  html = html.split(from).join(to);
  console.log(`${count} x ${to}`);
}
await writeFile(file, html);
console.log('rewritten', file);
