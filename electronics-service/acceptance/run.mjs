// GEN-SVC-014 repeatable native Node reference acceptance runner.
import {runSelfTest as workflow} from "../reference.mjs";
import {runSelfTest as gateway} from "../gateway.mjs";
import {runAdapterTest} from "../db/adapter.mjs";
import {runQualificationTests} from "../provisioning/qualification.mjs";
import {runCohortTests} from "../intelligence/cohort.mjs";
import {runPilotTests} from "../pilot/economics.mjs";
import {runPartsTests} from "../spares/inventory.mjs";
import {runRecoveryTests} from "../return-back/recovery.mjs";
import {runControlRoomTests} from "../control-room/master.mjs";
const suites=[["workflow",workflow,16],["gateway",gateway,19],["adapter",runAdapterTest,9],["qualification",runQualificationTests,14],["cohort",runCohortTests,25],["pilot",runPilotTests,9],["spares",runPartsTests,27],["recovery",runRecoveryTests,24],["control-room",runControlRoomTests,23]];
let total=0;
for(const [name,run,expected] of suites){const count=await run();if(count!==expected)throw Error(name+" unexpected assertion count");total+=count;console.log(name,count);}
async function runScript(path,expected){
 const logs=[];const original=console.log;
 try{console.log=(...args)=>logs.push(args);await import(path);}finally{console.log=original;}
 if(!logs.some(args=>args[args.length-1]===expected))throw Error(path+" assertion count missing");
 total+=expected;console.log(path,expected);
}
await runScript("../ui/workspace.test.mjs",16);
await runScript("./boundary.test.mjs",16);
if(total!==198)throw Error("total mismatch");
console.log("GEN-SVC-014 reference acceptance:",total,"assertions; not a production release");
