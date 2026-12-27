# Validação da migração Analítica — 2026-10-02

## Estado entregue

Apresentação implementada no checkout existente, com Analítico padrão em /app e tema Sistema. CRM restaurado em http://localhost:3020/app/inbox; vitrine em /design-agrelli. Sem backup, instalação alternativa, commit, deploy ou escrita comercial. Marca personalizada da instalação preservada.

## Evidência

| Gate | Resultado |
|---|---|
| Lint integral | exit0, zero erros / 360 warnings (baseline) |
| Lint canais / papéis | aprovados |
| Compostos e regressões de extração | 52 testes aprovados |
| Marca / fachada / hidratação | 45 testes aprovados |
| Tokens / controles | 18 testes aprovados |
| Ícones | 12 testes aprovados |
| Espanhol da vitrine | 5 testes aprovados |
| Configuração / registro IA | 16 testes aprovados |
| Casca de plataforma / marca | 13 testes aprovados |
| Suíte ampla sem ambientes locais | 8.655 passaram, 7 falharam, 9 pendentes; 819 arquivos reportados |
| Reexecução dos sete arquivos afetados por trabalho concorrente | 49/50 passaram; resta link docs/index.md para agrelli/fingerprint/operacao-360.md inexistente na execução |
| Typecheck final | reprovado em lib/agrelli/fingerprint/360/ (trabalho concorrente) |
| Build coordenado | reprovado durante importação de fingerprint/360/report ausente naquele instante; módulo apareceu depois, sem novo build aprovado |

Os recortes se sobrepõem: não somar contagens. Resumo da suíte em VALIDACAO.json. Checkout continuou recebendo alterações concorrentes de Fingerprint; isto não é prova de um commit congelado.

## Navegador

- Inbox autenticado em claro/escuro/Sistema; Sistema restaurado.
- Sidebar 224/64 px e persistência após reload. Indicador dev reposicionado para não interceptar o botão.
- Mobile 390 px: header64, drawer320, campos/botões44, sem overflow horizontal.
- Adornment real: padding36, intervalo9 entre ícone e texto; antes padding12 causava sobreposição.
- Vitrine usa InboxFiltersView e EmptyState reais; fixture sem banco, filtro pressionável, ícone decorativo único visível, sem overflow mobile.
- /admin manteve bloqueio de MFA; prova da casca administrativa é unitária.
- Reversão dev legacy comprovada e modo padrão restaurado.

Capturas persistentes na raiz do workspace, docs/crm/identidade-analitica/08-implementacao. Conversas vazias não comprovam realtime/envio. E2E de domínio com dados reais ou ambiente novo não executado.

## Próximo gate

Após estabilizar a frente concorrente Fingerprint 360, repetir typecheck/build/check documental no mesmo checkout. F7.3 permanece aberto; implantação e prova integral de domínio não estão declaradas concluídas. Temporários de validação removidos após extrair o resumo; servidor normal e evidências solicitadas permanecem.
