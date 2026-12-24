import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";

// Untuk domain utama / subdomain: set SITE_URL="https://domainanda.com" dan BASE_PATH="/"
const site = process.env.SITE_URL || "https://lab.kukode.my.id";
const base = process.env.BASE_PATH || "/ecommerce-sveltia";
const normalizedBase = base === "/" ? "" : base.replace(/\/+$/, "");

export default defineConfig({
  site,
  base,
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
            if (
              req.url === "/admin" ||
              req.url === "/admin/" ||
              (normalizedBase &&
                (req.url === `${normalizedBase}/admin` ||
                  req.url === `${normalizedBase}/admin/`))
            ) {
              req.url = `${normalizedBase}/admin/index.html`;
            }
            next();
          });
        },
      },
    ],
  },
});
