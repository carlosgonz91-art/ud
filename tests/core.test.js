const U=require('../core.js');let pass=0,fail=0;
const eq=(a,b,n)=>{if(JSON.stringify(a)===JSON.stringify(b))pass++;else{fail++;console.log('FAIL',n,JSON.stringify(a),'!=',JSON.stringify(b))}};
// limit math
eq(U.benefit(605,0).pay,605,'full');eq(U.benefit(605,0).free,151.25,'free');
eq(U.benefit(605,151.25).pay,605,'at limit');eq(U.benefit(605,151.25).over,false,'at limit not over');
eq(U.benefit(605,300).pay,456.25,'300');eq(U.benefit(605,756.25).pay,0,'cap');eq(U.benefit(605,800).pay,0,'over cap');eq(U.benefit(605,800).zero,true,'zero');
eq(U.benefit(619,0).free,154.75,'619');
// pay dates
eq(U.payDates('2026-12-27',3),['2026-12-27','2027-01-10','2027-01-24'],'pay');
// classify
const c=(subject,snippet,from,fromAddr)=>U.refine(U.classify({subject,snippet,from,fromAddr}),{subject,snippet});
eq(c('Update on your application','Unfortunately, we have decided to move forward with other candidates',"Lowe's Careers",'no-reply@lowes.com'),'rejection','rej');
eq(c('Thank you for your interest','However, we are not moving forward','Walmart','noreply@walmart.com'),'rejection','tyfi rej');
eq(c('Thank you for your interest','Thank you for your interest in Walmart. We will review','Walmart','noreply@walmart.com'),'other','tyfi neutral');
eq(c('Schedule your interview with Costco','Pick a time','Costco Careers','x@costco.com'),'interview','int');
eq(c('Your conditional offer','FedEx is pleased','FedEx','x@paradox.ai'),'offer','offer');
eq(c('Your Contact Request was successfully submitted','','','do-not-reply@twc.state.tx.us'),'twc','twc');
eq(c('Thank you for applying!','We received your application for Stocker','Target','target@myworkday.com'),'applied','applied');
eq(c('Shipped 3 items','','Amazon.com','x@amazon.com'),'other','other');
eq(c('Special offer just for you','$10 off','PersonalizationMall','x@pm.com'),'other','promo not offer');
// company + matching
eq(U.keyOf("Sam's Club (27 jobs)"),'sams','key sams');eq(U.keyOf("Lowe's Warehouse PT"),'lowes','key lowes');
eq(U.matchesJob({name:"Lowe's Warehouse PT"},{from:"Lowe's Careers",fromAddr:'no-reply@lowes.com',subject:'Update'}),true,'match lowes');
eq(U.matchesJob({name:"Costco Arlington"},{from:"Target",fromAddr:'t@target.com',subject:'x'}),false,'no match');
eq(U.companyOf({from:"Lowe's Careers",fromAddr:'no-reply@lowes.com'}),"Lowe's",'company');
eq(U.companyOf({from:'',fromAddr:'noreply@homedepot.com'}),'Homedepot','company from domain');
// apply emails
let jobs=[{id:'a',name:"Lowe's Warehouse",status:'applied',updated:0},{id:'b',name:'Costco Arlington',status:'applied',updated:0}],log=[];
let r=U.applyEmails(jobs,log,[{id:'1',ts:1000,kind:'rejection',from:"Lowe's Careers",fromAddr:'n@lowes.com',subject:'Update'},{id:'2',ts:2000,kind:'applied',from:'Home Depot',fromAddr:'n@homedepot.com',subject:'Thanks for applying'},{id:'3',ts:3000,kind:'interview',from:'Costco Careers',fromAddr:'c@costco.com',subject:'Interview'}]);
eq(r.jobs.find(j=>j.id==='a').status,'rejection','auto rej');eq(r.jobs.find(j=>j.id==='b').status,'interview','auto int');
eq(r.jobs.some(j=>j.name==='Home Depot'),true,'auto add');eq(r.log.length,1,'log from applied email');
// later applied email does not undo interview
r=U.applyEmails(r.jobs,r.log,[{id:'4',ts:4000,kind:'applied',from:'Costco Careers',fromAddr:'c@costco.com',subject:'Application received'}]);
eq(r.jobs.find(j=>j.id==='b').status,'interview','no downgrade');
// manual edit wins over older email
r=U.applyEmails([{id:'z',name:'Target Hurst',status:'interview',manual:true,manualAt:9000,updated:9000}],[],[{id:'5',ts:5000,kind:'rejection',from:'Target',fromAddr:'t@target.com',subject:'x'}]);
eq(r.jobs[0].status,'interview','manual wins');
const gw=U.gigWeeks('P,1,2,3\nE,'+new Date(2026,11,20,12).getTime()+',10,Spark,,k1,1\nE,'+new Date(2026,11,20,13).getTime()+',12.5,Spark,,k1,1\nE,'+new Date(2026,11,19,12).getTime()+',5,DoorDash,,k2,1\n');
eq(gw['2026-12-20'].total,12.5,'gig dedupe');eq(gw['2026-12-13'].total,5,'gig prior week');

