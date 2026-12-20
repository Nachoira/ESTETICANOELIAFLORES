import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: { extend: { fontFamily: { sans: ["var(--font-body)", "sans-serif"], display: ["var(--font-display)", "serif"] }, boxShadow: { soft: "0 12px 32px -14px rgba(14,138,138,.35)", lift: "0 22px 44px -16px rgba(14,138,138,.45)" }, colors: { brand: { DEFAULT: "#03757D", dark: "#025B61" }, ink: "#0F2233", mint: "#E8F5F4" } } },
  plugins: [],
};
export default config;
