import * as React from "react";
import {
  AlertCircle,
  MessageCircle,
  ShoppingCart,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { QuantityStepper } from "./QuantityStepper";
import {
  clearCart,
  removeCartItem,
  updateCartItemQty,
  useCart,
  type CartStorageItem,
} from "@/lib/cart";
import { formatRupiah } from "@/lib/format";
import { ROUTES } from "@/lib/routes";
import { formatVariantShort } from "@/lib/variants";
import {
  createWhatsAppCheckoutPlan,
  type WhatsAppOrderItem,
} from "@/lib/whatsapp";
import type { ProductsJsonItem } from "@/pages/products.json";

interface CartViewProps {
  siteName: string;
  whatsappNumber: string;
}

let cachedCatalog: Map<string, ProductsJsonItem> | null = null;

interface ValidatedCartLine {
  item: CartStorageItem;
  available: boolean;
  name: string;
  image: string;
  unitPrice: number;
  subtotal: number;
  priceUpdated: boolean;
}

export function CartView({ siteName, whatsappNumber }: CartViewProps) {
  const cartItems = useCart();
  const [catalogMap, setCatalogMap] = React.useState<Map<
    string,
    ProductsJsonItem
  > | null>(cachedCatalog);
  const [loadingCatalog, setLoadingCatalog] = React.useState(
    cachedCatalog === null
  );

  React.useEffect(() => {
    if (cachedCatalog) {
      setCatalogMap(cachedCatalog);
      setLoadingCatalog(false);
      return;
    }

    let cancelled = false;
    setLoadingCatalog(true);

    fetch(ROUTES.productsJson)
      .then((res) => {
        if (!res.ok) throw new Error("Gagal memuat data produk");
        return res.json() as Promise<ProductsJsonItem[]>;
      })
      .then((data) => {
        if (cancelled) return;
        const map = new Map(data.map((p) => [p.slug, p]));
        cachedCatalog = map;
        setCatalogMap(map);
        setLoadingCatalog(false);
      })
      .catch(() => {
        if (cancelled) return;
        setCatalogMap(new Map());
        setLoadingCatalog(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const validatedLines: ValidatedCartLine[] = React.useMemo(() => {
    if (!catalogMap) return [];

    return cartItems.map((item) => {
      const product = catalogMap.get(item.productSlug);
      if (!product) {
        return {
          item,
          available: false,
          name: item.productSlug.replace(/-/g, " "),
          image: "",
          unitPrice: 0,
          subtotal: 0,
          priceUpdated: false,
        };
      }

      if (product.hasVariants) {
        if (!item.variantKey) {
          return {
            item,
            available: false,
            name: product.name,
            image: product.image,
            unitPrice: 0,
            subtotal: 0,
            priceUpdated: false,
          };
        }

        const matchedVar = product.variants.find(
          (v) => v.variantKey === item.variantKey
        );
        if (!matchedVar) {
          return {
            item,
            available: false,
            name: product.name,
            image: product.image,
            unitPrice: 0,
            subtotal: 0,
            priceUpdated: false,
          };
        }

        const priceUpdated =
          typeof item.addedPriceSnapshot === "number" &&
          item.addedPriceSnapshot !== matchedVar.price;

        return {
          item,
          available: true,
          name: product.name,
          image: matchedVar.image || product.image,
          unitPrice: matchedVar.price,
          subtotal: matchedVar.price * item.qty,
          priceUpdated,
        };
      }

      // Produk tanpa variasi
      if (item.variantKey !== null) {
        return {
          item,
          available: false,
          name: product.name,
          image: product.image,
          unitPrice: 0,
          subtotal: 0,
          priceUpdated: false,
        };
      }

      const unitPrice = product.price ?? 0;
      const priceUpdated =
        typeof item.addedPriceSnapshot === "number" &&
        item.addedPriceSnapshot !== unitPrice;

      return {
        item,
        available: true,
        name: product.name,
        image: product.image,
        unitPrice,
        subtotal: unitPrice * item.qty,
        priceUpdated,
      };
    });
  }, [cartItems, catalogMap]);

  const validLines = React.useMemo(
    () => validatedLines.filter((line) => line.available),
    [validatedLines]
  );

  const validItemCount = React.useMemo(
    () => validLines.reduce((sum, line) => sum + line.item.qty, 0),
    [validLines]
  );

  const totalAmount = React.useMemo(
    () => validLines.reduce((sum, line) => sum + line.subtotal, 0),
    [validLines]
  );

  const whatsappOrderItems: WhatsAppOrderItem[] = React.useMemo(
    () =>
      validLines.map((line) => ({
        name: line.name,
        variantKey: line.item.variantKey,
        qty: line.item.qty,
        unitPrice: line.unitPrice,
      })),
    [validLines]
  );

  const checkoutPlan = React.useMemo(
    () =>
      createWhatsAppCheckoutPlan(
        whatsappNumber,
        siteName,
        whatsappOrderItems
      ),
    [whatsappNumber, siteName, whatsappOrderItems]
  );

  if (cartItems.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-md border border-border py-20 px-4 text-center">
        <ShoppingCart
          aria-hidden="true"
          className="h-10 w-10 text-muted-foreground stroke-[1.5]"
        />
        <h2 className="mt-3 text-base font-semibold text-foreground">
          Keranjang kosong
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Belum ada produk yang ditambahkan ke keranjang belanja Anda.
        </p>
        <a
          href={ROUTES.products}
          className="mt-5 inline-flex h-10 items-center justify-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ring-offset-background"
        >
          Lihat produk
        </a>
      </div>
    );
  }

  if (loadingCatalog) {
    return (
      <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
        <div className="md:col-span-8 flex flex-col gap-4">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
        <div className="md:col-span-4">
          <Skeleton className="h-56 w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="pb-28 md:pb-0">
      <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
        {/* Daftar Item Keranjang */}
        <div className="md:col-span-8">
          <ul className="divide-y divide-border rounded-md border border-border bg-card">
            {validatedLines.map((line) => {
              const { item, available, name, image, unitPrice, subtotal, priceUpdated } =
                line;
              const shortVariant = formatVariantShort(item.variantKey);
              const key = `${item.productSlug}::${item.variantKey ?? "base"}`;
              const initials = name
                .split(/\s+/)
                .slice(0, 2)
                .map((w) => w[0]?.toUpperCase() ?? "")
                .join("");

              return (
                <li
                  key={key}
                  className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-4">
                    <a
                      href={ROUTES.productDetail(item.productSlug)}
                      className="h-20 w-20 shrink-0 overflow-hidden rounded-md border border-border bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {image ? (
                        <img
                          src={image}
                          alt={name}
                          width={80}
                          height={80}
                          loading="lazy"
                          decoding="async"
                          className={
                            available
                              ? "h-full w-full object-cover"
                              : "h-full w-full object-cover grayscale opacity-50"
                          }
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs font-semibold text-muted-foreground">
                          {initials}
                        </div>
                      )}
                    </a>

                    <div className="flex flex-col gap-1 min-w-0">
                      <a
                        href={ROUTES.productDetail(item.productSlug)}
                        className="text-sm font-semibold text-foreground hover:underline line-clamp-2"
                      >
                        {name}
                      </a>

                      {shortVariant && (
                        <p className="text-xs text-muted-foreground">
                          {shortVariant}
                        </p>
                      )}

                      {!available ? (
                        <div className="mt-1">
                          <Badge variant="secondary">Tidak tersedia</Badge>
                        </div>
                      ) : (
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-foreground tabular-nums">
                            {formatRupiah(unitPrice)}
                          </span>
                          {priceUpdated && (
                            <Badge variant="outline">Harga diperbarui</Badge>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    {available && (
                      <div className="flex flex-col items-start sm:items-end gap-1">
                        <QuantityStepper
                          value={item.qty}
                          onChange={(nextQty) =>
                            updateCartItemQty(
                              item.productSlug,
                              item.variantKey,
                              nextQty
                            )
                          }
                        />
                        <span className="text-xs font-medium text-muted-foreground tabular-nums">
                          Subtotal: {formatRupiah(subtotal)}
                        </span>
                      </div>
                    )}

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() =>
                        removeCartItem(item.productSlug, item.variantKey)
                      }
                      aria-label="Hapus dari keranjang"
                      title="Hapus dari keranjang"
                    >
                      <Trash2 className="h-4 w-4 text-muted-foreground hover:text-foreground" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Ringkasan Keranjang (Sticky di Desktop) */}
        <div className="md:col-span-4">
          <div className="sticky top-20 rounded-md border border-border bg-card p-5 flex flex-col gap-4">
            <h2 className="text-base font-semibold text-foreground">
              Ringkasan Pesanan
            </h2>

            <div className="flex flex-col gap-2 border-y border-border py-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Jumlah item</span>
                <span className="font-medium text-foreground tabular-nums">
                  {validItemCount}
                </span>
              </div>
              <div className="flex items-center justify-between text-base">
                <span className="font-semibold text-foreground">Total</span>
                <span
                  aria-live="polite"
                  className="font-semibold text-foreground tabular-nums"
                >
                  {formatRupiah(totalAmount)}
                </span>
              </div>
            </div>

            {checkoutPlan.isMultipart && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-md border border-border bg-muted p-3 text-xs text-foreground"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <div>
                  <p className="font-medium">
                    Pesanan terlalu panjang, kirim dalam beberapa bagian
                  </p>
                  <p className="mt-0.5 text-muted-foreground">
                    Silakan kirim setiap bagian pesan secara berurutan ke WhatsApp penjual.
                  </p>
                </div>
              </div>
            )}

            {validLines.length === 0 ? (
              <Button
                type="button"
                variant="brand"
                size="lg"
                disabled
                className="w-full"
              >
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
                <span>Checkout via WhatsApp</span>
              </Button>
            ) : checkoutPlan.isMultipart ? (
              <div className="flex flex-col gap-2">
                {checkoutPlan.messages.map((msg) => (
                  <Button
                    key={msg.partNumber}
                    asChild
                    variant="brand"
                    size="default"
                    className="w-full"
                  >
                    <a
                      href={msg.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      <span>
                        Kirim bagian {msg.partNumber}/{msg.totalParts}
                      </span>
                    </a>
                  </Button>
                ))}
              </div>
            ) : (
              <Button
                asChild
                variant="brand"
                size="lg"
                className="w-full"
              >
                <a
                  href={checkoutPlan.messages[0]?.url ?? "#"}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle className="h-5 w-5" aria-hidden="true" />
                  <span>Checkout via WhatsApp</span>
                </a>
              </Button>
            )}

            <p className="text-xs text-muted-foreground leading-relaxed">
              Harga &amp; ketersediaan dikonfirmasi penjual lewat WhatsApp.
            </p>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={clearCart}
              className="w-full"
            >
              Kosongkan keranjang
            </Button>
          </div>
        </div>
      </div>

      {/* Bar Bawah Sticky Mobile (DESIGN.md §6.6) */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 p-3 backdrop-blur-md md:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">
              Total ({validItemCount} item)
            </p>
            <p className="text-base font-semibold text-foreground tabular-nums truncate">
              {formatRupiah(totalAmount)}
            </p>
          </div>

          {validLines.length === 0 ? (
            <Button type="button" variant="brand" disabled className="shrink-0">
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>Checkout via WA</span>
            </Button>
          ) : checkoutPlan.isMultipart ? (
            <Button
              asChild
              variant="brand"
              className="shrink-0"
            >
              <a
                href={checkoutPlan.messages[0]?.url ?? "#"}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>
                  Kirim bagian 1/{checkoutPlan.messages.length}
                </span>
              </a>
            </Button>
          ) : (
            <Button
              asChild
              variant="brand"
              className="shrink-0"
            >
              <a
                href={checkoutPlan.messages[0]?.url ?? "#"}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>Checkout via WA</span>
              </a>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
