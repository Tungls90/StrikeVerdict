import { createHmac, randomBytes, randomInt, timingSafeEqual, createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import express from 'express';
import compression from 'compression';

const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const links = read('../src/data/affiliate.json'), restricted = new Set(read('../src/data/restricted.json').codes);
const MAX_REPORTS_PER_HOUR = 3;

// Hostinger's proxy puts the visitor's address in X-Real-IP. Only the last X-Forwarded-For entry can be trusted.
export const clientIp = (req) => (req.get('x-real-ip') || (req.get('x-forwarded-for') ?? '').split(',').at(-1) || req.socket.remoteAddress || '').trim().replace(/^::ffff:/i, '');
const text = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, max) : '');

/** @param {{ dist: string, siteUrl: string, adminToken?: string, country: (ip: string) => string | null, store: import('./store.js').Store | null, news?: import('./news.js').News | null, approvals?: import('./approvals.js').Approvals | null }} o */
export function createApp({ dist, siteUrl, adminToken = '', country, store, news = null, approvals = null }) {
  const app = express(), site = new URL(siteUrl), salt = adminToken || randomBytes(32).toString('hex');
  const from = (req) => country(clientIp(req)), blocked = (req) => restricted.has(from(req) ?? '');
  // Changes every day, so the address itself is never stored.
  const ipHash = (req) => createHmac('sha256', salt).update(`${new Date().toISOString().slice(0, 10)}|${clientIp(req)}`).digest('hex');
  const sha = (s) => createHash('sha256').update(s).digest();
  const isKey = (k) => adminToken.length >= 24 && timingSafeEqual(sha(k), sha(adminToken));
  const isAdmin = (req) => isKey((req.get('authorization') ?? '').match(/^Bearer (.+)$/)?.[1] ?? '');
  // The click app keeps a pass instead of the admin key. A pass can only read click totals, and changing ADMIN_TOKEN ends every pass.
  const PASS = 'sv_clicks', passFor = (exp) => `${exp}.${createHmac('sha256', adminToken).update(`clicks|${exp}`).digest('hex')}`;
  const cookie = { httpOnly: true, secure: true, sameSite: 'strict', path: '/api/clicks' };
  const givePass = (res) => res.cookie(PASS, passFor(Date.now() + 390 * 864e5), { ...cookie, maxAge: 390 * 864e5 });
  const hasPass = (req) => {
    const v = (req.get('cookie') ?? '').match(/(?:^|; )sv_clicks=(\d{13}\.[0-9a-f]{64})(?:;|$)/)?.[1];
    return !!v && adminToken.length >= 24 && timingSafeEqual(sha(v), sha(passFor(v.slice(0, 13)))) && Number(v.slice(0, 13)) > Date.now();
  };
  // A connected device can show one short code at a time, so a phone joins without the long key. It works once, for ten minutes, and ten wrong tries end it.
  let pair = null;
  const newCode = () => { pair = { code: Array.from({ length: 8 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[randomInt(31)]).join(''), until: Date.now() + 6e5, tries: 0 }; return pair.code; };
  const useCode = (typed) => {
    const c = typed.toUpperCase().replace(/[\s-]/g, ''); if (!pair || c.length !== 8) return false;
    const ok = Date.now() < pair.until && timingSafeEqual(sha(c), sha(pair.code)); if (ok || ++pair.tries >= 10) pair = null;
    return ok;
  };
  const sameSite = (req) => {
    const from = req.get('sec-fetch-site'); if (from) return from === 'same-origin';
    const origin = req.get('origin'); if (!origin) return true;
    try { return [req.get('host'), site.host].includes(new URL(origin).host); } catch { return false; }
  };

  // The owner can mark a browser so that its own clicks are left out. The mark holds no identity, and only that browser is affected.
  const MINE = 'sv_mine', isOwner = (req) => /(?:^|; )sv_mine=1(?:;|$)/.test(req.get('cookie') ?? ''), mine = { ...cookie, path: '/' };
  /** The page of ours that a broker click came from, '' when the browser does not say, or null when the click should not be counted. */
  const clickedOn = (req) => {
    if (isOwner(req)) return null;
    if (req.method !== 'GET' || /prefetch|preview/i.test(`${req.get('sec-purpose')} ${req.get('purpose')}`) || /bot|crawl|spider|slurp|preview|headless|curl|wget|python/i.test(req.get('user-agent') ?? 'bot')) return null;
    if (!req.get('referer')) return req.get('sec-fetch-site') === 'same-origin' ? '' : null;
    try {
      const u = new URL(req.get('referer'));
      return u.host === req.get('host') && /^\/[a-z0-9/-]*$/.test(u.pathname) && existsSync(join(dist, u.pathname, 'index.html')) ? u.pathname : null;
    } catch { return null; }
  };

  app.disable('x-powered-by');
  app.use((req, res, next) => {
    const host = (req.get('host') ?? '').toLowerCase();
    approvals?.seen(host);
    if (host === `www.${site.host}`) return res.redirect(301, site.origin + (req.originalUrl.startsWith('/') ? req.originalUrl : '/'));
    res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Frame-Options': 'DENY', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()' });
    // Keeps the temporary Hostinger address and the private pages out of search results.
    if (host !== site.host || /^\/(admin|app)(\/|$)/i.test(req.path)) res.set('X-Robots-Tag', 'noindex');
    next();
  });
  app.use(compression());

  app.get('/go/:slug', (req, res) => {
    const link = Object.hasOwn(links, req.params.slug) ? links[req.params.slug] : null;
    const open = !!link?.url && !blocked(req);
    res.set({ 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' }).redirect(302, !link?.url ? '/brokers/' : open ? new URL(link.url).href : '/restricted/');
    // After the answer, so a slow or broken store never keeps a visitor waiting.
    const page = open && store ? clickedOn(req) : null;
    if (page !== null) try { store.click(req.params.slug, page, from(req) ?? ''); } catch (e) { console.error('A click was not counted.', e); }
  });

  const api = express.Router();
  api.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  api.get('/geo', (req, res) => res.json({ country: from(req), restricted: blocked(req) }));
  api.get('/news/archive', (req, res) => (news ? res.set('Cache-Control', 'public, max-age=600').json({ checked: news.current().checked, items: news.archive() }) : res.status(503).json({ error: 'News is not available right now.' })));
  api.get('/news', (req, res) => (news ? res.set('Cache-Control', 'public, max-age=600').json(news.current()) : res.status(503).json({ error: 'News is not available right now.' })));
  // Before the general parser: Telegram's messages can be longer than a visitor's. Answered at once, or Telegram sends them again.
  api.post('/telegram', (req, res, next) => next(approvals?.isTelegram(req.get('x-telegram-bot-api-secret-token')) ? undefined : 'route'), express.json({ limit: '200kb' }), (req, res) => { res.json({ ok: true }); approvals.handle(req.body ?? {}); });
  api.use('/admin', (req, res, next) => (isAdmin(req) ? next() : res.status(401).json({ error: 'That key is not right.' })));
  api.use(express.json({ limit: 12000 }));
  api.use((req, res, next) => {
    if (req.method === 'POST' && (!sameSite(req) || !req.is('application/json') || !req.body || typeof req.body !== 'object' || Array.isArray(req.body))) return res.status(400).json({ error: 'We could not read that. Refresh the page and send it again.' });
    next();
  });
  api.post('/report', (req, res) => {
    const b = req.body; if (b.website) return res.json({ ok: true }); // hidden field that only bots fill in
    const broker = text(b.broker, 80), where = text(b.site, 200), body = text(b.body, 4000);
    if (broker.length < 2) return res.status(400).json({ error: 'Enter the broker name.' });
    if (!['withdrawal', 'clone', 'pressure', 'other'].includes(b.kind)) return res.status(400).json({ error: 'Choose what went wrong.' });
    if (body.length < 40) return res.status(400).json({ error: 'Write at least 40 characters about what happened.' });
    if (!store) return res.status(503).json({ error: 'We cannot take reports right now. Email us instead, using the address on the About page.' });
    if (!store.add({ broker, site: where, kind: b.kind, body, ipHash: ipHash(req) }, MAX_REPORTS_PER_HOUR)) return res.status(429).json({ error: 'You have sent several reports already. Try again in an hour.' });
    res.status(201).json({ ok: true });
  });
  api.get('/admin', (req, res) => (store ? res.json({ reports: store.list(), clicks: store.clicks(30) }) : res.status(503).json({ error: 'The report store could not be opened. Check the runtime logs.' })));
  api.post('/admin', (req, res) => {
    const { table, status, id } = req.body;
    if (table !== 'reports' || !['done', 'pending'].includes(status) || !Number.isSafeInteger(id)) return res.status(400).json({ error: 'Not a valid change.' });
    if (!store) return res.status(503).json({ error: 'The report store could not be opened. Check the runtime logs.' });
    store.setStatus(id, status); res.json({ ok: true });
  });
  // The click app at /app/. Its owner reads Vietnamese, so its messages are in Vietnamese.
  api.post('/clicks/connect', (req, res) => {
    const k = text(req.body.key, 500); if (isKey(k) || useCode(k)) return givePass(res).json({ ok: true });
    res.status(401).json({ error: 'Mã không đúng hoặc đã hết hạn. Tạo mã mới trên máy tính, hoặc nhập ADMIN_TOKEN trên Hostinger.' });
  });
  api.post('/clicks/code', (req, res) => (hasPass(req) ? res.json({ code: newCode() }) : res.status(401).json({ error: 'Thiết bị này chưa được kết nối.' })));
  api.post('/clicks/disconnect', (req, res) => res.clearCookie(PASS, cookie).json({ ok: true }));
  // No key needed: it changes nothing but whether this one browser is counted.
  api.get('/clicks/mine', (req, res) => res.json({ skip: isOwner(req) }));
  api.post('/clicks/mine', (req, res) => { const skip = req.body.skip === true; (skip ? res.cookie(MINE, '1', { ...mine, maxAge: 390 * 864e5 }) : res.clearCookie(MINE, mine)).json({ skip }); });
  api.get('/clicks', (req, res) => {
    if (!hasPass(req)) return res.status(401).json({ error: 'Thiết bị này chưa được kết nối.' });
    const { from, to, fromDay, toDay } = req.query, is = (v, re) => typeof v === 'string' && re.test(v), day = /^\d{4}-\d\d-\d\d$/, minute = /^\d{4}-\d\d-\d\dT\d\d:\d\d$/;
    if (!is(from, minute) || !is(to, minute) || !is(fromDay, day) || !is(toDay, day)) return res.status(400).json({ error: 'Khoảng ngày không hợp lệ.' });
    if (!store) return res.status(503).json({ error: 'Máy chủ không mở được kho số liệu. Hãy xem nhật ký trên Hostinger.' });
    givePass(res).json(store.hits({ from, to, fromDay, toDay }));
  });
  api.use((req, res) => res.status(404).json({ error: 'Not found.' }));
  app.use('/api', api);

  app.use(express.static(dist, { setHeaders: (res, path) => {
    const p = path.replaceAll('\\', '/');
    res.set('Cache-Control', p.includes('/_astro/') ? 'public, max-age=31536000, immutable' : p.endsWith('.html') ? 'public, max-age=0, must-revalidate' : 'public, max-age=86400');
  } }));
  app.use((req, res) => res.status(404).sendFile(join(dist, '404.html')));
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    const code = err.status >= 400 && err.status < 500 ? err.status : 500; if (code === 500) console.error(err);
    if (req.path.startsWith('/api')) return res.status(code).json({ error: code === 500 ? 'Something went wrong on our side. Try again in a few minutes.' : 'We could not read that. Refresh the page and send it again.' });
    res.status(code).type('text').send(code === 500 ? 'Something went wrong. Try again in a few minutes.' : 'Bad request');
  });
  return app;
}
