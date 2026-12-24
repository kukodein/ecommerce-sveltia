/**
 * Helper `src/lib/brand.ts` sesuai DESIGN.md §2.3:
 * 1. Hitung rasio kontras `--brand` terhadap putih (#FFFFFF) dan terhadap #0A0A0A (rumus luminansi relatif WCAG).
 * 2. `--brand-foreground` = yang kontrasnya lebih tinggi.
 * 3. Bila kontras terbaik < 4.5:1 → pakai warna default (#15803D) dan cetak peringatan di log build.
 * 4. Peringatan (non-blokir) bila `--brand` vs `--background` kedua tema < 3:1.
 */

export const DEFAULT_BRAND_COLOR = "#15803D";
export const WHITE_HEX = "#FFFFFF";
export const DARK_HEX = "#0A0A0A";

function parseHexToRgb(hex: string): [number, number, number] | null {
  const cleaned = hex.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const r = parseInt(cleaned[0] + cleaned[0], 16);
    const g = parseInt(cleaned[1] + cleaned[1], 16);
    const b = parseInt(cleaned[2] + cleaned[2], 16);
    return [r, g, b];
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    const r = parseInt(cleaned.slice(0, 2), 16);
    const g = parseInt(cleaned.slice(2, 4), 16);
    const b = parseInt(cleaned.slice(4, 6), 16);
    return [r, g, b];
  }
  return null;
}

export function getRelativeLuminance(rgb: [number, number, number]): number {
  const [r, g, b] = rgb.map((c) => {
    const sRGB = c / 255;
    return sRGB <= 0.03928 ? sRGB / 12.92 : Math.pow((sRGB + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getContrastRatio(
  rgb1: [number, number, number],
  rgb2: [number, number, number]
): number {
  const l1 = getRelativeLuminance(rgb1);
  const l2 = getRelativeLuminance(rgb2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export interface BrandTokens {
  brand: string;
  brandForeground: string;
  contrastRatio: number;
  usedFallback: boolean;
}

export function resolveBrandTokens(inputHex?: string | null): BrandTokens {
  const rawHex = inputHex?.trim() || DEFAULT_BRAND_COLOR;
  const parsed = parseHexToRgb(rawHex);

  const whiteRgb: [number, number, number] = [255, 255, 255];
  const darkRgb: [number, number, number] = [10, 10, 10]; // #0A0A0A

  if (!parsed) {
    console.warn(
      `[brand.ts] Format hex accentColor tidak valid ("${rawHex}"). Menggunakan fallback default ${DEFAULT_BRAND_COLOR}.`
    );
    return {
      brand: DEFAULT_BRAND_COLOR,
      brandForeground: WHITE_HEX,
      contrastRatio: getContrastRatio([21, 128, 61], whiteRgb),
      usedFallback: true,
    };
  }

  const contrastWithWhite = getContrastRatio(parsed, whiteRgb);
  const contrastWithDark = getContrastRatio(parsed, darkRgb);

  const bestForeground = contrastWithWhite >= contrastWithDark ? WHITE_HEX : DARK_HEX;
  const bestContrast = Math.max(contrastWithWhite, contrastWithDark);

  if (bestContrast < 4.5) {
    console.warn(
      `[brand.ts] PERINGATAN: Warna aksen "${rawHex}" memiliki kontras teks terbaik ${bestContrast.toFixed(
        2
      )}:1 (< 4.5:1 WCAG AA). Menggunakan warna default ${DEFAULT_BRAND_COLOR}.`
    );
    return {
      brand: DEFAULT_BRAND_COLOR,
      brandForeground: WHITE_HEX,
      contrastRatio: getContrastRatio([21, 128, 61], whiteRgb),
      usedFallback: true,
    };
  }

  // Cek non-blokir: kontras terhadap background kedua tema (< 3:1)
  if (contrastWithWhite < 3 && contrastWithDark < 3) {
    console.warn(
      `[brand.ts] INFO: Warna aksen "${rawHex}" memiliki kontras < 3:1 terhadap latar terang maupun gelap.`
    );
  } else if (contrastWithWhite < 3) {
    console.warn(
      `[brand.ts] INFO: Warna aksen "${rawHex}" memiliki kontras ${contrastWithWhite.toFixed(
        2
      )}:1 (< 3:1) terhadap latar terang (#FFFFFF).`
    );
  } else if (contrastWithDark < 3) {
    console.warn(
      `[brand.ts] INFO: Warna aksen "${rawHex}" memiliki kontras ${contrastWithDark.toFixed(
        2
      )}:1 (< 3:1) terhadap latar gelap (#0A0A0A).`
    );
  }

  const normalizedBrand = `#${rawHex.replace(/^#/, "").toUpperCase()}`;
  return {
    brand: normalizedBrand,
    brandForeground: bestForeground,
    contrastRatio: bestContrast,
    usedFallback: false,
  };
}
