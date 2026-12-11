import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import { safeText, groupRows, requestFor, canPage, launchArgs, semanticTheme, shortTime, agentCatalog, historyCapability, sidebarLayout, sessionProfiles, liveAgents, liveMatch, trackClosed, heatmap, agentProvider, agentLedger, CLOSED_LIMIT } from '../mods/session-hub/model.js';

// Herdr 0.1.21 main: sheet-tabs header, bare Files/Changes in a stack beside the panes.
const nativeLayout=()=>({id:'root',type:'row',theme:'custom',toast:'personal-toast',options:{pane_gaps:{kind:'choice',default:'off'}},children:[
  {id:'sidebar',type:'column',children:[{id:'spaces',type:'block',content:{mod:'sheet-side',props:{part:'spaces'}}}]},
  {id:'work',type:'column',children:[{id:'tabs',type:'block',content:{mod:'sheet-tabs'}},
    {id:'work-body',type:'row',children:[{id:'sheet',type:'row',children:[{id:'main',type:'block',content:{tab:'active'}},
    {id:'panel',type:'column',hidden:true,size:{px:368},children:[{id:'panel-body',type:'stack',active:'files',children:[
      {id:'files',type:'block',content:{mod:'files',props:{bare:true}}},{id:'changes',type:'block',content:{mod:'changes',props:{bare:true}}}]}]}]}]}]}]});
// A personal copy of Herdr 0.1.15's main, docked by Hub 0.1.0.
const legacyLayout=()=>({id:'root',type:'row',children:[{id:'sidebar',type:'block',content:{mod:'spaces'}},
  {id:'work',type:'column',children:[{id:'tabs',type:'block',content:{mod:'tabs'}},
    {id:'panel',type:'column',hidden:true,size:{px:368},children:[{id:'panel-body',type:'stack',active:'files',children:[
      {id:'files',type:'block',content:{mod:'files'}},{id:'changes',type:'block',content:{mod:'changes'}}]}]}]}]});
const body=layout=>{const find=n=>n?.id==='panel-body'?n:(n?.children||[]).map(find).find(Boolean);return find(layout);};

test('literal transcript display, grouping, pagination and safe local launch', () => {
  assert.deepEqual(sessionProfiles({provider:'pi',targets:['pi']},[{id:'pi',label:'Pi'}]),[]);
  assert.equal(sessionProfiles({provider:'pi',targets:['personal']},[{id:'personal',label:'Personal'}])[0].label,'Personal');
  assert.deepEqual(sessionProfiles({provider:'pi',targets:['personal','work']},[{id:'personal',label:'Pi'},{id:'work',label:'Pi'}]).map(p=>p.label),['Pi (personal)','Pi (work)']);
  assert.equal(safeText('hello\u202e\x1b; $(x)'), 'hello; $(x)');
  assert.equal(groupRows([{cwd:'C:/a'}, {cwd:'C:/a'}, {}]).length, 2);
  assert.deepEqual(canPage(60, 125), {previous:true, next:true});
  assert.throws(() => launchArgs({argv:['x'],folder:'C:/a'}, {}, 'remote/t1'));
  const argv = ['python.exe', 'C:/path with spaces/helper.py', 'literal; $(text)'];
  assert.deepEqual(launchArgs({argv,folder:'C:/a'}, {title:'hello'}, 's1').argv, argv);
});

