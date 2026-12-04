import { env } from './env.js';

type LogLevel = 'info' | 'warn' | 'error';

interface LogMeta {
  [key: string]: unknown;
}

const REDACTED_KEYS = new Set([
  'password',
  'passwordHash',
  'token',
  'accessToken',
  'otp',
  'mfaCode',
  'contactIdentifier',
  'authorization',
  'text',
  'privateNote',
  'secret',
]);

function redact(meta?: LogMeta): LogMeta | undefined {
  if (!meta) return undefined;
  const clean: LogMeta = {};
  for (const [k, v] of Object.entries(meta)) {
    clean[k] = REDACTED_KEYS.has(k) ? '[REDACTED]' : v;
  }
  return clean;
}

function write(level: LogLevel, message: string, meta?: LogMeta): void {
  if (env.isTest && level === 'info') return;
  const entry = {
    ts: new Date().toISOString(),
    level,
    message,
    ...(meta ? { meta: redact(meta) } : {}),
  };
  const line = JSON.stringify(entry);
  if (level === 'error') {
    console.error(line);
  } else if (level === 'warn') {
    console.warn(line);
  } else {
    console.log(line);
  }
}

export const logger = {
  info: (msg: string, meta?: LogMeta) => write('info', msg, meta),
  warn: (msg: string, meta?: LogMeta) => write('warn', msg, meta),
  error: (msg: string, meta?: LogMeta) => write('error', msg, meta),
};
