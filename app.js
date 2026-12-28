/* Unemployed & Dangerous app */
(function(){
'use strict';
const VERSION='1.6.0';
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
 ['file','File unemployment claim',true],['dd','Set up direct deposit',true],['wit','Register on WorkInTexas',true],['res','Upload résumé',true],['cb','Send TWC callback request',true],
 ['letter','Get TWC letter',true],['wba','Weekly amount in app ($619)',true],
 ['pin','Make Tele-Serv PIN (press 4)',false],['call','Answer TWC callback',false],['stub','Get last pay stub from DTCC',false],['resea','Watch RESEA video (WIT)',false],
 ['ec','Turn on TWC online mail in UBS',false],['tax','Decide: 10% tax withholding',false],
 ['term','Find termination + policy emails',false],['wage75','Feb 7: lower pay ask to 75%',false],['resext','Extend résumé before Mar 18',false]
];
const SEED_JOBS=[
 ['Costco Arlington (2025-23203)','applied'],['Costco Southlake (2026-51122)','applied'],["Sam's Club (27 jobs)",'applied'],
 ["Lowe's Warehouse PT (JR-02695876)",'rejection'],["Lowe's Fulfillment (JR-02711340)",'rejection'],['FedEx Package Handler, Village Creek','offer'],['Target Hurst','applied']
];
const STATUS={applied:'Applied',interview:'Interview',offer:'Offer',rejection:'Not selected',hired:'Hired'};
const KIND={offer:'Offer',interview:'Interview',rejection:'Not selected',twc:'TWC',applied:'Applied',other:'Other'};
const CHAT='https://claude.ai/chat/706e1030-9e0f-4476-b1b0-484348aea901';
const ICON={offer:'<path d="M5 12l5 5 9-10"/>',interview:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',rejection:'<path d="M7 7l10 10M17 7 7 17"/>',applied:'<path d="M4 12 20 4l-6 16-3-7z"/>',twc:'<path d="M4 20h16M6 20V10M10 20V10M14 20V10M18 20V10M3 10l9-6 9 6"/>'};
const icon=k=>`<svg class="ic ic-${k}" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-label="${KIND[k]||''}">${ICON[k]||ICON.twc}</svg>`;

/* ---------- state ---------- */
/* Job searches Claude logged with Carlos (real dates). Added once; matching email rows just get filled in. */
const SEED_LOG=[{"id": "seed0", "date": "2026-11-25", "act": "Applied online", "co": "Costco", "title": "Any Position (Req 23203)", "addr": "600 W Arbrook Blvd", "city": "Arlington, TX 76014", "phone": "817-417-1603", "res": "filed", "src": "seed"}, {"id": "seed1", "date": "2026-11-25", "act": "Applied online", "co": "Costco", "title": "Any Position (Req 51122)", "addr": "2601 E State Hwy 114", "city": "Southlake, TX 76092", "phone": "817-749-2800", "res": "filed", "src": "seed"}, {"id": "seed2", "date": "2026-11-25", "act": "Applied online", "co": "Sam's Club #8268", "title": "Shopper, Freight Flow, Stocking", "addr": "6375 NE Loop 820", "city": "North Richland Hills, TX 76180", "phone": "817-428-3700", "person": "Blake Ray (manager)", "res": "other", "resNote": "Manager offered Cafe/Produce/Freezer", "src": "seed"}, {"id": "seed3", "date": "2026-11-25", "act": "Applied online", "co": "Sam's Club #6244", "title": "Shopper, Stocking", "addr": "8351 Anderson Blvd", "city": "Fort Worth, TX 76120", "phone": "817-459-4581", "res": "filed", "src": "seed"}, {"id": "seed4", "date": "2026-11-25", "act": "Applied online", "co": "Sam's Club #4795", "title": "Shopper, Backroom", "addr": "1701 W State Hwy 114", "city": "Grapevine, TX 76051", "phone": "682-271-5220", "res": "filed", "src": "seed"}, {"id": "seed5", "date": "2026-11-25", "act": "Applied online", "co": "Sam's Club #6781", "title": "Stocking, Freight Flow", "addr": "201 Golden Triangle Blvd", "city": "Keller, TX 76248", "phone": "817-898-6174", "res": "filed", "src": "seed"}, {"id": "seed6", "date": "2026-11-25", "act": "Applied online", "co": "Sam's Club #8269", "title": "Backroom", "addr": "2325 I-20", "city": "Grand Prairie, TX 75052", "phone": "972-660-3405", "res": "filed", "src": "seed"}, {"id": "seed7", "date": "2026-11-25", "act": "Applied online", "co": "Lowe's #2440", "title": "Warehouse PT Days; PT Fulfillment", "addr": "3000 Hwy 121", "city": "Euless, TX 76039", "phone": "817-684-4540", "res": "nothiring", "src": "seed"}, {"id": "seed8", "date": "2026-11-25", "act": "Applied online", "co": "FedEx Ground", "title": "Seasonal Package Handler", "addr": "4901 Village Creek Rd", "city": "Fort Worth, TX 76119", "phone": "800-463-3339", "res": "other", "resNote": "Offer 11/26", "src": "seed"}, {"id": "seed9", "date": "2026-11-26", "act": "Applied online", "co": "Target T1766", "title": "Seasonal team member", "addr": "1400 Precinct Line Rd", "city": "Hurst, TX 76053", "phone": "817-282-8808", "res": "other", "resNote": "Video interview; not selected", "src": "seed"}, {"id": "seed10", "date": "2026-12-18", "act": "Searched WorkInTexas", "co": "WorkInTexas", "title": "Registration + résumé upload", "addr": "workintexas.com", "res": "other", "resNote": "Registered", "src": "seed"}, {"id": "seed11", "date": "2026-12-27", "act": "Applied online", "co": "Home Depot #0540", "title": "Customer Service/Sales", "addr": "6501 NE Loop 820", "city": "North Richland Hills, TX 76180", "phone": "817-485-4400", "res": "filed", "src": "seed"}, {"id": "seed12", "date": "2026-12-27", "act": "Applied online", "co": "Lowe's #1524", "title": "PT Fulfillment Associate", "addr": "600 N Tarrant Pkwy", "city": "Keller, TX 76248", "phone": "817-605-0081", "res": "filed", "src": "seed"}, {"id": "seed13", "date": "2026-12-27", "act": "Applied online", "co": "Goodwill", "title": "Retail Team Member", "addr": "7201 Rufe Snow Dr", "city": "Watauga, TX 76148", "phone": "817-514-2615", "res": "filed", "src": "seed"}, {"id": "seed14", "date": "2026-12-27", "act": "Applied online", "co": "AutoZone", "title": "Retail Sales Associate", "addr": "workintexas.com (job 17087762)", "city": "Fort Worth, TX", "res": "filed", "src": "seed"}, {"id": "seed15", "date": "2026-12-27", "act": "Applied online", "co": "Nordstrom Rack", "title": "Customer Service", "addr": "1445 E Southlake Blvd", "city": "Southlake, TX 76092", "phone": "817-601-3480", "res": "filed", "src": "seed"}, {"id": "seed16", "date": "2026-12-27", "act": "Applied online", "co": "Randstad", "title": "General Warehouse", "addr": "workintexas.com (job 17113830)", "city": "Fort Worth, TX", "phone": "817-306-4530", "res": "filed", "src": "seed"}, {"id": "seed17", "date": "2026-12-27", "act": "Applied online", "co": "Digital Room", "title": "Warehouse Production", "addr": "workintexas.com", "city": "Arlington, TX", "res": "filed", "src": "seed"}, {"id": "seed18", "date": "2026-12-27", "act": "Applied online", "co": "Meyer Distributing", "title": "Warehouse Worker", "addr": "2257 Commerce Dr", "city": "Arlington, TX 76011", "phone": "800-639-3787", "res": "filed", "src": "seed"}, {"id": "seed19", "date": "2026-12-27", "act": "Applied online", "co": "Walmart #1455", "title": "Entertainment Associate", "addr": "8401 Anderson Blvd", "city": "Fort Worth, TX 76120", "phone": "817-276-9021", "res": "filed", "src": "seed"}];
let S=load();
if(!S.seed1){S.log=U.mergeSeed(S.log,SEED_LOG);S.seed1=1;save(true)}
function fresh(){return{v:1,tasks:{},pay:{},earn:{},log:[],readLocal:{},jobs:SEED_JOBS.map(([n,s],i)=>({id:'s'+i,name:n,key:U.keyOf(n),status:s,updated:0})),mails:{},seen:{},cfg:{bkFolder:null,cid:'936932502757-ge9nvaifu671i2cb7v46mec3lc65sldh.apps.googleusercontent.com',wba:619,max:16094,firstPay:'2026-12-27',email:''},tok:null,lastCheck:0,driveId:'',gig:{id:'',mod:'',weeks:{},at:0,err:''}}}
function load(){try{const d=JSON.parse(localStorage.getItem(KEY)||'null');if(d&&d.v===1){if(d.cfg&&+d.cfg.wba===605)d.cfg.wba=619; /* TWC letter Dec 21: $619 */const f=fresh();return{...f,...d,cfg:{...f.cfg,...(d.cfg||{})},gig:{...f.gig,...(d.gig||{})}}}}catch(e){}return fresh()}
function save(quiet){if(!quiet)S.dirty=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast('Phone storage is full. Make a backup.')}}

/* ---------- ui helpers ---------- */
let tab='home',err=null,busy=false,mailShow=10,logWk=0,doneOpen=false,payShow=4;
function toast(t){const e=$('toast');e.textContent=t;e.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>e.style.display='none',2600)}
function sheet(html){$('sheet').innerHTML=html;$('sheetBg').classList.add('open');const f=$('sheet').querySelector('input,select,button');f&&f.focus()}
function closeSheet(){$('sheetBg').classList.remove('open')}
$('sheetBg').addEventListener('click',e=>{if(e.target.id==='sheetBg')closeSheet()});
addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet()});
addEventListener('popstate',()=>{if(!$('mv').classList.contains('hid'))closeMail();else if($('sheetBg').classList.contains('open'))closeSheet()});
/* Opens the Gmail app on Android (falls back to Gmail on the web) */
const mailLink=m=>{if(!m||!m.thread)return '';const web='https://mail.google.com/mail/u/0/#all/'+encodeURIComponent(m.thread);return /Android/i.test(navigator.userAgent)?'intent://mail.google.com/mail/u/0/#Intent;scheme=https;package=com.google.android.gm;S.browser_fallback_url='+encodeURIComponent(web)+';end':web};
function tip(t){sheet(`<p style="margin:0 0 14px;font-size:15px;line-height:1.5">${t}</p><button class="btn" style="width:100%" id="tipOk">OK</button>`);$('tipOk').onclick=closeSheet}
function confirmDelete(name,yes){
 sheet(`<h2>Delete ${esc(name)}?</h2><label class="field"><span>Type DELETE</span><input class="inp" id="delTxt" autocomplete="off" autocapitalize="characters" spellcheck="false"></label><div class="btns"><button class="btn ghost" id="delNo">Cancel</button><button class="btn red" id="delYes">Delete</button></div>`);
 $('delNo').onclick=closeSheet;$('delYes').onclick=()=>{if($('delTxt').value.trim()!=='DELETE'){toast('Type DELETE');return}closeSheet();yes()};
}
const ago=ts=>{if(!ts)return 'Not checked yet';const s=(Date.now()-ts)/1000;if(s<60)return 'Checked just now';if(s<3600)return 'Checked '+Math.floor(s/60)+' min ago';if(s<86400)return 'Checked '+Math.floor(s/3600)+' h ago';return 'Checked '+short(new Date(ts))};

