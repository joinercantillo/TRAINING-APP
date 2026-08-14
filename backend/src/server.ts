import { env, validateEnv } from './config/env';
import { createApp } from './app';
import { logger } from './lib/logger';
import { prisma } from './lib/prisma';

validateEnv();

const app = createApp();

const server = app.listen(env.port, () => {
  logger.info(`FITBODY AI API escuchando en http://localhost:${env.port}`);
});

async function shutdown() {
  logger.info('Cerrando servidor...');
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
