---
description: Executa UMA sessão do gov-loop do DeskcommCRM (uma feature de governança, depois morre)
---
Fluxo herdado DeskcommCRM, sem autoridade para executar uma mudança Agrelli. Para trabalho Agrelli, parar aqui e seguir `AGENTS.md` e a entrada OpenSpec em `docs/index.md`. Não rodar scripts ou hooks deste fluxo como fallback do bridge.

Execute o protocolo do gov-loop — DeskcommCRM (Governança de Atendimento): leia
loop/LOOP.md e siga-o à risca. Lane única: core.

Lembretes que valem antes mesmo de ler o arquivo: uma sessão entrega UMA feature;
o estado vem do disco e volta pro disco; gov-verifier antes de qualquer passes:true
(features.json só muda via node loop/update-feature.ts); você nunca faz git push;
as convenções estão no AGENTS.md deste repo, sob ADRs e contratos proprietários Agrelli.
