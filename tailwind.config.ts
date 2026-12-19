import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        forest: "#153e32",
        cream: "#faf7f0",
        berry: "#9e3b40",
        gold: "#d5a85b",
      },
    },
  },
  plugins: [],
};

export default config;