// The host mock checks behavior after deferred actions, not only initial render.
async function panel(initialHook,props={},savedPanels=null,legacy=false) {
  const pending = [], controls = new Map(), requests = [], runs = [], clipboard = [], styles=[], artwork=[], paths=[];
  let palette={chrome:'chrome',surface:'surface',background:'background',foreground:'foreground',muted:'muted',dim:'dim',raised:'raised',border:'border',input:'input',hover:'hover',selected:'selected',accent:'accent',solid:'solid',solid_foreground:'solid_foreground'};
  const row = {key:'a'.repeat(64), title:'Synthetic history', cwd:'C:/Project', targets:['personal'], provider:'claude', formatSupported:true, nativeId:'11111111-2222-4333-8444-555555555555'};
  let data = {rows:[row],total:1,profiles:[{id:'personal',label:'Personal',provider:'claude',roots:['C:/Account/projects'],configHome:'C:/Account',enabled:true,versionVerified:true,trustedProjects:[]}],statuses:[]};
  let fail = false, layoutState=nativeLayout(),usageHook=null,liveAgents=[],livePanes=[],sharedState={},checkingNow=false,machinesState=[{name:null,layout:'ready'}],listExtra={};
  const usageTotals={input:100,output:200,cacheRead:700,cacheWrite:50,tokens:1050,events:2,cost:null,pricedEvents:0,savings:null,sessions:1,cacheHit:.875};
  const usageData={totals:usageTotals,averages:{tokens:1050,events:2,cost:null,sessions:1,trimmed:0},
    models:[{key:'claude:test-model',...usageTotals}],projects:[{key:'Project',...usageTotals}],providers:[{key:'claude',...usageTotals}],
    timeline:[{key:'2026-11-10',...usageTotals,series:{claude:usageTotals}},{key:'2026-11-11',...usageTotals,series:{claude:usageTotals}}],
    start:'2026-11-10T00:00:00Z',end:'2026-11-12T00:00:00Z',timezone:'UTC',coverage:{},pending:0,sources:1,advanced:1,
    limits:[],rates:{},lastRefresh:'2026-11-12T00:00:00Z',scope:'Synthetic history'};
  let listHook = async request => { if(initialHook) { const hook=initialHook;initialHook=null;await hook(request,view,cx); } };
  function element(initial) {
    let id=initial;
    let proxy;
    proxy = new Proxy({}, {get(_, method) {
      if (method === 'then') return undefined;
      return (...args) => {
        if (method === 'id') id = args[0];
        if (['bg','text_color','border_color'].includes(method)) styles.push(args[0]);
        if (method === 'on_click') controls.set(id, args[0]);
        if (method === 'when' && args[0]) args[1](proxy);
        return proxy;
      };
    }});
    return proxy;
  }
  const inputs=[];
  const inputState = {new({value='',placeholder}={}) {
    const handlers={};
    const input={value:()=>value,set_value:v=>{value=v;},on:(name,fn)=>{handlers[name]=fn;},focus:()=>{input.focusCount=(input.focusCount||0)+1;},handlers,placeholder};
    inputs.push(input); return input;
  }};
  const cx={notify(){},focus_handle(){return {};},spawn(fn){pending.push(Promise.resolve().then(()=>fn(cx)));},
    timer:{after(_ms,fn){pending.push(Promise.resolve().then(()=>fn(cx)));}},stop_propagation(){},write_to_clipboard(t){clipboard.push(t);}};
  const host = {
    appHome:()=> 'C:/isolated', focused:()=>({space:'local'}), spaces:()=>[{id:'local',machine:null}], theme:()=>palette,
    props:()=>props,
    layout:()=>layoutState,
    panes:()=>livePanes,agents:()=>liveAgents,window:()=>({buttons:true,platform:'windows'}),settings:()=>({zoom:1}),openOverlay:()=>{},
    shared:key=>sharedState[key]??null,setShared:(key,value)=>{sharedState[key]=value;runs.push({name:'setShared',args:{key,value}});},
    checking:()=>checkingNow,layoutOptions:()=>({}),machines:()=>machinesState,
    writeTextFile:async(path,text,expected)=>{requests.push({action:'write-layout',path,text,expected});},
    closeOverlay:id=>runs.push({name:'closeOverlay',args:{id}}),
    readTextFile:async path=>path.includes('/layouts/')?null:JSON.stringify({schema:1,python:'python.exe',helper:'C:/helper.py',state:'C:/hub-state',base:'C:/'}),
    pickFolder:async()=> 'C:/Chosen folder',
    knownAgents:async()=>[{key:'claude',name:'Claude Code',icon:'icons/claude.svg',tint:false,run:['claude'],installed:true},
      {key:'cursor',name:'Cursor',icon:'icons/cursor.svg',tint:true,run:['agent'],installed:false},
      {key:'custom-agent',name:'Custom agent',run:['custom.exe'],installed:true}],
    nextCommand:()=>new Promise(()=>{}),
    exec:async(_exe,args)=>{
      if (args[0] === '--version') return {code:0,stdout:'herdr-app 0.1.21\n'};
      const req=JSON.parse(args.at(-1));requests.push(req);
      if(fail)return {code:1,stdout:JSON.stringify({ok:false,error:'Synthetic failure'})};
      let result=data;
      if(req.action==='list') { result={...data,...listExtra,querySnapshot:req.query||''};await listHook(req); }
      if(req.action==='preview')result={messages:[{role:'user',text:'literal $(text)'}],partial:true};
      if(req.action==='trust-project')data.profiles[0].trustedProjects=[req.confirmation];
      if(req.action==='resume')result={argv:['python.exe','literal arg'],folder:'C:/Project'};
      if(req.action==='refresh')result={advanced:1,statuses:[]};
      if(req.action.startsWith('usage')) {
        if(usageHook)await usageHook(req);
        if(req.action==='usage-price') {const k=req.rateProvider+':'+req.rateModel;if(req.rate===null)delete usageData.rates[k];else usageData.rates[k]=req.rate;}
        result=usageData;
      }
      return {code:0,stdout:JSON.stringify({ok:true,result})};
    },
    run:(name,args)=>runs.push({name,args}),
  };
  const pathBuilder=()=>{let points=[];const chain={move_to(...p){points.push(p);return chain;},line_to(...p){points.push(p);return chain;},close(){return chain;},dash_array(){return chain;},build(){paths.push(points);return {points};}};return chain;};
  const context=vm.createContext({console,JSON,Map,Set,Date,Error,String,Object,Array,Math,Promise,
    window:{paint_path:()=>element()},localStorage:{getItem:()=>savedPanels,setItem(){}}});
  const synthetic = (exports) => new vm.SyntheticModule(Object.keys(exports), function(){for(const [name,value] of Object.entries(exports))this.setExport(name,value);},{context});
  const model=new vm.SourceTextModule(await fs.readFile(new URL('../mods/session-hub/model.js',import.meta.url),'utf8'),{context});
  const art = kind => path => {artwork.push({kind,path});return element();};
  const sources={'gpui-kit':synthetic({View:class{},div:element,svg:art('svg'),image:art('image'),PathBuilder:{fill:pathBuilder,stroke:pathBuilder},Background:{solid:()=>({opacity:()=>({})}),linear_gradient:()=>({})}}), 'gpui-base':synthetic({v_flex:element,h_flex:element,...(legacy?{}:{ScrollHandle:{new:()=>({scroll_to_item(index){this.last=index;}})}}),Button:{new:element},InputState:inputState,TextareaState:inputState,Input:{new:element},Textarea:{new:element}}),herdr:synthetic(host),'./model.js':model};
  await model.link(()=>{});await model.evaluate();
  const usage=new vm.SourceTextModule(await fs.readFile(new URL('../mods/session-hub/usage.js',import.meta.url),'utf8'),{context});
  await usage.link(name=>sources[name]);await usage.evaluate();sources['./usage.js']=usage;
  const ui=new vm.SourceTextModule(await fs.readFile(new URL('../mods/session-hub/ui.js',import.meta.url),'utf8'),{context});
  await ui.link(name=>sources[name]);await ui.evaluate();sources['./ui.js']=ui;
  const tabs=new vm.SourceTextModule(await fs.readFile(new URL('../mods/session-hub/tabs.js',import.meta.url),'utf8'),{context});
  await tabs.link(name=>sources[name]);await tabs.evaluate();sources['./tabs.js']=tabs;
  const module=new vm.SourceTextModule(await fs.readFile(new URL('../mods/session-hub/main.js',import.meta.url),'utf8'),{context});
  await module.link(name=>sources[name]);await module.evaluate();
  const view=new module.namespace.default();view.init(props,cx);
  // init also starts an intentional command stream that remains pending.
  await pending[0]; await pending[1]; pending.splice(0,3);
  async function flush(){while(pending.length){const p=pending.shift();await p;}}
  await flush();
  function draw(){controls.clear();styles.length=0;view.render(cx);}
  function press(id){draw();assert.ok(controls.has(id),`visible control ${id}`);controls.get(id)({},cx);}
  async function click(id){press(id);await flush();draw();}
  return {view,cx,requests,runs,clipboard,inputs,draw,press,click,flush,row,styles,artwork,paths,usageData,usage:usage.namespace,controls,get sharedState(){return sharedState;},shareWith(other){sharedState=other.sharedState;},
    setMachines(m){machinesState=m;},setListExtra(x){listExtra=x;},
    setAgents(a,p){liveAgents=a;livePanes=p;},setChecking(v){checkingNow=v;},setLayout(v){layoutState=v;},setListHook(fn){listHook=fn;},setUsageHook(fn){usageHook=fn;},setTheme(p){palette=p;},setFail(v){fail=v;}};
}

