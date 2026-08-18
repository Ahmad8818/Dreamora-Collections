import 'dotenv/config';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { User } from '../models/User.model.js';
import { hashPassword } from '../utils/password.js';
import { normalizePakistaniPhone } from '@dreamora/shared';
import { logger } from '../config/logger.js';

/**
 * Creates or updates the single admin account from ADMIN_EMAIL /
 * ADMIN_PASSWORD / ADMIN_FULL_NAME / ADMIN_PHONE in server/.env.
 * Run with: pnpm --filter @dreamora/server seed:admin
 *
 * Idempotent — running it again with a new ADMIN_PASSWORD rotates the
 * existing admin's password instead of creating a duplicate account.
 * These variables are intentionally NOT part of the main env.ts schema
 * (server/src/config/env.ts) since they're only needed for this one-off
 * script, not for normal server boot.
 */
async function seedAdmin(): Promise<void> {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const fullName = process.env.ADMIN_FULL_NAME?.trim() || 'Dreamora Admin';
  const phoneRaw = process.env.ADMIN_PHONE;

  if (!email || !password || !phoneRaw) {
    logger.error(
      'ADMIN_EMAIL, ADMIN_PASSWORD, and ADMIN_PHONE must be set in server/.env before seeding.',
    );
    process.exit(1);
  }
  if (password.length < 8) {
    logger.error('ADMIN_PASSWORD must be at least 8 characters.');
    process.exit(1);
  }

  const phone = normalizePakistaniPhone(phoneRaw);
  const passwordHash = await hashPassword(password);

  await connectDatabase();

  const existing = await User.findOne({ email });
  if (existing) {
    existing.passwordHash = passwordHash;
    existing.fullName = fullName;
    existing.phone = phone;
    existing.role = 'admin';
    existing.isActive = true;
    await existing.save();
    logger.info(`Admin account updated: ${email}`);
  } else {
    await User.create({ fullName, email, phone, passwordHash, role: 'admin' });
    logger.info(`Admin account created: ${email}`);
  }

  await disconnectDatabase();
  process.exit(0);
}

seedAdmin().catch((err) => {
  logger.error({ err }, 'Failed to seed admin account');
  process.exit(1);
});
