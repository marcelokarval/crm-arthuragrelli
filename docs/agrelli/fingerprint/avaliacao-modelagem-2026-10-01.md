# Fingerprint Pro — avaliação e direção de modelagem

Data: 2026-10-01. Estado: análise verificada de fonte e execução pura do normalizador; proposta de evolução, sem alteração de código, contrato vigente ou banco.

> Recorte posterior definido pelo usuário: [modelo de entrada e consumo](modelo-entrada-e-consumo-v1.md). A discussão de hits/cache e captura independente fica adiada; não é pré-requisito desta etapa.

> Atualização de implementação: correções de compatibilidade e módulo puro de contexto foram entregues após este diagnóstico; consulte o [status no modelo de entrada](modelo-entrada-e-consumo-v1.md). As tabelas abaixo registram os problemas encontrados antes da correção, não o estado posterior de todos os campos.

## Conclusão

A separação atual entre origem, identidade técnica, observação e enriquecimento é aproveitável. A projeção minimizada de uma tela, porém, está sendo usada como limite da informação persistida. Para uma plataforma de dados, a projeção de exibição deve ser derivada de uma base mais rica, classificada e versionada. Não se deve transformar cada campo externo em uma coluna, nem persistir indiscriminadamente todo o conteúdo para todos os consumidores.

Referências: [proposta transversal](../../../../agrelli-governance/architecture/proposals/2026-10-01-plataforma-de-dados-e-inteligencia.md), [contrato vigente](../fingerprint-context-contract.md), [avaliação Supabase](../avaliacao-supabase-e-modelagem-2026-10-01.md), [inventário estrutural observado](inventario-campos-observados-2026-10-01.json).

## Evidência e limites

Inspecionados: `scripts/agrelli-import-fingerprint-local.mjs`, migrations 0241/0243, `lib/agrelli/journey/persisted-read-model.ts`, contrato FP, testes do importador e consumidor CP `components/fingerprint/FingerprintProvider.tsx`. As amostras reais locais 01/02 de `_local/payloads/2026-10-01` contêm, respectivamente, 122 e 101 caminhos terminais observados. São formatos alternativos do evento previamente coletado, não 223 atributos independentes, nem inventário de toda a conta.

Executada somente `normalizeEvent` por import de módulo, com hash descartável em memória, sem chamar `main`, sem .env, rede, persistência ou exposição dos valores reais. Ambos os formatos foram aceitos. O inventário JSON contém apenas caminhos e tipos; nenhuma PII.

## 1. Perdas comprovadas no adaptador

| Caso | Resultado observado e causa | Correção indicada |
| --- | --- | --- |
| Primeira identificação legada | Ausente na saída; schema Zod não declara firstSeenAt e faz strip; origem possui global/subscription, não escalar | Adaptador explícito por versão; preservar escopo do relógio antes de definir projeção |
| SDK e replay legados | Ausentes; leitura procura `raw.sdk` / `raw.replayed`, mas amostra possui em `products.identification.data` | Mapear envelope correto |
| Suspect score legado | Ausente; leitura só reconhece `raw.suspect_score` | Mapear `products.suspectScore.data.result` |
| Bot V4 | Presente na origem, desconhecido na saída | Vocabulário reconhece notDetected mas não `not_detected`; canonicalizar ambos |
| Tipo ASN | Presente na origem, desconhecido nos dois formatos | Vocabulário não inclui `isp`; não presumir equivalência automática com residential |
| Versão de confiança | Descartada nos dois formatos reais | Legado usa `revision`; V4 é filtrado como versão numérica. Tratar como identificador de versão opaco validado, não semver presumido |
| linkedId e tags.event_id | Não entram na saída | Criar claims com procedência e validação; não promover tags a identidade confirmada |
| Tags legadas | Caminhos de tags não são usados pelo adaptador legado | Aplicar reconciliação equivalente ao V4, preservando conflito e fonte |
| Tor, incognito, tampering, blocklist, velocity etc. | Não projetados | Ausência por escopo atual, não necessariamente bug; ampliar contrato de dados conscientemente |

