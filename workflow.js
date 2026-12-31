// Linear Ticket Opener — portable resolver and Alfred Script Filter.
// Runs with macOS JavaScript for Automation (JXA); no additional runtime needed.
var HOST = 'https://linear.app';
var ID = /^[a-z0-9][a-z0-9_]*-\d+$/i;
var SLUG = /^[a-z0-9][a-z0-9_-]*-[a-f0-9]{12}$/i;
var SAFE = /^[a-z0-9][a-z0-9_-]*$/i;
var URL_RE = /^https?:\/\/linear\.app(?:[/?#][^\s<>|]*)?$/i;
var REL = /^(issue|initiative|project|view|document)\/[^\s<>|]+$/i;
var PAGE = /^https:\/\/linear\.app\/([\w-]+)\/(issue|initiative|project|view|document|team|issues|initiatives|projects|views|settings|my-issues|inbox|cycles)(?:\/([^/?#]+))?(?:\/([^/?#]+))?/i;
var RESERVED = /^(docs|developers|changelog|blog|pricing|integrations|security|about|careers|customers|enterprise|method|enablement)$/i;
// Commands limited to one kind of page: li p [name], li i [name].
var SCOPED = /^([pi])(?:\s+(.*))?$/i;
var BROWSE = /^(recent|favorites|p|i|pin|unpin)$/;
var COMMANDS = [
  ['recent','Recent history','Browse the last 100 opened Linear pages'],
  ['favorites','Pinned favorites','Browse saved favorites'],
  ['p','Projects','Browse or open projects'],
  ['i','Initiatives','Browse or open initiatives'],
  ['me','My issues','Open issues assigned to you'],
  ['inbox','Inbox','Open Linear notifications'],
  ['cycle','Current cycle','Open the selected team’s active cycle'],
  ['new','New issue','Open the new issue form'],
  ['pin','Pin a favorite','Type a name, ID, or URL to save it'],
  ['unpin','Unpin a favorite','Remove a saved favorite']
];
function clean(s) {
  s = String(s || '').trim();
  if (/^<.*>$/.test(s)) s = s.slice(1,-1).split('|')[0];
  if (/^linear\.app(?:\/|$)/i.test(s)) s = 'https://' + s;
  return s;
}
function lower(s) { return String(s || '').toLowerCase(); }
function titleCase(s) {
  return String(s || '').replace(/-/g, ' ').replace(/\b\w/g,function(c){return c.toUpperCase();});
}
function safeWorkspace(s) { return SAFE.test(s || '') && !RESERVED.test(s); }
function page(url) {
  var m = PAGE.exec(url); if(!m || !safeWorkspace(m[1])) return {};
  return {workspace:m[1],type:m[2].toLowerCase(),slug:m[3] || '',section:m[4] || ''};
}
function describe(url) {
  var p=page(url), slug=p.slug || '', name=slug.replace(/-[a-f0-9]{12}$/i,'');
  if(p.type==='issue') return {title:slug+(p.section?' — '+titleCase(p.section):''),alias:slug,workspace:p.workspace,kind:'Issue',team:slug.split('-')[0]};
  if(/^(initiative|project|view|document)$/.test(p.type || '') && slug)
    return {title:titleCase(name),alias:name,workspace:p.workspace,kind:titleCase(p.type),team:''};
  return {title:url.replace(/^https:\/\//,''),alias:'',workspace:p.workspace||'',kind:'Page',team:p.type==='team'?slug:''};
}
function validUrl(s) { return URL_RE.test(s) && !/[\r\n]/.test(s); }
function key(url) {
  var p=page(url);
  if (/^(issue|initiative|project|view|document)$/.test(p.type||'') && p.slug)
    return lower(p.workspace+'/'+p.type+'/'+p.slug);
  return url;
}
function stateInit(raw) {
  var o=raw&&typeof raw==='object'?raw:{};
  function list(v){return Array.isArray(v)?v.filter(function(r){return r&&typeof r.url==='string'&&validUrl(r.url)&&typeof r.title==='string';}):[];}
  return {workspace:safeWorkspace(o.workspace)?o.workspace:'',team:SAFE.test(o.team||'')?o.team:'',recent:list(o.recent),favorites:list(o.favorites)};
}
function workspace(st,env) { return safeWorkspace(env.workspace)?env.workspace:st.workspace; }
function team(st,env) { return SAFE.test(env.team||'')?env.team:(!env.workspace||lower(env.workspace)===lower(st.workspace)?st.team:''); }
function unique(a) {
  var seen={};return a.filter(function(r){var k=key(r.url);if(seen[k])return false;seen[k]=true;return true;});
}
function entries(st) {return unique(st.favorites.concat(st.recent));}
function matches(st,q,scope) {
  q=lower(q).replace(/-/g,' ');
  return entries(st).filter(function(r){
    var d=describe(r.url); if(scope&&d.workspace&&lower(d.workspace)!==lower(scope))return false;
    var hay=lower([r.title,r.alias,d.alias,d.kind,r.url].join(' ')).replace(/-/g,' ');
    return q.split(/\s+/).every(function(w){return hay.indexOf(w)>=0;});
  });
}
function exact(st,q,ws,kind) {
  var cand=matches(st,q,ws).filter(function(r){
    if(kind&&page(r.url).type!==kind)return false;
    var d=describe(r.url); return [r.alias,d.alias,r.title,d.title,d.slug].some(function(x){return lower(x)===lower(q);});
  });
  return cand.length===1?cand[0].url:'';
}
function scoped(q) {
  var m=SCOPED.exec(clean(q));
  return m?{command:lower(m[1]),kind:lower(m[1])==='p'?'project':'initiative',term:clean(m[2]||'')}:null;
}
// True when a saved page was built from a slug, so its kind was never confirmed.
// Items saved before this was tracked are judged by the /overview ending we add.
function isGuess(r) {
  return typeof r.guess==='boolean'?r.guess:/^(project|initiative)$/.test(page(r.url).type||'')&&page(r.url).section==='overview';
}
// A slug doesn't say what kind of page it is. Use a pasted link or a confirmed
// saved item to spot a page of another kind, and return its real URL.
function otherKind(kind,q,st,env) {
  q=clean(q);
  if(validUrl(q))return page(q).type===kind?'':q.replace(/^http:/i,'https:');
  if(!SLUG.test(q))return '';
  var ws=workspace(st,env), known=st.favorites.concat(st.recent).filter(function(r){
    var p=page(r.url);return !isGuess(r)&&lower(p.slug)===lower(q)&&/^(project|initiative)$/.test(p.type)&&(!ws||lower(p.workspace)===lower(ws));
  });
  return known.length&&!known.some(function(r){return page(r.url).type===kind;})?known[0].url:'';
}
// Slug IDs are unique, so a pasted link disproves saved guesses of the other kind.
function forgetGuesses(st,url) {
  var p=page(url);if(!/^(project|initiative)$/.test(p.type||'')||!p.slug)return;
  function keep(r){
    var o=page(r.url);
    return !(/^(project|initiative)$/.test(o.type||'')&&o.type!==p.type&&lower(o.slug)===lower(p.slug)&&lower(o.workspace)===lower(p.workspace));
  }
  st.recent=st.recent.filter(keep);st.favorites=st.favorites.filter(keep);
}
function resolveKind(kind,q,st,env) {
  q=clean(q);var ws=workspace(st,env), saved;
  if(!q)return '';
  if(validUrl(q)){q=q.replace(/^http:/i,'https:');return page(q).type===kind&&page(q).slug?q:'';}
  saved=exact(st,q,ws,kind);if(saved)return saved;
  if(!ws||otherKind(kind,q,st,env))return '';
  if(REL.test(q))return lower(q.split('/')[0])===kind?HOST+'/'+ws+'/'+q:'';
  return SLUG.test(q)?HOST+'/'+ws+'/'+kind+'/'+q+(kind==='initiative'?'/projects':'/overview'):'';
}
function resolve(q,st,env) {
  var s=scoped(q);if(s)return resolveKind(s.kind,s.term,st,env);
  q=clean(q).replace(/^#/,'');
  var ws=workspace(st,env), base=HOST+'/'+ws, saved;
  if(/^(new|me|inbox)$/i.test(q))q=lower(q);
  if(validUrl(q)) return q.replace(/^http:/i,'https:');
  if(q==='new') return HOST+'/new';
  if(q==='me'||q==='inbox') return ws?base+'/'+(q==='me'?'my-issues':q):'';
  if(/^cycle(?:\s+[\w-]+)?$/i.test(q)){
    var t=q.split(/\s+/)[1]||team(st,env);return ws&&SAFE.test(t)?base+'/team/'+t+'/cycle/active':'';
  }
  saved=exact(st,q,ws);if(saved)return saved;
  if(!ws)return '';
  if(REL.test(q))return base+'/'+q;
  if(SLUG.test(q))return base+'/initiative/'+q+'/overview';
  if(ID.test(q))return base+'/issue/'+q.toUpperCase();
  return '';
}
// pasted: true for a full link the user supplied, false for a URL we built.
function record(st,url,now,pasted) {
  var d=describe(url), r={url:url,title:d.title,alias:d.alias,kind:d.kind,workspace:d.workspace,openedAt:now};
  if(d.workspace&&lower(d.workspace)!==lower(st.workspace)){st.workspace=d.workspace;st.team='';}
  if(d.team&&SAFE.test(d.team))st.team=d.team;
  // Remember the human-readable title when someone later opens the shorter issue URL.
  var existing=entries(st).filter(function(x){return key(x.url)===key(url);})[0];
  if(existing&&existing.title.length>r.title.length){r.title=existing.title;r.alias=existing.alias;}
  if(pasted)r.guess=false;
  else if(existing)r.guess=st.favorites.concat(st.recent).filter(function(x){return key(x.url)===key(url);}).every(isGuess);
  else if(pasted===false)r.guess=/^(project|initiative)$/.test(page(url).type||'');
  st.recent=unique([r].concat(st.recent)).slice(0,100);
  return r;
}
function pin(st,url,now) {
  var d=describe(url), r={url:url,title:d.title,alias:d.alias,kind:d.kind,workspace:d.workspace,openedAt:now};
  var prior=entries(st).filter(function(x){return key(x.url)===key(url);})[0];
  if(prior)r=prior;
  else if(/^(project|initiative)$/.test(page(url).type||'')&&/^(overview|projects)$/.test(page(url).section))r.guess=true;
  if(!st.workspace&&d.workspace)st.workspace=d.workspace;
  st.favorites=unique([r].concat(st.favorites));
}
function unpin(st,url){st.favorites=st.favorites.filter(function(r){return key(r.url)!==key(url);});}
function isPinned(st,url){return st.favorites.some(function(r){return key(r.url)===key(url);});}
function pack(type,value) {return JSON.stringify({type:type,value:value||''});}
function row(title,subtitle,type,value,autocomplete){var r={title:title,subtitle:subtitle,arg:pack(type,value),valid:true};if(autocomplete)r.autocomplete=autocomplete;return r;}
function historyRow(r,st,mode) {
  var pinned=isPinned(st,r.url), op=mode==='unpin'?'unpin':mode==='pin'?'pin':'open';
  var item=row((pinned?'★ ':'')+r.title,(r.kind||'Linear')+' • '+(r.workspace||'')+' • '+r.url,op,r.url,r.alias||r.title);
  if(!mode)item.mods={alt:{valid:true,arg:pack(pinned?'unpin':'pin',r.url),subtitle:pinned?'Remove from favorites':'Pin to favorites'}};
  return item;
}
function filterKind(s,st,env) {
  var list=(s.term?matches(st,s.term,workspace(st,env)):entries(st)).filter(function(r){return page(r.url).type===s.kind;});
  var direct=resolveKind(s.kind,s.term,st,env), rows=[], first=[];
  list.forEach(function(r){
    // A full slug always opens the command's own page, not the last tab visited.
    if(direct&&SLUG.test(s.term)&&key(r.url)===key(direct))r={url:direct,title:r.title,alias:r.alias,kind:r.kind,workspace:r.workspace};
    var item=historyRow(r,st);item.autocomplete=s.command+' '+item.autocomplete;
    if(validUrl(s.term))item.arg=pack('query',r.url);
    (direct&&key(r.url)===key(direct)?first:rows).push(item);
  });
  if(direct&&!first.length){
    var hint=s.kind==='project'?'an initiative, use li i':'a project, use li p';
    var result=row('Open '+s.kind+': '+describe(direct).title,validUrl(s.term)?direct:'If this is '+hint+' instead • '+direct,'query',validUrl(s.term)?direct:s.command+' '+s.term);
    result.mods={alt:{valid:true,arg:pack('pin',direct),subtitle:'Pin this link'}};
    first.push(result);
  }
  rows=first.concat(rows);
  var other=direct?'':otherKind(s.kind,s.term,st,env);
  if(other){
    var known=describe(other), actual=row('Open '+lower(known.kind)+': '+known.title,'Not a '+s.kind+' • '+other,validUrl(s.term)?'query':'open',other);
    actual.mods={alt:{valid:true,arg:pack('pin',other),subtitle:'Pin this link'}};
    rows.unshift(actual);
  } else if(s.term&&!direct){
    if(REL.test(s.term))rows.push({title:'Not a Linear '+s.kind+' link',subtitle:'Use li with the full URL to open other pages.',valid:false});
    else rows.push(row('Find or save '+s.kind+': '+s.term,'Supply its full slug or URL once to remember it','query',s.command+' '+s.term));
  }
  if(!rows.length)rows.push({title:'No saved '+s.kind+'s yet',subtitle:'Type li '+s.command+' followed by a name, full slug, or URL.',valid:false});
  return {items:rows};
}
function filter(q,st,env,clipboard) {
  var s=scoped(q);if(s)return filterKind(s,st,env);
  q=clean(q);var l=lower(q),m=/^(pin|unpin)(?:\s+(.*))?$/i.exec(q), all=entries(st), rows=[], ws=workspace(st,env);
  if(l==='recent'||l==='favorites'||l==='pinned'){
    var list=l==='recent'?st.recent:st.favorites;
    return {items:list.length?list.map(function(r){return historyRow(r,st);}):[{title:l==='recent'?'No recent history yet':'No favorites yet',subtitle:'Open a Linear link first; hold Option to pin a result.',valid:false}]};
  }
  if(m){
    var op=lower(m[1]), term=clean(m[2]||''), selected=(op==='unpin'?st.favorites:all).filter(function(r){return !term||matches({recent:[r],favorites:[]},term,'').length;});
    var u=term?resolve(term,st,env):'';
    if(u && (op==='pin'||isPinned(st,u)))rows.push(row(op==='pin'?'Pin '+describe(u).title:'Unpin '+describe(u).title,u,op,u));
    selected.forEach(function(r){if(!u||key(r.url)!==key(u))rows.push(historyRow(r,st,op));});
    if(!rows.length)rows.push(row(op==='pin'?'Paste an ID, slug, or URL to pin':'No matching favorites','Type a target after '+op,'noop','',op+' '));
    return {items:rows};
  }
  if(!q){
    rows.push(row('Open from clipboard',clipboard?'Open the copied Linear ID, slug, or URL':'Copy a Linear link first','clipboard',''));
    COMMANDS.forEach(function(c){rows.push(row(c[1],c[2],BROWSE.test(c[0])?'browse':'query',c[0],c[0]+' '));});
    st.favorites.slice(0,8).forEach(function(r){rows.push(historyRow(r,st));});
    st.recent.slice(0,6).filter(function(r){return !isPinned(st,r.url);}).forEach(function(r){rows.push(historyRow(r,st));});
    return {items:rows};
  }
  var direct=resolve(q,st,env);
  if(direct){
    var result=row('Open '+(/^(me|inbox|cycle|new)(?:\s|$)/i.test(q)?q:describe(direct).title),direct,'query',q);
    result.mods={alt:{valid:true,arg:pack('pin',direct),subtitle:'Pin this link'}};
    rows.push(result);
  } else if(/^(me|inbox|cycle(?:\s+[\w-]+)?|new)$/i.test(q)||ID.test(q)||SLUG.test(q)||REL.test(q)||SAFE.test(q)){
    if(/^(me|inbox|cycle(?:\s+[\w-]+)?|new)$/i.test(q)||ID.test(q)||SLUG.test(q)||REL.test(q))rows.push(row('Open '+q,'Configure workspace/team if needed','query',q));
  }
  COMMANDS.filter(function(c){return c[0].indexOf(l)===0&&c[0]!==l;}).forEach(function(c){rows.push(row(c[1],c[2],BROWSE.test(c[0])?'browse':'query',c[0],c[0]+' '));});
  matches(st,q,ws).forEach(function(r){if(!direct||key(r.url)!==key(direct))rows.push(historyRow(r,st));});
  if(SAFE.test(q)&&!direct)rows.push(row('Find or save initiative: '+q,'Use a remembered alias or supply its full slug once','query',q));
  if(!rows.length)rows.push({title:'No matching Linear items',subtitle:'Paste a full Linear URL or a known issue ID or initiative slug.',valid:false});
  return {items:rows.slice(0,60)};
}
// JXA adapter: file access, prompts, and browser launch. The core above is testable with Node.
function run(argv) {
  var app=Application.currentApplication();app.includeStandardAdditions=true;
  function quote(s){return "'"+String(s).replace(/'/g,"'\\''")+"'";}
  // Use ordinary shell commands for filesystem operations, avoiding JXA's
  // Foundation NSNull/NSDictionary bridge when creating directories.
  function getEnv(k){try{return String(app.doShellScript('/usr/bin/printenv '+quote(k))||'');}catch(e){return '';}}
  var vars={};
  try{
    ObjC.import('Foundation');
    vars=ObjC.deepUnwrap($.NSProcessInfo.processInfo.environment)||{};
  }catch(e){}
  function envValue(k){return typeof vars[k]==='string'?vars[k]:getEnv(k);}
  var root=envValue('alfred_workflow_data')||envValue('HOME')+'/Library/Application Support/Alfred/Workflow Data/'+(envValue('alfred_workflow_bundleid')||'linear-ticket-opener');
  var env={workspace:envValue('LINEAR_WORKSPACE'),team:envValue('LINEAR_TEAM')};
  function read(path){try{return String(app.doShellScript('/bin/cat '+quote(path),{alteringLineEndings:false})||'');}catch(e){return '';}}
  function save(st){
    var target=root+'/state.json';
    // An atomic replacement, with private permissions and cleanup on failure.
    var command='umask 077; /bin/mkdir -p '+quote(root)+' || exit 1; '+
      'tmp=$(/usr/bin/mktemp '+quote(target+'.tmp.XXXXXX')+') || exit 1; '+
      'trap \'/bin/rm -f "$tmp"\' EXIT; '+
      'printf %s '+quote(JSON.stringify(st,null,2))+' > "$tmp" && /bin/mv -f "$tmp" '+quote(target);
    app.doShellScript(command);
  }
  function clip(){try{return app.doShellScript('/usr/bin/pbpaste');}catch(e){return '';}}
  function prompt(message,answer){return app.displayDialog(message,{defaultAnswer:answer||'',buttons:['Cancel','Continue'],defaultButton:'Continue',cancelButton:'Cancel',withTitle:'Linear Ticket Opener'}).textReturned.trim();}
  function notify(s){app.displayNotification(s,{withTitle:'Linear Ticket Opener'});}
  function open(url){if(!validUrl(url))throw Error('Not a Linear URL');app.doShellScript('/usr/bin/open '+quote(url));}
  var raw={};try{raw=JSON.parse(read(root+'/state.json')||'{}');}catch(e){}
  var st=stateInit(raw);
  if(!st.workspace){var old=read(root+'/workspace').trim();if(safeWorkspace(old))st.workspace=old;}
  var mode=argv[0]||'filter', arg=argv[1]||'';
  if(mode==='filter'){
    // Read legacy per-workspace aliases without exporting them.
    var sf=scoped(arg), w=workspace(st,env), alias=sf?(sf.kind==='initiative'?sf.term:''):clean(arg);
    if(w&&SAFE.test(alias)){var oldSlug=read(root+'/initiative-aliases/'+lower(w)+'/'+lower(alias)).trim();if(SLUG.test(oldSlug)&&!exact(st,alias,w,sf&&sf.kind))record(st,HOST+'/'+w+'/initiative/'+oldSlug+(sf?'/projects':'/overview'),0,false);}
    return JSON.stringify(filter(arg,st,env,!arg?clip():''));
  }
  try{
    var op=JSON.parse(arg), q=clean(op.value);
    if(op.type==='noop')return '';
    if(op.type==='browse'){
      // Alfred's search can be reopened with a new query so bare menu entries are actionable.
      Application('com.runningwithcrayons.Alfred').search('li '+q+' ');return '';
    }
    if(op.type==='clipboard'){q=clean(clip());op.type='query';}
    if(!q)throw Error('Copy a Linear link or enter an issue ID first.');
    if(op.type==='unpin'){unpin(st,q);save(st);notify('Removed favorite');return '';}
    var url=resolve(q,st,env);
    if(!url && !workspace(st,env)){
      var w=prompt('Enter the Linear workspace slug (the part after linear.app/ in a workspace URL).','');
      if(!safeWorkspace(w))throw Error('Invalid workspace slug');st.workspace=w;url=resolve(q,st,env);
    }
    if(!url&&/^cycle(?:\s|$)/i.test(q)){
      var t=prompt('Enter the team key shown in its issue IDs or team URL.','');
      if(!SAFE.test(t))throw Error('Invalid team key');st.team=t;url=resolve('cycle '+t,st,env);
    }
    var s=scoped(q), name=s?s.term:q;
    if(s&&!url&&(otherKind(s.kind,name,st,env)||REL.test(name)))throw Error('Not a Linear '+s.kind+' link');
    if(!url&&(s?name:SAFE.test(q))){
      var oldSlug=SAFE.test(name)&&(!s||s.kind==='initiative')?read(root+'/initiative-aliases/'+lower(workspace(st,env))+'/'+lower(name)).trim():'';
      if(SLUG.test(oldSlug))url=resolve(s?'i '+oldSlug:oldSlug,st,env);
      if(!url){
        var supplied=clean(prompt('No saved match. Paste the full '+(s?s.kind:'initiative')+' slug or Linear URL to open and remember it.',''));
        if(!(validUrl(supplied)||SLUG.test(supplied)||REL.test(supplied)))throw Error('A complete Linear slug or URL is required');
        url=s?resolveKind(s.kind,supplied,st,env):resolve(supplied,st,env);
        if(s&&!url)throw Error('Not a Linear '+s.kind+' link');
      }
    }
    if(!url||!validUrl(url))throw Error('Enter a Linear issue ID, initiative slug, or URL.');
    if(op.type==='pin'){pin(st,url,Date.now());save(st);notify('Pinned '+describe(url).title);return '';}
    open(url);
    var pasted=!!((op.type==='query'&&validUrl(name))||(supplied&&validUrl(supplied)));
    if(pasted)forgetGuesses(st,url);
    record(st,url,Date.now(),pasted);
    try{save(st);}catch(e){notify('Opened the link, but could not save history: '+String(e.message||e));}
    return '';
  }catch(e){if(String(e).indexOf('User canceled')<0)notify(String(e.message||e));return '';}
}
if(typeof module!=='undefined')module.exports={clean:clean,page:page,stateInit:stateInit,resolve:resolve,record:record,pin:pin,unpin:unpin,filter:filter,exact:exact,isPinned:isPinned,run:run};
