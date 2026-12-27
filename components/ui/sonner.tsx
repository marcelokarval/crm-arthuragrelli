"use client";

import { usePathname } from "next/navigation";
import { useTheme } from "@/lib/theme";
import { Toaster as Sonner } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  const { resolvedTheme } = useTheme();
  const isVisualLab = usePathname() === "/design-agrelli";

  // Sonner não encaminha data-* arbitrários; o escopo permanece no ancestral.
  // Wrapper estável conserva a instância e as notificações ao navegar entre rotas.
  return (
    <div
      className={isVisualLab ? "ag-review" : undefined}
      data-theme={isVisualLab ? resolvedTheme : undefined}
    >
      <Sonner
        theme={resolvedTheme}
        className="toaster group"
        toastOptions={{
          classNames: {
            toast:
              "group toast group-[.toaster]:bg-background group-[.toaster]:text-foreground group-[.toaster]:border-border group-[.toaster]:shadow-lg",
            description: "group-[.toast]:text-muted-foreground",
            actionButton: "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
            cancelButton: "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground",
          },
        }}
        {...props}
      />
    </div>
  );
};

export { Toaster };