test('Usage preserves History filters and renders native graphs with explicit filters',async()=>{
  const p=await panel();p.view.query='retained';p.view.provider='pi';
  await p.click('view-usage');assert.equal(p.requests.at(-1).action,'usage');assert.ok(p.paths.length>0);
  await p.click('usage-provider');await p.click('usage-provider-claude');assert.equal(p.requests.at(-1).provider,'claude');
  await p.click('usage-scope');await p.click('usage-profile-personal');assert.equal(p.requests.at(-1).profile,'personal');
  await p.click('usage-period-7d');assert.equal(p.requests.at(-1).period,'7d');
  await p.click('usage-metric-cost');assert.equal(p.view.usageMetric,'cost');
  await p.click('usage-metric-limits');assert.equal(p.view.usageMetric,'limits');
  await p.click('usage-metric-tokens');await p.click('usage-trim');assert.equal(p.requests.at(-1).trim,true);
  const retained=p.view.usageData;p.view.usageTrim=false;p.view.loadUsage(p.cx);
  assert.equal(p.view.usageData,retained,'average-only updates must retain the scroll body while loading');await p.flush();
  await p.click('usage-breakdown-projects');assert.equal(p.view.usageBreakdown,'projects');
  await p.click('usage-breakdown-models');await p.click('usage-model-0');assert.equal(p.requests.at(-1).model,'claude:test-model');
  await p.click('usage-clear-model');assert.equal(p.requests.at(-1).model,'');
  await p.click('refresh');assert.ok(p.requests.some(r=>r.action==='usage-refresh'));assert.equal(p.view.busy,false);
  await p.click('view-history');assert.equal(p.view.query,'retained');assert.equal(p.view.provider,'pi');
});

test('Usage custom dates, rates, report, error recovery and keyboard isolation',async()=>{
  const p=await panel();await p.click('view-usage');
  await p.click('usage-period-custom');p.view.usageFields.start.set_value('2026-11-01');p.view.usageFields.end.set_value('2026-11-12');
  await p.click('usage-apply-dates');assert.equal(p.requests.at(-1).start,'2026-11-01');
  await p.click('usage-rate-0');assert.equal(p.view.usageFields.model.value(),'test-model');
  assert.equal(p.view.usageScroll.last,0,'a model-row rate editor must reveal its heading');
  await p.click('usage-save-rate');assert.ok(p.view.error.includes('all four'));assert.ok(p.view.usageFields.input.focusCount);
  for(const n of ['input','output','cacheRead','cacheWrite'])p.view.usageFields[n].set_value(n==='cacheRead'?'0':'1.25');
  await p.click('usage-save-rate');assert.equal(p.requests.at(-1).rate.cacheRead,0);assert.equal(p.requests.at(-1).rate.output,1.25);
  await p.click('usage-remove-rate');assert.equal(p.requests.at(-1).rate,null);
  p.view.usageFields.model.set_value('');await p.click('usage-save-rate');assert.ok(p.view.error.includes('model identifier'));assert.ok(p.view.usageFields.model.focusCount);
  await p.click('usage-close-rates');await p.click('usage-copy');assert.equal(JSON.parse(p.clipboard[0]).totals.tokens,1050);
  p.view.selected=0;p.view.key({key:'enter'},p.cx);assert.equal(p.view.detail,null);
  await p.click('usage-clear-cache');assert.equal(p.requests.at(-1).action,'usage-clear');
  p.setFail(true);await p.click('refresh');assert.equal(p.view.busy,false);assert.equal(p.view.scanning,false);assert.equal(p.view.error,'Synthetic failure');
  p.setFail(false);await p.click('refresh');assert.equal(p.view.error,'');
  assert.equal(p.usage.amount(.000127,true),'$0.0001');assert.equal(p.usage.amount(null,true),'Unavailable');
  assert.equal(p.usage.plotPoints([0,50,100],100)[1][1],50);
});

test('Usage graphs follow community tokens and narrow panes retain independent state',async()=>{
  const p=await panel(),other=await panel();
  p.view.width=360;
  p.setTheme({background:'community-bg',foreground:'community-fg',accent:'community-accent',solid:'community-solid',border:'community-border'});
  await p.click('view-usage');assert.ok(p.paths.length>0);assert.ok(p.styles.includes('community-accent'));
  assert.ok(p.styles.every(value=>!String(value).startsWith('#')));
  p.view.usagePeriod='90d';assert.equal(other.view.usagePeriod,'30d');assert.equal(other.view.hubView,'history');
  p.usageData.lastRefresh=null;await p.click('usage-period-7d');
  await p.click('usage-first-refresh');assert.ok(p.requests.some(r=>r.action==='usage-refresh'));
});

