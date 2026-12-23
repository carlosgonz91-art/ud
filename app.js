/* Unemployed & Dangerous app */
(function(){
'use strict';
const VERSION='1.3.1';
const U=window.UD,$=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nice=d=>d.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});
const short=d=>d.toLocaleDateString('en-US',{month:'short',day:'numeric'});
const money=n=>'$'+(Math.round(n*100)/100).toLocaleString('en-US',{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2});
const HOME=location.origin+location.pathname.replace(/index\.html$/,'');
const KEY='ud-v1';
const SCOPES='https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/drive';
const QUERY='newer_than:90d -category:promotions -category:social (from:twc.state.tx.us OR from:twc.texas.gov OR workintexas OR geosolinc OR application OR applied OR applying OR interview OR offer OR candidate OR candidacy OR position OR hiring OR "thank you for your interest" OR "not selected" OR "no longer under consideration" OR unemployment OR recruiting OR careers OR workday OR myworkday OR icims OR paradox OR hirevue OR taleo)';

const TASKS=[
 ['file','File unemployment claim',true],['dd','Set up direct deposit',true],['wit','Register on WorkInTexas',true],['res','Upload résumé to WorkInTexas',true],['cb','Send TWC callback request',true],
 ['call','Answer TWC callback',false],['stub','Get last pay stub from DTCC',false],['letter','Watch mailbox for TWC letter',false],['wba','Put weekly amount from TWC letter in Settings',false],
 ['term','Find termination letter + office-policy emails',false],['resext','Extend WorkInTexas résumé before Mar 18',false]
];
const SEED_JOBS=[
 ['Costco Arlington (2025-23203)','applied'],['Costco Southlake (2026-51122)','applied'],["Sam's Club (27 jobs)",'applied'],
 ["Lowe's Warehouse PT (JR-02695876)",'rejection'],["Lowe's Fulfillment (JR-02711340)",'rejection'],['FedEx Package Handler, Village Creek','offer'],['Target Hurst','applied']
];
const STATUS={applied:'Applied',interview:'Interview',offer:'Offer',rejection:'Not selected',hired:'Hired'};
const KIND={offer:'Offer',interview:'Interview',rejection:'Rejection',twc:'TWC',applied:'Applied',other:'Other'};

/* ---------- state ---------- */
let S=load();
function fresh(){return{v:1,tasks:{},pay:{},earn:{},log:[],jobs:SEED_JOBS.map(([n,s],i)=>({id:'s'+i,name:n,key:U.keyOf(n),status:s,updated:0})),mails:{},seen:{},cfg:{bkFolder:null,cid:'936932502757-ge9nvaifu671i2cb7v46mec3lc65sldh.apps.googleusercontent.com',wba:605,firstPay:'2026-12-27',email:''},tok:null,lastCheck:0,driveId:'',gig:{id:'',mod:'',weeks:{},at:0,err:''}}}
function load(){try{const d=JSON.parse(localStorage.getItem(KEY)||'null');if(d&&d.v===1){const f=fresh();return{...f,...d,cfg:{...f.cfg,...(d.cfg||{})},gig:{...f.gig,...(d.gig||{})}}}}catch(e){}return fresh()}
function save(quiet){if(!quiet)S.dirty=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast('Phone storage is full. Make a backup.')}}

/* ---------- ui helpers ---------- */
let tab='home',filt='all',err=null,busy=false;
function toast(t){const e=$('toast');e.textContent=t;e.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>e.style.display='none',2600)}
function sheet(html){$('sheet').innerHTML=html;$('sheetBg').classList.add('open');const f=$('sheet').querySelector('input,select,button');f&&f.focus()}
function closeSheet(){$('sheetBg').classList.remove('open')}
$('sheetBg').addEventListener('click',e=>{if(e.target.id==='sheetBg')closeSheet()});
addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet()});
addEventListener('popstate',()=>{if($('sheetBg').classList.contains('open'))closeSheet()});
const mailLink=m=>m&&m.thread?'https://mail.google.com/mail/u/0/#all/'+encodeURIComponent(m.thread):'';
const ago=ts=>{if(!ts)return 'Not checked yet';const s=(Date.now()-ts)/1000;if(s<60)return 'Checked just now';if(s<3600)return 'Checked '+Math.floor(s/60)+' min ago';if(s<86400)return 'Checked '+Math.floor(s/3600)+' h ago';return 'Checked '+short(new Date(ts))};

