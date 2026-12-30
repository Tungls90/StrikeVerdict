import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import maxmind from 'maxmind';
import { createApp } from './server/app.js';
import { Approvals } from './server/approvals.js';
import { News } from './server/news.js';
import { Store } from './server/store.js';

const root = dirname(fileURLToPath(import.meta.url)), dist = join(root, 'dist');
if (existsSync(join(root, '.env'))) process.loadEnvFile(join(root, '.env')); // local use only: Hostinger sets its own variables
if (!existsSync(join(dist, 'index.html'))) { console.error('dist/ is missing. Run "npm run build" first.'); process.exit(1); }

const token = process.env.ADMIN_TOKEN ?? '';
if (token.length < 24) console.warn('ADMIN_TOKEN is missing or shorter than 24 characters, so the admin page is locked.');

const pkg = dirname(createRequire(import.meta.url).resolve('@ip-location-db/dbip-country-mmdb/package.json'));
// No top-level await in this file: Hostinger's launcher may load it with require(), which cannot wait for it.
const [v4, v6] = ['ipv4', 'ipv6'].map((v) => new maxmind.Reader(readFileSync(join(pkg, `dbip-country-${v}.mmdb`))));
const country = (ip) => (maxmind.validate(ip) ? (ip.includes(':') ? v6 : v4).get(ip)?.country_code ?? null : null);

// The home folder survives deploys. The app's own folder does not.
const dataDir = process.env.DATA_DIR ? resolve(root, process.env.DATA_DIR) : join(homedir(), 'strikeverdict-data');
let store = null;
try { store = new Store(dataDir); } catch (e) { console.error(`Reports are off: could not open ${dataDir}.`, e); }

const saved = (f) => JSON.parse(readFileSync(join(root, 'src/data', f), 'utf8'));
const news = new News(saved('news.json'), fetch, { archive: saved('news-archive.json'), file: join(dataDir, 'news-archive.json') }).start();

const siteUrl = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).homepage;
const { TELEGRAM_BOT_TOKEN: botToken = '', TELEGRAM_OWNER_ID: ownerId, GITHUB_TOKEN: githubToken } = process.env;
let approvals = null;
if (botToken) try { approvals = new Approvals({ dir: dataDir, dist, siteUrl, repo: 'Tungls90/StrikeVerdict', botToken: botToken.trim(), ownerId: ownerId?.trim(), githubToken: githubToken?.trim() }).start(); } catch (e) { console.error(`Telegram approvals are off: ${e.message}`); }
const port = process.env.PORT || 8788;
const server = createApp({ dist, siteUrl, adminToken: token, country, store, news, approvals }).listen(port, (e) => { if (e) throw e; console.log(`StrikeVerdict is running on port ${port}`); });
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => server.close(() => { store?.close(); approvals?.close(); process.exit(0); }));
