// @ts-check
import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  // Global ignore — build output is never linted. This MUST be its own
  // config object: a flat-config block that also carries `rules` would scope
  // the ignore to just that block, leaving dist/ linted by the base configs.
  { ignores: ['dist/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
      // The server logs through pino (config/logger.ts), never raw console
      // (CLAUDE.md §3). The one legitimate pre-logger use — config/env.ts,
      // before the logger exists — opts out with an inline disable.
      'no-console': 'error',
    },
  },
);
