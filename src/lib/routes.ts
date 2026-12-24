/**
 * Pusat definisi route sesuai PRD.md §5.
 */
export const ROUTES = {
  home: "/",
  products: "/produk",
  productDetail: (slug: string) => `/produk/${slug}`,
  productCategoryFilter: (categorySlug: string) =>
    `/produk?kategori=${encodeURIComponent(categorySlug)}`,
  page: (slug: string) => `/page/${slug}`,
  cart: "/keranjang",
  productsJson: "/products.json",
} as const;
