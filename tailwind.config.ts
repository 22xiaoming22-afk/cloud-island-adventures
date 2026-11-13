import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
    // Generated coordinate tables contain no class names. Scanning their
    // giant JSON lines can stall Tailwind's class extractor during builds.
    "!./src/modules/Room/characterIdentityFits.ts",
    "!./src/modules/Room/outfitCombatFits.ts",
  ],
  theme: { extend: {} },
  plugins: [],
};

export default config;
