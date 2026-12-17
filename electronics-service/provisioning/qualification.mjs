// GEN-SVC-007: reference qualification gate. Verified records must be supplied by trusted server, not applicant.
export function qualify(packet,verified,now){
 const issues=[];const need=(x,c)=>{if(!x)issues.push(c)};
 const text=x=>typeof x==="string"&&x.trim().length>0;
 const ref=(r,kind,subject)=>{if(!text(r))return false;const e=verified.find(x=>x.ref===r);return !!e&&e.kind===kind&&e.subject===subject&&e.valid===true&&Number.isFinite(e.expiresAt)&&e.expiresAt>now};
 const money=x=>Number.isSafeInteger(x)&&x>=0;
 if(!packet||!Array.isArray(verified)||!Number.isFinite(now))throw Error("invalid inputs");
 const p=packet;
 need(text(p.tenant)&&text(p.location),"IDENTITY_MISSING");
 need(["open","federated","private"].includes(p.visibility),"VISIBILITY_INVALID");
 need(ref(p.businessRef,"business",p.tenant),"BUSINESS_UNVERIFIED");
 need(ref(p.locationRef,"location",p.location),"LOCATION_UNVERIFIED");
 need(ref(p.mandateRef,"mandate",p.tenant),"COMMERCIAL_MANDATE_UNVERIFIED");
 need(ref(p.policyRef,"policy",p.location),"WARDEN_POLICY_UNVERIFIED");
 need(ref(p.assuranceRef,"assurance",p.location),"SENTINEL_UNVERIFIED");
 need(ref(p.privacyRef,"privacy",p.location),"PRIVACY_UNVERIFIED");
 need(ref(p.safetyRef,"safety",p.location),"SAFETY_UNVERIFIED");
 need(ref(p.recoveryRef,"recovery",p.location),"RECOVERY_UNVERIFIED");
 const staff=Array.isArray(p.staff)?p.staff:[];
 const catalog=Array.isArray(p.catalog)?p.catalog:[];
 need(staff.length>0,"STAFF_MISSING");
 need(new Set(staff.map(s=>s.id)).size===staff.length,"STAFF_DUPLICATE");
 for(const s of staff){need(text(s.id)&&["reception","engineer","finance","warranty","technician","inventory","quality"].includes(s.role)&&s.location===p.location&&ref(s.credentialRef,"staff",s.id),"STAFF_UNVERIFIED");}
 for(const role of ["reception","engineer","finance","technician","inventory","quality"])need(staff.some(s=>s.role===role),"ROLE_MISSING_"+role);
 need(catalog.length>0,"CATALOG_EMPTY");
 need(new Set(catalog.map(c=>c.code)).size===catalog.length,"DUPLICATE_SERVICE_CODE");
 for(const c of catalog){
 need(text(c.code)&&text(c.brand)&&text(c.model)&&["diagnosis","installation","repair","maintenance"].includes(c.kind),"SERVICE_SCOPE_INVALID");
 need(money(c.labourPaise)&&money(c.visitPaise)&&text(c.taxRef)&&text(c.rateVersion),"RATE_INVALID");
 need(ref(c.qualificationRef,"capability",p.location+"/"+c.code),"CAPABILITY_UNVERIFIED");
 need(c.warranty===false||(c.warranty===true&&staff.some(s=>s.role==="warranty")&&ref(c.warrantyRef,"warranty",p.location+"/"+c.code)),"WARRANTY_UNAUTHORIZED");
 if(c.kind==="repair")need(ref(c.bomRef,"bom",p.location+"/"+c.code),"SERVICE_BOM_UNVERIFIED");
 }
 return {eligibleForReview:issues.length===0,issues:[...new Set(issues)],activation:"not_activated"};
}
function test(qualify){
 const now=1000;
 const records=[];
 const add=(kind,subject)=>{const ref=kind+":"+subject;records.push({ref,kind,subject,valid:true,expiresAt:2000});return ref};
 const p={tenant:"T",location:"L",visibility:"open",businessRef:add("business","T"),locationRef:add("location","L"),mandateRef:add("mandate","T"),policyRef:add("policy","L"),assuranceRef:add("assurance","L"),privacyRef:add("privacy","L"),safetyRef:add("safety","L"),recoveryRef:add("recovery","L"),staff:["reception","engineer","finance","technician","inventory","quality","warranty"].map(role=>({id:role,role,location:"L",credentialRef:add("staff",role)})),catalog:[{code:"BAT",brand:"Demo",model:"P1",kind:"repair",labourPaise:35000,visitPaise:0,taxRef:"demo-tax",rateVersion:"1",qualificationRef:add("capability","L/BAT"),warranty:true,warrantyRef:add("warranty","L/BAT"),bomRef:add("bom","L/BAT")} ]};
 let n=0;const check=v=>{if(!v)throw Error("assertion "+(n+1));n++};const q=(patch={},e=records)=>qualify({...p,...patch},e,now);
 check(q().eligibleForReview);check(q().activation==="not_activated");
 check(!q({businessRef:"self-asserted"}).eligibleForReview);
 check(!q({location:"another"}).eligibleForReview);
 check(!q({},records.map(x=>({...x,expiresAt:now}))).eligibleForReview);
 check(!q({visibility:"all"}).eligibleForReview);
 check(!q({staff:p.staff.filter(x=>x.role!=="quality")}).eligibleForReview);
 check(!q({staff:[...p.staff,p.staff[0]]}).eligibleForReview);
 check(!q({catalog:[{...p.catalog[0],labourPaise:-1}]}).eligibleForReview);
 check(!q({catalog:[{...p.catalog[0],warrantyRef:"missing"}]}).eligibleForReview);
 check(!q({catalog:[{...p.catalog[0],bomRef:"missing"}]}).eligibleForReview);
 check(!q({catalog:[]}).eligibleForReview);
 check(!q({staff:p.staff.map(s=>({...s,location:"elsewhere"}))}).eligibleForReview);
 check(!q({catalog:[p.catalog[0],p.catalog[0]]}).eligibleForReview);
 return n;
}
export function runQualificationTests(){return test(qualify);}
