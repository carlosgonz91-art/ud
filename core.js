/* Unemployed & Dangerous: pure logic (no DOM), shared by the app and tests */
(function(root){
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parseDay=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const dayOnly=d=>{const x=new Date(d);x.setHours(0,0,0,0);return x};
const weekStart=d=>{const x=dayOnly(d);x.setDate(x.getDate()-x.getDay());return x}; /* Sunday */
const daysBetween=(a,b)=>Math.round((dayOnly(b)-dayOnly(a))/864e5);

/* Payment request days: every 14 days from the first one */
function payDates(first,count){const out=[];const d=parseDay(first);for(let i=0;i<count;i++){const x=new Date(d);x.setDate(d.getDate()+14*i);out.push(ymd(x))}return out}

/* Texas: earn up to 25% of the weekly benefit before the check drops; over 125% pays nothing */
function benefit(wba,earned){
 wba=+wba||0;earned=Math.max(0,+earned||0);
 const free=Math.round(wba*25)/100, cap=wba+free;
 const pay=earned>cap?0:Math.max(0,Math.min(wba,cap-earned));
 return {free,cap,pay:Math.round(pay*100)/100,left:Math.round((free-earned)*100)/100,over:earned>free,zero:earned>cap};
}

/* Sort an email into a kind. Only clear phrases count; anything else is "other". */
const RULES=[
 ['rejection',/\bnot (been )?selected\b|no longer (under )?consideration|not moving forward|moved? forward with other|other candidates|position has been filled|decided to pursue|unfortunately,? we|regret to inform/i],
 ['offer',/\b(job|conditional|employment) offer\b|offer letter|we('|’)re pleased to offer|congratulations[^.]{0,40}(offer|hired|position)|you('|’)ve been hired|welcome aboard/i],
 ['interview',/\binterview\b|schedule (a|your) (call|time|chat)|phone screen|meet with (the|our) (hiring|team)/i],
 ['twc',/texas workforce|\btwc\b|unemployment benefit|workintexas|twc\.state\.tx\.us|twc\.texas\.gov/i],
 ['applied',/thank(s| you) for (applying|your application)|application (was )?(received|submitted)|we('|’)ve received your application|received your application|your application (to|for)/i]
];
function classify(m){
 const from=(m.from||'')+' '+(m.fromAddr||'');
 if(/twc\.state\.tx\.us|twc\.texas\.gov|geosolinc|workintexas/i.test(from))return 'twc';
 const txt=(m.subject||'')+' \n '+(m.snippet||'');
 for(const [k,re] of RULES) if(re.test(txt)) return k;
 return 'other';
}
/* "Thank you for your interest" alone is ambiguous: it's a rejection only with a "but/unfortunately" cue */
function refine(kind,m){
 if(kind==='other'&&/thank you for your interest/i.test((m.subject||'')+' '+(m.snippet||''))&&/\b(however|unfortunately|other candidates|not)\b/i.test(m.snippet||''))return 'rejection';
 return kind;
}

/* Company name from a sender like "Lowe's Careers <no-reply@lowes.com>" or "Costco Wholesale" */
function companyOf(m){
 let n=(m.from||'').replace(/"/g,'').trim();
 n=n.replace(/\b(careers?|recruiting|talent( acquisition)?|hiring( team)?|jobs?|hr|no-?reply|notifications?|team)\b/gi,'').replace(/[-|@,]+$/,'').replace(/\s{2,}/g,' ').trim();
 if(!n||/^(do not reply|noreply)$/i.test(n)){const d=(m.fromAddr||'').split('@')[1]||'';n=d.split('.').slice(-2,-1)[0]||'';n=n.charAt(0).toUpperCase()+n.slice(1)}
 return n.replace(/^(workday|icims|paradox|myworkday)$/i,'')||n;
}
const norm=s=>String(s||'').toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim();
/* The word that names a company: "Sam's Club (27 jobs)" -> "sams" */
function keyOf(name){const w=norm(name).split(' ').filter(x=>x&&!/^(the|a|an|club|wholesale|inc|llc|co|corp|store|stores)$/.test(x));return w[0]||''}
function matchesJob(job,m){
 const k=job.key||keyOf(job.name);if(!k||k.length<3)return false;
 const hay=norm((m.from||'')+' '+(m.fromAddr||'').replace(/[@.]/g,' ')+' '+(m.subject||''));
 return (' '+hay+' ').includes(' '+k+' ')||hay.includes(k);
}
/* Job title from "Thank you for applying for General Merchandise Team Member at Target" */
function titleOf(m){
 const txt=(m.subject||'')+'. '+(m.snippet||'');
 const r=txt.match(/(?:applying|application|applied)\s+(?:for|to)\s+(?:the\s+)?(?:position\s+of\s+)?["“']?([A-Za-z0-9][^"”\n.!?,;:()]{2,60}?)["”']?(?:\s+(?:position|role|job|opening)\b|(?=\s+at\b|\s+with\b|\s+in\b|\s*[.!?,;:(]|\s*$))/i);
 if(!r)return '';
 const t=r[1].trim(),co=keyOf(companyOf(m));
 if(co&&norm(t).split(' ')[0]===co)return '';            /* "applying to Costco" is the company, not a title */
 if(/^(our|your|this|a|an|the|us|you|jobs?|positions?|roles?)$/i.test(t))return '';
 return t;
}
/* A TWC email confirming a payment request */
/* Employer website for the log (TWC accepts an Internet address): skip job-site senders */
function siteOf(m){const d=((m.fromAddr||'').split('@')[1]||'').toLowerCase().replace(/^(mail|email|e|careers?|jobs|hr|recruiting|talent|notifications?|em|mg)\./,'');
 if(!d||/(myworkday|workday|icims|paradox|taleo|successfactors|greenhouse|lever|smartrecruiters|jobvite|ultipro|ukg|adp|indeed|linkedin|ziprecruiter|gmail|outlook|yahoo)\./.test(d))return '';return d}
const isPayMail=m=>m.kind==='twc'&&/payment request|request(ed)?\s+(for\s+)?(benefit\s+)?payment|benefit payment|payment (has been|was) (issued|processed|received)/i.test((m.subject||'')+' '+(m.snippet||''));
const RANK={applied:1,interview:2,offer:3,rejection:3,hired:4};

/* Apply new emails to jobs and the search log. Returns {jobs,log,changes} (new arrays). */
function applyEmails(jobs,log,mails){
 jobs=jobs.map(j=>({...j}));log=log.slice();const changes=[];
 const sorted=mails.slice().sort((a,b)=>a.ts-b.ts);
 for(const m of sorted){
  const k=m.kind;
  if(!['applied','interview','offer','rejection'].includes(k))continue;
  let job=jobs.find(j=>matchesJob(j,m));
  if(!job&&k==='applied'){
   const co=companyOf(m);if(!co)continue;
   job={id:'e'+m.id,name:co,key:keyOf(co),status:'applied',updated:m.ts,mailId:m.id,thread:m.thread,auto:true};
   jobs.push(job);changes.push({type:'new',job:job.name});
  }else if(job){
   if(job.manual&&job.manualAt>m.ts)continue;          /* your own later edit wins */
   if((job.updated||0)>m.ts)continue;                  /* older email than what we have */
   const target=k;
   if(job.status!==target&&!(job.status==='hired')){
    if(k==='applied'&&RANK[job.status]>1){}             /* a later "received" email doesn't undo an interview */
    else{job.status=target;changes.push({type:'status',job:job.name,to:target})}
   }
   job.updated=m.ts;job.mailId=m.id;job.thread=m.thread;
  }
  if(k==='applied'&&!log.some(l=>l.mailId===m.id)){
   const d=new Date(m.ts);
   log.push({id:'m'+m.id,date:ymd(d),co:companyOf(m)||m.subject||'Application',title:titleOf(m),how:'Online',act:'Applied online',addr:siteOf(m),mailId:m.id,thread:m.thread,src:'email'});
  }
 }
 return {jobs,log,changes};
}

/* Gig Driver Assist backup (CSV lines). Pay lines: E,<ts>,<amount>,<app>,<shift>,<key>,<orders>. Same key = same job, last line wins. */
function gigWeeks(csv){
 const jobs={};
 for(const line of String(csv||'').split(/\r?\n/)){
  if(line.charCodeAt(0)!==69||line[1]!==',')continue;
  const p=line.split(',');const ts=+p[1],amt=parseFloat(p[2]);if(!ts||isNaN(amt))continue;
  jobs[p[5]||('t'+ts)]={ts,amt,app:p[3]||''};
 }
 const weeks={};
 for(const j of Object.values(jobs)){const k=ymd(weekStart(new Date(j.ts)));const w=weeks[k]||(weeks[k]={total:0,jobs:0,apps:{},days:[0,0,0,0,0,0,0]});const dw=new Date(j.ts).getDay();w.days[dw]=Math.round((w.days[dw]+j.amt)*100)/100;w.total=Math.round((w.total+j.amt)*100)/100;w.jobs++;w.apps[j.app]=Math.round(((w.apps[j.app]||0)+j.amt)*100)/100}
 return weeks;
}

/* Add known job searches to the log once. A seed row that matches an email-made row (same company, within a day)
   only fills that row's empty fields; your own edits are never overwritten. Each existing row is used once. */
function mergeSeed(log,seed){
 log=log.map(l=>({...l}));const used=new Set();
 for(const s of seed){
  if(log.some(l=>l.id===s.id))continue;
  const k=keyOf(s.co),sd=parseDay(s.date);
  const hit=log.find(l=>!used.has(l.id)&&!String(l.id).startsWith('seed')&&keyOf(l.co)===k&&Math.abs(daysBetween(parseDay(l.date),sd))<=1);
  if(hit){used.add(hit.id);for(const f of ['co','title','act','addr','city','phone','person','cmail','res','resNote'])if(s[f]&&!hit[f]||f==='co'&&s.co&&hit.src==='email')hit[f]=s[f];}
  else log.push({...s});
 }
 return log;
}
const api={mergeSeed,siteOf,titleOf,isPayMail,gigWeeks,pad,ymd,parseDay,dayOnly,weekStart,daysBetween,payDates,benefit,classify,refine,companyOf,keyOf,matchesJob,applyEmails,norm};
if(typeof module!=='undefined')module.exports=api;else root.UD=api;
})(this);
