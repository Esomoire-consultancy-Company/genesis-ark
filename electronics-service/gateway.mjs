// GEN-SVC-005 R0.1 — dependency-injected gateway, not a deployed HTTP server.
export async function gateway(req,deps){
 const reply=(status,body)=>({status,body});
 const uuid=x=>typeof x==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
 const obj=x=>x!==null&&typeof x==="object"&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
 const exact=(x,keys)=>obj(x)&&Object.keys(x).every(k=>keys.includes(k));
 const str=x=>typeof x==="string"&&x.trim().length>0&&x.length<=512;
 const rules={
 intake:{keys:["device_id","symptom"],valid:p=>uuid(p.device_id)&&str(p.symptom)},
 diagnose:{keys:["failure_code"],valid:p=>str(p.failure_code)},
 quote:{keys:["payer","amount_paise","coverage_ref"],valid:p=>["customer","warranty"].includes(p.payer)&&Number.isSafeInteger(p.amount_paise)&&p.amount_paise>=0&&(p.payer==="warranty"?str(p.coverage_ref):p.coverage_ref===undefined)},
 approve:{keys:[],valid:()=>true},
 assign:{keys:["technician_id"],valid:p=>uuid(p.technician_id)},
 consume:{keys:["part_id","qty"],valid:p=>uuid(p.part_id)&&Number.isSafeInteger(p.qty)&&p.qty>0&&p.qty<=2147483647},
 repair:{keys:["repair_ref"],valid:p=>str(p.repair_ref)},
 quality:{keys:["quality_ref","pass"],valid:p=>str(p.quality_ref)&&typeof p.pass==="boolean"},
 handback:{keys:["receipt_ref"],valid:p=>str(p.receipt_ref)}
 };
 try {
 if(!req||!["GET","POST"].includes(req.method))return reply(405,{error:"method_not_allowed"});
 if(typeof req.token!=="string"||!req.token||req.token.length>8192)return reply(401,{error:"authentication_required"});
 const session=await deps.identity.verify(req.token);
 if(!session||!uuid(session.subject)||session.active!==true||!Number.isFinite(session.expiresAt)||session.expiresAt<=Date.now())return reply(401,{error:"invalid_session"});
 const b=req.body;
 const read=req.method==="GET";
 if(!exact(b,read?["tenant","location","order"]:["tenant","location","order","revision","request","verb","payload"])||![b.tenant,b.location,b.order].every(uuid))return reply(400,{error:"invalid_request"});
 if(!read){if(!uuid(b.request)||!Number.isInteger(b.revision)||b.revision<0||b.revision>2147483646||typeof b.verb!=="string"||!Object.hasOwn(rules,b.verb))return reply(400,{error:"invalid_command"});const rule=rules[b.verb];if(!exact(b.payload,rule.keys)||!rule.valid(b.payload)||(b.verb==="intake"?b.revision!==0:b.revision===0))return reply(400,{error:"invalid_payload"});}
 const scope={subject:session.subject,sessionId:session.sessionId,tenant:b.tenant,location:b.location,order:b.order,verb:read?"read":b.verb,request:read?null:b.request,revision:read?null:b.revision,payload:read?null:b.payload};
 const grant=await deps.warden.authorize(scope);
 if(!grant||grant.allowed!==true||!str(grant.ref)||!Number.isFinite(grant.expiresAt)||grant.expiresAt<=Date.now())return reply(403,{error:"authorization_denied"});
 if(!read&&b.verb==="quote"&&b.payload.payer==="warranty"){
 const coverage=await deps.warranty.verify({...scope,coverageRef:b.payload.coverage_ref,amountPaise:b.payload.amount_paise});
 if(!coverage||coverage.valid!==true)return reply(403,{error:"coverage_not_verified"});
 }
 const result=read?await deps.db.status({tenant:b.tenant,location:b.location,actor:session.subject,order:b.order}):await deps.db.act({tenant:b.tenant,location:b.location,actor:session.subject,order:b.order,revision:b.revision,request:b.request,verb:b.verb,payload:b.payload});
 const states=["received","diagnosed","quoted","approved","assigned","repaired","quality_passed","closed"];
 if(!obj(result)||result.order_id!==b.order||!states.includes(result.status)||!Number.isInteger(result.revision)||result.revision<1||(!read&&result.revision!==b.revision+1))return reply(502,{error:"invalid_backend_response",outcome:"unknown"});
 const out={order_id:result.order_id,status:result.status,revision:result.revision};
 if(read){if(["customer","warranty"].includes(result.payer))out.payer=result.payer;if(Number.isSafeInteger(result.quote_paise)&&result.quote_paise>=0)out.quote_paise=result.quote_paise;}
 return reply(200,out);
 }catch(e){
 const map={"42501":[403,"operation_denied"],"22023":[400,"invalid_operation"],"22P02":[400,"invalid_value"],"40001":[409,"stale_revision"],"23505":[409,"duplicate_or_conflicting_request"],"23503":[409,"reference_conflict"]};
 const known=Object.hasOwn(map,e?.code)?map[e.code]:null;
 return known?reply(known[0],{error:known[1]}):reply(503,{error:"dependency_unavailable",outcome:"unknown"});
 }
}
async function selfTest(gateway){
 const id=n=>"00000000-0000-4000-8000-"+String(n).padStart(12,"0");
 const future=()=>Date.now()+60000;
 const base={method:"POST",token:"fixture",body:{tenant:id(1),location:id(2),order:id(3),revision:1,request:id(4),verb:"diagnose",payload:{failure_code:"BAT"}}};
 let calls=0,last,assertions=0;
 const deps={identity:{verify:async()=>({subject:id(5),sessionId:"synthetic",active:true,expiresAt:future()})},warden:{authorize:async()=>({allowed:true,ref:"fixture-grant",expiresAt:future()})},warranty:{verify:async()=>({valid:true})},db:{act:async x=>{calls++;last=x;return {order_id:x.order,status:"diagnosed",revision:x.revision+1,secret:"do not expose"}},status:async x=>({order_id:x.order,status:"diagnosed",revision:2})}};
 const check=(v)=>{if(!v)throw Error("assertion "+(assertions+1));assertions++};
 const call=(body,override={})=>gateway({...base,body:{...base.body,...body}}, {...deps,...override});
 let r=await call({});check(r.status===200);check(last.actor===id(5));check(!("secret" in r.body));
 r=await call({actor:id(6)});check(r.status===400);
 r=await call({payload:{failure_code:"BAT",actor:id(6)}});check(r.status===400);
 r=await call({verb:"toString"});check(r.status===400);
 r=await gateway({...base,token:""},deps);check(r.status===401);
 r=await call({}, {identity:{verify:async()=>({subject:id(5),active:true,expiresAt:0})}});check(r.status===401);
 r=await call({}, {warden:{authorize:async()=>({allowed:false})}});check(r.status===403);
 r=await call({}, {warden:{authorize:async()=>({allowed:true,ref:"x",expiresAt:0})}});check(r.status===403);
 r=await call({verb:"consume",payload:{part_id:id(7),qty:-1}});check(r.status===400);
 r=await call({verb:"quality",payload:{quality_ref:"QA",pass:"true"}});check(r.status===400);
 r=await call({verb:"quote",payload:{payer:"warranty",amount_paise:100,coverage_ref:"X"}},{warranty:{verify:async()=>({valid:false})}});check(r.status===403);
 check(calls===1);
 r=await call({}, {db:{act:async()=>{throw Object.assign(Error("internal details"),{code:"23505"})}}});check(r.status===409&&r.body.error==="duplicate_or_conflicting_request");
 r=await call({}, {db:{act:async()=>{throw Error("private connection string")}}});check(r.status===503&&r.body.outcome==="unknown"&&!JSON.stringify(r).includes("connection string"));
 r=await call({}, {db:{act:async()=>({order_id:id(99),status:"diagnosed",revision:2})}});check(r.status===502);
 r=await gateway({method:"GET",token:"fixture",body:{tenant:id(1),location:id(2),order:id(3)}},deps);check(r.status===200);
 r=await call({tenant:id(99)},{warden:{authorize:async scope=>({allowed:scope.tenant===id(1),ref:"fixture",expiresAt:future()})}});check(r.status===403);
 return assertions;
}
export async function runSelfTest(){return selfTest(gateway);}
