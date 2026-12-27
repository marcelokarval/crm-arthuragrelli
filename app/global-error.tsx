"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect, useState } from "react";

import { copyToClipboard } from "@/lib/clipboard";
import { STORAGE_KEY, ThemeProvider } from "@/lib/theme";
import { inter, plexMono } from "@/lib/ui/fonts";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import "./globals.css";

// O fallback substitui o layout raiz: não depende dos providers, da marca
// resolvida no servidor nem do CSS/fontes montados por aquele layout.
const initializeTheme = `(function(){var t=null;try{t=localStorage.getItem(${JSON.stringify(STORAGE_KEY)})}catch(e){}var d=t==='dark';if(t!=='dark'&&t!=='light'){try{d=window.matchMedia('(prefers-color-scheme: dark)').matches}catch(e){}}document.documentElement.setAttribute('data-theme',d?'dark':'light')})()`;

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [eventId, setEventId] = useState<string | undefined>(undefined);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const id = Sentry.captureException(error);
    setEventId(id);
  }, [error]);

  const displayId = eventId ?? error.digest ?? "—";

  return (
    <html
      lang="pt-BR"
      suppressHydrationWarning
      className={`${inter.variable} ${plexMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: initializeTheme }} />
      </head>
      <body data-visual-mode="analytic">
        <ThemeProvider>
          <main
            data-visual-mode="analytic"
            data-ui="analytic-external"
            className="flex min-h-dvh items-center justify-center"
          >
            <Card className="w-full max-w-md p-8 text-center">
              <h1>Algo deu errado</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Tente novamente em instantes. Se persistir, contate o suporte com o ID abaixo.
              </p>
              <div className="mt-4 rounded-sm bg-muted px-3 py-2 font-mono text-xs break-all">
                ID: {displayId}
              </div>
              <div className="mt-4 flex justify-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    void copyToClipboard(displayId).then((ok) => {
                      if (ok) {
                        setCopied(true);
                        setTimeout(() => setCopied(false), 2000);
                      }
                    });
                  }}
                >
                  {copied ? "Copiado!" : "Copiar ID"}
                </Button>
                <Button type="button" onClick={() => reset()}>
                  Tentar de novo
                </Button>
              </div>
            </Card>
          </main>
        </ThemeProvider>
      </body>
    </html>
  );
}
