const assert=require('assert');
const w=require('./workflow');
let st=w.stateInit({}), env={workspace:'',team:''};
assert.strictEqual(w.resolve('ENG-42',st,env),'');
assert.strictEqual(w.resolve('new',st,env),'https://linear.app/new');
const initiative='https://linear.app/example/initiative/example-roadmap-abcdef123456/overview';
w.record(st,initiative,1);
assert.strictEqual(st.workspace,'example');
assert.strictEqual(w.resolve('example-roadmap-abcdef123456',st,env),initiative);
assert.strictEqual(w.resolve('example-roadmap',st,env),initiative);
assert.strictEqual(w.resolve('eng-42',st,env),'https://linear.app/example/issue/ENG-42');
assert.strictEqual(w.resolve('me',st,env),'https://linear.app/example/my-issues');
assert.strictEqual(w.resolve('inbox',st,env),'https://linear.app/example/inbox');
assert.strictEqual(w.resolve('cycle',st,env),'');
w.record(st,'https://linear.app/example/issue/ENG-42/example-ticket',2);
assert.strictEqual(w.resolve('cycle',st,env),'https://linear.app/example/team/ENG/cycle/active');
assert.strictEqual(w.resolve('cycle WEB',st,env),'https://linear.app/example/team/WEB/cycle/active');
assert.strictEqual(w.resolve('cycle',st,{team:'OPS'}),'https://linear.app/example/team/OPS/cycle/active');
assert.strictEqual(w.resolve('cycle',st,{workspace:'other'}),'');
assert.strictEqual(w.resolve('https://linear.app/example/project/sample-abcdef123456/overview?tab=1',st,env),'https://linear.app/example/project/sample-abcdef123456/overview?tab=1');
assert.strictEqual(w.resolve('<https://linear.app/example/issue/ENG-42|issue>',st,env),'https://linear.app/example/issue/ENG-42');
assert.strictEqual(w.resolve('https://linear.app.evil.example/issue/ENG-42',st,env),'');
assert.strictEqual(w.resolve('https://linear.app@evil.example/issue/ENG-42',st,env),'');
assert.strictEqual(w.resolve('https://linear.app/example/issue/ENG-42\nmalicious',st,env),'');
assert(w.filter('example-road',st,env).items.some(i=>i.title.includes('Example Roadmap')));
assert(w.filter('recent',st,env).items[0].title.includes('ENG-42'));
w.pin(st,initiative,3);
assert(w.isPinned(st,initiative));
assert(w.filter('favorites',st,env).items[0].title.includes('★'));
let favorites=w.filter('favorites',st,env).items;
assert.strictEqual(JSON.parse(favorites[0].mods.alt.arg).type,'unpin');
assert.strictEqual(JSON.parse(w.filter('recent',st,env).items[0].mods.alt.arg).type,'pin');
w.unpin(st,initiative);
assert(!w.isPinned(st,initiative));
for(let i=0;i<110;i++)w.record(st,'https://linear.app/example/issue/ENG-'+(100+i),i);
assert.strictEqual(st.recent.length,100);
assert.strictEqual(w.filter('',st,env).items[0].title,'Open from clipboard');
assert.strictEqual(w.resolve('new',st,env),'https://linear.app/new');
assert.strictEqual(w.resolve('example-roadmap',st,env),'');
// Scoped commands: li p (projects) and li i (initiatives).
{
  const s=w.stateInit({}), e={workspace:'',team:''}, base='https://linear.app/example/';
  const items=q=>w.filter(q,s,e).items, urls=q=>items(q).filter(i=>i.valid).map(i=>JSON.parse(i.arg).value);
  assert.strictEqual(items('p')[0].valid,false);
  assert.strictEqual(w.resolve('p sample-abcdef123456',s,e),'');
  const project=base+'project/sample-abcdef123456/overview', other=base+'project/other-abcdef123457/overview';
  const init=base+'initiative/sample-abcdef123458/overview';
  [project,other,init,base+'issue/ENG-1/sample',base+'view/sample-abcdef123459'].forEach((u,i)=>w.record(s,u,i,true));
  w.pin(s,project,9);
  assert.deepStrictEqual(urls('p'),[project,other]); // pinned first, then recent
  assert.deepStrictEqual(urls('i'),[init]);
  assert.deepStrictEqual(urls('P Sample'),[project]);
  assert.deepStrictEqual(urls('i sample'),[init]);
  assert.strictEqual(items('p')[0].autocomplete,'p sample');
  assert.strictEqual(JSON.parse(items('p')[0].mods.alt.arg).type,'unpin');
  assert.strictEqual(JSON.parse(items('p')[1].mods.alt.arg).type,'pin');
  // The same name resolves by kind; bare, it stays ambiguous.
  assert.strictEqual(w.resolve('p sample',s,e),project);
  assert.strictEqual(w.resolve('i sample',s,e),init);
  assert.strictEqual(w.resolve('sample',s,e),'');
  // Unknown slugs: p opens a project, i and bare slugs open an initiative.
  assert.strictEqual(w.resolve('p new-thing-0123456789ab',s,e),base+'project/new-thing-0123456789ab/overview');
  assert.strictEqual(w.resolve('i new-thing-0123456789ab',s,e),base+'initiative/new-thing-0123456789ab/projects');
  assert.strictEqual(w.resolve('new-thing-0123456789ab',s,e),base+'initiative/new-thing-0123456789ab/overview');
  assert.strictEqual(JSON.parse(items('p new-thing-0123456789ab')[0].mods.alt.arg).value,base+'project/new-thing-0123456789ab/overview');
  assert.strictEqual(w.resolve('p '+project,s,e),project);
  assert.strictEqual(w.resolve('p '+init,s,e),'');
  // A link or known slug of another kind opens its real page, never a made-up one.
  assert.deepStrictEqual(JSON.parse(items('p '+init)[0].arg),{type:'query',value:init});
  assert.strictEqual(w.resolve('p sample-abcdef123458',s,e),'');
  assert.deepStrictEqual(urls('p sample-abcdef123458'),[init]);
  assert(items('p sample-abcdef123458')[0].title.startsWith('Open initiative'));
  assert.deepStrictEqual(urls('i sample-abcdef123456'),[project]);
  assert(items('p new-thing-0123456789ab')[0].subtitle.includes('use li i'));
  assert.strictEqual(w.resolve('p https://linear.app.evil.example/example/project/x-abcdef123456',s,e),'');
  // Whatever was saved or pinned before, a slug opens its command's own page.
  const slug='roadmap-abcdef654321', ini=base+'initiative/'+slug, guess=base+'project/'+slug+'/overview';
  const target=(st,q)=>{const a=JSON.parse(w.filter(q,st,e).items[0].arg);return a.value.startsWith('http')?a.value:w.resolve(a.value,st,e);};
  for(const saved of [[],[guess],[ini+'/projects'],[ini+'/overview'],[guess,ini+'/overview'],[ini+'/overview',guess]])for(const pinned of [false,true]){
    const t=w.stateInit({workspace:'example'});
    saved.forEach((u,i)=>{w.record(t,u,i);if(pinned)w.pin(t,u,i);});
    assert.strictEqual(target(t,'i '+slug),ini+'/projects',JSON.stringify([saved,pinned]));
    assert.strictEqual(w.resolve(slug,t,e),ini+'/overview');
  }
  // A guess stays a guess after saving, reloading, and reopening; a pasted link wins.
  let g=w.stateInit({workspace:'example'});
  w.record(g,ini+'/projects',1,false);
  g=w.stateInit(JSON.parse(JSON.stringify(g)));w.record(g,ini+'/projects',2,false);
  assert.strictEqual(target(g,'p '+slug),guess);
  w.record(g,ini+'/projects',3,true);
  assert.strictEqual(target(g,'p '+slug),ini+'/projects');
  assert(items('p unknown')[0].title.includes('Find or save project'));
  assert(items('pi').some(i=>i.title==='Pin a favorite'));
  assert(items('in').some(i=>i.title==='Inbox'));
}
console.log('PASS — URL parsing, slug resolution, history, favorites, autocomplete, navigation, workspace/team handling, malicious URLs.');

