import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#f5f6fa",
          100: "#e7e9f2",
          200: "#c6cce0",
          300: "#9aa4c6",
          400: "#6675a4",
          500: "#414f80",
          600: "#2f3a63",
          700: "#232c4d",
          800: "#1a2038",
          900: "#141828",
        },
        accent: {
          50: "#faf5f6",
          100: "#f3e4e7",
          200: "#e2c4cb",
          300: "#c995a0",
          400: "#a85f6e",
          500: "#800020",
          600: "#6b001b",
          700: "#560016",
          800: "#420012",
          900: "#2e000d",
        },
        maroon: {
          DEFAULT: "#800020",
          dark: "#560016",
        },
      },
      fontFamily: {
        serif: ["Georgia", "Cambria", "Times New Roman", "serif"],
      },
      boxShadow: {
        card: "0 1px 3px 0 rgb(0 0 0 / 0.08), 0 1px 2px -1px rgb(0 0 0 / 0.06)",
      },
    },
  },
  plugins: [],
};

export default config;
