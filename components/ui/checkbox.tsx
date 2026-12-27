import * as React from "react";
import { cn } from "@/lib/utils";
import { Check } from "@/lib/ui/icons";

/** Checkbox nativo: checked/defaultChecked, formulário, teclado e ref do input.
 * O consumidor associa um label; a identidade analítica usa o marker comum.
 */
const Checkbox = React.forwardRef<
  HTMLInputElement,
  Omit<React.ComponentPropsWithoutRef<"input">, "type">
>(({ className, ...props }, ref) => (
  <span className="relative inline-flex h-5 w-5 shrink-0">
    <input
      {...props}
      ref={ref}
      type="checkbox"
      data-ui="checkbox"
      className={cn("h-5 w-5 cursor-pointer disabled:cursor-not-allowed", className)}
    />
    <Check data-ui="checkbox-check" weight="regular" aria-hidden
      className="pointer-events-none absolute inset-0 m-auto hidden h-4 w-4" />
  </span>
));
Checkbox.displayName = "Checkbox";

export { Checkbox };
