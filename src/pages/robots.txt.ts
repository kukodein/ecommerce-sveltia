import type { APIRoute } from "astro";
import { ROUTES, withBase } from "@/lib/routes";

export const GET: APIRoute = ({ site }) => {
  const origin = site?.origin ?? "https://lab.kukode.my.id";
  const sitemapUrl = new URL(withBase("/sitemap-index.xml"), origin).toString();

  const content = [
    "User-agent: *",
    "Allow: /",
    `Disallow: ${ROUTES.cart}`,
    `Disallow: ${withBase("/admin/")}`,
    "",
    `Sitemap: ${sitemapUrl}`,
    "",
  ].join("\n");

  return new Response(content, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
};
