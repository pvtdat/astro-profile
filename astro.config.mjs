import { defineConfig } from "astro/config";
import vercel from "@astrojs/vercel";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  // Preserve the existing whitespace between inline elements after Astro 7.
  compressHTML: true,
  output: "server",
  adapter: vercel(),
  site: process.env.PUBLIC_SITE_URL ?? "http://localhost:4321",
  vite: {
    plugins: [tailwindcss()],
  },
});
