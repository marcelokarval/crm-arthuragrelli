# Plano de transição, troca de autoridade e reversão

[Plataforma Agrelli](README.md) · [Decisões e pendências](../../../openspec/changes/consolidar-plataforma-agrelli/design.md) · Contrato-alvo, não atestado de produção.

## Transição futura por rota de canal

DataCrazy é origem de transição, Chatwoot o destino; verificar primeiro o que realmente está ativo, inclusive n8n, gateway, scripts e agendadores. A troca requer autorização para a conta e canal exatos. A rota vizinha conserva seu dono; a IA pública continua desligada no recorte de transferência. Não desligar uma rota por constar em um inventário. Esta transição não condiciona DEV ou copiloto privado.

O [desenho vigente](../../../openspec/changes/consolidar-plataforma-agrelli/design.md#janelas-e-provas-independentes) separa qualificação do atendimento humano F6.12, exclusividade e reversão prévias F12.15, integração seletiva F12.08 e readback posterior F12.09 na mesma rota e geração. A tabela a seguir se aplica a esse ciclo de canal, incluindo apenas o histórico que existir e for admitido naquela ferramenta.

| Etapa | Escritor | Observação e condição de avanço |
|---|---|---|
| Inventário | Atual comprovado | Registrar conta, inbox, canal, versão, chaves, cursores, jobs, proprietário e retorno. Se houver dois donos, suspender o avanço. |
| Ensaio | Receptor sintético | Demonstrar instalação, idempotência, restauração e comparação. |
| Espelho autorizado | Origem | Alvo lê e compara, sem gerar sessão ou efeito a partir do histórico. |
| Copiloto | Origem para o público | CRM oferece somente assistência interna e revisão; separar direitos de publicação privada. |
| Congelamento do escopo | Nenhum novo envio na rota | Admissões continuam duráveis ou o produtor é pausado com compensação demonstrada. Drenar reservas, conciliar efeitos incertos e registrar posição. |
| Troca | Novo proprietário por geração | Invalidar privilégios e trabalhos do antigo; promover somente depois de comprovar exclusividade. |
| Canário | Novo no recorte, antigo nos demais | Verificar ida, retorno, recibo, autoria, handoff, pausa e continuidade. Sem extensão automática. |
| Estabilização e retirada | Novo | Reconciliar histórico e efeitos, zero dependência obrigatória, recuperação testada e aceite da operação. |

## Reversão sem perda

**Antes da primeira escrita nova:** interromper o candidato, confirmar ausência de efeitos em trânsito e restaurar a rota anterior com nova geração após autorização. **Depois de escritas novas:** congelar a rota, levantar delta desde o corte, reaplicar somente fatos conciliados na origem recuperada, validar chaves, versões, consentimentos, anexos e histórico das entregas. Não reenviar o que já chegou ao cliente. Só liberar após prova de paridade; se a conversão inversa não for possível, permanecer em contingência e buscar decisão. Voltar a imagem não desfaz mudanças de dados ou mensagens.

O registro do corte inclui ambiente, escopo, dono antigo e novo, posições, versão, decisão humana, evidência, divergências, horário e responsável pela reversão. Backups e ambientes adicionais exigem autorização para destino, tamanho e retenção. Contratos de remoção nunca incluem dados únicos por inferência. [Migração de dados](MIGRACAO.md) · [Incidentes](RUNBOOKS.md).

## Autoridade da persistência

O [DEV nativo](README.md#dev-nativo-em-pglite) começa com zero dados de negócio e contas antigas, PGlite na pasta do projeto e DataPort autenticada pelo socket Unix privado. Para persistência, “migração” é adaptação versionada de schema e substituição de dependências; não há escritor anterior a congelar, coleta offline da origem, importação ou corte de banco. Inicialização explícita, atualização, reabertura e restauro do estado criado no PGlite têm [provas distintas](TESTES.md#contratos-e-recuperação-no-pglite). A escolha de canal não altera o banco.
