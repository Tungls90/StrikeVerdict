import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import http from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { createApp } from '../server/app.js';
import { Store } from '../server/store.js';

const TOKEN = 'test-token-test-token-test-token', dir = mkdtempSync(join(tmpdir(), 'sv-')), links = JSON.parse(readFileSync(new URL('../src/data/affiliate.json', import.meta.url)));
const country = (ip) => ({ '1.1.1.1': 'VN', '2.2.2.2': 'DE' })[ip] ?? null;
let store = new Store(dir), srv, off, port;
const listen = (s) => new Promise((r) => { const x = createApp({ dist: join(import.meta.dirname, '..', 'dist'), siteUrl: 'https://strikeverdict.com', adminToken: TOKEN, country, store: s }).listen(0, () => r(x)); });
before(async () => { srv = await listen(store); off = await listen(null); port = srv.address().port; });
after(() => { srv.close(); off.close(); store.close(); rmSync(dir, { recursive: true, force: true }); });

const call = (path, { method = 'GET', headers = {}, body, on = port } = {}) => new Promise((ok, no) => {
  const q = http.request({ port: on, path, method, headers: { host: 'strikeverdict.com', ...headers } }, (r) => { let t = ''; r.setEncoding('utf8').on('data', (c) => (t += c)).on('end', () => { let json = null; try { json = JSON.parse(t); } catch {} ok({ status: r.statusCode, headers: r.headers, text: t, json }); }); });
  q.on('error', no); q.end(body);
});
const good = { broker: 'QA', site: '', kind: 'other', body: '<img src=x onerror=alert(1)> automated check, more than forty characters.' };
const send = (b, headers = {}, path = '/api/report', on) => call(path, { method: 'POST', on, headers: { 'content-type': 'application/json', 'x-real-ip': '9.9.9.9', ...headers }, body: typeof b === 'string' ? b : JSON.stringify(b) });
const auth = { authorization: `Bearer ${TOKEN}` };

