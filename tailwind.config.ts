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
        sidebar: {
          DEFAULT: "#141A29",
          hover: "#1E273D",
          active: "#25304B",
          border: "#232C42",
        },
        canvas: "#F8FAFC",
        surface: {
          DEFAULT: "#FFFFFF",
          border: "#E2E8F0",
          muted: "#F1F5F9",
        },
        brand: {
          primary: "#2563EB",
          "primary-hover": "#1D4ED8",
          "primary-soft": "#EFF6FF",
          secondary: "#D97706",
          "secondary-hover": "#B45309",
          "secondary-soft": "#FFFBEB",
        },
        status: {
          success: "#059669",
          "success-soft": "#ECFDF5",
          warning: "#EA580C",
          "warning-soft": "#FFF7ED",
          danger: "#DC2626",
          "danger-soft": "#FEF2F2",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "Inter", "system-ui", "sans-serif"],
        mono: [
          "var(--font-jetbrains-mono)",
          "JetBrains Mono",
          "ui-monospace",
          "monospace",
        ],
      },
      keyframes: {
        enter: {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
      },
      animation: {
        enter: "enter 0.28s cubic-bezier(0.16, 1, 0.3, 1) forwards",
        "fade-in": "fade-in 0.2s ease-out forwards",
      },
      boxShadow: {
        card: "0 1px 2px 0 rgba(15, 23, 42, 0.04)",
        "card-hover": "0 4px 12px -2px rgba(15, 23, 42, 0.08)",
      },
    },
  },
  plugins: [],
};

export default config;
