/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        "med-bg": "#0A1929",
        "med-bg2": "#0F2B46",
        "med-card": "#132F4C",
        "med-card-hover": "#1A3A5C",
        "med-cyan": "#00E5FF",
        "med-cyan-dim": "#00B8D4",
        "med-amber": "#FFB300",
        "med-red": "#FF5252",
        "med-green": "#69F0AE",
        "med-text": "#E0E6ED",
        "med-text2": "#8B9CB6",
        "med-border": "#1E3A5F",
      },
      fontFamily: {
        display: ['Rajdhani', 'Noto Sans SC', 'sans-serif'],
        body: ['Noto Sans SC', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
