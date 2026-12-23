process.env.TZ='America/Sao_Paulo';
const assert=require('node:assert/strict'),fs={...require('node:fs'),readFileSync:require('./widget-v2-legacy-read.cjs')},path=require('node:path'),crypto=require('node:crypto'),postcss=require('postcss'),ts=require('typescript');
const root=path.resolve(__dirname,'..'),baseline=require('./home13-baseline.json');
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
let count=0;function test(name,fn){fn();console.log('OK HOME13 '+(++count)+' '+name);}
const oldHarness=read('tests/final-home-cards-pix.cjs').split('const initial=')[0].replace(/^const .*require\('\.\.\/\.operational-tests[^\n]*\n/gm,''),hm={exports:{}};
new Function('__dirname','require','module',oldHarness+'\nmodule.exports={homeHarness,homeProps,nodes,text};')(__dirname,require,hm);
const {homeHarness,homeProps,nodes,text}=hm.exports;
const app=require('./home-mobile14-baseline.json').original['components/DmpApp.tsx'],home=homeHarness(app),originalHome=homeHarness(baseline.original['components/DmpApp.tsx']);
const prefix=read('tests/master-five.cjs').split("test('controle geral")[0].replaceAll('2026-10-03T12:00:00Z','2026-10-13T12:00:00Z'),m={exports:{}};
new Function('__dirname','require','module',prefix+'\nmodule.exports={load,render,rerender,nodes};')(__dirname,require,m);
const {load,render,rerender}=m.exports,Performance=load(path.join(root,'components/performance/PerformancePage.tsx')).default,Summary=load(path.join(root,'components/performance/PerformanceSummaryInsights.tsx')).default;
const activity=(id,date,type,extras={})=>({id,date,type,source:'MANUAL',title:id,durationMinutes:30,distanceKm:0,elevationMeters:0,...extras});
const data={version:1,activities:[activity('aug','2026-08-30','PILATES'),activity('sep1','2026-09-03','CYCLING',{distanceKm:10,elevationMeters:100}),activity('sep2','2026-09-30','STRENGTH'),activity('oct','2026-10-01','CYCLING',{distanceKm:99}),activity('past','2025-12-31','CYCLING',{distanceKm:8}),activity('leap','2024-02-29','PILATES')],assessments:[],goals:[],records:[]};
const monthButton=(tree,name)=>nodes(tree,n=>n.type==='button'&&n.props['aria-label']===name)[0];
// Use the actual calendar controls from the fixed 13/10/2026 clock. A new
// useState in Performance must not silently shift the selected month.
function perf(month='2026-10'){
  const [year,n]=month.split('-').map(Number);
  const delta=(year-2026)*12+n-10;
  let tree=render(Performance,{}, {0:data,1:false});
  for(let i=0;i<Math.abs(delta);i++){
    monthButton(tree,delta<0?'Mês anterior':'Próximo mês').props.onClick();
    tree=rerender(Performance,{});
  }
  return tree;
}
const metric=(tree,label)=>nodes(tree,n=>typeof n.type==='function'&&n.props.label===label)[0];
const viewActivities=tree=>nodes(tree,n=>n.type==='button'&&text(n).trim()==='Ver atividades')[0];
function checkMonth(tree,name,year,count){
  const label='Calendário de atividades de '+name+' de '+year;
  const board=nodes(tree,n=>n.type==='section'&&n.props['aria-label']===label)[0];
  assert.ok(board,label);
  const total=count+(count===1?' treino':' treinos');
  assert.equal(text(nodes(board,n=>n.props.className==='month52')[0]).trim(),total+' no mês');
  const panel=nodes(tree,n=>n.type==='aside'&&nodes(n,c=>c.type==='h2'&&text(c).trim()===name).length)[0];
  assert.ok(panel,'Resumo de '+name);
  assert.equal(text(nodes(panel,n=>n.type==='b')[0]).trim(),total);
  assert.ok(viewActivities(panel));
}
const css=require('./home-visual13-baseline.json').original['components/HomeCentral.module.css'],delta=css.slice(baseline.original['components/HomeCentral.module.css'].length),sheet=postcss.parse(css);
function declarations(selector,width){const values={};sheet.walkRules(r=>{if(!r.selector.split(',').map(s=>s.trim()).includes(selector))return;for(let p=r.parent;p;p=p.parent)if(p.type==='atrule'&&p.name==='media'){const min=p.params.match(/min-width:\s*(\d+)px/),max=p.params.match(/max-width:\s*(\d+)px/);if(min&&width<+min[1]||max&&width>+max[1])return;}r.walkDecls(d=>values[d.prop]=d.value);});return values;}
const grid='.central :global(.today-highlight-grid.todoist-home-grid)',row=card=>grid+'>:global(.'+card+') :global(.highlight-lines)>small';
test('todo CSS adicionado fica em min-width 901px e no centro autorizado',()=>{assert.ok(css.startsWith(baseline.original['components/HomeCentral.module.css']));const ast=postcss.parse(delta);for(const n of ast.nodes)if(n.type!=='comment'){assert.equal(n.type,'atrule');assert.equal(n.params,'(min-width:901px)');n.walkRules(r=>assert.ok(r.selector.split(',').every(s=>s.trim().startsWith('.central'))));}assert.doesNotMatch(delta,/sidebar|spotify|today-notes-card|performance-today-card|mini-month/);});
for(const width of [1920,1600,1440,1280])test('desktop '+width+': quatro linhas e cinco linhas finas, ícones/cor/clique preservados',()=>{for(const card of ['today-summary-card','month-closing-today-card']){const v=declarations(row(card),width);assert.equal(v['min-height'],'36px');assert.equal(v.display,'flex');assert.equal(v.width,'100%');assert.equal(v.overflow,'visible');assert.equal(declarations(grid+'>:global(.'+card+')',width)['align-self'],'start');assert.equal(declarations(grid+'>:global(.'+card+') :global(.highlight-lines)',width).gap,'4px');}assert.equal(declarations('.central',width)['row-gap'],'6px');assert.equal(declarations(grid+'>:global(.month-closing-today-card) :global(.highlight-lines)>small[data-home-metric="pilates"]',width).display,'none');const actual=home.render(homeProps(),true),keys=nodes(actual,n=>n.props['data-home-metric']).map(n=>n.props['data-home-metric']);assert.deepEqual(keys,['programmed','attended','absent','remaining','sessions','assessments','kids','cycling','strength','pilates']);});
function activeCss(source,width){const out=[];postcss.parse(source).walkRules(r=>{for(let p=r.parent;p;p=p.parent)if(p.type==='atrule'&&p.name==='media'){const min=p.params.match(/min-width:\s*(\d+)px/),max=p.params.match(/max-width:\s*(\d+)px/);if(min&&width<+min[1]||max&&width>+max[1])return;}out.push(r.toString());});return out;}
for(const width of [320,390])test('mobile '+width+': CSS e conteúdo renderizado idênticos',()=>{assert.deepEqual(activeCss(css,width),activeCss(baseline.original['components/HomeCentral.module.css'],width));const p=homeProps();p.events=[{id:'kids1',summary:'Kids Laranja',start:'2026-10-05T16:00:00-03:00',end:'2026-10-05T17:00:00-03:00',allDay:false}];assert.equal(text(home.render(p,false)),text(originalHome.render(p,false)));});
test('Kids desktop 1/2/3 aulas só horário/categoria, mesmas aulas e callbacks',()=>{const p=homeProps();let picked;p.onKids=e=>picked=e.id;for(const length of [1,2,3]){p.events=['Laranja','Vermelho','Verde'].slice(0,length).map((category,i)=>({id:'kids'+i,summary:'Kids '+category,start:`2026-10-05T${16+i}:00:00-03:00`,end:`2026-10-05T${17+i}:00:00-03:00`,allDay:false}));const tree=home.render(p,true),rows=nodes(tree,n=>n.props.className==='today-kids-inline-row');assert.equal(rows.length,length);rows.forEach((n,i)=>{assert.equal(text(n).trim(),`${16+i}h00 ${['Laranja','Vermelho','Verde'][i]}`);n.props.onClick({stopPropagation(){}});assert.equal(picked,'kids'+i);for(const key of ['Enter',' ']){n.props.onKeyDown({key,preventDefault(){}});assert.equal(picked,'kids'+i);}});assert.doesNotMatch(rows.map(text).join(' '),/Kids:|Bola/);}});
test('Kids sem aulas não cria faixa nem espaço vazio',()=>{const p=homeProps();p.events=[];assert.equal(nodes(home.render(p,true),n=>n.props.className==='today-kids-inline').length,0);});
const cascadeSource=read('tests/post-live-visual.cjs');
const cssHelper=cascadeSource.slice(cascadeSource.indexOf('function element('),cascadeSource.indexOf('const oldHome='));
const cm={exports:{}};new Function('module','active',cssHelper+'\nmodule.exports={element,cascade,card};')(cm,rule=>true);
// O filtro de media query real é fornecido separadamente para cada largura.
function activeRule(rule,width){for(let p=rule.parent;p;p=p.parent)if(p.type==='atrule'&&p.name==='media'){const min=p.params.match(/min-width:\s*(\d+)px/),max=p.params.match(/max-width:\s*(\d+)px/);if(min&&width<+min[1]||max&&width>+max[1])return false;}return true;}
for(const width of [1280,1440,1600,1920])test('cascata global real '+width+': faixa Kids horizontal e linhas finas em qualquer ordem CSS',()=>{const current={exports:{}};new Function('module','active',cssHelper+'\nmodule.exports={element,cascade,card};')(current,rule=>activeRule(rule,width));const {element,cascade,card}=current.exports,k=card('today-summary-card'),inside=element('div',[],k),kids=element('span',['today-kids-inline'],inside),kid=element('span',['today-kids-inline-row'],kids),lines=element('span',['highlight-lines'],inside),line=element('small',[],lines),globals=postcss.parse(read('app/globals.css'));for(const sheets of [[globals,sheet],[sheet,globals]]){assert.equal(cascade(sheets,kids,width)['flex-direction'],'row');assert.equal(cascade(sheets,kids,width)['flex-wrap'],'wrap');assert.equal(cascade(sheets,kid,width).width,'auto');assert.equal(cascade(sheets,line,width)['min-height'],'36px');assert.equal(cascade(sheets,line,width)['overflow-y'],'visible');}});
test('Kids várias aulas quebra entre registros e separa por pontos',()=>{assert.equal(declarations('.central :global(.today-summary-card) :global(.today-kids-inline)',1280)['flex-wrap'],'wrap');assert.equal(declarations('.central :global(.today-summary-card) :global(.today-kids-inline-row)',1280)['white-space'],'nowrap');assert.equal(declarations('.central :global(.today-summary-card) :global(.today-kids-inline-row)+:global(.today-kids-inline-row)::before',1280).content,"'•'");});
for(const key of ['programmed','attended','absent','remaining','sessions','assessments','kids','cycling','strength'])test('indicador Home '+key+' continua abrindo detalhamento correto',()=>{const p=homeProps();const tree=home.render(p,true);const target=nodes(tree,n=>n.props['data-home-metric']===key)[0];assert.ok(target.props.onClick);assert.equal(target.props.tabIndex,0);target.props.onClick();const next=home.rerender(p);assert.equal(nodes(next,n=>n.props.className?.includes('home-exact-detail')).length,1);});
test('Calendário, Treino, Agenda, Compromissos, laterais e funções intactos: reversão do único trecho JSX',()=>{const old='<b>{formatCalendarTime(event)}</b>\n                  <span> · {kidsCategoryName(item.category)}</span>',fresh='<b>{desktop?formatCalendarTime(event).replace(":","h"):formatCalendarTime(event)}</b>\n                  <span>{desktop?` ${item.category==="RED"?"Vermelho":item.category==="ORANGE"?"Laranja":item.category==="GREEN"?"Verde":"Amarelo"}`:` · ${kidsCategoryName(item.category)}`}</span>';assert.equal(app.replace(fresh,old).replace(/function MiniMonthCalendar[\s\S]*?(?=\nfunction )/,require('./home-pendencias13-baseline.json').original['components/DmpApp.tsx'].match(/function MiniMonthCalendar[\s\S]*?(?=\nfunction )/)[0]),baseline.original['components/DmpApp.tsx']);});
test('Performance setembro: título, contagens, km, tempo e altimetria reais',()=>{
  const tree=perf('2026-09');
  checkMonth(tree,'Setembro',2026,2);
  assert.equal(metric(tree,'Distância no mês').props.value,'10,0 km');
  assert.equal(metric(tree,'Tempo no mês').props.value,'1h');
  assert.equal(metric(tree,'Altimetria no mês').props.value,'100 m');
  assert.equal(metric(tree,'Sequência atual').props.value,'0 dias');
});
test('navegação Outubro → Setembro → Agosto → Setembro sincroniza ao clicar',()=>{
  let tree=perf();
  checkMonth(tree,'Outubro',2026,1);
  for(const [direction,name,count] of [['Mês anterior','Setembro',2],['Mês anterior','Agosto',1],['Próximo mês','Setembro',2]]){
    monthButton(tree,direction).props.onClick();
    tree=rerender(Performance,{});
    checkMonth(tree,name,2026,count);
  }
});
for(const label of ['Distância no mês','Tempo no mês','Altimetria no mês','Ver atividades'])test('Performance clique '+label+' abre somente mês selecionado',()=>{
  let tree=perf('2026-09');
  const trigger=label==='Ver atividades'?viewActivities(tree):metric(tree,label);
  trigger.props.onClick();
  tree=rerender(Performance,{});
  const modal=nodes(tree,n=>n.props.eyebrow==='ORIGEM DOS INDICADORES')[0];
  assert.equal(modal.props.title,'Atividades de 09/2026');
  assert.deepEqual(nodes(modal,n=>n.props.activity).map(n=>n.props.activity.id),['sep2','sep1']);
});
test('virada Janeiro 2026 → Dezembro 2025 usa ano selecionado, preserva totais anuais gerais',()=>{
  let tree=perf('2026-01'),year=metric(tree,'Distância no mês').props.detail;
  monthButton(tree,'Mês anterior').props.onClick();
  tree=rerender(Performance,{});
  assert.equal(metric(tree,'Distância no mês').props.value,'8,0 km');
  assert.equal(metric(tree,'Distância no mês').props.detail,year);
  checkMonth(tree,'Dezembro',2025,1);
});
test('mês vazio mantém zero e lista vazia, sem importar mês atual',()=>{
  let tree=perf('2026-07');
  checkMonth(tree,'Julho',2026,0);
  assert.match(text(tree),/Sem atividades neste mês/);
  viewActivities(tree).props.onClick();
  tree=rerender(Performance,{});
  const modal=nodes(tree,n=>n.props.eyebrow==='ORIGEM DOS INDICADORES')[0];
  assert.equal(modal.props.title,'Atividades de 07/2026');
  assert.match(text(modal),/Nenhuma atividade registrada neste mês/);
  assert.equal(nodes(modal,n=>n.props.activity).length,0);
});
function summary(month){return render(Summary,{activities:data.activities,today:'2026-10-13',selectedMonth:month,goals:[],onConfigureGoal(){},onEditGoal(){},onOpen(){}});}
test('comparação mensal selecionada inclui último dia de setembro, anterior agosto',()=>{const tree=summary('2026-09'),totals=nodes(tree,n=>Array.isArray(n.props.items)&&Array.isArray(n.props.previous))[0];assert.deepEqual(totals.props.items.map(a=>a.id),['sep1','sep2']);assert.deepEqual(totals.props.previous.map(a=>a.id),['aug']);assert.match(text(tree),/30\/09\/2026/);});
test('fevereiro bissexto termina em 29/02, nunca cria 31/02',()=>{const tree=summary('2024-02');assert.match(text(tree),/29\/02\/2024/);assert.doesNotMatch(text(tree),/31\/02/);const totals=nodes(tree,n=>Array.isArray(n.props.previous))[0];assert.deepEqual(totals.props.items.map(a=>a.id),['leap']);});
test('mês corrente mantém parcial até hoje, demais registros históricos e últimas atividades intactos',()=>{const tree=summary('2026-10');assert.match(text(tree),/MÊS ATUAL PARCIAL/);assert.match(text(tree),/13\/10\/2026/);for(const month of ['2026-08','2026-09']){const selected=summary(month),sections=nodes(selected,n=>n.type==='section');const recent=sections.find(n=>text(n).includes('Atividade recente'));assert.match(text(recent),/13\/10\/2026/);const streak=nodes(selected,n=>n.type?.name==='PerformanceStreak')[0];assert.equal(streak.props.today,'2026-10-13');}});
test('evolução recebe ano/mês selecionados, mantendo callback existente',()=>{const tree=perf('2025-12'),evolution=nodes(tree,n=>n.type?.name==='PerformanceEvolution')[0];assert.equal(evolution.props.year,2025);assert.equal(evolution.props.month,12);assert.equal(typeof evolution.props.onOpenMonth,'function');});
test('navegar, consultar e renderizar não altera registros',()=>{const before=JSON.stringify(data);let tree=perf();monthButton(tree,'Mês anterior').props.onClick();tree=rerender(Performance,{});viewActivities(tree).props.onClick();rerender(Performance,{});summary('2026-09');assert.equal(JSON.stringify(data),before);});
test('todos os demais arquivos de produção preservados por hash da base 166d7e4',()=>{for(const [file,h]of Object.entries(baseline.hashes))assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file)).toString('binary').replace(/\r\n/g,'\n'),'binary').digest('hex'),h,file);});
console.log('HOME13: '+count+' testes passaram. DOM/CSS não equivale à homologação visual em navegador.');
