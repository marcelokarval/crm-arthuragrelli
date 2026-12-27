// Executa apenas o verificador documental; alterações da fonte são virtuais.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const Module=require('node:module');
const original=path.join(__dirname,'prova-documental.cjs');
const source=fs.readFileSync(original,'utf8').replace('(async()=>{\n  for(const run','module.exports=(async()=>{\n  for(const run');
assert.notEqual(source,fs.readFileSync(original,'utf8'));
const spec=p=>p.includes('/specs/') && p.endsWith('/spec.md');
const attempts=[
  ['THEN com IDs preservados',spec,s=>s.replace(/^- \*\*THEN\*\* .*$/gm,'- **THEN** inverter o resultado previsto.'),/THEN: condição\/resultado/],
  ['WHEN com IDs preservados',spec,s=>s.replace(/^- \*\*WHEN\*\* .*$/gm,'- **WHEN** a condição de entrada for a oposta.'),/WHEN: condição\/resultado/],
  ['Sheet sem marcador',p=>p.endsWith('/components/ui/sheet.tsx'),s=>s.replace('data-analytic-overlay="sheet"',''),/Sheet sem ligação/],
  ['drawer sem destinos',p=>p.endsWith('/components/shell/AnalyticChrome.tsx'),s=>s.replace('navigation={navigation} routePathname={pathname} onNavigate={close}','navigation={{...navigation,modules:[]}} routePathname={pathname} onNavigate={close}'),/drawer recebeu projeção/],
  ['Inbox com declaração de uma coluna',p=>p.endsWith('/components/inbox/inbox-analytic.css'),s=>s.replace('minmax(280px, 320px) minmax(400px, 1fr) minmax(280px, 320px)','minmax(0, 1fr)'),/terceira coluna ignorou/],
  ['loading invertido',p=>p.endsWith('/MetricsClient.tsx'),s=>s.replace('isLoading || isError || !data','!isLoading || isError || !data'),/predicado de loading/],
  ['F0.1 com assunto alheio',p=>p===path.join(__dirname,'design.md'),s=>s.replace(/(\| F0\.1 — )[^|]+/,'$1Assunto sem PRD '),/assunto sem vínculo com a origem: F0\.1/],
  ['F4.2 com requisito trocado',p=>p===path.join(__dirname,'design.md'),s=>s.replace(/(^\| F4\.2 .*?)NAV-FRAME/m,'$1NAV-CATALOGO'),/contrato não corresponde à obrigação: F4\.2/],
  ['Sistema usa o snapshot do servidor no cliente',p=>p.endsWith('/lib/theme.tsx'),s=>s.replace('    getSistemaSnapshot,','    getSistemaSnapshotDoServidor,'),/snapshot cliente de Sistema/],
  ['Button sobrescreve aria-busy após o spread',p=>p.endsWith('/components/ui/button.tsx'),s=>s.replace('{...props}','{...props} aria-busy={false}'),/Button sobrescreve atributo/],
  ['Sheet cancela foco ao fechar',p=>p.endsWith('/components/ui/sheet.tsx'),s=>s.replace('data-analytic-overlay="sheet"','data-analytic-overlay="sheet" onCloseAutoFocus={e => e.preventDefault()}'),/Sheet substitui retorno de foco/],
  ['Destino não recebe aria-current',p=>p.endsWith('/components/shell/AnalyticNavigation.tsx'),s=>s.replace(' aria-current={navigation.activeHref === item.href ? "page" : undefined}',''),/destino perde aria-current/],
  ['Popover do trilho não abre',p=>p.endsWith('/components/shell/AnalyticNavigation.tsx'),s=>s.replace('<Popover open={open}','<Popover open={false}'),/RailModule não liga abertura/],
  ['Espécime desliga as ações da Jornada',p=>p.endsWith('/journey-specimen.tsx'),s=>s.replace('actions={actions}','actions={{}}'),/espécime não entrega callbacks/],
  ['Galeria pinta tudo como Aprovada',p=>p.endsWith('/_components/gallery.tsx'),s=>s.replace('{t(i.status)}','{t("Aprovada")}'),/galeria não exibe estado do item/],
  ['Ficha em Sheet perde disparador',p=>p.endsWith('/components/inbox/inbox-analytic.css'),s=>s.replace('[data-inbox="context-trigger"] { display: inline-flex; }','[data-inbox="context-trigger"] { display: none; }'),/Sheet inacessível/],
  ['Norma de três colunas aceita OU',spec,s=>s.replace('**e** largura útil ≥1000 px','**ou** largura útil ≥1000 px'),/corpo de COMP-INBOX diverge/],
  ['Norma de duas colunas aceita OU',spec,s=>s.replace('**e** largura útil ≥680 px','**ou** largura útil ≥680 px'),/corpo de COMP-INBOX diverge/],
  ['Vazio da Jornada inventa conversões',p=>p.endsWith('/AnalyticsWorkspace.tsx'),s=>s.replace('{t("Nenhuma configuração analítica disponível nesta página do catálogo.")}','{t("Nenhuma configuração analítica disponível nesta página do catálogo.")} Conversões: 0'),/retorno vazio contém conteúdo/],
  ['Loading de métricas inventa conversões',p=>p.endsWith('/MetricsClient.tsx'),s=>s.replace('{t("Carregando…")}','{t("Carregando…")} Conversões: 0'),/retorno de métricas contém conteúdo/],
  ['F7.2 declara remoção do legado',p=>p===path.join(__dirname,'design.md'),s=>s.replace(/(^\| F7\.2 — [^|]+\|) [^|]+/m,'$1 modo `legacy` retirado de todos os tenants '),/disposição F7.2/],
  ['Delta Meta Ads perde a via independente de plataforma',spec,s=>s.replace('`admin` do tenant ou administrador de plataforma recebe o link','apenas `admin` do tenant recebe o link'),/COMP-FAMILIAS-GUARD THEN/],
  ['Delta conserva a antiga suposição manager em suporte',spec,s=>s.replace('`full` projeta `admin` e oferece o link pela via do papel efetivo','`full` conserva `manager` e não oferece o link'),/COMP-FAMILIAS-GUARD THEN/],
  ['Resolver deixa suporte full como manager',p=>p.endsWith('/lib/auth/server.ts'),s=>s.replace('authUser.support.access_mode === "full" ? "admin" : "viewer"','authUser.support.access_mode === "full" ? "manager" : "viewer"'),/suporte full não projetou admin/],
  ['Resolver eleva suporte somente leitura a admin',p=>p.endsWith('/lib/auth/server.ts'),s=>s.replace('authUser.support.access_mode === "full" ? "admin" : "viewer"','"admin"'),/suporte somente leitura não foi negado/],
  ['Página admite viewer de suporte no estado sem conexão',p=>p.endsWith('/app/ads/meta/page.tsx'),s=>s.replace('ROLE_RANK[activeOrg.role] < ROLE_RANK.manager','ROLE_RANK[activeOrg.role] < ROLE_RANK.viewer'),/suporte somente leitura não foi negado/],
  ['Página oferece CTA a manager comum',p=>p.endsWith('/app/ads/meta/page.tsx'),s=>s.replace('ROLE_RANK[activeOrg.role] >= ROLE_RANK.admin','ROLE_RANK[activeOrg.role] >= ROLE_RANK.manager'),/manager sem plataforma obteve link/],
  ['Página retira a via independente de plataforma',p=>p.endsWith('/app/ads/meta/page.tsx'),s=>s.replace('(user.is_platform_admin && !user.support) || ROLE_RANK[activeOrg.role] >= ROLE_RANK.admin','ROLE_RANK[activeOrg.role] >= ROLE_RANK.admin'),/via independente de plataforma divergiu/],
  ['Layout /admin perde negação separada',p=>p.endsWith('/lib/auth/requirePlatformAdmin.ts'),s=>s.replace('redirect("/admin/forbidden");','void 0;'),/negação de plataforma não interrompe saída/],
];

