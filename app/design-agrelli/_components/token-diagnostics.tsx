"use client";
import { useEffect, useRef, useState } from "react";
import { useT } from "@/hooks/i18n/useT";
import tokens from "../tokens.json";

/** Readback do nó da vitrine, sem resolvedor tenant, banco ou serviço. */
export function TokenDiagnostics({ theme }: { theme: "light" | "dark" }) {
  const t = useT();
  const root = useRef<HTMLDivElement>(null);
  const [reading, setReading] = useState<{
    theme: "light" | "dark";
    colors: Record<string, string>;
  } | null>(null);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const colors: Record<string, string> = {};
      root.current?.querySelectorAll<HTMLElement>("[data-token]").forEach((chip) => {
        const name = chip.dataset.token;
        if (name) colors[name] = getComputedStyle(chip).backgroundColor;
      });
      setReading({ theme, colors });
    });
    return () => cancelAnimationFrame(frame);
  }, [theme]);

  return (
    <div>
      <p className="review-muted">
        {t("Contrato escrito versus leitura DOM local da vitrine. Não consulta nem mede a marca de um tenant.")}
      </p>
      <p className="review-muted">
        {t("Cobalto explícito #155EEF usa os mesmos papéis canônicos da vitrine e do adaptador analítico do CRM; outros acentos seguem sua resolução existente.")}
      </p>
      <div ref={root} className="review-swatches">
        {Object.entries(tokens.colors).map(([name, colors]) => (
          <div key={name} className="review-swatch">
            <div data-token={name} style={{ backgroundColor: `var(--color-${name})` }} />
            <strong>{name}</strong>
            <span>{t("Contrato")}</span>
            <code>{colors[theme]}</code>
            <span>{t("DOM local")}</span>
            <code>{reading?.theme === theme ? reading.colors[name] || t("Leitura indisponível") : t("Aguardando leitura local")}</code>
          </div>
        ))}
      </div>
    </div>
  );
}
