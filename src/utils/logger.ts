import pino from 'pino';

export function createLogger(level: 'debug' | 'info' | 'warn' | 'error' = 'info') {
  return pino({ level });
}
