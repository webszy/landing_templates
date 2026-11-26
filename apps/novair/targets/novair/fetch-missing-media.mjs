import { writeFile } from 'node:fs/promises';

const targets = [
  ['https://novair-template.modulify.website/_next/image?url=https%3A%2F%2Fnovair-template.cdn.modulify.website%2Fimages%2Fbrand-sunglasses.png&w=1920&q=75', 'brand-sunglasses-1920.png'],
  ['https://novair-template.modulify.website/_next/image?url=https%3A%2F%2Fnovair-template.cdn.modulify.website%2Fimages%2Fproject-brew-district.png&w=3840&q=75', 'project-brew-district-3840.png'],
];

for (const [url, name] of targets) {
  let done = false;
  for (let attempt = 0; attempt < 6 && !done; attempt++) {
    const response = await fetch(url);
    if (response.ok) {
      const bytes = Buffer.from(await response.arrayBuffer());
      await writeFile(`assets/media/${name}`, bytes);
      console.log('OK', name, bytes.length);
      done = true;
    } else {
      console.log('retry', response.status, name);
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }
  if (!done) console.log('FAILED', name);
}
