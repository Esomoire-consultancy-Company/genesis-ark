// GEN-SVC-017: planning-only reference catalogue, not a live registry or authority.
export const catalog={
  "version": "0.1",
  "status": "reference_only",
  "foundations": [
    "registry",
    "identity",
    "authority",
    "evidence",
    "transaction",
    "tenant_isolation"
  ],
  "runtimes": [
    {
      "id": "material.v1",
      "maturity": "reference_tested",
      "dependencies": [
        "registry",
        "identity",
        "authority",
        "evidence",
        "transaction",
        "tenant_isolation"
      ]
    },
    {
      "id": "equipment.v1",
      "maturity": "proposed",
      "dependencies": [
        "registry",
        "identity",
        "authority",
        "evidence",
        "transaction",
        "tenant_isolation"
      ]
    },
    {
      "id": "work.v1",
      "maturity": "proposed",
      "dependencies": [
        "registry",
        "identity",
        "authority",
        "evidence",
        "transaction",
        "tenant_isolation"
      ]
    },
    {
      "id": "service.v1",
      "maturity": "proposed",
      "dependencies": [
        "registry",
        "identity",
        "authority",
        "evidence",
        "transaction",
        "tenant_isolation"
      ]
    },
    {
      "id": "custody.v1",
      "maturity": "proposed",
      "dependencies": [
        "registry",
        "identity",
        "authority",
        "evidence",
        "transaction",
        "tenant_isolation"
      ]
    },
    {
      "id": "commercial.v1",
      "maturity": "proposed",
      "dependencies": [
        "registry",
        "identity",
        "authority",
        "evidence",
        "transaction",
        "tenant_isolation"
      ]
    }
  ],
  "templates": [
    {
      "id": "home",
      "version": "0.1",
      "runtimes": [
        "equipment.v1",
        "service.v1",
        "custody.v1",
        "commercial.v1"
      ]
    },
    {
      "id": "office",
      "version": "0.1",
      "runtimes": [
        "equipment.v1",
        "work.v1",
        "service.v1",
        "commercial.v1"
      ]
    },
    {
      "id": "factory",
      "version": "0.1",
      "runtimes": [
        "material.v1",
        "equipment.v1",
        "work.v1",
        "service.v1",
        "custody.v1",
        "commercial.v1"
      ]
    },
    {
      "id": "warehouse",
      "version": "0.1",
      "runtimes": [
        "material.v1",
        "equipment.v1",
        "custody.v1",
        "commercial.v1"
      ]
    },
    {
      "id": "retail",
      "version": "0.1",
      "runtimes": [
        "material.v1",
        "service.v1",
        "custody.v1",
        "commercial.v1"
      ]
    },
    {
      "id": "engineering-lake",
      "version": "0.1",
      "runtimes": [
        "material.v1",
        "equipment.v1",
        "work.v1",
        "service.v1",
        "custody.v1",
        "commercial.v1"
      ]
    }
  ]
};
export function planProvisioning(catalog,request,evidence,now){
 const valid=x=>typeof x==="string"&&x.trim().length>0;
 const assert=(v,m)=>{if(!v)throw Error(m)};
 assert(request&&["estate","tenant","location","domain","template","version","door","network","policy","evidenceTarget"].every(k=>valid(request[k]))&&Number.isFinite(now),"invalid request");
 assert(["open","federated","private"].includes(request.network),"invalid network");
 assert(Array.isArray(request.runtimes)&&request.runtimes.length>0&&new Set(request.runtimes).size===request.runtimes.length,"invalid selection");
 assert(request.doorClass==="service","unsupported door class");
 const templates=catalog.templates.filter(t=>t.id===request.template&&t.version===request.version);
 assert(templates.length===1,"unknown or ambiguous template");
 const template=templates[0];
 assert(request.runtimes.every(r=>template.runtimes.includes(r)),"runtime outside template");
 const boundKeys=["estate","tenant","location","domain","template","version","door","network","policy","evidenceTarget"];
 const validEvidence=(kind,subject)=>{
 const matches=evidence.filter(e=>e.kind===kind&&e.subject===subject&&boundKeys.every(k=>e[k]===request[k]));
 return matches.length===1&&matches[0].verified===true&&matches[0].expiresAt>now&&valid(matches[0].ref);
 };
 const common=["location","operator","door","policy","evidence_target","template"];
 const missing=common.filter(k=>!validEvidence("binding",k));
 const rows=request.runtimes.map(id=>{
 const matches=catalog.runtimes.filter(r=>r.id===id);
 assert(matches.length===1,"unknown or ambiguous runtime");
 const r=matches[0],deps=r.dependencies.filter(d=>!validEvidence("foundation",d));
 const reasons=[...missing.map(x=>"binding:"+x),...deps.map(x=>"foundation:"+x)];
 if(!validEvidence("runtime_capability",id))reasons.push("capability:"+id);
 if(r.maturity!=="reference_tested")reasons.push("implementation_not_reference_tested");
 return {id,maturity:r.maturity,referencePlanEligible:reasons.length===0,reasons};
 });
 return {scope:Object.fromEntries(boundKeys.map(k=>[k,request[k]])),rows,referencePlanEligible:rows.every(r=>r.referencePlanEligible),productionApproved:false,activated:false,manifestType:"reference_plan_only"};
}
function tests(planProvisioning,catalog){
 const request={estate:"E",tenant:"T",location:"L",domain:"04",template:"factory",version:"0.1",door:"D",doorClass:"service",network:"private",policy:"P",evidenceTarget:"R",runtimes:["material.v1"]};
 const records=[...["location","operator","door","policy","evidence_target","template"].map(subject=>({kind:"binding",subject})),...catalog.foundations.map(subject=>({kind:"foundation",subject})),{kind:"runtime_capability",subject:"material.v1"}].map(e=>({...request,...e,ref:e.kind+":"+e.subject,verified:true,expiresAt:200}));
 let n=0;const check=v=>{if(!v)throw Error("assertion "+(n+1));n++};
 const run=(patch={},ev=records,t=100)=>planProvisioning(catalog,{...request,...patch},ev,t);
 const deny=p=>{let b=false;try{run(p)}catch{b=true}check(b)};
 const a=run();check(a.referencePlanEligible);check(!a.activated);check(!a.productionApproved);check(a.rows.length===1);
 check(!run({},records.slice(1)).referencePlanEligible);
 check(!run({},records,200).referencePlanEligible);
 check(!run({tenant:"X"}).referencePlanEligible);
 check(!run({estate:"X"}).referencePlanEligible);
 check(!run({location:"X"}).referencePlanEligible);
 check(!run({policy:"X"}).referencePlanEligible);
 check(!run({evidenceTarget:"X"}).referencePlanEligible);
 check(!run({network:"open"}).referencePlanEligible);
 check(!run({},[...records,records[0]]).referencePlanEligible);
 check(!run({},records.map(e=>({...e,verified:false}))).referencePlanEligible);
 check(!run({},records.filter(e=>e.kind!=="runtime_capability")).referencePlanEligible);
 check(!run({runtimes:["material.v1","equipment.v1"]}).referencePlanEligible);
 check(run({runtimes:["material.v1","equipment.v1"]}).rows[0].referencePlanEligible);
 deny({template:"home"});deny({version:"9"});deny({network:"public"});deny({doorClass:"back"});deny({runtimes:["material.v1","material.v1"]});deny({runtimes:[]});deny({runtimes:["unknown"]});
 return n;
}
export function runProvisioningTests(){return tests(planProvisioning,catalog);}
