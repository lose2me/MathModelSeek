/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      borderRadius: {
        xl: "1.5rem",
        "2xl": "2rem"
      },
      colors: {
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: "hsl(var(--card))",
        muted: "hsl(var(--muted))",
        border: "hsl(var(--border))",
        primary: "hsl(var(--primary))",
        accent: "hsl(var(--accent))",
        success: "hsl(var(--success))",
        warning: "hsl(var(--warning))",
        danger: "hsl(var(--danger))"
      },
      boxShadow: {
        panel: "0 24px 80px rgba(18, 38, 47, 0.12)"
      },
      fontFamily: {
        sans: ["\"PingFang SC\"", "\"Microsoft YaHei\"", "\"Noto Sans SC\"", "sans-serif"]
      },
      keyframes: {
        shimmer: {
          "0%": { transform: "translateX(-150%) skewX(-16deg)" },
          "100%": { transform: "translateX(250%) skewX(-16deg)" }
        },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-6px)" }
        },
        pulseLine: {
          "0%, 100%": { opacity: "0.28" },
          "50%": { opacity: "0.72" }
        }
      },
      animation: {
        shimmer: "shimmer 2.8s infinite",
        float: "float 5s ease-in-out infinite",
        pulseLine: "pulseLine 3s ease-in-out infinite"
      }
    }
  },
  plugins: []
}
