// Prova documental e análise estática: não importa o CRM, runners ou serviços.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const {compareDeltas}=require('./rubrica-deltas.cjs');

// Caminhos do checkout não dependem de a mudança estar ativa ou no archive.
let root = __dirname;
while (!fs.existsSync(path.join(root, '.git'))) {
  const parent = path.dirname(root);
  assert.notEqual(parent, root, 'raiz Git do CRM não localizada');
  root = parent;
}
const proofs = new Map();
const reads = new Set();
const actual = file => {
  reads.add(file);
  return fs.readFileSync(path.join(root, file), 'utf8');
};
function swap(text, from, to) {
  const next = text.replace(from, to);
  assert.notEqual(next, text, `mutação sem alvo: ${from}`);
  return next;
}
function pure(text, inputs = {}) {
  const exports = {};
  const source = ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  vm.runInNewContext(source, { exports, ...inputs }, { timeout: 1000 });
  return exports;
}
function slice(text, start, end) {
  const i = text.indexOf(start);
  const j = text.indexOf(end, i + start.length);
  assert(i >= 0 && j > i, `recorte não encontrado: ${start}`);
  return text.slice(i, j);
}
function ast(text) {
  return ts.createSourceFile('prova.tsx', text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
}
function declaration(source,name) {
  const node=nodes(ast(source),n=>ts.isFunctionDeclaration(n)&&n.name?.text===name)[0];
  assert(node,`declaração ausente: ${name}`);
  return node.getText();
}
function nodes(tree, predicate) {
  const result = [];
  function visit(node) {
    if (predicate(node)) result.push(node);
    ts.forEachChild(node, visit);
  }
  visit(tree);
  return result;
}
function jsxProp(tag, name) {
  return tag?.attributes.properties.find(a=>ts.isJsxAttribute(a)&&a.name.getText()===name)?.initializer?.expression?.getText();
}
function renderedText(tree) {
  return nodes(tree, n=>ts.isJsxText(n)||(ts.isCallExpression(n)&&n.expression.getText()==='t'&&ts.isStringLiteral(n.arguments[0])))
    .map(n=>ts.isJsxText(n)?n.text.trim():n.arguments[0].text).filter(Boolean);
}
function countercheck(check, file, from, to, rejection) {
  const changed = swap(actual(file), from, to);
  let error;
  try { check(name => name === file ? changed : actual(name)); } catch (caught) { error = caught; }
  assert(error instanceof assert.AssertionError, `${file}: contraprova não rejeitada por asserção`);
  assert.match(error.message, rejection, `${file}: motivo inesperado na contraprova`);
  return error;
}
function proof(id, kind, check, file, from, to, rejection, extras = []) {
  assert(!proofs.has(id), id);
  const observation = check(actual);
  const error = countercheck(check, file, from, to, rejection);
  for (const extra of extras) countercheck(check,...extra);
  proofs.set(id, { kind, observation, rejection: error.message.split('\n')[0] });
}

const modePath = 'lib/ui/visual-mode.ts';
const env = 'lib/env.ts';
const shell = 'app/app/_components/AppShell.tsx';
proof('MODO-TENANT', 'estática + função pura', read => {
  const fallback = read(env).match(/CRM_VISUAL_MODE:\s*z\.enum\([^\n]+\)\.default\("([^"]+)"\)/)?.[1];
  const { resolveVisualMode } = pure(read(modePath));
  assert.equal(resolveVisualMode(fallback, '/app/journey'), 'analytic', 'default não cobre o tenant');
  assert.match(read('app/app/layout.tsx'), /visualMode=\{env\.CRM_VISUAL_MODE\}/);
  const frame = nodes(ast(read(shell)), n => ts.isJsxElement(n) && n.openingElement.tagName.getText() === 'AnalyticShellFrame');
  assert.equal(frame.length, 1);
  assert.equal(frame[0].openingElement.attributes.properties.some(n => n.name?.getText() === 'key'), false);
  assert.match(frame[0].getText(), /\{children\}/);
  const theme = read('lib/theme.tsx');
  const systemHook=nodes(ast(theme),n=>ts.isVariableDeclaration(n)&&n.name.getText()==='systemTheme'&&ts.isCallExpression(n.initializer))[0].initializer;
  assert.deepEqual([systemHook.expression.getText(),...systemHook.arguments.map(n=>n.getText())],['React.useSyncExternalStore','inscreverEmSistema','getSistemaSnapshot','getSistemaSnapshotDoServidor'],'snapshot cliente de Sistema diverge da inscrição real');
  assert.match(declaration(theme,'getSistemaSnapshot'),/getSystemTheme\(/);
  const store=declaration(theme,'readStoredTheme');
  const device=['getSystemMedia','getSystemTheme'].map(n=>declaration(theme,n)).join('\n');
  const states=(saved,matches)=>pure(`${store}\n${device}\nexports.values=[readStoredTheme(),getSystemTheme()];`,{window:{localStorage:{getItem:()=>saved},matchMedia:query=>{assert.equal(query,'(prefers-color-scheme: dark)');return {matches};}},STORAGE_KEY:'sintético'}).values;
  assert.deepEqual(Array.from(states(null,true)),['system','dark'],'preferência inicial não segue Sistema');
  assert.deepEqual(Array.from(states('light',true)),['light','dark']);
  const projection = nodes(ast(theme), n=>ts.isVariableDeclaration(n)&&n.name.getText()==='resolvedTheme'&&n.initializer&&ts.isConditionalExpression(n.initializer))[0];
  const resolve = (theme,systemTheme)=>pure(`exports.value = ${projection.initializer.getText()};`,{theme,systemTheme}).value;
  assert.deepEqual([resolve('system','dark'),resolve('system','light'),resolve('light','dark')],['dark','light','light'],'Sistema não segue preferência efetiva');
  assert.match(theme, /getSystemMedia\(\)\?\.matches \? "dark" : "light"/);
  assert.match(theme, /applyTheme\(resolvedTheme\)/);
  return 'ausência → analytic-tenant em /app/journey; mesmo frame sem key, componente usa preferência do SO';
}, env, '.default("analytic-tenant")', '.default("legacy")', /default não cobre o tenant/, [
  ['lib/theme.tsx', 'theme === "system" ? systemTheme : theme', 'theme === "system" ? "light" : theme', /Sistema não segue/],
  ['lib/theme.tsx', '  return "system";\n}', '  return "light";\n}', /preferência inicial não segue/],
  [shell, '<AnalyticShellFrame visualMode=', '<AnalyticShellFrame key={resolvedVisualMode} visualMode=', /Expected values to be strictly equal/],
]);

proof('MODO-LIMITE', 'função pura', read => {
  const { resolveVisualMode } = pure(read(modePath));
  assert.deepEqual(['/app/inbox', '/app/inbox/abc', '/app/inbox-other'].map(p => resolveVisualMode('analytic-pilot', p)), ['analytic', 'analytic', 'legacy'], 'fronteira do segmento piloto');
  assert.equal(resolveVisualMode('legacy', '/app/inbox'), 'legacy');
  return 'piloto: raiz/subrota Analítico, prefixo vizinho legado; modo legado mantém Inbox legado';
}, modePath, 'pathname.startsWith("/app/inbox/")', 'pathname.startsWith("/app/inbox")', /fronteira do segmento piloto/);

const apple = 'app/apple-icon.tsx';
const icon = 'lib/branding/icone-imagem.tsx';
const iconRoute = 'app/brand-icon/[size]/route.ts';
const chrome = 'components/shell/AnalyticChrome.tsx';
proof('MARCA-PADRAO', 'estática + asserções inspecionadas', read => {
  const appleCode = read(apple);
  const call = nodes(ast(appleCode), n => ts.isCallExpression(n) && n.expression.getText() === 'renderizarIcone')[0];
  assert.equal(call.arguments.length, 2, 'Apple não alterna variante com a aba');
  assert.match(appleCode, /width: 180, height: 180/);
  const manifest = read('app/manifest.ts');
  assert.deepEqual([...manifest.matchAll(/src: "\/brand-icon\/(\d+)", sizes: "(\d+x\d+)"/g)].map(m => m.slice(1)), [['192','192x192'],['512','512x512']]);
  assert.match(read(icon), /tema[^\n]*= "light"/);
  const route = nodes(ast(read(iconRoute)), n=>ts.isCallExpression(n)&&n.expression.getText()==='renderizarIcone')[0];
  const choose = new URL('https://example.invalid/?theme=dark');
  const variant = url=>pure(`exports.theme = ${route.arguments[2].getText()};`,{URL,_request:{url: url.href}}).theme;
  assert.deepEqual([variant(choose),variant(new URL('https://example.invalid'))],['dark','light'],'handler perdeu variantes PNG');
  assert.match(read(icon), /PNG_AGX\[tema\]\[tamanho\]/);
  assert.match(read(chrome), /brand\?\.usarMarcaPadrao \? compact \? <SimboloAnalitico [^>]+\/> : <LogotipoAnalitico /,'assinatura e X deixaram de depender do trilho');
  const tab = read('components/branding/FaviconDoTema.tsx');
  assert.match(tab, /theme=\$\{resolvedTheme\}[\s\S]*document\.head\.append\(icon\);\s*return \(\) => icon\.remove\(\)/);
  assert.match(read('components/branding/FaviconDoTema.test.tsx'), /toHaveLength\(1\)/);
  return 'aba troca resolvedTheme e limpa link; Apple 180 e manifest 192/512 usam variante universal sem query';
}, apple, 'size.width);', 'size.width, "dark");', /Apple não alterna/, [
  [iconRoute,'=== "dark" ? "dark" : "light"','=== "dark" ? "light" : "light"',/handler perdeu/],
  [chrome,'<SimboloAnalitico nome={name}','<LogotipoAnalitico nome={name}',/assinatura e X/],
]);

const brand = 'lib/branding/analitica.ts';
function brandingPure(read) {
  const capture = name=>pure(read(`lib/branding/${name}.ts`).replace(/^import type .*;\r?\n/gm,''),{require:p=>capture(p.slice(2))});
  return capture('analitica');
}
proof('MARCA-OVERRIDE', 'estática + asserções inspecionadas', read => {
  const appearance = read(brand);
  assert.match(appearance, /cor \? normalizarHex\(cor\.semente\) : b\.accent/, 'semente de cor substituída por heurística');
  const recognizer = read('lib/branding/identidade-agrelli.ts');
  const { identidadeAgrelli } = pure(recognizer);
  assert.equal(identidadeAgrelli('Agrelli',null),true);
  assert.equal(identidadeAgrelli('Agrelli','https://example.invalid/logo'),false);
  const {apresentarMarcaAnalitica,tokensDaMarcaAnalitica,BASE_ANALITICA}=brandingPure(read);
  const explicit=apresentarMarcaAnalitica({name:'Agrelli',initial:'A',logoUrl:'https://example.invalid/logo',origens:{nome:'organizacao'}});
  assert.deepEqual([explicit.name,explicit.logoUrl,explicit.usarMarcaPadrao],['Agrelli','https://example.invalid/logo',false],'override de nome/logo não chegou à saída');
  for(const [tema,base] of Object.entries(BASE_ANALITICA)) {
    const color=semente=>tokensDaMarcaAnalitica({semente,papel:'accent',derivada:true},tema);
    assert.equal(color('#155EEF')['--color-accent'],base.accent);
    assert.equal(color('#a22e59')['--color-brand'],'#a22e59');
    assert.notEqual(color('#a22e59')['--color-accent'],base.accent,'semente alternativa sobrescrita na saída');
  }
  assert(!nodes(ast(read(icon)), n => ts.isCallExpression(n) && /(^|\.)fetch$/.test(n.expression.getText())).length);
  const test = slice(read('tests/unit/branding-analitica.test.tsx'), 'outra semente cromática continua personalizada', 'fornece contorno contrastante');
  assert.match(test, /expect\([\s\S]+\)\.not\.toBe\(/);
  assert.match(read('lib/branding/icone-imagem.test.tsx'), /expect\(fetch\.mock\.calls\.every\([\s\S]*startsWith\("data:"\)\)\)\.toBe\(true\)/);
  return 'nome Agrelli com semente não cobalto conserva derivação; logo explícito impede reconhecimento por alias; sem fetch';
}, brand, 'cor ? normalizarHex(cor.semente) : b.accent', 'b.accent', /semente de cor substituída/, [
  [brand,'"--color-accent": accent,','"--color-accent": b.accent,',/semente alternativa sobrescrita/],
  [brand,'logoUrl: marca.logoUrl, usarMarcaPadrao','logoUrl: null, usarMarcaPadrao',/override de nome\/logo/],
]);

const controls = 'lib/ui/analytic-controls.css';
proof('COMPONENTES-ESTADOS', 'projeção estática CSS + asserções inspecionadas', read => {
  const css = read(controls);
  const neutral = css.match(/&:is\(:disabled, \[aria-disabled="true"\]\)([^\s{]*)\s*\{([^}]+)}/);
  assert(neutral);
  assert.match(neutral[2], /background: var\(--color-disabled-bg\)/);
  const projections = [false, true].map(busy => !busy || !neutral[1].includes(':not([aria-busy="true"])'));
  assert.deepEqual(projections, [true, false], 'disabled neutraliza busy');
  assert.match(css, /&\[aria-busy="true"\]\s*\{[^}]*cursor: progress/);
  const tests = read('tests/unit/analytic-controls.test.tsx');
  assert.match(tests, /aria-busy disabled onClick=\{click\}[\s\S]*expect\(button\.getAttribute\("data-variant"\)\)\.toBe\("default"\)[\s\S]*fireEvent\.click\(button\);\s*expect\(click\)\.not\.toHaveBeenCalled\(\)/);
  assert.match(tests, /aria-describedby/);
  const button=read('components/ui/button.tsx');
  const rendered=nodes(ast(button),n=>ts.isJsxSelfClosingElement(n)&&n.tagName.getText()==='Comp')[0];
  assert(rendered.attributes.properties.some(n=>ts.isJsxSpreadAttribute(n)&&n.expression.getText()==='props'),'Button não repassa bloqueio e aria-busy');
  const attributes=rendered.attributes.properties;
  const forwarded=attributes.findIndex(n=>ts.isJsxSpreadAttribute(n)&&n.expression.getText()==='props');
  assert(!attributes.slice(forwarded+1).some(n=>ts.isJsxSpreadAttribute(n)||['aria-busy','disabled','aria-label','onClick','children'].includes(n.name?.getText())),'Button sobrescreve atributo depois de repassar props');
  assert.match(button, />\(\s*\(\{[^\n]+\.\.\.props \}/);
  return 'disabled comum usa neutro; busy bloqueado conserva variante; teste inspecionado cobre disabled e associação de campo';
}, controls, ':not([aria-busy="true"]) {', ' {', /disabled neutraliza busy/, [
  ['components/ui/button.tsx','        {...props}','',/Button não repassa/],
]);

const overlays = 'lib/ui/analytic-overlays.css';
proof('COMPONENTES-PORTAL', 'estática; teste Radix Dialog inspecionado', read => {
  const css = read(overlays);
  const match = css.match(/([^{};]*)\{\s*background: var\(--color-surface\);\s*color: var\(--color-text\)/);
  assert(match);
  assert.match(match[1], /body:has\(\[data-visual-mode="analytic"\]\)/, 'portal passaria sem âmbito analítico');
  assert.match(match[1], /\.ag-review\[data-theme\]/);
  const sheet = read('components/ui/sheet.tsx');
  assert.match(sheet, /const SheetPortal = SheetPrimitive\.Portal/);
  assert.match(sheet, /const SheetTrigger = SheetPrimitive\.Trigger/);
  assert.match(sheet, /<SheetPortal>[\s\S]*<SheetPrimitive\.Content\s+data-analytic-overlay="sheet"[\s\S]*\{\.\.\.props\}/,'Sheet sem ligação ao seletor de tema');
  const sheetContent=nodes(ast(sheet),n=>ts.isJsxOpeningElement(n)&&n.tagName.getText()==='SheetPrimitive.Content')[0];
  assert(sheetContent&&!sheetContent.attributes.properties.some(n=>['onCloseAutoFocus','onEscapeKeyDown'].includes(n.name?.getText())),'Sheet substitui retorno de foco ou Escape do primitive');
  assert.match(css, /\[data-analytic-overlay="sheet"\]/);
  const test = read('components/ui/analytic-overlays.test.tsx');
  assert.match(test, /user\.keyboard\("\{Escape\}"\)[\s\S]*expect\(trigger\)\.toHaveFocus\(\)/);
  assert.match(test, /not\.toHaveClass\("ag-review"\)/);
  return 'Sheet usa Portal/Content Radix; tema Analítico escopado; retorno de foco é asserção inspecionada em Dialog do mesmo primitive, não browser Sheet';
}, overlays, /body:has\(\[data-visual-mode="analytic"\]\)(?=, \.ag-review\[data-theme\]\)\s*\[data-analytic-overlay\]:where)/, 'body', /portal passaria sem âmbito/, [
  ['components/ui/sheet.tsx','data-analytic-overlay="sheet"','',/Sheet sem ligação/],
]);

const nav = 'lib/navigation/analytic.ts';
const navView = 'components/shell/AnalyticNavigation.tsx';
function navProject(read, input, visible, groups) {
  const code = read(nav).replace(/^import .*;\r?\n/gm, '');
  return pure(code, { NAV_GROUPS: groups, searchable: platform => visible.filter(item => !item.platform || platform), sidebarGroups: () => [] }).analyticNavigation(input);
}
const pipeline = '/app/settings/tenant/pipelines';
const settings = { href: '/app/settings', group: 'organizacao' };
proof('NAV-ESPECIFICO', 'projeção pura com catálogo sintético + asserções inspecionadas', read => {
  const groups = [{id:'crm',label:'Comercial',hub:{href:'/app/crm'}},{id:'organizacao',label:'Administração'}];
  const p = navProject(read, {pathname:pipeline+'/123', role:'admin'}, [{href:pipeline,group:'crm'},settings], groups);
  assert.equal(p.activeModuleId, 'commercial', 'rota menos específica venceu');
  assert.equal(p.activeHref, pipeline);
  assert.equal(p.modules[0].href, '/app/crm');
  const view=read(navView);
  const links=nodes(ast(declaration(view,'ModuleDestinations')),n=>ts.isJsxOpeningElement(n)&&jsxProp(n,'href')==='item.href');
  assert.equal(links.length,1);
  const selected=jsxProp(links[0],'aria-current');
  assert(selected,'destino perde aria-current');
  assert.deepEqual([pipeline,'/app/crm'].map(activeHref=>pure(`exports.current=${selected};`,{item:{href:pipeline},navigation:{activeHref}}).current),['page',undefined],'destino perde aria-current exclusivo');
  const active=nodes(ast(view),n=>ts.isJsxAttribute(n)&&n.name.getText()==='aria-current'&&n.initializer?.getText().includes('module.destinations'))[0].initializer.expression.getText();
  const module={href:'/app/crm',destinations:[{href:'/app/crm'},{href:pipeline}]};
  for(const activeHref of ['/app/crm',pipeline]) assert.equal(pure(`exports.current=${active};`,{module,navigation:{activeHref},props:{navigation:{activeHref}}}).current,undefined,'pai marcado junto com destino');
  assert.match(view,/selection\.routeKey === routeKey \? selection\.module : navigation\.activeModuleId/,'rota nova não expande seu módulo');
  assert.match(view,/const isExpanded = expanded === module\.id;[\s\S]*aria-expanded=\{isExpanded\}[\s\S]*hidden=\{!isExpanded\}/);
  assert.match(read('components/shell/AnalyticNavigation.test.tsx'), /const current = container\.querySelectorAll\([^\n]+aria-current[^\n]+\n\s*expect\(current, pathname\)\.toHaveLength\(1\)/);
  return 'detalhe de pipelines → Comercial com hub /app/crm e deduplicação do ativo no menu';
}, nav, 'href.length > (activeHref?.length ?? 0)', 'href.length !== (activeHref?.length ?? 0)', /rota menos específica/, [
  [navView,'selection.routeKey === routeKey ? selection.module : navigation.activeModuleId','selection.module',/rota nova não expande/],
]);

proof('NAV-NEGADO', 'projeção pura com catálogo filtrado sintético', read => {
  const p = navProject(read, {pathname:'/app/settings/profile', role:'admin', isPlatformAdmin:false}, [{href:'/app/settings/profile',group:'organizacao'},{href:'/admin',group:'organizacao',platform:true}], [{id:'organizacao',label:'Administração'}]);
  assert.equal(p.modules[0].href, '/app/settings/profile', 'fallback oferece entrada fora do filtro');
  assert.deepEqual(Array.from(p.modules[0].destinations, item=>item.href), ['/app/settings/profile']);
  const i=read('lib/navigation/interface.ts');
  const catalog=pure(read('lib/navigation/catalogo.ts')).NAV_CATALOG;
  const source=['essencial','canSee','permitidos','destinosDaInterface'].map(name=>declaration(i,name)).join('\n');
  const filter=pure(source,{NAV_CATALOG:catalog,ROLE_RANK:{viewer:1,agent:2,manager:3,admin:4},PORTAS_ESSENCIAIS:['/app/settings/profile','/app/settings/security','/app/team'],lerInterface:raw=>({settings:raw}),SIMPLIFICADA:[]}).destinosDaInterface;
  const registry=pure(declaration(read('lib/navigation/registry.ts'),'searchable'),{destinosDaInterface:filter,NAV_DESTINATIONS:catalog}).searchable;
  const valid={preset:'completa',destinos:['/app/kanban','/app/settings/api-tokens']};
  const visible=registry(false,'agent',valid).map(d=>d.href);
  assert(!visible.includes('/app/settings/api-tokens') && !visible.includes('/app/journey') && !visible.some(h=>h.startsWith('/admin')),'papel ou preset não governa o registro');
  assert(visible.includes('/app/kanban'));
  assert(!p.modules.some(m=>m.id==='commercial'),'módulo vazio exibido');
  return 'catálogo filtrado entrega /app/settings/profile, não /app/settings nem /admin; sem avaliar guard real';
}, nav, 'preferredAvailable ? definition.preferredHref : destinations[0]!.href', 'definition.preferredHref', /fallback oferece/, [
  ['lib/navigation/interface.ts','return allowed.filter(','return NAV_CATALOG.filter(',/papel ou preset/],
]);

const shellCss = 'lib/ui/analytic-shell.css';
proof('NAV-TRILHO', 'largura CSS + ação inspecionada + asserção', read => {
  const widths = [...read(shellCss).matchAll(/\[data-frame-mode="analytic"\][^{}\n]*\{([^{}]+)\}/g)].flatMap(m => [...m[1].matchAll(/grid-template-columns: (\d+)px minmax\(/g)].map(n => +n[1]));
  assert(widths.includes(248) && widths.includes(64), 'medidas Analítico aberto/recolhido divergentes');
  assert.match(read(shellCss), /grid-template-rows: 64px minmax\(0, 1fr\)/);
  const layout = read('app/app/layout.tsx');
  assert.match(layout, /store\.get\("sidebar_collapsed"\)\?\.value === "1"/);
  const tests = read('components/shell/AnalyticNavigation.test.tsx');
  assert.match(tests, /\{Escape\}[\s\S]*expect\(document\.activeElement\)\.toBe\(trigger\)/);
  assert.match(read('app/actions/shell/toggleSidebar.ts'), /store\.set\("sidebar_collapsed", currentlyCollapsed \? "0" : "1"/);
  assert.match(read(navView), /if \(collapsed\) return <RailModule[\s\S]*|<PopoverTrigger asChild>/);
  const rail=ast(declaration(read(navView),'RailModule'));
  const popover=nodes(rail,n=>ts.isJsxElement(n)&&n.openingElement.tagName.getText()==='Popover')[0];
  const trigger=popover&&nodes(popover,n=>ts.isJsxOpeningElement(n)&&n.tagName.getText()==='PopoverTrigger');
  const content=popover&&nodes(popover,n=>ts.isJsxOpeningElement(n)&&n.tagName.getText()==='PopoverContent');
  assert(popover&&jsxProp(popover.openingElement,'open')==='open'&&jsxProp(popover.openingElement,'onOpenChange')==='setOpen'&&trigger.length===1&&content.length===1,'RailModule não liga abertura, disparador e conteúdo ao mesmo Popover');
  const layoutFrame=read('components/shell/AnalyticShellFrame.tsx');
  assert.match(layoutFrame,/<Content data-ui="shell-main">\{children\}<\/Content>/,'frame não preserva o mesmo filho');
  return '248/64; escrita e leitura concordam em sidebar_collapsed=1; Escape/retorno de foco em asserção inspecionada';
}, shellCss, /grid-template-columns: 248px minmax\(/, 'grid-template-columns: 224px minmax(', /medidas Analítico/, [
  ['components/shell/AnalyticShellFrame.tsx','<Content data-ui','<Content key={collapsed} data-ui',/frame não preserva/],
  ['components/shell/AnalyticNavigation.test.tsx','expect(document.activeElement).toBe(trigger)','expect(document.activeElement).toBe(document.body)',/activeElement/],
]);

proof('NAV-DRAWER', 'projeção estática de viewport e papéis dos slots', read => {
  const src = read(chrome);
  const identity = src.match(/identity:\s*([^,\n]+),/)?.[1];
  assert.equal(identity, '!mobile ? identity(collapsed) : undefined', 'seletor também montado na casca desktop em mobile');
  assert.match(src,/\{mobile && identity\(\)\}/);
  const menus=nodes(ast(src), n=>ts.isJsxSelfClosingElement(n) && n.tagName.getText()==='AnalyticSidebarNavigation');
  assert.equal(menus.length,2);
  assert.deepEqual(menus.map(menu=>menu.attributes.properties.find(a=>a.name?.getText()==='navigation')?.initializer.getText()),['{navigation}','{navigation}'],'drawer recebeu projeção diferente do desktop');
  assert.match(src, /mobileNavigation: <Sheet open=\{open && mobile\}/,'drawer deixou de depender do viewport');
  assert.match(src, /const mobileQuery = "\(width < 1024px\)"/);
  assert.match(read(shellCss), /@media \(width < 1024px\) \{[\s\S]*shell-sidebar"\] \{ display: none;/);
  assert.match(src, /!drawer && <Tooltip>[\s\S]*toggleSidebar\(collapsed\)/);
  return 'drawer substitui identidade/navegação visível em mobile; usa a mesma projeção, toggle de cookie reservado ao desktop';
}, chrome, '!mobile ? identity(collapsed) : undefined', 'identity(collapsed)', /seletor também montado/, [
  [chrome,'navigation={navigation} routePathname={pathname} onNavigate={close}','navigation={{...navigation,modules:[]}} routePathname={pathname} onNavigate={close}',/drawer recebeu projeção/],
]);

const publicPaths = 'lib/auth/public-paths.ts';
const oldDesign = 'app/design/layout.tsx';
proof('VITRINE-ENTRADA', 'layout isolado + matcher puro', read => {
  const trace = [];
  const oldLayout = pure(read(oldDesign).replace(/^import .*;\r?\n/gm, ''), { redirect: to => { trace.push(to); throw Error('redirect sintético'); } });
  assert.throws(() => oldLayout.default(), /redirect sintético/, 'entrada antiga montaria antes de redirecionar');
  assert.deepEqual(trace, ['/design-agrelli']);
  assert.equal(pure(read(publicPaths)).isPublicPath('/design-agrelli'), true);
  return 'layout antigo interrompido por redirect para /design-agrelli; matcher público habilita exatamente a entrada nova';
}, oldDesign, 'redirect("/design-agrelli");', 'return null;', /entrada antiga montaria/);

proof('VITRINE-EXATA', 'matcher puro', read => {
  const {isPublicPath} = pure(read(publicPaths));
  assert.deepEqual(['/design-agrelli/private','/design-agrelli-extra','/app/inbox'].map(isPublicPath),[false,false,false], 'exceção pública abriu outro caminho');
  return 'subrota, prefixo semelhante e Inbox não públicos';
}, publicPaths, '/^\\/design-agrelli$/', '/^\\/design-agrelli/', /exceção pública abriu/);

const gallery = 'app/design-agrelli/gallery.json';
const specimen = 'app/design-agrelli/_components/journey-specimen.tsx';
const fixture = 'docs/agrelli/jornada-aquisicao/examples/analytics-golden-v1.json';
function examples(read) {
  const gold = JSON.parse(read(fixture));
  const firstPage = gold.evidence_examples.relation_first_page;
  const nextPage = gold.evidence_examples.relation_next_page;
  const source = read(specimen);
  const consumer=nodes(ast(source),n=>ts.isJsxSelfClosingElement(n)&&n.tagName.getText()==='JourneyAnalytics')[0];
  assert.equal(jsxProp(consumer,'actions'),'actions','espécime não entrega callbacks ao consumidor');
  const code = slice(source, 'const actions:', 'type SpecimenState');
  const {actions} = pure(code+'\nexports.actions = actions;', {
    firstPage, nextPage, result:gold.result,
    sameAnalyticsSelection:(a,b)=>JSON.stringify(a)===JSON.stringify(b),
  });
  return {actions,firstPage,nextPage,request:{run_id:gold.result.run.run_id,selection:firstPage.selection,limit:100,cursor:null}};
}

const asynchronous = [];
function asyncProof(id, kind, check, file, from, to, rejection) {
  asynchronous.push(async () => {
    const observation = await check(actual);
    const changed = swap(actual(file), from, to);
    await assert.rejects(() => check(name=>name===file?changed:actual(name)), {name:'AssertionError',message:rejection});
    assert(!proofs.has(id));
    proofs.set(id,{kind,observation,rejection:rejection.source});
  });
}
asyncProof('VITRINE-ROTULO', 'fixture isolada + acervo', async read => {
  const entries = JSON.parse(read(gallery));
  const first = entries.find(e=>e.src.includes('01-canvas-cockpit'));
  const second = entries.find(e=>e.src.includes('05-propostas-jornada--02-'));
  assert.deepEqual([first.status,second.status],['Aprovada','Complemento funcional'], '02 indevidamente promovida a referência aprovada');
  assert.equal(entries.length,99);
  assert.equal(new Set(entries.map(e=>e.src)).size,99);
  for (const e of entries) {
    assert(e.src.startsWith('/design-agrelli/') && !e.src.includes('..'));
    assert(fs.lstatSync(path.join(root,'public',e.src)).isFile());
  }
  assert.match(read(specimen), /dados sintéticos · sem conexão ao CRM ou IA ativa/);
  const {actions,firstPage,nextPage,request} = examples(read);
  assert.deepEqual((await actions.loadEvidence(request)).value,firstPage);
  assert.deepEqual((await actions.loadEvidence({...request,cursor:firstPage.next_cursor})).value,nextPage);
  assert.equal((await actions.loadEvidence({...request,cursor:'outro-cursor'})).ok,false);
  return '01 Aprovada, 02 Complemento; 99 caminhos presentes; duas páginas sintéticas, cursor desconhecido indisponível';
}, gallery, '"status": "Complemento funcional"', '"status": "Aprovada"', /02 indevidamente promovida/);

asyncProof('VITRINE-SEM-EFEITO', 'callback isolado com fixture, sem transporte', async read => {
  const code = slice(read(specimen),'const actions:','type SpecimenState');
  const allowed = ['sameAnalyticsSelection'];
  const calls = nodes(ast(code),n=>ts.isCallExpression(n)).map(n=>n.expression.getText());
  assert(calls.every(c=>allowed.includes(c)), 'callback deixou de ser local à fixture');
  const {actions,request} = examples(read);
  assert.equal((await actions.loadEvidence({...request,run_id:'outro-run'})).ok,false);
  assert.equal((await actions.loadEvidence(request)).ok,true);
  const galleryView=read('app/design-agrelli/_components/gallery.tsx');
  const criterion=nodes(ast(galleryView),n=>ts.isVariableDeclaration(n)&&n.name.getText()==='visible')[0].initializer.getText();
  const synthetic=[{group:'Histórico',title:'Sidebar antiga',status:'Captura histórica'},{group:'Referências',title:'Sidebar aprovada',status:'Aprovada'}];
  const matching=pure(`exports.items=${criterion};`,{images:synthetic,group:'Histórico',query:'antiga',t:String}).items;
  assert.deepEqual(Array.from(matching,x=>x.status),['Captura histórica'],'filtro da galeria não conserva entrada histórica selecionada');
  assert.match(galleryView,/visible\.map\(\(i\)/);
  assert.match(galleryView,/onClick=\{\(\) => setSelected\(i\)\}/);
  const badge=nodes(ast(galleryView),n=>ts.isJsxElement(n)&&n.openingElement.tagName.getText()==='Badge'&&jsxProp(n.openingElement,'variant')?.includes('i.status'))[0];
  const visibleBadge=badge&&nodes(badge,n=>ts.isJsxExpression(n)&&n.parent===badge)[0]?.expression?.getText();
  assert(visibleBadge,'galeria não exibe estado do item');
  assert.deepEqual(synthetic.map(i=>pure(`exports.label=${visibleBadge};`,{i,t:String}).label),['Captura histórica','Aprovada'],'galeria não exibe estado do item');
  const consumers=nodes(ast(galleryView),n=>ts.isCallExpression(n)).map(n=>n.expression.getText());
  assert(!consumers.some(call=>/^fetch$|^images\.(?:push|splice)$|^localStorage\./.test(call)));
  return 'callback só permite run sintético; filtro usa gallery.json e abertura seleciona em estado local sem promover item';
}, specimen, 'return { ok: true, value: page };', 'return consultarMotor(request);', /callback deixou de ser local/);

const inbox = 'components/inbox/InboxLayout.tsx';
const frame = 'components/inbox/InboxFrame.tsx';
const inboxCss = 'components/inbox/inbox-analytic.css';
function inboxCells(css, viewport, width) {
  const blocks = [...css.matchAll(/@media \(min-width: (\d+)px\)\s*\{\s*@container inbox \(min-width: (\d+)px\) \{([\s\S]+?)\n  \}\n\}/g)];
  assert.equal(blocks.length,2);
  const active = [css.slice(0,blocks[0].index),...blocks.filter(([,v,w])=>viewport>=+v && width>=+w).map(([,v,w,body])=>body)].join('\n');
  const decl = [...active.matchAll(/grid-template-columns:\s*([^;]+);/g)].at(-1)[1];
  const columns=decl.replace(/minmax\([^)]+\)/g,'track').trim().split(/\s+/).length;
  const context=[...active.matchAll(/\[data-ui="inbox-context"\] \{\s*display:\s*(\w+)/g)].at(-1)[1];
  const toolbar=[...active.matchAll(/\[data-ui="inbox-context-toolbar"\] \{\s*display:\s*(\w+)/g)].at(-1)[1];
  const back=!/\[data-inbox="back"\] \{ display: none;/.test(active);
  const both=/\[data-selected\] :is\(\[data-ui="inbox-list"\], \[data-ui="inbox-conversation"\]\) \{ display: flex;/.test(active);
  assert((context==='block')===(toolbar==='none'),'ficha inline e toolbar incompatíveis');
  if(context!=='block') {
    const trigger=[...active.matchAll(/\[data-inbox="context-trigger"\] \{\s*display:\s*([^;]+);/g)].at(-1);
    assert(trigger&&trigger[1]==='inline-flex'&&toolbar==='flex','Sheet inacessível: disparador ou toolbar oculto');
  }
  return {columns,context:context==='block'?'inline':'Sheet',back,both};
}
const cols=(...args)=>inboxCells(...args).columns;
function compareInboxNorm(body, css) {
  const limits=body.match(/Três colunas exigem viewport ≥(\d+) px \*\*(e|ou)\*\* largura útil ≥(\d+) px; duas exigem viewport ≥(\d+) px \*\*(e|ou)\*\* largura útil ≥(\d+) px, sem atender à terceira coluna\. Nos demais casos há uma coluna\./);
  assert(limits,'corpo de COMP-INBOX diverge: regra não reconhecida');
  const [,v3,op3,w3,v2,op2,w2]=limits;
  const match=(v,w,minV,op,minW)=>op==='e'?v>=minV&&w>=minW:v>=minV||w>=minW;
  for(const [v,w] of [[1279,1000],[1280,999],[1280,1000],[768,679],[767,680],[768,680]]) {
    const projected=match(v,w,v3,op3,w3)?3:match(v,w,v2,op2,w2)?2:1;
    assert.equal(projected,cols(css,v,w),`corpo de COMP-INBOX diverge do consumidor em viewport ${v}/útil ${w}`);
  }
  assert.match(body,/Sem terceira coluna, a ficha permanece em Sheet, inclusive em viewport 1024–1279 px com sidebar recolhida/,'corpo de COMP-INBOX diverge da disposição da ficha');
}
proof('COMP-INBOX-LARGO', 'projeção estática CSS', read => {
  assert.match(read('app/globals.css'), /@import "\.\.\/lib\/ui\/identidade-analitica\.css"/);
  assert.match(read('lib/ui/identidade-analitica.css'), /components\/inbox\/inbox-analytic\.css/);
  const css = read(inboxCss);
  assert.match(read('tests/unit/analytic-review-inbox.test.tsx'), /state\.readonly = true;[\s\S]*state\.readonly = false;[\s\S]*\.toHaveValue\("Rascunho sintético integrado"\)/);
  assert.deepEqual([[1279,1000],[1280,1000],[1280,999]].map(p=>cols(css,...p)), [2,3,2], 'terceira coluna ignorou uma fronteira');
  assert.deepEqual([[1279,1000],[1280,1000],[1280,999]].map(p=>inboxCells(css,...p).context),['Sheet','inline','Sheet']);
  const content=nodes(ast(read(inbox)),n=>ts.isJsxSelfClosingElement(n)&&n.tagName.getText()==='Composer')[0];
  assert(!content.attributes.properties.some(a=>a.name?.getText()==='key'),'Composer remontado por chave');
  const panel=nodes(ast(read(inbox)),n=>ts.isJsxElement(n)&&n.openingElement.tagName.getText()==='Sheet')[0];
  assert(panel&&jsxProp(panel.openingElement,'open')==='fichaAberta'&&jsxProp(panel.openingElement,'onOpenChange')==='setFichaAberta'&&/SheetTrigger asChild>[\s\S]*data-inbox="context-trigger"[\s\S]*<SheetContent/.test(panel.getText()),'Sheet inacessível: disparador não ligado à ficha');
  assert.notEqual(cols(swap(css,'min-width: 1000px','min-width: 999px'),1280,999),2);
  return '1279/1000→2 Sheet; 1280/1000→3 inline; 1280/999→2 Sheet; não prova redimensionamento real do rascunho';
}, inboxCss, 'min-width: 1280px', 'min-width: 1279px', /terceira coluna ignorou/, [
  [inboxCss,'minmax(280px, 320px) minmax(400px, 1fr) minmax(280px, 320px)','minmax(0, 1fr)',/terceira coluna ignorou/],
]);

proof('COMP-INBOX-DUAS', 'projeção estática CSS e seletor puro', read => {
  const css = read(inboxCss);
  assert.deepEqual([[768,680],[767,680],[768,679]].map(p=>cols(css,...p)),[2,1,1], 'segunda coluna ignorou uma fronteira');
  assert.deepEqual(inboxCells(css,768,679),{columns:1,context:'Sheet',back:true,both:false});
  assert.deepEqual(inboxCells(css,768,680),{columns:2,context:'Sheet',back:false,both:true});
  assert.match(css,/\[data-selected="true"\] \[data-ui="inbox-list"\],[\s\S]+?\{ display: none; \}/);
  assert.match(css,/\[data-selected="true"\] \[data-ui="inbox-conversation"\] \{ display: flex; \}/);
  assert.notEqual(cols(swap(css,'min-width: 768px','min-width: 767px'),767,680),1);
  const select = pure(slice(read(frame),'export function colunasDoCelular','interface InboxFrameProps')).colunasDoCelular;
  assert.deepEqual(JSON.parse(JSON.stringify(select(true))),{lista:'hidden md:flex',conversa:'flex'});
  assert.deepEqual(JSON.parse(JSON.stringify(select(false))),{lista:'flex',conversa:'hidden md:flex'});
  return '768/680→2 Sheet; 767/680 e 768/679→1 Sheet; seleção alterna lista/conversa';
}, inboxCss, 'min-width: 680px', 'min-width: 679px', /segunda coluna ignorou/);

proof('COMP-INBOX-ESTREITO', 'AST/slots e CSS; teste readonly inspecionado', read => {
  const tree=ast(read(inbox));
  const back=nodes(tree,n=>ts.isJsxAttribute(n)&&n.name.getText()==='data-inbox'&&n.initializer?.text==='back')[0];
  let p=back.parent.parent;
  while(p && !ts.isJsxAttribute(p)) {
    assert(!ts.isConditionalExpression(p)&&!(ts.isBinaryExpression(p)&&p.operatorToken.kind===ts.SyntaxKind.AmpersandAmpersandToken),'voltar depende de conversa carregada');
    p=p.parent;
  }
  assert.equal(p.name.getText(),'toolbar');
  assert.match(p.getText(), /handleSelect\(null\)/);
  const text=read(inbox);
  assert.match(text, /selected=\{Boolean\(selectedId\)\}/);
  assert.match(text, /conversation=\{<>[\s\S]*selectedConversation \?[\s\S]*: selectionNotFound \?/);
  assert.match(text, /blockedReason=\{supportReadonly \? "Acompanhamento somente leitura"/);
  assert.match(read(frame), /\{selected && <div data-ui="inbox-context-toolbar"[^>]*>\{toolbar\}/);
  assert.match(read(inboxCss), /\[data-ui="inbox-context-toolbar"\] \{\s*display: flex;/);
  assert.match(read('tests/unit/analytic-review-inbox.test.tsx'), /expect\(screen\.queryByRole\("textbox", \{ name: "Mensagem" \}\)\)\.not\.toBeInTheDocument\(\)/);
  return 'voltar em toolbar independente do objeto/404, chama handleSelect(null); readonly continua bloqueado no Composer';
}, inbox, /<Button\s+variant="ghost"\s+size="sm"\s+className="h-9 gap-1 px-2"\s+data-inbox="back"[\s\S]+?<\/Button>/, m=>'{selectedConversation && ('+m+')}', /voltar depende/);

const workspace = 'app/app/journey/_components/analytics/analytics-workspace.ts';
const workspaceTests = 'app/app/journey/_components/analytics/AnalyticsWorkspace.test.tsx';
proof('COMP-JORNADA-RESULTADO', 'estática e asserção inspecionada', read => {
  const body=nodes(ast(read(workspace)),n=>ts.isFunctionDeclaration(n)&&n.name?.text==='setDraft')[0].body.getText();
  assert.match(body,/setDraftState\(next\)/);
  assert.match(body,/invalidate\(true\)/,'editar rascunho invalida leitura aplicada');
  assert.match(read(workspace),/if \(preserveAppliedRun && appliedRun\) continue;\s*controller\.abort\(\)/);
  const test=slice(read(workspaceTests),'Investigator e fatos usam API do run','bloqueio %s remove números');
  assert.match(test,/fireEvent\.change[\s\S]*expect\(evidenceSignal\?\.aborted\)\.toBe\(false\)[\s\S]*h\.current\(\)\.run\.query\.cohort\.to/);
  assert.match(read('docs/agrelli/identidade-analitica/SDD.md'),/período de relatório de sete dias[^\n]+janela de avanço de 24 h é ilustrativa e distinta/);
  const dto=read('app/app/journey/_components/analytics/AnalyticsCockpit.tsx');
  assert.match(dto,/number\.format\(c\.matured_reached\)\} \/ \{number\.format\(c\.matured_evaluable\)/,'denominador não é o do DTO maturado avaliável');
  const consumer=read('app/app/journey/_components/analytics/JourneyAnalytics.tsx');
  assert.match(consumer,/sameAnalyticsSelection\(parsed\.data\.selection, chosen\)/);
  assert.match(consumer,/result\.coverage\.observations/);
  assert.match(consumer,/result\.run\.run_id[^\n]+result\.run\.query\.as_of/);
  assert.match(consumer,/result\.run\.query\.policy\.version/);
  const contract=read('docs/agrelli/jornada-aquisicao/CONTRATO-ANALITICO.md');
  const filters=read('docs/agrelli/jornada-aquisicao/T05-FILTROS.md');
  assert.match(contract,/matured_evaluable = matured_reached \+ matured_without_observed_reach/);
  assert.match(contract,/`target` mantém `episodes_total`, mas pode mudar a classificação[^\n]+`indeterminate` e sai de `matured_evaluable`[^\n]+`not_observed`[^\n]+continua avaliável/);
  assert.match(filters,/total de episódios da coorte \(`episodes_total`\)[^\n]+taxa maturada \(`matured_evaluable`\) é distinto/);
  assert.match(read('app/app/journey/_components/analytics/AnalyticsWorkspace.tsx'),/t\("Janela de alcance \(ms\)"\)\}: \{configuration\.value\.policy\.window_ms\}/);
  return 'setDraft não cancela a leitura aplicada; teste inspecionado contrapõe coorte em edição e run atual; período e janela distintos';
}, workspace, 'invalidate(true);', 'invalidate(false);', /editar rascunho invalida/, [
  ['app/app/journey/_components/analytics/AnalyticsCockpit.tsx','number.format(c.matured_evaluable)','number.format(c.episodes_total)',/denominador não é/],
]);

const journey = 'app/app/journey/page.tsx';
proof('COMP-JORNADA-VAZIO', 'AST de rota + asserções de estados inspecionadas', read => {
  const condition=nodes(ast(read(journey)),n=>ts.isConditionalExpression(n)&&n.condition.getText()==='access.ok'&&n.whenTrue.getText().includes('AnalyticsWorkspaceClient'))[0];
  assert(condition && !condition.whenFalse.getText().includes('AnalyticsWorkspaceClient'),'negação monta workspace');
  assert.match(condition.whenFalse.getText(), /Sem acesso a esta análise/);
  const test=slice(read(workspaceTests),'catálogo %s é distinto','mantém a composição da Jornada');
  assert.match(test,/items: \[\][\s\S]*failed\("forbidden"\)[\s\S]*queryByTestId\("canvas-stub"\)\)\.toBeNull\(\)/);
  assert.match(test,/Nenhuma configuração analítica disponível/);
  const consumer=read('app/app/journey/_components/analytics/AnalyticsWorkspace.tsx');
  const branch=nodes(ast(consumer),n=>ts.isConditionalExpression(n)&&n.condition.getText().includes('catalog.value.items.length === 0'))[0];
  assert(branch && /Nenhuma configuração analítica/.test(branch.whenTrue.getText()) && !/AnalyticsCanvas|\bKPI\b/.test(branch.whenTrue.getText()),'vazio passou a fabricar configuração ou grafo');
  assert.deepEqual(renderedText(branch.whenTrue),['Nenhuma configuração analítica disponível nesta página do catálogo.'],'retorno vazio contém conteúdo que não é o estado de catálogo');
  const empty=read(workspaceTests).split('mantém a composição da Jornada')[1].split('it(')[0];
  assert.match(empty,/name: "Canvas"[\s\S]*name: "Contexto da análise"[\s\S]*name: "Cockpit"[\s\S]*name: "Investigar trajetória"[\s\S]*body\.operation === "execute"\)\)\.toBe\(false\)/);
  return 'guard negado não monta workspace; 200/items vazio e forbidden permanecem distintos, sem canvas sintético';
}, journey, '{access.ok ? (', '{true ? (', /negação monta workspace/, [
  ['app/app/journey/_components/analytics/AnalyticsWorkspace.tsx','catalog.value.items.length === 0','catalog.value.items.length > 0',/vazio passou/],
]);

const metrics='app/app/metrics/_components/MetricsClient.tsx';
proof('COMP-FAMILIAS-CONTROLE', 'AST por ramo e tabela', read => {
  const tree=ast(read(metrics));
  const branch=nodes(tree,n=>ts.isIfStatement(n)&&/isLoading/.test(n.expression.getText()))[0];
  const loading=(isLoading,isError,data)=>pure(`exports.value=${branch.expression.getText()};`,{isLoading,isError,data}).value;
  assert.deepEqual([loading(true,false,{}),loading(false,true,{}),loading(false,false,null),loading(false,false,{})],[true,true,true,false],'predicado de loading/erro invertido');
  assert(branch?.thenStatement && /role="status"/.test(branch.thenStatement.getText()),'loading deixou de ser retorno de estado');
  assert(!/funnelTotal|metrics\.funnel/.test(branch.thenStatement.getText()));
  assert.match(branch.thenStatement.getText(), /role="alert"/);
  assert.deepEqual(renderedText(branch.thenStatement),['Carregando…','Erro ao carregar métricas.'],'retorno de métricas contém conteúdo que não é carregamento ou erro');
  const table=slice(read('app/app/kanban/_client.tsx'),'<Table aria-label={t("Funis")}', '</Table>');
  assert.match(table,/funis\.map[\s\S]*data-funnel-part="row"[\s\S]*pedirArquivamento\(funil\.id, false\)/);
  assert(!/<Checkbox|type="checkbox"/.test(table),'seleção em lote introduzida');
  return 'loading e erro retornam antes das métricas; Funis conserva ação por linha, sem checkbox em lote';
}, metrics, 'isLoading || isError || !data', '!isLoading || isError || !data', /predicado de loading/, [
  ['app/app/kanban/_client.tsx','<TableBody>','<TableBody><Checkbox />',/seleção em lote/],
]);

const ads='app/app/ads/meta/page.tsx';
const authServer='lib/auth/server.ts';
asyncProof('COMP-FAMILIAS-GUARD', 'composição isolada do resolver e da entrada da página', async read => {
  const src=read(ads);
  const decl=nodes(ast(src),n=>ts.isVariableDeclaration(n)&&n.name.getText()==='podeConectar')[0];
  const flow=slice(src,'const user = await requireAuth();','const admin = createAdminClient();');
  const resolver=read(authServer);
  const roles=nodes(ast(read('lib/auth/types.ts')),n=>ts.isVariableDeclaration(n)&&n.name.getText()==='ROLE_RANK')[0];
  const ROLE_RANK=pure(`exports.value=${roles.initializer.getText()};`).value;
  assert.match(read('lib/impersonate/support.ts'),/access_mode: z\.enum\(\["full", "support_readonly"\]\)/);
  const redirect=to=>{ const error=new Error('redirect sintético'); error.destination=to; throw error; };
  const evaluate=async user=>{
    let role;
    let cookieReads=0;
    const resolverStub=pure(`${declaration(resolver,'escolherMembroAtivo')}\n${declaration(resolver,'resolveActiveOrg')}\nexports.resolve = resolveActiveOrg;`,{
      redirect, ACTIVE_ORG_COOKIE:'active_org', cookies:async()=>{
        cookieReads++;
        return {get:name=>{assert.equal(name,'active_org'); return {value:'vinculo-sintetico'};}};
      },
    });
    const page=pure(`exports.run=async()=>{${flow}\nreturn ${decl.initializer.getText()};};`,{
      redirect, ROLE_RANK, requireAuth:async()=>user, resolveActiveOrg:async authUser=>{
        const org=await resolverStub.resolve(authUser);
        role=org?.role;
        return org;
      },
    });
    try {
      const cta=await page.run();
      return [role,cta?'link':'sem link',cookieReads];
    } catch(error) {
      if (!error.destination) throw error;
      return [role,error.destination,cookieReads];
    }
  };
  const ordinary=role=>({organizations:[{organization_id:'vinculo-sintetico',organization_name:'Vínculo sintético',role}], support:null, is_platform_admin:false});
  const platform={...ordinary('manager'),is_platform_admin:true};
  const supported=access_mode=>({...platform,support:{access_mode,status:'active',organization_id:'suporte-sintetico',name:'Suporte sintético'}});
  assert.deepEqual(await evaluate(ordinary('manager')),['manager','sem link',1],'manager sem plataforma obteve link ou foi bloqueado');
  assert.deepEqual(await evaluate(ordinary('admin')),['admin','link',1],'admin do tenant perdeu sua via');
  assert.deepEqual(await evaluate(platform),['manager','link',1],'via independente de plataforma divergiu');
  assert.deepEqual(await evaluate(supported('full')),['admin','link',0],'suporte full não projetou admin com link antes do vínculo');
  assert.deepEqual(await evaluate(supported('support_readonly')),['viewer','/403',0],'suporte somente leitura não foi negado antes do estado sem conexão');
  assert.match(src,/\{podeConectar && \([\s\S]*href="\/app\/settings\/meta-ads"/);
  const layout=read('app/admin/(protected)/layout.tsx');
  assert.match(layout,/const \{ user \} = await requirePlatformAdmin\(\);[\s\S]*return \([\s\S]*<AdminShell /,'layout não espera guard antes de renderizar');
  const guard=read('lib/auth/requirePlatformAdmin.ts');
  assert.match(guard,/if \(!paRow\) \{\s*redirect\("\/admin\/forbidden"\);\s*\}[\s\S]*return \{/,'negação de plataforma não interrompe saída');
  assert.match(read('tests/unit/analytic-review-meta.test.tsx'),/fixture\.role = "manager";[\s\S]*expect\(doc\.querySelector\("a"\)\)\.toBeNull\(\)/);
  return 'resolver e entrada Meta Ads: sem suporte manager sem link, admin com link, plataforma manager com link; suporte full=admin com link, readonly=viewer /403, ambos antes do vínculo; /admin mantém guard separado';
}, authServer, 'authUser.support.access_mode === "full" ? "admin" : "viewer"','"manager"', /suporte full não projetou admin/);

function reconcile() {
  const own = file => fs.readFileSync(path.join(__dirname,file),'utf8');
  const original = actual('docs/agrelli/identidade-analitica/TASKS.md');
  const old = actual('docs/agrelli/identidade-analitica-migracao.md');
  const active = 'openspec/changes/concluir-identidade-analitica/';
  const residual = actual(active+'tasks.md');
  const ids = text => [...text.matchAll(/^- \[[ x~]\] (\d+\.\d+) /gm)].map(m=>m[1]);
  const B = ids(own('tasks.md'));
  const A = ids(residual);
  assert.equal(A.length,9);
  assert.equal(residual.match(/^- \[[ x~]\].*incidente de validação/gmi)?.length,1);
  assert(![own('tasks.md'),residual].some(t=>/^- \[[ x~]\].*J0(?:49|5[0-5])\b/m.test(t)));
  const F = [...original.split('## Registro de execução')[0].matchAll(/^\| (F\d+\.\d+) \|[^\n]*\| (verified|implemented|pending) \|$/gm)].map(m=>m.slice(1));
  const V = [...slice(original,'### Tasks e microcontratos de resultado','### Sequenciamento').matchAll(/^\| (V\d\d) · [^·]+ · ([^|]+)\|/gm)].map(m=>[m[1],m[2].trim()]);
  const descriptions=new Map([
    ...[...original.split('## Registro de execução')[0].matchAll(/^\| (F\d+\.\d+) \| ([^|]+) \|/gm)].map(m=>m.slice(1)),
    ...[...original.matchAll(/\["(V\d\d) ([^"]+)"\]/g)].map(m=>m.slice(1)),
  ]);
  const anchors = new Map();
  for (const [,phase,body] of old.matchAll(/^### Fase (\d) .*?\n([\s\S]*?)(?=^### Fase |^## |$(?![\s\S]))/gm)) {
    let row=0;
    for (const [,item] of body.matchAll(/^- \[ \] (.*)$/gm)) {
      anchors.set(`P01-F${phase}-${String(++row).padStart(2,'0')}`,item.replace(/\[([^\]]+)\]\([^)]+\)/g,'$1'));
    }
  }
  assert.deepEqual([F.length,V.length,anchors.size],[43,11,33]);
  const observed=new Map([...F,...V,...Array.from(anchors.keys(),id=>[id,'[ ]'])]);
  assert.equal(observed.get('F7.2'),'implemented');
  assert.equal(observed.get('F7.5'),'implemented');
  const destinations = {
    'B 2.1':'F0.1 F0.2 F0.3 F0.4 F0.5 F0.7 F0.8 F0.9 V00 V01 V10 P01-F0-02 P01-F0-03 P01-F0-05 P01-F0-06',
    'B 1.1':'F1.1 F1.2 F1.3 F1.4 F1.5 F1.6 F1.7 F2.1 F2.2 F2.3 F2.4 F3.1 F3.3 F5.5 F7.1 V02 V03 V04 V05 P01-F0-04 P01-F1-01 P01-F1-02 P01-F1-03 P01-F1-04 P01-F1-05 P01-F1-06 P01-F2-01 P01-F2-03 P01-F3-01 P01-F3-03 P01-F3-04 P01-F5-04 P01-F7-01',
    'B 1.2':'F3.2 F4.1 F4.2 F4.3 F4.4 V06 P01-F3-02 P01-F4-01 P01-F4-02 P01-F4-03 P01-F4-04',
    'B 1.3':'F0.6 F2.5 F7.2 V07 V08 P01-F0-01 P01-F2-02 P01-F7-02',
    'B 1.4':'F5.1 F5.2 F5.3 F6.1 F6.2 F6.3 F6.4 F6.5 V09 P01-F5-01 P01-F5-02',
    'A 2.1':'F5.4 P01-F5-03 P01-F5-04', 'A 2.2':'F2.4 F6.5 V04 P01-F2-03',
    'A 2.3':'F6.1 V09', 'A 3.1':'F7.2 P01-F7-03', 'A 3.2':'F7.3 V10 P01-F7-04 P01-F7-05',
    'A 3.3':'F7.4 P01-F7-05', 'A 3.4':'F7.5 P01-F7-06',
  };
  const scopes = ['agrelli-identidade-analitica-base','agrelli-navegacao-analitica','agrelli-vitrine-analitica','agrelli-composicoes-analiticas'];
  const requirementCodes = text=>[...text.matchAll(/^### Requirement: ([A-Z-]+) — /gm)].map(m=>m[1]);
  const legalCodes=new Set([...scopes.flatMap(scope=>requirementCodes(own(`specs/${scope}/spec.md`))),...['agrelli-operacao-residual-visual','agrelli-verificacao-integrada-visual'].flatMap(scope=>requirementCodes(actual(`${active}specs/${scope}/spec.md`)))]);
  // Disposição editorial cotejada com os donos de domínio e o quadro anterior.
  // Não basta resolver o nome do contrato: casos com o mesmo B também diferem.
  const routing=[
    ['','F0.1 F0.2 F0.3 F0.4 F0.5 F0.7 F0.8 F0.9 V00 P01-F0-02 P01-F0-03 P01-F0-05 P01-F0-06'],
    ['VITRINE-PROVENIENCIA','F0.6 F2.5 V07 V08 P01-F0-01 P01-F2-02'],
    ['BASE-MODO','F1.1 F1.7 F5.5 P01-F0-04'],
    ['BASE-COMPONENTES','F1.2 F1.3 F1.6 F2.1 F2.2 F2.3 F3.1 F3.3 V03 V05 P01-F1-01 P01-F1-02 P01-F2-01 P01-F2-03 P01-F3-01 P01-F3-03 P01-F3-04'],
    ['BASE-MARCA','F1.4 F1.5 P01-F1-04 P01-F1-05'],['BASE-COMPONENTES PROVA-MATRIZ','F2.4 V04'],
    ['NAV-CATALOGO','F3.2 F4.1 P01-F3-02 P01-F4-02'],['NAV-FRAME','F4.2 F4.3 F4.4 P01-F4-01 P01-F4-03 P01-F4-04'],
    ['COMP-INBOX','F5.1 F5.2 F5.3 P01-F5-01 P01-F5-02'],['PROVA-INBOX','F5.4 P01-F5-03'],
    ['COMP-JORNADA PROVA-SEAM','F6.1 V09'],['COMP-FAMILIAS','F6.2 F6.3 F6.4'],['COMP-FAMILIAS PROVA-MATRIZ','F6.5'],
    ['BASE-MARCA BASE-MODO','F7.1 P01-F1-06 P01-F7-01'],['OP-LEGADO VITRINE-ROTA','F7.2'],['PROVA-INTEGRAL','F7.3 V10 P01-F7-04'],
    ['OP-INSTALACAO','F7.4'],['OP-RESIDUOS','F7.5 P01-F7-06'],['BASE-MARCA COMP-JORNADA','V01'],['BASE-COMPONENTES BASE-MARCA','V02 P01-F1-03'],
    ['NAV-CATALOGO NAV-FRAME','V06'],['BASE-MODO PROVA-INBOX','P01-F5-04'],['VITRINE-ROTA','P01-F7-02'],
    ['OP-LEGADO','P01-F7-03'],['OP-INSTALACAO PROVA-INTEGRAL','P01-F7-05'],
  ];
  const routes=new Map(routing.flatMap(([codes,list])=>list.split(' ').map(id=>[id,codes])));
  assert.equal(routes.size,observed.size);
  const key='F\\d+\\.\\d+|V\\d{2}|P01-F\\d+-\\d{2}';
  function verifyMap(design) {
    const states=new Map();
    for (const [,members,state] of slice(design,'### Estado literal da origem × disposição atual','### 43 entradas F').matchAll(/^\| (.+?) \| `([^`]+)`[^\n]*$/gm)) {
      for (const [,first,last] of members.matchAll(new RegExp(`(${key})(?:–(${key}|\\d{2}))?`,'g'))) {
        const [_, prefix, number]=first.match(/^(.*?[.\-]|V)(\d+)$/);
        const end=last ? last.match(/\d+$/)[0]:number;
        for(let n=+number;n<=+end;n++) {
          const id=prefix+String(n).padStart(number.length,'0');
          assert(!states.has(id),'estado duplicado');
          states.set(id,state);
        }
      }
    }
    assert.deepEqual(states,observed,'estado de origem divergiu');
    const mapped=new Set();
    for(const [,id,origin,evidence,last] of design.matchAll(new RegExp(`^\\| (${key})(?: — ([^|]+))? \\| ([^|]+?) \\| (.+) \\|$`,'gm'))) {
      assert(!mapped.has(id),'origem duplicada');
      mapped.add(id);
      if(anchors.has(id)) assert(anchors.get(id).startsWith(evidence),'âncora divergiu');
      else {
        const original=descriptions.get(id);
        assert(original,`assunto de origem ausente: ${id}`);
        assert.equal(origin.trim(),original.trim(),`assunto sem vínculo com a origem: ${id}`);
      }
      if(id==='F7.2') {
        const modes=pure(actual(modePath)).resolveVisualMode;
        assert.equal(modes('legacy','/app/inbox'),'legacy');
        assert.match(actual(env),/CRM_VISUAL_MODE: z\.enum\(\["legacy",/);
        assert.match(actual(oldDesign),/redirect\("\/design-agrelli"\)/);
        assert.match(evidence,/^Redirect implementado; modo `legacy` ainda é opção do tenant$/,'disposição F7.2 não conserva o rollback existente');
      }
      const tail=anchors.has(id)?last:evidence+' | '+last;
      const actualDest=new Set([...tail.matchAll(/\b[BA] \d+\.\d+\b/g)].map(m=>m[0]));
      const expectedDest=new Set(Object.entries(destinations).filter(([,list])=>list.split(' ').includes(id)).map(([d])=>d));
      assert.deepEqual(actualDest,expectedDest,'destino individual divergiu');
      for(const d of actualDest) assert((d[0]==='B'?B:A).includes(d.slice(2)),d);
      const codes=[...new Set(last.match(/\b(?:BASE|NAV|VITRINE|COMP|PROVA|OP)-[A-Z]+\b/g)??[])].sort();
      for(const code of codes) assert(legalCodes.has(code),code);
      assert.equal(codes.join(' '),routes.get(id),`contrato não corresponde à obrigação: ${id}`);
    }
    assert.deepEqual(mapped,new Set(observed.keys()),'origem faltante');
  }
  const design=own('design.md');
  verifyMap(design);
  for(const [from,to,why] of [
    ['`implemented` (31)','`pending` (31)',/estado de origem/],
    [/^\| F0\.1 — .*\n/m,'',/origem faltante/],
    ['| P01-F5-04 |','| P01-F5-03 |',/origem duplicada/],
    ['Avaliar as três pranchas exploded e incorporar correções em DESIGN/mapa','Avaliar duas pranchas exploded',/âncora divergiu/],
    ['permanece aberto | PROVA-INBOX / A 2.1','permanece aberto | PROVA-INBOX / A 2.2',/destino individual/],
    ['F0.1 — PRD com escopo, requisitos, aceite e exclusões','F0.1 — Assunto de operação sem relação',/assunto sem vínculo/],
    [/^(\| F4.2 .+?)NAV-FRAME/m,'$1NAV-CATALOGO',/contrato não corresponde à obrigação: F4.2/],
  ]) assert.throws(()=>verifyMap(swap(design,from,to)),why);
  const verifyResidual = content=>assert(!/^- \[[ x~]\].*J049\b/m.test(content),'J049 duplicada como tarefa');
  verifyResidual(residual);
  assert.throws(()=>verifyResidual(residual+'\n- [ ] 9.9 Refazer J049\n'),/J049 duplicada/);
  for (const [,target] of design.matchAll(/\[[^\]\n]+\]\(([^)\n]+)\)/g)) {
    assert(fs.statSync(path.join(__dirname,target)).isFile());
    for(const prefix of ['openspec/changes/visual','openspec/changes/archive/2099-01-01-visual']) {
      assert.equal(path.posix.normalize(`${prefix}/${target}`),`${prefix}/${target}`);
    }
  }
  const index=actual('docs/index.md');
  const branding=actual('docs/agent-references/branding-and-navigation.md');
  for(const source of [index,branding]) assert.match(source,/openspec\/changes\/concluir-identidade-analitica\/tasks\.md/);
  assert.match(branding,/\[DESIGN 2\.4\]\(\.\.\/\.\.\/DESIGN\.md\).*\[SDD Analítico\]/);
  assert.match(actual('ARCHITECTURE.md'),/identidade-analitica|Identidade Analítica/);
  const journeyTasks=actual('docs/agrelli/jornada-aquisicao/TASKS.md');
  for(let i=49;i<=55;i++) assert(journeyTasks.includes(`J0${i}`));
  console.log('2.1 | 43 F + 11 V + 33 caixas: 87 estados/destinos/requisitos e âncoras conferidos; oito controles recusados; entradas docs/branding/arquitetura e links internos nas duas profundidades conferidos; 9 tarefas residuais preservadas. Revisão independente pendente.');
}

(async()=>{
  for(const run of asynchronous) await run();
  const plan=fs.readFileSync(path.join(__dirname,'plan.md'),'utf8');
  const deltas=fs.readdirSync(path.join(__dirname,'specs')).map(scope=>fs.readFileSync(path.join(__dirname,'specs',scope,'spec.md'),'utf8'));
  const inboxBody=deltas.flatMap(delta=>[...delta.matchAll(/^### Requirement: COMP-INBOX[^\n]*\n\n([^\n]+)\n/gm)])[0]?.[1];
  assert(inboxBody,'corpo de COMP-INBOX ausente');
  compareInboxNorm(inboxBody,actual(inboxCss));
  const specPairs=compareDeltas(deltas,proofs,(id,{WHEN:w,THEN:t})=>{
    if(id==='COMP-INBOX-LARGO') {
      const css=actual(inboxCss);
      const actualCases=[[+w[1],+w[0]],[+t[0],+t[1]],[+t[2],+t[3]]].map(point=>inboxCells(css,...point));
      assert.deepEqual(actualCases.map(x=>[x.columns,x.context]),[[3,'inline'],[2,'Sheet'],[2,'Sheet']]);
    } else if(id==='COMP-INBOX-DUAS') {
      const css=actual(inboxCss);
      const cases=[[+w[0],+w[1]],[+t[0],+t[1]],[+t[2],+t[3]]].map(point=>inboxCells(css,...point));
      assert.deepEqual(cases.map(x=>[x.columns,x.context,x.back]),[[2,'Sheet',false],[1,'Sheet',true],[1,'Sheet',true]]);
    } else if(id==='MODO-LIMITE') {
      assert.equal(pure(actual(modePath)).resolveVisualMode(w[0],w[1]),'legacy');
    } else if(id==='VITRINE-ENTRADA'||id==='VITRINE-EXATA') {
      assert.deepEqual(w.map(pure(actual(publicPaths)).isPublicPath),id==='VITRINE-ENTRADA'?[true,false]:[false,false,false]);
    } else if(id==='NAV-DRAWER') {
      assert.equal(actual(chrome).match(/mobileQuery = "\(width < (\d+)px\)/)[1],w[0]);
    } else if(id==='MARCA-PADRAO') {
      assert.deepEqual([actual(apple).match(/width: (\d+)/)[1],...[...actual('app/manifest.ts').matchAll(/src: "\/brand-icon\/(\d+)"/g)].map(m=>m[1])],t);
    }
  });
  const planPairs=[...plan.matchAll(/^Rule scenario: (.*)$/gm)].map(match=>match[1]);
  assert.equal(new Set(specPairs).size,specPairs.length);
  assert.deepEqual(planPairs.sort(),specPairs.sort(),'pares BR/AC dos deltas e plano divergiram');
  let total=0;
  for(const block of plan.split(/^## Task /m).slice(1)) {
    const task=block.match(/^([\d.]+):/)[1];
    for(const [,br,ac] of block.matchAll(/^Rule scenario: (BR-\S+) => AC-IA-(\S+)$/gm)) {
      const result=proofs.get(ac);
      assert(result, `${task}/${br}/${ac} sem prova`);
      console.log(`${task} ${br} AC-IA-${ac} | ${result.kind} | íntegro: ${result.observation} | fonte recusada: ${result.rejection} | inversões WHEN e THEN recusadas`);
      total++;
    }
  }
  assert.equal(total,proofs.size);
  reconcile();
  const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'candidate-manifest.json'),'utf8'));
  const bound=new Set(manifest.paths.filter(x=>x.state==='present').map(x=>x.path));
  assert.deepEqual([...reads].filter(f=>!bound.has(f)).sort(),[], 'fontes de prova não vinculadas ao manifesto');
  assert.match(actual('docs/agrelli/jornada-aquisicao/README.md'),/VISUAL\.md/);
  assert.match(actual('docs/agrelli/jornada-aquisicao/VISUAL.md'),/composição 01/i);
  console.log(`${total} pares documentais: fonte íntegra aceita, contraprovas recusadas; 42 contrastes de delta; ${reads.size} fontes lidas e vinculadas.`);
})();
