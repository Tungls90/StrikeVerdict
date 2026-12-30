import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

const entry = join(import.meta.dirname, '..', 'server.js');
// Hosts start the app either way, so both must work.
for (const [name, args] of [['node server.js', [entry]], ['require()', ['-e', `require(${JSON.stringify(entry)})`]]]) test(`starts with ${name}`, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'sv-start-')), port = 20000 + Math.floor(Math.random() * 20000);
  const p = spawn(process.execPath, args, { cwd: dir, env: { ...process.env, PORT: port, DATA_DIR: dir, ADMIN_TOKEN: 'test-token-test-token-test-token' } });
  const closed = new Promise((r) => p.on('close', r));
  let log = '';
  try {
    await new Promise((ok, no) => { const t = setTimeout(() => no(new Error(`no start: ${log}`)), 15000); const on = (d) => { log += d; if (log.includes('running on port')) { clearTimeout(t); ok(); } }; p.stdout.on('data', on); p.stderr.on('data', on); p.on('exit', () => { clearTimeout(t); no(new Error(log)); }); });
    assert.equal((await fetch(`http://localhost:${port}/`)).status, 200);
    assert.deepEqual(await (await fetch(`http://localhost:${port}/api/geo`, { headers: { 'x-real-ip': '8.8.8.8' } })).json(), { country: 'US', restricted: true });
  } finally { p.kill(); await closed; rmSync(dir, { recursive: true, force: true }); }
});
