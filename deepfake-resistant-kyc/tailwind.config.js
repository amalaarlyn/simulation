/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        hud: {
          bg:    '#020617',
          panel: '#060d1f',
          line:  '#1e3a8a',
          accent:'#22d3ee',
          ok:    '#22c55e',
          warn:  '#f59e0b',
          bad:   '#ef4444',
        },
      },
      fontFamily: {
        mono: ['"JetBrains Mono"', '"Fira Code"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
};
