import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

/** Scam reports in one SQLite file. The folder must sit outside the app, because every deploy replaces the app's files. */
export class Store {
  constructor(dir) {
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    this.db = new DatabaseSync(join(dir, 'reports.db'));
    this.db.exec(`PRAGMA busy_timeout = 4000;
      CREATE TABLE IF NOT EXISTS reports (
        id INTEGER PRIMARY KEY AUTOINCREMENT, broker TEXT NOT NULL, site TEXT NOT NULL, kind TEXT NOT NULL, body TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','done')), ip_hash TEXT NOT NULL, created_at TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS reports_ip ON reports (ip_hash, created_at);
      CREATE TABLE IF NOT EXISTS clicks (day TEXT NOT NULL, broker TEXT NOT NULL, page TEXT NOT NULL, country TEXT NOT NULL, n INTEGER NOT NULL,
        PRIMARY KEY (day, broker, page, country)) WITHOUT ROWID;`);
  }
  /** Returns false when this visitor has reached the hourly limit. One statement, so parallel requests cannot slip past it. */
  add(r, max) {
    const now = Date.now();
    return this.db.prepare(`INSERT INTO reports (broker, site, kind, body, ip_hash, created_at) SELECT ?, ?, ?, ?, ?, ?
      WHERE (SELECT COUNT(*) FROM reports WHERE ip_hash = ? AND created_at > ?) < ?`)
      .run(r.broker, r.site, r.kind, r.body, r.ipHash, new Date(now).toISOString(), r.ipHash, new Date(now - 36e5).toISOString(), max).changes === 1;
  }
  list() { return this.db.prepare("SELECT id, broker, site, kind, body, status, created_at FROM reports ORDER BY status = 'pending' DESC, created_at DESC LIMIT 100").all(); }
  setStatus(id, status) { this.db.prepare('UPDATE reports SET status = ? WHERE id = ?').run(status, id); }
  /** Adds one to a daily total. Nothing about the visitor is kept, and totals older than 400 days are deleted. */
  click(broker, page, country) {
    const day = new Date().toISOString().slice(0, 10);
    if (day !== this.cleaned) { this.cleaned = day; this.db.prepare('DELETE FROM clicks WHERE day < ?').run(new Date(Date.now() - 400 * 864e5).toISOString().slice(0, 10)); }
    this.db.prepare('INSERT INTO clicks VALUES (?, ?, ?, ?, 1) ON CONFLICT DO UPDATE SET n = n + 1').run(day, broker, page, country);
  }
  /** Totals for the last `days` days, today included, largest first. */
  clicks(days) {
    const since = new Date(Date.now() - (days - 1) * 864e5).toISOString().slice(0, 10);
    const by = (cols) => this.db.prepare(`SELECT ${cols}, SUM(n) AS n FROM clicks WHERE day >= ? GROUP BY ${cols} ORDER BY n DESC LIMIT 30`).all(since);
    return { days, brokers: by('broker'), pages: by('page, broker'), countries: by('country, broker') };
  }
  close() { this.db.close(); }
}
