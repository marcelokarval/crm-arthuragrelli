# PRD — jornadas, resultados e critérios de produto

[Plataforma Agrelli](README.md) · [Decisões e pendências](../../../openspec/changes/consolidar-plataforma-agrelli/design.md) · Contrato-alvo, não atestado de produção.

## Problema e públicos

O atendente alterna entre sistemas para decidir como responder. O gestor não distingue rapidamente o que foi solicitado do que foi entregue. O administrador recebe a mesma recusa que protegeria um cliente. O cliente repete informações quando muda de canal. O produto precisa reduzir essas quatro fricções sem elevar o acesso da persona pública.

## Jornadas de referência

Os exemplos descrevem resultados de produto. O [mapa de entradas e lacunas](VISAO.md#entradas-de-operador-e-admin-dos-doze-percursos) distingue o trecho reaproveitável no dashboard, o dono e as provas pendentes. Em J3, [submissão, avaliação e demanda são contratos separados](VISAO.md#entradas-de-operador-e-admin-dos-doze-percursos), sem importar dados nem autorizar regra comercial ausente. O pré-formulário permanece independente desses gates.

**J1 — Primeiro contato.** Uma pessoa pergunta sobre o Captador no direct. Exibir histórico daquela conta, sem formulário obrigatório. Uma resposta geral pode existir sem identificação humana consolidada. Se houver candidatos incompatíveis, mostrar ao operador o motivo da incerteza e pedir apenas o dado indispensável. Aceite: nenhuma pergunta financeira repetida com resposta válida conhecida; nenhuma qualificação inventada quando a identidade é parcial.

**J2 — Operador pede ajuda.** No atendimento assumido, o operador abre “Perguntar à Yasmim”, vê a indicação “Somente equipe” e solicita resumo. A resposta indica fatos, pendências e ponto incerto. “Preparar resposta” cria outro objeto revisável. Aceite: fechar a conversa, revogar o operador ou trocar a demanda invalida a aprovação pendente; ao cliente não chega a troca interna. A indicação de privacidade permanece visível ao reduzir a janela ou navegar por teclado.

**J3 — Comercial.** Uma reaplicação muda as respostas. Mostrar lado a lado versão, regra, origem e momento da avaliação. A equipe escolhe o registro relevante sem apagar o anterior. Aceite: distinguir DQ, Lead, MQL, MQLS e SQL; temperatura é independente; SQL requer validação explícita. Para o fluxo Z10K com MQL/MQLS, preservar a etapa de SMS DEF anterior à agenda conforme roteiro vigente. Ausência de evidência da etapa não autoriza pular para agendamento automático.

**J4 — Fechamento e pós-venda.** Reunião remarcada não conta como outra pessoa. O fechamento alimenta valor contratado, pagamento confirmado alimenta caixa e matrícula comprova vínculo educacional. Aceite: vendedor distingue sem reunião, ausência e cancelamento; cliente com parcela pendente não é declarado inadimplente sem regra e fonte válidas. Suporte público aponta a `contato-omitido@example.invalid` sem revelar que a pessoa é aluna.

**J5 — Administração.** Filtrar agente, conta, canal e operação. Ver o estado declarado, o resultado do último teste e a data da evidência real. Revogar capacidade de envio mantendo diagnóstico. Aceite: o trabalho já preparado passa por nova validação e a tela explica o veto sem exibir segredo.

**J6 — Operação incerta.** Após um timeout, exibir “Aguardando confirmação”, responsável e último resultado. Não oferecer repetir como ação normal até conciliação. Quando confirmado, atualizar a mesma linha, nunca emitir uma segunda entrega. Um evento sem prova de origem não aparece como recebimento válido.

## Experiência e qualidade

Preservar Inbox, Jornada, CRM, Agenda, Agentes e Auditoria como entradas. Separar visualmente conversa, ajuda privada e revisão. Estado vazio, restrito, parcial, vencido e indisponível têm mensagens diferentes. Em reconexão, recuperar a partir da última posição confirmada. Mostrar a fonte e atualização em vez de um sinal verde genérico. Nada de totais fictícios ou nomes reais em material de teste.

| Indicador | Unidade e cálculo | Condição de leitura |
|---|---|---|
| Primeira resposta pública | Primeira saída confirmada menos primeiro inbound elegível por episódio | Exibir pendentes separadamente; nota não conta. |
| Uso de rascunhos | Rascunhos aceitos, com e sem edição, sobre os revisados | Versões substituídas não contam duas vezes. |
| Continuidade | Perguntas repetidas indevidamente sobre turnos avaliáveis | Amostra revista por domínio, idioma e canal. |
| Obrigações | Demandas abertas sem próximo passo e compromissos vencidos | Indicar responsável e posição dos dados. |
| Integridade | Duplicidades de efeito, divergências e incidentes de privacidade | Qualquer caso confirmado impede expansão do escopo afetado. |
| Gasto e retorno | Gasto por conta e moeda; contratos e entradas de caixa em séries separadas | Exibir coorte, fuso, janela e cobertura. Não misturar moedas. |

Aprovar limites de desempenho com medições, não por estimativa. Os marcos são M1 independência, M2 integração, M3 inteligência, M4 copiloto e M5 operação governada. A [estratégia de testes](TESTES.md) condiciona cada promoção. Não há autorização de envio, importação ou nova coleta neste documento.
