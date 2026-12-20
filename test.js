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
  assert(!notifications.some(n=>n.includes('could not save')||n.includes('NSNull')));
  assert.strictEqual(fs.readdirSync(store).filter(n=>n.includes('.tmp.')).length,0);
  assert.strictEqual(fs.statSync(path.join(store,'state.json')).mode&0o777,0o600);
  console.log('PASS — adapter regression: fresh workspace prompt, li me, inbox, persisted history, pin/unpin, quote-safe paths, atomic private storage.');
}finally{fs.rmSync(root,{recursive:true,force:true});}
