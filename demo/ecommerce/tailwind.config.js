/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: '#09090e',
        surface: '#111118',
        card: '#161622',
        border: '#1f1f2e'
      }
    },
  },
  plugins: [],
}
