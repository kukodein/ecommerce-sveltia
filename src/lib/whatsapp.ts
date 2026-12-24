import { formatRupiah } from "./format";
import { formatVariantForWhatsApp } from "./variants";

/**
 * Helper WhatsApp sesuai PRD.md §6.5:
 * - Normalisasi nomor: `0812...` → `62812...`, hapus `+`, spasi, tanda hubung.
 * - Format pesan pesanan sesuai template PRD.md §6.5.
 * - Pemecah pesan otomatis bila hasil encode > ~1.800 karakter.
 */

export const MAX_ENCODED_WA_LENGTH = 1800;

export function normalizeWhatsAppNumber(raw: string): string {
  const digitsOnly = raw.replace(/[^\d]/g, "");
  if (digitsOnly.startsWith("0")) {
    return `62${digitsOnly.slice(1)}`;
  }
  if (digitsOnly.startsWith("8")) {
    return `62${digitsOnly}`;
  }
  return digitsOnly;
}

export interface WhatsAppOrderItem {
  name: string;
  variantKey: string | null;
  qty: number;
  unitPrice: number;
}

export function formatOrderItemBlock(
  index1Based: number,
  item: WhatsAppOrderItem
): string {
  const variantLabel = formatVariantForWhatsApp(item.variantKey);
  const titleWithVariant = variantLabel
    ? `${item.name} (${variantLabel})`
    : item.name;
  const subtotal = item.qty * item.unitPrice;
  return `${index1Based}. ${titleWithVariant}\n   ${item.qty} x ${formatRupiah(
    item.unitPrice
  )} = ${formatRupiah(subtotal)}`;
}

export function buildSingleWhatsAppMessage(
  siteName: string,
  items: WhatsAppOrderItem[],
  partInfo?: { part: number; totalParts: number; grandTotal: number }
): string {
  const header = partInfo
    ? `Halo ${siteName}, saya ingin memesan (Bagian ${partInfo.part}/${partInfo.totalParts}):`
    : `Halo ${siteName}, saya ingin memesan:`;

  const lines = items.map((item, idx) => formatOrderItemBlock(idx + 1, item));

  const partTotal = items.reduce(
    (sum, item) => sum + item.qty * item.unitPrice,
    0
  );

  const totalLine = partInfo
    ? `Subtotal Bagian ${partInfo.part}: ${formatRupiah(
        partTotal
      )}\nTotal Keseluruhan Pesanan: ${formatRupiah(partInfo.grandTotal)}`
    : `Total: ${formatRupiah(partTotal)}`;

  const footer =
    "Mohon info ketersediaan dan total dengan ongkir. Terima kasih.";

  return `${header}\n\n${lines.join("\n")}\n\n${totalLine}\n\n${footer}`;
}

export function buildWhatsAppUrl(phoneNumber: string, message: string): string {
  const normalizedPhone = normalizeWhatsAppNumber(phoneNumber);
  const encodedText = encodeURIComponent(message);
  return `https://wa.me/${normalizedPhone}?text=${encodedText}`;
}

export interface WhatsAppCheckoutPlan {
  isMultipart: boolean;
  messages: {
    partNumber: number;
    totalParts: number;
    text: string;
    url: string;
  }[];
}

export function createWhatsAppCheckoutPlan(
  phoneNumber: string,
  siteName: string,
  items: WhatsAppOrderItem[],
  maxEncodedLength: number = MAX_ENCODED_WA_LENGTH
): WhatsAppCheckoutPlan {
  if (items.length === 0) {
    return { isMultipart: false, messages: [] };
  }

  const singleMessage = buildSingleWhatsAppMessage(siteName, items);
  const singleEncoded = encodeURIComponent(singleMessage);

  if (singleEncoded.length <= maxEncodedLength || items.length === 1) {
    return {
      isMultipart: false,
      messages: [
        {
          partNumber: 1,
          totalParts: 1,
          text: singleMessage,
          url: buildWhatsAppUrl(phoneNumber, singleMessage),
        },
      ],
    };
  }

  // Pecah item menjadi beberapa bagian agar setiap bagian <= maxEncodedLength
  const grandTotal = items.reduce(
    (sum, item) => sum + item.qty * item.unitPrice,
    0
  );

  const chunks: WhatsAppOrderItem[][] = [];
  let currentChunk: WhatsAppOrderItem[] = [];

  for (const item of items) {
    const candidateChunk = [...currentChunk, item];
    const candidateText = buildSingleWhatsAppMessage(siteName, candidateChunk, {
      part: 1,
      totalParts: 9,
      grandTotal,
    });

    if (
      encodeURIComponent(candidateText).length > maxEncodedLength &&
      currentChunk.length > 0
    ) {
      chunks.push(currentChunk);
      currentChunk = [item];
    } else {
      currentChunk = candidateChunk;
    }
  }

  if (currentChunk.length > 0) {
    chunks.push(currentChunk);
  }

  const totalParts = chunks.length;
  const messages = chunks.map((chunk, idx) => {
    const partNumber = idx + 1;
    const text = buildSingleWhatsAppMessage(siteName, chunk, {
      part: partNumber,
      totalParts,
      grandTotal,
    });
    return {
      partNumber,
      totalParts,
      text,
      url: buildWhatsAppUrl(phoneNumber, text),
    };
  });

  return {
    isMultipart: totalParts > 1,
    messages,
  };
}
