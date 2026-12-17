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
        unb: {
          green: "#006633",
          greenLight: "#008940",
          greenSoft: "#E6F4EC",
          blue: "#003366",
          blueLight: "#004A8F",
          blueSoft: "#E6EEF8",
          teal: "#006B68",
          gold: "#D97706",
        },
      },
      boxShadow: {
        glass: "0 8px 32px -4px rgba(0, 51, 102, 0.08)",
        card: "0 4px 20px -2px rgba(15, 23, 42, 0.06)",
        glowGreen: "0 0 24px rgba(0, 137, 64, 0.35)",
        glowBlue: "0 0 24px rgba(0, 74, 143, 0.35)",
      },
      animation: {
        "pulse-slow": "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
      },
    },
  },
  plugins: [],
};

export default config;