// Regression: exercise the real adapter's shell storage commands using a mocked
// macOS application object, including the workspace prompt and next invocation.
const fs=require('fs'), os=require('os'), path=require('path'), cp=require('child_process');
const root=fs.mkdtempSync(path.join(os.tmpdir(),"linear test's space-"));
const store=path.join(root,'data space');
const opened=[],notifications=[];
let answer='example';
const envVars={alfred_workflow_data:store,HOME:root,LINEAR_WORKSPACE:'',LINEAR_TEAM:'',alfred_workflow_bundleid:'test.workflow'};
global.ObjC={import(){throw new Error('Foundation unavailable');}};
global.Application={currentApplication(){return {
  doShellScript(command){
    if(command.startsWith('/usr/bin/open ')){opened.push(command);return '';}
    if(command==='/usr/bin/pbpaste')return 'ENG-42';
    return cp.execFileSync('/bin/sh',['-c',command],{encoding:'utf8',env:{...process.env,...envVars},stdio:['ignore','pipe','ignore']}).trimEnd();
  },
  displayDialog(){return {textReturned:answer};},
  displayNotification(msg){notifications.push(msg);}
};}};
function action(type,value){return w.run(['action',JSON.stringify({type,value})]);}
try{
  action('query','me');
  assert(opened[0].includes('https://linear.app/example/my-issues'));
  let state=JSON.parse(fs.readFileSync(path.join(store,'state.json'),'utf8'));
  assert.strictEqual(state.workspace,'example');
  assert.strictEqual(state.recent.length,1);
  action('query','inbox');
  assert(opened[1].includes('https://linear.app/example/inbox'));
  action('query','https://linear.app/example/issue/ENG-42/it-s-a-test?text=it\'s');
  assert(opened[2].includes('ENG-42'));
  action('pin','https://linear.app/example/issue/ENG-42/it-s-a-test');
  state=JSON.parse(fs.readFileSync(path.join(store,'state.json'),'utf8'));
  assert.strictEqual(state.favorites.length,1);
  assert.strictEqual(state.recent.length,3);
  assert(state.recent[0].url.includes("it's"));
  assert(JSON.parse(w.run(['filter','favorites'])).items[0].title.includes('★'));
  action('unpin','https://linear.app/example/issue/ENG-42');
  assert.strictEqual(JSON.parse(fs.readFileSync(path.join(store,'state.json'),'utf8')).favorites.length,0);
  // No match: prompt once for the matching kind, then remember it.
  const project='https://linear.app/example/project/my-project-abcdef123456/overview';
  answer='https://linear.app/example/initiative/my-project-abcdef123457/overview';
  let count=opened.length;
  action('query','p my-project');
  assert.strictEqual(opened.length,count);
  assert(notifications.pop().includes('Not a Linear project link'));
  answer='my-project-abcdef123456';
  action('query','p my-project');
  assert(opened.pop().includes(project));
  answer='';
  action('query','p my-project');
  assert(opened.pop().includes(project));
  // A wrong guess is replaced once the real link is pasted.
  const saved=()=>JSON.parse(fs.readFileSync(path.join(store,'state.json'),'utf8')).recent.map(r=>r.url);
  const real='https://linear.app/example/initiative/roadmap-abcdef654321/projects', guess='https://linear.app/example/project/roadmap-abcdef654321/overview';
  action('query','p roadmap-abcdef654321');
  assert(opened.pop().includes(guess));
  assert(saved().includes(guess));
  action('query',real);
  assert(opened.pop().includes(real));
  assert(saved().includes(real)&&!saved().includes(guess));
  // Aliases saved by old releases are initiatives, never projects.
  const legacy=path.join(store,'initiative-aliases','example');
  fs.mkdirSync(legacy,{recursive:true});
  fs.writeFileSync(path.join(legacy,'old-name'),'old-name-abcdef123456');
  // A project with the same name must not hide the old initiative alias.
  action('pin','https://linear.app/example/project/old-name-abcdef123499/overview');
  assert(w.run(['filter','i old-name']).includes('/initiative/old-name-abcdef123456/projects'));
  action('unpin','https://linear.app/example/project/old-name-abcdef123499/overview');
  count=opened.length;
  action('query','p old-name');
  assert.strictEqual(opened.length,count);
  notifications.pop();
  action('query','i old-name');
  assert(opened.pop().includes('/initiative/old-name-abcdef123456/projects'));
  assert(!notifications.some(n=>n.includes('could not save')||n.includes('NSNull')));
  assert.strictEqual(fs.readdirSync(store).filter(n=>n.includes('.tmp.')).length,0);
  assert.strictEqual(fs.statSync(path.join(store,'state.json')).mode&0o777,0o600);
  console.log('PASS — adapter regression: fresh workspace prompt, li me, inbox, persisted history, pin/unpin, quote-safe paths, atomic private storage.');
}finally{fs.rmSync(root,{recursive:true,force:true});}