test('Usage stop preserves the completed batch and another refresh can finish',async()=>{
  const p=await panel();await p.click('view-usage');
  p.usageData.pending=2;
  p.setUsageHook(async request=>{if(request.action==='usage-refresh')p.press('cancel-scan');});
  await p.click('refresh');
  assert.equal(p.requests.filter(r=>r.action==='usage-refresh').length,1);
  assert.equal(p.view.usageData.totals.tokens,1050);assert.equal(p.view.busy,false);
  assert.ok(p.view.notice.startsWith('Stopped'));
  p.setUsageHook(null);p.usageData.pending=0;await p.click('refresh');
  assert.equal(p.view.scanCancelled,false);assert.equal(p.view.usageData.pending,0);
});

test('older SDK without ScrollHandle still loads History, Usage and the header',async()=>{
  const p=await panel(null,{},null,true);p.draw();assert.equal(p.view.usageScroll,null);
  assert.equal(p.view.launchCompatible,false,'an older host must not inherit a newer Herdr executable on PATH');
  await p.click('view-usage');await p.click('usage-rate-0');assert.equal(p.view.usageFields.model.value(),'test-model');
  const header=await panel(null,{role:'tabs'},null,true);header.draw();assert.equal(header.view.scroll,null);
});

test('panel search, filters, pagination and grouping run after initial render', async()=>{
  const p=await panel();p.draw();
  await p.click('history-search-input');assert.ok(p.view.search.focusCount>0);
  p.view.search.set_value('café');p.view.search.handlers.change({},p.cx);await p.flush();
  assert.equal(p.requests.at(-1).query,'café');
  await p.click('provider-codex');assert.equal(p.requests.at(-1).provider,'codex');
  await p.click('more-filters');
  await p.click('profile-personal');assert.equal(p.requests.at(-1).profile,'personal');
  assert.ok(p.controls.has('clear-profile'),'an active profile filter stays visible with its own way out');
  await p.click('fts-filter');assert.equal(p.requests.at(-1).fullText,true);
  await p.click('archive-filter');assert.equal(p.requests.at(-1).archived,true);
  await p.click('removed-filter');assert.equal(p.requests.at(-1).removed,true);
  await p.click('sort');assert.equal(p.requests.at(-1).oldest,true);
  await p.click('refresh');assert.ok(p.requests.some(r=>r.action==='refresh'));
  assert.equal(p.view.notice,'History refreshed.');
  await p.click('group-C:/Project');assert.equal(p.view.collapsed['C:/Project'],true);
});

test('detail alias, archive, removal, copy, preview and explicit native launch',async()=>{
  const p=await panel();await p.click('session-'+p.row.key);
  await p.click('copy-cwd');assert.equal(p.clipboard[0],p.row.cwd);
  await p.click('details-tab');await p.click('copy-id');assert.equal(p.clipboard[1],p.row.nativeId);
  await p.click('conversation-tab');
  await p.click('preview');assert.equal(p.view.preview.messages.length,1);
  await p.click('organize-tab');
  p.view.alias.set_value('New alias');await p.click('save-alias');
  assert.ok(p.requests.some(r=>r.action==='annotate'&&r.alias==='New alias'));
  await p.click('archive');assert.ok(p.requests.some(r=>r.archived===true&&r.action==='annotate'));
  await p.click('remove');assert.ok(p.requests.some(r=>r.removed===true&&r.action==='annotate'));
  p.view.projectConfirm.set_value('C:/Project');await p.click('trust-project');
  assert.ok(p.requests.some(r=>r.action==='trust-project'&&r.confirmation==='C:/Project'));
  await p.click('resume');assert.equal(p.runs[0].name,'tab.new');
  assert.equal(p.runs[0].args.folder,'C:/Project');assert.match(p.view.notice,/unverified/);
  await p.click('back');assert.equal(p.view.detail,null);
});

test('settings, malformed profile JSON, indexing, failures and separate pane state',async()=>{
  const p=await panel(),other=await panel();
  await p.click('settings');assert.equal(other.view.settings,false);
  await p.click('new-profile');await p.click('advanced-profile');
  await p.click('save-profile');assert.equal(p.view.error,'Profile JSON is invalid');
  p.view.profileEditor.set_value('{"id":"work"}');await p.click('save-profile');
  assert.ok(p.requests.some(r=>r.action==='profile-save'));
  await p.click('verify-personal');assert.ok(p.requests.some(r=>r.action==='verify-version'));
  await p.click('edit-personal');assert.match(p.view.profileEditor.value(),/personal/);
  await p.click('pick-root');assert.equal(p.view.formFields.root.value(),'C:/Chosen folder');
  await p.click('content-opt-in');assert.equal(p.view.profileDraft.content,true);
  await p.click('save-profile-form');assert.ok(p.requests.some(r=>r.action==='profile-save'&&r.profile.roots?.[0]==='C:/Chosen folder'));
  await p.click('settings-portability');p.view.bundlePath.set_value('C:/metadata.hsh');await p.click('export-bundle');
  assert.deepEqual(Array.from(p.runs.at(-1).args.argv).slice(-2),['export','C:/metadata.hsh']);
  await p.click('preview-bundle');assert.equal(p.runs.at(-1).args.argv.at(-2),'import');
  await p.click('apply-bundle');assert.equal(p.runs.at(-1).args.argv.at(-1),'--apply');
  await p.click('settings-search');await p.click('index-batch');assert.ok(p.requests.some(r=>r.action==='refresh'&&r.content));
  assert.equal(p.view.notice,'Search index updated. See Details for conversation coverage.');
  await p.click('clear-content');assert.ok(p.requests.some(r=>r.action==='clear-content'));
  p.setFail(true);await p.click('clear-content');assert.equal(p.view.error,'Synthetic failure');assert.equal(p.view.busy,false);
});

