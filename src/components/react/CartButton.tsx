import * as React from "react";
import { ShoppingCart } from "lucide-react";
import { useCartTotalQty } from "@/lib/cart";
import { ROUTES } from "@/lib/routes";
import { cn } from "@/lib/utils";

export function CartButton() {
  const totalQty = useCartTotalQty();
  const prevQtyRef = React.useRef(totalQty);
  const [animatePop, setAnimatePop] = React.useState(false);

  React.useEffect(() => {
    if (totalQty > prevQtyRef.current) {
      setAnimatePop(true);
      const timer = window.setTimeout(() => setAnimatePop(false), 220);
      prevQtyRef.current = totalQty;
      return () => window.clearTimeout(timer);
    }
    prevQtyRef.current = totalQty;
  }, [totalQty]);

  const badgeText = totalQty > 99 ? "99+" : String(totalQty);
  const ariaLabel =
    totalQty > 0
      ? `Buka keranjang, ${totalQty} item`
      : "Buka keranjang, kosong";

  return (
    <a
      href={ROUTES.cart}
      aria-label={ariaLabel}
      className="relative inline-flex min-h-11 min-w-11 h-11 w-11 items-center justify-center rounded-md text-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ring-offset-background"
    >
      <ShoppingCart className="h-5 w-5" aria-hidden="true" />
      {totalQty > 0 && (
        <span
          className={cn(
            "absolute right-1 top-1 inline-flex min-h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-xs font-semibold leading-none text-brand-foreground tabular-nums",
            animatePop && "animate-cart-pop"
          )}
        >
          {badgeText}
        </span>
      )}
    </a>
  );
}