// job title from email
const tm=(subject,snippet,from)=>U.titleOf({subject,snippet,from,fromAddr:''});
eq(tm('Thank you for applying!','We received your application for Stocker at Target.','Target'),'Stocker','title stocker');
eq(tm('Thanks for applying for General Merchandise Team Member at Target Hurst','','Target Careers'),'General Merchandise Team Member','title gm');
eq(tm('Thank you for applying to Costco','','Costco Careers'),'','company not title');
eq(tm('Application received','Your application for the Front End Assistant position has been received','Costco'),'Front End Assistant','title position');
eq(tm('Shipped','','Amazon'),'','no title');
// payment request email
eq(U.isPayMail({kind:'twc',subject:'Payment Request Received',snippet:''}),true,'pay mail');
eq(U.isPayMail({kind:'twc',subject:'Welcome to WorkInTexas',snippet:''}),false,'not pay mail');
eq(U.isPayMail({kind:'applied',subject:'Payment request',snippet:''}),false,'pay only twc');
eq(U.siteOf({fromAddr:'no-reply@careers.costco.com'}),'costco.com','site');eq(U.siteOf({fromAddr:'target@myworkday.com'}),'','ats site');

/* mergeSeed */
{
 const U2=U;
 const log=[{id:'m1',date:'2026-12-27',co:'The Home Depot',src:'email',title:''},{id:'u1',date:'2026-12-27',co:'Goodwill',phone:'111',src:'manual'}];
 const seed=[{id:'seed0',date:'2026-12-27',co:'Home Depot #0540',addr:'6501 NE Loop 820',phone:'817'},{id:'seed1',date:'2026-12-27',co:'Goodwill',phone:'222',addr:'7201'},{id:'seed2',date:'2026-11-25',co:'Costco',title:'A'},{id:'seed3',date:'2026-11-25',co:'Costco',title:'B'}];
 const out=U2.mergeSeed(log,seed);
 eq(!!(out.length===4),true,'merge count '+out.length);
 const hd=out.find(l=>l.id==='m1');eq(!!(hd.addr==='6501 NE Loop 820'&&hd.co==='Home Depot #0540'),true,'email row filled');
 const gw=out.find(l=>l.id==='u1');eq(!!(gw.phone==='111'&&gw.addr==='7201'),true,'user edit kept, blanks filled');
 eq(!!(out.filter(l=>/^seed/.test(l.id)).length===2),true,'two costco rows added');
 eq(!!(U2.mergeSeed(out,seed).length===4),true,'idempotent');
 
}
console.log(pass+' passed, '+fail+' failed');process.exit(fail?1:0);
