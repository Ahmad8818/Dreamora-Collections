import type { Config } from 'tailwindcss';
// Brand palette is defined once in packages/shared and reused here so the
// admin panel and storefront never fall out of sync on color.
import { BRAND_COLORS } from '../packages/shared/src/constants/colors';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: BRAND_COLORS.navy,
        gold: BRAND_COLORS.gold,
        ivory: BRAND_COLORS.ivory,
        beige: BRAND_COLORS.beige,
        charcoal: BRAND_COLORS.charcoal,
      },
      fontFamily: {
        display: ['"Playfair Display"', 'serif'],
        body: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
} satisfies Config;
