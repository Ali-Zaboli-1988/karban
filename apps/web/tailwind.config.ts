import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: "#12355B",
        "brand-light": "#1E5A99",
        accent: "#F59E0B",
        success: "#2DD4BF",
      },
    },
  },
  plugins: [],
};
export default config;