import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#1f2933",
        paper: "#f8f7f3",
        brand: {
          DEFAULT: "#315b50",
          dark: "#23443c",
          soft: "#e7efeb",
        },
        sand: "#d9c8a5",
      },
    },
  },
  plugins: [],
};

export default config;
