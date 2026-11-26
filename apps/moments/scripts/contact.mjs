import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export default async function contact(request, response) {
  if (request.url?.split('?')[0] !== '/api/contact') return false;
  function reply(status, data) {
    response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    response.end(JSON.stringify(data));
    return true;
  }
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return reply(405, { error: 'Use POST to send a message.' });
  }
  if (request.headers['content-type']?.split(';')[0] !== 'application/json') {
    return reply(415, { error: 'Expected a JSON message.' });
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 65536) return reply(413, { error: 'The message is too long.' });
    chunks.push(chunk);
  }
  let data;
  try { data = JSON.parse(Buffer.concat(chunks)); }
  catch { return reply(400, { error: 'Invalid JSON.' }); }
  const fields = {};
  for (const field of ['name', 'email', 'subject', 'message']) {
    fields[field] = typeof data?.[field] === 'string' ? data[field].trim() : '';
  }
  if (!fields.name || !fields.message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) {
    return reply(422, { error: 'Enter your name, a valid email address, and a message.' });
  }
  const inbox = process.env.MOMENTS_INBOX || '.local-inbox';
  await mkdir(inbox, { recursive: true, mode: 0o700 });
  await writeFile(join(inbox, `${randomUUID()}.json`), JSON.stringify(fields), { flag: 'wx', mode: 0o600 });
  return reply(200, { ok: true });
}
