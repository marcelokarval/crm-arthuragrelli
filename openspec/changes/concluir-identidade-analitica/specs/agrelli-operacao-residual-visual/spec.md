## Purpose

Delimitar as decisões e recibos operacionais ainda necessários para incidente, modo legado, instalação e resíduos da Identidade Analítica.

## ADDED Requirements

### Requirement: OP-INCIDENTE — Disposição operacional única

O incidente MUST ter um responsável e um registro acionável nesta mudança. O relato menciona seeds durante imports de coleta ampla; alvo, alcance e reversão não foram demonstrados. Referências: HANDOFF-fidelidade-visual §9, TASKS visual registro 13 e T13 Jornada. A guarda do destino possivelmente afetado não impede inspeção documental independente.

Rule: BR-IA-OP-INCIDENTE
Decision: approved

#### Scenario: Autoridade específica e evidência sanitizada
Scenario ID: AC-IA-OP-INCIDENTE-DISPOSICAO
- **WHEN** o proprietário delimita separadamente destino, operação e autorização da apuração
- **THEN** o responsável registra evidência sanitizada do alcance e a disposição aprovada; remediação ou reversão exigem autorização própria, e Jornada referencia esse mesmo resultado.

#### Scenario: Ausência de readback ou autorização
Scenario ID: AC-IA-OP-INCIDENTE-ABERTO
- **WHEN** só há o relato histórico ou suites visuais verdes
- **THEN** o incidente fica aberto, sem tocar dados, inferir integridade, reproduzir seeds ou atribuir a ele a negativa da Jornada.

### Requirement: OP-LEGADO — Disposição explícita do residual F7.2

O responsável pelo modo visual MUST manter `legacy` e suas dependências enquanto atender consumidor ou rollback, até censo aprovado e decisão expressa. Reconciliar `lib/ui/visual-mode.ts`, `lib/env.ts`, `app/app/_components/AppShell.tsx`, fontes/folhas legadas e documentação de `/design`. A tarefa atual planeja a decisão; eventual retirada que muda comportamento não está autorizada por este pacote.

Rule: BR-IA-OP-LEGADO
Decision: approved

#### Scenario: Consumidor ou rollback observado preserva opção
Scenario ID: AC-IA-OP-LEGADO-PRESERVAR
- **WHEN** há seleção `legacy`, caller dependente ou rollback ainda aplicável
- **THEN** a disposição mantém os caminhos, documenta consumidor e alternativa e deixa o redirect do catálogo como entrega distinta.

#### Scenario: Censo sem consumidores não remove modo sozinho
Scenario ID: AC-IA-OP-LEGADO-DECISAO
- **WHEN** o censo demonstra ausência de uso e de rollback dependente
- **THEN** o responsável registra proposta e o proprietário decide manter ou patrocinar uma mudança de retirada com regressões. Censo, redirect e este plano não removem código.

### Requirement: OP-INSTALACAO — F7.4 depende de decisão operacional

A instalação MUST exigir autorização vinculada a destino, versão, processo e efeito, gates locais pertinentes e disposição de qualquer incidente relevante ao destino. A prova deve distinguir desenvolvimento, instalação e produção. Fontes: PRD §7, TASKS F7.4 e `docs/runbooks/agrelli-develop.md` para a fronteira local.

Rule: BR-IA-OP-INSTALACAO
Decision: approved

#### Scenario: Alvo autorizado admite prova vinculada
Scenario ID: AC-IA-OP-INSTALACAO-ALVO
- **WHEN** a operação separada é expressamente autorizada e o alvo e candidato correspondem ao mandato
- **THEN** o operador registra URL/processo/versão efetivos, readback do escopo e procedimento de retorno; não estende a autorização a outro ambiente.

#### Scenario: Build ou silêncio não autorizam implantação
Scenario ID: AC-IA-OP-INSTALACAO-SEM-GRANT
- **WHEN** há apenas build local verde, reversão dev histórica ou ausência de decisão sobre deploy
- **THEN** nenhuma instalação é executada. Uma decisão explícita de não implantar encerra somente como operação não realizada, sem recibo de produção.

### Requirement: OP-RESIDUOS — F7.5 preserva dispensa e evidência

O operador MUST distinguir a limpeza histórica já documentada da eventual disposição de resíduos da rodada futura. A dispensa de backup vale para a execução histórica e não manda criar, restaurar ou apagar nada agora. Fonte: BASELINE §Retenção, IMPLEMENTACAO §Gate integral, TASKS F7.5 e política de instalação compartilhada.

Rule: BR-IA-OP-RESIDUOS
Decision: approved

#### Scenario: Resíduo próprio e exclusivo comprovado
Scenario ID: AC-IA-OP-RESIDUOS-EXCLUSIVO
- **WHEN** a futura operação autorizada identificar resíduo que ela própria produziu, sem consumidor ou dado único
- **THEN** registrar destino e autorização de limpeza, ou inventário vazio comprovado, e readback da disposição. A prova deste passo não encerra incidente.

#### Scenario: Arquivo histórico ou origem duvidosa é preservado
Scenario ID: AC-IA-OP-RESIDUOS-PRESERVAR
- **WHEN** o item é evidência, arquivo de usuário, volume, backup não criado ou recurso de autoria incerta
- **THEN** não tratar como temporário; preservar e encaminhar a decisão específica se houver pendência real.
