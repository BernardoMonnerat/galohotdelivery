import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  site: "https://galo-hot.vercel.app",
  trailingSlash: "always",
  integrations: [react(), sitemap({ filter: (u) => !/\/(pedido|painel)\//.test(u) })],
  vite: { plugins: [tailwindcss()] },
});