test('semantic theme switching and responsive conversation layout',async()=>{
  const p=await panel();
  const dark={background:'#15191e',foreground:'#e4ebef',chrome:'#1b2027',surface:'#222933',raised:'#2e3743',hover:'#354455',selected:'#324454',border:'#405365',input:'#536778',muted:'#b1bec9',dim:'#889ba9',accent:'#a2d5cf',solid:'#a2d5cf',solid_foreground:'#152a29'};
  const light={background:'#fffaf2',foreground:'#342e29',chrome:'#f5eee1',surface:'#fffcf6',raised:'#e7dfd2',hover:'#e0d4c1',selected:'#d9ddc5',border:'#a29686',input:'#8f8172',muted:'#6a5c4e',dim:'#7f7161',accent:'#5b662b',solid:'#5b662b',solid_foreground:'#ffffff'};
  for(const theme of [dark,light]) {
    p.setTheme(theme);p.draw();
    assert.ok(p.styles.includes(theme.chrome));assert.ok(p.styles.includes(theme.foreground));
    assert.ok(p.styles.includes(theme.accent));
    assert.ok(p.styles.every(c=>Object.values(theme).includes(c)), 'all UI colors come from the active theme');
  }
  const minimal={background:'community-bg',foreground:'community-fg',surface:'community-surface',accent:'community-accent',accent_foreground:'community-on-accent',selection:'community-selection'};
  assert.equal(semanticTheme(minimal).solid_foreground,'community-on-accent');
  assert.equal(semanticTheme(minimal).selected,'community-selection');
  p.view.width=1000;p.draw();await p.click('session-'+p.row.key);
  assert.ok(p.view.detail);assert.ok(p.view.preview?.messages.length);
  p.view.width=360;p.draw();await p.click('back');assert.equal(p.view.detail,null);
  assert.equal(shortTime(null),'Time unknown');
});

test('profile editing isolates drafts, validates before saving and never retargets an existing ID',async()=>{
  const p=await panel();await p.click('settings');await p.click('new-profile');
  let writes=()=>p.requests.filter(r=>r.action==='profile-save').length;
  await p.click('save-profile-form');assert.match(p.view.error,/profile ID/);assert.equal(writes(),0);
  p.view.formFields.id.set_value('new-profile');await p.click('save-profile-form');
  assert.match(p.view.error,/history|histories/);assert.equal(writes(),0);
  p.view.formFields.root.set_value('C:/old-account/projects');
  p.view.formFields.configHome.set_value('C:/old-account');
  p.view.formFields.executable.set_value('C:/old-agent.exe');
  p.view.profileDraft={content:true,roots:['C:/old-account/projects'],trustedProjects:['C:/old-project']};
  await p.click('form-provider-pi');
  assert.equal(p.view.formFields.configHome.value(),'');assert.equal(p.view.formFields.root.value(),'');
  assert.equal(p.view.formFields.executable.value(),'');assert.equal(p.view.profileDraft.content,undefined);
  await p.click('advanced-profile');p.view.profileEditor.set_value('[]');await p.click('save-profile');
  assert.equal(p.view.error,'Profile JSON must be an object');assert.equal(writes(),0);
  p.view.profileEditor.set_value('{"id":"personal"}');await p.click('save-profile');
  assert.match(p.view.error,/already in use/);assert.equal(writes(),0);
  await p.click('cancel-profile');assert.equal(p.view.formOpen,false);
  await p.click('edit-personal');assert.equal(p.view.advanced,false);
  await p.click('advanced-profile');p.view.profileEditor.set_value('{"id":"another"}');await p.click('save-profile');
  assert.match(p.view.error,/differs/);assert.equal(writes(),0);
  p.view.key({key:'escape'},p.cx);assert.equal(p.view.formOpen,false);assert.equal(p.view.settings,true);
  await p.click('back');await p.click('session-'+p.row.key);await p.click('organize-tab');
  await p.click('alias-input');assert.ok(p.view.alias.focusCount>0);
  await p.click('reset-alias');assert.equal(p.requests.findLast(r=>r.action==='annotate').alias,'');
});

test('latest search survives an in-flight list and a final refresh batch',async()=>{
  for(const refresh of [false,true]) {
    const p=await panel();let changed=false;
    p.setListHook(async request=>{
      if(request.query==='old'&&!changed){changed=true;p.view.query='latest';p.view.load(p.cx);}
    });
    p.view.query='old';
    if(refresh)p.view.refresh(p.cx);else p.view.load(p.cx);
    await p.flush();
    assert.equal(p.view.data.querySnapshot,'latest');
    assert.equal(p.view.busy,false);
  }
});

test('startup cannot replace an early filtered query with unfiltered results',async()=>{
  const p=await panel(async(_request,view,cx)=>{view.query='early search';view.load(cx);});
  assert.equal(p.view.data.querySnapshot,'early search');
});

test('typing path separators or arrows does not navigate away from a field',async()=>{
  const p=await panel();let focused=0;
  p.view.search.focus=()=>{focused++;};
  p.view.activeInput=p.view.formFields.root;
  p.view.key({key:'/'},p.cx);p.view.key({key:'down'},p.cx);
  assert.equal(focused,0);assert.equal(p.view.selected,undefined);
});

test('native agent catalog retains custom agents and renders original artwork',async()=>{
  const p=await panel();p.draw();
  assert.ok(p.artwork.some(a=>a.kind==='image'&&a.path==='mods/session-hub/assets/herdr-logo.svg'));
  assert.ok(p.artwork.some(a=>a.kind==='image'&&a.path==='icons/claude.svg'));
  await p.click('provider-gemini');assert.equal(p.requests.at(-1).provider,'gemini');
  await p.click('settings');await p.click('settings-agents');
  assert.ok(p.artwork.some(a=>a.kind==='svg'&&a.path==='icons/cursor.svg'));
  assert.equal(p.view.agents.find(a=>a.key==='custom-agent').history,false);
  assert.match(historyCapability(agentCatalog([{key:'amp',run:['amp']}])[0]),/unavailable/);
  await p.click('connect-gemini');assert.equal(p.view.formProvider,'gemini');
});

