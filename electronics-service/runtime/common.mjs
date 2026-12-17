// GEN-SVC-016 — reference Location OS routing over GEN-SVC-015; no new ledger.
import {createTransactionEngine} from "../transaction/engine.mjs";
export function createCommonRuntime(bindings,engine,clock){
 const copy=x=>JSON.parse(JSON.stringify(x)), registry=copy(bindings);
 const need=(v,m)=>{if(!v)throw Error(m)};
 const str=x=>typeof x==="string"&&x.trim().length>0&&x.length<=256;
 const exact=(x,keys)=>x&&Object.getPrototypeOf(x)===Object.prototype&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
 const integer=x=>Number.isSafeInteger(x)&&x>=0;
 const verbs={reserve:["order","line","lot","reservation","qty","expiresAt","revision","unit"],issue:["order","reservation","revision"],release:["order","reservation","revision"],quarantine:["lot"],ack:["event","receiptRef"]};
 const envelope=["tenant","location","domain","template","version","runtime","door","network","policy","request","verb","payload"];
 const fingerprint=x=>engine.fingerprint(x);
 function execute(actor,c,grant){
  const now=clock();
  need(integer(now)&&str(actor)&&exact(c,envelope),"invalid envelope");
  need(envelope.filter(k=>k!=="payload").every(k=>str(c[k])),"invalid identifier");
  need(c.runtime==="material.v1"&&Object.hasOwn(verbs,c.verb)&&exact(c.payload,verbs[c.verb]),"unsupported runtime or verb");
  const matches=registry.filter(x=>x.tenant===c.tenant&&x.location===c.location&&x.runtime===c.runtime);
  need(matches.length===1,"binding missing or ambiguous");
  const b=matches[0];
  need(b.status==="qualified_reference"&&b.expiresAt>now&&["open","federated","private"].includes(b.network)&&["domain","template","version","door","network","policy"].every(k=>b[k]===c[k])&&b.doorClass==="service","binding or door denied");
  need(grant&&grant.allowed===true&&grant.actor===actor&&grant.command===fingerprint(c)&&integer(grant.expiresAt)&&grant.expiresAt>now&&str(grant.ref),"authority denied");
  const p=copy(c.payload);
  for(const [k,v] of Object.entries(p)){
   if(["qty","expiresAt","revision"].includes(k))need(integer(v),"invalid quantity, expiry or revision");else need(str(v),"invalid payload reference");
  }
  if(c.verb==="reserve"){
   need(p.qty>0,"positive quantity required");
   const line=b.lines.find(x=>x.order===p.order&&x.line===p.line), lot=b.lots.find(x=>x.id===p.lot);
   need(line&&lot&&p.unit===line.unit&&p.unit===lot.unit,"unit or scoped material mismatch");
   delete p.unit;
  }
  // Stable domain namespace prevents a different template version being used as a second request.
  const cmd={tenant:c.tenant,location:c.location,request:c.request,verb:c.verb,payload:p};
  // This translation is ONLY for the injected reference engine, not a real Warden grant.
  return engine.execute(actor,cmd,{actor,allowed:true,command:engine.fingerprint(cmd),ref:grant.ref,expiresAt:grant.expiresAt});
 }
 return {execute,fingerprint};
}
function test(createCommonRuntime,createTransactionEngine){
 let now=100;
 const scope1={tenant:"T",location:"E"},scope2={tenant:"T",location:"F"};
 const makeBinding=(s,domain,template,unit)=>({...s,domain,template,version:"0.1",runtime:"material.v1",door:"service-"+s.location,doorClass:"service",network:"federated",policy:"AAN-1",status:"qualified_reference",expiresAt:1000,lines:[{order:"O",line:"B",unit}],lots:[{id:"L",unit}]});
 const bindings=[makeBinding(scope1,"04","electronics","each"),makeBinding(scope2,"01","textiles","mm")];
 const seed={members:bindings.map(b=>({tenant:b.tenant,location:b.location,id:"I",role:"inventory",active:true,expiresAt:1000})),orders:bindings.map(b=>({tenant:b.tenant,location:b.location,id:"O",state:"approved",revision:1,modelRevision:"R",lines:[{id:"B",sku:"M",approvedQty:b.domain==="04"?2:2000}]})),lots:bindings.map(b=>({tenant:b.tenant,location:b.location,id:"L",sku:"M",compatible:["R"],state:"released",onHand:b.domain==="04"?5:5000,unitPaise:b.domain==="04"?70000:5})),holds:[],movements:[],journal:[],outbox:[],requests:[],receipts:[]};
 const engine=createTransactionEngine(seed,()=>now),rt=createCommonRuntime(bindings,engine,()=>now);
 let n=0;const check=v=>{if(!v)throw Error("assertion "+(n+1));n++};
 const cmd=(b,request,verb,payload)=>({tenant:b.tenant,location:b.location,domain:b.domain,template:b.template,version:b.version,runtime:b.runtime,door:b.door,network:b.network,policy:b.policy,request,verb,payload});
 const grant=(c,patch={})=>({actor:"I",allowed:true,command:rt.fingerprint(c),expiresAt:900,ref:"G-"+c.request,...patch});
 const run=(c,patch={})=>rt.execute("I",c,grant(c,patch));
 const deny=(c,patch={})=>{const before=JSON.stringify(engine.snapshotForTest());let failed=false;try{run(c,patch)}catch{failed=true}check(failed);check(JSON.stringify(engine.snapshotForTest())===before)};
 const p={order:"O",line:"B",lot:"L",reservation:"H",qty:2,expiresAt:200,revision:1,unit:"each"};
 const e=cmd(bindings[0],"R","reserve",p), f=cmd(bindings[1],"R","reserve",{...p,qty:2000,unit:"mm"});
 deny({...e,runtime:"commercial.v1"});deny({...e,domain:"01"});deny({...e,version:"0.2"});deny({...e,door:"back-door"});deny({...e,network:"open"});deny({...e,policy:"unknown"});deny({...e,payload:{...p,unit:"mm"}});deny({...e,payload:{...p,qty:1.5}});deny(e,{actor:"other"});deny(e,{expiresAt:now});deny(e,{command:"bad"});deny({...e,location:"X"});
 check(run(e).state==="reserved");check(run(f).state==="reserved");check(engine.snapshotForTest().holds.length===2);check(run(e).revision===2);check(engine.snapshotForTest().holds.length===2);
 const issue=b=>cmd(b,"I","issue",{order:"O",reservation:"H",revision:2});
 check(run(issue(bindings[0])).costPaise===140000);check(run(issue(bindings[1])).costPaise===10000);
 const state=engine.snapshotForTest();check(state.lots[0].onHand===3);check(state.lots[1].onHand===3000);check(state.movements.length===2);check(state.outbox.length===4);
 deny({...e,request:"other",payload:{...p,reservation:"H2",revision:3}});
 now=1000;deny(e);
 return n;
}
export function runRuntimeTests(){return test(createCommonRuntime,createTransactionEngine);}
