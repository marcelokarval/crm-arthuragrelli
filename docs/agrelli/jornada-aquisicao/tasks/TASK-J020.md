---
id: "J020"
package: "T13"
kind: "documentation"
dependsOn: ["J002", "J003", "J009", "J019"]
read: ["docs/agrelli/jornada-aquisicao/T12-T13-PROVA.md", "scripts/agrelli-journey-operational-bootstrap.ts", "docs/agrelli/jornada-aquisicao/T07-VALIDACAO-INTEGRAL-A.md"]
write: ["docs/agrelli/jornada-aquisicao/ATIVACAO-MOTOR-LOCAL.md"]
---

# J020 — Preparar pacote mínimo de ativação do motor

## Problema único

O pacote antigo junta schema, fixtures, IA e templates.

## Entrega e aceite

Delta exato por hash/ordem/objeto/permissão para catálogo e consulta; dependências realmente necessárias explicitadas; não aplicar baseline.

## Fronteira

Escopo documental ajustado antes da escrita em 2026-10-03: preparar somente o packet saneado no arquivo write acima, usando o inventário J002/J003 e as migrations/consumidores já existentes. Sem aplicar SQL, alterar código, criar fixture ou ler outro segredo. Demais arquivos de implementação e dados permanecem fora da fronteira.

Owner CRM/Jornada. Execução nesta sessão, sequencial, sem agentes, mensagens entre sessões ou paralelismo. Os caminhos `read` são entradas de inspeção, não autorização de edição. A allowlist write autoriza somente o documento saneado indicado, sem alterar implementação; o resultado e sua prova são registrados na linha J020 do TASKS.md. Para corrigir defeito comprovado, preparar um contrato adicional com problema reproduzido, paths exatos e prova; nunca ampliar este contrato silenciosamente.

## Operação e autorização

Não incluir automaticamente 0249–0254; se código exigir esses deltas, registrar necessidade e efeitos antes da autorização.

## Prova finita

Primeiro confrontar as provas citadas com o estado atual dos arquivos/ambiente. Reaproveitar prova válida; executar somente a verificação necessária para a afirmação do aceite, com entradas, comando/procedimento, exit code quando aplicável, resultado e limite anotados no índice. Teste de componente não prova browser; mock não prova provider; arquivo SQL não prova implantação. Verificação documental não exige subir app ou banco.

## Exclusões e encerramento

Não implementar outra capacidade, não alterar contrato de negócio, não criar infraestrutura, não modificar CP/Typeform/Contacts/Applications/leads/conversas comerciais, não reiniciar serviços, não ler ambiente protegido por conveniência, não repetir suites globais ou rodadas de performance. Capturas e dados devem seguir minimização do AGENTS.

Fechar quando o resultado acima estiver provado. Se a dependência faltar, registrar bloqueado e seguir a próxima tarefa independente; se o resultado for negativo, registrar a lacuna exata, sem fingir entrega nem iniciar correção fora da fronteira. Um diagnóstico encerrado não fecha a capacidade correspondente. Não repetir revisão sem delta ou nova evidência. Estado só existe no TASKS.md; este contrato não tem progresso próprio.
