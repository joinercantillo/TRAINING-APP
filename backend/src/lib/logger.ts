const LEVELS = ['debug', 'info', 'warn', 'error'] as const;
type Level = (typeof LEVELS)[number];

function ts() {
  return new Date().toISOString();
}

function serialize(meta: unknown): string {
  if (meta instanceof Error) return JSON.stringify({ message: meta.message, stack: meta.stack });
  try {
    return JSON.stringify(meta);
  } catch {
    return String(meta);
  }
}

function log(level: Level, message: string, meta?: unknown) {
  const metaStr = meta ? ` ${serialize(meta)}` : '';
  // eslint-disable-next-line no-console
  console.log(`[${ts()}] [${level.toUpperCase()}] ${message}${metaStr}`);
}

export const logger = {
  debug: (m: string, meta?: unknown) => log('debug', m, meta),
  info: (m: string, meta?: unknown) => log('info', m, meta),
  warn: (m: string, meta?: unknown) => log('warn', m, meta),
  error: (m: string, meta?: unknown) => log('error', m, meta),
};
