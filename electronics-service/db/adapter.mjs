// GEN-SVC-005: server-only PostgreSQL query adapter. No connection or credentials included.
export function createDatabaseAdapter(query){
 if(typeof query!=="function")throw TypeError("trusted query executor required");
 async function run(sql,params){const result=await query(sql,params);if(!result||!Array.isArray(result.rows)||result.rows.length!==1||!result.rows[0]||typeof result.rows[0].result!=="object"||result.rows[0].result===null)throw Error("invalid database result");return result.rows[0].result;}
 return Object.freeze({
 act(x){return run("SELECT electronics_service.act($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::integer,$6::uuid,$7::text,$8::jsonb) AS result",[x.tenant,x.location,x.actor,x.order,x.revision,x.request,x.verb,JSON.stringify(x.payload)]);},
 status(x){return run("SELECT electronics_service.order_status($1::uuid,$2::uuid,$3::uuid,$4::uuid) AS result",[x.tenant,x.location,x.actor,x.order]);}
 });
}
async function adapterTest(factory){
 let call;let n=0;const check=v=>{if(!v)throw Error("adapter assertion "+(n+1));n++};
 const adapter=factory(async(sql,params)=>{call={sql,params};return {rows:[{result:{status:"received",revision:1}}]}});
 const arg={tenant:"t",location:"l",actor:"a",order:"o",revision:0,request:"r",verb:"intake",payload:{symptom:"'; SELECT 1; --"}};
 const x=await adapter.act(arg);check(x.status==="received");check(call.params.length===8);check(call.params[2]==="a");check(call.params[7]===JSON.stringify(arg.payload));check(!call.sql.includes("SELECT 1"));check(call.sql.includes("$8::jsonb"));
 await adapter.status(arg);check(call.params.length===4);check(call.sql.includes("order_status"));
 let denied=false;try{await factory(async()=>({rows:[]})).status(arg)}catch{denied=true}check(denied);return n;
}
export async function runAdapterTest(){return adapterTest(createDatabaseAdapter);}
