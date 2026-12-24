/**
 * Format angka ke mata uang Rupiah sesuai DESIGN.md §3:
 * - Format: "Rp 100.000" (spasi setelah "Rp")
 * - Rentang harga: "Rp 100.000 – Rp 150.000" (en dash dengan spasi di kedua sisi)
 */

const idNumberFormatter = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 0,
});

export function formatRupiah(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `Rp ${idNumberFormatter.format(safeAmount)}`;
}

export function formatPriceRange(minPrice: number, maxPrice: number): string {
  if (minPrice === maxPrice) {
    return formatRupiah(minPrice);
  }
  return `${formatRupiah(minPrice)} – ${formatRupiah(maxPrice)}`;
}

export function formatDateId(dateInput: Date | string): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}
