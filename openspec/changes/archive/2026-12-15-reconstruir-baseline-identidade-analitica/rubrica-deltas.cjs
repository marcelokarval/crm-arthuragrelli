// Gramática editorial fechada, por consequência: não é um interpretador de prosa.
// Cada regra consome a cláusula inteira, inclusive conectivos e negações.
// O cotejo da fonte/consumidor é independente e está em prova-documental.cjs.
const assert=require('node:assert/strict');
const rubric={
  'MODO-TENANT': [
    /^o modo está ausente e o usuário autorizado abre o Inbox ou navega no tenant$/,
    /^o shell converte o modo em Analítico e mudar tema sem trocar de página preserva o conteúdo e seu estado; retornar a Sistema segue a preferência efetiva do dispositivo\.$/,
    ['ausente','explicitamente legado'],['preserva','remonta']],
  'MODO-LIMITE': [
    /^o modo é `(analytic-pilot)` e o caminho é `(\/app\/inbox-other)`, ou o modo é `(legacy)` no Inbox$/,
    /^o shell não ativa o Analítico; query, nome parecido e modo visual não convertem uma rota negada em permitida\.$/,
    ['/app/inbox-other','/app/inbox'],['não ativa','ativa']],
  'MARCA-PADRAO': [
    /^o resolvedor entrega o padrão (03A) sem logo explícito e o tema da aba muda para escuro$/,
    /^a marca da sidebar usa a assinatura ou o X conforme o espaço, a aba seleciona PNG escuro aprovado sem duplicar o link, e Apple (180)\/manifest (192) e (512) conservam a variante clara\.$/,
    ['sem logo','com logo'],['variante clara','variante escura']],
  'MARCA-OVERRIDE': [
    /^a marca traz logo explícito ou outra semente cromática elegível, inclusive sob um nome Agrelli$/,
    /^essa personalização vence no campo aplicável; o render não busca logo remoto no servidor para produzir o ícone nem converte a semente em cobalto pelo nome\.$/,
    ['logo explícito','logo ausente'],['vence','é descartada']],
  'COMPONENTES-ESTADOS': [
    /^o Button está busy e bloqueado ou o mesmo controle está desabilitado sem busy$/,
    /^busy conserva variante, label e anúncio e bloqueia duplicação; disabled sem busy usa estado neutro sem habilitar interação\. Erro de campo permanece associado ao controle e texto\/ícone distinguem os estados\.$/,
    ['busy e bloqueado','busy e habilitado'],['bloqueia duplicação','permite duplicação']],
  'COMPONENTES-PORTAL': [
    /^o usuário abre um Sheet por teclado em Analítico escuro e pressiona Escape$/,
    /^o portal usa os papéis de tema corretos e devolve foco ao disparador; uma rota legada não ganha paleta Analítica por abrir o mesmo primitive\. Texto informativo e indicadores funcionais mantêm as regras do DESIGN; overlay não é reparado na página consumidora\.$/,
    ['pressiona Escape','pressiona Enter'],['devolve foco ao disparador','move foco ao body']],
  'NAV-ESPECIFICO': [
    /^um papel autorizado abre `(\/app\/settings\/tenant\/pipelines)` ou navega de lista para detalhe com a mesma entrada ativa$/,
    /^a projeção usa o caminho mais específico e preserva Comercial, mostra um único destino atual no menu, abre a seção da rota e mantém acesso ao hub aplicável\.$/,
    ['papel autorizado','papel sem acesso'],['mais específico','menos específico']],
  'NAV-NEGADO': [
    /^o destino de entrada do módulo é excluído do preset ou o administrador do tenant não tem autoridade de plataforma$/,
    /^a sidebar usa o primeiro destino permitido, omite grupos vazios e não revela destinos proibidos nem substitui guard de backend\.$/,
    ['excluído','incluído'],['primeiro destino permitido','primeiro destino bruto do catálogo']],
  'NAV-TRILHO': [
    /^no desktop se recolhe a sidebar, abre-se um módulo do trilho por teclado e pressiona-se Escape$/,
    /^o menu fecha e devolve foco, o conteúdo não perde rascunho pelo recolhimento, e ao recarregar a preferência segue em (64) px\.$/,
    ['recolhe','expande'],['64 px','224 px']],
  'NAV-DRAWER': [
    /^a área passa de desktop para viewport abaixo de (1024) px$/,
    /^o drawer substitui visualmente a sidebar, permite alcançar os mesmos destinos autorizados, não duplica o seletor de organização e não apaga a escolha de desktop ao voltar\.$/,
    ['abaixo','acima'],['os mesmos destinos autorizados','nenhum destino']],
  'VITRINE-ENTRADA': [
    /^o visitante pede `(\/design-agrelli)` ou um usuário autorizado chega pela antiga `(\/design)`$/,
    /^o primeiro caminho mostra o catálogo sem login; a entrada antiga converge para o catálogo antes de montar a árvore histórica\.$/,
    ['/design-agrelli','/design-agrelli-extra'],['antes de montar','depois de montar']],
  'VITRINE-EXATA': [
    /^um visitante sem sessão pede `(\/design-agrelli\/private)`, `(\/design-agrelli-extra)` ou `(\/app\/inbox)`$/,
    /^a exceção exata da vitrine não abre essas rotas\.$/,
    ['sem sessão','com sessão'],['não abre','abre']],
  'VITRINE-ROTULO': [
    /^a vitrine abre a prancha (01) ou exercita as páginas de evidência do espécime$/,
    /^a prancha (01) é identificada como composição aprovada, o espécime usa dados sintéticos e a imagem (02) é complemento, não substituta da composição (01)\. Após as duas páginas sintéticas, outro cursor é indisponível\.$/,
    ['prancha 01','prancha 02'],['é complemento','é a composição principal']],
  'VITRINE-SEM-EFEITO': [
    /^alguém usa o filtro\/seleção na bancada ou abre um registro histórico da galeria$/,
    /^o comportamento é local à demonstração: não consulta\/ativa motor ou IA, não envia mensagens, não semeia dados e não altera o estado de aprovação da referência\.$/,
    ['registro histórico da galeria','registro real do CRM'],['não consulta/ativa','consulta/ativa']],
  'COMP-INBOX-LARGO': [
    /^há conversa permitida selecionada e a largura útil é (1000) px em viewport de (1280) px$/,
    /^lista, conversa e ficha ficam em três colunas; em viewport de (1279) px com os mesmos (1000) px úteis, mesmo recolhida a sidebar, são duas colunas e ficha em Sheet\. Em (1280)\/(999) também são duas colunas e Sheet\. A mudança não apaga rascunho\.$/,
    ['1280 px','1279 px'],['três colunas','uma coluna']],
  'COMP-INBOX-DUAS': [
    /^viewport e largura útil medem respectivamente (768) e (680) px$/,
    /^lista e conversa ficam em duas colunas, com ficha em Sheet; (767)\/(680) e (768)\/(679) mantêm uma coluna com lista ou conversa conforme a seleção, ficha em Sheet e retorno à lista disponível\.$/,
    ['768 e 680','768 e 679'],['retorno à lista disponível','retorno à lista oculto']],
  'COMP-INBOX-ESTREITO': [
    /^em mobile a conversa selecionada está carregando, não é encontrada ou não admite resposta$/,
    /^voltar permanece acessível; indisponibilidade não vira mensagem fictícia, readonly não ganha envio, e ações de resposta continuam subordinadas ao owner de domínio\.$/,
    ['está carregando','está carregada'],['permanece acessível','fica inacessível']],
  'COMP-JORNADA-RESULTADO': [
    /^o DTO autorizado informa resultado e o usuário edita o rascunho sem aplicar novo recorte$/,
    /^seleção, investigação e resultado aplicados continuam associados ao run atual; período, janela, maturação, denominador e proveniência seguem o DTO, não uma equivalência de sete dias e 24 horas\.$/,
    ['sem aplicar','e aplica'],['não uma equivalência','uma equivalência']],
  'COMP-JORNADA-VAZIO': [
    /^a rota autorizada recebe catálogo vazio ou, em caso distinto, recebe uma negação de acesso$/,
    /^no vazio preserva as regiões sem grafo\/números fabricados; na negação mostra o estado de acesso correspondente, sem abrir o workspace por bypass nem apresentar zero como resposta\.$/,
    ['catálogo vazio','catálogo preenchido'],['sem grafo/números','com grafo/números']],
  'COMP-FAMILIAS-CONTROLE': [
    /^Comercial exibe Funis ou Desempenho aguarda a leitura$/,
    /^as ações existentes permanecem nos seus owners, o layout não cria seleção em lote por causa de uma prancha, e o loading não apresenta números como se a leitura tivesse terminado\.$/,
    ['aguarda a leitura','já terminou a leitura'],['não apresenta números','apresenta números']],
  'COMP-FAMILIAS-GUARD': [
    /^uma conta de tenant sem vínculo de plataforma abre `\/admin`, ou uma sessão ativa abre Meta Ads em uma organização sem conexão, com ou sem suporte$/,
    /^`\/admin` mantém a negação por falta de vínculo de plataforma\. Em Meta Ads, `resolveActiveOrg` resolve suporte ativo antes do vínculo: `full` projeta `admin` e oferece o link pela via do papel efetivo; `support_readonly` projeta `viewer` e redireciona para `\/403` antes do estado sem conexão\. Fora de suporte, `admin` do tenant ou administrador de plataforma recebe o link; `manager` sem autoridade de plataforma vê o estado sem conexão, sem link\. Marca\/topologia comuns não concedem poder adicional\.$/,
    ['sem vínculo','com vínculo'],['`full` projeta `admin`','`full` conserva `manager`']],
};

