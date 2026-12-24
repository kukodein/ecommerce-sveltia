import * as React from "react";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { formatRupiah } from "@/lib/format";

export interface CategoryOption {
  slug: string;
  name: string;
  count: number;
}

interface FilterPanelProps {
  idPrefix: string;
  searchQuery?: string;
  onSearchChange?: (val: string) => void;
  showSearchInput?: boolean;
  categories: CategoryOption[];
  selectedCategories: string[];
  onToggleCategory: (slug: string) => void;
  priceBounds: [number, number];
  priceRange: [number, number];
  onPriceRangeChange: (next: [number, number]) => void;
  onReset: () => void;
  hasActiveFilters: boolean;
}

export function FilterPanel({
  idPrefix,
  searchQuery = "",
  onSearchChange,
  showSearchInput = true,
  categories,
  selectedCategories,
  onToggleCategory,
  priceBounds,
  priceRange,
  onPriceRangeChange,
  onReset,
  hasActiveFilters,
}: FilterPanelProps) {
  const [minBound, maxBound] = priceBounds;
  const step = Math.max(1000, Math.round((maxBound - minBound) / 100 / 1000) * 1000 || 5000);

  return (
    <div className="flex flex-col gap-6">
      {showSearchInput && onSearchChange && (
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${idPrefix}-search`} className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Cari Produk
          </Label>
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id={`${idPrefix}-search`}
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Cari nama atau kategori…"
              className="pl-9 pr-8"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="Hapus kata kunci pencarian"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-sm p-1 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Kategori
        </span>
        <div className="flex flex-col gap-2.5">
          {categories.map((cat) => {
            const checkboxId = `${idPrefix}-cat-${cat.slug}`;
            const checked = selectedCategories.includes(cat.slug);
            return (
              <div key={cat.slug} className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Checkbox
                    id={checkboxId}
                    checked={checked}
                    onCheckedChange={() => onToggleCategory(cat.slug)}
                  />
                  <Label
                    htmlFor={checkboxId}
                    className="cursor-pointer text-sm font-normal text-foreground"
                  >
                    {cat.name}
                  </Label>
                </div>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {cat.count}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {maxBound > minBound && (
        <div className="flex flex-col gap-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Rentang Harga
          </span>
          <Slider
            min={minBound}
            max={maxBound}
            step={step}
            value={[priceRange[0], priceRange[1]]}
            onValueChange={(vals) => {
              if (vals.length === 2) {
                onPriceRangeChange([vals[0], vals[1]]);
              }
            }}
          />
          <div className="flex items-center justify-between text-xs font-medium text-muted-foreground tabular-nums">
            <span>{formatRupiah(priceRange[0])}</span>
            <span>{formatRupiah(priceRange[1])}</span>
          </div>
        </div>
      )}

      {hasActiveFilters && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onReset}
          className="w-full"
        >
          Reset Filter
        </Button>
      )}
    </div>
  );
}
