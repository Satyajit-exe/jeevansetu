/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eefbf3",
          100: "#d6f5e2",
          200: "#aee9c8",
          300: "#7bd8a9",
          400: "#45c087",
          500: "#22a56d",
          600: "#158458",
          700: "#136948",
          800: "#12543b",
          900: "#104631",
        },
        care: {
          50: "#eef6ff",
          100: "#d9eaff",
          200: "#bcdcff",
          300: "#8ec5ff",
          400: "#59a5ff",
          500: "#3384fb",
          600: "#1c65ef",
          700: "#1751d0",
          800: "#1943a8",
          900: "#1a3b85",
        },
        emergency: {
          50: "#fef2f2",
          100: "#fde3e3",
          500: "#e0342c",
          600: "#c22a23",
          700: "#a1211c",
        },
      },
      fontFamily: {
        sans: ["Inter", "Noto Sans", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
