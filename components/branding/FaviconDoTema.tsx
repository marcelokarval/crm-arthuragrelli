"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useTheme } from "@/lib/theme";

/** O endpoint mantém a marca resolvida; o cliente seleciona apenas seu tema. */
export function FaviconDoTema() {
  const { resolvedTheme } = useTheme();
  const pathname = usePathname();
  useEffect(() => {
    const icon = document.createElement("link");
    icon.rel = "icon";
    icon.type = "image/png";
    icon.setAttribute("sizes", "32x32");
    icon.dataset.ui = "theme-favicon";
    icon.href = `/brand-icon/32?theme=${resolvedTheme}&v=agx-03a-1`;
    document.head.append(icon);
    return () => icon.remove();
  }, [resolvedTheme, pathname]);
  return null;
}