/* ---------- computed ---------- */
const today=()=>U.dayOnly(new Date());
const wkKey=d=>U.ymd(U.weekStart(d||new Date()));
const gigOf=w=>(S.gig.weeks[w]||{}).total||0;
const earnedOf=w=>Math.round((gigOf(w)+(S.earn[w]||0))*100)/100;
function weekLog(){const ws=U.weekStart(new Date()),we=new Date(ws);we.setDate(we.getDate()+6);return S.log.filter(l=>{const d=U.parseDay(l.date);return d>=ws&&d<=we})}
function pays(){return U.payDates(S.cfg.firstPay||'2026-12-27',13)}
function nextPay(){return pays().map(U.parseDay).find(d=>U.daysBetween(today(),d)>=0&&!S.pay[U.ymd(d)])}
function mailsSorted(){return Object.values(S.mails).sort((a,b)=>b.ts-a.ts)}
function taskDone(t){return S.tasks[t[0]]??t[2]}

/* ---------- render ---------- */
function renderHeader(){
 const home=tab==='home';
 $('hdrHome').classList.toggle('hid',!home);$('hdrSub').classList.toggle('hid',home);
 $('title').innerHTML=home?'Unemployed<br>&amp; Dangerous':({email:'Email',jobs:'Jobs',log:'Log'})[tab];
 $('title').style.fontSize=home?'21px':'26px';
 if(!home){$('hdrSub').textContent=tab==='email'?ago(S.lastCheck)+' · updates when you open the app':tab==='jobs'?S.jobs.length+' applications':'Your TWC records'}
 const np=nextPay();
 if(np){const n=U.daysBetween(today(),np);$('payNext').textContent=np.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});$('payWhen').textContent=n===0?'Today!':'in '+n+' day'+(n>1?'s':'')}
 else{$('payNext').textContent='All done';$('payWhen').textContent=''}
 const c=weekLog().length;$('srchCount').textContent=c+' / 5';$('srchBar').style.width=Math.min(100,c*20)+'%';
 /* do next */
 const b=U.benefit(S.cfg.wba,earnedOf(wkKey()));let msg;
 if(np&&U.daysBetween(today(),np)===0)msg='Request payment today';
 else if(err)msg=err.short;
 else if(b.over)msg='Stop gigs this week';
 else{const t=TASKS.find(t=>!taskDone(t));msg=t?t[1]:c<5?'Log '+(5-c)+' more job search'+(5-c>1?'es':''):'You’re caught up'}
 $('doNext').textContent=msg;
}
function renderAlert(){
 $('alert').classList.toggle('hid',!err);
 if(err){$('alertMsg').textContent=err.msg;$('alertBtn').textContent=err.btn;$('alertBtn').onclick=err.fix}
}
function renderHome(){
 const wk=wkKey(),earned=earnedOf(wk),b=U.benefit(S.cfg.wba,earned),gw=S.gig.weeks[wk];
 const lim=b.free,leftAmt=lim-earned,low=leftAmt<=lim*0.25;
 $('smLeft').textContent=leftAmt>=0?money(leftAmt):money(-leftAmt);$('smLeftLbl').textContent=leftAmt>=0?'left':'over';
 $('smLeft').parentNode.classList.toggle('low',low);
 $('smEarned').textContent=money(Math.round(earned));$('smLimit').textContent='/ '+money(Math.round(lim));
 const N=34,n=lim?Math.min(N,Math.round(earned/lim*N)):0;
 $('smDash').innerHTML=Array.from({length:N},(_,i)=>`<i class="${i<n?'on':''}"></i>`).join('');$('smDash').classList.toggle('low',low);
 $('smDash').setAttribute('aria-label',Math.round(lim?earned/lim*100:0)+'% of the limit used');
 const days=(gw&&gw.days)||[0,0,0,0,0,0,0],td=new Date().getDay(),top=Math.max(lim,...days);
 $('smDays').innerHTML=days.map((v,i)=>`<div><div class="col"><em>${v>=0.5?esc('$'+Math.round(v)):''}</em><b class="${v?'v':''}" style="height:${v?Math.max(6,v/top*72):4}px" title="${esc(money(v))}"></b></div><span class="${i===td?'today':''}">${'SMTWTFS'[i]}</span></div>`).join('');
 $('smFrom').textContent=S.gig.id?'From Gig Driver Assist · '+(S.gig.mod?new Date(S.gig.mod).toLocaleString('en-US',{weekday:'short',hour:'numeric',minute:'2-digit'}):'not read yet'):(S.gig.err||'Connect Google to pull pay from Gig Driver Assist.');
 $('checked1').textContent=ago(S.lastCheck);
 const ms=mailsSorted().filter(m=>m.kind!=='other').slice(0,4);
 $('homeMail').innerHTML=ms.length?ms.map(mailRow).join(''):`<div class="empty">${S.tok?'No job emails yet.':'Connect Gmail in Settings to see job emails here.'}</div>`;
 $('tasks').innerHTML=TASKS.map(t=>{const d=taskDone(t);return `<label class="chk ${d?'done':''}"><input type="checkbox" data-task="${t[0]}" ${d?'checked':''}><span>${esc(t[1])}</span></label>`}).join('');
}
function mailRow(m){const href=mailLink(m);return `<a class="row" ${href?`href="${esc(href)}" target="_blank" rel="noopener"`:''}><div class="t"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><span class="pill k-${m.kind}">${KIND[m.kind]}</span><span class="mute">${esc(short(new Date(m.ts)))}</span></div><b style="margin-top:4px">${esc(m.from||m.fromAddr)}</b><span class="mute" style="display:block;font-size:14px">${esc(m.subject||'(no subject)')}</span></div></a>`}
function renderEmail(){
 const all=mailsSorted(),cnt={};all.forEach(m=>cnt[m.kind]=(cnt[m.kind]||0)+1);
 const keys=['all','offer','interview','rejection','applied','twc','other'];
 $('filters').innerHTML=keys.filter(k=>k==='all'||cnt[k]).map(k=>`<button class="chip ${filt===k?'on':''}" data-f="${k}">${k==='all'?'All':KIND[k]} ${k==='all'?all.length:cnt[k]}</button>`).join('');
 const list=all.filter(m=>filt==='all'||m.kind===filt);
 $('mailList').innerHTML=list.length?list.map(mailRow).join(''):`<div class="empty">${S.tok?'Nothing here.':'Connect Gmail in Settings.'}</div>`;
}
function renderJobs(){
 const order={offer:0,interview:1,applied:2,hired:3,rejection:4};
 const js=S.jobs.slice().sort((a,b)=>(order[a.status]-order[b.status])||((b.updated||0)-(a.updated||0)));
 $('cApplied').textContent=S.jobs.length;$('cInt').textContent=S.jobs.filter(j=>j.status==='interview').length;$('cRej').textContent=S.jobs.filter(j=>j.status==='rejection').length;
 const kc={applied:'applied',interview:'interview',offer:'offer',rejection:'rejection',hired:'offer'};
 $('jobList').innerHTML=js.length?js.map(j=>`<button class="row" data-job="${esc(j.id)}" style="width:100%;border-left:0;border-right:0;border-bottom:0;background:none;text-align:left;padding:11px 0"><div class="t"><b>${esc(j.name)}</b><span class="mute">${j.updated?esc(short(new Date(j.updated)))+(j.mailId?' · from email':''):'Added by you'}</span></div><span class="pill k-${kc[j.status]}">${STATUS[j.status]}</span></button>`).join(''):'<div class="empty">No jobs yet.</div>';
}
function renderLog(){
 const wl=weekLog();$('logCount').textContent=wl.length+' / 5';
 const ls=S.log.slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,60);
 $('logList').innerHTML=ls.length?ls.map(l=>`<div class="row"><div class="t"><b>${esc(l.co)}</b><span class="mute">${esc(l.what)} · ${esc(nice(U.parseDay(l.date)))}${l.src==='email'?' · from email':''}</span></div>${l.src==='email'?'':`<button class="btn ghost" style="min-height:40px;padding:0 12px" data-del="${esc(l.id)}" aria-label="Delete ${esc(l.co)}">✕</button>`}</div>`).join(''):'<div class="empty">Nothing yet.</div>';
 $('payList').innerHTML=pays().map(p=>{const d=U.parseDay(p),n=U.daysBetween(today(),d),done=!!S.pay[p];return `<label class="chk ${done?'done':''}"><input type="checkbox" data-pay="${p}" ${done?'checked':''}><span style="flex:1">${esc(nice(d))}</span><span class="pill" style="background:${done?'var(--ok)':n===0?'var(--acc)':'var(--soft)'};color:${done||n===0?'#fff':'var(--ink)'}">${done?'Done':n===0?'Today':n>0?'in '+n+' days':'Past'}</span></label>`}).join('');
 const b0=U.benefit(S.cfg.wba,0);$('limitNote').textContent=`Limit ${money(b0.free)} a week to keep your full ${money(+S.cfg.wba)}. Change your weekly amount in Settings.`;
 const weeks=[...new Set([...Object.keys(S.earn),...Object.keys(S.gig.weeks)])].sort().reverse().slice(0,26);
 $('earnList').innerHTML=weeks.length?weeks.map(w=>{const e=earnedOf(w),b=U.benefit(S.cfg.wba,e),d=U.parseDay(w);return `<div class="row"><div class="t"><b>Week of ${esc(short(d))}</b><span class="mute">Earned ${money(e)}</span></div><b class="${b.over?'over':''}">${money(b.pay)} check</b></div>`}).join(''):'<div class="empty">No gig pay yet.</div>';
}
function render(){
 ['home','email','jobs','log'].forEach(t=>$('v-'+t).classList.toggle('hid',t!==tab));
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.tab===tab));
 renderHeader();renderAlert();
 ({home:renderHome,email:renderEmail,jobs:renderJobs,log:renderLog})[tab]();
}

