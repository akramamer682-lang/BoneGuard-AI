/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        palette: {
          dark: '#021024',
          navy: '#052659',
          steel: '#5483B3',
          sky: '#7DA0CA',
          ice: '#C1E8FF',
        },
      },
      fontFamily: {
        sans: ['"Bell MT"', 'Georgia', '"Times New Roman"', 'serif'],
        serif: ['"Bell MT"', 'Georgia', '"Times New Roman"', 'serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      boxShadow: {
        subtle: '0 1px 3px 0 rgba(2, 16, 36, 0.08)',
        card: '0 6px 18px -4px rgba(2, 16, 36, 0.14)',
        elevated: '0 12px 28px -6px rgba(2, 16, 36, 0.22)',
      },
    },
  },
  plugins: [],
};
