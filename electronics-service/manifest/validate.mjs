// GEN-SVC-018 — planning-only deployment manifest validator.
import {catalog,planProvisioning} from "../runtime/provisioning.mjs";
export function validateManifest(m,catalog,planProvisioning,evidence,now){
 const issues=[];const need=(v,k)=>{if(!v)issues.push(k)};
 const str=x=>typeof x==="string"&&x.trim().length>0;
 const nat=x=>Number.isSafeInteger(x)&&x>=0;
 const arr=x=>Array.isArray(x)?x:[];
 const unique=(xs)=>xs.every(x=>str(x.id))&&new Set(xs.map(x=>x.id)).size===xs.length;
 const canon=x=>x===null||typeof x!=="object"?JSON.stringify(x):Array.isArray(x)?"["+x.map(canon).join(",")+"]":"{"+Object.keys(x).sort().map(k=>JSON.stringify(k)+":"+canon(x[k])).join(",")+"}";
 if(!m||typeof m!=="object"||!m.scope||!Array.isArray(evidence)||!Number.isFinite(now))throw Error("invalid manifest");
 const s=m.scope;
 need(str(m.id)&&nat(m.revision)&&m.revision>0&&m.schemaVersion==="0.1"&&m.status==="draft","manifest_identity");
 const p=m.physical||{},d=m.digital||{},g=m.governance||{},c=m.commercial||{},w=m.workflow||{};
 const rooms=arr(p.rooms),assets=arr(p.assets),stages=arr(p.stages),faces=arr(d.faces),doors=arr(d.doors),roles=arr(g.roles),flows=arr(w.flows),items=arr(c.items);
 const all=[...rooms,...assets,...stages,...faces,...doors,...roles,...flows,...items];
 need(unique(all),"duplicate_or_missing_object_id");
 need(str(p.propertyRef)&&str(p.surveyRef)&&str(p.safetyRef)&&nat(p.areaSqFt)&&p.areaSqFt>0&&rooms.length>0,"physical_scope");
 let area=0;for(const r of rooms){need(str(r.name)&&nat(r.areaSqFt)&&r.areaSqFt>0,"room_invalid");area+=r.areaSqFt||0;}
 need(Number.isSafeInteger(area)&&area===p.areaSqFt,"area_reconciliation");
 for(const a of assets)need(rooms.some(r=>r.id===a.room)&&str(a.specRef)&&str(a.ownerRef)&&str(a.maintenanceRef),"asset_binding");
 for(const f of faces)need(rooms.some(r=>r.id===f.room)&&assets.some(a=>a.id===f.asset&&a.room===f.room),"face_binding");
 for(const t of stages)need(rooms.some(r=>r.id===t.room)&&faces.some(f=>f.id===t.face&&f.room===t.room)&&str(t.positionRef),"stage_binding");
 need(doors.some(x=>x.id===s.door&&x.kind==="service"&&x.visibility===s.network),"service_door_binding");
 for(const door of doors){need(rooms.some(r=>r.id===door.room)&&["open","federated","private"].includes(door.visibility)&&["service","back"].includes(door.kind),"door_binding");if(door.kind==="back")need(door.visibility==="private"&&door.activation==="on_location"&&str(door.authorizationRef),"back_door_policy");}
 need(str(d.backendRef)&&str(d.networkRef)&&str(d.identityRef)&&str(d.authorityRef)&&str(d.evidenceRef)&&d.evidenceRef===s.evidenceTarget,"digital_binding");
 need(roles.length>0&&roles.every(r=>str(r.capabilityRef)),"role_binding");
 need(flows.length>0,"workflow_empty");
 for(const f of flows)need(rooms.some(r=>r.id===f.room)&&roles.some(r=>r.id===f.role)&&arr(s.runtimes).includes(f.runtime)&&str(f.verb)&&str(f.grammarRef)&&str(f.evidenceType),"workflow_binding");
 need(str(w.domainGrammarRef)&&str(c.currency)&&c.currency==="INR"&&str(c.rateVersion)&&str(c.exclusions)&&str(c.mandateRef)&&items.length>0,"commercial_binding");
 let subtotal=0;
 for(const i of items){need(str(i.description)&&nat(i.qty)&&i.qty>0&&nat(i.unitPaise)&&["capex","setup","recurring"].includes(i.category),"commercial_line");const value=i.qty*i.unitPaise;need(nat(value),"commercial_line_overflow");subtotal+=value||0;}
 need(nat(subtotal)&&nat(c.totalPaise)&&subtotal===c.totalPaise,"commercial_reconciliation");
 need(str(g.operatorRef)&&str(g.handbackRef)&&str(g.retentionRef)&&str(g.revocationRef)&&str(g.assuranceRef),"governance_binding");
 let runtimePlan=null;try{runtimePlan=planProvisioning(catalog,s,evidence,now);}catch(e){issues.push("runtime_plan_invalid");}
 if(runtimePlan&&!runtimePlan.referencePlanEligible)issues.push("runtime_dependencies_or_maturity");
 // The digest is a canonical text fixture, not a cryptographic signature.
 const fingerprint=canon(m);
 const sections=["physical","digital","workflow","commercial","governance","operator_acceptance"];
 const review=sections.map(subject=>{const es=evidence.filter(e=>e.kind==="manifest_review"&&e.subject===subject&&e.manifestId===m.id&&e.revision===m.revision&&e.manifestFingerprint===fingerprint&&["estate","tenant","location"].every(k=>e[k]===s[k]));return {subject,accepted:es.length===1&&es[0].verified===true&&es[0].expiresAt>now&&str(es[0].ref)};});
 return {id:m.id,revision:m.revision,issues:[...new Set(issues)],review,runtimePlan,referenceReviewEligible:issues.length===0&&review.every(r=>r.accepted),productionApproved:false,activated:false,subtotalPaise:subtotal};
}
function test(validateManifest,catalog,planProvisioning){
 const s={estate:"E",tenant:"T",location:"L",domain:"04",template:"retail",version:"0.1",door:"D",doorClass:"service",network:"federated",policy:"P",evidenceTarget:"R",runtimes:["material.v1"]};
 const m={id:"M",revision:1,schemaVersion:"0.1",status:"draft",scope:s,physical:{propertyRef:"property",surveyRef:"survey",safetyRef:"safety",areaSqFt:100,rooms:[{id:"room",name:"Service",areaSqFt:100}],assets:[{id:"asset",room:"room",specRef:"spec",ownerRef:"owner",maintenanceRef:"maint"}],stages:[{id:"stage",room:"room",face:"face",positionRef:"position"}]},digital:{backendRef:"backend",networkRef:"network",identityRef:"identity",authorityRef:"policy",evidenceRef:"R",faces:[{id:"face",room:"room",asset:"asset"}],doors:[{id:"D",room:"room",kind:"service",visibility:"federated"}]},workflow:{domainGrammarRef:"grammar",flows:[{id:"flow",room:"room",role:"role",runtime:"material.v1",verb:"reserve",grammarRef:"grammar",evidenceType:"material"}]},commercial:{currency:"INR",rateVersion:"r1",exclusions:"tax",mandateRef:"mandate",items:[{id:"line",description:"bench",qty:2,unitPaise:10000,category:"capex"}],totalPaise:20000},governance:{operatorRef:"operator",handbackRef:"handback",retentionRef:"retention",revocationRef:"revoke",assuranceRef:"assurance",roles:[{id:"role",capabilityRef:"cap"}]}};
 const records=[...["location","operator","door","policy","evidence_target","template"].map(subject=>({kind:"binding",subject})),...catalog.foundations.map(subject=>({kind:"foundation",subject})),{kind:"runtime_capability",subject:"material.v1"}].map(e=>({...s,...e,verified:true,expiresAt:200,ref:e.kind+e.subject}));
 const canon=x=>x===null||typeof x!=="object"?JSON.stringify(x):Array.isArray(x)?"["+x.map(canon).join(",")+"]":"{"+Object.keys(x).sort().map(k=>JSON.stringify(k)+":"+canon(x[k])).join(",")+"}";
 const reviews=["physical","digital","workflow","commercial","governance","operator_acceptance"].map(subject=>({...s,kind:"manifest_review",subject,manifestId:m.id,revision:1,manifestFingerprint:canon(m),verified:true,expiresAt:200,ref:subject}));
 const ev=[...records,...reviews];let n=0;const check=v=>{if(!v)throw Error("assertion "+(n+1));n++};
 const run=(x=m,e=ev,t=100)=>validateManifest(x,catalog,planProvisioning,e,t);
 const ok=run();check(ok.referenceReviewEligible);check(!ok.activated);check(!ok.productionApproved);check(ok.subtotalPaise===20000);
 check(!run(m,records).referenceReviewEligible);check(!run(m,ev,200).referenceReviewEligible);check(!run(m,[...ev,reviews[0]]).referenceReviewEligible);
 check(!run({...m,revision:2}).referenceReviewEligible);
 const changed=(section,patch)=>({...m,[section]:{...m[section],...patch}});
 check(run(changed("physical",{areaSqFt:200})).issues.includes("area_reconciliation"));
 check(run(changed("physical",{assets:[{...m.physical.assets[0],room:"missing"}]})).issues.includes("asset_binding"));
 check(run(changed("physical",{stages:[{...m.physical.stages[0],face:"missing"}]})).issues.includes("stage_binding"));
 check(run(changed("digital",{faces:[{...m.digital.faces[0],asset:"missing"}]})).issues.includes("face_binding"));
 check(run(changed("digital",{doors:[...m.digital.doors,{id:"back",room:"room",kind:"back",visibility:"open"}]})).issues.includes("back_door_policy"));
 check(run(changed("digital",{evidenceRef:"other"})).issues.includes("digital_binding"));
 check(run(changed("workflow",{flows:[{...m.workflow.flows[0],runtime:"work.v1"}]})).issues.includes("workflow_binding"));
 check(run(changed("workflow",{flows:[{...m.workflow.flows[0],role:"missing"}]})).issues.includes("workflow_binding"));
 check(run(changed("commercial",{totalPaise:1})).issues.includes("commercial_reconciliation"));
 check(run(changed("commercial",{items:[{...m.commercial.items[0],qty:-1}]})).issues.includes("commercial_line"));
 check(run(changed("governance",{handbackRef:""})).issues.includes("governance_binding"));
 check(run(changed("governance",{roles:[{id:"room",capabilityRef:"x"}]})).issues.includes("duplicate_or_missing_object_id"));
 check(run({...m,scope:{...s,runtimes:["material.v1","service.v1"]}}).issues.includes("runtime_dependencies_or_maturity"));
 check(!run({...m,scope:{...s,tenant:"other"}}).referenceReviewEligible);
 check(!run(changed("commercial",{exclusions:"changed"})).referenceReviewEligible);
 return n;
}
export function runManifestTests(){return test(validateManifest,catalog,planProvisioning);}
