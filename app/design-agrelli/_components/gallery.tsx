"use client";
import { useState } from "react";
import Image from "next/image";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useT } from "@/hooks/i18n/useT";
import images from "../gallery.json";

export function ReferenceGallery({
  theme,
  fontClass,
}: {
  theme: "light" | "dark";
  fontClass: string;
}) {
  const t = useT();
  const categories = [
    { value: "Todos", label: t("Todos") },
    { value: "Conceitos", label: t("Conceitos") },
    { value: "Telas aprovadas", label: t("Telas aprovadas") },
    { value: "Exploded", label: t("Exploded") },
    { value: "Referências vigentes", label: t("Referências vigentes") },
    { value: "Capturas históricas", label: t("Capturas históricas") },
  ];
  const [group, setGroup] = useState("Todos");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<(typeof images)[number] | null>(null);
  const [failed, setFailed] = useState<string[]>([]);
  const visible = images.filter(
    (i) =>
      (group === "Todos" || i.group === group) &&
      t(i.title).toLocaleLowerCase().includes(query.toLocaleLowerCase()),
  );
  return (
    <section id="referencias" className="review-section">
      <div className="review-section-heading">
        <div>
          <p className="review-eyebrow">01 / {t("Acervo visual")}</p>
          <h2>{t("Dos conceitos às telas")}</h2>
        </div>
        <Badge variant="neutral">
          {images.length} {t("imagens")}
        </Badge>
      </div>
      <div className="review-toolbar">
        <div className="review-filters" aria-label={t("Categoria das imagens")}>
          {categories.map(({ value: g, label }) => (
            <Button
              key={g}
              variant={g === group ? "primary" : "secondary"}
              aria-pressed={g === group}
              onClick={() => setGroup(g)}
            >
              {label}
            </Button>
          ))}
        </div>
        <div>
          <Label htmlFor="gallery-search">{t("Buscar imagem")}</Label>
          <Input
            id="gallery-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("Jornada, inbox, sidebar…")}
          />
        </div>
      </div>
      <p className="review-muted" aria-live="polite">
        {visible.length}{" "}
        {t("resultados. Clique para ampliar; as imagens preservam o tema em que foram capturadas.")}
      </p>
      <p className="review-muted">
        {t("Aprovação por aspecto: composição, navegação e marca têm referências próprias. Capturas arquivadas não comprovam o estado atual do CRM.")}
      </p>
      <div className="review-gallery">
        {visible.map((i) => (
          <button
            type="button"
            className="review-image-card"
            key={i.src}
            onClick={() => setSelected(i)}
            aria-label={t("Ampliar") + " " + t(i.title)}
          >
            <div className="review-thumbnail">
              {failed.includes(i.src) ? (
                <span>{t("Imagem indisponível")}</span>
              ) : (
                <Image
                  src={i.src}
                  alt={t(i.title)}
                  width={1600}
                  height={1000}
                  unoptimized
                  loading="lazy"
                  onError={() => setFailed((f) => [...f, i.src])}
                />
              )}
            </div>
            <div className="review-image-caption">
              <Badge variant={i.status.includes("provad") ? "info" : "neutral"}>
                {t(i.status)}
              </Badge>
              <h3>{t(i.title)}</h3>
              <span>{t(i.group)}</span>
              <div className="review-image-notes">
                <strong>{t(i.approval)}</strong>
                {i.historicalAspects.map((aspect) => <span key={aspect}>{t(aspect)}</span>)}
                <p>{t(i.note)}</p>
              </div>
            </div>
          </button>
        ))}
      </div>
      {!visible.length && (
        <div className="review-empty">
          {t("Nenhuma imagem encontrada.")}{" "}
          <Button
            variant="link"
            onClick={() => {
              setQuery("");
              setGroup("Todos");
            }}
          >
            {t("Limpar filtros")}
          </Button>
        </div>
      )}
      <Dialog
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <DialogContent className={`ag-review review-lightbox ${fontClass}`} data-theme={theme}>
          <DialogTitle>{selected && t(selected.title)}</DialogTitle>
          <DialogDescription>
            {selected && [t(selected.group), t(selected.status), t(selected.approval), ...selected.historicalAspects.map(t), t(selected.note)].join(" · ")}
          </DialogDescription>
          {selected && (
            <>
              <div className="review-lightbox-image">
                <Image
                  src={selected.src}
                  alt={t(selected.title)}
                  width={1600}
                  height={1000}
                  unoptimized
                />
              </div>
              <a className="review-text-link" href={selected.src} target="_blank" rel="noreferrer">
                {t("Abrir imagem original em outra aba")}
              </a>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
