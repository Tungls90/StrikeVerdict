// Runs after "npm install". Builds the pages if the host has skipped the build step.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';

if (!existsSync('dist/index.html') && existsSync('src/pages')) process.exit(spawnSync('npx astro build', { shell: true, stdio: 'inherit' }).status ?? 1);
