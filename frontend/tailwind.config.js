/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        blood: {
          50: '#FEF2F2',
          100: '#FEE2E2',
          200: '#FECACA',
          300: '#FCA5A5',
          400: '#F87171',
          500: '#EF4444',
          600: '#DC2626',
          700: '#C62828',
          800: '#991B1B',
          900: '#7F1D1D',
          950: '#450A0A',
        },
        charcoal: {
          800: '#262626',
          900: '#171717',
          950: '#0D0E14',
        },
        success: '#16A34A',
        surface: '#F8FAFC',
      },
      fontFamily: {
        sans: ['Inter', 'Manrope', 'system-ui', 'sans-serif'],
        serif: ['Instrument Serif', 'Georgia', 'serif'],
      },
      borderRadius: {
        card: '16px',
      },
      boxShadow: {
        card: '0 4px 24px -4px rgba(15, 23, 42, 0.08)',
        'blood-glow': '0 0 32px rgba(198, 40, 40, 0.35)',
      },
    },
  },
  plugins: [],
};
