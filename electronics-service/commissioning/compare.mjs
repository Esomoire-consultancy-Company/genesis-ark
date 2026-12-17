// GEN-SVC-019: planning comparison, not live commissioning or activation.
import {readFileSync} from "node:fs";
export function requirements(manifest){
 const p=manifest.physical,d=manifest.digital,w=manifest.workflow,g=manifest.governance,c=manifest.commercial,s=manifest.scope;
 const rows=[];
 const add=(kind,id,expected,owner)=>rows.push({key:kind+":"+id,kind,expected,owner});
 for(const r of p.rooms)add("room",r.id,{areaSqFt:r.areaSqFt},"architect");
 for(const a of p.assets)add("asset",a.id,{room:a.room,specRef:a.specRef,ownerRef:a.ownerRef,maintenanceRef:a.maintenanceRef},"merchandising");
 for(const t of p.stages)add("stage",t.id,{room:t.room,face:t.face,positionRef:t.positionRef},"post_projects");
 for(const f of d.faces)add("face",f.id,{room:f.room,asset:f.asset},"developer");
 for(const door of d.doors)add("door",door.id,{room:door.room,kind:door.kind,visibility:door.visibility,...(door.kind==="back"?{activation:door.activation,authorizationRef:door.authorizationRef}:{})},"developer");
 for(const rt of s.runtimes)add("runtime",rt,{runtime:rt,template:s.template,version:s.version},"developer");
 for(const f of w.flows)add("workflow",f.id,{room:f.room,role:f.role,runtime:f.runtime,verb:f.verb,grammarRef:f.grammarRef,evidenceType:f.evidenceType},"synnergyze");
 for(const r of g.roles)add("role",r.id,{capabilityRef:r.capabilityRef},"operator");
 for(const i of c.items)add("commercial",i.id,{qty:i.qty,unitPaise:i.unitPaise,category:i.category},"finance");
 for(const [id,ref,owner] of [["property",p.propertyRef,"architect"],["survey",p.surveyRef,"architect"],["safety",p.safetyRef,"architect"],["backend",d.backendRef,"developer"],["network",d.networkRef,"developer"],["identity",d.identityRef,"developer"],["authority",d.authorityRef,"developer"],["river_delivery",d.evidenceRef,"developer"],["retention",g.retentionRef,"operator"],["revocation",g.revocationRef,"operator"],["handback",g.handbackRef,"post_projects"],["assurance",g.assuranceRef,"sentinel"],["operator",g.operatorRef,"operator"],["mandate",c.mandateRef,"finance"]])add("gate",id,{ref},""+owner);
 if(new Set(rows.map(r=>r.key)).size!==rows.length)throw Error("duplicate design key");
 return rows;
}
function canonical(x){
 if(x===null||typeof x!=="object")return JSON.stringify(x);
 if(Array.isArray(x))return "["+x.map(canonical).join(",")+"]";
 return "{"+Object.keys(x).sort().map(k=>JSON.stringify(k)+":"+canonical(x[k])).join(",")+"}";
}
export function assess(manifest,observations,now){
 const need=(v,m)=>{if(!v)throw Error(m)};
 const str=x=>typeof x==="string"&&x.trim().length>0;
 need(manifest&&str(manifest.id)&&Number.isSafeInteger(manifest.revision)&&manifest.revision>0&&Array.isArray(observations)&&Number.isFinite(now),"invalid baseline or observations");
 const rows=requirements(manifest),fp=canonical(manifest),s=manifest.scope;
 const scoped=o=>o.manifestId===manifest.id&&o.revision===manifest.revision&&o.baseline===fp&&["estate","tenant","location"].every(k=>o[k]===s[k]);
 const relevant=observations.filter(scoped);
 const unknown=relevant.filter(o=>!rows.some(r=>r.key===o.key)).map(o=>o.key);
 const results=rows.map(r=>{
 const matches=relevant.filter(o=>o.key===r.key);
 let status="missing",actual=null,ref=null;
 if(matches.length>1)status="conflicting";
 if(matches.length===1){
 const o=matches[0];actual=o.actual??null;ref=o.ref??null;
 if(o.result==="failed")status="failed";
 else if(o.verified!==true||o.result!=="passed"||!str(o.ref)||!str(o.installer)||!str(o.reviewer)||o.installer===o.reviewer||!Number.isFinite(o.expiresAt)||o.expiresAt<=now)status="unverified";
 else status=canonical(actual)===canonical(r.expected)?"matched":"deviation";
 }
 return {...r,status,actual,ref};
 });
 const totals=Object.fromEntries(["matched","missing","conflicting","failed","unverified","deviation"].map(k=>[k,results.filter(r=>r.status===k).length]));
 const complete=totals.matched===rows.length&&unknown.length===0;
 return {manifestId:manifest.id,revision:manifest.revision,required:rows.length,totals,unexpectedKeys:unknown,ignoredOutOfScope:observations.length-relevant.length,rows:results,referenceComparisonComplete:complete,productionApproved:false,activated:false};
}
export function runTests(manifest){
 const baseline=canonical(manifest),scope=manifest.scope;
 const rows=requirements(manifest);
 const ev=rows.map(r=>({manifestId:manifest.id,revision:manifest.revision,baseline,estate:scope.estate,tenant:scope.tenant,location:scope.location,key:r.key,actual:r.expected,result:"passed",verified:true,ref:"synthetic:"+r.key,installer:"installer",reviewer:"reviewer",expiresAt:200}));
 let n=0;const check=v=>{if(!v)throw Error("assertion "+(n+1));n++};const run=(obs=ev,m=manifest,t=100)=>assess(m,obs,t);
 const a=run();check(a.referenceComparisonComplete);check(a.totals.matched===rows.length);check(!a.productionApproved);check(!a.activated);
 check(run([]).totals.missing===rows.length);
 check(run(ev.slice(1)).totals.missing===1);
 check(run([...ev,ev[0]]).totals.conflicting===1);
 const change=p=>[{...ev[0],...p},...ev.slice(1)];
 check(run(change({actual:{areaSqFt:1}})).totals.deviation===1);
 check(!run(change({actual:{areaSqFt:1}})).referenceComparisonComplete);
 check(run(change({result:"failed"})).totals.failed===1);
 check(run(change({reviewer:"installer"})).totals.unverified===1);
 check(run(change({verified:false})).totals.unverified===1);
 check(run(change({expiresAt:100})).totals.unverified===1);
 check(run(change({expiresAt:Infinity})).totals.unverified===1);
 check(run(change({ref:""})).totals.unverified===1);
 check(run(change({tenant:"other"})).totals.missing===1);
 check(run(change({location:"other"})).ignoredOutOfScope===1);
 check(run(change({revision:99})).totals.missing===1);
 check(run(ev,{...manifest,revision:manifest.revision+1}).totals.missing===rows.length);
 check(run(ev,{...manifest,status:"changed"}).totals.missing===rows.length);
 check(!run([...ev,{...ev[0],key:"asset:unexpected"}]).referenceComparisonComplete);
 check(run([...ev,{...ev[0],key:"asset:unexpected"}]).unexpectedKeys.length===1);
 const line=ev.find(x=>x.key.startsWith("commercial:"));
 check(run(ev.map(x=>x===line?{...x,actual:{...x.actual,unitPaise:x.actual.unitPaise+100}}:x)).totals.deviation===1);
 check(run(ev,manifest,200).totals.unverified===rows.length);
 return n;
}
export function runCommissioningTests(){return runTests(JSON.parse(readFileSync(new URL("../manifest/example-electronics.json",import.meta.url),"utf8")));}
