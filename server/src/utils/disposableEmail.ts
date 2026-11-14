// The `disposable-email-domains` package's `main` points directly at its
// `index.json`. Under pure Node ESM (production `node dist/server.js`) a JSON
// import REQUIRES an explicit import attribute — without `with { type: 'json' }`
// the compiled server crashes on boot with ERR_IMPORT_ATTRIBUTE_MISSING. The
// dev runner (tsx/esbuild) is lenient and loads JSON without it, which is why
// this only surfaces in the built artifact. Keep the attribute.
import disposableDomains from 'disposable-email-domains' with { type: 'json' };

const BLOCKED_DOMAINS = new Set(disposableDomains.map((d) => d.toLowerCase()));

/**
 * Blocks known disposable/temp-mail domains at registration
 * (CLAUDE.md §24). Sourced from a bundled static package rather than a
 * live API — no network dependency, no key to manage, and the list ships
 * with the app so it works identically in every environment. Extend by
 * adding to BLOCKED_DOMAINS below for any domain the bundled list misses.
 */
export function isDisposableEmail(email: string): boolean {
  const domain = email.trim().toLowerCase().split('@')[1];
  if (!domain) return true; // malformed — treat as blocked, caught by email format validation anyway
  return BLOCKED_DOMAINS.has(domain);
}
