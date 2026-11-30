/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        drive: {
          night: '#080D12',
          accent: '#67D7F5',
          success: '#55D6A0',
          warning: '#FFC65C',
          danger: '#FF6B6B',
        },
      },
    },
  },
  plugins: [],
};
