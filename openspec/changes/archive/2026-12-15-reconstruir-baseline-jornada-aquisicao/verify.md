# Verificação documental — baseline da Jornada de Aquisição

## Candidate

a98667fbb8577a495ca033468fb1c9ca93960d1135432ff8f99d8a12026cfe81

## Mandatory checks

- [x] structural
- [x] tests
- [x] review

## Overall Decision

- [x] PASS

## Evidence and outstanding gaps

- Base e HEAD `b1de2084e21543a96a458cdefae30a4cbb7846ca`; pacote revisado de 13 arquivos, SHA-256 agregado `147b0a4f3e775f40ba623e41a4b59cd3488ea64d4f412f24416c65873c179c21`. `candidate`, `openspec validate --strict --no-interactive` e `planning --repo` passaram no recorte exato.
- Revisão independente: `ses_d88653a5effelYJHC661zuSXV1` qualificou os 24 pares R2 como testes de política documental, com ressalva de escopo. `ses_d88610137ffe4E4P2W02Yv4S3n` aprovou conformidade e qualidade de R3 sobre o digest acima, confirmou o delta exclusivo de `Inputs` e a preservação das provas. A Lead aprovou o fechamento documental nesse recorte. Os pareceres são recebidos da coordenação; este relatório não é o parecer independente.
- Da raiz Git, executar `c=openspec/changes/reconstruir-baseline-jornada-aquisicao; python3 -B "$c/cotejo.py" --repo "$PWD" --change "$PWD/$c"`. Rodada de fechamento: exit 0, dez recusas de proveniência/disposição em 1.1, 24/24 pares documentais (10 FM, 8 AP, 6 IV), 48 cláusulas, 126 excertos e 151 entradas recapturadas. O campo `red` de [evidence.json](evidence.json) refere-se a **contrastes documentais recusados pelo comparador em memória**, não a TDD, erro do processo ou reprodução de produto. A [rubrica](confrontos.md) e a [prova](prova-documental.md) dão a fonte, a condição, a consequência e o limite de cada par; `plan.md` congela os hashes dos complementos.
- O aceite cobre o mapa histórico e os contratos recuperados, com as quatro tarefas documentais concluídas. Operação no tenant, uso de provider, efeitos M3 e escala permanecem fora do recorte; os 25 destinos operacionais continuam no checklist próprio. Atas e caracterizações antigas não passam a ser prova dos bytes atuais do produto.
- Capacidades candidatas a sincronização: `jornada-fontes-e-metricas`, `jornada-apresentacao` e `jornada-inteligencia-e-visoes`. Na inspeção atual não existiam `openspec/specs/<capacidade>/spec.md` ou deltas ativos concorrentes para esses três nomes. A proteção é temporal: repetir a checagem no ato, interromper se um destino ou delta concorrente aparecer e revisar compatibilidade antes de qualquer escrita. Sincronização e archive dependem da revisão integrada; não ocorreram neste fechamento.
- O digest Bridge é vinculado aos caminhos pré-archive, incluindo seu diretório. Preservar este recibo como histórico. Uma checagem de equivalência posterior deverá comparar, para cada caminho relativo ao pacote, os hashes dos bytes com o snapshot anterior e verificar o conteúdo promovido no destino das specs. Um digest diferente apenas pela nova localização não substitui essa comparação.
