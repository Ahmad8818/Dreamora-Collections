/**
 * Pakistani mobile number handling. Accepts common input formats
 * (03001234567, +923001234567, 923001234567) and normalizes to a single
 * canonical form (+923001234567) so the database never stores the same
 * number two different ways and uniqueness checks are reliable.
 */
export const PAKISTANI_PHONE_REGEX = /^(?:\+92|0092|92|0)?3\d{9}$/;

export function normalizePakistaniPhone(input: string): string {
  const digitsOnly = input.replace(/[^\d]/g, '');
  // Strip a leading country code (92) or trunk prefix (0) so we're left
  // with the bare 10-digit subscriber number starting with 3.
  const withoutCountryCode = digitsOnly.startsWith('92')
    ? digitsOnly.slice(2)
    : digitsOnly.startsWith('0')
      ? digitsOnly.slice(1)
      : digitsOnly;
  return `+92${withoutCountryCode}`;
}

export function isValidPakistaniPhone(input: string): boolean {
  return PAKISTANI_PHONE_REGEX.test(input.trim());
}
