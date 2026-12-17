// GEN-SVC-012: synthetic custody and disposition reference. No physical, data-erasure or payment execution.
export function createReturnStore(seed){
 const db=JSON.parse(JSON.stringify(seed));
 const copy=x=>JSON.parse(JSON.stringify(x));
 const need=(v,m)=>{if(!v)throw Error(m)};
 const text=x=>typeof x==="string"&&x.trim().length>0;
 const cash=x=>Number.isSafeInteger(x)&&x>=0;
 const find=(xs,id)=>xs.find(x=>x.id===id);
 const roles={intake:"reception",inspect:"quality",authorize:"owner_delegate",sanitize:"privacy",refurbish:"technician",release:"quality",dispatch:"logistics",receipt:"logistics",recover:"finance"};
 function act(actor,k,verb,p){
  const u=find(db.members,actor);need(u&&u.active&&Object.hasOwn(roles,verb)&&u.role===roles[verb],"role denied");
  need(text(k)&&!db.events.some(e=>e.tenant===u.tenant&&e.request===k),"invalid or duplicate request");
  need(p&&text(p.id),"case required");
  let c=find(db.cases,p.id);
  const evidence=(ref,kind,subject)=>db.verified.some(e=>e.ref===ref&&e.kind===kind&&e.subject===subject&&e.tenant===u.tenant&&e.valid===true);
  if(verb==="intake"){
   need(!c&&text(p.asset)&&!db.cases.some(x=>x.tenant===u.tenant&&x.asset===p.asset&&x.state!=="closed"),"duplicate asset or case");
   need(evidence(p.custodyRef,"custody",p.asset),"custody unverified");
   c={id:p.id,tenant:u.tenant,location:u.location,asset:p.asset,state:"received",route:null,hasData:null,unsafe:null,recoveryPaise:0,revision:1};
   db.cases.push(c);
  }else{
   need(c&&c.tenant===u.tenant&&c.location===u.location,"case scope denied");
   need(p.revision===c.revision,"stale revision");
   switch(verb){
   case "inspect":
    need(c.state==="received"&&typeof p.hasData==="boolean"&&typeof p.unsafe==="boolean"&&evidence(p.ref,"inspection",c.asset),"inspection denied");
    c.hasData=p.hasData;c.unsafe=p.unsafe;c.state="inspected";break;
   case "authorize":
    need(c.state==="inspected"&&["resale","refurbish","supplier_return","recycle","owner_return"].includes(p.route)&&evidence(p.ref,"disposition:"+p.route,c.asset),"disposition denied");
    need(!c.unsafe||["recycle","supplier_return","owner_return"].includes(p.route),"hazardous asset blocked from reuse");
    c.route=p.route;c.state="authorized";break;
   case "sanitize":
    need(c.state==="authorized"&&c.hasData&&["resale","refurbish"].includes(c.route)&&!c.unsafe&&evidence(p.ref,"sanitization",c.asset),"sanitization denied");
    c.sanitized=true;c.state="sanitized";break;
   case "refurbish":
    need(c.route==="refurbish"&&!c.unsafe&&(c.hasData?c.state==="sanitized":c.state==="authorized")&&evidence(p.ref,"repair",c.asset),"refurbishment denied");
    c.state="refurbished";break;
   case "release":
    need(!c.unsafe&&["resale","refurbish"].includes(c.route)&&(c.route==="refurbish"?c.state==="refurbished":c.hasData?c.state==="sanitized":c.state==="authorized")&&(!c.hasData||c.sanitized===true)&&evidence(p.ref,"quality_release",c.asset),"release denied");
    c.state="released";break;
   case "dispatch":
    need(["recycle","supplier_return","owner_return"].includes(c.route)&&c.state==="authorized"&&evidence(p.ref,"recipient:"+c.route,c.asset)&&(!c.unsafe||evidence(p.safetyRef,"safe_transport",c.asset)),"dispatch denied");
    need(!c.hasData||c.route==="owner_return"||evidence(p.dataRef,"secure_data_custody",c.asset),"data custody unverified");
    c.state="dispatched";break;
   case "receipt":
    need(c.state==="dispatched"&&evidence(p.ref,"recipient_receipt",c.asset),"receipt unverified");
    need(c.route!=="recycle"||evidence(p.processingRef,"recycling_completion",c.asset),"recycling completion unverified");
    need(!c.hasData||c.route==="owner_return"||evidence(p.dataRef,"data_disposition_complete",c.asset),"data disposition incomplete");
    c.state="closed";break;
   case "recover":
    need(c.state==="closed"&&c.route==="supplier_return"&&cash(p.amountPaise)&&p.amountPaise>0&&evidence(p.ref,"recovery_received",c.asset),"recovery denied");
    need(!db.recoveries.some(r=>r.tenant===u.tenant&&r.ref===p.ref),"duplicate recovery");
    const r=db.verified.find(e=>e.ref===p.ref&&e.kind==="recovery_received"&&e.subject===c.asset&&e.tenant===u.tenant&&e.valid===true);
    need(r.amountPaise===p.amountPaise&&cash(c.recoveryPaise+p.amountPaise),"recovery amount mismatch");
    db.recoveries.push({tenant:u.tenant,case:c.id,ref:p.ref,amountPaise:p.amountPaise});c.recoveryPaise+=p.amountPaise;break;
   }
   c.revision++;
  }
  db.events.push({tenant:u.tenant,location:u.location,actor:u.id,request:k,verb,case:c.id,revision:c.revision,state:c.state});
  return copy(c);
 }
 return {act};
}
function test(createReturnStore){
 const members=[["r","reception"],["q","quality"],["a","owner_delegate"],["p","privacy"],["t","technician"],["l","logistics"],["f","finance"]].map(([id,role])=>({id,role,tenant:"A",location:"L",active:true}));members.push({id:"x",role:"quality",tenant:"B",location:"L",active:true});
 const verified=[];for(const asset of ["D1","D2","D3"]){for(const kind of ["custody","inspection","disposition:resale","disposition:refurbish","disposition:supplier_return","disposition:recycle","sanitization","repair","quality_release","recipient:supplier_return","recipient:recycle","recipient_receipt","safe_transport","secure_data_custody","recycling_completion","data_disposition_complete","recovery_received"]){verified.push({ref:asset+":"+kind,kind,subject:asset,tenant:"A",valid:true,amountPaise:50000})}}
 const s=createReturnStore({members,verified,cases:[],events:[],recoveries:[]});let n=0,k=0;const check=v=>{if(!v)throw Error("assertion "+(n+1));n++};const deny=f=>{let b=false;try{f()}catch{b=true}check(b)};
 const act=(u,v,p)=>s.act(u,"K"+(++k),v,p);
 const start=(id,asset)=>act("r","intake",{id,asset,custodyRef:asset+":custody"});
 const p=(id,revision,ref,extra={})=>({id,revision,ref,...extra});
 deny(()=>act("r","intake",{id:"R0",asset:"D1",custodyRef:"fake"}));
 check(start("R1","D1").state==="received");
 deny(()=>start("R0","D1"));
 deny(()=>act("x","inspect",p("R1",1,"D1:inspection",{hasData:true,unsafe:false})));
 deny(()=>act("q","inspect",p("R1",0,"D1:inspection",{hasData:true,unsafe:false})));
 check(act("q","inspect",p("R1",1,"D1:inspection",{hasData:true,unsafe:false})).state==="inspected");
 deny(()=>act("a","authorize",p("R1",2,"fake",{route:"refurbish"})));
 check(act("a","authorize",p("R1",2,"D1:disposition:refurbish",{route:"refurbish"})).state==="authorized");
 deny(()=>act("t","refurbish",p("R1",3,"D1:repair")));
 deny(()=>act("q","release",p("R1",3,"D1:quality_release")));
 deny(()=>act("p","sanitize",p("R1",3,"D2:sanitization")));
 check(act("p","sanitize",p("R1",3,"D1:sanitization")).state==="sanitized");
 check(act("t","refurbish",p("R1",4,"D1:repair")).state==="refurbished");
 deny(()=>act("t","release",p("R1",5,"D1:quality_release")));
 check(act("q","release",p("R1",5,"D1:quality_release")).state==="released");
 start("R2","D2");act("q","inspect",p("R2",1,"D2:inspection",{hasData:true,unsafe:true}));
 deny(()=>act("a","authorize",p("R2",2,"D2:disposition:resale",{route:"resale"})));
 act("a","authorize",p("R2",2,"D2:disposition:recycle",{route:"recycle"}));
 deny(()=>act("l","dispatch",p("R2",3,"D2:recipient:recycle")));
 deny(()=>act("l","dispatch",p("R2",3,"D2:recipient:recycle",{safetyRef:"D2:safe_transport"})));
 check(act("l","dispatch",p("R2",3,"D2:recipient:recycle",{safetyRef:"D2:safe_transport",dataRef:"D2:secure_data_custody"})).state==="dispatched");
 deny(()=>act("l","receipt",p("R2",4,"D2:recipient_receipt")));
 check(act("l","receipt",p("R2",4,"D2:recipient_receipt",{processingRef:"D2:recycling_completion",dataRef:"D2:data_disposition_complete"})).state==="closed");
 start("R3","D3");act("q","inspect",p("R3",1,"D3:inspection",{hasData:false,unsafe:false}));act("a","authorize",p("R3",2,"D3:disposition:supplier_return",{route:"supplier_return"}));act("l","dispatch",p("R3",3,"D3:recipient:supplier_return"));act("l","receipt",p("R3",4,"D3:recipient_receipt"));
 deny(()=>act("f","recover",p("R3",5,"D3:recovery_received",{amountPaise:60000})));
 check(act("f","recover",p("R3",5,"D3:recovery_received",{amountPaise:50000})).recoveryPaise===50000);
 deny(()=>act("f","recover",p("R3",6,"D3:recovery_received",{amountPaise:50000})));
 return n;
}
export function runRecoveryTests(){return test(createReturnStore);}