/* ---------- events ---------- */
document.querySelector('nav').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(b){tab=b.dataset.tab;render();scrollTo(0,0)}});
document.addEventListener('change',e=>{
 const t=e.target;
 if(t.dataset.task){S.tasks[t.dataset.task]=t.checked;save();render()}
 else if(t.dataset.pay){S.pay[t.dataset.pay]=t.checked;save();render()}
});
$('filters').addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(b){filt=b.dataset.f;renderEmail()}});
function saveEarn(){const v=parseFloat($('earnHome').value);if(isNaN(v)||v<0){delete S.earn[wkKey()]}else S.earn[wkKey()]=Math.round(v*100)/100;save();render();toast('Saved')}
$('logForm').addEventListener('submit',e=>{e.preventDefault();const co=$('logCo').value.trim();if(!co)return;S.log.push({id:'l'+Date.now(),date:U.ymd(new Date()),co,what:'Applied online',src:'me'});$('logCo').value='';save();render();toast('Logged')});
$('logList').addEventListener('click',e=>{const b=e.target.closest('[data-del]');if(!b)return;S.log=S.log.filter(l=>l.id!==b.dataset.del);save();render()});
$('jobList').addEventListener('click',e=>{const b=e.target.closest('[data-job]');if(b)jobSheet(S.jobs.find(j=>j.id===b.dataset.job))});
$('addJob').addEventListener('click',()=>jobSheet(null));
$('setBtn').addEventListener('click',settingsSheet);