test('History docks beside bare Files/Changes in a preserved copy of the 0.1.21 layout',async()=>{
  const original=nativeLayout();
  const before=JSON.stringify(original),result=sidebarLayout(original);
  assert.equal(JSON.stringify(original),before,'the shown layout is never mutated');
  assert.deepEqual(result.layout.children[0],original.children[0]);
  const work=result.layout.children[1],panelBody=body(result.layout);
  assert.deepEqual(panelBody.children.slice(0,2),body(original).children,'Files and Changes stay as shipped');
  assert.equal(work.children[0].content.mod,'session-hub');
  assert.equal(work.children[0].content.props.role,'tabs');
  const history=panelBody.children.filter(n=>n.content.mod==='session-hub');
  assert.equal(history.length,1);
  assert.equal(history[0].content.props.bare,true,'History matches its bare siblings');
  assert.equal(panelBody.active,'session-hub-history');
  assert.equal(result.layout.toast,'personal-toast');
  assert.deepEqual(result.layout.options,original.options,'Settings > Look options carry over');
  assert.equal(sidebarLayout(result.layout).existing,'session-hub-history');
  // An older Hub copy of the 0.1.15 layout still docks, without the bare look its siblings lack.
  const legacy=sidebarLayout(legacyLayout()).layout;
  assert.equal(body(legacy).children.at(-1).content.props.bare,undefined);
  const upgraded=sidebarLayout({id:'session-hub-layout',type:'row',children:[{id:'session-hub-sidebar',type:'block',content:{mod:'session-hub'}},legacyLayout()]}).layout;
  assert.equal(upgraded.id,'root');assert.equal(body(upgraded).children.length,3);
  assert.throws(()=>sidebarLayout({id:'custom',type:'block',content:{tab:'active'}}),/no standard/);
  const hidden={id:'root',type:'row',children:[{id:'tabs',type:'stack',hidden:true,children:[{id:'history',type:'block',hidden:true,content:{mod:'session-hub'}}]}]};
  assert.ok(sidebarLayout(hidden).reveal.some(a=>a.name==='layout.select'&&a.args.stack==='tabs'&&a.args.child==='history'));
  assert.ok(sidebarLayout(hidden).reveal.some(a=>a.name==='layout.show'&&a.args.id==='tabs'));
  const p=await panel(undefined,{overlay:'mod-session-hub'});await p.click('dock-sidebar');
  const write=p.requests.find(r=>r.action==='write-layout');
  assert.equal(write.path,'C:/isolated/layouts/session-hub-workspace.json');
  assert.equal(write.expected,null);
  assert.ok(p.runs.some(r=>r.name==='layout.switch'&&r.args.name==='session-hub-workspace'));
  assert.ok(p.runs.some(r=>r.name==='closeOverlay'));
  const docked=await panel(undefined,{panel:'panel',bare:true});await docked.click('collapse-history');
  assert.ok(docked.runs.some(r=>r.name==='layout.hide'&&r.args.id==='panel'));
  assert.equal(docked.view.bare,true);
  const header=await panel(undefined,{role:'tabs'});header.draw();
  assert.equal(header.requests.length,0,'header role never starts another history scan');
  header.setLayout(result.layout);
  for(const id of ['panel-files','panel-changes','panel-session-hub-history','tab-new','minimize'])assert.ok((header.draw(),header.controls.has(id)),`header shows ${id}`);
  const panelNode=work.children[1].children[0].children[1];
  panelNode.hidden=false;await header.click('panel-session-hub-history');
  assert.ok(header.runs.some(r=>r.name==='layout.hide'&&r.args.id==='panel'),'clicking the open History collapses it');
  panelNode.hidden=true;await header.click('panel-session-hub-history');
  assert.ok(header.runs.some(r=>r.name==='layout.select'&&r.args.child==='session-hub-history'));
  assert.ok(header.runs.some(r=>r.name==='layout.show'&&r.args.id==='panel'));
  // Without a docked History the header is the shipped header: Files and Changes only.
  const plain=await panel(undefined,{role:'tabs'});plain.setLayout(nativeLayout());plain.draw();
  assert.ok(!plain.controls.has('panel-session-hub-history'));
});

test('native header tolerates corrupt or non-object saved panel preferences',async()=>{
  for(const saved of ['{','[]','null','true']) {
    const header=await panel(undefined,{role:'tabs'},saved);
    header.setLayout(sidebarLayout(nativeLayout()).layout);header.draw();
    assert.ok(header.controls.has('panel-session-hub-history'));
    assert.equal(header.requests.length,0);
  }
});