/* ---------- computed ---------- */
const today=()=>U.dayOnly(new Date());
const wkKey=d=>U.ymd(U.weekStart(d||new Date()));
const gigOf=w=>(S.gig.weeks[w]||{}).total||0;
const earnedOf=w=>Math.round((gigOf(w)+(S.earn[w]||0))*100)/100;
function weekLog(off){const ws=U.weekStart(new Date());ws.setDate(ws.getDate()+7*(off||0));const we=new Date(ws);we.setDate(we.getDate()+6);return S.log.filter(l=>{const d=U.parseDay(l.date);return d>=ws&&d<=we})}
const segs=n=>Array.from({length:5},(_,i)=>`<i class="${i<n?'on':''}"></i>`).join('');
const isUnread=m=>m.unread&&!S.readLocal[m.id];
const jobMails=()=>mailsSorted().filter(m=>m.kind!=='other');
/* A payment request is done when you tick it, or when TWC's payment email arrives that week */
function payAuto(p){const d=U.parseDay(p),e=new Date(d);e.setDate(e.getDate()+7);return Object.values(S.mails).some(m=>U.isPayMail(m)&&m.ts>=d.getTime()&&m.ts<e.getTime())}
function payDone(p){return p in S.pay?!!S.pay[p]:payAuto(p)}
function jobResult(l){const k=U.keyOf(l.co);const j=k&&S.jobs.find(j=>(j.key||U.keyOf(j.name))===k);return j?j.status:'applied'}
/* TWC's results: Hired (start date), Not hiring, Application filed, Other */
const RES={filed:'Applied',hired:'Hired',nothiring:'Not hiring',other:'Other'};
function resultOf(l){if(l.res)return l.res;return ({applied:'filed',hired:'hired',rejection:'nothiring',interview:'other',offer:'other'})[jobResult(l)]||'filed'}
function resultTxt(l){const r=resultOf(l);if(r==='other')return l.resNote||STATUS[jobResult(l)]||'Other';if(r==='hired'&&l.start)return 'Hired · starts '+short(U.parseDay(l.start));return RES[r]}
const resCls=l=>{const r=resultOf(l);return r==='hired'?'hired':r==='nothiring'?'rejection':r==='other'?(jobResult(l)==='offer'?'offer':'interview'):'applied'};
const ACTS=['Applied online','Applied in person','Submitted résumé','Interviewed','Job fair','Searched WorkInTexas','Workforce Solutions visit','Other'];
const actOf=l=>l.act||(howOf(l)==='In person'?'Applied in person':'Applied online');
const howOf=l=>l.how||((l.what||'').replace(/^Applied\s*/i,'').replace(/^./,c=>c.toUpperCase()))||'Online';
function pays(){return U.payDates(S.cfg.firstPay||'2026-12-27',13)}
function nextPay(){return pays().map(U.parseDay).find(d=>U.daysBetween(today(),d)>=0&&!payDone(U.ymd(d)))}
function mailsSorted(){return Object.values(S.mails).sort((a,b)=>b.ts-a.ts)}
function taskDone(t){return S.tasks[t[0]]??t[2]}

