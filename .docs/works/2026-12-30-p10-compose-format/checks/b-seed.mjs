// Data for A14-A28. Run after seed.mjs. Writes bseed.json.
import fs from 'node:fs'; import { createRequire } from 'node:module';
import { DIR, cookies, call } from './lib.mjs'; import { sql } from './h.mjs';
const sharp = createRequire(process.env.REPO + '/package.json')('sharp');
const K = cookies(), out = {};
const img = async (w, h, name) => { const f = `${DIR}/${name}`; await sharp({ create: { width: w, height: h, channels: 3, background: '#c33' } }).composite([{ input: Buffer.from(`<svg width="${w}" height="${h}"><circle cx="${w / 2}" cy="${h / 2}" r="${Math.min(w, h) / 3}" fill="#39f"/></svg>`) }]).png().toFile(f); return f; };
const wide = await img(1600, 900, 'wide.png'), tall = await img(600, 1600, 'tall.png');
const post = async (desc, file) => { const fd = new FormData(); fd.append('desc', desc); fd.append('imgType', 'original'); if (file) fd.append('file', new Blob([fs.readFileSync(file)], { type: 'image/png' }), 'p.png'); return (await call(K.long, 'POST', '/api/posts', fd)).id; };
const comment = async (who, pid, body, parent) => { const fd = new FormData(); fd.append('body', body); if (parent) fd.append('parentCommentId', String(parent)); return (await call(K[who], 'POST', `/api/posts/${pid}/comments`, fd)).id; };
out.word = await post('W'.repeat(150)); out.wide = await post('wide picture', wide); out.tall = await post('tall picture', tall);
let parent, l3; for (let i = 0; i <= 7; i++) parent = await comment(i % 2 ? 'long' : 'little', out.word, i === 7 ? `level-${i} ${'M'.repeat(150)}` : `level-${i}`, parent), l3 = i === 3 ? parent : l3; await comment('long', out.word, `level-4 ${'M'.repeat(150)}`, l3);
await call(K.long, 'PATCH', '/api/users/me', { bio: 'A short text about this person, long enough for two lines on a phone.', location: 'Ho Chi Minh City', job: 'Student', website: 'https://example.com' });
const ids = sql(`select id from "User" where username like 'u0000000%' and username not in ('u0000000064','u0000000787','u0000000134') order by username limit 12`).split('\n');
for (const [i, id] of ids.entries()) { const c = await call(K.long, 'POST', '/api/conversations', { targetUserId: id }); if (i === 0) out.big = c.id; await call(K.long, 'POST', `/api/conversations/${c.id}/messages`, { body: `hello ${i}` }); }
const me = sql(`select id from "User" where username='u0000000064'`);
sql(`insert into "Message" ("conversationId","senderId",body,"createdAt") select ${out.big}, case when g%3=0 then '${ids[0]}' else '${me}' end, 'big-'||g, (now() at time zone 'utc') - interval '2 days' + g*interval '1 minute' from generate_series(1,1000) g`);
fs.writeFileSync(`${DIR}/bseed.json`, JSON.stringify(out)); console.log(out, sql(`select count(*) from "Message" where "conversationId"=${out.big}`));