test('live agents, recently closed tracking and the activity calendar are pure and bounded',()=>{
  const agents=[{address:'t1',pane:'p1',space:'s1',program:{key:'claude'},app:'claude-code',title:'Fix bug',status:'working'},
    {address:'t2',pane:'p2',space:'s1',program:{key:'nvim'},app:null,title:'nvim'},
    {address:'build-box/t3',pane:'build-box/p3',space:'build-box/s2',program:{key:'codex'},title:'remote'}];
  const panes=[{pane:'p1',terminal:'t1',cwd:'C:\\Project\\'},{pane:'p2',terminal:'t2',cwd:'C:/x'},{pane:'build-box/p3',terminal:'build-box/t3',cwd:'C:/Project'}];
  const spaces=[{id:'s1',machine:null},{id:'build-box/s2',machine:'build-box'}];
  const live=liveAgents(agents,panes,spaces);
  assert.equal(live.length,1,'only local agents of Hub providers with a folder; the space machine decides locality');
  assert.equal(live[0].provider,'claude');assert.equal(live[0].title,undefined,'agent titles are never kept');
  assert.equal(liveAgents(agents,panes,[]).length,1,'unlisted spaces fall back to the id prefix');
  assert.equal(agentProvider({app:'claude-code',program:{key:'agent'}}),'claude');
  const rows=[{key:'old',provider:'claude',cwd:'c:/project',lastConversationAt:'2026-12-01'},{key:'new',provider:'claude',cwd:'C:/Project',lastConversationAt:'2026-12-10'}];
  assert.deepEqual(liveMatch(rows[1],rows,live),{agent:live[0],exact:true});
  assert.equal(liveMatch(rows[0],rows,live).exact,false,'an older conversation in a busy folder is never claimed as running');
  assert.equal(liveMatch({key:'x',provider:'codex',cwd:'C:/Project'},rows,live),null);
  assert.equal(liveMatch({...rows[0],newestInProject:false},[rows[0]],live).exact,false,'a filtered page cannot promote an older conversation');
  assert.equal(liveMatch({...rows[0],newestInProject:true},rows,live).exact,true,'the helper decides when it knows');
  const now=1_800_000_000_000;
  const closed=trackClosed(live,[],[],now);
  assert.deepEqual(closed,[{provider:'claude',cwd:'C:\\Project\\',closedAt:now}]);
  assert.equal(trackClosed(live,[],closed,now+1).length,1,'the same agent closing twice is listed once');
  assert.equal(trackClosed([],[],closed,now+86400000).length,0,'entries expire after a day');
  assert.deepEqual(trackClosed([],[],[null,{provider:1},'x',{provider:'nope',cwd:'C:/a',closedAt:now},{provider:'pi',cwd:'',closedAt:now},{provider:'pi',cwd:'C:/a',closedAt:now+3600000}],now),[],'malformed, unknown-provider, empty-folder and future entries are dropped');
  assert.deepEqual(trackClosed([],[],[{provider:'pi',cwd:'C:/a',closedAt:now,title:'secret',extra:1}],now),[{provider:'pi',cwd:'C:/a',closedAt:now}],'stored entries keep only provider, folder and time');
  const many=Array.from({length:12},(_,i)=>({address:'a'+i,provider:'pi',cwd:'C:/p'+i}));
  assert.equal(trackClosed(many,[],[],now).length,CLOSED_LIMIT);
  assert.deepEqual(agentLedger(null,now),{live:null,closed:[]});
  assert.deepEqual(agentLedger([1,2],now),{live:null,closed:[]});
  assert.equal(agentLedger({live:[{address:'t1',provider:'pi',cwd:'C:/a'},{address:1}],closed:'x'},now).live.length,1);
  assert.equal(heatmap([{key:'2026-12-01',tokens:5}]),null,'too short for a calendar');
  assert.equal(heatmap(Array.from({length:8},(_,i)=>({key:'2026-12-01T0'+i+':00Z',tokens:1}))),null,'hourly timelines are not calendars');
  const map=heatmap(Array.from({length:14},(_,i)=>({key:'2026-12-'+String(i+1).padStart(2,'0'),tokens:i===3?0:(i+1)*100,cost:null})));
  assert.equal(map.weeks[0][0],null,'1 December 2026 is a Tuesday; Monday is padded');
  assert.equal(map.weeks[0][1].key,'2026-12-01');
  assert.equal(map.weeks[0][4].level,0,'an empty day is level 0');
  assert.equal(map.busiest,'2026-12-14');assert.equal(map.active,13);assert.equal(map.streak,10);
  assert.ok(map.weeks.flat().filter(Boolean).every(c=>c.level>=0&&c.level<=4));
});

test('a live conversation offers Go to agent instead of a second resume',async()=>{
  const p=await panel();
  p.setAgents([{address:'t9',pane:'p9',space:'local',program:{key:'claude'},title:'Synthetic history',status:'working'}],[{pane:'p9',terminal:'t9',cwd:'c:\\project'}]);
  p.draw();
  await p.click('session-'+p.row.key);
  assert.ok(p.controls.has('go-to-agent'));
  assert.ok(!p.controls.has('resume'),'Continue is replaced while the conversation runs');
  await p.click('go-to-agent');
  assert.ok(p.runs.some(r=>r.name==='agent.focus'&&r.args.terminal==='t9'));
  p.view.resume(p.cx);
  assert.match(p.view.error,/Go to it instead of starting a second copy/);
  assert.ok(!p.requests.some(r=>r.action==='resume'));
});

const KEY='session-hub.agents';
const claudeAgent=[{address:'t9',pane:'p9',space:'local',program:{key:'claude'},title:'Synthetic history',status:'working'}];
const claudePane=[{pane:'p9',terminal:'t9',cwd:'C:/Project'}];
async function closeOne(p){p.setAgents(claudeAgent,claudePane);p.draw();p.setAgents([],[]);p.draw();}

