import { useSyncExternalStore } from "react";

/**
 * Store keranjang berbasis `useSyncExternalStore` + `localStorage['cart-v1']` (PRD.md §3 & §6.5).
 * Harga TIDAK disimpan di keranjang.
 * Hanya menyimpan `{ productSlug, variantKey | null, qty }`.
 * Namun untuk mendeteksi "Harga diperbarui" (§6.5: "Harga berubah sejak ditambahkan → tampilkan harga terbaru + label 'Harga diperbarui'"),
 * kita simpan `snapshotUnitPrice` opsional sebagai pembanding perubahan harga saja, sementara perhitungan subtotal & total
 * 100% selalu memakai harga dari `/products.json`.
 */

export const CART_STORAGE_KEY = "cart-v1";

export interface CartStorageItem {
  productSlug: string;
  variantKey: string | null;
  qty: number;
  /** Digunakan semata-mata untuk deteksi badge "Harga diperbarui" saat `/products.json` berubah */
  addedPriceSnapshot?: number;
}

type Listener = () => void;

const listeners = new Set<Listener>();
let cachedRaw: string | null = null;
let cachedItems: CartStorageItem[] = [];

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function parseCart(raw: string | null): CartStorageItem[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is CartStorageItem =>
          item &&
          typeof item.productSlug === "string" &&
          (item.variantKey === null || typeof item.variantKey === "string") &&
          typeof item.qty === "number" &&
          item.qty > 0
      )
      .map((item) => ({
        productSlug: item.productSlug,
        variantKey: item.variantKey ?? null,
        qty: Math.min(99, Math.max(1, Math.floor(item.qty))),
        ...(typeof item.addedPriceSnapshot === "number"
          ? { addedPriceSnapshot: item.addedPriceSnapshot }
          : {}),
      }));
  } catch {
    return [];
  }
}

export function getCartSnapshot(): CartStorageItem[] {
  if (!isBrowser()) return cachedItems;
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      cachedItems = parseCart(raw);
    }
  } catch {
    // Ignore storage access errors
  }
  return cachedItems;
}

const SERVER_SNAPSHOT: CartStorageItem[] = [];

export function getServerCartSnapshot(): CartStorageItem[] {
  return SERVER_SNAPSHOT;
}

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function saveCart(items: CartStorageItem[]) {
  if (!isBrowser()) return;
  try {
    const raw = JSON.stringify(items);
    cachedRaw = raw;
    cachedItems = items;
    window.localStorage.setItem(CART_STORAGE_KEY, raw);
  } catch {
    // Ignore storage quota errors
  }
  emitChange();
}

export function subscribeCart(listener: Listener): () => void {
  listeners.add(listener);

  const handleStorage = (event: StorageEvent) => {
    if (event.key === CART_STORAGE_KEY || event.key === null) {
      cachedRaw = null;
      getCartSnapshot();
      emitChange();
    }
  };

  if (isBrowser()) {
    window.addEventListener("storage", handleStorage);
  }

  return () => {
    listeners.delete(listener);
    if (isBrowser()) {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

export function addToCart(params: {
  productSlug: string;
  variantKey: string | null;
  qty: number;
  currentPrice?: number;
}) {
  const current = [...getCartSnapshot()];
  const normalizedVariant = params.variantKey ?? null;
  const idx = current.findIndex(
    (item) =>
      item.productSlug === params.productSlug &&
      item.variantKey === normalizedVariant
  );

  if (idx >= 0) {
    const nextQty = Math.min(99, current[idx].qty + params.qty);
    current[idx] = {
      ...current[idx],
      qty: nextQty,
      ...(typeof params.currentPrice === "number"
        ? { addedPriceSnapshot: params.currentPrice }
        : {}),
    };
  } else {
    current.push({
      productSlug: params.productSlug,
      variantKey: normalizedVariant,
      qty: Math.min(99, Math.max(1, Math.floor(params.qty))),
      ...(typeof params.currentPrice === "number"
        ? { addedPriceSnapshot: params.currentPrice }
        : {}),
    });
  }

  saveCart(current);
}

export function updateCartItemQty(
  productSlug: string,
  variantKey: string | null,
  qty: number
) {
  const normalizedVariant = variantKey ?? null;
  const current = [...getCartSnapshot()];
  if (qty <= 0) {
    removeCartItem(productSlug, normalizedVariant);
    return;
  }
  const clamped = Math.min(99, Math.max(1, Math.floor(qty)));
  const next = current.map((item) =>
    item.productSlug === productSlug && item.variantKey === normalizedVariant
      ? { ...item, qty: clamped }
      : item
  );
  saveCart(next);
}

export function removeCartItem(
  productSlug: string,
  variantKey: string | null
) {
  const normalizedVariant = variantKey ?? null;
  const current = getCartSnapshot();
  const next = current.filter(
    (item) =>
      !(
        item.productSlug === productSlug &&
        item.variantKey === normalizedVariant
      )
  );
  saveCart(next);
}

export function clearCart() {
  saveCart([]);
}

export function useCart(): CartStorageItem[] {
  return useSyncExternalStore(
    subscribeCart,
    getCartSnapshot,
    getServerCartSnapshot
  );
}

export function useCartTotalQty(): number {
  const items = useCart();
  return items.reduce((sum, item) => sum + item.qty, 0);
}
