# RFC: DSH Skill & Tool — HTML/Playwright Visual Preview (`ui-render-preview`)

**Status:** Proposed / Experimental Pattern  
**Author:** Marcelo Carvalho & Antigravity  
**Origin:** Solução criada durante a evolução do Dashboard Agrelli / DeskcommCRM (Setembro/2026)  
**Target:** DeepSeek Harness (DSH) Core Skills & Tools  

---

## 1. Contexto & Problema

Nos fluxos de engenharia assistida por agentes de IA (DSH, Codex, Claude Code), a prototipagem visual e a validação de interfaces de usuário (UI/UX) frequentemente esbarram em dois grandes gargalos:

1. **Modelos de Difusão de Imagem (DALL-E, Imagen, Stable Diffusion):**
   - Retornam frequentemente erros de cota e rate limit (`HTTP 429 Too Many Requests`).
   - Alucinam tipografia, botões, números e tabelas (textos ilegíveis ou distorcidos).
   - Não respeitam estritamente Design Systems complexos (como Tailwind 4, CSS Variables, Radix UI, Phosphor Icons).
   - O código gerado pela IA visual não é utilizável; precisa ser reconstruído do zero.

2. **Feedback Loop Cego (Code-First sem Visão):**
   - O agente programa componentes React/Next.js no escuro, esperando que o usuário humano suba o servidor, faça login e avalie se a hierarquia visual ficou boa.
   - Isso consome horas de vai-e-volta verbal e frustração sobre espaçamentos, alinhamentos e densidade.

---

## 2. A Solução: Padrão "Code-to-Screenshot" com Playwright Headless

Em vez de pedir para uma IA generativa "desenhar" uma imagem, o agente:
1. **Gera o mockup em HTML/Tailwind puro e CSS tokens reais** do Design System do projeto.
2. **Utiliza o Chromium headless local (via Playwright)** para renderizar a página em resolução desktop/mobile pixel-perfect.
3. **Salva um PNG de alta definição** e invoca `read_image` (ou o mecanismo de anexo do DSH) para exibir o mockup renderizado instantaneamente no chat.

### Vantagens Comprovadas:
- **100% Fiel ao Código Real:** O que o usuário vê na imagem é o próprio HTML/CSS pronto para ir para produção.
- **Dados Exatos:** Métricas, hashes, tabelas, breadcrumbs e indicadores de conversão refletem o banco real com nitidez cirúrgica.
- **Zero Custo de API & Zero Rate Limit:** Execução 100% local em menos de 1 segundo.
- **Comparação A/B/C/D Instantânea:** Permite gerar 4 ou mais propostas de layout em lote para o tomador de decisão escolher antes de commitar.

---

## 3. Especificação da Nova Tool DSH: `ui_render_preview`

### Assinatura da Tool (TypeScript SDK Interface)

```typescript
interface UiRenderPreviewArgs {
  /** Código HTML completo (incluindo estilos inline, Tailwind CDN ou classes do projeto) */
  html: string;
  /** Caminho de saída desejado para o snapshot PNG */
  output_path: string;
  /** Dimensões da viewport de renderização (padrão: 1440x900) */
  viewport?: {
    width: number;
    height: number;
  };
  /** Seletor CSS específico para capturar (opcional, padrão: página inteira ou viewport) */
  clip_selector?: string;
  /** Aguardar rede ociosa antes da captura (padrão: true) */
  wait_until?: "load" | "domcontentloaded" | "networkidle";
}

interface UiRenderPreviewResult {
  image_path: string;
  width: number;
  height: number;
  bytes: number;
  attachmentId?: string;
}
```

---

## 4. Especificação da Nova Skill DSH: `ui-preview`

### Comportamento Operacional:
1. **Inspeção de Tokens:** A skill lê o Design System ativo no repositório (`globals.css`, `tokens.ts`, classes Tailwind).
2. **Montagem da Shell:** Constrói uma moldura idêntica ao aplicativo (Sidebar, Topbar, densidade, modo claro/escuro).
3. **Renderização Concorrente:** Renderiza variações de tela em paralelo via Playwright e gera o mosaico de decisão para o usuário.
4. **Handoff Imediato:** Uma vez aprovada a versão pelo usuário, a skill transpila o HTML validado para componentes React/Next.js/Vue da aplicação sem perda de fidelidade.

---

## 5. Exemplo de Implementação de Referência (CLI / Node.js)

```javascript
import { writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

export async function captureMockup(htmlContent, outputPath, viewport = { width: 1440, height: 900 }) {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  
  await page.setContent(htmlContent, { waitUntil: 'networkidle' });
  await page.screenshot({ path: outputPath, fullPage: false });
  
  await browser.close();
  return outputPath;
}
```
