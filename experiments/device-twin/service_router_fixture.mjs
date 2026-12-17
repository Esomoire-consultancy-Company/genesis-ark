// GEN-SERVICE-001 R0.2 — fixture-only case routing, not live authorization or diagnosis.
// Run: node experiments/device-twin/service_router_fixture.mjs
// Production authority must be obtained independently and verified server-side; never trust caller-provided authority.

function routeCase(r,a,now){
 const deny=reason=>({mode:"synthetic",status:"DENIED_FIXTURE",reason});
 const catalog={device_health:["READ_HEALTH","device","L0_HEALTH"],subscription_review:["READ_ENTITLEMENT","account","L0_SUBSCRIPTIONS"],backup_recovery:["REQUEST_RECOVERY","device","L1_SUPPORT"],software_fault:["REPORT_DEFECT","device","L2_TECHNICAL"],field_repair:["REQUEST_FIELD_SERVICE","device","L2_FIELD"],office_provisioning:["REQUEST_PROVISIONING","location","L2_PROVISIONING",true],employee_onboarding:["REQUEST_ONBOARDING","account","L2_ADMIN",true],cloud_expense_review:["READ_COST","account","L1_CLOUD",true],vehicle_diagnostics:["READ_HEALTH","device","L2_MOBILITY"]};
 if(!r||!a||r.mode!=="synthetic"||a.mode!=="synthetic"||!Number.isSafeInteger(now))return deny("FIXTURE_ONLY");
 if(!["DigitalMe","VCloud"].includes(r.context)||r.context!==a.context)return deny("EXPLICIT_CONTEXT_REQUIRED");
 if(["actorId","accountId","caseId","targetId"].some(k=>typeof r[k]!=="string"||!/^fixture-[a-z0-9-]{1,80}$/.test(r[k])))return deny("INVALID_FIXTURE_ID");
 if(r.actorId!==a.actorId||r.accountId!==a.accountId)return deny("ACCOUNT_SCOPE");
 if(!Number.isSafeInteger(a.validFrom)||!Number.isSafeInteger(a.expiresAt)||a.validFrom>now||now>=a.expiresAt||a.revoked!==false||a.decision!=="ALLOW")return deny("NO_CURRENT_MANDATE");
 if(typeof r.matter!=="string"||!Object.prototype.hasOwnProperty.call(catalog,r.matter))return deny("UNKNOWN_MATTER");
 const [verb,scope,route,enterpriseOnly]=catalog[r.matter];
 if((enterpriseOnly&&r.context!=="VCloud")||!Array.isArray(a.verbs)||!a.verbs.includes(verb))return deny("VERB_SCOPE");
 if(!Array.isArray(a.targets)||!a.targets.some(t=>t&&t.id===r.targetId&&t.scope===scope&&t.accountId===r.accountId))return deny("TARGET_SCOPE");
 return {mode:"synthetic",status:"ROUTED_FIXTURE",caseId:r.caseId,context:r.context,accountId:r.accountId,verb,route,caseState:"TRIAGE_PENDING",externalDispatch:false,operationalEffect:false,customerStatus:"Request routed for review in simulation"};
}

function qualify(){
 const now=1000,r={mode:"synthetic",context:"DigitalMe",actorId:"fixture-user",accountId:"fixture-personal",caseId:"fixture-case",targetId:"fixture-phone",matter:"device_health"};
 const a={mode:"synthetic",context:"DigitalMe",actorId:r.actorId,accountId:r.accountId,decision:"ALLOW",revoked:false,validFrom:900,expiresAt:1100,verbs:["READ_HEALTH","REPORT_DEFECT","REQUEST_FIELD_SERVICE","REQUEST_RECOVERY","READ_ENTITLEMENT"],targets:[{id:"fixture-phone",scope:"device",accountId:r.accountId},{id:r.accountId,scope:"account",accountId:r.accountId}]};
 const e={...a,context:"VCloud",accountId:"fixture-company",verbs:["REQUEST_PROVISIONING","REQUEST_ONBOARDING","READ_COST","READ_HEALTH","REPORT_DEFECT"],targets:[{id:"fixture-office",scope:"location",accountId:"fixture-company"},{id:"fixture-company",scope:"account",accountId:"fixture-company"},{id:"fixture-laptop",scope:"device",accountId:"fixture-company"}]};
 const er={...r,context:"VCloud",accountId:e.accountId,targetId:"fixture-office",matter:"office_provisioning"};
 const results=[];
 function test(name,req,auth,expected,field="status",time=now){const out=routeCase(req,auth,time);if(out[field]!==expected)throw Error(name+": "+JSON.stringify(out));results.push({name,pass:true});}
 const D="DENIED_FIXTURE";
 test("personal health",r,a,"L0_HEALTH","route");
 test("personal subscription",{...r,matter:"subscription_review",targetId:r.accountId},a,"L0_SUBSCRIPTIONS","route");
 test("backup human support",{...r,matter:"backup_recovery"},a,"L1_SUPPORT","route");
 test("software fault",{...r,matter:"software_fault"},a,"L2_TECHNICAL","route");
 test("field repair",{...r,matter:"field_repair"},a,"L2_FIELD","route");
 test("enterprise office",er,e,"L2_PROVISIONING","route");
 test("enterprise employee",{...er,matter:"employee_onboarding",targetId:e.accountId},e,"L2_ADMIN","route");
 test("enterprise expenses",{...er,matter:"cloud_expense_review",targetId:e.accountId},e,"L1_CLOUD","route");
 test("vehicle read-only",{...r,matter:"vehicle_diagnostics"},a,"L2_MOBILITY","route");
 test("missing context",{...r,context:undefined},a,D);
 test("personal to enterprise crossover",er,a,D);
 test("wrong enterprise",{...er,accountId:"fixture-other-company"},e,D);
 test("wrong actor",{...r,actorId:"fixture-other-user"},a,D);
 test("unbound target",{...r,targetId:"fixture-other-phone"},a,D);
 test("wrong target scope",{...r,targetId:r.accountId},a,D);
 test("wrong target tenant",r,{...a,targets:[{id:r.targetId,scope:"device",accountId:"fixture-other"}]},D);
 test("personal employee request",{...r,matter:"employee_onboarding"},a,D);
 test("expired mandate",r,a,D,"status",1100);
 test("future mandate",r,{...a,validFrom:1001},D);
 test("revoked mandate",r,{...a,revoked:true},D);
 test("negative decision",r,{...a,decision:"DENY"},D);
 test("missing verb",r,{...a,verbs:[]},D);
 test("unregistered vehicle action",{...r,matter:"vehicle_unlock"},a,D);
 test("prototype property",{...r,matter:"constructor"},a,D);
 test("live mode",{...r,mode:"live"},a,D);
 test("nonfixture identifier",{...r,caseId:"customer-123"},a,D);
 test("untrusted route ignored",{...r,route:"DEPLOY_NOW"},a,"L0_HEALTH","route");
 test("no external dispatch",r,a,false,"externalDispatch");
 test("no operational effect",er,e,false,"operationalEffect");
 test("no premature closure",r,a,"TRIAGE_PENDING","caseState");
 return results;
}

console.log(JSON.stringify({mode:'synthetic',results:qualify()},null,2));
