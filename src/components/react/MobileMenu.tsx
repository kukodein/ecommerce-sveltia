import * as React from "react";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { ROUTES, withBase } from "@/lib/routes";

export interface MenuItem {
  label: string;
  url: string;
}

interface MobileMenuProps {
  siteName: string;
  items: MenuItem[];
  currentPath: string;
}

function isRouteActive(itemUrl: string, currentPath: string): boolean {
  const target = withBase(itemUrl);
  const home = ROUTES.home;
  if (target === home || target === home.replace(/\/$/, "")) {
    return currentPath === home || currentPath === home.replace(/\/$/, "");
  }
  return currentPath === target || currentPath.startsWith(`${target}/`);
}

export function MobileMenu({ siteName, items, currentPath }: MobileMenuProps) {
  const [open, setOpen] = React.useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="md:hidden"
          aria-label="Buka menu"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-72 sm:w-80">
        <SheetHeader className="border-b border-border pb-4">
          <SheetTitle className="text-base font-semibold tracking-tight">
            {siteName}
          </SheetTitle>
        </SheetHeader>
        <nav aria-label="Menu utama mobile" className="mt-6 flex flex-col gap-1">
          {items.map((item) => {
            const active = isRouteActive(item.url, currentPath);
            return (
              <a
                key={item.url + item.label}
                href={withBase(item.url)}
                onClick={() => setOpen(false)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center rounded-md px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ring-offset-background",
                  active
                    ? "bg-muted font-semibold text-foreground"
                    : " font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
                )}
              >
                {item.label}
              </a>
            );
          })}
        </nav>
      </SheetContent>
    </Sheet>
  );
}
