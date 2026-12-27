# Correção documental R3 — papel efetivo no Meta Ads

Recorte `AC-IA-COMP-FAMILIAS-GUARD`. Partida: candidato Bridge `72b97418c665fca6c67b2f087808e1f15029591138575314faad4acea1a48248`, pacote `d10d0aae6db9f0479d1da7ef442ac9afaafd9b2dd1a13c07892f3087d43dfb19`, base e HEAD `b1de2084e21543a96a458cdefae30a4cbb7846ca`. O único residual da revisão desta rodada é o papel efetivo de suporte. Os recibos anteriores permanecem intactos; a observação «manager em suporte não» da [correção 2](prova-correcao-2.md) se referia a uma entrada sintética do predicado isolado, não a um papel efetivamente entregue à página pelo resolver. Antes da correção, a injeção de um resolver que mudava `full` para `viewer` nem atingia o verificador: zero leituras do arquivo e resultado verde.

## Cotejo do fluxo vigente

`lib/impersonate/support.ts` declara `full` e `support_readonly`. Em `lib/auth/server.ts`, `resolveActiveOrg` resolve suporte ativo **antes** de consultar cookie ou vínculo: `full` entrega `admin`, `support_readonly` entrega `viewer`. Em `app/app/ads/meta/page.tsx`, o guard vem antes da consulta de conexão; exige papel efetivo manager ou superior, ou plataforma fora de suporte. O CTA no estado sem conexão exige papel efetivo admin ou a via independente de administrador de plataforma fora de suporte.

| Entrada sintética | Papel efetivo | Resultado documental de Meta Ads sem conexão |
|---|---|---|
| Vínculo manager comum, sem suporte | `manager` | Acessa o estado sem conexão, sem link |
| Vínculo admin, sem suporte | `admin` | Acessa e recebe o link pela via do papel |
| Plataforma fora de suporte, vínculo manager | `manager` | Acessa e recebe o link pela via independente |
| Suporte ativo `full`, vínculo sintético manager | `admin` | Acessa e recebe o link pela via do papel efetivo |
| Suporte ativo `support_readonly`, mesmo vínculo | `viewer` | Redireciona `/403` antes do estado sem conexão |

O verificador avalia, em memória, o trecho extraído do resolver e o fluxo extraído da página até imediatamente antes de `createAdminClient`, seguido do predicado do link. Ator, suporte, vínculo, cookie e redirect são sintéticos. Para os dois suportes, o contador de leituras de cookie é **zero**; fora de suporte, o vínculo vem da resolução da organização ativa. O link permanece ligado ao `podeConectar` no consumidor. A negação separada de `/admin` continua cotejada com `app/admin/(protected)/layout.tsx` e `lib/auth/requirePlatformAdmin.ts`; não decorre do papel efetivo na página de Meta Ads. Isso não executa layout, provider, consulta de conexão, sessão real ou browser.

## Reprodução e resultado

Na raiz Git do CRM, em Node/TypeScript já disponíveis. Após eventual archive autorizado, trocar `D` para a pasta arquivada: o verificador acha a raiz Git, e os auxiliares são resolvidos a partir do próprio pacote. O replay simulou as duas posições e obteve a mesma saída para o caso íntegro, sem mover arquivos.

```sh
set -euo pipefail
D=openspec/changes/reconstruir-baseline-identidade-analitica
node "$D/prova-documental.cjs" | sha256sum
node "$D/replay-revisao.cjs" | sha256sum
```

Execuções com exit 0: prova documental `ebd30a4d92f93128316f84cc80bdf6cde411c9aa8ba1a8df65261f205d75b63f` (21 pares, 42 contrastes e 74 fontes lidas); replay `82f628d37752bf2eaa759302e76a0f528babebc4acbdf0a68b6e7d9436c23d5b` (29 contraprovas). Novo recorte do replay, rejeitado por asserções específicas antes de verificação de hash:

```text
Delta Meta Ads perde a via independente de plataforma: recusado — COMP-FAMILIAS-GUARD THEN: condição/resultado não concorda com a relação qualificada
Delta conserva a antiga suposição manager em suporte: recusado — COMP-FAMILIAS-GUARD THEN: condição/resultado não concorda com a relação qualificada
Resolver deixa suporte full como manager: recusado — suporte full não projetou admin com link antes do vínculo
Resolver eleva suporte somente leitura a admin: recusado — suporte somente leitura não foi negado antes do estado sem conexão
Página admite viewer de suporte no estado sem conexão: recusado — suporte somente leitura não foi negado antes do estado sem conexão
Página oferece CTA a manager comum: recusado — manager sem plataforma obteve link ou foi bloqueado
Página retira a via independente de plataforma: recusado — via independente de plataforma divergiu
Layout /admin perde negação separada: recusado — negação de plataforma não interrompe saída
```

O manifesto vincula 119 caminhos, incluindo as fontes novas `lib/auth/server.ts`, `lib/auth/types.ts` e `lib/impersonate/support.ts`. As 87 origens, os nove resíduos, os outros cenários e o histórico permanecem. **2.1 continua aberta para revisão independente do novo digest**, sem `verify`, sync, retrospectiva ou archive.
