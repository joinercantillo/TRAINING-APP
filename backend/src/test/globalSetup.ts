import { execSync } from 'node:child_process';
import path from 'node:path';

process.env.DATABASE_URL = 'file:./test.db';
process.env.NODE_ENV = 'test';

export default async function globalSetup() {
  execSync('npx prisma db push --skip-generate --force-reset', {
    cwd: path.join(__dirname, '..', '..'),
    stdio: 'inherit',
  });
  const { seed } = await import('../seed/seed');
  await seed();
  const { prisma } = await import('../lib/prisma');
  await prisma.$disconnect();
}