O schema V4 aceita versão de confiança como string, mas `safeVersion` exige só dígitos/pontos; não preserva todos os identificadores válidos do fornecedor. Não expor strings livres sem validação, mas também não exigir formato que a origem não garante.

Os testes sintéticos atuais incluem bot V4 como objeto `result: notDetected` e ASN `hosting`; isso não cobre a forma V4 real que revelou a perda. Há teste que exige ausência de velocity: a ampliação desse sinal é mudança de contrato, não simples correção para fazer um teste passar.

A referência oficial confirma a enumeração V4 e a diferença entre contexto derivado do user-agent e detalhes nativos de SDK móvel: [Server API](https://docs.fingerprint.com/reference/server-api-get-event).

## 2. Problemas de grão, revisão e relógio

1. **Request do FP usado como ocorrência da página.** `persistEvent` grava `e.request` em request e occurrence. Isso é aceitável como observação histórica do provedor, mas não fundamenta a contagem de toda visita. O CP possui caminho que restaura visitorId/requestId de cache e retorna antes de chamar o SDK. Novas páginas podem existir sem novo evento FP. Criar ocorrência browser própria e vínculo opcional ao evento FP.
2. **Evento e representação externa.** O mesmo evento pode ser obtido por API legada, V4 ou webhook. Distinguir chave canônica do evento, snapshot de origem, versão do adaptador e revisão normalizada; troca de envelope não deve criar outra visita.
3. **Primeira vez no fornecedor vs primeira vez na nossa base.** Conservar provider_first_seen (com escopo global/subscription quando fornecido), provider_last_seen quando disponível, first_observed_local e last_observed_local. Não fundir clocks de significados diferentes num único fato irreversível.
4. **Revisão A→B→A.** O código ignora qualquer digest já visto. Isso impede aplicar snapshot antigo, mas também pode ignorar uma correção legítima que volte a A. Sem sequência/timestamp de atualização confiável, classificar ambiguidade; hash igual não prova ordenação nem desatualização.
5. **Ausência não é revogação.** Patch atual pula null e nunca apaga dado conhecido. Isso preserva contexto em respostas parciais, mas não representa correção explícita/removal. Acrescentar semântica de disponibilidade e operações de revisão para distinguir ausência, erro, remoção e valor.
6. **Concorrência.** Seleção `FOR UPDATE` de registros anteriores não trava a chave inexistente na primeira inserção. Unique constraint evita duplicata, mas não implementa sozinha recuperação amigável de corrida. O main atual já usa advisory lock por tenant envolvendo o lote, serializando chamadas por esse caminho. O risco é reutilizar persistEvent isoladamente sem essa proteção; preservar lock/retry na futura fronteira de ingestão. Não foi testado em DB nesta análise.
7. **Sinal confirmado vs conteúdo declarado.** Consulta ao servidor confirma que o provedor registrou determinado evento; não torna `linked_id`, tags e UTMs fatos de pessoa ou atribuição verificada. Preservar confiança por campo/fonte, não somente selo geral `provider_verified`.
8. **Digest minimizado.** Mudança em um campo descartado não altera o digest atual nem gera revisão. Isso inviabiliza reconstruir evolução daquele sinal. Separar digest do corpo recebido de digest da projeção normalizada.

## 3. O que acrescentar: grupos e destinos

| Família | Exemplos efetivamente vistos nas amostras | Destino proposto / uso |
| --- | --- | --- |
| Proveniência | event/request ID, environment, timestamp, source, sdk | Colunas de evento e snapshot; integração/provedor/ambiente explícitos, API e adaptador versionados |
| Identificação | visitor ID, visitorFound, confidence, firstSeenAt | Identidade técnica + observação por evento; confiança não é probabilidade de compra |
| Correlação declarada | linkedId, tags.event_id, page_path/page_url/referrer | Claims e contexto de página; preservar fonte, validação e conflito |
| Device/browser | device, OS/versão, browser/versões | Snapshot técnico por evento; colunas para filtros frequentes e vocabulários versionados |
| Geografia | país, subdivisão, cidade, timezone, accuracy radius, coordenadas | Dimensão geográfica aproximada; códigos/radius/timezone para análise; dados detalhados privados conforme política |
| Rede | ASN/nome/tipo, datacenter, IPv4/IPv6 | Contexto por família IP; não escolher silenciosamente v4 e descartar v6 quando ambos existirem |
| Rede de risco | proxy/VPN resultados, confiança, ML score, métodos, origem VPN, Tor/blocklist | Sinais por evento com estados e detalhes; comparação de qualidade de tráfego, sem bloqueio automático |
| Ambiente | incognito, privacy settings, tampering, anti-detect, VM, developer tools | Contexto técnico temporal; indicador isolado não qualifica/desqualifica lead |
| Intensidade | velocity por métrica/janela/escopo; high activity | Métricas do fornecedor por evento; não somar snapshots sobrepostos como visitas |
| Síntese | suspect score, rare device e percentile bucket | Sinal de risco/raridade, separado de score comercial |
| Específicos móveis | rootApps, emulator, clonedApp, factoryReset, jailbroken, frida, locationSpoofing, mitmAttack | Preservar aplicabilidade; não interpretar false no browser como diagnóstico nativo de celular |
| Conteúdo restrito | IP, UA completo, URL/query, identificadores livres | Origem privada conforme política específica, não projeção padrão de UI/IA; atual contrato não permite persistência ampla |

Nem tudo documentado pelo fornecedor apareceu nas amostras. Não presumir raw_device_attributes, proximity, high-recall ID ou outras funcionalidades disponíveis/ativadas. Disponibilidade depende da configuração/produto/plataforma e deve ser provada antes de desenhar dependência funcional.

Velocity tem janelas de 5 minutos, 1 hora e 24 horas e diferentes escopos de agregação. Geografia inclui incerteza; preservar radius evita exibir precisão falsa. [Smart Signals](https://docs.fingerprint.com/docs/smart-signals-reference).

## 4. Modelo alvo mínimo

Proposta conceitual aditiva; nomes não são migrations aprovadas.

```text
source_records (linhagem existente)
└── payload/snapshot privado (nova capacidade)
    └── evento Fingerprint canônico
        ├── observação de identidade técnica (existente, evoluída)
        ├── contexto browser/device/rede/geografia
        ├── sinais técnicos versionados
        ├── métricas velocity por escopo/janela
        └── claims e vínculos de ocorrência
            └── ocorrência browser independente (jornada)
                └── futuras relações autorizadas com Application/Contact
```

**Evento FP canônico:** tenant, conexão de provedor, environment, chave do evento, timestamp do provedor, timestamp de recebimento, validação e referência às revisões. Chave única deve separar contas/ambientes dentro do tenant; não usar apenas região como namespace universal. Definir chave natural uma vez e reutilizar FKs locais.

**Snapshot/revisão:** source_record, API format/version, received_at, digest de origem, versão do adaptador, versão do contrato normalizado, origem API/webhook/browser, disponibilidade e referência ao conteúdo privado. Reprocessar um raw com outro adaptador não é novo evento externo.

**Identidade:** manter visitor_id_hmac escopado e acrescentar identificação da chave HMAC/algoritmo para rotação controlada. HMAC não permite recuperar request cru para chamar a API posteriormente: se essa capacidade for necessária, manter identificador recuperável criptografado numa fronteira privada ou uma referência equivalente. Nunca enviar segredo do provedor ao browser.

**Contexto:** fixar os atributos do momento do evento; o visitor não deve ter um único device/localização mutável que reescreva o passado. Projetar “último contexto conhecido” separadamente. Na geografia, cidade precisa de país/subdivisão no grão; HMAC apenas do nome não identifica univocamente cidades homônimas.

**Sinais:** usar campos tipados para o conjunto estável e consultado, com objeto JSONB de detalhes validado e versionado. Não criar um EAV universal para todo o produto. Caso haja tabela por sinal, chave composta por evento+revisão+sinal e catálogo fechado de tipos; índices direcionados aos acessos medidos.

Cada sinal deve distinguir: valor recebido, não retornado, erro do produto e não aplicável quando houver evidência. Não inventar “não contratado” a partir de campo ausente. Conservar código de erro e plataforma quando disponíveis. Não converter ausência em false/zero.

**Velocity:** relação específica com evento/revisão, métrica, escopo e janela em segundos, valor e disponibilidade; unique nesses componentes. Não é contagem da nossa jornada e não deve alimentar diretamente o denominador de conversão.

**Claims e vínculos:** linked_id e tags.event_id são evidências correlacionáveis, não FKs confiáveis recebidas do cliente. Confirmar organização/origem/ocorrência, registrar conflitos e permitir vínculo pendente. Uma observação de cache pode referenciar identificação anterior sem reutilizar todos os sinais antigos como contexto atual.

## 5. Views úteis para o primeiro recorte

- `fp_event_latest`: última revisão elegível por evento, com proveniência e versão; política explícita de ordenação.
- `fp_identification_coverage`: ocorrências com/sem FP, cache vs consulta nova, erros e tempo até enriquecimento. Denominador vem da jornada, não apenas do FP.
- `fp_context_by_page`: device/browser/rede/geografia por ocorrência, informando idade do sinal e ausência.
- `fp_signal_distribution`: resultados por sinal e disponíveis/desconhecidos, evitando ler null como “seguro”.
- `fp_visitor_observed_history`: eventos e contextos daquele identificador técnico; não chamar de histórico completo de uma pessoa.

Começar com views comuns e índices por tenant/evento/tempo/visitor. Materializar apenas consultas medidas. Nenhuma dessas views gera conversão sozinha: depende de fatos posteriores e seus contratos.

## 6. Plano de correção priorizado

### A. Corrigir fidelidade dos campos já permitidos

Adaptadores legado/V4 separados, bot/ASN/SDK/replay/confidence version/first-seen, tratamento equivalente de tags. Acrescentar fixtures sintéticas estruturalmente fiéis às amostras; não versionar payloads reais em testes. Preservar filtros de conteúdo e a fase operacional. Validar equivalência semântica dos dois envelopes sem exigir igualdade em campos que o provedor não equivalha.

### B. Corrigir o modelo antes de ampliar ingestão

Evento canônico separado de ocorrência, snapshot separado de revisão derivada, clocks com escopo, rotação HMAC, origem/qualidade por campo, conflito de revisão e recuperação de concorrência. Manter identities/observations/claims já existentes onde cumprem esses papéis; não criar outra cópia concorrente da mesma entidade.

### C. Ampliar contexto de forma deliberada

Priorizar timezone/radius, rede, confiança e métodos de VPN/proxy, incognito/Tor/tampering, velocity e disponibilidade dos produtos. Separar armazenamento privado e projeções de leitura. Alterar contrato e testes juntos; retenção/acesso do raw exigem definição explícita, não inferência a partir da autorização para salvar amostras locais.

### D. Provar o ciclo

Provas mínimas: formatos reais sintéticos; sinal false vs ausente vs erro; erro de identification sem perder evento de origem; IPv4+IPv6; cache sem nova identificação; duas ocorrências para mesmo visitor; dois envelopes para mesmo evento; A→B→A ambíguo; remoção explícita; concorrência/retry; rotação de chave; isolamento por tenant; nenhum Contact/mensagem/CAPI criado pela ingestão FP.

O modelo de origem deve prever erro ou ausência de identificação sem exigir visitorId para registrar o recebimento. O adaptador atual rejeita objetos sem identificação válida. Confirmar shapes oficiais de erro e fixtures antes de suportá-los em código.

## Escopo desta entrega

Criados relatório e inventário de campos. Prova local restrita à função pura de normalização. Sem escrita em banco, importação, mudança na coleta CP, alteração de regras comerciais ou envio externo. As mudanças de contrato/modelo acima permanecem propostas; as perdas observadas estão documentadas para orientar a primeira implementação.