/* ---------- render ---------- */
function renderHeader(){
 const home=tab==='home';
 $('hdrHome').classList.toggle('hid',!home);
 $('title').innerHTML=home?'Unemployed<br>&amp; Dangerous':({email:'Email',jobs:'Jobs',log:'Log'})[tab];
 $('title').style.fontSize=home?'21px':'26px';
 const np=nextPay();
 if(np){const n=U.daysBetween(today(),np);$('payNext').textContent=np.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});$('payWhen').textContent=n===0?'Today!':'in '+n+' day'+(n>1?'s':'')}
 else{$('payNext').textContent='All done';$('payWhen').textContent=''}
 const c=weekLog().length;$('srchCount').textContent=c+' / 5';$('srchSeg').innerHTML=segs(c);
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
 $('smLim').textContent=money(Math.round(lim))+' limit';$('smLim').classList.toggle('low',low);
 const N=34,n=lim?Math.min(N,Math.round(earned/lim*N)):0;
 $('smDash').innerHTML=Array.from({length:N},(_,i)=>`<i class="${i<n?'on':''}"></i>`).join('');$('smDash').classList.toggle('low',low);
 $('smDash').setAttribute('aria-label',Math.round(lim?earned/lim*100:0)+'% of the limit used');
 /* bars are measured against the limit line: a bar touching it = that day alone hit the limit */
 const days=(gw&&gw.days)||[0,0,0,0,0,0,0],td=new Date().getDay(),H=110;
 $('smDays').innerHTML=days.map((v,i)=>{const h=v>0?Math.max(3,Math.round(H*Math.min(v/(lim||1),1))):3,amt='$'+Math.round(v),inside=v>0&&h>=30;
  return `<div><div class="col">${inside?'':`<i class="${v>0?'v':''} ${i>td?'f':''}">${amt}</i>`}<b class="${v>0?'v':''}" style="height:${h}px">${inside?`<em>${amt}</em>`:''}</b></div><span class="${i===td?'today':''}">${'SMTWTFS'[i]}</span></div>`}).join('');
 $('smFrom').textContent=S.gig.id?'From Gig Driver Assist · '+(S.gig.mod?new Date(S.gig.mod).toLocaleString('en-US',{weekday:'short',hour:'numeric',minute:'2-digit'}):'not read yet'):(S.gig.err||'Connect Google to pull pay from Gig Driver Assist.');
 const ms=jobMails().slice(0,3);
 $('homeMail').innerHTML=ms.length?ms.map(mailRow).join('')+'<button class="more" id="allMail">All emails ›</button>':`<div class="empty">${S.tok?'No job emails yet.':'Connect Gmail in Settings.'}</div>`;
 const chk=t=>{const d=taskDone(t);return `<label class="chk ${d?'done':''}"><input type="checkbox" data-task="${t[0]}" ${d?'checked':''}><span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(t[1])}</span></label>`};
 const open=TASKS.filter(t=>!taskDone(t)),done=TASKS.filter(taskDone);
 $('tasks').innerHTML=open.length?open.map(chk).join(''):'<div class="empty">All done.</div>';
 $('tasksDone').innerHTML=done.length?`<button class="done-tg" id="doneTg" aria-expanded="${doneOpen}"><span>Done (${done.length})</span><span>${doneOpen?'▴':'▾'}</span></button>${doneOpen?done.map(chk).join(''):''}`:'';
}
function mailRow(m){const u=isUnread(m);return `<button class="mrow ${u?'unread':''}" data-mail="${esc(m.id)}">${icon(m.kind)}<div class="t"><div class="l1"><span class="nm">${esc(m.from||m.fromAddr)}</span><span class="dt">${u?'<span class="dot" aria-label="New"></span>':''}${esc(dayLbl(m.ts))}</span></div><div class="sj">${esc(m.subject||'(no subject)')}</div></div></button>`}
const dayLbl=ts=>{const d=new Date(ts);return U.daysBetween(d,new Date())===0?'Today':short(d)};
function renderEmail(){
 const all=jobMails(),list=all.slice(0,mailShow);
 $('mailList').innerHTML=list.length?list.map(mailRow).join('')+(all.length>mailShow?`<button class="more" id="mailMore">View ${Math.min(10,all.length-mailShow)} more</button>`:''):`<div class="empty">${S.tok?'No job emails yet.':'Connect Gmail in Settings.'}</div>`;
}
function renderJobs(){
 const order={offer:0,interview:1,applied:2,hired:3,rejection:4};
 const js=S.jobs.slice().sort((a,b)=>(order[a.status]-order[b.status])||((b.updated||0)-(a.updated||0)));
 $('cApplied').textContent=S.jobs.length;$('cInt').textContent=S.jobs.filter(j=>j.status==='interview').length;$('cRej').textContent=S.jobs.filter(j=>j.status==='rejection').length;
 const kc={applied:'applied',interview:'interview',offer:'offer',rejection:'rejection',hired:'offer'};
 $('jobList').innerHTML=js.length?js.map(j=>`<button class="row" data-job="${esc(j.id)}" style="width:100%;border-left:0;border-right:0;border-bottom:0;background:none;text-align:left;padding:11px 0;color:inherit"><div class="t"><b style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(j.name)}</b>${j.updated?`<span class="mute">${esc(short(new Date(j.updated)))}</span>`:''}</div><span class="res ${kc[j.status]==='offer'?'offer':j.status}">${STATUS[j.status]}</span></button>`).join(''):'<div class="empty">No jobs yet.</div>';
}
function renderLog(){
 const wl=weekLog(logWk),ws=U.weekStart(new Date());ws.setDate(ws.getDate()+7*logWk);const we=new Date(ws);we.setDate(we.getDate()+6);
 $('wkLbl').textContent=short(ws)+' – '+(ws.getMonth()===we.getMonth()?we.getDate():short(we));$('wkNext').disabled=logWk>=0;
 $('logCount').innerHTML=wl.length+' <small>/ 5</small>';$('logSeg').innerHTML=segs(wl.length);
 const ls=wl.slice().sort((a,b)=>a.date.localeCompare(b.date));
 $('logList').innerHTML=ls.length?ls.map(l=>{const d=U.parseDay(l.date);return `<button class="lrow" data-log="${esc(l.id)}"><div class="d"><small>${d.toLocaleDateString('en-US',{weekday:'short'}).toUpperCase()}</small><b class="disp">${d.getDate()}</b></div><div class="t"><b>${esc(l.co)}</b><span>${esc([l.title,actOf(l).replace(/^Applied /,'').replace(/^./,c=>c.toUpperCase())].filter(Boolean).join(' · '))}</span></div><span class="res ${resCls(l)}">${esc(resultTxt(l))}</span></button>`}).join(''):'<div class="empty">No job searches this week.</div>';
 const pl=pays(),p0=Math.max(0,pl.findIndex(p=>U.daysBetween(today(),U.parseDay(p))>=-6)),pv=pl.slice(p0,p0+payShow);
 $('payList').innerHTML=pv.map(p=>{const d=U.parseDay(p),n=U.daysBetween(today(),d),done=payDone(p);return `<label class="prow"><input type="checkbox" data-pay="${p}" ${done?'checked':''}><span>${esc(nice(d))}</span><em class="${done?'ok':n===0?'now':n>0&&n<=7?'now':''}">${done?'Done':n===0?'Today':n>0?'in '+n+' days':'Missed?'}</em></label>`}).join('')+(p0+payShow<pl.length?`<button class="more" id="payMore">View ${Math.min(10,pl.length-p0-payShow)} more</button>`:'');
 const b0=U.benefit(S.cfg.wba,0);$('clWba').textContent=money(+S.cfg.wba);$('clLim').textContent=money(b0.free);$('clMax').textContent=money(+S.cfg.max||16094);
 const weeks=[...new Set([...Object.keys(S.earn),...Object.keys(S.gig.weeks),wkKey()])].sort().reverse().slice(0,26);
 $('earnList').innerHTML='<div class="erow h"><span></span><b>Earned</b><b>Check</b></div>'+weeks.map(w=>{const e=earnedOf(w),b=U.benefit(S.cfg.wba,e),d=U.parseDay(w),we=new Date(d);we.setDate(we.getDate()+6);return `<div class="erow"><span>${esc(short(d)+' – '+(d.getMonth()===we.getMonth()?we.getDate():short(we)))}</span><b style="color:${e>0?'var(--int)':'var(--mute)'}">${money(Math.round(e))}</b><b style="color:${b.over?'var(--err)':'var(--ok)'}">${money(Math.round(b.pay))}</b></div>`}).join('');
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
 else if(t.dataset.pay){S.pay[t.dataset.pay]=t.checked;save();render()} /* your tap overrides the email */
});
document.addEventListener('click',e=>{
 const m=e.target.closest('[data-mail]');if(m){openMail(S.mails[m.dataset.mail]);return}
 if(e.target.closest('#allMail')){tab='email';render();scrollTo(0,0);return}
 if(e.target.closest('#mailMore')){mailShow+=10;renderEmail();return}
 if(e.target.closest('#payMore')){payShow+=10;renderLog();return}
 if(e.target.closest('#doneTg')){doneOpen=!doneOpen;renderHome();return}
});
$('srchCard').addEventListener('click',()=>{tab='log';logWk=0;render();scrollTo(0,0)});
$('wkPrev').addEventListener('click',()=>{logWk--;renderLog()});$('wkNext').addEventListener('click',()=>{if(logWk<0){logWk++;renderLog()}});
$('tipSide').addEventListener('click',()=>{const b=U.benefit(S.cfg.wba,0);tip(`TWC lets you earn up to ${money(b.free)} a week (25% of your ${money(+S.cfg.wba)} benefit) and still get the full check. Above ${money(b.cap)} the check is $0. Weeks run Sunday to Saturday. A bar that reaches the dotted line means that day alone hit the limit. Pay comes from Gig Driver Assist's backup on Google Drive.`)});
$('tipLog').addEventListener('click',()=>tip('TWC wants 5 job searches a week (Sunday to Saturday), starting Dec 20. Application emails add themselves here. TWC can ask for this log up to 2 years after your claim started: tap the printer icon to get the week in TWC’s form and print or save it as PDF.'));
$('tipPay').addEventListener('click',()=>tip('Every other Sunday. Online any time at <b>ui.texasworkforce.org</b> → Payment Request (after 6 p.m. counts as next business day). Or Tele-Serv <a href="tel:18005588321"><b>800-558-8321</b></a>, 7 a.m.–6 p.m., press 1, then 1. Missed Sunday? Do it Wed–Fri that week. Have ready: PIN, gross pay and hours for each week, and job searches per week. Each one checks itself when TWC’s payment email arrives; tap to change it.'));
$('tipClaim').addEventListener('click',()=>tip('From your TWC letter mailed Dec 21. TWC holds your first payable week (waiting week) and pays it later, after you’ve been paid 2 weeks and then get a full-time job or use up your benefits. Benefits are taxable: you get a 1099-G in January. You can have 10% withheld in UBS or Tele-Serv. After week 8, you must accept jobs paying 75% of your old pay. Report every job and gross pay; going back full-time ends the claim.'));
$('logPrint').addEventListener('click',printWeek);
$('tipEarn').addEventListener('click',()=>{const b=U.benefit(S.cfg.wba,0);tip(`Earned is your gig pay that week. Check is what TWC should pay for it. Up to ${money(b.free)} earned keeps the full ${money(+S.cfg.wba)}. Change your weekly amount in Settings.`)});
$('logList').addEventListener('click',e=>{const b=e.target.closest('[data-log]');if(b)logSheet(S.log.find(l=>l.id===b.dataset.log))});
$('logAdd').addEventListener('click',()=>logSheet(null));
$('claudeBtn').addEventListener('click',async()=>{
 const n=weekLog().length;
 const txt=`Find me ${Math.max(1,5-n)} job${5-n===1?'':'s'} to apply to this week near Fort Worth 76118 that fit my résumé (on my feet: retail, warehouse, grocery, delivery). Apply to the ones you can and tell me which ones need me. I've logged ${n} of 5 job searches this week.`;
 let ok=false;try{await navigator.clipboard.writeText(txt);ok=true}catch(x){}
 toast(ok?'Copied. Paste it in the chat and send.':'Opening the chat');
 setTimeout(()=>{location.href=CHAT},ok?700:0);
});
function saveEarn(){const v=parseFloat($('earnHome').value);if(isNaN(v)||v<0){delete S.earn[wkKey()]}else S.earn[wkKey()]=Math.round(v*100)/100;save();render();toast('Saved')}
function logSheet(l){
 const isNew=!l;l=l||{id:'l'+Date.now(),date:U.ymd(new Date()),co:'',title:'',act:'Applied online',src:'me'};
 const r=resultOf(l),f=(id,ph,v,t)=>`<input class="inp" id="${id}" placeholder="${ph}" aria-label="${ph}" value="${esc(v||'')}" autocomplete="off" ${t?`type="${t}"`:''}>`;
 const more=l.addr||l.city||l.phone||l.person||l.cmail;
 sheet(`<div class="g2">${f('ldt','Date',l.date,'date')}<select class="inp" id="lact" aria-label="Work search activity">${ACTS.map(a=>`<option ${a===actOf(l)?'selected':''}>${a}</option>`).join('')}</select></div>
 <div class="g2">${f('lco','Employer',l.co)}${f('lti','Type of job',l.title)}</div>
 <div class="g2"><select class="inp" id="lres" aria-label="Result">${Object.entries(RES).map(([k,v])=>`<option value="${k}" ${k===r?'selected':''}>${v==='Applied'?'Application filed':v}</option>`).join('')}</select><span id="lresx">${r==='hired'?f('lst','Start date',l.start,'date'):r==='other'?f('lrn','What happened',l.resNote||STATUS[jobResult(l)]):''}</span></div>
 <details ${more?'open':''} style="margin-top:8px"><summary class="mute" style="min-height:36px;display:flex;align-items:center;font-weight:700">Address, phone, contact</summary>
  ${f('lad','Street or website',l.addr)}<div class="g2">${f('lci','City, State, Zip',l.city)}${f('lph','Phone',l.phone,'tel')}</div><div class="g2">${f('lpe','Person contacted',l.person)}${f('lem','Their email',l.cmail,'email')}</div></details>
 <div style="display:flex;gap:8px;margin-top:12px">${isNew?'':'<button class="btn ghost" id="ldel" style="flex:1;color:var(--err)">Delete</button>'}<button class="btn" id="lsave" style="flex:2">Save</button></div>`);
 $('lres').onchange=()=>{const v=$('lres').value;$('lresx').innerHTML=v==='hired'?f('lst','Start date','','date'):v==='other'?f('lrn','What happened',''):''};
 const val=id=>$(id)?$(id).value.trim():'';
 $('lsave').onclick=()=>{const co=val('lco');if(!co){toast('Type the employer');return}
  const x=isNew?{...l}:S.log.find(y=>y.id===l.id),rv=$('lres').value,auto=({applied:'filed',hired:'hired',rejection:'nothiring',interview:'other',offer:'other'})[jobResult(l)]||'filed';
  Object.assign(x,{date:val('ldt')||l.date,act:$('lact').value,co,title:val('lti'),addr:val('lad'),city:val('lci'),phone:val('lph'),person:val('lpe'),cmail:val('lem'),start:val('lst'),resNote:val('lrn')});
  if(rv!==auto||val('lrn')||val('lst'))x.res=rv;else delete x.res;
  if(isNew)S.log.push(x);save();closeSheet();render();toast('Saved')};
 if(!isNew)$('ldel').onclick=()=>confirmDelete(l.co,()=>{S.log=S.log.filter(y=>y.id!==l.id);save();render();toast('Deleted')});
}
/* The week in TWC's Work Search Activity Log format, ready to print or save as PDF if TWC asks for it */
function printWeek(){
 const ws=U.weekStart(new Date());ws.setDate(ws.getDate()+7*logWk);const we=new Date(ws);we.setDate(we.getDate()+6);
 const ls=weekLog(logWk).slice().sort((a,b)=>a.date.localeCompare(b.date)),ck=(on,t)=>`${on?'☒':'☐'} ${t}`;
 const rows=ls.map(l=>{const r=resultOf(l);return `<tr><td><b>Date:</b> ${esc(nice(U.parseDay(l.date)))}<br><b>Activity:</b> ${esc(actOf(l))}<br><b>Type of job:</b> ${esc(l.title||'')}</td>
  <td><b>Name:</b> ${esc(l.co)}<br><b>Address:</b> ${esc(l.addr||'')}<br><b>City, State, Zip:</b> ${esc(l.city||'')}<br><b>Phone:</b> ${esc(l.phone||'')}</td>
  <td><b>Person contacted:</b> ${esc(l.person||'')}<br>${ck(false,'By mail')}<br>${ck(!!l.cmail||l.src==='email',' E-mail: '+esc(l.cmail||''))}<br>${ck(false,'Fax')}</td>
  <td>${ck(r==='hired','Hired')} &nbsp; ${ck(r==='nothiring','Not hiring')}<br>Start date: ${l.start?esc(nice(U.parseDay(l.start))):''}<br>${ck(r==='filed','Application filed')}<br>${ck(r==='other','Other: '+(r==='other'?esc(resultTxt(l)):''))}</td></tr>`}).join('');
 const html=`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>TWC Work Search Log ${esc(U.ymd(ws))}</title><style>body{font:12px/1.4 Arial,sans-serif;margin:16px;color:#000}h1{font-size:16px;text-align:center;margin:0 0 10px}.top{display:flex;flex-wrap:wrap;gap:6px 24px;margin-bottom:10px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #000;padding:6px;vertical-align:top;text-align:left}th{background:#eee}button{font-size:16px;padding:10px 16px;margin:0 0 12px}@media print{button{display:none}}</style></head><body>
 <button onclick="print()">Print / Save as PDF</button><h1>The Texas Workforce Commission Work Search Activity Log</h1>
 <div class="top"><span><b>Name:</b> Carlos F Martinez Leleux</span><span><b>Week of:</b> ${esc(nice(ws))} to ${esc(nice(we))}</span><span><b>Number of required searches:</b> 5</span><span><b>Done:</b> ${ls.length}</span></div>
 <table><tr><th>Date, Description of Work Search</th><th>Name, Location and Telephone Number of Employer</th><th>Contact Information</th><th>Results</th></tr>${rows||'<tr><td colspan="4">No job searches this week.</td></tr>'}</table>
 <p style="font-size:11px">Keep for your records. Submit to TWC only if asked, at twc.texas.gov/uidocs.</p></body></html>`;
 const w=window.open('','_blank');if(!w){toast('Allow pop-ups to open the log');return}w.document.write(html);w.document.close();
}
$('jobList').addEventListener('click',e=>{const b=e.target.closest('[data-job]');if(b)jobSheet(S.jobs.find(j=>j.id===b.dataset.job))});
$('addJob').addEventListener('click',()=>jobSheet(null));
$('setBtn').addEventListener('click',settingsSheet);

