---
id: "J041"
package: "T11"
kind: "verification"
dependsOn: ["J040", "J032"]
read: ["app/app/journey/_components/analytics/analytics-saved-views.ts", "app/app/journey/_components/analytics/AnalyticsSavedViews.tsx", "docs/agrelli/jornada-aquisicao/T11-CLIENTE.md", "docs/agrelli/jornada-aquisicao/T11-INTEGRACAO-UI.md", "docs/agrelli/jornada-aquisicao/T11-VISOES-SALVAS.md"]
write: []
---

# J041 — Comprovar abertura da visão no workspace

## Problema único

Visão salva pode abrir filtro/configuração incoerentes.

## Entrega e aceite

Abrir visão relê configuração e executa sua definição; IDs/versionamento não vêm da label.

## Fronteira

Owner CRM/Jornada. Execução nesta sessão, sequencial, sem agentes, mensagens entre sessões ou paralelismo. Os caminhos `read` são entradas de inspeção, não autorização de edição. `write: []` proíbe alterar implementação nesta tarefa; o resultado é registrado somente na linha J041 do TASKS.md. Para corrigir defeito comprovado, preparar um contrato adicional com problema reproduzido, paths exatos e prova; nunca ampliar este contrato silenciosamente.

## Operação e autorização

Não incluir geração automática de templates.

## Prova finita

Primeiro confrontar as provas citadas com o estado atual dos arquivos/ambiente. Reaproveitar prova válida; executar somente a verificação necessária para a afirmação do aceite, com entradas, comando/procedimento, exit code quando aplicável, resultado e limite anotados no índice. Teste de componente não prova browser; mock não prova provider; arquivo SQL não prova implantação. Verificação documental não exige subir app ou banco.

## Exclusões e encerramento

Não implementar outra capacidade, não alterar contrato de negócio, não criar infraestrutura, não modificar CP/Typeform/Contacts/Applications/leads/conversas comerciais, não reiniciar serviços, não ler ambiente protegido por conveniência, não repetir suites globais ou rodadas de performance. Capturas e dados devem seguir minimização do AGENTS.

Fechar quando o resultado acima estiver provado. Se a dependência faltar, registrar bloqueado e seguir a próxima tarefa independente; se o resultado for negativo, registrar a lacuna exata, sem fingir entrega nem iniciar correção fora da fronteira. Um diagnóstico encerrado não fecha a capacidade correspondente. Não repetir revisão sem delta ou nova evidência. Estado só existe no TASKS.md; este contrato não tem progresso próprio.