async function replay(filename, match=()=>false, change=s=>s) {
  const virtual=path.dirname(filename);
  const resolve=p=>typeof p==='string' && p.startsWith(virtual+'/')?path.join(__dirname,path.relative(virtual,p)):p;
  const read=fs.readFileSync, list=fs.readdirSync, stat=fs.statSync, log=console.log;
  let mutations=0;
  const stdout=[];
  let error;
  const reviewed=new Module(filename,module);
  reviewed.filename=filename;
  reviewed.paths=Module._nodeModulePaths(virtual);
  const requireRelative=reviewed.require.bind(reviewed);
  reviewed.require=id=>id==='./rubrica-deltas.cjs'?require('./rubrica-deltas.cjs'):requireRelative(id);
  fs.readFileSync=function(p,...args){
    const target=resolve(p);
    const text=read.call(this,target,...args);
    if(typeof text==='string'&&match(target)) {
      const next=change(text);
      if(next!==text) mutations++;
      return next;
    }
    return text;
  };
  fs.readdirSync=(p,...args)=>list(resolve(p),...args);
  fs.statSync=(p,...args)=>stat(resolve(p),...args);
  console.log=(line)=>stdout.push(line);
  try {
    reviewed._compile(source,filename);
    await reviewed.exports;
  } catch(caught) { error=caught; }
  finally {fs.readFileSync=read;fs.readdirSync=list;fs.statSync=stat;console.log=log;}
  return {mutations,error,stdout};
}

(async()=>{
  const intact=await replay(original);
  assert.ifError(intact.error);
  const archived=await replay(path.join(path.dirname(__dirname),'archive','2099-01-01-reconstruir-baseline-identidade-analitica','prova-documental.cjs'));
  assert.ifError(archived.error);
  assert.deepEqual(archived.stdout,intact.stdout);
  console.log('Posições ativa e archive simulada: mesma saída, resolução pela raiz Git, nenhum arquivo movido.');
  for(const [name,match,alter,expected] of attempts) {
    const result=await replay(original,match,alter);
    assert(result.mutations>0,`${name}: injeção não atingiu fonte`);
    assert(result.error instanceof assert.AssertionError,`${name}: ${result.error?.message??'aceito indevidamente'}`);
    assert.match(result.error.message,expected);
    console.log(`${name}: recusado — ${result.error.message.split('\n')[0]}`);
  }
})();