function jobSheet(j){
 const isNew=!j;j=j||{id:'j'+Date.now(),name:'',status:'applied'};
 const m=j.mailId&&S.mails[j.mailId];
 sheet(`<h2>${isNew?'Add job':esc(j.name)}</h2>
 <label class="field"><span>Company and role</span><input class="inp" id="jn" value="${esc(j.name)}" autocomplete="off"></label>
 <label class="field"><span>Status</span><select class="inp" id="js">${Object.entries(STATUS).map(([k,v])=>`<option value="${k}" ${k===j.status?'selected':''}>${v}</option>`).join('')}</select></label>
  <div style="display:flex;gap:8px;margin-top:12px">${isNew?'':'<button class="btn ghost" id="jdel" style="flex:1;color:var(--err)">Delete</button>'}${m?'<button class="btn ghost" id="jmail" style="flex:1">Email</button>':''}<button class="btn" id="jsave" style="flex:2">Save</button></div>`);
 if(m)$('jmail').onclick=()=>{closeSheet();openMail(m)};
 $('jsave').onclick=()=>{const n=$('jn').value.trim();if(!n){toast('Type the company');return}
  const st=$('js').value;
  if(isNew){S.jobs.push({id:j.id,name:n,key:U.keyOf(n),status:st,updated:Date.now(),manual:true,manualAt:Date.now()})}
  else{const x=S.jobs.find(y=>y.id===j.id);if(x.status!==st){x.manual=true;x.manualAt=Date.now()}x.name=n;x.key=U.keyOf(n);x.status=st}
  save();closeSheet();render()};
 if(!isNew)$('jdel').onclick=()=>confirmDelete(j.name,()=>{S.jobs=S.jobs.filter(y=>y.id!==j.id);save();render();toast('Deleted')});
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
 busy=true;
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
  /* unread state, straight from Gmail every check */
  try{const u=await gfetch('https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=100&q='+encodeURIComponent(QUERY+' is:unread'));const set=new Set(((await u.json()).messages||[]).map(m=>m.id));Object.values(S.mails).forEach(m=>{m.unread=set.has(m.id)})}catch(x){if(x.code!=='busy')throw x}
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

/* ---------- open an email inside the app ---------- */
function b64(s){const bin=atob(String(s||'').replace(/-/g,'+').replace(/_/g,'/'));const u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return new TextDecoder('utf-8').decode(u)}
function findPart(p,type){if(!p)return null;if(p.mimeType===type&&p.body&&p.body.data)return p;for(const c of p.parts||[]){const f=findPart(c,type);if(f)return f}return null}
const safeUrl=u=>/^https?:\/\//i.test(u||'')?u:'';
/* Build plain text + links only: no scripts, images, styles or trackers from the email ever run */
function htmlInto(html,box){
 const doc=new DOMParser().parseFromString(html,'text/html');doc.querySelectorAll('script,style,head,title,img,svg,iframe,object').forEach(x=>x.remove());
 const BLOCK=/^(P|DIV|BR|TR|LI|H[1-6]|TABLE|UL|OL|SECTION|ARTICLE|HEADER|FOOTER|BLOCKQUOTE|HR)$/;let out=[];
 const walk=n=>{for(const c of n.childNodes){if(c.nodeType===3){out.push(document.createTextNode(c.nodeValue.replace(/\s+/g,' ')))}
  else if(c.nodeType===1){if(c.tagName==='A'&&safeUrl(c.getAttribute('href'))){const a=document.createElement('a');a.href=c.getAttribute('href');a.target='_blank';a.rel='noopener noreferrer';a.textContent=(c.textContent||'').replace(/\s+/g,' ').trim()||'Link';out.push(a)}
   else{const b=BLOCK.test(c.tagName);if(b)out.push(document.createTextNode('\n'));walk(c);if(b)out.push(document.createTextNode('\n'))}}}};
 walk(doc.body||doc);
 box.textContent='';out.forEach(x=>box.appendChild(x));
 box.innerHTML=box.innerHTML.replace(/(\s*\n\s*){3,}/g,'\n\n').replace(/^\s+/,'');
}
function textInto(t,box){box.textContent='';String(t).replace(/\r/g,'').split(/(https?:\/\/[^\s<>"]+)/).forEach((x,i)=>{if(i%2){const a=document.createElement('a');a.href=x;a.target='_blank';a.rel='noopener noreferrer';a.textContent=x.length>60?x.slice(0,57)+'…':x;box.appendChild(a)}else box.appendChild(document.createTextNode(x))})}
async function openMail(m){
 if(!m)return;S.readLocal[m.id]=true;save(true);
 const v=$('mv');
 v.innerHTML=`<div class="top"><button class="icon-btn" id="mvBack" aria-label="Back"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M15 5l-7 7 7 7"/></svg></button><span style="color:#9fbaff">${icon(m.kind)}</span>${mailLink(m)?`<a href="${esc(mailLink(m))}" target="_blank" rel="noopener">Open in Gmail</a>`:''}</div>
 <div style="padding:16px 18px 0"><h2>${esc(m.subject||'(no subject)')}</h2><div class="meta"><b>${esc(m.from||m.fromAddr)}</b><span class="mute">${esc(new Date(m.ts).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}))}</span></div></div>
 <div class="body" id="mvBody"><span class="mute">Loading…</span></div>`;
 v.classList.remove('hid');document.body.style.overflow='hidden';history.pushState({mv:1},'');
 $('mvBack').onclick=()=>history.back();
 const box=$('mvBody');
 try{
  if(!tokOk())throw {code:'expired'};
  const j=await (await gfetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${m.id}?format=full`)).json();
  if($('mvBody')!==box)return;
  const h=findPart(j.payload,'text/html'),t=findPart(j.payload,'text/plain');
  if(h)htmlInto(b64(h.body.data),box);else if(t)textInto(b64(t.body.data),box);else textInto(m.snippet||'',box);
 }catch(x){if($('mvBody')===box){textInto(m.snippet||'',box);const e=document.createElement('div');e.className='mute';e.style.marginTop='12px';e.textContent='Couldn’t load the full email: '+errFor(x).msg;box.appendChild(e)}}
 render();
}
function closeMail(){$('mv').classList.add('hid');$('mv').innerHTML='';document.body.style.overflow=''}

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
setInterval(()=>{if(document.visibilityState==='visible')renderHeader()},60000);
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
