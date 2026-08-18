import pino from 'pino';
import { env, isProduction } from './env.js';

/**
 * Structured logging foundation. In development this pretty-prints to the
 * console; in production it emits structured JSON suitable for log
 * aggregation. Import `logger` anywhere instead of using console.log.
 */
export const logger = pino({
  level: isProduction ? 'info' : 'debug',
  transport: isProduction
    ? undefined
    : {
        target: 'pino-pretty',
        options: { colorize: true, translateTime: 'HH:MM:ss', ignore: 'pid,hostname' },
      },
  base: { env: env.NODE_ENV },
});
