/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'Noto Sans Khmer', 'system-ui', 'sans-serif'],
      },
      colors: {
        formBg: '#FCE7E7',
        submitRed: '#FF0000',
        adminBg: '#120D1D',
        adminCard: '#1C152B',
        adminBorder: '#2E2346',
        adminAccent: '#8B5CF6',
      },
    },
  },
  plugins: [],
};