test('every broker link goes to its own address', async () => {
  for (const [slug, l] of Object.entries(links)) if (l.url) { const r = await call(`/go/${slug}`, { headers: { 'x-real-ip': '1.1.1.1' } }); assert.equal(r.status, 302); assert.equal(r.headers.location, new URL(l.url).href); assert.equal(r.headers['cache-control'], 'no-store'); }
});
test('restricted countries never reach a broker', async () => {
  for (const headers of [{ 'x-real-ip': '2.2.2.2' }, { 'x-real-ip': '::ffff:2.2.2.2' }, { 'x-forwarded-for': '1.1.1.1, 2.2.2.2' }]) assert.equal((await call('/go/deriv', { headers })).headers.location, '/restricted/');
  assert.deepEqual((await call('/api/geo', { headers: { 'x-real-ip': '2.2.2.2' } })).json, { country: 'DE', restricted: true }); assert.deepEqual((await call('/api/geo', { headers: { 'x-real-ip': '1.1.1.1' } })).json, { country: 'VN', restricted: false });
});
test('unknown links go to the broker list', async () => { for (const s of ['__proto__', 'constructor', '_readme', 'nope']) assert.equal((await call(`/go/${s}`)).headers.location, '/brokers/'); });
test('bad reports are refused', async () => {
  for (const b of [{ ...good, body: 'hi' }, { ...good, broker: '' }, { ...good, kind: 'x' }, { ...good, body: 5 }, [], 'null', '{bad', '"x"']) assert.equal((await send(b)).status, 400, JSON.stringify(b));
  assert.equal((await send({ ...good, body: 'x'.repeat(20000) })).status, 413);
  assert.equal((await send(good, { origin: 'https://evil.test' })).status, 400); assert.equal((await send(good, { 'sec-fetch-site': 'cross-site' })).status, 400); assert.equal((await send(JSON.stringify(good), { 'content-type': 'text/plain' })).status, 400);
  assert.equal((await send({ ...good, website: 'spam' })).status, 200); assert.equal(store.list().length, 0);
});
test('three reports an hour are kept, the fourth is refused', async () => {
  const s = await Promise.all([1, 2, 3, 4, 5].map(() => send(good, { origin: 'https://strikeverdict.com', 'sec-fetch-site': 'same-origin' }))); assert.deepEqual(s.map((r) => r.status).sort(), [201, 201, 201, 429, 429]);
  assert.equal((await send(good, { 'x-real-ip': '8.8.4.4' })).status, 201);
});
test('admin needs the key and never shows the address code', async () => {
  for (const h of [{}, { authorization: 'Bearer x' }, { authorization: TOKEN }]) assert.equal((await call('/api/admin', { headers: h })).status, 401); assert.equal((await send({ table: 'reports', id: 1, status: 'done' }, {}, '/api/admin')).status, 401);
  const r = await call('/api/admin', { headers: auth }); assert.equal(r.json.reports.length, 4); assert.ok(!r.text.includes('ip_hash')); const { id } = r.json.reports[0];
  for (const b of [{ table: 'sqlite_master', id, status: 'done' }, { table: 'reports', id, status: 'x' }, { table: 'reports', id: '1', status: 'done' }]) assert.equal((await send(b, auth, '/api/admin')).status, 400);
  assert.equal((await send({ table: 'reports', id, status: 'done' }, auth, '/api/admin')).status, 200); assert.equal(store.list().find((x) => x.id === id).status, 'done');
});
test('reports survive a restart', () => { const again = new Store(dir); assert.equal(again.list().length, 4); again.close(); });
test('the site stays up when the store does not', async () => { const on = off.address().port; assert.equal((await call('/', { on })).status, 200); assert.equal((await send(good, {}, '/api/report', on)).status, 503); });
test('pages, redirects and headers', async () => {
  const h = await call('/'); assert.equal(h.status, 200); assert.equal(h.headers['x-frame-options'], 'DENY'); assert.equal(h.headers['x-powered-by'], undefined); assert.equal(h.headers['x-robots-tag'], undefined);
  assert.equal((await call('/brokers')).headers.location, '/brokers/'); const n = await call('/nope/'); assert.equal(n.status, 404); assert.match(n.text, /<h1/); assert.equal((await call('/api/nope')).status, 404);
  assert.equal((await call('/admin/')).headers['x-robots-tag'], 'noindex'); assert.equal((await call('/', { headers: { host: 'x.hostingersite.com' } })).headers['x-robots-tag'], 'noindex');
  const w = await call('/scams/?a=1', { headers: { host: 'www.strikeverdict.com' } }); assert.equal(w.status, 301); assert.equal(w.headers.location, 'https://strikeverdict.com/scams/?a=1');
  for (const p of ['/.env', '/../package.json', '/%2e%2e/.env', '/server.js', '/%zz']) assert.ok((await call(p)).status >= 400, p);
  const css = h.text.match(/\/_astro\/[^"]+\.css/)[0]; assert.match((await call(css)).headers['cache-control'], /immutable/); assert.equal((await call('/', { headers: { 'accept-encoding': 'gzip' } })).headers['content-encoding'], 'gzip');
});
test('broker clicks are counted by page and country, without bots or strangers', async () => {
  const ua = 'Mozilla/5.0 Chrome/140', ref = 'https://strikeverdict.com/reviews/deriv/', go = (h, method, slug = 'deriv') => call(`/go/${slug}`, { method, headers: { 'x-real-ip': '1.1.1.1', 'user-agent': ua, referer: ref, ...h } });
  const total = () => store.clicks(30).brokers.reduce((s, r) => s + r.n, 0), start = total();
  await go(); await go(); await call('/go/deriv', { headers: { 'x-real-ip': '1.1.1.1', 'user-agent': ua, 'sec-fetch-site': 'same-origin' } });
  assert.equal(total(), start + 3);
  for (const h of [{ 'user-agent': 'Googlebot/2.1' }, { referer: 'https://evil.test/reviews/deriv/' }, { referer: 'https://strikeverdict.com/made-up/' }, { referer: 'https://strikeverdict.com/../x' }, { referer: 'nonsense' }, { 'sec-purpose': 'prefetch' }, { 'x-real-ip': '2.2.2.2' }]) await go(h);
  await go({}, 'HEAD'); await go({}, 'GET', 'nope'); await call('/go/deriv', { headers: { 'x-real-ip': '1.1.1.1', 'user-agent': ua } });
  assert.equal(total(), start + 3);
  const { clicks } = (await call('/api/admin', { headers: auth })).json;
  assert.deepEqual(clicks.pages.find((r) => r.page === '/reviews/deriv/'), { page: '/reviews/deriv/', broker: 'deriv', n: 2 }); assert.equal(clicks.countries[0].country, 'VN');
});
test('a broken store never blocks a broker link', async () => {
  const x = createApp({ dist: join(import.meta.dirname, '..', 'dist'), siteUrl: 'https://strikeverdict.com', country, store: { click() { throw new Error('test: disk full'); } } }).listen(0); await new Promise((r) => x.once('listening', r));
  const r = await call('/go/deriv', { on: x.address().port, headers: { 'user-agent': 'Mozilla/5.0', referer: 'https://strikeverdict.com/' } }); x.close(); assert.equal(r.status, 302); assert.equal(r.headers.location, new URL(links.deriv.url).href);
});
