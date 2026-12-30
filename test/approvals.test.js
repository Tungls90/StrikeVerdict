import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createApp } from '../server/app.js';
import { Approvals, plain } from '../server/approvals.js';

const repo = 'Owner/Site', OWNER = 42, SHA = 'a'.repeat(40), NEW = 'b'.repeat(40);
const img = `https://raw.githubusercontent.com/${repo}/article-previews/x/phone.png`;
const pull = (o = {}) => ({ number: 7, title: 'Bài mới: Euro', body: `Tóm tắt **ngắn**.\n\n![a](${img})\n![b](https://evil.test/x.png)\n\nBấm Merge để đăng.`, draft: false, user: { login: 'Owner' }, head: { ref: 'article/x', sha: SHA, repo: { full_name: repo } }, ...o });
const article = [{ filename: 'src/content/news/euro-falls.md', status: 'added' }, { filename: 'src/data/rates/2026-12-30.json', status: 'added' }];

function setup(t, { pulls = [pull()], files = article, options = {}, fail = {} } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'sv-appr-')), calls = [], world = { pulls, files, fail, one: { merged: false, state: 'open' } };
  const fetch = async (url, o = {}) => {
    const u = String(url), method = o.method ?? 'GET', json = (x, status = 200) => new Response(JSON.stringify(x), { status });
    if (u.startsWith('https://api.telegram.org/')) { const name = u.split('/').at(-1), data = o.body instanceof FormData ? Object.fromEntries(o.body) : JSON.parse(o.body); calls.push({ to: 'tg', name, data }); return world.fail[name] ? json({ ok: false, description: 'nope' }, 400) : json({ ok: true, result: { message_id: 100 + calls.length } }); }
    if (u === img) return new Response('png');
    if (u === 'https://strikeverdict.com/api/geo') { if (world.real) a.seen('strikeverdict.com'); else a.seen('x.hostingersite.com'); return json({}); }
    const path = u.replace(`https://api.github.com/repos/${repo}/`, ''); assert.notEqual(path, u, `unexpected address ${u}`);
    calls.push({ to: 'gh', name: `${method} ${path.split('?')[0]}`, data: o.body && JSON.parse(o.body), auth: o.headers.authorization });
    if (world.fail.read) return json({}, world.fail.read);
    if (method !== 'GET') return world.fail.gh ? json({}, world.fail.gh) : json({});
    return json(path.startsWith('pulls?') ? world.pulls : path.includes('/files') ? world.files : world.one);
  };
  const a = new Approvals({ dir, dist: join(dir, 'dist'), siteUrl: 'https://strikeverdict.com', repo, botToken: '1:key', ownerId: String(OWNER), githubToken: 'gh', fetch, ...options });
  a.onSite = true;
  t.after(() => { a.close(); rmSync(dir, { recursive: true, force: true }); });
  const sent = (name) => calls.filter((c) => c.name === name);
  return { a, dir, world, sent, calls, texts: () => sent('sendMessage').map((c) => c.data.text),
    press: (act, sha = SHA, id = OWNER) => a.handle({ callback_query: { id: 'q', from: { id }, data: `${act}:7:${sha}` } }), write: (text, reply, id = OWNER) => a.handle({ message: { text, from: { id }, chat: { id, type: 'private' }, ...(reply && { reply_to_message: { message_id: reply } }) } }) };
}
const MERGE = 'PUT pulls/7/merge';

