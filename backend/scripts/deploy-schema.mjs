import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const backendDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const schema = join(backendDir, 'prisma', 'schema.prisma');
const tmp = join(backendDir, 'prisma', 'schema.deploy.prisma');

const content = readFileSync(schema, 'utf8');
if (!content.includes('provider = "sqlite"')) {
  throw new Error('deploy-schema.mjs: no se encontró provider sqlite en prisma/schema.prisma');
}

writeFileSync(tmp, content.replace('provider = "sqlite"', 'provider = "postgresql"'), 'utf8');

const run = (cmd) => {
  execSync(cmd, { stdio: 'inherit', cwd: backendDir });
};

try {
  run('npx prisma generate --schema prisma/schema.deploy.prisma');
  run('npx prisma db push --schema prisma/schema.deploy.prisma --skip-generate');
} finally {
  rmSync(tmp, { force: true });
}
