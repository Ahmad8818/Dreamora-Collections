import type { Schema } from 'mongoose';

/**
 * Applied to every schema via `schema.plugin(toJSONPlugin)`. Ensures a
 * consistent, client-safe JSON shape across all models:
 * - `_id` becomes `id` (string)
 * - `__v` is removed
 * - any field explicitly marked `select: false` (e.g. passwordHash) is
 *   already excluded by Mongoose before this runs
 *
 * Written once here instead of repeating a toJSON transform in every
 * model file.
 */
export function toJSONPlugin(schema: Schema): void {
  schema.set('toJSON', {
    virtuals: true,
    versionKey: false,
    transform: (_doc, ret: Record<string, unknown>) => {
      ret.id = String(ret._id);
      delete ret._id;
      return ret;
    },
  });
}

/** Standard schema options applied to every model: timestamps on, no __v surprises. */
export const baseSchemaOptions = {
  timestamps: true,
} as const;
