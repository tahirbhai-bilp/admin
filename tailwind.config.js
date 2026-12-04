/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        night: {
          950: '#090b0e',
          900: '#0c0f13',
          850: '#10141a',
          800: '#141920',
          700: '#1b212b',
          600: '#242c38',
          500: '#313b4a',
        },
        mint: {
          50: '#eafff3',
          100: '#cdfde2',
          200: '#9df8c6',
          300: '#5eecaa',
          400: '#29d98b',
          500: '#10c07a',
          600: '#059a63',
          700: '#067a52',
          800: '#086043',
          900: '#0a4f39',
        },
        amber: {
          400: '#fbbf24',
          500: '#f59e0b',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 0 0 rgba(255,255,255,0.04) inset, 0 8px 30px rgba(0,0,0,0.35)',
        glow: '0 0 0 1px rgba(16,192,122,0.35), 0 0 30px rgba(16,192,122,0.12)',
      },
    },
  },
  plugins: [],
};
