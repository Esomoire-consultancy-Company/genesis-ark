// GEN-SVC-011: synthetic bounded inventory reference. No live identity, procurement or funds.
export function createPartsStore(seed){
 const db=JSON.parse(JSON.stringify(seed));
 const fail=m=>{throw Error(m)};
 const ok=(v,m)=>{if(!v)fail(m)};
 const str=v=>typeof v==="string"&&v.trim().length>0;
 const qty=v=>Number.isSafeInteger(v)&&v>0;
 const safe=v=>{ok(Number.isSafeInteger(v)&&v>=0,"quantity or cost overflow");return v};
 const copy=v=>JSON.parse(JSON.stringify(v));
 const get=(xs,id)=>xs.find(x=>x.id===id);
 const member=(id,role)=>{const u=get(db.members,id);ok(u&&u.active===true&&u.role===role,"role denied");return u};
 const lot=(u,id)=>{const l=get(db.lots,id);ok(l&&l.tenant===u.tenant&&l.location===u.location,"lot scope denied");return l};
 const hold=(u,id)=>{const h=get(db.holds,id);ok(h&&h.tenant===u.tenant&&h.location===u.location,"reservation scope denied");return h};
 const event=(u,request,verb,ref,day)=>db.events.push({tenant:u.tenant,location:u.location,actor:u.id,request,verb,ref,day});
 const requestGate=(u,k,day)=>{ok(str(k)&&Number.isSafeInteger(day)&&day>=db.day,"invalid request or day");ok(!db.events.some(e=>e.tenant===u.tenant&&e.request===k),"duplicate request")};
 const active=(l,day)=>db.holds.filter(h=>h.lot===l.id&&h.state==="reserved"&&h.expiresDay>day).reduce((n,h)=>safe(n+h.qty),0);
 const available=(l,day)=>l.state==="released"?safe(l.onHand-active(l,day)):0;
 const scope=u=>db.lots.filter(l=>l.tenant===u.tenant&&l.location===u.location);
 return {
  stock(actor,day){const u=member(actor,"inventory");ok(Number.isSafeInteger(day)&&day===db.day,"read at current reference day only");return scope(u).map(l=>({id:l.id,sku:l.sku,batch:l.batch,onHand:l.onHand,available:available(l,day),state:l.state,unitPaise:l.unitPaise}));},
  reserve(actor,k,p,day){const u=member(actor,"inventory");requestGate(u,k,day);const l=lot(u,p.lot);const order=get(db.orders,p.order);ok(order&&order.tenant===u.tenant&&order.location===u.location&&order.state==="approved","order not approved or out of scope");ok(str(p.id)&&!get(db.holds,p.id)&&qty(p.qty)&&Number.isSafeInteger(p.expiresDay)&&p.expiresDay>day,"invalid reservation");ok(l.compatible.includes(order.modelRevision),"incompatible revision");ok(available(l,day)>=p.qty,"insufficient released stock");const h={id:p.id,tenant:u.tenant,location:u.location,lot:l.id,order:order.id,qty:p.qty,expiresDay:p.expiresDay,state:"reserved"};db.holds.push(h);db.day=day;event(u,k,"reserve",h.id,day);return copy(h);},
  issue(actor,k,id,day){const u=member(actor,"inventory");requestGate(u,k,day);const h=hold(u,id),l=lot(u,h.lot),o=get(db.orders,h.order);ok(h.state==="reserved"&&h.expiresDay>day&&l.state==="released"&&o&&o.state==="approved"&&o.tenant===u.tenant&&o.location===u.location&&l.compatible.includes(o.modelRevision),"reservation not issuable");ok(l.onHand>=h.qty,"stock discrepancy");const cost=safe(l.unitPaise*h.qty);l.onHand-=h.qty;h.state="issued";h.costPaise=cost;db.day=day;event(u,k,"issue",id,day);return copy(h);},
  release(actor,k,id,day){const u=member(actor,"inventory");requestGate(u,k,day);const h=hold(u,id);ok(h.state==="reserved","reservation not releasable");h.state="released";db.day=day;event(u,k,"release",id,day);return copy(h);},
  quarantine(actor,k,id,day){const u=member(actor,"quality");requestGate(u,k,day);const l=lot(u,id);ok(l.state==="released","lot not released");l.state="quarantined";db.day=day;event(u,k,"quarantine",id,day);return {id,state:l.state};},
  recovery(actor,k,p,day){const u=member(actor,"finance");requestGate(u,k,day);const h=hold(u,p.issue);ok(h.state==="issued"&&str(p.claimRef)&&qty(p.amountPaise),"invalid supplier recovery");ok(!db.recoveries.some(r=>r.tenant===u.tenant&&r.claimRef===p.claimRef),"duplicate recovery claim");const prior=db.recoveries.filter(r=>r.issue===h.id).reduce((n,r)=>safe(n+r.amountPaise),0);ok(safe(prior+p.amountPaise)<=h.costPaise,"recovery exceeds issued part cost");db.recoveries.push({tenant:u.tenant,location:u.location,issue:h.id,claimRef:p.claimRef,amountPaise:p.amountPaise});db.day=day;event(u,k,"record_recovery",h.id,day);return {issue:h.id,recordedRecoveryPaise:prior+p.amountPaise};},
  snapshot(actor){const u=member(actor,"inventory");return copy({day:db.day,lots:scope(u),holds:db.holds.filter(h=>h.tenant===u.tenant&&h.location===u.location),events:db.events.filter(e=>e.tenant===u.tenant&&e.location===u.location)});}
 };
}
export function replenishment(p){
 for(const k of ["dailyDemand","leadDays","safetyDays","onHandReleased","reserved","confirmedInbound","packSize","minOrder"])if(!Number.isSafeInteger(p[k])||p[k]<0)throw Error("invalid replenishment parameter");
 if(p.packSize===0||p.reserved>p.onHandReleased)throw Error("invalid pack or reservation");
 const safe=n=>{if(!Number.isSafeInteger(n))throw Error("integer overflow");return n};
 const target=safe(p.dailyDemand*safe(p.leadDays+p.safetyDays));
 const position=safe(p.onHandReleased-p.reserved+p.confirmedInbound);
 const shortage=Math.max(0,target-position);
 const suggested=shortage?safe(Math.ceil(Math.max(shortage,p.minOrder)/p.packSize)*p.packSize):0;
 return {target,position,shortage,suggested,approval:"required",purchaseOrderCreated:false};
}
function tests(createPartsStore,replenishment){
 const seed={day:0,members:[{id:"I",role:"inventory",tenant:"A",location:"L",active:true},{id:"Q",role:"quality",tenant:"A",location:"L",active:true},{id:"F",role:"finance",tenant:"A",location:"L",active:true},{id:"X",role:"inventory",tenant:"B",location:"L",active:true}],lots:[{id:"B1",tenant:"A",location:"L",sku:"BAT",batch:"S1",compatible:["P1-R2"],onHand:10,unitPaise:70000,state:"released"},{id:"B2",tenant:"A",location:"L",sku:"BAT",batch:"S2",compatible:["P1-R1"],onHand:5,unitPaise:80000,state:"released"}],orders:[{id:"O1",tenant:"A",location:"L",modelRevision:"P1-R2",state:"approved"},{id:"O2",tenant:"A",location:"L",modelRevision:"P1-R2",state:"draft"}],holds:[],events:[],recoveries:[]};
 const s=createPartsStore(seed);let n=0;const check=v=>{if(!v)throw Error("assertion "+(n+1));n++};const deny=f=>{let b=false;try{f()}catch{b=true}check(b)};
 const p={id:"H1",lot:"B1",order:"O1",qty:4,expiresDay:5};
 check(s.stock("I",0)[0].available===10);check(s.stock("X",0).length===0);
 deny(()=>s.reserve("X","KX",p,0));deny(()=>s.reserve("I","KD",{...p,order:"O2"},0));
 deny(()=>s.reserve("I","KI",{...p,lot:"B2"},0));deny(()=>s.reserve("I","KN",{...p,qty:0},0));
 check(s.reserve("I","K1",p,0).state==="reserved");check(s.stock("I",0)[0].available===6);
 deny(()=>s.reserve("I","K2",{...p,id:"H2",qty:7},0));
 deny(()=>s.reserve("I","K1",{...p,id:"H2"},0));
 check(s.issue("I","K3","H1",1).costPaise===280000);check(s.stock("I",1)[0].onHand===6);
 deny(()=>s.issue("I","K4","H1",1));deny(()=>s.recovery("I","KR",{issue:"H1",claimRef:"C1",amountPaise:10000},1));
 check(s.recovery("F","K5",{issue:"H1",claimRef:"C1",amountPaise:100000},1).recordedRecoveryPaise===100000);
 deny(()=>s.recovery("F","K6",{issue:"H1",claimRef:"C1",amountPaise:10000},1));deny(()=>s.recovery("F","K7",{issue:"H1",claimRef:"C2",amountPaise:180001},1));
 s.reserve("I","K8",{...p,id:"H3",qty:6,expiresDay:2},1);
 deny(()=>s.issue("I","K9","H3",2));
 s.reserve("I","K10",{...p,id:"H4",qty:6,expiresDay:5},2);
 check(s.release("I","K11","H4",2).state==="released");check(s.stock("I",2)[0].available===6);
 s.reserve("I","K12",{...p,id:"H5",qty:2},2);s.quarantine("Q","K13","B1",2);
 check(s.stock("I",2)[0].available===0);deny(()=>s.issue("I","K14","H5",2));deny(()=>s.reserve("I","K15",{...p,id:"H6"},2));
 const r=replenishment({dailyDemand:4,leadDays:7,safetyDays:3,onHandReleased:20,reserved:5,confirmedInbound:10,packSize:10,minOrder:20});
 check(r.target===40&&r.position===25&&r.shortage===15&&r.suggested===20);check(r.purchaseOrderCreated===false);
 check(replenishment({dailyDemand:1,leadDays:2,safetyDays:1,onHandReleased:20,reserved:0,confirmedInbound:0,packSize:10,minOrder:20}).suggested===0);
 deny(()=>replenishment({dailyDemand:1,leadDays:2,safetyDays:1,onHandReleased:2,reserved:3,confirmedInbound:0,packSize:10,minOrder:20}));
 return n;
}
export function runPartsTests(){return tests(createPartsStore,replenishment);}
