import { transporter, isMailerConfigured } from '../config/mailer.js';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
}

/**
 * The one function every domain calls to send a transactional email —
 * business logic (auth, orders, payments...) never touches nodemailer
 * directly. A failed send is logged, never thrown — a broken SMTP
 * connection must not fail the registration/order/payment flow that
 * triggered the email (CLAUDE.md §56).
 */
export async function sendEmail({ to, subject, html }: SendEmailInput): Promise<void> {
  if (!isMailerConfigured || !transporter) {
    logger.debug({ to, subject }, 'Email skipped — SMTP not configured');
    return;
  }

  try {
    await transporter.sendMail({ from: env.SMTP_FROM_EMAIL, to, subject, html });
  } catch (err) {
    logger.error({ err, to, subject }, 'Failed to send email');
  }
}
