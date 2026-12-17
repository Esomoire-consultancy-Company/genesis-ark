// GEN-SVC-009: scenario planner; no accounting or payment execution.
export function pilot(p){
 const integer=(x,min=0)=>Number.isSafeInteger(x)&&x>=min;
 for(const k of ["partners","jobsPerPartner","months"])if(!integer(p[k],1))throw Error("invalid volume");
 for(const k of ["monthlyFixedPaise","setupPaise","jobFeePaise","monthlyPartnerFeePaise","variableJobPaise","onboardingPaise","contingencyBps"])if(!integer(p[k]))throw Error("invalid cost");
 if(p.contingencyBps>10000)throw Error("invalid contingency");
 const safe=x=>{if(!Number.isSafeInteger(x))throw Error("overflow");return x};
 const jobs=safe(p.partners*p.jobsPerPartner*p.months);
 const revenue=safe(jobs*p.jobFeePaise+p.partners*p.months*p.monthlyPartnerFeePaise);
 const operating=safe(p.months*p.monthlyFixedPaise+jobs*p.variableJobPaise+p.partners*p.onboardingPaise+p.setupPaise);
 const contingency=safe(Math.ceil(safe(operating*p.contingencyBps)/10000));
 const required=safe(operating+contingency);
 const contribution=safe(p.jobsPerPartner*(p.jobFeePaise-p.variableJobPaise)+p.monthlyPartnerFeePaise);
 return {jobs,revenuePaise:revenue,operatingPaise:operating,contingencyPaise:contingency,grossFundingPaise:required,netFundingGapPaise:Math.max(0,required-revenue),monthlyContributionPerPartnerPaise:contribution,steadyStateBreakEvenPartners:contribution>0?Math.ceil(p.monthlyFixedPaise/contribution):null};
}
function test(pilot){const p={partners:3,jobsPerPartner:100,months:3,monthlyFixedPaise:11000000,setupPaise:30000000,jobFeePaise:4000,monthlyPartnerFeePaise:150000,variableJobPaise:1500,onboardingPaise:1000000,contingencyBps:1000};let n=0;const check=x=>{if(!x)throw Error("assertion "+(n+1));n++};const r=pilot(p);check(r.jobs===900);check(r.revenuePaise===4950000);check(r.operatingPaise===67350000);check(r.contingencyPaise===6735000);check(r.grossFundingPaise===74085000);check(r.netFundingGapPaise===69135000);check(r.steadyStateBreakEvenPartners===28);check(pilot({...p,jobFeePaise:0,monthlyPartnerFeePaise:0}).steadyStateBreakEvenPartners===null);let bad=false;try{pilot({...p,jobsPerPartner:-1})}catch{bad=true}check(bad);return n;}
export function runPilotTests(){return test(pilot);}
