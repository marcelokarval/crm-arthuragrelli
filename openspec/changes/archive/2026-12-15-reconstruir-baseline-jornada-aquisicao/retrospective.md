# Retrospectiva — reconstruir-baseline-jornada-aquisicao

## Evidence

- Base e HEAD: `b1de2084e21543a96a458cdefae30a4cbb7846ca`. Candidato pré-archive: `a98667fbb8577a495ca033468fb1c9ca93960d1135432ff8f99d8a12026cfe81`.
- `openspec validate --strict --no-interactive`, `planning`, `candidate` e o cotejo documental passaram. O primeiro `verify` retornou `status: ok` no candidato acima antes da escrita deste relatório. A revalidação seguinte deve usar os mesmos argumentos e o mesmo candidato.
- A revisão `ses_d88653a5effelYJHC661zuSXV1` qualificou os 24 pares documentais de R2, com ressalva de escopo. `ses_d88610137ffe4E4P2W02Yv4S3n` aprovou conformidade e qualidade de R3 nos bytes acima e confirmou o delta exclusivo de `Inputs`. O aceite integrado da Lead autorizou este fechamento documental.
- As tarefas `1.1`–`1.4` estão completas no recorte documental. O cotejo registrou 24 pares, 48 cláusulas, 126 excertos, 151 entradas congeladas e dez contrastes de proveniência. Os 25 destinos operacionais permanecem no checklist próprio; escala, efeitos M3 e provas no tenant não são resultados desta reconstrução.

## Wins, misses and plan deviations

O mapa preserva os 55 contratos J, 30 documentos Txx mais T01, os 41 itens anteriores e os 25 destinos operacionais sem fila duplicada. Os recibos de J021, J046 e SQL-B preservam seus limites históricos. A fronteira de 1.2 foi esclarecida após R2: os dois guias de métricas foram reconciliados sob mandato documental irmão antes da recaptura, e entraram em 1.2 somente como leitura congelada.

A primeira prova aceitava cláusulas adulteradas com o mesmo ID porque comparava vetores literais e selava os bytes sem testar o significado das cláusulas. A primeira correção eliminou essa autocomparação, mas ainda permitia trocar condições decisivas de fonte, operadores ou disposições históricas. O reaceite vinculou condições e resultados reais a trechos precisos, acrescentou contraprovas que preservam o ID e recusou as mutações antes da checagem de frescor. O cotejo humano explicita onde dados, ata e contrato têm alcances diferentes. Essa técnica é de verificação documental, não substitui teste de produto nem interpretação independente quando os contratos ou fontes mudarem.

## Capability and execution mode

| Capacidade | Nome nativo observado | Modo | Estado | Evidência |
|---|---|---|---|---|
| Planejamento | `writing-plans`, `openspec-ff-change` | Direto | Usado | Artefatos e microcontratos no `plan.md`. |
| Aplicação | `openspec-apply-change`, `executing-plans` | Direto e serial | Usado | Quatro tarefas, com leitura por `sourcePath` e linha no CLI. |
| TDD de produto | — | — | Não aplicável | Aplicação documental, sem edição ou execução de produto. Controles negativos foram mutações de texto em memória. |
| Revisão | `ses_d88653a5effelYJHC661zuSXV1`, `ses_d88610137ffe4E4P2W02Yv4S3n` | Independente, coordenada pela Lead | Usada | Qualificação R2 e parecer R3 vinculados ao mesmo escopo, com ressalva reconciliada em R3. |
| Workspace | Checkout CRM existente | `feat/agrelli-persistencia` | Usado | Worktree e estado Git permaneceram intocados. |

## Surprises and follow-up

- Usar o manifesto como identidade de bytes, nunca como prova semântica. Ao mudar uma fonte compartilhada, validar primeiro as contraprovas discriminantes e capturar novamente o candidato adequado. Ausência dos logs visuais primários e da governança externa manteve o cotejo restrito a fontes, asserções e atas acessíveis.
- Sincronização é elegível no recorte validado, mas ainda não autorizada nesta fase. A Lead deve reconfirmar no momento da ação os destinos `jornada-fontes-e-metricas`, `jornada-apresentacao` e `jornada-inteligencia-e-visoes`, que estavam ausentes no catálogo e sem delta ativo homônimo na checagem de fechamento. Se houver colisão, comparar requisitos antes de escrever; não sobrepor por inferência.
- O `verify` é do caminho pré-archive. Para reproduzir a identidade do pacote ou conferir equivalência após uma movimentação autorizada, executar o comando abaixo no diretório raiz do CRM apontando ao pacote resolvido. Comparar a lista de hashes por caminho interno antes/depois; o agregado de inventário usa o caminho relativo à raiz do CRM e por isso pode mudar no archive sem alteração dos bytes. Conferir também o conteúdo sincronizado no novo destino das três specs; o relatório histórico não prova o que foi promovido.

```bash
python3 -B - /diretorio/resolvido/da/mudanca <<'PY'
from hashlib import sha256
from pathlib import Path
import sys
repo = Path.cwd().resolve()
change = Path(sys.argv[1]).resolve()
payload = bytearray()
for path in sorted(p for p in change.rglob('*') if p.is_file()):
    digest = sha256(path.read_bytes()).hexdigest()
    print(f'{digest}\t{path.relative_to(change)}')
    payload.extend(f'{path.relative_to(repo)}\t{digest}\n'.encode('utf-8'))
print('agregado:', sha256(payload).hexdigest())
PY
```
