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
      CREATE INDEX IF NOT EXISTS reports_ip ON reports (ip_hash, created_at);`);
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
  close() { this.db.close(); }
}
