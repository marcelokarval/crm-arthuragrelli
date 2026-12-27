# Runbooks propostos — operação e incidentes

[Plataforma Agrelli](README.md) · [Decisões e pendências](../../../openspec/changes/consolidar-plataforma-agrelli/design.md) · Contrato-alvo, não atestado de produção.

Procedimentos de destino. Não são comandos já disponíveis. Operador inicia em modo de leitura e escala efeitos fora de seu mandato. Toda ocorrência recebe correlação, responsável técnico, impacto, alcance, próxima verificação e registro de recuperação. Não copiar payload bruto, secrets ou dados de clientes no chamado.

Preparação e reabertura do [DEV nativo](README.md#dev-nativo-em-pglite) não envolvem importar origem, pacote offline ou corte de banco. Para mudança futura de escritor de canal, seguir [transição por rota](TRANSICAO.md#transição-futura-por-rota-de-canal), com autorização própria.

## R1 — Capacidade indisponível

Na Central de Integrações identificar conta, versão, último sucesso, lag, erros e idade da fila. Distinguir credencial inválida, escopo negado, limite de API e transporte. Suspender somente a capacidade afetada quando autorizado. Não tentar renovar credencial em loop. Após correção, usar leitura autenticada mínima no mesmo recurso, conferir posição e escoamento. Notificar recuperação com evidência; uma página de health não basta.

## R2 — Resposta possivelmente enviada

Abrir intenção e tentativas na auditoria, congelar reenvio e buscar pela chave aceita, referência e rota original. Verificar conta, conversa, audiência, objeto e conteúdo aprovado. Um resultado inequívoco conclui o recibo; ausência em página incompleta não comprova falha. Em incerteza, manter pendente com responsável humano. Só uma prova de não execução e nova validação permitem repetir. Nunca alternar automaticamente entre público e privado.

## R3 — Mensagem ou nota em escopo incorreto

Conter automação na rota, preservar evidência privada, informar supervisão e privacidade. Conferir autor, origem, vínculos de identidade, estado de handoff, revisão, notificações e exposição no histórico. Não reproduzir o incidente com contato verdadeiro. Corrigir a origem da classificação, invalidar derivados, provar o caso positivo e o vizinho negativo. Retomar apenas após revisão e liberação do dono.

## R4 — Fila parada ou dono de dados indisponível

Comparar posição de ingestão, reserva, prazo, geração e última conclusão. Distinguir bloqueio SQL de atraso do provedor. No PGlite, não levantar segundo proprietário do diretório. Se houver perda de exclusividade, interromper escritas, verificar volume, versão e proprietário efetivo. Só retomar no volume PGlite verificado. Não buscar outro banco. Recuperar apenas reservas vencidas com geração nova; conciliar separadamente intenções externas. Confirmar que a fila escoa e o histórico não vira entrada nova.

## R5 — Restauração

Em ambiente autorizado e isolado, bloquear escritores e saída externa. Conferir identificação, integridade e compatibilidade do conjunto de dados e objetos. Abrir com a versão esperada, aplicar a transformação aprovada, comparar chaves e valores por organização, verificar ACL, consentimentos, documentos e recibos. Testar reinício e consultar como dois atores distintos. Medir tempo e perda. Falha mantém o destino isolado; nenhuma promoção por recuperação parcial.

No DEV, a prova usa estado nativo e sintético do PGlite. Reabertura limpa não é restauro nem prova de recuperação abrupta. Antes de admitir a base restaurada em uma prova de acesso, conferir revogações e vigência da sessão, do vínculo e do fator; sem prova atual, manter a capacidade indisponível. [G3](../../../openspec/changes/consolidar-plataforma-agrelli/design.md#g3--identidade-sessão-mfa-e-objetos-no-dev).

## R6 — Agente não respondeu

No CRM separar evento recebido, pedido criado, admissão, turno, resultado, aprovação e publicação. Procurar a primeira ausência de evidência. Turno admitido não autoriza segunda chamada a outro motor. Se a rota for `external` e não houver recibo, preservar obrigação e acionar equipe sem inventar entrega. Validar retorno no mesmo solicitante e audiência, registrar falha resolvida e manter o canal público suspenso se a prova foi apenas privada.

No [piloto privado de Yasmim](YASMIM.md#fluxo-completo-do-copiloto), conciliar na rota direta e no mesmo turno, chave e geração. Se não houver atestado da configuração efetiva ou recibo consultável, manter a pendência com o responsável humano; não trocar de motor. O piloto não cria trabalho de entrega, despacho ou envio.

[Transição e reversão](TRANSICAO.md) · [Critérios de promoção](TESTES.md).

## R7 — Conexão perdida durante mutação

Correlacionar a tentativa, escopo autorizado, revisão, chave e geração do serviço. Reestabelecer sessão autenticada com a **mesma autoridade**. Consultar recibo antes de qualquer repetição. Se confirmado, retornar o resultado permitido; se divergente, abrir conflito; se indeterminado, manter pendência com responsável. Não abrir outro adaptador para tentar descobrir o resultado. Se a posição do feed for inválida, refazer snapshot filtrado sem reexecutar comandos. A [substituição de dependências](MIGRACAO.md#dev-nativo--schema-e-substituição-por-consumidor) e a transferência externa de canal são operações separadas da reconexão.
