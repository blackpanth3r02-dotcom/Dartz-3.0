import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        base: {
          950: "#020a09",
          900: "#03110f",
          850: "#051815",
          800: "#08201c",
          700: "#0d2b25",
        },
        accent: {
          DEFAULT: "#2dd4bf",
          bright: "#5eead4",
          dim: "#0f766e",
        },
        line: "rgba(45, 212, 191, 0.25)",
        good: "#2dd4bf",
        warn: "#e0b040",
        bad: "#e0625b",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "monospace"],
      },
      boxShadow: {
        hud: "0 0 16px rgba(45, 212, 191, 0.12) inset",
        glow: "0 0 10px rgba(45, 212, 191, 0.35)",
      },
    },
  },
  plugins: [],
};

export default config;
