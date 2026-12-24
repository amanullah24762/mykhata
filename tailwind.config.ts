import type { Config } from "tailwindcss";
const config: Config = { darkMode: ["class"], content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"], theme: { extend: { colors: { ink: "#17211b", sage: "#1f8f5f", mist: "#f5f7f5" }, boxShadow: { soft: "0 12px 40px rgba(25, 50, 35, .07)" } } }, plugins: [] };
export default config;
