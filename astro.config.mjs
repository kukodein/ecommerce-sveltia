import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  site: "https://toko-minimalis.netlify.app",
  output: "static",
  integrations: [
    react(),
    sitemap({
      filter: (page) => !page.includes("/keranjang") && !page.includes("/admin"),
    }),
  ],
  vite: {
    plugins: [
      tailwindcss(),
      {
        name: "sveltia-admin-redirect",
        configureServer(server) {
          server.middlewares.use((req, _res, next) => {
            if (req.url === "/admin" || req.url === "/admin/") {
              req.url = "/admin/index.html";
            }
            next();
          });
        },
      },
    ],
  },
});
