import type { Config } from "tailwindcss";
import plugin from "tailwindcss/plugin";

export default {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      screens: {
        xsm: "500px",
        sm: "600px",
        md: "690px",
        lg: "988px",
        xl: "1078px",
        xxl: "1265px",
      },
      // The only text sizes of the board pages.
      fontSize: {
        micro: ["11px", "13px"],
        meta: ["13px", "16px"],
        body: ["15px", "20px"],
        read: ["17px", "24px"],
        title: ["20px", "24px"],
        name: ["31px", "36px"],
      },
      colors: {
        textGray: "#71767b",
        textGrayLight: "#e7e9ea",
        borderGray: "#2f3336",
        inputGray: "#202327",
        iconBlue: "#1d9bf0",
        iconGreen: "#00ba7c",
        iconPink: "#f91880",
      },
    },
  },
  plugins: [
    // wide: from 1265 px, and not on Messages. The menu shows its text then.
    plugin(({ addVariant }) => addVariant("wide", '@media (min-width: 1265px) { [data-nav="wide"] & }')),
  ],
} satisfies Config;
