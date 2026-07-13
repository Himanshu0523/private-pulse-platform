/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  // tailwind.config.js
theme: {
  extend: {
    colors: {
      background: 'var(--bg)',
      surface: 'var(--surface)',
      surface2: 'var(--surface2)',
      text: 'var(--text)',
      muted: 'var(--text-muted)',
      border: 'var(--border)',
      primary: 'var(--primary)',
      primaryHover: 'var(--primaryHover)',
      glass: 'var(--glass)',
    }
  }
},
  plugins: [],
};
