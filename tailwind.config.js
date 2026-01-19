
/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: 'class', 
  theme: {
    extend: {
      colors: {
        primary: '#1890ff',
        
        bgLight: '#f3f4f6', 
        bgDark: '#0b1120',
        
        cardLight: '#ffffff',
        cardDark: '#1f1f1f',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      }
    },
  },
  plugins: [],
}