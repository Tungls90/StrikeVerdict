import { createHmac, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const EVERY = 3 * 60e3, SLOW_DEPLOY = 20 * 60e3, STUCK = 2 * 60e3, MAX_IMAGE = 10e6;
const ARTICLE = /^src\/content\/news\/([a-z0-9-]+)\.md$/, RATES = /^src\/data\/rates\/\d{4}-\d\d-\d\d\.json$/;

/** The pull request text as plain text: Telegram gets no markup, so nothing in it can break the message. */
export const plain = (body) => (body ?? '').replace(/\r/g, '').replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/<[^>]+>/g, '')
  .replace(/^.*(Bấm Merge|Generated with).*$/gm, '').replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '$1: $2').replace(/^#+\s*/gm, '').replace(/\*\*|`/g, '')
  .replace(/^\s*[-*]\s+/gm, '• ').replace(/\n{3,}/g, '\n\n').trim();

/** Sends each article that waits on GitHub to the owner's Telegram, and publishes or drops it when the owner says so. */
export class Approvals {
  /** @param {{ dir: string, dist: string, siteUrl: string, repo: string, botToken: string, ownerId?: string, githubToken?: string, fetch?: typeof fetch }} o */
  constructor({ dir, dist, siteUrl, repo, botToken, ownerId = '', githubToken = '', fetch: get = fetch }) {
    Object.assign(this, { dist, site: new URL(siteUrl).origin, repo, botToken, githubToken, get, owner: /^\d+$/.test(ownerId) ? Number(ownerId) : null, running: null, problem: '', onSite: false, hooked: false });
    this.secret = createHmac('sha256', botToken).update('strikeverdict-webhook').digest('hex');
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    this.db = new DatabaseSync(join(dir, 'approvals.db'));
    // state: pending, working, merged, late (merged but not on the site yet), live, dropped
    this.db.exec(`PRAGMA busy_timeout = 4000;
      CREATE TABLE IF NOT EXISTS articles (pr INTEGER NOT NULL, sha TEXT NOT NULL, title TEXT NOT NULL, slug TEXT, message INTEGER, state TEXT NOT NULL DEFAULT 'pending', changed INTEGER NOT NULL, PRIMARY KEY (pr, sha));`);
  }

  // The first look waits until the new server answers visitors after a deploy.
  start() { this.first = setTimeout(() => this.check(), 15e3); this.first.unref(); this.timer = setInterval(() => this.check(), EVERY); this.timer.unref(); return this; }
  /** Hostinger also runs a copy of the site for every pull request. Only the copy that visitors of the real address reach may use the bot. */
  async isSite() {
    if (!this.onSite) await this.get(`${this.site}/api/geo`, { signal: AbortSignal.timeout(20000) }).catch(() => {}); // reaches this server only if it is the real site: see seen()
    if (this.onSite && !this.hooked) await this.telegram('setWebhook', { url: `${this.site}/api/telegram`, secret_token: this.secret, allowed_updates: ['message', 'callback_query'] }).then(() => { this.hooked = true; }).catch((e) => console.error(`Telegram approvals: ${e.message}`));
    return this.onSite;
  }
  seen(host) { if (host === new URL(this.site).host) this.onSite = true; }
  close() { clearTimeout(this.first); clearInterval(this.timer); this.db.close(); }

  isTelegram(header) { const a = Buffer.from(header ?? ''), b = Buffer.from(this.secret); return a.length === b.length && timingSafeEqual(a, b); }

  // Errors name the method only: the address holds the bot's key.
  async telegram(method, data) {
    const form = data instanceof FormData;
    const r = await this.get(`https://api.telegram.org/bot${this.botToken}/${method}`, { method: 'POST', signal: AbortSignal.timeout(30000), ...(form ? { body: data } : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) }) }).catch(() => { throw new Error(`${method}: no answer`); });
    const j = await r.json().catch(() => ({}));
    if (!j.ok) throw new Error(`${method}: ${j.description ?? r.status}`);
    return j.result;
  }
  async github(path, method = 'GET', data) {
    const r = await this.get(`https://api.github.com/repos/${this.repo}/${path}`, { method, signal: AbortSignal.timeout(20000), body: data && JSON.stringify(data),
      headers: { accept: 'application/vnd.github+json', 'user-agent': 'site-approvals', ...(this.githubToken && { authorization: `Bearer ${this.githubToken}` }) } });
    if (!r.ok) throw Object.assign(new Error(`GitHub ${method} ${path}: ${r.status}`), { status: r.status });
    return r.json();
  }
  say(text, more = {}) { return this.telegram('sendMessage', { chat_id: this.owner, text, link_preview_options: { is_disabled: true }, ...more }); }

  row(pr, sha) { return this.db.prepare('SELECT * FROM articles WHERE pr = ? AND sha = ?').get(pr, sha); }
  /** Moves an article on only if nobody else did first, so two quick taps cannot publish twice. */
  move(a, from, to) { return this.db.prepare('UPDATE articles SET state = ?, changed = ? WHERE pr = ? AND sha = ? AND state = ?').run(to, Date.now(), a.pr, a.sha, from).changes === 1; }
  hideButtons(a) { return a.message ? this.telegram('editMessageReplyMarkup', { chat_id: this.owner, message_id: a.message, reply_markup: { inline_keyboard: [[this.link(a.pr)]] } }).catch(() => {}) : null; }
  link(pr) { return { text: 'Xem trên GitHub', url: `https://github.com/${this.repo}/pull/${pr}` }; }

  /** Looks for work once, and tells the owner about a new problem instead of failing silently. */
  check({ quiet = false } = {}) {
    return (this.running ??= this.look().finally(() => { this.running = null; })).then(async (problem) => {
      const fresh = problem && problem !== this.problem; this.problem = problem;
      if (fresh && !quiet && this.owner && this.onSite) await this.say(problem).catch(() => {});
      return problem;
    });
  }
  async look() {
    try {
      if (!(await this.isSite()) || !this.owner) return '';
      // A restart in the middle of a decision would otherwise leave the article stuck.
      this.db.prepare("UPDATE articles SET state = 'pending' WHERE state = 'working' AND changed < ?").run(Date.now() - STUCK);
      // Anyone can open a pull request on a public repo. Only branches of this repo, opened by its owner, count.
      const open = (await this.github('pulls?state=open&base=main&per_page=100')).filter((p) => p.head.repo?.full_name === this.repo && p.user.login === this.repo.split('/')[0] && p.head.ref.startsWith('article/') && !p.draft);
      let problem = '';
      for (const p of open) if (!this.row(p.number, p.head.sha)) await this.offer(p).catch((e) => { console.error(`Telegram approvals: ${e.message}`); problem = `Có bài mới nhưng tôi chưa gửi được. Bạn xem trên GitHub: https://github.com/${this.repo}/pull/${p.number}`; });
      for (const a of this.db.prepare("SELECT * FROM articles WHERE state = 'pending'").all()) {
        const now = open.find((p) => p.number === a.pr);
        if (now?.head.sha === a.sha) continue;
        const merged = !now && (await this.github(`pulls/${a.pr}`)).merged; // decided on GitHub instead
        if (this.move(a, 'pending', merged ? 'merged' : 'dropped')) await this.hideButtons(a);
      }
      for (const a of this.db.prepare("SELECT * FROM articles WHERE state IN ('merged', 'late')").all()) {
        if (a.slug && existsSync(join(this.dist, 'news', a.slug, 'index.html'))) { if (this.move(a, a.state, 'live')) await this.say(`Bài đã lên web:\n${this.site}/news/${a.slug}/`); }
        else if (a.state === 'merged' && Date.now() - a.changed > SLOW_DEPLOY && this.move(a, 'merged', 'late')) await this.say(`Bài "${a.title}" đã duyệt hơn 20 phút mà chưa thấy trên web. Bạn mở Claude nhờ kiểm tra giúp nhé.`);
      }
      return problem;
    } catch (e) {
      console.error(`Telegram approvals: ${e.message}`);
      return e.status === 401 ? 'GitHub không nhận khóa GITHUB_TOKEN (lỗi 401). Khóa có thể bị dán thiếu hoặc đã hết hạn. Bạn tạo khóa mới rồi thay trong Hostinger nhé.'
        : e.status === 403 || e.status === 404 ? `Khóa GITHUB_TOKEN chưa đủ quyền (lỗi ${e.status}). Khóa cần chọn kho StrikeVerdict, và quyền Contents, Pull requests để Read and write.`
        : `Tôi chưa đọc được bài trên GitHub (${e.status ? `lỗi ${e.status}` : 'không có trả lời'}). Tôi sẽ tự thử lại sau vài phút.`;
    }
  }

  async offer(p) {
    const files = await this.github(`pulls/${p.number}/files?per_page=100`);
    const added = files.filter((f) => f.status === 'added' && ARTICLE.test(f.filename));
    const slug = added.length === 1 && files.every((f) => f === added[0] || RATES.test(f.filename)) ? added[0].filename.match(ARTICLE)[1] : null;
    const a = { pr: p.number, sha: p.head.sha, title: p.title.slice(0, 200) };
    if (this.db.prepare('INSERT OR IGNORE INTO articles (pr, sha, title, slug, changed) VALUES (?, ?, ?, ?, ?)').run(a.pr, a.sha, a.title, slug, Date.now()).changes !== 1) return;
    const how = !slug ? 'Bài này sửa cả phần khác của web, nên chỉ duyệt được trên GitHub.' : !this.githubToken ? 'Chưa có khóa GitHub, nên tạm thời duyệt trên GitHub.' : 'Muốn sửa thì trả lời tin nhắn này, ghi rõ cần sửa gì.';
    const buttons = slug && this.githubToken ? [[{ text: '✅ Đăng', callback_data: `ok:${a.pr}:${a.sha}` }, { text: '❌ Bỏ', callback_data: `no:${a.pr}:${a.sha}` }]] : [];
    let sent;
    try { sent = await this.say(`${a.title}\n\n${plain(p.body).slice(0, 3300)}\n\n${how}`, { reply_markup: { inline_keyboard: [...buttons, [this.link(a.pr)]] } }); }
    catch (e) { this.db.prepare('DELETE FROM articles WHERE pr = ? AND sha = ?').run(a.pr, a.sha); throw e; } // tried again at the next check
    this.db.prepare('UPDATE articles SET message = ? WHERE pr = ? AND sha = ?').run(sent.message_id, a.pr, a.sha);
    // Sent as files: Telegram shrinks tall photos until the text cannot be read.
    const base = `https://raw.githubusercontent.com/${this.repo}/article-previews/`;
    const images = [...(p.body ?? '').matchAll(/!\[[^\]]*\]\((https:[^)\s]+)\)/g)].map((m) => m[1]).filter((u) => u.startsWith(base) && !u.includes('..')).slice(0, 2);
    for (const [i, u] of images.entries()) try {
      const r = await this.get(u, { signal: AbortSignal.timeout(30000) }); if (!r.ok) throw new Error(`image ${r.status}`);
      const data = await r.arrayBuffer(); if (data.byteLength > MAX_IMAGE) throw new Error('image too large');
      const form = new FormData(); form.set('chat_id', String(this.owner)); form.set('reply_parameters', JSON.stringify({ message_id: sent.message_id })); form.set('document', new Blob([data], { type: 'image/png' }), `bai-${a.pr}-${i + 1}.png`);
      await this.telegram('sendDocument', form);
    } catch (e) { console.error(`Telegram approvals: ${e.message}`); await this.say('Không gửi được ảnh xem trước. Bấm "Xem trên GitHub" để xem ảnh.').catch(() => {}); }
  }

  /** One message or button press from Telegram. */
  async handle(u) {
    try {
      const m = u.message, q = u.callback_query, from = (q ?? m)?.from?.id;
      if (!this.owner) { if (m?.chat?.type === 'private') await this.telegram('sendMessage', { chat_id: m.chat.id, text: `Mã Telegram của bạn là: ${from}\n\nThêm biến TELEGRAM_OWNER_ID với giá trị này vào Hostinger để nhận bài duyệt.` }); return; }
      if (from !== this.owner) return;
      if (q) return await this.press(q);
      if (m?.chat?.type === 'private' && typeof m.text === 'string') await this.note(m);
    } catch (e) { console.error(`Telegram approvals: ${e.message}`); }
  }

  async press(q) {
    const [, act, pr, sha] = String(q.data ?? '').match(/^(ok|no):(\d+):([0-9a-f]{40})$/) ?? [], a = act && this.row(Number(pr), sha);
    const pop = (text) => this.telegram('answerCallbackQuery', { callback_query_id: q.id, text }).catch(() => {});
    if (!a || !a.slug || !this.move(a, 'pending', 'working')) return pop('Bài này đã được xử lý rồi.');
    await pop(act === 'ok' ? 'Đang đăng...' : 'Đang bỏ...');
    try {
      // The sha makes GitHub refuse if the article changed after the owner saw it.
      if (act === 'ok') await this.github(`pulls/${a.pr}/merge`, 'PUT', { sha: a.sha, merge_method: 'squash' }); else await this.github(`pulls/${a.pr}`, 'PATCH', { state: 'closed' });
    } catch (e) {
      const now = await this.github(`pulls/${a.pr}`).catch(() => null);
      if (!(act === 'ok' ? now?.merged : now?.state === 'closed' && !now.merged)) {
        this.move(a, 'working', 'pending'); console.error(`Telegram approvals: ${e.message}`);
        return this.say(e.status === 401 || e.status === 403 || e.status === 404 ? 'GitHub không nhận khóa. Có thể khóa đã hết hạn hoặc thiếu quyền. Bài vẫn đang chờ.' : e.status === 409 ? 'Bài vừa được sửa sau khi gửi cho bạn. Bản mới sẽ tới trong vài phút.' : 'Chưa làm được, bài vẫn đang chờ. Bạn thử bấm lại sau vài phút.');
      }
    }
    this.move(a, 'working', act === 'ok' ? 'merged' : 'dropped'); await this.hideButtons(a);
    await this.say(act === 'ok' ? `Đã duyệt "${a.title}". Tôi sẽ nhắn khi bài lên web.` : `Đã bỏ "${a.title}".`);
  }

  async note(m) {
    const problem = m.text.startsWith('/') && (await this.check({ quiet: true })), waiting = this.db.prepare("SELECT * FROM articles WHERE state = 'pending' ORDER BY pr").all();
    if (m.text.startsWith('/')) return this.say(problem || `Bot đã sẵn sàng và đọc được GitHub${this.githubToken ? '' : ', nhưng chưa có khóa GITHUB_TOKEN nên chưa có nút Đăng'}. ${waiting.length ? `Đang chờ bạn duyệt: ${waiting.map((a) => `"${a.title}"`).join(', ')}.` : 'Hiện không có bài nào đang chờ.'}`);
    const to = m.reply_to_message?.message_id;
    const a = to ? waiting.find((x) => x.message === to) : waiting.length === 1 ? waiting[0] : null;
    if (!a) return this.say(waiting.length ? 'Bạn trả lời ngay dưới tin nhắn của bài cần sửa, để tôi biết là bài nào.' : 'Hiện không có bài nào đang chờ duyệt.');
    if (!this.githubToken) return this.say('Chưa có khóa GitHub, nên bạn viết yêu cầu sửa trên GitHub giúp nhé.');
    try { await this.github(`issues/${a.pr}/comments`, 'POST', { body: m.text }); } catch (e) { console.error(`Telegram approvals: ${e.message}`); return this.say('Chưa ghi được yêu cầu sửa. Bạn gửi lại sau vài phút.'); }
    await this.say(`Đã ghi yêu cầu sửa cho "${a.title}". Claude sẽ sửa ở lần chạy kế tiếp rồi gửi lại bản mới.`);
  }
}
