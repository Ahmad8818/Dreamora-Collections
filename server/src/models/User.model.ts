import { Schema, model, type InferSchemaType, type HydratedDocument } from 'mongoose';
import { toJSONPlugin, baseSchemaOptions } from '../utils/mongooseHelpers.js';

/**
 * Single-user admin for v1 (CLAUDE.md §10) — the same collection holds both
 * customers and the one admin account, distinguished by `role`. This is a
 * deliberately simple approach: no roles/permissions system, just an
 * `isAdmin` check in middleware. See DOCS/AUTHENTICATION.md.
 */
const userSchema = new Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['customer', 'admin'], default: 'customer' },
    isActive: { type: Boolean, default: true },
    // Incremented to invalidate all existing refresh tokens at once
    // (password change, forced logout, account compromise).
    refreshTokenVersion: { type: Number, default: 0 },
  },
  baseSchemaOptions,
);

// Note: the unique indexes on `email` and `phone` are declared inline via
// `unique: true` on the field definitions above. Do not also add explicit
// `schema.index()` calls for them — that produces Mongoose duplicate-index
// warnings at boot. Reserve `schema.index()` for compound/partial indexes.

userSchema.plugin(toJSONPlugin);

export type UserDoc = HydratedDocument<InferSchemaType<typeof userSchema>>;
export const User = model('User', userSchema);