function jobSheet(j){
 const isNew=!j;j=j||{id:'j'+Date.now(),name:'',status:'applied'};
 const m=j.mailId&&S.mails[j.mailId];const href=mailLink(m||{thread:j.thread});
 sheet(`<h2>${isNew?'Add job':esc(j.name)}</h2>
 <label class="field"><span>Company and role</span><input class="inp" id="jn" value="${esc(j.name)}" autocomplete="off"></label>
 <label class="field"><span>Status</span><select class="inp" id="js">${Object.entries(STATUS).map(([k,v])=>`<option value="${k}" ${k===j.status?'selected':''}>${v}</option>`).join('')}</select></label>
 ${m?`<p class="mute">Last email: ${esc(m.subject||'')} (${esc(short(new Date(m.ts)))})</p>`:''}
 <div class="btns" style="margin-top:12px"><button class="btn" id="jsave">Save</button>${href?`<a class="btn ghost" style="display:inline-flex;align-items:center;text-decoration:none" href="${esc(href)}" target="_blank" rel="noopener">Open email</a>`:''}${isNew?'':'<button class="btn red" id="jdel">Delete</button>'}<button class="btn ghost" id="jx">Cancel</button></div>`);
 $('jx').onclick=closeSheet;
 $('jsave').onclick=()=>{const n=$('jn').value.trim();if(!n){toast('Type the company');return}
  const st=$('js').value;
  if(isNew){S.jobs.push({id:j.id,name:n,key:U.keyOf(n),status:st,updated:Date.now(),manual:true,manualAt:Date.now()})}
  else{const x=S.jobs.find(y=>y.id===j.id);if(x.status!==st){x.manual=true;x.manualAt=Date.now()}x.name=n;x.key=U.keyOf(n);x.status=st}
  save();closeSheet();render()};
 if(!isNew)$('jdel').onclick=()=>{S.jobs=S.jobs.filter(y=>y.id!==j.id);save();closeSheet();render();toast('Deleted')};
}