function checkClause(id, field, text) {
  const row=rubric[id];
  assert(row, `sem rubrica: ${id}`);
  const offset=field==='WHEN'?0:1;
  const relation=text.match(row[offset]);
  assert(relation,`${id} ${field}: condição/resultado não concorda com a relação qualificada`);
  return relation.slice(1);
}

function compareDeltas(deltas, sourceProofs, numeric) {
  const pairs=[];
  for(const delta of deltas) {
    let rule;
    for(const block of delta.split(/^#### Scenario: /m)) {
      const id=block.match(/^Scenario ID: AC-IA-(\S+)$/m)?.[1];
      if(id) {
        assert(sourceProofs.has(id),`${id}: sem contraste independente de fonte`);
        const fields=[...block.matchAll(/^- \*\*(WHEN|THEN)\*\* (.*)$/gm)];
        assert.deepEqual(fields.map(row=>row[1]),['WHEN','THEN']);
        const captures={};
        for(const [,field,value] of fields) {
          captures[field]=checkClause(id,field,value);
          const [before,after]=rubric[id][field==='WHEN'?2:3];
          const altered=value.replace(before,after);
          assert.notEqual(altered,value);
          assert.throws(()=>checkClause(id,field,altered),new RegExp(`${id} ${field}: condição/resultado`));
        }
        numeric(id,captures);
        pairs.push(`${rule} => AC-IA-${id}`);
      }
      const following=[...block.matchAll(/^Rule: (BR-\S+)$/gm)];
      if(following.length) rule=following.at(-1)[1];
    }
  }
  assert.equal(pairs.length,Object.keys(rubric).length);
  return pairs;
}
module.exports={compareDeltas};
