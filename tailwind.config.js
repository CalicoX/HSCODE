/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./*.html",
    "./src/**/*.{js,jsx}",
  ],
  // The site already owns its reset and design tokens. Keeping Tailwind's
  // preflight off lets shadcn utilities layer in without changing the page.
  corePlugins: {
    preflight: false,
  },
  theme: {
    container: {
      center: true,
      padding: "var(--pad)",
      screens: {
        "2xl": "1440px",
      },
    },
    extend: {
      colors: {
        brand: "var(--brand)",
        "brand-hover": "var(--brand-hover)",
        ink: "var(--ink)",
        body: "var(--body)",
        muted: "var(--muted)",
        line: "var(--line)",
        surface: "var(--surface)",
      },
      borderRadius: {
        sm: "var(--radius-sm)",
        md: "var(--radius-sm)",
        lg: "var(--radius)",
      },
      fontFamily: {
        sans: "var(--font)",
      },
    },
  },
  plugins: [],
}