function settingsSheet(){
 const c=S.cfg,connected=!!S.tok;
 sheet(`<h2>Settings</h2>
 <div class="card" style="margin-bottom:10px"><div class="ch"><h2>Gmail</h2><span class="mute">${connected?(tokOk()?'Connected':'Sign-in expired'):'Not connected'}${c.email?' · '+esc(c.email):''}</span></div>
  <div class="btns" style="margin-top:10px"><button class="btn" id="gconn">${connected?'Sign in again':'Connect Gmail'}</button>${connected?'<button class="btn red" id="gdisc">Disconnect</button>':''}</div>
  <details style="margin-top:10px"><summary class="mute">Google setup</summary><label class="field"><span>Google client ID (same one HomeBudget uses)</span><input class="inp" id="cid" value="${esc(c.cid)}" placeholder="…apps.googleusercontent.com" autocomplete="off" spellcheck="false"></label><ol class="mute" style="padding-left:18px">
   <li>In Google Cloud (project HomeBudget) turn on the <b>Gmail API</b> and <b>Google Drive API</b>.</li>
   <li>Clients → your Web client → Authorized redirect URIs → add <code>${esc(HOME)}</code></li>
   <li>Data access → add scopes <code>gmail.readonly</code> and <code>drive</code>.</li></ol></details></div>
 <div class="card" style="margin-bottom:10px"><h2>Unemployment</h2>
  <label class="field"><span>Weekly benefit amount ($), from your TWC letter</span><input class="inp" id="wba" type="number" inputmode="decimal" value="${esc(c.wba)}"></label>
  <label class="field"><span>First payment request day</span><input class="inp" id="fp" type="date" value="${esc(c.firstPay)}"></label></div>
 <div class="card" style="margin-bottom:10px"><div class="ch"><h2>Backup</h2><span class="mute">${S.lastBackup?'Last '+esc(new Date(S.lastBackup).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})):'Never'}</span></div>
  <div class="row" style="border:0;padding:8px 0 0"><div class="t"><span class="mute">Google Drive</span><b>${esc(c.email||'Not signed in')}</b></div></div>
  <div class="row"><div class="t"><span class="mute">Folder</span><b>${esc(c.bkFolder?c.bkFolder.name:'My Drive (top level)')}</b></div><button class="btn ghost" id="chfold" style="flex:none;min-height:40px">Change folder</button></div>
  <div class="mute">File: unemployed-dangerous-backup.json · backs up by itself once a day when something changed</div>
  <div class="btns" style="margin-top:8px"><button class="btn" id="bdrive">Back up now</button><button class="btn ghost" id="rdrive">Restore</button></div>
  <div class="btns" style="margin-top:8px"><button class="btn ghost" id="bfile">Save backup file</button><button class="btn ghost" id="rfile">Restore file</button></div>
  <input type="file" id="rfin" accept=".json,application/json" hidden></div>
 <div class="btns"><button class="btn" id="sdone">Done</button></div>
 <p class="mute">Version ${VERSION}</p>`);
 const keep=()=>{const v=$('cid').value.trim();if(v)S.cfg.cid=v;const w=parseFloat($('wba').value);if(w>0)S.cfg.wba=w;if($('fp').value)S.cfg.firstPay=$('fp').value;save()};
 $('sdone').onclick=()=>{keep();closeSheet();render()};
 $('gconn').onclick=()=>{keep();if(!/\.apps\.googleusercontent\.com$/.test(S.cfg.cid)){toast('Paste the client ID first');return}signIn()};
 if(connected)$('gdisc').onclick=()=>{S.tok=null;save();err=null;closeSheet();render();toast('Gmail disconnected')};
 $('bdrive').onclick=()=>{keep();driveBackup()};$('chfold').onclick=()=>{keep();folderSheet()};$('rdrive').onclick=()=>{keep();driveRestore()};
 $('bfile').onclick=fileBackup;$('rfile').onclick=()=>$('rfin').click();$('rfin').onchange=fileRestore;
}

