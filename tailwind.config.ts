import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

const config: Config = {
  darkMode: ["class"],
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    container: { center: true, padding: "1rem", screens: { "2xl": "1200px" } },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: { DEFAULT: "hsl(var(--primary))", foreground: "hsl(var(--primary-foreground))" },
        secondary: { DEFAULT: "hsl(var(--secondary))", foreground: "hsl(var(--secondary-foreground))" },
        muted: { DEFAULT: "hsl(var(--muted))", foreground: "hsl(var(--muted-foreground))" },
        accent: { DEFAULT: "hsl(var(--accent))", foreground: "hsl(var(--accent-foreground))" },
        destructive: { DEFAULT: "hsl(var(--destructive))", foreground: "hsl(var(--destructive-foreground))" },
        card: { DEFAULT: "hsl(var(--card))", foreground: "hsl(var(--card-foreground))" },
        saffron: "hsl(var(--saffron) / <alpha-value>)",
        marigold: "hsl(var(--marigold) / <alpha-value>)",
        peacock: "hsl(var(--peacock) / <alpha-value>)",
        indigo: "hsl(var(--indigo) / <alpha-value>)",
        terracotta: "hsl(var(--terracotta) / <alpha-value>)",
        rose: "hsl(var(--rose) / <alpha-value>)",
        leaf: "hsl(var(--leaf) / <alpha-value>)",
        success: "hsl(var(--success) / <alpha-value>)",
        warning: "hsl(var(--warning) / <alpha-value>)",
        info: "hsl(var(--info) / <alpha-value>)",
        cause: Object.fromEntries(
          ["blood", "food", "clothes", "education", "environment", "health", "animals", "community"].map((c) => [c, `hsl(var(--cause-${c}) / <alpha-value>)`]),
        ),
      },
      fontFamily: {
        sans: ["var(--font-sans)", "var(--font-deva)", "ui-sans-serif", "system-ui", "sans-serif"],
        heading: ["var(--font-heading)", "var(--font-deva)", "ui-serif", "Georgia", "serif"],
        deva: ["var(--font-deva)", "var(--font-sans)", "sans-serif"],
      },
      borderRadius: { xl: "calc(var(--radius) + 4px)", lg: "var(--radius)", md: "calc(var(--radius) - 2px)", sm: "calc(var(--radius) - 4px)" },
      opacity: { "12": "0.12" },
      boxShadow: { soft: "var(--shadow-soft)", lift: "var(--shadow-lift)", glow: "var(--shadow-glow)" },
      keyframes: {
        "fade-up": { from: { opacity: "0", transform: "translateY(18px)" }, to: { opacity: "1", transform: "translateY(0)" } },
        float: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-12px)" } },
        marquee: { from: { transform: "translateX(0)" }, to: { transform: "translateX(-50%)" } },
        shimmer: { from: { backgroundPosition: "0% 50%" }, to: { backgroundPosition: "200% 50%" } },
        "page-in": { from: { opacity: "0", transform: "translateY(10px)" }, to: { opacity: "1", transform: "translateY(0)" } },
        "menu-in": { from: { opacity: "0", transform: "translateY(-6px) scale(0.98)" }, to: { opacity: "1", transform: "translateY(0) scale(1)" } },
      },
      animation: {
        "fade-up": "fade-up 0.8s ease-out both",
        float: "float 7s ease-in-out infinite",
        marquee: "marquee 32s linear infinite",
        shimmer: "shimmer 6s linear infinite",
        // fill-mode "backwards" (not "both") so no transform is left behind once it finishes
        "page-in": "page-in 0.4s ease-out backwards",
        "menu-in": "menu-in 0.15s ease-out both",
      },
    },
  },
  plugins: [animate],
};

export default config;
