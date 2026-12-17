// GEN-SVC-008: scoped cohort statistics. Inputs must be authorized and reconciled by trusted ingestion; labels are not evidence.
export function analyze(input){
 const require=(v,m)=>{if(!v)throw Error(m)};
 const str=x=>typeof x==="string"&&x.trim().length>0;
 const day=x=>Number.isSafeInteger(x)&&x>=0;
 const money=x=>Number.isSafeInteger(x)&&x>=0;
 const add=(a,b)=>{const n=a+b;require(Number.isSafeInteger(n),"integer overflow");return n};
 const sum=(xs,f)=>xs.reduce((a,x)=>add(a,f(x)),0);
 const rate=(n,d)=>d? n/d:null;
 require(input&&str(input.tenant)&&str(input.brand)&&["synthetic","verified_field"].includes(input.sourceClass),"scope/source missing");
 require(day(input.asOfDay)&&Number.isInteger(input.horizonDays)&&input.horizonDays>0&&input.horizonDays<=3650,"invalid observation window");
 require(Array.isArray(input.devices)&&Array.isArray(input.cases),"missing inputs");
 const {tenant,brand,asOfDay,horizonDays}=input;
 const devices=new Map(),cases=new Set(),groups=new Map();
 for(const d of input.devices){
  require(d.tenant===tenant&&d.brand===brand&&str(d.id)&&!devices.has(d.id)&&str(d.model)&&str(d.batch)&&day(d.soldDay)&&day(d.observedThroughDay)&&d.soldDay<=d.observedThroughDay&&d.observedThroughDay<=asOfDay&&day(d.warrantyDays)&&d.warrantyDays>0&&typeof d.complete==="boolean","invalid/duplicate device or scope");
  devices.set(d.id,d);
  const key=JSON.stringify([d.model,d.batch]);
  if(!groups.has(key))groups.set(key,{model:d.model,batch:d.batch,devices:[],cases:[]});
  groups.get(key).devices.push(d);
 }
 for(const c of input.cases){
  require(c.tenant===tenant&&c.brand===brand&&str(c.id)&&!cases.has(c.id)&&devices.has(c.deviceId),"invalid/duplicate case or scope");cases.add(c.id);
  const d=devices.get(c.deviceId);
  require(day(c.openDay)&&c.openDay>=d.soldDay&&c.openDay<=d.observedThroughDay&&str(c.component)&&str(c.supplierBatch)&&["accepted","rejected","pending","not_claimed"].includes(c.warranty)&&["failure","maintenance","installation"].includes(c.kind),"invalid case attributes");
  if(c.warranty==="accepted")require(c.openDay<d.soldDay+d.warrantyDays,"accepted claim outside stated coverage");
  require(c.closeDay===null||(day(c.closeDay)&&c.closeDay>=c.openDay&&c.closeDay<=d.observedThroughDay),"invalid closure");
  for(const k of ["partsPaise","labourPaise","logisticsPaise","otherPaise","recoveredPaise","technicianMinutes","partsUnits"])require(money(c[k]),"invalid cost or quantity");
  const gross=sum(["partsPaise","labourPaise","logisticsPaise","otherPaise"],k=>c[k]);
  require(c.recoveredPaise<=gross,"recovery exceeds recorded cost");
  groups.get(JSON.stringify([d.model,d.batch])).cases.push({...c,gross,net:gross-c.recoveredPaise});
 }
 return {tenant,brand,sourceClass:input.sourceClass,horizonDays,asOfDay,groups:[...groups.values()].map(g=>{
  const mature=g.devices.filter(d=>d.complete&&d.observedThroughDay>=d.soldDay+horizonDays-1&&d.warrantyDays>=horizonDays);
  const ids=new Set(mature.map(d=>d.id));
  const eligible=g.cases.filter(c=>ids.has(c.deviceId)&&c.openDay<devices.get(c.deviceId).soldDay+horizonDays);
  const claims=eligible.filter(c=>c.warranty==="accepted"), pending=eligible.filter(c=>c.warranty==="pending");
  const failure=eligible.filter(c=>c.kind==="failure");
  const closed=claims.filter(c=>c.closeDay!==null);
  const byComponent=new Map();
  for(const c of failure){const key=JSON.stringify([c.component,c.supplierBatch]);if(!byComponent.has(key))byComponent.set(key,{component:c.component,supplierBatch:c.supplierBatch,cases:0,netPaise:0,partsUnits:0});const x=byComponent.get(key);x.cases++;x.netPaise=add(x.netPaise,c.net);x.partsUnits=add(x.partsUnits,c.partsUnits);}
  const repeatBase=failure.filter(c=>c.closeDay!==null&&c.closeDay+30<=devices.get(c.deviceId).soldDay+horizonDays-1);
  const repeats=repeatBase.filter(c=>failure.some(x=>x.id!==c.id&&x.deviceId===c.deviceId&&x.component===c.component&&x.openDay>c.closeDay&&x.openDay<=c.closeDay+30));
  const gross=sum(claims,c=>c.gross),recovery=sum(claims,c=>c.recoveredPaise),net=gross-recovery;
  return {model:g.model,batch:g.batch,registeredDevices:g.devices.length,eligibleDevices:mature.length,excludedDevices:g.devices.length-mature.length,acceptedClaims:claims.length,pendingClaims:pending.length,openAcceptedClaims:claims.length-closed.length,uniqueClaimDevices:new Set(claims.map(c=>c.deviceId)).size,claimsPerDevice:rate(claims.length,mature.length),claimDeviceRate:rate(new Set(claims.map(c=>c.deviceId)).size,mature.length),observedFailureDeviceRate:rate(new Set(failure.map(c=>c.deviceId)).size,mature.length),grossWarrantyPaise:gross,recoveredWarrantyPaise:recovery,netWarrantyPaise:net,recordedNetPerEligibleDevicePaise:rate(net,mature.length),meanClosedClaimNetPaise:rate(sum(closed,c=>c.net),closed.length),serviceTechnicianMinutes:sum(eligible,c=>c.technicianMinutes),servicePartsUnits:sum(eligible,c=>c.partsUnits),repeatEligibleCases:repeatBase.length,repeatCases:repeats.length,repeatCaseRate:rate(repeats.length,repeatBase.length),componentIncidentMix:[...byComponent.values()],warning:"Recorded costs as of cutoff, not ultimate liability; component incident mix is not component failure rate."};
 })};
}
function test(analyze){
 const tenant="T",brand="Genesis-demo";const mk=(id,extra={})=>({tenant,brand,id,model:"Phone",batch:"B1",soldDay:0,observedThroughDay:100,warrantyDays:365,complete:true,...extra});
 const cs=(id,deviceId,extra={})=>({tenant,brand,id,deviceId,openDay:10,closeDay:12,component:"BAT",supplierBatch:"S1",warranty:"accepted",kind:"failure",partsPaise:70000,labourPaise:30000,logisticsPaise:0,otherPaise:0,recoveredPaise:20000,technicianMinutes:60,partsUnits:1,...extra});
 const base={tenant,brand,sourceClass:"synthetic",asOfDay:100,horizonDays:90,devices:[mk("D1"),mk("D2"),mk("D3",{soldDay:80}),mk("D4",{complete:false})],cases:[cs("C1","D1"),cs("C2","D1",{openDay:25,closeDay:27}),cs("C3","D2",{openDay:50,closeDay:null,warranty:"pending"}),cs("C4","D3",{openDay:85,closeDay:86}),cs("C5","D2",{openDay:95,closeDay:96})]};
 let n=0;const check=v=>{if(!v)throw Error("assertion "+(n+1));n++};const rejects=p=>{let ok=false;try{analyze({...base,...p})}catch{ok=true}check(ok)};
 const g=analyze(base).groups[0];check(g.eligibleDevices===2);check(g.excludedDevices===2);check(g.acceptedClaims===2);check(g.uniqueClaimDevices===1);check(g.claimsPerDevice===1);check(g.claimDeviceRate===0.5);check(g.pendingClaims===1);check(g.grossWarrantyPaise===200000);check(g.recoveredWarrantyPaise===40000);check(g.netWarrantyPaise===160000);check(g.recordedNetPerEligibleDevicePaise===80000);check(g.meanClosedClaimNetPaise===80000);check(g.repeatEligibleCases===2&&g.repeatCases===1);check(g.componentIncidentMix[0].cases===3);check(g.serviceTechnicianMinutes===180);check(g.observedFailureDeviceRate===1);check(analyze({...base,devices:[mk("D3",{soldDay:80})],cases:[]}).groups[0].claimDeviceRate===null);rejects({devices:[...base.devices,base.devices[0]]});rejects({cases:[...base.cases,base.cases[0]]});rejects({cases:[cs("C9","unknown")]});rejects({cases:[cs("C9","D1",{tenant:"X"})]});rejects({cases:[cs("C9","D1",{recoveredPaise:200000})]});rejects({cases:[cs("C9","D1",{labourPaise:-1})]});rejects({cases:[cs("C9","D1",{closeDay:5})]});check(analyze({...base,cases:[cs("C9","D1",{closeDay:null})]}).groups[0].meanClosedClaimNetPaise===null);return n;
}
export function runCohortTests(){return test(analyze);}
