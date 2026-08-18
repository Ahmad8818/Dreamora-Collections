/**
 * The `disposable-email-domains` package ships as a plain CommonJS array
 * of known disposable/temp-mail domains, with no bundled TS types.
 * Bundled statically — no network call, no API key (CLAUDE.md §24 phone/
 * email restriction, DOCS/AUTHENTICATION.md).
 */
declare module 'disposable-email-domains' {
  const domains: string[];
  export default domains;
}
