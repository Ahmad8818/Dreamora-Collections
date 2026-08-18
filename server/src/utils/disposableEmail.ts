import disposableDomains from 'disposable-email-domains';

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
