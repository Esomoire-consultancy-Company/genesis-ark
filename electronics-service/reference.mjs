// GEN-SVC-003 R0.1 — synthetic reference only. No authentication or durable persistence.
export function createStore(seed) {
 const db=JSON.parse(JSON.stringify(seed));
 const fail=m=>{throw Error(m)};
 const principal=id=>db.users.find(u=>u.id===id)||fail("unknown principal");
 const role=(u,...roles)=>{if(!roles.includes(u.role))fail("forbidden role")};
 const order=(u,id)=>{const x=db.orders.find(o=>o.id===id&&o.tenant===u.tenant);if(!x||(u.role==="customer"&&x.customer!==u.id)||(u.role==="technician"&&x.assigned!==u.id))fail("not accessible");return x};
 const step=(o,s)=>{if(o.status!==s)fail("invalid transition")};
 const money=n=>{if(!Number.isSafeInteger(n)||n<0)fail("invalid paise");return n};
 const event=(o,u,verb,detail={})=>db.events.push({sequence:db.events.length+1,tenant:o.tenant,order:o.id,actor:u.id,verb,detail:JSON.parse(JSON.stringify(detail))});
 const copy=x=>JSON.parse(JSON.stringify(x));
 return {
 list(actor){const u=principal(actor);return copy(db.orders.filter(o=>o.tenant===u.tenant&&(u.role!=="customer"||o.customer===u.id)&&(u.role!=="technician"||o.assigned===u.id)))},
 act(actor,verb,args){const u=principal(actor);let o;
 if(verb==="intake"){role(u,"reception");const d=db.devices.find(d=>d.id===args.device&&d.tenant===u.tenant);if(!d)fail("device not found");if(typeof args.symptom!=="string"||!args.symptom.trim())fail("symptom required");o={id:"WO-"+(db.orders.length+1),tenant:u.tenant,customer:d.owner,device:d.id,symptom:args.symptom,status:"received",parts:[],partsCost:0};db.orders.push(o);}
 else {o=order(u,args.id);
 switch(verb){
 case "diagnose":role(u,"engineer");step(o,"received");if(!args.fault||!args.code)fail("fault and code required");o.fault=args.fault;o.failureCode=args.code;o.status="diagnosed";break;
 case "quote":role(u,"finance");step(o,"diagnosed");if(!["customer","warranty"].includes(args.payer))fail("invalid payer");if(args.payer==="warranty"&&!args.coverageRef)fail("coverage evidence required");o.quote={payer:args.payer,amount:money(args.amount),coverageRef:args.coverageRef||null};o.status="quoted";break;
 case "approve":step(o,"quoted");if(o.quote.payer==="customer")role(u,"customer");else role(u,"warranty");o.status="approved";o.approvedBy=u.id;break;
 case "assign":role(u,"engineer");step(o,"approved");{const t=principal(args.technician);if(t.tenant!==u.tenant||t.role!=="technician")fail("invalid technician");o.assigned=t.id;o.status="assigned";}break;
 case "consume":role(u,"inventory");step(o,"assigned");{const p=db.parts.find(p=>p.tenant===u.tenant&&p.id===args.part);if(!p||!Number.isSafeInteger(args.qty)||args.qty<1||p.stock<args.qty)fail("insufficient stock or invalid quantity");if(!p.compatible.includes(o.device))fail("part incompatible");const cost=money(p.unitCost*args.qty);money(o.partsCost+cost);p.stock-=args.qty;o.parts.push({id:p.id,qty:args.qty,cost});o.partsCost+=cost;}break;
 case "repair":role(u,"technician");step(o,"assigned");if(!args.report)fail("repair report required");o.report=args.report;o.status="repaired";break;
 case "quality":role(u,"quality");step(o,"repaired");if(typeof args.pass!=="boolean"||!args.evidence)fail("quality evidence required");o.qualityEvidence=args.evidence;o.status=args.pass?"quality_passed":"assigned";break;
 case "handback":role(u,"customer");step(o,"quality_passed");if(!args.receipt)fail("receipt required");o.receipt=args.receipt;o.status="closed";break;
 default:fail("unknown verb");
 }}
 event(o,u,verb,{status:o.status});return copy(o);
 },
 evidence(actor,id){const u=principal(actor);order(u,id);return copy(db.events.filter(e=>e.tenant===u.tenant&&e.order===id))}
 };
}
export const seed={
  "users": [
    {
      "id": "r",
      "tenant": "A",
      "role": "reception"
    },
    {
      "id": "e",
      "tenant": "A",
      "role": "engineer"
    },
    {
      "id": "f",
      "tenant": "A",
      "role": "finance"
    },
    {
      "id": "c",
      "tenant": "A",
      "role": "customer"
    },
    {
      "id": "w",
      "tenant": "A",
      "role": "warranty"
    },
    {
      "id": "t",
      "tenant": "A",
      "role": "technician"
    },
    {
      "id": "i",
      "tenant": "A",
      "role": "inventory"
    },
    {
      "id": "q",
      "tenant": "A",
      "role": "quality"
    },
    {
      "id": "other",
      "tenant": "B",
      "role": "reception"
    },
    {
      "id": "c2",
      "tenant": "A",
      "role": "customer"
    }
  ],
  "devices": [
    {
      "id": "D1",
      "tenant": "A",
      "owner": "c"
    }
  ],
  "parts": [
    {
      "id": "BAT",
      "tenant": "A",
      "stock": 3,
      "unitCost": 70000,
      "compatible": [
        "D1"
      ]
    }
  ],
  "orders": [],
  "events": []
};
function selfTest(createStore,seed){const s=createStore(seed);let passed=0;const check=(v)=>{if(!v)throw Error("assertion failed");passed++};const denied=(f)=>{let rejected=false;try{f()}catch(e){rejected=true}check(rejected)};let o=s.act("r","intake",{device:"D1",symptom:"Battery issue"});const id=o.id;denied(()=>s.act("other","diagnose",{id,fault:"bad",code:"BAT"}));check(s.list("other").length===0);check(s.list("c2").length===0);denied(()=>s.act("r","handback",{id,receipt:"x"}));s.act("e","diagnose",{id,fault:"Battery",code:"BAT"});denied(()=>s.act("f","quote",{id,payer:"warranty",amount:80000}));s.act("f","quote",{id,payer:"customer",amount:100000});denied(()=>s.act("f","approve",{id}));denied(()=>s.act("c2","approve",{id}));s.act("c","approve",{id});s.act("e","assign",{id,technician:"t"});denied(()=>s.act("i","consume",{id,part:"BAT",qty:4}));s.act("i","consume",{id,part:"BAT",qty:1});denied(()=>s.act("i","consume",{id,part:"BAT",qty:3}));s.act("t","repair",{id,report:"Replaced battery"});denied(()=>s.act("t","quality",{id,pass:true,evidence:"x"}));s.act("q","quality",{id,pass:false,evidence:"Retest needed"});denied(()=>s.act("c","handback",{id,receipt:"x"}));s.act("t","repair",{id,report:"Retested"});s.act("q","quality",{id,pass:true,evidence:"PASS-01"});o=s.act("c","handback",{id,receipt:"ACK-01"});check(o.status==="closed");check(o.partsCost===70000);check(s.evidence("c",id).length===11);denied(()=>s.act("c","handback",{id,receipt:"again"}));const x=s.list("c");x[0].status="fake";check(s.list("c")[0].status==="closed");return passed;}
export function runSelfTest(){return selfTest(createStore,seed);}
console.log("GEN-SVC-003 assertions passed:",runSelfTest());