test('closed agents become a recently closed shelf that reopens their newest conversation',async()=>{
  const p=await panel();
  p.setAgents(claudeAgent,claudePane);p.draw();
  p.setChecking(true);p.setAgents([],[]);p.draw();
  assert.ok(!p.runs.some(r=>r.name==='setShared'),'herdr-app check never writes shared state');
  p.setChecking(false);p.setMachines([{name:null,layout:'loading'}]);p.setAgents(claudeAgent,claudePane);p.draw();p.setAgents([],[]);p.draw();
  assert.ok(!p.runs.some(r=>r.name==='setShared'),'no writes while a machine layout is still loading');
  p.setMachines([{name:null,layout:'ready'}]);
  await closeOne(p);
  const write=p.runs.filter(r=>r.name==='setShared').at(-1);
  assert.equal(write.args.key,KEY);
  assert.equal(JSON.stringify(write.args.value.live),'[]');
  assert.equal(write.args.value.closed[0].cwd,'C:/Project');
  assert.equal(write.args.value.closed[0].title,undefined);
  p.draw();assert.ok(p.controls.has('closed-0'));
  p.view.oldest=true;
  // The index was scanned before the close: Hub scans again before choosing.
  const before=p.requests.filter(r=>r.action==='refresh').length;
  await p.click('closed-0');
  assert.equal(p.requests.filter(r=>r.action==='refresh').length,before+1,'a stale index is refreshed first');
  const list=p.requests.filter(r=>r.action==='list').at(-1);
  assert.equal(list.project,'C:/Project');assert.equal(list.provider,'claude');assert.equal(list.oldest,false,'newest means newest, whatever the sort was');
  assert.equal(p.view.detail?.key,p.row.key,'the newest conversation for that folder opens');
  assert.equal(p.view.openPending,false);
  p.view.detail=null;p.draw();
  assert.ok(p.controls.has('clear-project'));
  await p.click('clear-project');assert.equal(p.requests.filter(r=>r.action==='list').at(-1).project,'');
  // An agent that comes back in that folder leaves the shelf.
  p.setAgents(claudeAgent,claudePane);p.draw();
  assert.ok(!p.controls.has('closed-0'));
  p.setAgents([],[]);p.draw();await p.click('clear-closed');
  assert.equal(JSON.stringify(p.sharedState[KEY].closed),'[]');
});

test('a fresh index opens directly, newest even under Oldest first',async()=>{
  const older={key:'b'.repeat(64),title:'Older',cwd:'C:/Project',targets:['personal'],provider:'claude',lastConversationAt:'2026-01-01'};
  const p=await panel(async()=>{});
  p.setListExtra({lastScan:'2099-01-01T00:00:00+00:00',rows:[older,{...p.row,lastConversationAt:'2026-12-01'}]});
  p.view.load(p.cx);await p.flush();
  await closeOne(p);p.draw();p.view.oldest=true;
  const before=p.requests.filter(r=>r.action==='refresh').length;
  await p.click('closed-0');
  assert.equal(p.requests.filter(r=>r.action==='refresh').length,before,'no scan when the index is newer than the close');
  assert.equal(p.view.detail?.key,p.row.key,'the most recent conversation opens even if listed second');
});

test('shared shelf values are validated on every render and hidden copies cannot replay closures',async()=>{
  const p=await panel();
  p.sharedState[KEY]={live:null,closed:[null,'x',{provider:'claude',cwd:'C:/Old',closedAt:Date.now()-3*86400000},{provider:'claude',cwd:'C:/Project',closedAt:Date.now()-60000}]};
  p.draw();
  assert.ok(p.controls.has('closed-0'),'a valid entry still shows');
  assert.ok(!p.controls.has('closed-1'),'malformed and expired entries never render');
  // Copy A records a close; copy B saw the agent long ago and renders late: it diffs against the shared snapshot.
  const a=await panel(),b=await panel();
  b.shareWith(a);a.setAgents(claudeAgent,claudePane);b.setAgents(claudeAgent,claudePane);a.draw();b.draw();
  a.setAgents([],[]);a.draw();
  await a.click('clear-closed');
  b.setAgents([],[]);b.draw();
  assert.equal(JSON.stringify(a.sharedState[KEY].closed),'[]','a cleared shelf stays cleared');
});

test('the 0.1.21 header keeps a chrome row on pre-0.1.19 personal layouts',async()=>{
  const header=await panel(undefined,{role:'tabs'});
  header.setLayout(sidebarLayout(legacyLayout()).layout);header.draw();
  assert.ok(header.controls.has('panel-session-hub-history'));
  assert.ok(header.styles.includes('chrome')&&header.styles.includes('border'),'no sheet: the row paints chrome with a border');
  assert.ok(!header.artwork.some(a=>a.path.includes('sheet-tabs/foot')),'no sheet feet without a sheet');
});

test('palette tab entry points open Usage or the newest conversation',async()=>{
  const usage=await panel(undefined,{view:'usage'});await usage.flush();
  assert.equal(usage.view.hubView,'usage');
  assert.ok(usage.requests.some(r=>r.action==='usage'),'Usage loads without a click');
  const latest=await panel(undefined,{open:'latest'});
  assert.equal(latest.view.detail?.key,latest.row.key);
  const manifest=JSON.parse(await fs.readFile(new URL('../mods/session-hub/mod.json',import.meta.url),'utf8'));
  const commands=manifest.palette.map(e=>e.command+':'+JSON.stringify(e.args));
  assert.equal(new Set(commands).size,manifest.palette.length,'no duplicate palette command and argument pairs');
  assert.ok(manifest.palette.every(e=>e.title.startsWith('Session Hub: ')&&['mod.open','tab.new'].includes(e.command)));
  assert.deepEqual(manifest.palette.filter(e=>e.command==='tab.new').map(e=>e.args.props),[{open:'latest',bare:true},{view:'usage',bare:true}]);
});

test('the activity calendar renders for daily timelines and skips hourly ones',async()=>{
  const p=await panel();
  p.usageData.timeline=Array.from({length:30},(_,i)=>({key:'2026-11-'+String(i+1).padStart(2,'0'),tokens:i%5?i*10:0,cost:null,events:1,series:{}}));
  await p.click('view-usage');p.draw();
  const accents=p.styles.filter(s=>s==='accent').length;
  p.usageData.timeline=Array.from({length:24},(_,i)=>({key:'2026-11-01T'+String(i).padStart(2,'0')+':00Z',tokens:5,cost:null,events:1,series:{}}));
  p.view.usageData={...p.usageData};p.draw();
  assert.ok(accents>p.styles.filter(s=>s==='accent').length+20,'daily cells use the theme accent');
  await p.click('usage-metric-cost');p.draw();
});
