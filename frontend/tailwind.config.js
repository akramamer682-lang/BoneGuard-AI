/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        palette: {
          dark: 'rgb(var(--palette-dark) / <alpha-value>)',
          navy: 'rgb(var(--palette-navy) / <alpha-value>)',
          steel: 'rgb(var(--palette-steel) / <alpha-value>)',
          sky: 'rgb(var(--palette-sky) / <alpha-value>)',
          ice: 'rgb(var(--palette-ice) / <alpha-value>)',
          canvas: 'rgb(var(--palette-canvas) / <alpha-value>)',
          mint: 'rgb(var(--palette-mint) / <alpha-value>)',
        },
      },
      fontFamily: {
        heading: ['"Bitter"', 'Georgia', 'serif'],
        sans: ['"Raleway"', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['"Bitter"', 'Georgia', 'serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      boxShadow: {
        subtle: '0 1px 3px 0 rgb(var(--palette-dark) / 0.08)',
        card: '0 6px 18px -4px rgb(var(--palette-dark) / 0.14)',
        elevated: '0 12px 28px -6px rgb(var(--palette-dark) / 0.22)',
      },
    },
  },
  plugins: [],
};
