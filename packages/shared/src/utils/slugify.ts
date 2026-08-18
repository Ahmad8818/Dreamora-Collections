/**
 * Convert a display name into a URL-safe slug.
 * e.g. slugify('Royal Floral Bedsheet') -> "royal-floral-bedsheet"
 */
export function slugify(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}
