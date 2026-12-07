/** @type {import('tailwindcss').Config} */
// Same theme as the original Tailwind CDN config in the HTML file.
// public/legacy is scanned too, because the legacy runtime builds HTML strings
// that use Tailwind classes.
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}', './public/legacy/**/*.js'],
  theme: {
    extend: {
      colors: {
        gold: {
          50: '#FBF8EE', 100: '#F6EFCF', 200: '#EDDC9E', 300: '#E4C76C', 400: '#DCB542',
          500: '#D4A017', 600: '#B6840F', 700: '#8E640B', 800: '#664708', 900: '#3D2A05', 950: '#1F1502',
        },
        amber: { 400: '#FBBF24', 500: '#F59E0B' },
        dark: { 800: '#18191E', 850: '#131418', 900: '#0E0F12', 950: '#08080A' },
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'sans-serif'],
        brand: ['Cinzel', 'serif'],
      },
    },
  },
  plugins: [],
};
