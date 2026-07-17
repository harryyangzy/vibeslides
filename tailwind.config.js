/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        workspace: "#deded9",
        slide: "#f6f6f2",
        surface: "#e9e9e4",
        ink: "#171715",
        muted: "#74746e",
        line: "#cecec7",
        accent: "#2848d8",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        serif: ["'Instrument Serif'", "Georgia", "serif"],
        mono: ["'Geist Mono'", "ui-monospace", "monospace"],
      },
      borderRadius: {
        sm: "8px",
        md: "16px",
        lg: "28px",
      },
    },
  },
  plugins: [],
};
