import { createHmac, randomBytes, timingSafeEqual, createHash } from 'node:crypto';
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
  const isAdmin = (req) => adminToken.length >= 24 && timingSafeEqual(sha(req.get('authorization') ?? ''), sha(`Bearer ${adminToken}`));
  const sameSite = (req) => {
    const from = req.get('sec-fetch-site'); if (from) return from === 'same-origin';
    const origin = req.get('origin'); if (!origin) return true;
    try { return [req.get('host'), site.host].includes(new URL(origin).host); } catch { return false; }
  };

  /** The page of ours that a broker click came from, '' when the browser does not say, or null when the click should not be counted. */
  const clickedOn = (req) => {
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
    // Keeps the temporary Hostinger address and the admin page out of search results.
    if (host !== site.host || /^\/admin(\/|$)/i.test(req.path)) res.set('X-Robots-Tag', 'noindex');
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
