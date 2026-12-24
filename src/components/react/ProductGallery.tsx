import * as React from "react";
import { cn } from "@/lib/utils";

export interface GalleryImageItem {
  src: string;
  width: number;
  height: number;
  alt: string;
}

interface ProductGalleryProps {
  productName: string;
  images: GalleryImageItem[];
}

export function ProductGallery({ productName, images }: ProductGalleryProps) {
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [isFading, setIsFading] = React.useState(false);
  const touchStartXRef = React.useRef<number | null>(null);
  const thumbRefs = React.useRef<(HTMLButtonElement | null)[]>([]);

  const switchToIndex = React.useCallback(
    (nextIdx: number) => {
      if (nextIdx === activeIndex || nextIdx < 0 || nextIdx >= images.length) {
        return;
      }
      setIsFading(true);
      window.setTimeout(() => {
        setActiveIndex(nextIdx);
        setIsFading(false);
      }, 75);
    },
    [activeIndex, images.length]
  );

  // Dengarkan event perubahan gambar ketika variasi dipilih di ProductPurchase
  React.useEffect(() => {
    const handleVariantImage = (event: Event) => {
      const customEvent = event as CustomEvent<{ imageSrc?: string }>;
      const targetSrc = customEvent.detail?.imageSrc;
      if (!targetSrc) return;
      const foundIdx = images.findIndex((img) => img.src === targetSrc);
      if (foundIdx >= 0) {
        switchToIndex(foundIdx);
      }
    };

    window.addEventListener("product:variant-image", handleVariantImage);
    return () => {
      window.removeEventListener("product:variant-image", handleVariantImage);
    };
  }, [images, switchToIndex]);

  const handleThumbKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    idx: number
  ) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      const next = (idx + 1) % images.length;
      switchToIndex(next);
      thumbRefs.current[next]?.focus();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      const prev = (idx - 1 + images.length) % images.length;
      switchToIndex(prev);
      thumbRefs.current[prev]?.focus();
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartXRef.current === null || images.length <= 1) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const deltaX = endX - touchStartXRef.current;
    touchStartXRef.current = null;

    if (Math.abs(deltaX) > 40) {
      if (deltaX < 0 && activeIndex < images.length - 1) {
        switchToIndex(activeIndex + 1);
      } else if (deltaX > 0 && activeIndex > 0) {
        switchToIndex(activeIndex - 1);
      }
    }
  };

  const initials = productName
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

  if (images.length === 0) {
    return (
      <div className="aspect-square w-full flex items-center justify-center rounded-md border border-border bg-muted text-2xl font-semibold text-muted-foreground">
        {initials}
      </div>
    );
  }

  const activeImage = images[activeIndex] ?? images[0];

  return (
    <div className="flex flex-col gap-3">
      {/* Gambar Utama 1:1 */}
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative aspect-square w-full overflow-hidden rounded-md border border-border bg-muted"
      >
        <img
          src={activeImage.src}
          alt={activeImage.alt}
          width={activeImage.width}
          height={activeImage.height}
          fetchPriority={activeIndex === 0 ? "high" : "auto"}
          decoding="async"
          className={cn(
            "h-full w-full object-cover transition-opacity duration-150",
            isFading ? "opacity-40" : "opacity-100"
          )}
        />
      </div>

      {/* Indikator Titik Mobile + Thumbnail */}
      {images.length > 1 && (
        <>
          <div
            aria-hidden="true"
            className="flex items-center justify-center gap-1.5 py-1 md:hidden"
          >
            {images.map((_, idx) => (
              <span
                key={idx}
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  idx === activeIndex
                    ? "w-4 bg-foreground"
                    : "w-1.5 bg-border"
                )}
              />
            ))}
          </div>

          <div
            role="tablist"
            aria-label="Galeri gambar produk"
            className="grid grid-cols-5 gap-2.5"
          >
            {images.map((img, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={img.src + idx}
                  ref={(el) => {
                    thumbRefs.current[idx] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-label={`Lihat gambar ${idx + 1} dari ${images.length}`}
                  onClick={() => switchToIndex(idx)}
                  onKeyDown={(e) => handleThumbKeyDown(e, idx)}
                  className={cn(
                    "aspect-square overflow-hidden rounded-md border bg-muted transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ring-offset-background",
                    isSelected
                      ? "border-2 border-foreground opacity-100"
                      : "border-border opacity-70 hover:opacity-100"
                  )}
                >
                  <img
                    src={img.src}
                    alt=""
                    width={160}
                    height={160}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
