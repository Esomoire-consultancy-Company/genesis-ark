// GEN-TWIN-001 R0.1 — isolated synthetic qualification; NO hardware, network, API, or production access.
// Run: node experiments/device-twin/qualification.mjs
// Reuse genesis.devices and genesis.environment_manifests after field/authority reconciliation.
// This evaluator is not an authorization engine, a signature verifier, a telemetry collector or live health evidence.
// No user IDs or device identifiers; fixture-only data. All seven checks must pass within freshness bounds.

function evaluateTwin(binding,observations,nowMs) {
  const required=["board","os","network","entitlement","warden","function","river"];
  const maxAgeMs=binding.maxAgeMs;
  if(binding.mode!=="synthetic" || !Number.isFinite(maxAgeMs) || maxAgeMs<=0 || !Number.isFinite(nowMs)) return {deviceId:binding.deviceId,status:"UNVERIFIED",checks:[],reason:"Synthetic-only evaluator; valid clock and freshness policy required"};
  const checks=required.map(check=>{
    const matching=observations.filter(o=>o.check===check&&o.mode==="synthetic"&&o.accountId===binding.accountId&&o.deviceId===binding.deviceId&&o.boardId===binding.boardId&&o.osProfile===binding.osProfile&&o.entitlementId===binding.entitlementId);
    if(!matching.length)return {check,state:"MISSING"};
    if(matching.some(o=>!Number.isFinite(o.observedAt)||!Number.isFinite(o.expiresAt)||o.observedAt>nowMs||o.expiresAt<=o.observedAt||typeof o.evidenceRef!=="string"||!o.evidenceRef.startsWith("fixture:")||o.evidenceRef.length<=8||!["PASS","FAIL","DENIED","UNAVAILABLE"].includes(o.result)))return {check,state:"INVALID"};
    const sorted=matching.slice().sort((a,b)=>b.observedAt-a.observedAt);
    const o=sorted[0];
    if(sorted.some((v,i)=>i>0&&v.observedAt===o.observedAt&&(v.result!==o.result||v.evidenceRef!==o.evidenceRef||v.expiresAt!==o.expiresAt)))return {check,state:"CONFLICT"};
    if(o.expiresAt<=nowMs||nowMs-o.observedAt>maxAgeMs)return {check,state:"STALE",evidenceRef:o.evidenceRef};
    return {check,state:o.result,evidenceRef:o.evidenceRef};
  });
  const status=checks.some(c=>c.state==="DENIED")?"DENIED":checks.some(c=>c.state==="FAIL")?"FAILED":checks.every(c=>c.state==="PASS")?"SIMULATED_PASS":checks.some(c=>c.state==="STALE")?"STALE":"UNVERIFIED";
  return {deviceId:binding.deviceId,mode:"synthetic",status,checks};
}

function fixture(deviceId,nowMs) {
  const binding={mode:"synthetic",accountId:"fixture-account",deviceId,boardId:"fixture-board-"+deviceId,osProfile:"fixture-os-"+deviceId,entitlementId:"fixture-entitlement-"+deviceId,maxAgeMs:60000};
  const observations=["board","os","network","entitlement","warden","function","river"].map(check=>({mode:"synthetic",accountId:binding.accountId,deviceId,boardId:binding.boardId,osProfile:binding.osProfile,entitlementId:binding.entitlementId,check,observedAt:nowMs-1000,expiresAt:nowMs+30000,result:"PASS",evidenceRef:"fixture:"+deviceId+":"+check}));
  return {binding,observations};
}

function runQualification() {
  const now=1000000;
  const results=[];
  const test=(name,actual,expected)=>{if(actual!==expected)throw new Error(name+": expected "+expected+", got "+actual);results.push({name,actual,expected,pass:true});};
  for(const id of ["phone","laptop","tv","car"]){const f=fixture(id,now);test(id+" complete synthetic chain",evaluateTwin(f.binding,f.observations,now).status,"SIMULATED_PASS");}
  const f=fixture("phone",now);
  const changed=(check,patch)=>f.observations.map(o=>o.check===check?{...o,...patch}:o);
  test("missing functional probe",evaluateTwin(f.binding,f.observations.filter(o=>o.check!=="function"),now).status,"UNVERIFIED");
  test("expired heartbeat",evaluateTwin(f.binding,changed("network",{expiresAt:now}),now).status,"STALE");
  test("stale age despite future expiry",evaluateTwin(f.binding,changed("network",{observedAt:now-60001}),now).status,"STALE");
  test("revoked entitlement",evaluateTwin(f.binding,changed("entitlement",{result:"DENIED"}),now).status,"DENIED");
  test("functional failure",evaluateTwin(f.binding,changed("function",{result:"FAIL"}),now).status,"FAILED");
  test("cross-account evidence excluded",evaluateTwin(f.binding,changed("river",{accountId:"other-fixture"}),now).status,"UNVERIFIED");
  test("wrong board evidence excluded",evaluateTwin(f.binding,changed("board",{boardId:"other-fixture"}),now).status,"UNVERIFIED");
  test("future event rejected",evaluateTwin(f.binding,changed("os",{observedAt:now+1}),now).status,"UNVERIFIED");
  test("conflicting simultaneous evidence",evaluateTwin(f.binding,[...f.observations,{...f.observations[0],result:"FAIL"}],now).status,"UNVERIFIED");
  const expiryConflict={...f.observations[0],expiresAt:now};
  test("conflicting expiry forward",evaluateTwin(f.binding,[...f.observations,expiryConflict],now).status,"UNVERIFIED");
  test("conflicting expiry reverse",evaluateTwin(f.binding,[expiryConflict,...f.observations],now).status,"UNVERIFIED");
  test("live mode refused",evaluateTwin({...f.binding,mode:"live"},f.observations,now).status,"UNVERIFIED");
  test("live event excluded",evaluateTwin(f.binding,changed("function",{mode:"live"}),now).status,"UNVERIFIED");
  test("missing evidence reference",evaluateTwin(f.binding,changed("river",{evidenceRef:""}),now).status,"UNVERIFIED");
  return results;
}

console.log(JSON.stringify({mode:'synthetic',results:runQualification()},null,2));
