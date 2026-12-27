/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        maroon: {
          50: '#FDF2F3',
          100: '#FBE4E6',
          200: '#F6CDD1',
          300: '#EEA6AE',
          400: '#DC6C79',
          500: '#C23847',
          600: '#A42030',
          700: '#800000',
          800: '#6B0D14',
          900: '#52080E',
          950: '#350408',
        },
        gold: {
          50: '#FDFBF0',
          100: '#FAF5DA',
          200: '#F5EAB4',
          300: '#EDDC84',
          400: '#E2CA52',
          500: '#D4AF37',
          600: '#B8860B',
          700: '#946507',
          800: '#7A500C',
          900: '#67410F',
          950: '#3C2304',
        },
        sand: {
          50: '#FCFBF7',
          100: '#F8F6ED',
          200: '#F0EBDA',
          300: '#E4DBC1',
          400: '#D4C49F',
        }
      },
      fontFamily: {
        sans: ['"Mukta"', '"Noto Sans Kannada"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        serif: ['"Marcellus"', '"Noto Serif Kannada"', 'Georgia', 'serif'],
        kannada: ['"Noto Sans Kannada"', '"Mukta"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'gold-glow': '0 0 25px -5px rgba(212, 175, 55, 0.35)',
        'maroon-glow': '0 0 30px -5px rgba(107, 13, 20, 0.45)',
        'temple': '0 10px 25px -5px rgba(0, 0, 0, 0.4), 0 0 15px rgba(212, 175, 55, 0.3)',
        'soft': '0 2px 10px rgba(0, 0, 0, 0.15)',
        'pvc-card': '0 20px 40px -15px rgba(0, 0, 0, 0.35), 0 0 0 1px rgba(212, 175, 55, 0.25)',
      }
    },
  },
  plugins: [],
}
