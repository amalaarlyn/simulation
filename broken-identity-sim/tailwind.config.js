/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        fintech: {
          50:  '#eaf2ff',
          100: '#cfe0ff',
          500: '#1f6feb',
          600: '#155bb5',
          700: '#0b3d91',
          900: '#04255a',
        },
        matrix: {
          green: '#00ff9c',
          red:   '#ff2a55',
          bg:    '#020617',
        },
      },
      fontFamily: {
        mono: ['"JetBrains Mono"', '"Fira Code"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
};
