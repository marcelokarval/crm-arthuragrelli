"use client";

import { useTheme, type Theme } from "@/lib/theme";
import { useHotkeys } from "react-hotkeys-hook";
import { Sun, Moon, MonitorPlay } from "@/lib/ui/icons";
import { Button } from "@/components/ui/button";
import { useT } from "@/hooks/i18n/useT";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function ThemeToggle({
  showLabel = false,
  contentClassName,
}: {
  showLabel?: boolean;
  contentClassName?: string;
}) {
  const { theme, resolvedTheme, setTheme } = useTheme();
  // Portals do produto herdam tema e marca do html/body. Somente a vitrine
  // precisa reaplicar seu escopo local, que seria perdido ao montar no body.
  const temaDoPortal = contentClassName?.split(/\s+/).includes("ag-review") ? resolvedTheme : undefined;
  const t = useT();
  const labels = { system: t("Sistema"), light: t("Claro"), dark: t("Escuro") };

  const cycle = () => {
    setTheme(theme === "light" ? "dark" : theme === "dark" ? "system" : "light");
  };

  useHotkeys("mod+shift+l", cycle, { preventDefault: true }, [theme]);

  const Icon = theme === "dark" ? Moon : theme === "system" ? MonitorPlay : Sun;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant={showLabel ? "secondary" : "ghost"}
          size={showLabel ? "default" : "icon"}
          aria-label={`${t("Tema")}: ${labels[theme]}. ${t("Cmd+Shift+L para alternar.")}`}
        >
          <Icon size={16} aria-hidden />
          {showLabel && labels[theme]}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className={contentClassName} data-theme={temaDoPortal}>
        <DropdownMenuRadioGroup value={theme} onValueChange={(value) => setTheme(value as Theme)}>
          {(["system", "light", "dark"] as const).map((value) => (
            <DropdownMenuRadioItem key={value} value={value}>
              {labels[value]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
