/**
 * Recursively normalize a value into the public API JSON shape, mirroring the
 * `toJSONPlugin` transform (utils/mongooseHelpers.ts) for objects that never
 * pass through it.
 *
 * Read endpoints use `.lean()` for performance, which returns plain POJOs with
 * `_id` (ObjectId) + `__v` and BYPASSES the schema's `toJSON` transform. Write
 * endpoints return `.toJSON()` output (`id`, no `__v`). Without normalization,
 * list/detail responses would expose `_id`/`__v` while writes expose `id`,
 * breaking the `{ id: string }` contract the shared types (@dreamora/shared)
 * and the whole frontend rely on. Applied once in `sendSuccess` so every
 * response — list, detail, write, embedded subdocs, populated refs — is
 * consistent.
 *
 * Rules (identical to the toJSON transform):
 *  - `_id` → `id` (stringified)
 *  - `__v` → dropped
 *  - arrays are mapped; plain objects (lean POJOs / nested subdocuments) are
 *    recursed into; ObjectId / Date / other class instances and primitives are
 *    left untouched — `JSON.stringify` already renders an ObjectId as its hex
 *    string and a Date as ISO, so unpopulated ref fields stay strings.
 *
 * Idempotent: objects already produced by `.toJSON()` have no `_id`/`__v`, so
 * they pass through unchanged (safe for write responses).
 */
export function serialize<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => serialize(item)) as unknown as T;
  }

  if (value !== null && typeof value === 'object') {
    const proto = Object.getPrototypeOf(value) as object | null;
    // Only recurse into plain objects. Class instances (ObjectId, Date,
    // Buffer, …) are leaves and must be handed to JSON.stringify as-is.
    if (proto === Object.prototype || proto === null) {
      const out: Record<string, unknown> = {};
      for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
        if (key === '__v') continue;
        if (key === '_id') {
          out.id = String(val);
          continue;
        }
        out[key] = serialize(val);
      }
      return out as unknown as T;
    }
  }

  return value;
}
