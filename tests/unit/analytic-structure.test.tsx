import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

// Compatibilidade estrutural/semântica; CSS computado e foco são prova browser.
describe("primitives de estrutura preservam contratos", () => {
  it("mantém composição completa do card e atributos do consumidor", () => {
    const html = renderToStaticMarkup(<Card aria-labelledby="titulo" className="custom-card"><CardHeader><CardTitle id="titulo">Título longo</CardTitle><CardDescription>Descrição</CardDescription></CardHeader><CardContent>Conteúdo</CardContent><CardFooter>Rodapé</CardFooter></Card>);
    expect(html).toContain('aria-labelledby="titulo"');
    expect(html).toContain('id="titulo"');
    expect(html).toContain("custom-card");
    for (const texto of ["Título longo", "Descrição", "Conteúdo", "Rodapé"]) expect(html).toContain(texto);
  });
  it("mantém separator decorativo e semântico com orientação Radix", () => {
    expect(renderToStaticMarkup(<Separator />)).toContain('role="none"');
    const semantic = renderToStaticMarkup(<Separator decorative={false} orientation="vertical" />);
    expect(semantic).toContain('role="separator"');
    expect(semantic).toContain('aria-orientation="vertical"');
  });
  it("conserva viewport Radix, direção e conteúdo da área rolável", () => {
    const html = renderToStaticMarkup(<ScrollArea dir="rtl" aria-label="Histórico"><p>Entrada</p></ScrollArea>);
    expect(html).toContain('dir="rtl"');
    expect(html).toContain('aria-label="Histórico"');
    expect(html).toContain("data-radix-scroll-area-viewport");
    expect(html).toContain("Entrada");
  });
  it("não sobrescreve a semântica de loading definida pelo consumidor", () => {
    const html = renderToStaticMarkup(<Skeleton aria-busy="true" aria-label="Carregando" className="h-12" />);
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('aria-label="Carregando"');
    expect(html).toContain("h-12");
  });
  it("mantém fallback acessível quando a imagem ainda não foi carregada", () => {
    const html = renderToStaticMarkup(<Avatar aria-label="Perfil sintético"><AvatarImage src="/fixture-avatar.png" alt="Perfil sintético" /><AvatarFallback>PS</AvatarFallback></Avatar>);
    expect(html).toContain('aria-label="Perfil sintético"');
    expect(html).toContain(">PS<");
  });
});
