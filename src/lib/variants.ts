export interface ProductAttribute {
  name: string;
  values: string[];
}

export interface VariantOption {
  attribute: string;
  value: string;
}

export interface ProductVariant {
  options: VariantOption[];
  price: number;
  image?: string;
}

/**
 * Buat `variantKey` sesuai urutan atribut produk (PRD.md §6.5):
 * Contoh: "Warna=Merah|Ukuran=L"
 */
export function buildVariantKey(
  attributes: ProductAttribute[],
  selected: Record<string, string>
): string | null {
  if (!attributes || attributes.length === 0) return null;
  for (const attr of attributes) {
    if (!selected[attr.name]) return null;
  }
  return attributes
    .map((attr) => `${attr.name}=${selected[attr.name]}`)
    .join("|");
}

/**
 * Buat `variantKey` dari objek `ProductVariant` sesuai urutan atribut produk.
 */
export function getVariantKeyFromVariant(
  attributes: ProductAttribute[],
  variant: ProductVariant
): string {
  const map: Record<string, string> = {};
  for (const opt of variant.options) {
    map[opt.attribute] = opt.value;
  }
  return attributes.map((attr) => `${attr.name}=${map[attr.name] ?? ""}`).join("|");
}

export function parseVariantKey(variantKey: string | null): VariantOption[] {
  if (!variantKey) return [];
  return variantKey
    .split("|")
    .map((pair) => {
      const idx = pair.indexOf("=");
      if (idx === -1) return null;
      return {
        attribute: pair.slice(0, idx),
        value: pair.slice(idx + 1),
      };
    })
    .filter((item): item is VariantOption => item !== null);
}

/**
 * Format tampilan singkat di halaman Keranjang (DESIGN.md §6.6): "Merah / L"
 */
export function formatVariantShort(variantKey: string | null): string {
  const parsed = parseVariantKey(variantKey);
  if (parsed.length === 0) return "";
  return parsed.map((p) => p.value).join(" / ");
}

/**
 * Format tampilan lengkap untuk pesan WhatsApp (PRD.md §6.5): "Warna: Merah, Ukuran: L"
 */
export function formatVariantForWhatsApp(variantKey: string | null): string {
  const parsed = parseVariantKey(variantKey);
  if (parsed.length === 0) return "";
  return parsed.map((p) => `${p.attribute}: ${p.value}`).join(", ");
}

/**
 * Cari kombinasi varian yang cocok dengan seluruh pilihan atribut.
 */
export function findMatchingVariant<T extends ProductVariant>(
  variants: T[] | undefined,
  attributes: ProductAttribute[] | undefined,
  selected: Record<string, string>
): T | null {
  if (!variants || !attributes || attributes.length === 0) return null;
  for (const attr of attributes) {
    if (!selected[attr.name]) return null;
  }
  return (
    variants.find((variant) =>
      attributes.every((attr) =>
        variant.options.some(
          (opt) => opt.attribute === attr.name && opt.value === selected[attr.name]
        )
      )
    ) ?? null
  );
}

/**
 * Cek apakah opsi `targetValue` pada atribut `targetAttribute` tersedia
 * jika dikombinasikan dengan pilihan atribut lain yang sedang aktif (PRD.md §6.4).
 */
export function isOptionAvailable(
  variants: ProductVariant[] | undefined,
  attributes: ProductAttribute[] | undefined,
  currentSelected: Record<string, string>,
  targetAttribute: string,
  targetValue: string
): boolean {
  if (!variants || variants.length === 0 || !attributes || attributes.length === 0) {
    return true;
  }

  return variants.some((variant) => {
    const hasTarget = variant.options.some(
      (opt) => opt.attribute === targetAttribute && opt.value === targetValue
    );
    if (!hasTarget) return false;

    // Pastikan cocok dengan semua atribut lain yang sudah dipilih
    for (const [selectedAttr, selectedVal] of Object.entries(currentSelected)) {
      if (selectedAttr === targetAttribute || !selectedVal) continue;
      const matchesOther = variant.options.some(
        (opt) => opt.attribute === selectedAttr && opt.value === selectedVal
      );
      if (!matchesOther) return false;
    }

    return true;
  });
}

export interface PriceBounds {
  minPrice: number;
  maxPrice: number;
  hasVariants: boolean;
}

export function getProductPriceBounds(product: {
  price?: number;
  variants?: { price: number }[];
}): PriceBounds {
  if (product.variants && product.variants.length > 0) {
    const prices = product.variants.map((v) => v.price);
    return {
      minPrice: Math.min(...prices),
      maxPrice: Math.max(...prices),
      hasVariants: true,
    };
  }
  const basePrice = product.price ?? 0;
  return {
    minPrice: basePrice,
    maxPrice: basePrice,
    hasVariants: false,
  };
}
