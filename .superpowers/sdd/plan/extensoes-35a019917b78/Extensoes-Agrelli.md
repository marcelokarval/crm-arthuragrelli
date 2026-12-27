# CRM Agrelli — extensões do PGlite

**Decisão:** usar somente PostgreSQL embarcado (PGlite). “Externa” no catálogo significa módulo distribuído à parte, não servidor, processo ou serviço do Supabase.[1]

## O que foi exercitado

PGlite 0.6.3, `@electric-sql/pglite-pgmq` e `@electric-sql/pglite-pgvector` 0.1.3 como dependências diretas. Os módulos são registrados a cada abertura. `installExtensions(db)` é uma etapa explícita e transacional em `lib/persistence/extensions.ts`. O ensaio foi local e descartável. Não houve ativação de workers ou migração do banco de produção.

| Módulo | Utilidade | Prova neste candidato |
|---|---|---|
| vector 0.8.7 | Recuperar conhecimento para os agentes | Cosseno, 1.536 dimensões, IVFFlat e reabertura. Dois vetores opostos com uma lista podem falhar por norma zero; validar a amostra antes de dimensionar o índice. |
| pgmq 1.13.0 | Distribuir trabalho persistente entre workers | Rollback, confirmação, reserva, reentrega por expiração antecipada, arquivo e reabertura. Não prova entrega externa exatamente uma vez. |
| pg_trgm 1.6 | Buscar nomes semelhantes | Busca com `%` e criação de índice GIN. |
| pgcrypto 1.4 | Operações criptográficas necessárias ao CRM | Bytes aleatórios e ciclo de cifrar/decifrar em dados sintéticos. Não define onde guardar chaves. |
| UUID nativo | IDs internos | `gen_random_uuid()` v4; sem `uuid-ossp` adicional. |

## Outras candidatas, sem instalação ou habilitação nesta etapa

A ordem e os casos de uso são recomendações para o CRM. A distribuição e as funções constam no catálogo oficial.[1]

| Prioridade | Candidata | Distribuição | Aplicação e teste antes de adotar |
|---|---|---|---|
| Alta | unaccent | incluída | Buscar João por Joao com pg_trgm; preservar grafia original e medir precisão. |
| Alta | btree_gist | incluída | Impedir horários sobrepostos por organização e closer mediante restrição de exclusão; permitir agendas diferentes. |
| Alta | pgTAP | pacote separado, só testes | Validar políticas e privilégios entre organizações, triggers e migrações sem substituir testes no consumidor. |
| Média | amcheck | incluída | Conferir integridade de índices após restauração, sem confundir com prova de recuperação funcional. |
| Média | pg_stat_statements | incluída | Medir consultas caras de funil e inbox. Validar coleta e custo no runtime WASM antes de depender dela. |
| Média | pg_ivm | pacote separado | Atualizar agregados do funil; medir custo por escrita e conferir contra recálculo completo. |
| Média | ltree | incluída | Organizar temas da base de conhecimento e consultar subárvores, sem transformar hierarquia em permissão. |
| Condicional | citext | incluída | Comparar chaves sem distinguir caixa apenas onde a regra permitir; não inferir mesma pessoa por e-mail. |
| Condicional | fuzzystrmatch | incluída | Sugerir possíveis duplicatas à revisão humana; comparar ganho sobre pg_trgm. |
| Condicional | live | plugin incluído | Reagir a consultas locais no proprietário. Não substitui entrega autorizada, cursores e reconexão entre processos. |

## PGMQ: limite de integração

A janela de invisibilidade protege a leitura temporariamente; a mensagem pode reaparecer. A API documenta leitura e arquivamento.[2] Para SMS, WhatsApp, e-mail ou qualquer efeito externo, manter ID de operação, organização, autorização, controle de geração e recibo. Em resultado incerto, consultar o recibo antes de reenviar. Usar referências mínimas, não o conteúdo privado da conversa. Não operar dois consumidores concorrentes para o mesmo efeito na transição.

O módulo PGMQ é distribuído pela Electric para o PGlite.[4] Os critérios de publicação e fechamento global continuam separados do aceite de F1.02.

## Sources

[1] https://pglite.dev/extensions — PGlite — extensões
[2] https://pgmq.github.io/pgmq — PGMQ — filas PostgreSQL
[4] https://registry.npmjs.org/@electric-sql%2fpglite-pgmq/0.1.3 — PGMQ para PGlite 0.1.3
