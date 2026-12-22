import assert from "node:assert/strict";
import {installEnvWithRegister as install} from "../../../tests/helpers/advantage-register.mjs";
import {actorDocument,createPcActor,createAdvantage,createBonus} from "../../../tests/helpers/fake-actor.mjs";
import {installScriptedRoll} from "../../../tests/helpers/scripted-roll.mjs";
install();
globalThis.Actor ??= class {};
const {WoDActor}=await import("../../../module/actor/data/wod-actor-base.js");
const {default:API}=await import("../../../module/actor/api-handler.js");
const {Power,DialogPower}=await import("../../../module/dialogs/dialog-power.js");
const {GeneralRoll,DialogGeneralRoll}=await import("../../../module/dialogs/dialog-generalroll.js");
const {Rote,DialogAreteCasting}=await import("../../../module/dialogs/dialog-aretecasting.js");
const {default:B}=await import("../../../module/scripts/bonus-helpers.js");
const {calculateTotals}=await import("../../../module/scripts/totals.js");
const mkBonus=(type,settingtype,value)=>createBonus({type,settingtype,value});
function make(items, type="PC"){
  const actor=actorDocument(createPcActor({type,items,system:{advantages:{virtues:{}},abilities:{},listdata:{powerAbilities:[]}}}));
  if(type==="PC") actor.api=new API(actor);
  return actor;
}
function start(actor){
  const env=install({actors:[actor],config:{attributeSettings:"20th",specialityLevel:4}});
  game.user={id:"qa",isGM:true};
  installScriptedRoll(Array(30).fill(8));
  return env;
}
function read(env,expected){
  assert.equal(env.chatMessages.length,1);
  const rolls=env.chatMessages[0].rolls;
  assert.ok(rolls.every(r=>r.formula==="1d10" && r.terms[0].results.length===1));
  assert.equal(rolls.length,expected);
  return rolls.length;
}
const item=createAdvantage({id:"conscience",permanent:4});
Object.assign(item.system,{label:"Conscience",group:"virtue",roll:4});
item.system.settings.useroll=true;
const entry=mkBonus("attribute_dice_buff","conscience",2);
const actor=make([item,entry]);
actor.system.attributes.wits.total=actor.system.attributes.wits.value=3;
async function general(a,key,type,expected){
  const env=start(a);
  const d=Object.assign(Object.create(DialogGeneralRoll.prototype),{actor:a,object:new GeneralRoll(key,type,a),options:{classes:[]},isDialog:true,isFreeRole:false,render(){},close(){}});
  await d.getData(); d._generalRoll(); await new Promise(setImmediate); return read(env,expected);
}
async function power(a,dice1,dice2,expected){
  const env=start(a);
  const p=new Power({name:"QA",system:{type:"wod.types.power",dice1,dice2,bonus:0,difficulty:6}});
  const d=new DialogPower(a,p); await d.getData(); await d._rollPower(); await new Promise(setImmediate);
  return [read(env,expected),env.renderedTemplates.at(-1).data.data.title];
}
console.log("1446: forced existing attribute_dice_buff on conscience, lookup",await B.GetAttributeDiceBuff(actor,"conscience"),"sheet",await general(actor,"conscience","noability",4));
let env=start(actor); await actor.api.rollAdvantage("conscience"); console.log("API",read(env,4));
console.log("power",await power(actor,"conscience","wits",7),await power(actor,"wits","conscience",7));
item.system.roll=item.system.permanent=0;
console.log("zero",await power(actor,"wits","conscience",3));
actor.items.splice(0,1);
console.log("missing",await power(actor,"wits","conscience",3));
for(const type of ["attribute_buff","attribute_dice_buff"]){
  const standalone=mkBonus(type,"dexterity",1);
  const embedded={type:"Item",system:{bonuslist:[B.bonusItemToListEntry(mkBonus(type,"dexterity",2)),{type,settingtype:"dexterity",value:20,isactive:false}]}};
  const a=make([standalone,embedded]);start(a);
  const copy=createPcActor({items:a.items}); a.system.attributes=(await calculateTotals(copy)).system.attributes;
  console.log(type,"base/total/dice",a.system.attributes.dexterity.value,a.system.attributes.dexterity.total,await general(a,"dexterity","attribute",5));
}
for(const [current,max] of [[8,8],[12,12],[8,10]]){
  const blood=createAdvantage({id:"bloodpool",temporary:current});Object.assign(blood.system,{max,perturn:1});
  const a=make([blood]); a.system.bio={splatfields:{generation:{value:14,mod:0}}};
  const source=structuredClone(blood);a.system.advantages.bloodpool=structuredClone(blood);
  Object.setPrototypeOf(a,WoDActor.prototype);
  const updates=[];a._applyGenerationToBloodPool(a,"bloodpool",blood,updates);
  const result=a.system.advantages.bloodpool.system;
  assert.equal(result.temporary,Math.min(current,10));assert.equal(result.max,10);assert.deepEqual(source,blood);
  console.log("1447",current,max,"=>",result.temporary,result.max,"queued",updates);
}
for(const model of ["PC","Mage"]) for(const level of [2,3]){
  const arete=createAdvantage({id:"arete"});arete.system.roll=3;
  const prime={id:"prime",value:level,label:"Prime",settings:{isvisible:true}};
  const a=make(model==="PC"?[arete,{type:"Sphere",system:prime}]:[],model);
  a.system.advantages.arete={roll:3};a.system.spheres={prime};
  const env=start(a); const r=new Rote();Object.assign(r,{spelltype:"coincidental",selectedSpheres:{prime:level}});
  const d=new DialogAreteCasting(a,r);d.close=()=>{};
  const data=d.getData(); const offered=(model==="PC"?data.spheres[0].system:data.actorData.spheres.prime).value;
  await d._castSpell();assert.equal(r.totalDifficulty,level+3);
  console.log("1399",model,"Prime",offered,"selected",level,"difficulty",r.totalDifficulty,"dice",read(env,3));
}
