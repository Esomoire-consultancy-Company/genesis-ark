// GEN-SVC-015 — single-process synthetic atomicity model; never a production store.
export function createTransactionEngine(seed,clock){
 const clone=x=>JSON.parse(JSON.stringify(x));let db=clone(seed);
 const need=(v,m)=>{if(!v)throw Error(m)};
 const text=x=>typeof x==="string"&&x.trim().length>0;
 const pos=x=>Number.isSafeInteger(x)&&x>0;
 const safe=x=>{need(Number.isSafeInteger(x)&&x>=0,"integer overflow");return x};
 const canon=x=>x===null||typeof x!=="object"?JSON.stringify(x):Array.isArray(x)?"["+x.map(canon).join(",")+"]":"{"+Object.keys(x).sort().map(k=>JSON.stringify(k)+":"+canon(x[k])).join(",")+"}";
 const roles={reserve:"inventory",issue:"inventory",release:"inventory",quarantine:"quality",ack:"evidence_worker"};
 const fields={reserve:["order","line","lot","reservation","qty","expiresAt","revision"],issue:["order","reservation","revision"],release:["order","reservation","revision"],quarantine:["lot"],ack:["event","receiptRef"]};
 function execute(actor,cmd,grant){
  const now=clock();need(Number.isSafeInteger(now)&&now>=0,"invalid clock");
  need(cmd&&Object.hasOwn(roles,cmd.verb)&&text(cmd.tenant)&&text(cmd.location)&&text(cmd.request)&&cmd.payload&&typeof cmd.payload==="object"&&!Array.isArray(cmd.payload),"invalid command");
  const p=cmd.payload;need(Object.keys(p).length===fields[cmd.verb].length&&fields[cmd.verb].every(k=>Object.hasOwn(p,k)),"invalid payload fields");
  const u=db.members.find(x=>x.id===actor&&x.tenant===cmd.tenant&&x.location===cmd.location);
  need(u&&u.role===roles[cmd.verb]&&u.active===true&&u.expiresAt>now,"membership denied");
  const fingerprint=canon(cmd);
  need(grant&&grant.allowed===true&&grant.actor===actor&&grant.command===fingerprint&&grant.expiresAt>now&&text(grant.ref),"grant denied");
  const prior=db.requests.find(x=>x.tenant===cmd.tenant&&x.location===cmd.location&&x.request===cmd.request);
  if(prior){need(prior.actor===actor&&prior.fingerprint===fingerprint,"request conflict");return clone(prior.result)}
  const d=clone(db),scoped=x=>x.tenant===cmd.tenant&&x.location===cmd.location;
  const get=(xs,id)=>xs.find(x=>scoped(x)&&x.id===id);
  const lot=id=>{const x=get(d.lots,id);need(x,"lot denied");return x};
  const order=id=>{const x=get(d.orders,id);need(x&&x.state==="approved"&&x.revision===p.revision,"order not approved or stale");return x};
  const hold=id=>{const x=get(d.holds,id);need(x&&x.order===p.order,"reservation denied");return x};
  const live=h=>h.state==="reserved"&&h.expiresAt>now;
  const sum=(xs,f)=>xs.reduce((n,x)=>safe(n+f(x)),0);
  const available=l=>l.state==="released"?safe(l.onHand-sum(d.holds.filter(h=>scoped(h)&&h.lot===l.id&&live(h)),h=>h.qty)):0;
  let result,detail;
  switch(cmd.verb){
  case "reserve":{
   const o=order(p.order),l=lot(p.lot),line=o.lines.find(x=>x.id===p.line);
   need(line&&line.sku===l.sku&&l.compatible.includes(o.modelRevision),"BOM mismatch");
   need(text(p.reservation)&&!get(d.holds,p.reservation)&&pos(p.qty)&&Number.isSafeInteger(p.expiresAt)&&p.expiresAt>now,"invalid reservation");
   const committed=sum(d.holds.filter(h=>scoped(h)&&h.order===o.id&&h.line===line.id&&(h.state==="issued"||live(h))),h=>h.qty);
   need(safe(committed+p.qty)<=line.approvedQty,"approved quantity exceeded");need(available(l)>=p.qty,"insufficient stock");
   d.holds.push({id:p.reservation,tenant:cmd.tenant,location:cmd.location,order:o.id,line:line.id,lot:l.id,qty:p.qty,expiresAt:p.expiresAt,state:"reserved"});
   o.revision=safe(o.revision+1);result={reservation:p.reservation,state:"reserved",revision:o.revision};detail={order:o.id,lot:l.id,qty:p.qty};break;}
  case "issue":{
   const o=order(p.order),h=hold(p.reservation),l=lot(h.lot),line=o.lines.find(x=>x.id===h.line);
   need(live(h)&&l.state==="released"&&line&&line.sku===l.sku&&l.compatible.includes(o.modelRevision)&&l.onHand>=h.qty,"issue denied");
   const issued=sum(d.holds.filter(x=>scoped(x)&&x.order===o.id&&x.line===h.line&&x.state==="issued"),x=>x.qty);
   need(safe(issued+h.qty)<=line.approvedQty,"approved quantity exceeded");
   const cost=safe(l.unitPaise*h.qty);l.onHand-=h.qty;h.state="issued";o.revision=safe(o.revision+1);
   d.movements.push({tenant:cmd.tenant,location:cmd.location,request:cmd.request,order:o.id,lot:l.id,reservation:h.id,qty:h.qty,costPaise:cost});
   result={reservation:h.id,state:"issued",revision:o.revision,costPaise:cost};detail={order:o.id,lot:l.id,qty:h.qty,costPaise:cost};break;}
  case "release":{
   const o=order(p.order),h=hold(p.reservation);need(h.state==="reserved","release denied");
   h.state="released";o.revision=safe(o.revision+1);result={reservation:h.id,state:"released",revision:o.revision};detail={order:o.id,lot:h.lot,qty:h.qty};break;}
  case "quarantine":{
   const l=lot(p.lot);need(l.state==="released","quarantine denied");l.state="quarantined";result={lot:l.id,state:l.state};detail={lot:l.id};break;}
  case "ack":{
   const e=get(d.outbox,p.event);need(e&&e.delivery==="pending"&&text(p.receiptRef),"ack denied");
   need(d.receipts.some(r=>scoped(r)&&r.event===e.id&&r.ref===p.receiptRef&&r.verified===true),"receipt unverified");
   e.delivery="acknowledged";e.receiptRef=p.receiptRef;result={event:e.id,delivery:e.delivery};detail={event:e.id};break;}
  }
  const ev={id:canon([cmd.tenant,cmd.location,cmd.request]),tenant:cmd.tenant,location:cmd.location,actor,grantRef:grant.ref,verb:cmd.verb,recordedAt:now,detail};
  d.journal.push(ev);if(cmd.verb!=="ack")d.outbox.push({...ev,delivery:"pending"});
  d.requests.push({tenant:cmd.tenant,location:cmd.location,request:cmd.request,actor,fingerprint,result});
  db=d;return clone(result);
 }
 return {execute,snapshotForTest:()=>clone(db),fingerprint:canon};
}
function tests(createTransactionEngine){
 let now=100;const scope={tenant:"T",location:"L"};
 const seed={members:[["i","inventory"],["q","quality"],["w","evidence_worker"]].map(([id,role])=>({...scope,id,role,active:true,expiresAt:1000})),orders:[{...scope,id:"O",state:"approved",revision:1,modelRevision:"P-R2",lines:[{id:"B",sku:"BAT",approvedQty:2}]}],lots:[{...scope,id:"L1",sku:"BAT",compatible:["P-R2"],state:"released",onHand:5,unitPaise:70000},{...scope,id:"L2",sku:"BAT",compatible:["P-R1"],state:"released",onHand:5,unitPaise:70000}],holds:[],movements:[],journal:[],outbox:[],requests:[],receipts:[]};
 const s=createTransactionEngine(seed,()=>now);let n=0;const check=v=>{if(!v)throw Error("assertion "+(n+1));n++};
 const command=(request,verb,payload,patch={})=>({...scope,request,verb,payload,...patch});
 const grant=(actor,cmd,patch={})=>({actor,command:s.fingerprint(cmd),allowed:true,expiresAt:900,ref:"G-"+cmd.request,...patch});
 const run=(actor,cmd,patch={})=>s.execute(actor,cmd,grant(actor,cmd,patch));
 const deny=fn=>{const before=JSON.stringify(s.snapshotForTest());let rejected=false;try{fn()}catch{rejected=true}check(rejected);check(JSON.stringify(s.snapshotForTest())===before)};
 const p={order:"O",line:"B",lot:"L1",reservation:"H",qty:2,expiresAt:200,revision:1};
 const r=command("1","reserve",p);
 deny(()=>run("q",r));deny(()=>run("i",r,{expiresAt:now}));deny(()=>run("i",r,{command:"wrong"}));deny(()=>run("i",{...r,tenant:"X"}));deny(()=>run("i",command("bad","reserve",{...p,lot:"L2"})));
 check(run("i",r).revision===2);check(s.snapshotForTest().lots[0].onHand===5);check(s.snapshotForTest().outbox.length===1);
 check(run("i",r).revision===2);check(s.snapshotForTest().outbox.length===1);
 deny(()=>run("i",command("1","reserve",{...p,qty:1})));deny(()=>run("i",command("2","reserve",{...p,reservation:"H2",qty:1,revision:2})));deny(()=>run("i",command("3","issue",{order:"O",reservation:"H",revision:1})));
 const issue=command("4","issue",{order:"O",reservation:"H",revision:2});
 check(run("i",issue).costPaise===140000);check(s.snapshotForTest().lots[0].onHand===3);check(s.snapshotForTest().movements.length===1);
 check(run("i",issue).revision===3);check(s.snapshotForTest().movements.length===1);deny(()=>run("i",command("5","issue",{order:"O",reservation:"H",revision:3})));
 check(run("q",command("6","quarantine",{lot:"L1"})).state==="quarantined");check(s.snapshotForTest().outbox.length===3);check(s.snapshotForTest().journal.length===3);
 const event=s.snapshotForTest().outbox[0].id;deny(()=>run("w",command("7","ack",{event,receiptRef:"fake"})));
 const t=createTransactionEngine({...s.snapshotForTest(),receipts:[{...scope,event,ref:"R1",verified:true}]},()=>now);const ack=command("8","ack",{event,receiptRef:"R1"});
 check(t.execute("w",ack,grant("w",ack)).delivery==="acknowledged");check(t.snapshotForTest().outbox.length===3);check(t.snapshotForTest().journal.length===4);
 const a=createTransactionEngine(seed,()=>now);a.execute("i",r,grant("i",r));now=200;
 let expired=false;try{a.execute("i",issue,grant("i",issue))}catch{expired=true}check(expired);check(a.snapshotForTest().movements.length===0);
 now=100;const b=createTransactionEngine(seed,()=>now);b.execute("i",r,grant("i",r));const q=command("9","quarantine",{lot:"L1"});b.execute("q",q,grant("q",q));let quarantined=false;try{b.execute("i",issue,grant("i",issue))}catch{quarantined=true}check(quarantined);check(b.snapshotForTest().movements.length===0);
 const c=createTransactionEngine(seed,()=>now);c.execute("i",r,grant("i",r));const rel=command("10","release",{order:"O",reservation:"H",revision:2});check(c.execute("i",rel,grant("i",rel)).state==="released");const rr=command("11","reserve",{...p,reservation:"H2",revision:3});check(c.execute("i",rr,grant("i",rr)).state==="reserved");check(c.snapshotForTest().lots[0].onHand===5);
 return n;
}
export function runTransactionTests(){return tests(createTransactionEngine);}
