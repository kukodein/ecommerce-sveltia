import * as React from "react";
import * as ToggleGroupPrimitive from "@radix-ui/react-toggle-group";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const ToggleGroup = React.forwardRef<
  React.ComponentRef<typeof ToggleGroupPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof ToggleGroupPrimitive.Root>
>(({ className, children, ...props }, ref) => (
  <ToggleGroupPrimitive.Root
    ref={ref}
    className={cn("flex flex-wrap items-center gap-2", className)}
    {...props}
  >
    {children}
  </ToggleGroupPrimitive.Root>
));
ToggleGroup.displayName = ToggleGroupPrimitive.Root.displayName;

const ToggleGroupItem = React.forwardRef<
  React.ComponentRef<typeof ToggleGroupPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof ToggleGroupPrimitive.Item> & {
    unavailable?: boolean;
  }
>(({ className, children, unavailable, disabled, ...props }, ref) => {
  const isDisabled = disabled || unavailable;
  return (
    <ToggleGroupPrimitive.Item
      ref={ref}
      disabled={isDisabled}
      aria-disabled={isDisabled ? "true" : undefined}
      className={cn(
        "inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-md border border-border bg-background px-3.5 py-2 text-sm font-medium text-foreground ring-offset-background transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        "data-[state=on]:border-2 data-[state=on]:border-brand data-[state=on]:bg-muted data-[state=on]:font-semibold",
        isDisabled &&
          "cursor-not-allowed border-border/60 bg-background text-muted-foreground line-through opacity-60 hover:bg-background",
        className
      )}
      {...props}
    >
      <Check className="hidden h-3.5 w-3.5 shrink-0 text-foreground [[data-state=on]_&]:inline-block" />
      <span>{children}</span>
    </ToggleGroupPrimitive.Item>
  );
});
ToggleGroupItem.displayName = ToggleGroupPrimitive.Item.displayName;

export { ToggleGroup, ToggleGroupItem };
