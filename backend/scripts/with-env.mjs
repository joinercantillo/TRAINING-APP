import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const backendDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: resolve(backendDir, '.env') });
dotenv.config({ path: resolve(backendDir, '../.env') });

const [command, ...args] = process.argv.slice(2);
if (!command) {
  console.error('Uso: node scripts/with-env.mjs <comando> [argumentos...]');
  process.exit(1);
}

const result = spawnSync(command, args, { cwd: backendDir, stdio: 'inherit' });
if (result.error) {
  console.error(result.error.message);
  process.exit(1);
}
process.exit(result.status ?? 1);
