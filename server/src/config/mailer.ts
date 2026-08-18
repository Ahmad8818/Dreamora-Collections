import nodemailer from 'nodemailer';
import { env } from './env.js';
import { logger } from './logger.js';

/**
 * Single Nodemailer transporter. If SMTP is not configured (local dev
 * without email credentials), sends are skipped with a debug log instead
 * of throwing — registration/checkout must never fail just because email
 * isn't set up yet in a given environment.
 */
export const isMailerConfigured = Boolean(env.SMTP_HOST && env.SMTP_USER);

export const transporter = isMailerConfigured
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD },
    })
  : null;

if (!isMailerConfigured) {
  logger.warn('SMTP not configured — transactional emails will be skipped.');
}
