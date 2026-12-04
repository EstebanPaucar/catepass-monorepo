/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        catepass: {
          orange: '#F08427', // Cruz del logo
          teal: '#2B8C96',   // Texto, oveja y círculo
          magenta: '#B52378' // Detalle de la flama
        }
      }
    },
  },
  plugins: [],
}