test('an article is sent once, with buttons and only our own images', async (t) => {
  const s = setup(t); await s.a.check(); await s.a.check();
  assert.equal(s.sent('sendMessage').length, 1); const { data } = s.sent('sendMessage')[0];
  assert.equal(data.chat_id, OWNER); assert.match(data.text, /Tóm tắt ngắn\./); assert.doesNotMatch(data.text, /Bấm Merge|evil|\*\*/);
  assert.deepEqual(data.reply_markup.inline_keyboard[0].map((b) => b.callback_data), [`ok:7:${SHA}`, `no:7:${SHA}`]);
  assert.ok(data.reply_markup.inline_keyboard[0].every((b) => Buffer.byteLength(b.callback_data) <= 64)); assert.equal(s.sent('sendDocument').length, 1);
});
test('pull requests from strangers, forks and other branches are ignored', async (t) => {
  const s = setup(t, { pulls: [pull({ user: { login: 'evil' } }), pull({ head: { ref: 'article/x', sha: SHA, repo: { full_name: 'evil/Site' } } }), pull({ head: { ref: 'article/x', sha: SHA, repo: null } }), pull({ head: { ref: 'fix', sha: SHA, repo: { full_name: repo } } }), pull({ draft: true })] });
  await s.a.check(); assert.equal(s.sent('sendMessage').length, 0);
});
test('publish merges exactly what was shown, once, and reports when it is live', async (t) => {
  const s = setup(t); await s.a.check(); await Promise.all([s.press('ok'), s.press('ok')]); await s.press('no');
  assert.deepEqual(s.sent(MERGE).map((c) => [c.data.sha, c.auth]), [[SHA, 'Bearer gh']]); assert.equal(s.sent('PATCH pulls/7').length, 0);
  s.world.pulls = []; await s.a.check(); assert.ok(!s.texts().some((x) => x.includes('đã lên web')));
  mkdirSync(join(s.dir, 'dist/news/euro-falls'), { recursive: true }); writeFileSync(join(s.dir, 'dist/news/euro-falls/index.html'), ''); await s.a.check(); await s.a.check();
  assert.equal(s.texts().filter((x) => x.includes('https://strikeverdict.com/news/euro-falls/')).length, 1);
});
test('drop closes without merging', async (t) => { const s = setup(t); await s.a.check(); await s.press('no'); assert.equal(s.sent(MERGE).length, 0); assert.deepEqual(s.sent('PATCH pulls/7')[0].data, { state: 'closed' }); });
test('nobody but the owner can do anything', async (t) => {
  const s = setup(t); await s.a.check(); const n = s.calls.length; await s.press('ok', SHA, 666); await s.write('đổi tiêu đề', null, 666); await s.a.handle({}); await s.a.handle({ callback_query: { id: 'q', data: `ok:7:${SHA}` } }); assert.equal(s.calls.length, n);
});
test('made-up and outdated buttons publish nothing', async (t) => {
  const s = setup(t); await s.a.check(); await s.press('ok', NEW); await s.a.handle({ callback_query: { id: 'q', from: { id: OWNER }, data: 'ok:7' } });
  s.world.pulls = [pull({ head: { ref: 'article/x', sha: NEW, repo: { full_name: repo } } })]; await s.a.check(); await s.press('ok', SHA); assert.equal(s.sent(MERGE).length, 0);
  await s.press('ok', NEW); assert.equal(s.sent(MERGE)[0].data.sha, NEW);
});
test('a pull request that touches other files has no publish button', async (t) => {
  for (const files of [[...article, { filename: 'server.js', status: 'modified' }], [{ filename: article[0].filename, status: 'modified' }], [{ filename: 'src/content/news/../../x.md', status: 'added' }]]) {
    const s = setup(t, { files }); await s.a.check(); assert.equal(s.sent('sendMessage')[0].data.reply_markup.inline_keyboard.length, 1); await s.press('ok'); assert.equal(s.sent(MERGE).length, 0);
  }
});
test('a failed publish keeps the article waiting', async (t) => {
  const s = setup(t, { fail: { gh: 401 } }); await s.a.check(); await s.press('ok'); assert.match(s.texts().at(-1), /không nhận khóa/); s.world.fail.gh = 0; await s.press('ok'); assert.equal(s.sent(MERGE).length, 2); assert.match(s.texts().at(-1), /Đã duyệt/);
});
test('a message that Telegram refused is sent again later', async (t) => { const s = setup(t, { fail: { sendMessage: true } }); await s.a.check(); s.world.fail.sendMessage = false; await s.a.check(); assert.equal(s.sent('sendMessage').filter((c) => c.data.reply_markup).length, 2); await s.press('ok'); assert.equal(s.sent(MERGE).length, 1); });
test('a restart in the middle of a decision does not lose the article', async (t) => { const s = setup(t); await s.a.check(); s.a.db.exec("UPDATE articles SET state = 'working', changed = 1"); await s.a.check(); await s.press('ok'); assert.equal(s.sent(MERGE).length, 1); });
test('a decision made on GitHub is noticed', async (t) => { const s = setup(t); await s.a.check(); s.world.pulls = []; s.world.one = { merged: true, state: 'closed' }; await s.a.check(); await s.press('ok'); assert.equal(s.sent(MERGE).length, 0); assert.equal(s.sent('editMessageReplyMarkup').length, 1); });
test('a reply becomes a comment on the right article', async (t) => {
  const s = setup(t); await s.write('sửa đi'); assert.match(s.texts().at(-1), /không có bài/); await s.a.check(); const id = s.a.row(7, SHA).message;
  await s.write('sai chỗ', 999); assert.equal(s.sent('POST issues/7/comments').length, 0); await s.write('đổi tiêu đề', id); await s.write('ngắn hơn');
  assert.deepEqual(s.sent('POST issues/7/comments').map((c) => c.data.body), ['đổi tiêu đề', 'ngắn hơn']);
});
test('before setup the bot only tells people their own number', async (t) => { const s = setup(t, { options: { ownerId: '' } }); await s.a.check(); assert.deepEqual(s.calls.map((c) => c.name), ['setWebhook']); await s.write('/start', null, 5); assert.equal(s.sent('sendMessage')[0].data.chat_id, 5); assert.match(s.texts()[0], /là: 5/); });
test('without a GitHub key there is a link instead of buttons', async (t) => { const s = setup(t, { options: { githubToken: '' } }); await s.a.check(); assert.equal(s.sent('sendMessage')[0].data.reply_markup.inline_keyboard.length, 1); assert.equal(s.calls.find((c) => c.to === 'gh').auth, undefined); });
test('the address accepts Telegram only', async (t) => {
  const s = setup(t), got = []; s.a.handle = async (u) => got.push(u);
  const srv = await new Promise((r) => { const x = createApp({ dist: s.dir, siteUrl: 'https://strikeverdict.com', country: () => null, store: null, approvals: s.a }).listen(0, () => r(x)); }); t.after(() => srv.close());
  const post = (secret, body = '{"update_id":1}') => fetch(`http://localhost:${srv.address().port}/api/telegram`, { method: 'POST', headers: { 'content-type': 'application/json', ...(secret && { 'x-telegram-bot-api-secret-token': secret }) }, body }).then((r) => r.status);
  assert.equal(await post(), 404); assert.equal(await post('x'), 404); assert.equal(await post('é'.repeat(32)), 404); assert.equal(got.length, 0);
  assert.equal(await post(s.a.secret, JSON.stringify({ update_id: 1, message: { text: 'x'.repeat(30000) } })), 200); assert.equal(got.length, 1);
});
test('a preview copy of the site leaves the bot alone', async (t) => {
  const s = setup(t); s.a.onSite = false; await s.a.check(); await s.a.check(); assert.equal(s.calls.length, 0);
  s.world.real = true; await s.a.check(); await s.a.check(); assert.equal(s.sent('setWebhook').length, 1); assert.equal(s.sent('sendMessage').length, 1);
});
test('the bot registers with Telegram until it works', async (t) => { const s = setup(t, { fail: { setWebhook: true } }); await s.a.check(); s.world.fail.setWebhook = false; await s.a.check(); await s.a.check(); assert.equal(s.sent('setWebhook').length, 2); });
test('the owner hears about a bad key once, and on /start', async (t) => {
  const s = setup(t, { fail: { read: 401 } }); await s.a.check(); await s.a.check(); assert.equal(s.texts().length, 1); assert.match(s.texts()[0], /không nhận khóa GITHUB_TOKEN/); await s.write('/start'); assert.match(s.texts().at(-1), /401/); assert.equal(s.texts().length, 2);
  s.world.fail.read = 403; await s.a.check(); assert.match(s.texts().at(-1), /chưa đủ quyền/);
  s.world.fail.read = 0; await s.write('/start'); assert.equal(s.sent('sendDocument').length, 1); assert.match(s.texts().at(-1), /sẵn sàng.*Bài mới: Euro/);
});
test('the summary is plain text', () => assert.equal(plain('## Tiêu đề\n- [ECB](https://ecb.europa.eu/a) nói **rõ**\n<b>x</b>\n🤖 Generated with [C](https://c.test)'), 'Tiêu đề\n• ECB: https://ecb.europa.eu/a nói rõ\nx'));
