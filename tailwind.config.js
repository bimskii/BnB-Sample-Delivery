/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#fff7f0',
          100: '#ffeedd',
          200: '#fed9bd',
          300: '#febd8e',
          400: '#fc9a5b',
          500: '#f58e43',
          600: '#e46f28',
          700: '#bd551f',
          800: '#96441d',
          900: '#7a3a1a',
          950: '#411a0b',
        },
      },
      fontFamily: {
        sans: ['system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px 0 rgb(0 0 0 / 0.08), 0 1px 2px -1px rgb(0 0 0 / 0.08)',
      },
    },
  },
  plugins: [],
};
