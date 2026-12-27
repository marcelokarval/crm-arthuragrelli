---
trigger: always_on
description: Guias do assistente do DeskcommCRM — quando usar cada um
---

Este repositório embute guias (skills em `.agents/skills/`) para as situações abaixo. Quando o pedido
casar, carregue o guia antes de agir — a pessoa pode não saber que ele existe:

- instalar, subir, atualizar, consertar a instalação numa VPS, domínio, Supabase, WhatsApp
  que não conecta → `deskcomm-instalar`
- configurar o CRM para um cliente ou nicho (clínica, imobiliária, serviços, curso, loja):
  agentes, roteadores, follow-ups, base de conhecimento → `deskcomm-cliente-novo`
- desempenho, conversão, custo de IA, funil, relatório, "o agente está vendendo?" → `deskcomm-metricas`
- o agente responde errado, passa tudo para humano, não usa a agenda, melhorar o prompt → `deskcomm-prompt`
- contribuir, corrigir um bug, abrir ou atualizar um PR, migration, conflito com a main → `deskcomm-contribuir`
  (rode `bash .agents/skills/deskcomm-contribuir/scripts/quem-sou.sh` primeiro: se disser
  `mantenedor`, este guia fica quieto)

Escrevendo código aqui: `deskcomm-doutrina` (as regras que mais custam) e `sistema-vivo` (o gate
de arquitetura). As convenções de trabalho estão no `AGENTS.md` da raiz; decisões de produto Agrelli seguem ADRs e contratos proprietários, não a política upstream.

- Jornada Agrelli, cockpit, canvas React Flow, Investigator, IA conversacional e templates analíticos → `agrelli-jornada-aquisicao`; fonte proprietária em `docs/agrelli/jornada-aquisicao/`. O estado da execução é o da mudança ativa do OpenSpec indicada pelo guia, respeitadas as restrições de origem.
