import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const token = process.env.NPM_TOKEN?.trim();
if (!token) {
  console.error('Set NPM_TOKEN in .env before publishing.');
  process.exit(1);
}

const dir = mkdtempSync(join(tmpdir(), 'react-file-preview-npm-'));
try {
  const config = join(dir, 'npmrc');
  writeFileSync(config, '//registry.npmjs.org/:_authToken=${NPM_TOKEN}\n', { mode: 0o600 });
  const { NPM_TOKEN: _token, ...env } = process.env;
  const run = (args, extraEnv = {}) => spawnSync(process.execPath, [process.env.npm_execpath, ...args], {
    stdio: 'inherit', env: { ...env, ...extraEnv },
  });
  const build = run(['run', 'build']);
  if (build.error) throw build.error;
  if (build.status !== 0) process.exitCode = build.status ?? 1;
  else {
    const publish = run(['publish', '--userconfig', config, '--registry=https://registry.npmjs.org/', ...process.argv.slice(2)], { NPM_TOKEN: token });
    if (publish.error) throw publish.error;
    process.exitCode = publish.status ?? 1;
  }
} finally {
  rmSync(dir, { recursive: true });
}
