import type { Config } from 'tailwindcss';
// Brand tokens: docs/ANCHOR.md §8
export default {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: { brand: { DEFAULT: '#12355B', light: '#1E5A99' }, accent: { warm: '#F59E0B', teal: '#2DD4BF' } },
      fontFamily: { sans: ['"Vazirmatn Variable"', 'Tahoma', 'sans-serif'] },
    },
  },
  plugins: [],
} satisfies Config;
