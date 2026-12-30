import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { client, createTestApp } from './helpers/app';
import { closePrisma, createUser, createUserWithCookie, prisma, uniq } from './helpers/factory';

// TC8 to TC10 (task p10-compose-format): the text of a post with its format. A browser sends each line break
// of a form as "\r\n"; it counts and is stored as one character (F1). Hashtags and mentions are found inside
// a format (F4).

type U = Awaited<ReturnType<typeof createUserWithCookie>>;

// Six lines and 255 characters, as they are stored: 250 letters and 5 line breaks.
const LINES = [42, 42, 42, 42, 42, 40].map((n) => 'a'.repeat(n));
const FULL = LINES.join('\n');
const sent = (text: string) => text.replace(/\n/g, '\r\n');

describe('TC8 to TC10: line breaks, hashtags and mentions in the text of a post', () => {
  let app: NestFastifyApplication;
  let alice: U;
  let friend: { id: string; username: string };

  const as = (u: U) => client(app, u.cookie);
  const create = (desc: string) => as(alice).form('POST', '/api/posts', { desc });
  const edit = (id: number, desc: string) => as(alice).form('PATCH', `/api/posts/${id}`, { desc });
  const stored = async (id: number) => (await prisma().post.findUniqueOrThrow({ where: { id } })).desc;
  const tagsOf = async (postId: number) =>
    (await prisma().postTag.findMany({ where: { postId }, include: { hashtag: true } })).map((t) => t.hashtag.tag);
  const mentionsOf = async (postId: number) =>
    (await prisma().mention.findMany({ where: { postId } })).map((m) => m.userId);

  beforeAll(async () => {
    app = await createTestApp();
    alice = await createUserWithCookie({ username: uniq('fmt') });
    // A name with "_", which is not a mark. Only a followed user can be mentioned.
    friend = await createUser({ username: uniq('user_name') });
    await prisma().follow.create({ data: { followerId: alice.user.id, followingId: friend.id } });
  });

  afterAll(async () => {
    await app.close();
    await closePrisma();
  });

  it('TC8: 255 characters on six lines, sent with \\r\\n, are accepted and stored with \\n', async () => {
    expect(FULL).toHaveLength(255);
    expect(sent(FULL)).toHaveLength(260);
    const res = await create(sent(FULL));
    expect(res.status).toBe(201);
    expect(res.body.desc).toBe(FULL);
    expect(await stored(res.body.id)).toBe(FULL);
  });

  it('TC8: 256 characters give 400, and no post is made', async () => {
    const before = await prisma().post.count({ where: { userId: alice.user.id } });
    const res = await create(sent(`${FULL}a`));
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/too long/i);
    expect(await prisma().post.count({ where: { userId: alice.user.id } })).toBe(before);
  });

  it('TC9: a bold hashtag and a mention in a quote work, and a heading is no hashtag', async () => {
    const tag = uniq('tag');
    const res = await create(sent(`# Title\n**#${tag}**\n> @${friend.username}`));
    expect(res.status).toBe(201);
    expect(res.body.desc).toBe(`# Title\n**#${tag}**\n> @${friend.username}`);
    expect(await tagsOf(res.body.id)).toEqual([tag]);
    expect(await mentionsOf(res.body.id)).toEqual([friend.id]);

    // The notification is written after the answer.
    const where = { recipientId: friend.id, postId: res.body.id as number, type: 'MENTION' as const };
    for (let i = 0; i < 50 && (await prisma().notification.count({ where })) === 0; i++) {
      await new Promise((r) => setTimeout(r, 100));
    }
    expect(await prisma().notification.count({ where })).toBe(1);
  });

  it('TC10: an edit counts and stores a line break as one character', async () => {
    const made = await create('before the edit');
    expect(made.status).toBe(201);

    const long = await edit(made.body.id, sent(`${FULL}a`));
    expect(long.status).toBe(400);
    expect(await stored(made.body.id)).toBe('before the edit');

    const res = await edit(made.body.id, sent(FULL));
    expect(res.status).toBe(200);
    expect(res.body.desc).toBe(FULL);
    expect(await stored(made.body.id)).toBe(FULL);
  });

  it('TC10: an edit finds the hashtag and the mention inside a format', async () => {
    const made = await create('nothing here');
    const tag = uniq('tag');
    const text = `# Title\n**#${tag}**\n> @${friend.username}`;

    const res = await edit(made.body.id, sent(text));
    expect(res.status).toBe(200);
    expect(await stored(made.body.id)).toBe(text);
    expect(await tagsOf(made.body.id)).toEqual([tag]);
    expect(await mentionsOf(made.body.id)).toEqual([friend.id]);
  });
});