/* ---------- Google sign-in (same redirect flow as HomeBudget) ---------- */
function tokOk(){return S.tok&&S.tok.exp>Date.now()+60000}
function signIn(silent){
 const st=Math.random().toString(36).slice(2);try{sessionStorage.setItem('ud-st',st)}catch(e){}
 const q={client_id:S.cfg.cid,redirect_uri:HOME,response_type:'token',scope:SCOPES,include_granted_scopes:'true',state:st};
 if(S.cfg.email)q.login_hint=S.cfg.email;
 if(silent===true&&S.cfg.email){q.prompt='none';try{localStorage.setItem('ud-silent',String(Date.now()))}catch(e){}}
 location.href='https://accounts.google.com/o/oauth2/v2/auth?'+new URLSearchParams(q);
}
function takeToken(){
 if(!location.hash||location.hash.length<2)return;
 const p=new URLSearchParams(location.hash.slice(1));
 if(p.get('access_token')||p.get('error')){
  history.replaceState(null,'',location.pathname+location.search);
  let st='';try{st=sessionStorage.getItem('ud-st')||''}catch(e){}
  if(p.get('error')){const e=p.get('error');err=/interaction_required|login_required|consent_required|account_selection_required/.test(e)?{short:'Sign in to Gmail',msg:'Gmail sign-in expired',btn:'Sign in again',fix:signIn}:{short:'Connect Gmail',msg:e==='access_denied'?'Gmail access was not allowed':'Google sign-in failed',btn:'Try again',fix:signIn};return}
  if(st&&p.get('state')!==st){err={short:'Connect Gmail',msg:'Sign-in didn’t match. Try again',btn:'Sign in',fix:signIn};return}
  const scopes=p.get('scope')||'';
  S.tok={t:p.get('access_token'),exp:Date.now()+(+p.get('expires_in')||3600)*1000,scopes};save();
  if(/gmail/.test(scopes)&&!/auth\/drive(\s|$)/.test(scopes))err={short:'Allow Drive',msg:'Drive access needed for gig pay',btn:'Allow',fix:signIn};
  if(!/gmail/.test(scopes))err={short:'Allow Gmail',msg:'Gmail box wasn’t ticked on Google’s page',btn:'Allow Gmail',fix:signIn};
 }
}
async function gfetch(url,opt={}){
 if(!navigator.onLine)throw {code:'offline'};
 let r;try{r=await fetch(url,{...opt,headers:{...(opt.headers||{}),Authorization:'Bearer '+S.tok.t}})}catch(e){throw {code:'offline'}}
 if(r.ok)return r;
 let body='';try{body=await r.text()}catch(e){}
 if(r.status===401)throw {code:'expired'};
 if(r.status===403&&/accessNotConfigured|has not been used|is disabled/i.test(body))throw {code:'api',api:/drive/i.test(url)?'Drive':'Gmail'};
 if(r.status===403&&/insufficient|scope|PERMISSION_DENIED/i.test(body))throw {code:'scope'};
 if(r.status===429||r.status>=500)throw {code:'busy'};
 throw {code:'other',status:r.status};
}
function errFor(e){
 const retry=()=>check(true);
 switch(e.code){
  case 'offline':return {short:'Get online',msg:'No internet. Can’t check email',btn:'Retry',fix:retry};
  case 'expired':return {short:'Sign in to Gmail',msg:'Gmail sign-in expired',btn:'Sign in again',fix:signIn};
  case 'scope':return {short:'Allow Gmail',msg:'Gmail access is missing',btn:'Allow Gmail',fix:signIn};
  case 'drivescope':return {short:'Allow Drive',msg:'Drive access needed for gig pay',btn:'Allow',fix:signIn};
  case 'api':return {short:'Fix Google setup',msg:e.api+' API is off in Google Cloud',btn:'How to fix',fix:settingsSheet};
  case 'busy':return {short:'Retry email',msg:'Gmail is busy right now',btn:'Retry',fix:retry};
  case 'nocid':return {short:'Connect Gmail',msg:'Gmail isn’t connected yet',btn:'Connect',fix:signIn};
  default:return {short:'Retry email',msg:'Couldn’t check email ('+(e.status||'error')+')',btn:'Retry',fix:retry};
 }
}

