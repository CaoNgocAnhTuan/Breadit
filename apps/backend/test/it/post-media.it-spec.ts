import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import * as path from 'path';
import sharp from 'sharp';
import { client, createTestApp } from './helpers/app';
import { closePrisma, createUserWithCookie, prisma, uniq } from './helpers/factory';
import type { MultipartFile } from './helpers/multipart';

type U = Awaited<ReturnType<typeof createUserWithCookie>>;
type Media = { id: number; url: string; type: string; width: number | null; height: number | null };

/** A real PNG of the given size. */
async function picture(width: number, height: number): Promise<MultipartFile> {
  const data = await sharp({ create: { width, height, channels: 3, background: '#336699' } }).png().toBuffer();
  return { name: 'file', filename: 'p.png', type: 'image/png', data };
}

/** The size of the file the backend wrote. */
async function savedSize(url: string) {
  const meta = await sharp(path.join(process.env.UPLOAD_DIR as string, url)).metadata();
  return { width: meta.width, height: meta.height };
}

const sizeOf = (m: Media) => ({ width: m.width, height: m.height });

describe('the size of a picture is stored with the post', () => {
  let app: NestFastifyApplication;
  let alice: U;

  const as = (u: U) => client(app, u.cookie);

  beforeAll(async () => {
    app = await createTestApp();
    alice = await createUserWithCookie({ username: uniq('alice') });
  });

  afterAll(async () => {
    await app.close();
    await closePrisma();
  });

  // TC1
  it.each([
    ['original', 600, 338],
    ['wide', 600, 338],
    ['square', 600, 600],
  ])('imgType %s: the post and GET have the size of the saved file', async (imgType, width, height) => {
    const res = await as(alice).form('POST', '/api/posts', { desc: imgType, imgType }, [await picture(1600, 900)]);
    expect(res.status).toBe(201);
    expect(sizeOf(res.body.media[0])).toEqual({ width, height });
    expect(await savedSize(res.body.media[0].url)).toEqual({ width, height });

    const read = await as(alice).get(`/api/posts/${res.body.id}`);
    expect(read.status).toBe(200);
    expect(sizeOf(read.body.media[0])).toEqual({ width, height });
  });

  // TC2: the edit writes media in two ways, with a new text and without one.
  it.each([
    ['with a new text', { desc: 'edited' } as Record<string, string>],
    ['without a text', {} as Record<string, string>],
  ])('an edit %s stores the size of the new picture and keeps the old one', async (_name, fields) => {
    const made = await as(alice).form('POST', '/api/posts', { desc: 'before' }, [await picture(1600, 900)]);
    expect(made.status).toBe(201);
    const old: Media = made.body.media[0];

    const res = await as(alice).form('PATCH', `/api/posts/${made.body.id}`, fields, [
      { ...(await picture(600, 1600)), name: 'files' },
    ]);
    expect(res.status).toBe(200);
    const media: Media[] = [...res.body.media].sort((a, b) => a.id - b.id);
    expect(media).toHaveLength(2);
    expect(sizeOf(media[0])).toEqual({ width: 600, height: 338 });
    expect(media[0].id).toBe(old.id);
    expect(sizeOf(media[1])).toEqual({ width: 600, height: 1600 });
    expect(await savedSize(media[1].url)).toEqual({ width: 600, height: 1600 });
  });

  // TC3: the server does not read the size of a video on disk.
  it('a post with a video is made, and its size is null', async () => {
    const res = await as(alice).form('POST', '/api/posts', { desc: 'clip' }, [
      { name: 'file', filename: 'v.mp4', type: 'video/mp4', data: Buffer.from('not decoded on disk') },
    ]);
    expect(res.status).toBe(201);
    expect(res.body.media[0].type).toBe('VIDEO');
    expect(sizeOf(res.body.media[0])).toEqual({ width: null, height: null });
  });

  // TC4
  it('a file that says it is a picture but is not gives 400, and no post is made', async () => {
    const posts = () => prisma().post.count({ where: { userId: alice.user.id } });
    const before = await posts();
    const res = await as(alice).form('POST', '/api/posts', { desc: 'broken' }, [
      { name: 'file', filename: 'p.png', type: 'image/png', data: Buffer.from('not a picture') },
    ]);
    expect(res.status).toBe(400);
    expect(await posts()).toBe(before);
  });
});
