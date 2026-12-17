// GEN-SVC-006: demo presentation policy, NOT an authorization boundary.
export function workspace(view,actor,orders){
 const roles={Customer:["c"],Technician:["t"],Store:["r","e","f","w","i","q"],Manufacturer:[]};
 if(!Object.hasOwn(roles,view))throw Error("invalid workspace");
 if(view==="Manufacturer")return {orders:[],metrics:{total:orders.length,closed:orders.filter(o=>o.status==="closed").length,partsPaise:orders.reduce((n,o)=>n+o.partsCost,0),quotedPaise:orders.reduce((n,o)=>n+(o.quote?.amount||0),0)}};
 if(!roles[view].includes(actor))throw Error("invalid demo role");
 const actions={c:{quoted:"approve",quality_passed:"handback"},t:{assigned:"repair"},r:{},e:{received:"diagnose",approved:"assign"},f:{diagnosed:"quote"},w:{quoted:"approve"},i:{assigned:"consume"},q:{repaired:"quality"}};
 return {orders:orders.map(o=>({...o,action:o.status==="quoted"&&((actor==="c"&&o.quote?.payer!=="customer")||(actor==="w"&&o.quote?.payer!=="warranty"))?null:actions[actor][o.status]||null})),metrics:null};
}
