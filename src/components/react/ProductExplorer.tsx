import * as React from "react";
import { PackageOpen, Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { FilterPanel, type CategoryOption } from "./FilterPanel";
import { formatPriceRange, formatRupiah } from "@/lib/format";
import { ROUTES } from "@/lib/routes";

export interface ExplorerProductItem {
  slug: string;
  name: string;
  categorySlug: string;
  categoryName: string;
  imageSrc?: string;
  imageWidth?: number;
  imageHeight?: number;
  minPrice: number;
  maxPrice: number;
  publishedAtMs: number;
}

export type SortOption = "terbaru" | "termurah" | "termahal" | "az";

const PAGE_SIZE = 24;

interface ProductExplorerProps {
  products: ExplorerProductItem[];
  categories: CategoryOption[];
  globalMinPrice: number;
  globalMaxPrice: number;
}

export function ProductExplorer({
  products,
  categories,
  globalMinPrice,
  globalMaxPrice,
}: ProductExplorerProps) {
  const [searchInput, setSearchInput] = React.useState("");
  const [debouncedQuery, setDebouncedQuery] = React.useState("");
  const [selectedCategories, setSelectedCategories] = React.useState<string[]>([]);
  const [priceRange, setPriceRange] = React.useState<[number, number]>([
    globalMinPrice,
    globalMaxPrice,
  ]);
  const [sortBy, setSortBy] = React.useState<SortOption>("terbaru");
  const [visibleCount, setVisibleCount] = React.useState(PAGE_SIZE);

  // State sementara di dalam Sheet filter mobile sebelum klik "Terapkan"
  const [mobileSheetOpen, setMobileSheetOpen] = React.useState(false);
  const [draftCategories, setDraftCategories] = React.useState<string[]>([]);
  const [draftPriceRange, setDraftPriceRange] = React.useState<[number, number]>([
    globalMinPrice,
    globalMaxPrice,
  ]);

  const isInitializedRef = React.useRef(false);

  // Baca state awal dari URL query string saat mount
  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qParam = params.get("q") ?? "";
    const katParam = params.get("kategori");
    const minParam = params.get("min");
    const maxParam = params.get("max");
    const urutParam = params.get("urut") as SortOption | null;

    if (qParam) {
      setSearchInput(qParam);
      setDebouncedQuery(qParam);
    }

    if (katParam) {
      const validSlugs = new Set(categories.map((c) => c.slug));
      const parsedCats = katParam
        .split(",")
        .map((s) => s.trim())
        .filter((s) => validSlugs.has(s));
      setSelectedCategories(parsedCats);
    }

    const parsedMin = minParam ? Number(minParam) : globalMinPrice;
    const parsedMax = maxParam ? Number(maxParam) : globalMaxPrice;
    const clampedMin = Number.isFinite(parsedMin)
      ? Math.max(globalMinPrice, Math.min(globalMaxPrice, parsedMin))
      : globalMinPrice;
    const clampedMax = Number.isFinite(parsedMax)
      ? Math.min(globalMaxPrice, Math.max(clampedMin, parsedMax))
      : globalMaxPrice;
    setPriceRange([clampedMin, clampedMax]);

    if (
      urutParam &&
      ["terbaru", "termurah", "termahal", "az"].includes(urutParam)
    ) {
      setSortBy(urutParam);
    }

    isInitializedRef.current = true;
  }, [categories, globalMinPrice, globalMaxPrice]);

  // Debounce pencarian 200ms (PRD.md §6.3)
  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
    }, 200);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  // Sinkronisasi state filter ke URL query string (history.replaceState)
  React.useEffect(() => {
    if (!isInitializedRef.current) return;
    const params = new URLSearchParams();
    if (selectedCategories.length > 0) {
      params.set("kategori", selectedCategories.join(","));
    }
    if (priceRange[0] > globalMinPrice) {
      params.set("min", String(priceRange[0]));
    }
    if (priceRange[1] < globalMaxPrice) {
      params.set("max", String(priceRange[1]));
    }
    if (sortBy !== "terbaru") {
      params.set("urut", sortBy);
    }
    if (debouncedQuery) {
      params.set("q", debouncedQuery);
    }

    const queryString = params.toString();
    const nextUrl = queryString
      ? `${window.location.pathname}?${queryString}`
      : window.location.pathname;
    window.history.replaceState(null, "", nextUrl);
  }, [
    selectedCategories,
    priceRange,
    sortBy,
    debouncedQuery,
    globalMinPrice,
    globalMaxPrice,
  ]);

  // Reset pagination ketika filter atau urutan berubah
  React.useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [selectedCategories, priceRange, sortBy, debouncedQuery]);

  const toggleCategory = (slug: string) => {
    setSelectedCategories((prev) =>
      prev.includes(slug) ? prev.filter((item) => item !== slug) : [...prev, slug]
    );
  };

  const toggleDraftCategory = (slug: string) => {
    setDraftCategories((prev) =>
      prev.includes(slug) ? prev.filter((item) => item !== slug) : [...prev, slug]
    );
  };

  const resetAllFilters = () => {
    setSearchInput("");
    setDebouncedQuery("");
    setSelectedCategories([]);
    setPriceRange([globalMinPrice, globalMaxPrice]);
    setDraftCategories([]);
    setDraftPriceRange([globalMinPrice, globalMaxPrice]);
  };

  const isPriceFiltered =
    priceRange[0] > globalMinPrice || priceRange[1] < globalMaxPrice;

  const activeFilterCount =
    selectedCategories.length +
    (isPriceFiltered ? 1 : 0) +
    (debouncedQuery ? 1 : 0);

  const mobileSheetFilterCount =
    selectedCategories.length + (isPriceFiltered ? 1 : 0);

  // Filter & urutkan produk
  const filteredProducts = React.useMemo(() => {
    const qLower = debouncedQuery.toLowerCase();

    const matched = products.filter((item) => {
      if (qLower) {
        const matchName = item.name.toLowerCase().includes(qLower);
        const matchCat = item.categoryName.toLowerCase().includes(qLower);
        if (!matchName && !matchCat) return false;
      }

      if (
        selectedCategories.length > 0 &&
        !selectedCategories.includes(item.categorySlug)
      ) {
        return false;
      }

      // Rentang harga produk beririsan dengan rentang harga terpilih (PRD.md §6.3)
      const overlapsPrice =
        item.maxPrice >= priceRange[0] && item.minPrice <= priceRange[1];
      if (!overlapsPrice) return false;

      return true;
    });

    return [...matched].sort((a, b) => {
      switch (sortBy) {
        case "termurah":
          return a.minPrice - b.minPrice;
        case "termahal":
          return b.maxPrice - a.maxPrice;
        case "az":
          return a.name.localeCompare(b.name, "id-ID");
        case "terbaru":
        default:
          return b.publishedAtMs - a.publishedAtMs;
      }
    });
  }, [products, debouncedQuery, selectedCategories, priceRange, sortBy]);

  const visibleProducts = filteredProducts.slice(0, visibleCount);
  const hasMore = visibleCount < filteredProducts.length;

  const handleOpenMobileSheet = (open: boolean) => {
    if (open) {
      setDraftCategories(selectedCategories);
      setDraftPriceRange(priceRange);
    }
    setMobileSheetOpen(open);
  };

  const applyMobileFilters = () => {
    setSelectedCategories(draftCategories);
    setPriceRange(draftPriceRange);
    setMobileSheetOpen(false);
  };

  const resetMobileDraft = () => {
    setDraftCategories([]);
    setDraftPriceRange([globalMinPrice, globalMaxPrice]);
  };

  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-md border border-border py-16 text-center">
        <PackageOpen
          aria-hidden="true"
          className="h-10 w-10 text-muted-foreground stroke-[1.5]"
        />
        <p className="mt-3 text-base font-medium text-foreground">
          Belum ada produk.
        </p>
      </div>
    );
  }

  return (
    <div>
      {/* Header H1 + Sort (Desktop) */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <h1 className="text-3xl md:text-4xl font-semibold tracking-tight text-foreground">
          Produk
        </h1>

        <div className="hidden md:flex items-center gap-3">
          <span className="text-xs text-muted-foreground">Urutkan:</span>
          <Select
            value={sortBy}
            onValueChange={(val) => setSortBy(val as SortOption)}
          >
            <SelectTrigger aria-label="Urutkan produk" className="w-48">
              <SelectValue placeholder="Urutkan" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="terbaru">Terbaru</SelectItem>
              <SelectItem value="termurah">Harga terendah</SelectItem>
              <SelectItem value="termahal">Harga tertinggi</SelectItem>
              <SelectItem value="az">Nama (A–Z)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Bar Kontrol Mobile: Cari, Filter (Sheet bawah), Urutkan */}
      <div className="mt-4 flex flex-col gap-3 md:hidden">
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Cari produk atau kategori…"
            aria-label="Cari produk"
            className="pl-9 pr-8"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput("")}
              aria-label="Hapus pencarian"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-sm p-1 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <Sheet open={mobileSheetOpen} onOpenChange={handleOpenMobileSheet}>
            <SheetTrigger asChild>
              <Button
                type="button"
                variant="outline"
                className="w-full justify-center gap-2"
              >
                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                <span>Filter</span>
                {mobileSheetFilterCount > 0 && (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-semibold text-primary-foreground tabular-nums">
                    {mobileSheetFilterCount}
                  </span>
                )}
              </Button>
            </SheetTrigger>
            <SheetContent side="bottom" className="p-6">
              <SheetHeader className="border-b border-border pb-4">
                <SheetTitle>Filter Produk</SheetTitle>
              </SheetHeader>
              <div className="py-5">
                <FilterPanel
                  idPrefix="mobile"
                  showSearchInput={false}
                  categories={categories}
                  selectedCategories={draftCategories}
                  onToggleCategory={toggleDraftCategory}
                  priceBounds={[globalMinPrice, globalMaxPrice]}
                  priceRange={draftPriceRange}
                  onPriceRangeChange={setDraftPriceRange}
                  onReset={resetMobileDraft}
                  hasActiveFilters={false}
                />
              </div>
              <SheetFooter className="grid grid-cols-2 gap-3 border-t border-border pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={resetMobileDraft}
                >
                  Reset
                </Button>
                <Button type="button" onClick={applyMobileFilters}>
                  Terapkan
                </Button>
              </SheetFooter>
            </SheetContent>
          </Sheet>

          <Select
            value={sortBy}
            onValueChange={(val) => setSortBy(val as SortOption)}
          >
            <SelectTrigger aria-label="Urutkan produk" className="w-full">
              <SelectValue placeholder="Urutkan" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="terbaru">Terbaru</SelectItem>
              <SelectItem value="termurah">Harga terendah</SelectItem>
              <SelectItem value="termahal">Harga tertinggi</SelectItem>
              <SelectItem value="az">Nama (A–Z)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Layout Utama: Sidebar Filter (Desktop) + Grid Produk */}
      <div className="mt-6 grid grid-cols-1 gap-8 md:grid-cols-12">
        <aside
          aria-label="Filter katalog"
          className="hidden md:block md:col-span-3"
        >
          <div className="sticky top-20 rounded-md border border-border bg-card p-5">
            <FilterPanel
              idPrefix="desktop"
              searchQuery={searchInput}
              onSearchChange={setSearchInput}
              showSearchInput={true}
              categories={categories}
              selectedCategories={selectedCategories}
              onToggleCategory={toggleCategory}
              priceBounds={[globalMinPrice, globalMaxPrice]}
              priceRange={priceRange}
              onPriceRangeChange={setPriceRange}
              onReset={resetAllFilters}
              hasActiveFilters={activeFilterCount > 0}
            />
          </div>
        </aside>

        <div className="md:col-span-9">
          {/* Bar Jumlah Produk & Chip Filter Aktif */}
          <div className="mb-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <p
                aria-live="polite"
                className="text-sm font-medium text-muted-foreground tabular-nums"
              >
                {filteredProducts.length} produk
              </p>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="text-xs font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground md:hidden"
                >
                  Hapus semua filter
                </button>
              )}
            </div>

            {activeFilterCount > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                {debouncedQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput("");
                      setDebouncedQuery("");
                    }}
                    aria-label={`Hapus filter pencarian ${debouncedQuery}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-3 py-1 text-xs font-medium text-foreground hover:bg-accent"
                  >
                    <span>Cari: &ldquo;{debouncedQuery}&rdquo;</span>
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}

                {selectedCategories.map((catSlug) => {
                  const catObj = categories.find((c) => c.slug === catSlug);
                  const label = catObj?.name ?? catSlug;
                  return (
                    <button
                      key={catSlug}
                      type="button"
                      onClick={() => toggleCategory(catSlug)}
                      aria-label={`Hapus filter kategori ${label}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-3 py-1 text-xs font-medium text-foreground hover:bg-accent"
                    >
                      <span>{label}</span>
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  );
                })}

                {isPriceFiltered && (
                  <button
                    type="button"
                    onClick={() =>
                      setPriceRange([globalMinPrice, globalMaxPrice])
                    }
                    aria-label="Hapus filter rentang harga"
                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-3 py-1 text-xs font-medium text-foreground hover:bg-accent"
                  >
                    <span>
                      {formatRupiah(priceRange[0])} – {formatRupiah(priceRange[1])}
                    </span>
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}
          </div>

          {filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-md border border-border py-16 px-4 text-center">
              <PackageOpen
                aria-hidden="true"
                className="h-10 w-10 text-muted-foreground stroke-[1.5]"
              />
              <p className="mt-3 text-base font-medium text-foreground">
                Tidak ada produk yang cocok.
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Coba ubah kata kunci pencarian atau longgarkan filter harga dan kategori.
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={resetAllFilters}
                className="mt-4"
              >
                Reset filter
              </Button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
                {visibleProducts.map((product) => {
                  const priceLabel = formatPriceRange(
                    product.minPrice,
                    product.maxPrice
                  );
                  const initials = product.name
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((w) => w[0]?.toUpperCase() ?? "")
                    .join("");

                  return (
                    <a
                      key={product.slug}
                      href={ROUTES.productDetail(product.slug)}
                      className="group flex flex-col gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ring-offset-background"
                    >
                      <div className="aspect-square w-full overflow-hidden rounded-md border border-border bg-muted transition-all duration-150 ease-out group-hover:-translate-y-0.5 group-hover:border-foreground/40">
                        {product.imageSrc ? (
                          <img
                            src={product.imageSrc}
                            alt={product.name}
                            width={product.imageWidth ?? 600}
                            height={product.imageHeight ?? 600}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div
                            aria-hidden="true"
                            className="flex h-full w-full items-center justify-center text-xl font-semibold text-muted-foreground"
                          >
                            {initials}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col items-start gap-1">
                        <span className="inline-flex items-center rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">
                          {product.categoryName}
                        </span>
                        <h2 className="text-sm font-semibold text-foreground line-clamp-2 leading-snug">
                          {product.name}
                        </h2>
                        <p className="text-base font-semibold text-foreground tabular-nums">
                          {priceLabel}
                        </p>
                      </div>
                    </a>
                  );
                })}
              </div>

              {hasMore && (
                <div className="mt-10 flex justify-center">
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                  >
                    Muat lebih banyak
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
