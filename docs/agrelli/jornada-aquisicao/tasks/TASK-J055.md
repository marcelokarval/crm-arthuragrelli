---
id: "J055"
kind: "frontend-geometry"
dependsOn: ["J054"]
read: ["DESIGN.md", "app/app/journey/_components/analytics/AnalyticsCanvas.tsx"]
write: ["app/app/journey/_components/analytics/AnalyticsCanvas.tsx", "docs/agrelli/jornada-aquisicao/TASKS.md", ".changes/agrelli-redesign-superficies.md"]
---

# J055 — Não cobrir nós com o minimapa após Ajustar

Defeito reproduzido na composição real hidratada da vitrine, fixture explícita,
viewport1280×852 e painel150% confirmado pelo humano. Após Ajustar, todos os
quatro nós cabem no canvas, mas o minimapa cobre o resultado “Sem avanço
observado” em recipientes768/1280. RED de interseção entre retângulos:
20550px²/15019px². Captura clara1280 confirma o texto oculto.

Causa: MiniMap no canto inferior direito padrão coincide com o nó de resultado.
Usar a API pública para posicioná-lo na área inferior esquerda livre, ao lado
dos controles, sem modificar dados, posições dos nós ou a dependência.

Aceite: teste browser de interseção nó×minimapa/controles fica verde nas três
larguras úteis360/768/1280, nos dois temas; quatro nós continuam enquadrados e
seleção/fit preservados. Regressão fechada, tipos, lint e build pertinentes.
Não declarar viewport móvel a partir de recipiente estreito.

Sem APIs reais, auth, catálogo, banco, provider ou nova operação de domínio.
Correção focal dentro do redesign integrado já autorizado.
