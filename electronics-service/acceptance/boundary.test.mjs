// GEN-SVC-014: synthetic cross-module interface acceptance, NOT PostgreSQL or live authorization.
import {gateway} from "../gateway.mjs";
import {createDatabaseAdapter} from "../db/adapter.mjs";
import {createStore,seed} from "../reference.mjs";
async function boundaryTest(gateway,createDatabaseAdapter,createStore,seed){
 const id=n=>"00000000-0000-4000-8000-"+String(n).padStart(12,"0");
 const actor={r:id(10),e:id(11),f:id(12),c:id(13),t:id(14),i:id(15),q:id(16),other:id(17)};
 const tenant=id(1),location=id(2),order=id(3),device=id(4),part=id(5);
 const store=createStore(seed);let revision=0,workId,queryCount=0;let n=0;
 const check=v=>{if(!v)throw Error("boundary assertion "+(n+1));n++};
 const findActor=uuid=>Object.keys(actor).find(k=>actor[k]===uuid);
 const db=createDatabaseAdapter(async(sql,params)=>{
 queryCount++;
 if(params[0]!==tenant||params[1]!==location||params[3]!==order)throw Object.assign(Error("scope"),{code:"42501"});
 const a=findActor(params[2]);
 if(sql.includes("order_status")){const o=store.list(a).find(x=>x.id===workId);if(!o)throw Object.assign(Error("scope"),{code:"42501"});return {rows:[{result:{order_id:order,status:o.status,revision,payer:o.quote?.payer,quote_paise:o.quote?.amount}}]}}
 if(params[4]!==revision)throw Object.assign(Error("stale"),{code:"40001"});
 const p=JSON.parse(params[7]),v=params[6];
 const translated={intake:()=>({device:"D1",symptom:p.symptom}),diagnose:()=>({id:workId,fault:p.failure_code,code:p.failure_code}),quote:()=>({id:workId,payer:p.payer,amount:p.amount_paise,coverageRef:p.coverage_ref}),approve:()=>({id:workId}),assign:()=>({id:workId,technician:findActor(p.technician_id)}),consume:()=>({id:workId,part:"BAT",qty:p.qty}),repair:()=>({id:workId,report:p.repair_ref}),quality:()=>({id:workId,evidence:p.quality_ref,pass:p.pass}),handback:()=>({id:workId,receipt:p.receipt_ref})};
 if((v==="intake"&&p.device_id!==device)||(v==="consume"&&p.part_id!==part))throw Object.assign(Error("reference"),{code:"42501"});
 let o;try{o=store.act(a,v,translated[v]())}catch{throw Object.assign(Error("domain rejection"),{code:"42501"})}
 workId=o.id;revision++;
 return {rows:[{result:{order_id:order,status:o.status,revision}}]};
 });
 const allowed={r:["intake"],e:["diagnose","assign"],f:["quote"],c:["approve","handback","read"],t:["repair"],i:["consume"],q:["quality"]};
 const deps={identity:{verify:async token=>actor[token]?{subject:actor[token],sessionId:"synthetic-"+token,active:true,expiresAt:Date.now()+60000}:null},warden:{authorize:async s=>({allowed:s.tenant===tenant&&s.location===location&&s.order===order&&(allowed[findActor(s.subject)]||[]).includes(s.verb),ref:"synthetic-grant",expiresAt:Date.now()+60000})},warranty:{verify:async()=>({valid:false})},db};
 let k=100;
 const send=(token,verb,payload={},patch={})=>gateway({method:"POST",token,body:{tenant,location,order,revision,request:id(k++),verb,payload,...patch}},deps);
 const step=async(token,verb,payload,status)=>{const r=await send(token,verb,payload);check(r.status===200&&r.body.status===status&&r.body.revision===revision)};
 await step("r","intake",{device_id:device,symptom:"battery"},"received");
 const before=queryCount;check((await send("other","diagnose",{failure_code:"BAT"})).status===403);check(queryCount===before);
 await step("e","diagnose",{failure_code:"BAT"},"diagnosed");
 check((await send("f","quote",{payer:"customer",amount_paise:100000},{revision:1})).status===409);
 await step("f","quote",{payer:"customer",amount_paise:100000},"quoted");
 await step("c","approve",{},"approved");
 await step("e","assign",{technician_id:actor.t},"assigned");
 await step("i","consume",{part_id:part,qty:1},"assigned");
 await step("t","repair",{repair_ref:"fixture"},"repaired");
 check((await send("c","handback",{receipt_ref:"early"})).status===403);
 await step("q","quality",{quality_ref:"fixture",pass:true},"quality_passed");
 await step("c","handback",{receipt_ref:"fixture"},"closed");
 const status=await gateway({method:"GET",token:"c",body:{tenant,location,order}},deps);
 check(status.status===200&&status.body.status==="closed"&&status.body.quote_paise===100000);
 check(store.evidence("c",workId).length===9);check(store.list("c")[0].partsCost===70000);
 return n;
}
console.log("Boundary assertions passed:",await boundaryTest(gateway,createDatabaseAdapter,createStore,seed));
