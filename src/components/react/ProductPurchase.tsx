import * as React from "react";
import { ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { QuantityStepper } from "./QuantityStepper";
import { addToCart } from "@/lib/cart";
import { formatPriceRange, formatRupiah } from "@/lib/format";
import { ROUTES } from "@/lib/routes";
import {
  buildVariantKey,
  findMatchingVariant,
  getProductPriceBounds,
  isOptionAvailable,
  type ProductAttribute,
  type ProductVariant,
} from "@/lib/variants";

export interface ResolvedProductVariant extends ProductVariant {
  imageSrc?: string;
}

interface ProductPurchaseProps {
  productSlug: string;
  productName: string;
  basePrice?: number;
  attributes?: ProductAttribute[];
  variants?: ResolvedProductVariant[];
}

export function ProductPurchase({
  productSlug,
  productName,
  basePrice,
  attributes = [],
  variants = [],
}: ProductPurchaseProps) {
  const hasVariants = attributes.length > 0 && variants.length > 0;
  const [selectedOptions, setSelectedOptions] = React.useState<
    Record<string, string>
  >({});
  const [qty, setQty] = React.useState(1);

  const { minPrice, maxPrice } = React.useMemo(
    () => getProductPriceBounds({ price: basePrice, variants }),
    [basePrice, variants]
  );

  const missingAttributes = React.useMemo(() => {
    if (!hasVariants) return [];
    return attributes
      .filter((attr) => !selectedOptions[attr.name])
      .map((attr) => attr.name);
  }, [hasVariants, attributes, selectedOptions]);

  const allAttributesSelected = hasVariants
    ? missingAttributes.length === 0
    : true;

  const matchedVariant = React.useMemo(() => {
    if (!hasVariants || !allAttributesSelected) return null;
    return findMatchingVariant(variants, attributes, selectedOptions);
  }, [hasVariants, allAttributesSelected, variants, attributes, selectedOptions]);

  // Sinkronkan gambar variasi ke ProductGallery saat variasi dipilih
  React.useEffect(() => {
    if (matchedVariant?.imageSrc) {
      window.dispatchEvent(
        new CustomEvent("product:variant-image", {
          detail: { imageSrc: matchedVariant.imageSrc },
        })
      );
    }
  }, [matchedVariant]);

  const displayPrice = React.useMemo(() => {
    if (!hasVariants) {
      return formatRupiah(basePrice ?? 0);
    }
    if (matchedVariant) {
      return formatRupiah(matchedVariant.price);
    }
    return formatPriceRange(minPrice, maxPrice);
  }, [hasVariants, basePrice, matchedVariant, minPrice, maxPrice]);

  const canAddToCart = hasVariants ? Boolean(matchedVariant) : true;

  const handleSelectOption = (attrName: string, nextValue: string) => {
    setSelectedOptions((prev) => {
      if (!nextValue) {
        const copy = { ...prev };
        delete copy[attrName];
        return copy;
      }
      return { ...prev, [attrName]: nextValue };
    });
  };

  const handleAddToCart = () => {
    if (!canAddToCart) return;

    const variantKey = hasVariants
      ? buildVariantKey(attributes, selectedOptions)
      : null;

    const unitPrice = hasVariants
      ? matchedVariant!.price
      : (basePrice ?? 0);

    addToCart({
      productSlug,
      variantKey,
      qty,
      currentPrice: unitPrice,
    });

    toast.success("Ditambahkan ke keranjang", {
      description: `${qty}× ${productName}`,
      action: {
        label: "Lihat keranjang",
        onClick: () => {
          window.location.href = ROUTES.cart;
        },
      },
    });
  };

  const helperSelectText =
    hasVariants && missingAttributes.length > 0
      ? `Pilih ${missingAttributes.join(" dan ")}`
      : null;

  return (
    <div className="flex flex-col gap-6">
      {/* Harga Dinamis */}
      <div className="border-b border-border pb-5">
        <p
          aria-live="polite"
          className="text-lg md:text-2xl font-semibold text-foreground tabular-nums"
        >
          {displayPrice}
        </p>
      </div>

      {/* Pemilih Variasi (ToggleGroup per atribut) */}
      {hasVariants && (
        <div className="flex flex-col gap-5">
          {attributes.map((attr) => {
            const currentVal = selectedOptions[attr.name] ?? "";
            return (
              <div key={attr.name} className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-foreground">
                    {attr.name}
                  </span>
                  <span className="text-muted-foreground">
                    {currentVal || "Belum dipilih"}
                  </span>
                </div>

                <ToggleGroup
                  type="single"
                  role="radiogroup"
                  aria-label={`Pilih ${attr.name}`}
                  value={currentVal}
                  onValueChange={(val) => handleSelectOption(attr.name, val)}
                >
                  {attr.values.map((val) => {
                    const available = isOptionAvailable(
                      variants,
                      attributes,
                      selectedOptions,
                      attr.name,
                      val
                    );
                    const isChecked = currentVal === val;
                    return (
                      <ToggleGroupItem
                        key={val}
                        value={val}
                        role="radio"
                        aria-checked={isChecked}
                        unavailable={!available}
                      >
                        {val}
                      </ToggleGroupItem>
                    );
                  })}
                </ToggleGroup>
              </div>
            );
          })}
        </div>
      )}

      {/* Kuantitas */}
      <div className="flex flex-col gap-2.5">
        <label
          htmlFor="product-qty-input"
          className="text-sm font-medium text-foreground"
        >
          Jumlah
        </label>
        <div>
          <QuantityStepper
            id="product-qty-input"
            value={qty}
            onChange={setQty}
            min={1}
            max={99}
          />
        </div>
      </div>

      {/* Tombol Aksi Utama (Desktop & Inline) */}
      <div className="flex flex-col gap-2.5 pt-1">
        {helperSelectText && (
          <p className="text-xs font-medium text-muted-foreground">
            {helperSelectText}
          </p>
        )}

        <Button
          type="button"
          variant="brand"
          size="lg"
          disabled={!canAddToCart}
          onClick={handleAddToCart}
          className="w-full"
        >
          <ShoppingCart className="h-5 w-5" aria-hidden="true" />
          <span>Tambah ke Keranjang</span>
        </Button>

        <p className="text-xs text-muted-foreground">
          Ketersediaan dikonfirmasi via WhatsApp
        </p>
      </div>

      {/* Bar Bawah Sticky Mobile (DESIGN.md §6.4) */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 p-3 backdrop-blur-md md:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground truncate">
              {helperSelectText ?? "Harga"}
            </p>
            <p className="text-base font-semibold text-foreground tabular-nums truncate">
              {displayPrice}
            </p>
          </div>
          <Button
            type="button"
            variant="brand"
            size="default"
            disabled={!canAddToCart}
            onClick={handleAddToCart}
            className="shrink-0 px-5"
          >
            <ShoppingCart className="h-4 w-4" aria-hidden="true" />
            <span>Tambah ke Keranjang</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
