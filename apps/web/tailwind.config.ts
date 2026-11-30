import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: ["./src/**/*.{ts,tsx}", "../../packages/ui/src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        background: "#050505",
        surface: "#0B0B0B",
        card: "#0B0B0B",
        elevated: "#111111",
        border: "rgba(255,255,255,0.12)",
        primary: {
          DEFAULT: "#F4F4F4",
          foreground: "#050505",
        },
        secondary: {
          DEFAULT: "#D6D6D6",
          foreground: "#050505",
        },
        foreground: "#F4F4F4",
        muted: {
          DEFAULT: "#929292",
          foreground: "#666666",
        },
        success: "#22C55E",
        warning: "#F59E0B",
        danger: {
          DEFAULT: "#EF4444",
          foreground: "#FFFFFF",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter-tight)", "Inter", "ui-sans-serif", "system-ui", "-apple-system", "sans-serif"],
        display: ["var(--font-archivo)", "Archivo", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      borderRadius: {
        card: "14px",
        input: "9px",
      },
      spacing: {
        sidebar: "248px",
      },
      maxWidth: {
        shell: "1440px",
      },
    },
  },
  plugins: [],
};

export default config;
