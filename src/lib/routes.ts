/**
 * Pusat definisi route sesuai PRD.md §5.
 * Mendukung deployment di subpath (base URL) seperti GitHub Pages.
 */

const rawBase = import.meta.env.BASE_URL || "/";
const normalizedBase = rawBase === "/" ? "" : rawBase.replace(/\/+$/, "");

export function withBase(path: string): string {
  if (!path) return normalizedBase || "/";
  if (
    /^(https?:)?\/\//i.test(path) ||
    path.startsWith("mailto:") ||
    path.startsWith("tel:") ||
    path.startsWith("#")
  ) {
    return path;
  }
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  if (!normalizedBase) return cleanPath;
  if (cleanPath === "/") return `${normalizedBase}/`;
  if (cleanPath === normalizedBase || cleanPath.startsWith(`${normalizedBase}/`)) {
    return cleanPath;
  }
  return `${normalizedBase}${cleanPath}`;
}

export const ROUTES = {
  home: withBase("/"),
  products: withBase("/produk"),
  productDetail: (slug: string) => withBase(`/produk/${slug}`),
  productCategoryFilter: (categorySlug: string) =>
    withBase(`/produk?kategori=${encodeURIComponent(categorySlug)}`),
  page: (slug: string) => withBase(`/page/${slug}`),
  cart: withBase("/keranjang"),
  productsJson: withBase("/products.json"),
} as const;
