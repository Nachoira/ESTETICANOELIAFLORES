import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: { extend: { fontFamily: { sans: ["var(--font-body)", "sans-serif"], display: ["var(--font-display)", "serif"] }, boxShadow: { soft: "0 12px 32px -14px rgb(var(--brand) / .35)", lift: "0 22px 44px -16px rgb(var(--brand) / .45)" }, colors: { brand: { DEFAULT: "rgb(var(--brand) / <alpha-value>)", dark: "rgb(var(--brand-dark) / <alpha-value>)" }, deep: "rgb(var(--deep) / <alpha-value>)", accent: { DEFAULT: "rgb(var(--accent) / <alpha-value>)", dark: "rgb(var(--accent-dark) / <alpha-value>)", light: "rgb(var(--accent-light) / <alpha-value>)" }, ink: "#0F2233", mint: { DEFAULT: "rgb(var(--mint) / <alpha-value>)", soft: "rgb(var(--mint-soft) / <alpha-value>)" } } } },
  plugins: [],
};
export default config;
