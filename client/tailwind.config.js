/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f2fbf5',
          100: '#dff7e6',
          200: '#b7edc9',
          300: '#82dea3',
          400: '#45c876',
          500: '#1fae57',
          600: '#158a44',
          700: '#136d38',
          800: '#12572f',
          900: '#0f4728',
          950: '#062815',
        },
        ink: {
          50: '#f6f7f7',
          100: '#e2e4e5',
          200: '#c5c9cb',
          300: '#a2a8ab',
          400: '#7c8286',
          500: '#61676b',
          600: '#4c5155',
          700: '#3c4043',
          800: '#26282a',
          900: '#151617',
          950: '#0a0a0b',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
