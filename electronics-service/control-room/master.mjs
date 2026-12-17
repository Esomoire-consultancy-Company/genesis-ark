// GEN-SVC-013: reference release-readiness and financial reconciliation, never activates or posts funds.
export function readiness(input){
 const need=(v,m)=>{if(!v)throw Error(m)};
 const str=x=>typeof x==="string"&&x.trim().length>0;
 need(input&&str(input.tenant)&&str(input.location)&&str(input.release)&&Number.isFinite(input.now)&&Array.isArray(input.records),"invalid scope");
 const gates=["database_execution","identity_policy","browser_acceptance","evidence_delivery","partner_qualification","site_safety","commercial_approval","warranty_contract","stock_reconciliation","recovery_compliance","operator_acceptance","sentinel_release"];
 const rows=gates.map(gate=>{
 const records=input.records.filter(r=>r.tenant===input.tenant&&r.location===input.location&&r.release===input.release&&r.gate===gate);
 if(records.length!==1)return {gate,status:records.length?"conflicting":"missing"};
 const r=records[0];
 if(r.status==="blocked")return {gate,status:"blocked"};
 if(r.status!=="accepted"||r.verified!==true||!str(r.ref)||!str(r.reviewer)||!Number.isFinite(r.expiresAt)||r.expiresAt<=input.now)return {gate,status:"unverified"};
 return {gate,status:"accepted",ref:r.ref};
 });
 return {tenant:input.tenant,location:input.location,release:input.release,accepted:rows.filter(r=>r.status==="accepted").length,total:rows.length,eligibleForActivationReview:rows.every(r=>r.status==="accepted"),activated:false,rows};
}
export function reconcile(input){
 const need=(v,m)=>{if(!v)throw Error(m)};
 const str=x=>typeof x==="string"&&x.trim().length>0;
 const safe=x=>{need(Number.isSafeInteger(x),"amount overflow");return x};
 need(input&&str(input.tenant)&&str(input.product)&&str(input.period)&&["synthetic","verified_field"].includes(input.sourceClass)&&Array.isArray(input.entries),"invalid scope");
 const categories=["new_sales","service_revenue","spares_revenue","refurbished_sales","manufacturing_cost","distribution_cost","warranty_cost","paid_service_cost","spares_cogs","refurbishment_cost","supplier_recovery","allocated_overhead","closing_warranty_provision","closing_inventory","capital_expenditure"];
 const totals=Object.fromEntries(categories.map(k=>[k,0]));
 const ids=new Set(),refs=new Set();
 for(const e of input.entries){
 need(e.tenant===input.tenant&&e.product===input.product&&e.period===input.period,"entry outside scope");
 need(str(e.id)&&str(e.ledgerRef)&&!ids.has(e.id)&&!refs.has(e.ledgerRef),"duplicate or missing ledger line");
 need(Object.hasOwn(totals,e.category)&&Number.isSafeInteger(e.paise)&&e.paise>=0&&e.reconciled===true,"invalid or unreconciled entry");
 ids.add(e.id);refs.add(e.ledgerRef);totals[e.category]=safe(totals[e.category]+e.paise);
 }
 const sum=ks=>ks.reduce((n,k)=>safe(n+totals[k]),0);
 const revenue=sum(["new_sales","service_revenue","spares_revenue","refurbished_sales"]);
 const grossCost=sum(["manufacturing_cost","distribution_cost","warranty_cost","paid_service_cost","spares_cogs","refurbishment_cost","allocated_overhead"]);
 need(totals.supplier_recovery<=totals.warranty_cost,"recovery exceeds scoped warranty cost");
 const netCost=safe(grossCost-totals.supplier_recovery);
 return {tenant:input.tenant,product:input.product,period:input.period,sourceClass:input.sourceClass,totals,revenuePaise:revenue,netCostPaise:netCost,modeledContributionPaise:safe(revenue-netCost),closingWarrantyProvisionPaise:totals.closing_warranty_provision,closingInventoryPaise:totals.closing_inventory,capitalExpenditurePaise:totals.capital_expenditure,warning:"Management scenario, not statutory profit or cash flow. No accounting entry or payment created."};
}
function test(readiness,reconcile){
 let n=0;const check=v=>{if(!v)throw Error("assertion "+(n+1));n++};const deny=f=>{let b=false;try{f()}catch{b=true}check(b)};
 const scope={tenant:"T",location:"L",release:"R1",now:100};
 const gateNames=["database_execution","identity_policy","browser_acceptance","evidence_delivery","partner_qualification","site_safety","commercial_approval","warranty_contract","stock_reconciliation","recovery_compliance","operator_acceptance","sentinel_release"];
 const records=gateNames.map(gate=>({...scope,gate,status:"accepted",verified:true,ref:gate+"-evidence",reviewer:"reviewer",expiresAt:200}));
 const r=p=>readiness({...scope,records,...p});
 check(r().accepted===12);check(r().eligibleForActivationReview);check(!r().activated);
 check(!r({records:records.slice(1)}).eligibleForActivationReview);
 check(r({records:[...records,records[0]]}).rows[0].status==="conflicting");
 check(r({records:records.map(e=>e.gate==="database_execution"?{...e,status:"blocked"}:e)}).rows[0].status==="blocked");
 check(!r({location:"X"}).eligibleForActivationReview);
 check(!r({release:"R2"}).eligibleForActivationReview);
 check(!r({now:200}).eligibleForActivationReview);
 check(!r({records:records.map(e=>({...e,verified:false}))}).eligibleForActivationReview);
 const s={tenant:"T",product:"P",period:"Q1",sourceClass:"synthetic"};
 const entries=[["new_sales",2000000],["manufacturing_cost",1200000],["distribution_cost",100000],["warranty_cost",60000],["supplier_recovery",10000],["service_revenue",30000],["paid_service_cost",15000],["closing_warranty_provision",60000],["closing_inventory",250000],["capital_expenditure",500000]].map(([category,paise],i)=>({...s,id:"E"+i,ledgerRef:"L"+i,category,paise,reconciled:true}));
 const c=p=>reconcile({...s,entries,...p});
 const v=c();check(v.revenuePaise===2030000);check(v.netCostPaise===1365000);check(v.modeledContributionPaise===665000);check(v.closingWarrantyProvisionPaise===60000);check(v.closingInventoryPaise===250000);check(v.capitalExpenditurePaise===500000);
 deny(()=>c({entries:[...entries,entries[0]]}));deny(()=>c({entries:[...entries,{...entries[0],id:"NEW"}]}));deny(()=>c({entries:[{...entries[0],tenant:"X"}]}));deny(()=>c({entries:[{...entries[0],reconciled:false}]}));deny(()=>c({entries:[{...entries[0],paise:-1}]}));deny(()=>c({entries:[entries[4]]}));deny(()=>c({entries:[{...entries[0],category:"bad"}]}));
 return n;
}
export function runControlRoomTests(){return test(readiness,reconcile);}