/* ---------- Gmail check: on open and every time you come back ---------- */
async function check(force){
 if(busy)return;
 if(!S.cfg.cid)S.cfg.cid=fresh().cfg.cid;if(!S.tok){err=errFor({code:'nocid'});render();return}
 if(!tokOk()){
  let last=0;try{last=+localStorage.getItem('ud-silent')||0}catch(e){}
  if(S.cfg.email&&navigator.onLine&&document.visibilityState==='visible'&&Date.now()-last>20*60e3){signIn(true);return}
  err=errFor({code:'expired'});render();return}
 if(S.tok.scopes&&!/auth\/drive(\s|$)/.test(S.tok.scopes)){err=errFor({code:'drivescope'});render();return}
 if(!force&&Date.now()-S.lastCheck<30000)return;
 busy=true;$('checked1')&&($('checked1').textContent='Checking…');
 try{
  const r=await gfetch('https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=60&q='+encodeURIComponent(QUERY));
  const ids=((await r.json()).messages||[]).map(m=>m.id).filter(id=>!S.mails[id]);
  const got=[];
  for(let i=0;i<ids.length;i+=10){
   const batch=await Promise.all(ids.slice(i,i+10).map(id=>gfetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From`).then(x=>x.json())));
   for(const m of batch){
    const h=n=>((m.payload&&m.payload.headers)||[]).find(x=>x.name.toLowerCase()===n)?.value||'';
    const from=h('from'),mm=from.match(/^\s*"?([^"<]*)"?\s*<([^>]+)>/);
    const tmp=document.createElement('textarea');tmp.innerHTML=m.snippet||'';
    const o={id:m.id,thread:m.threadId,ts:+m.internalDate||Date.now(),subject:h('subject'),from:(mm?mm[1]:from).trim(),fromAddr:(mm?mm[2]:from).trim(),snippet:tmp.value.slice(0,300)};
    o.kind=U.refine(U.classify(o),o);S.mails[m.id]=o;got.push(o);
   }
  }
  if(got.length){const res=U.applyEmails(S.jobs,S.log,got);S.jobs=res.jobs;S.log=res.log;
   const n=res.changes.length;if(n)toast(n===1?(res.changes[0].type==='new'?'New job added: '+res.changes[0].job:res.changes[0].job+' → '+STATUS[res.changes[0].to]):n+' job updates from email')}
  /* keep the newest 300 */
  const all=mailsSorted();if(all.length>300){all.slice(300).forEach(m=>delete S.mails[m.id])}
  await gigSync();
  if(!S.cfg.email){try{S.cfg.email=(await (await gfetch('https://gmail.googleapis.com/gmail/v1/users/me/profile')).json()).emailAddress||''}catch(e){}}
  S.lastCheck=Date.now();err=null;save(true);
  if(S.dirty&&S.dirty>(S.lastBackup||0)&&Date.now()-(S.lastBackup||0)>864e5)driveBackup(true);
 }catch(e){err=errFor(e)}
 busy=false;render();
}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')check(true)});
addEventListener('online',()=>check(true));

/* ---------- Gig Driver Assist pay, from its Drive backup ---------- */
async function gigSync(){
 try{
  if(!S.gig.id){const r=await gfetch('https://www.googleapis.com/drive/v3/files?q='+encodeURIComponent("name='GigDriverAssist-backup.csv' and trashed=false")+'&orderBy=modifiedTime desc&pageSize=1&fields=files(id,modifiedTime)');const f=((await r.json()).files||[])[0];if(!f){S.gig.err='No Gig Driver Assist backup found in Drive. Turn on its automatic backup to a Drive folder.';return}S.gig.id=f.id}
  let meta;try{meta=await (await gfetch(`https://www.googleapis.com/drive/v3/files/${S.gig.id}?fields=modifiedTime,trashed`)).json()}catch(e){if(e.code==='other'){S.gig.id='';return gigSync()}throw e}
  if(meta.trashed){S.gig.id='';return gigSync()}
  if(meta.modifiedTime!==S.gig.mod){const r=await gfetch(`https://www.googleapis.com/drive/v3/files/${S.gig.id}?alt=media`);S.gig.weeks=U.gigWeeks(await r.text());S.gig.mod=meta.modifiedTime}
  S.gig.at=Date.now();S.gig.err='';
 }catch(e){
  if(e.code==='scope'||e.code==='expired'||e.code==='offline')throw (e.code==='scope'?{code:'drivescope'}:e);
  S.gig.err=e.code==='api'?'Drive API is off in Google Cloud.':'Couldn’t read the Gig Driver Assist backup.';
 }
}

/* ---------- backup ---------- */
function dump(){const d={...S,tok:null};return JSON.stringify({app:'unemployed-dangerous',saved:new Date().toISOString(),data:d})}
function restore(txt){const j=JSON.parse(txt);if(j.app!=='unemployed-dangerous'||!j.data)throw 0;const tok=S.tok;S={...fresh(),...j.data,cfg:{...fresh().cfg,...j.data.cfg},tok};save();render()}
function fileBackup(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([dump()],{type:'application/json'}));a.download='ud-backup-'+U.ymd(new Date())+'.json';document.body.appendChild(a);a.click();a.remove();S.lastBackup=Date.now();save();toast('Backup saved to Downloads')}
async function fileRestore(e){const f=e.target.files[0];if(!f)return;try{restore(await f.text());closeSheet();toast('Restored')}catch(x){toast('That isn’t a backup from this app')}e.target.value=''}
function folderSheet(parent){
 parent=parent||{id:'root',name:'My Drive',path:[]};
 sheet(`<h2>Pick a backup folder</h2><div class="mute" id="fpath">${esc(['My Drive',...parent.path.map(x=>x.name)].join(' › '))}</div>
 <div class="btns" style="margin:8px 0"><button class="btn" id="fuse">Use this folder</button>${parent.path.length?'<button class="btn ghost" id="fup">Back</button>':''}<button class="btn ghost" id="fx">Cancel</button></div>
 <div id="flist"><div class="empty">Loading folders…</div></div>`);
 $('fx').onclick=settingsSheet;
 $('fuse').onclick=()=>{const prev=S.cfg.bkFolder&&S.cfg.bkFolder.id;S.cfg.bkFolder=parent.id==='root'?null:{id:parent.id,name:parent.name};save(true);if(S.driveId&&prev!==(S.cfg.bkFolder&&S.cfg.bkFolder.id))moveBackup(prev);settingsSheet();toast('Backup folder: '+(S.cfg.bkFolder?S.cfg.bkFolder.name:'My Drive'))};
 if(parent.path.length)$('fup').onclick=()=>{const path=parent.path.slice(0,-1);const up=path[path.length-1];folderSheet(up?{id:up.id,name:up.name,path}:null)};
 if(!tokOk()){$('flist').innerHTML='<div class="empty">Sign in to Google first.</div>';return}
 gfetch('https://www.googleapis.com/drive/v3/files?pageSize=100&orderBy=name&fields=files(id,name)&q='+encodeURIComponent(`'${parent.id}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`)).then(r=>r.json()).then(j=>{
  const fs=j.files||[];
  $('flist').innerHTML=fs.length?fs.map(f=>`<button class="row" data-fid="${esc(f.id)}" data-fname="${esc(f.name)}" style="width:100%;background:none;border-left:0;border-right:0;border-bottom:0;text-align:left;min-height:48px"><span class="t"><b>📁 ${esc(f.name)}</b></span><span class="mute">Open ›</span></button>`).join(''):'<div class="empty">No folders inside. Tap “Use this folder”.</div>';
  $('flist').onclick=e=>{const b=e.target.closest('[data-fid]');if(b)folderSheet({id:b.dataset.fid,name:b.dataset.fname,path:[...parent.path,{id:b.dataset.fid,name:b.dataset.fname}]})};
 }).catch(x=>{$('flist').innerHTML='<div class="empty">'+esc(errFor(x).msg)+'</div>'});
}
async function moveBackup(prev){try{await gfetch(`https://www.googleapis.com/drive/v3/files/${S.driveId}?addParents=${S.cfg.bkFolder?S.cfg.bkFolder.id:'root'}&removeParents=${prev||'root'}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:'{}'})}catch(e){S.driveId='';save(true)}}
async function driveBackup(quiet){
 if(!tokOk()){if(quiet)return;toast('Sign in to Google first');return signIn()}
 try{
  const meta={name:'unemployed-dangerous-backup.json',mimeType:'application/json',parents:[S.cfg.bkFolder?S.cfg.bkFolder.id:'root']};
  const bd='udb'+Date.now(),body=`--${bd}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(S.driveId?{}:meta)}\r\n--${bd}\r\nContent-Type: application/json\r\n\r\n${dump()}\r\n--${bd}--`;
  const url=S.driveId?`https://www.googleapis.com/upload/drive/v3/files/${S.driveId}?uploadType=multipart`:'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart';
  let r;try{r=await gfetch(url,{method:S.driveId?'PATCH':'POST',headers:{'Content-Type':'multipart/related; boundary='+bd},body})}
  catch(x){if(S.driveId&&x.code==='other'){S.driveId='';save(true);return driveBackup(quiet)}throw x}
  S.driveId=(await r.json()).id;S.lastBackup=Date.now();save(true);if(!quiet){toast('Backed up to '+(S.cfg.bkFolder?S.cfg.bkFolder.name:'My Drive'));settingsSheet()}
 }catch(x){if(!quiet)toast(errFor(x).msg)}
}
async function driveRestore(){
 if(!tokOk()){toast('Sign in to Google first');return signIn()}
 try{
  let id=S.driveId;
  if(!id){const r=await gfetch('https://www.googleapis.com/drive/v3/files?q='+encodeURIComponent("name='unemployed-dangerous-backup.json' and trashed=false")+'&orderBy=modifiedTime desc&fields=files(id)');id=((await r.json()).files||[])[0]?.id}
  if(!id){toast('No Drive backup found');return}
  const r=await gfetch(`https://www.googleapis.com/drive/v3/files/${id}?alt=media`);restore(await r.text());S.driveId=id;save();closeSheet();toast('Restored from Drive');
 }catch(x){toast(x===0?'That isn’t a backup from this app':errFor(x).msg)}
}

/* ---------- start ---------- */
takeToken();render();check(true);
setInterval(()=>{if(document.visibilityState==='visible'){renderHeader();if(tab==='email')renderHeader()}},60000);
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
