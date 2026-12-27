# Fase 1 — escopo recuperado, dados atuais e sequência de execução

> **[Direção da Plataforma Agrelli](plataforma/VISAO.md)** — A visão aprovada da plataforma amplia o produto, não os efeitos autorizados nesta fase.

**Status:** vigente para a fase local atual  
**Data:** 2026-09-15  
**Owner:** Jornada Agrelli / DeskcommCRM

## Decisão de escopo

A Fase 1 atual termina em **Fingerprint → URL/atribuição → VSL2 → página do formulário**.

Ela não importa respostas Typeform, não cria Contacts, Applications ou CRM leads, não envia mensagens e não aciona Meta CAPI ou Google conversion. Essas ações exigem nova autorização humana e uma fase própria.

O script histórico de Typeform permanece como fonte de inspeção, não como procedimento vigente. A elegibilidade de CAPI pós-formulário depende da decisão G5 da plataforma e de autorização específica; não inferir um gatilho de submissão ou qualificação.

## Incidente de escopo e recuperação

Uma execução anterior consultou Typeform e promoveu localmente registros de resposta e Contact antes de a fase ser autorizada. A descoberta técnica foi útil — o formulário carrega Fingerprint em campo oculto —, mas a promoção estava fora da fronteira atual.

Foi feito rollback local e rastreável, usando a própria linhagem do importador:

- 54 eventos de jornada com namespace Typeform removidos;
- 54 source records Typeform removidos;
- 50 Contacts locais de source Typeform removidos;
- nenhum dado Fingerprint foi removido;
- nenhum provider recebeu escrita; nenhuma mensagem, CAPI ou conversão foi enviada.

Typeform permanece documentado como **fonte futura**, não como ingestão ativa desta fase.

## Dados implementados e exibíveis agora

### Fonte e lineage

- agrelli_source.source_records: um fato minimizado por request Fingerprint; HMAC para request e visitor; origem e horário auditáveis.
- agrelli_identity.visitor_identities: identidade técnica do provider/dispositivo. Não é pessoa, Lead ou Contact.
- agrelli_identity.fingerprint_observations: confiança e retorno do provider por observação.
- agrelli_journey.events: navegação e atribuição; o dashboard lê somente eventos dos últimos sete dias.

### Semântica dos reenvios

Na projeção v1, o mesmo `requestId` guarda o fato base e reenvios do analytics são revisões de atributos, sem novo fato no denominador de página. No FP360, evento e chegada são grãos distintos; chegada exige evidência própria do CP e replay não cria chegada. Ver [contrato de contexto](fingerprint-context-contract.md#evolução-360-autorizada--02102026).

### Campos enriquecidos disponíveis sem PII

- caminho de página minimizado;
- source/medium legíveis somente se pertencerem ao vocabulário fechado; campanha, conteúdo/criativo, termo e identificador UTM livres ficam em HMAC com qualidade `hashed`, não legíveis até resolução por mapeamento confiável autorizado;
- device/browser/OS;
- cidade, subdivisão e país aproximados enviados pelo provider;
- rede, proxy, VPN, datacenter, bot e suspect score quando fornecidos;
- confiança, visitante já visto pelo provider e janela temporal técnica;
- contrato de importação e provider environment para proveniência.

A UI deve apresentar esses campos como **contexto técnico**, sem afirmar campanha ou criativo não resolvidos; o exemplo de criativo legível era uma intenção de leitura futura, não uma capacidade comprovada da ingestão minimizada. Nunca substituí-los por uma falsa pessoa nem renderizar IDs crus.

## Filtros analíticos já válidos

- Funil VSL2: objetivo **Contact**, CTA aberto; não usar hipótese de botão oculto.
- Funil VSL3: futuro, objetivo **SQL**, CTA temporizado; manter isolado até dados próprios.
- /inscrever-wh-td-v1 e /checkout-wh: tráfego residual/legado monitorado; não descartado e não incluído no denominador do VSL2.
- Janela do dashboard: rolling 7 dias calculada no banco, não pelo tamanho do lote importado.

## Próxima sequência deliberada

1. Consolidar no cockpit a leitura rica de Fingerprint por visitor técnico: device/browser, geografia aproximada, criativo, campanha, segurança e reenvios.
2. Criar read models de campanha, canal, criativo e custo de mídia em fonte própria, sem copiar spend para eventos de jornada.
3. Só após aprovação humana: fase de Typeform, com Application como fato imutável, reconciliação de Contact e controles de PII/LGPD.
4. Só após aprovação humana específica: mensageria, CAPI e conversões externas.

## Gates

- consultas de read model sempre tenant-scoped e loopback local;
- nenhum payload ou PII bruto em logs, snapshots ou artefatos;
- typecheck, teste de read model, navegação e diff-check antes de apresentar mudança;
- dashboard em 3020 e CP V2 em 3021 verificados independentemente.


## Adendo de implementação 360 — 02/10/2026

A [modelagem 360](fingerprint/modelagem-360-dag-2026-10-02.md) foi autorizada para implementação local. Seu [contrato de preservação e exposição](fingerprint-context-contract.md#evolução-360-autorizada--02102026) permite corpo integral apenas em artefato criptografado privado. O gate anterior sobre payload bruto continua valendo para logs, snapshots de teste, documentação e consumidores. Chegadas passam a exigir evidência própria: a associação histórica request = navegação deste documento não é regra universal da nova trilha. Escopo comercial, importação real e ativação produtiva permanecem sujeitos às fronteiras já registradas.

## Visão de produto ampliada — 02/10/2026

A [Jornada com cockpit, canvas e investigação integrada](../architecture/agrelli-jornada-canvas.md) conecta conceitualmente pré-formulário, Typeform, qualificação, temperatura e evolução comercial. A Fase 1 continua sendo um recorte de execução; não limita o produto a uma tela nem ativa integrações futuras. A proposta registra React Flow e a referência Insoftex escolhida pelo usuário.
