import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#161513",
        paper: "#faf7f2",
        brass: "#b98a3d",
      },
    },
  },
  plugins: [],
};

export default config;
