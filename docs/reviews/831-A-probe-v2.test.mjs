// Próba Morosa 2026-12-13 (831-A v2) na fc15340: uporządkowane listy dice2/dice1 Combination vs Discipline; tytuł karty czatu dla Path.
import test from "node:test";
import { installFoundryEnv } from "./helpers/foundry-env.mjs";
import { installScriptedRoll } from "./helpers/scripted-roll.mjs";
let env = installFoundryEnv({ config: { attributeSettings: "20th", rollSettings: true } });
globalThis.Actor ??= class {};
const { DialogPower, BasePower } = await import("../module/dialogs/dialog-power.js");
const { getPowerDice1List, getPowerDice2List } = await import("../module/scripts/select/power-roll.js");
const PCActorAPI = (await import("../module/actor/api-handler.js")).default;
const adv = (id, perm, label, group = "", useroll = true) => ({ _id: `adv-${id}`, type: "Advantage", name: id,
  system: { id, group, label, permanent: perm, temporary: 0, max: 10, roll: perm, settings: { isvisible: true, usepermanent: true, usetemporary: false, useroll } } });
function pc() { const items=[adv("path",7,"QA Road"),adv("conscience",4,"wod.advantages.virtue.conscience","virtue"),adv("selfcontrol",3,"wod.advantages.virtue.selfcontrol","virtue"),adv("courage",2,"wod.advantages.virtue.courage","virtue")];
  Object.defineProperty(items,"get",{value:id=>items.find(i=>i._id===id)});
  const a={_id:"pc",id:"pc",name:"PC",type:"PC",items,system:{attributes:{manipulation:{label:"wod.attributes.manipulation",value:3,total:3,speciality:""}},abilities:{},
    advantages:Object.fromEntries(items.map(i=>[i.system.id,structuredClone(i)])),health:{damage:{woundpenalty:0,woundlevel:""}},conditions:{},
    settings:{splat:"vampire",powers:{hasarts:false},haspath:true,hasvirtue:true}}}; a.api=new PCActorAPI(a); return a; }
function legacy(){ return {_id:"lv",id:"lv",name:"L",type:"Vampire",items:[],system:{attributes:{manipulation:{label:"wod.attributes.manipulation",value:3,total:3,speciality:""}},abilities:{},
  advantages:{path:{roll:7,permanent:7,label:"custom",custom:"QA Road"},virtues:{}},health:{damage:{woundpenalty:0,woundlevel:""}},conditions:{},
  settings:{powers:{hasarts:false},haspath:true,hasvirtue:true},listdata:{powerAbilities:[]}}}; }
const ser = l => l.map(e => [e.value, e.label, e.group ?? null]);
test("listy", () => {
  for (const ed of ["20th","5th"]) { CONFIG.worldofdarkness.attributeSettings = ed;
    for (const [ctx, actor] of [["none", null], ["pc", pc()], ["legacy", legacy()]]) {
      const it = t => ({ type:"Power", actor, system:{ type:t, game:"vampire", isrollable:true } });
      for (const fn of [["dice1",getPowerDice1List],["dice2",getPowerDice2List]]) {
        let c, d; try { c = ser(fn[1](it("wod.types.combination"), actor)); d = ser(fn[1](it("wod.types.disciplinepower"), actor)); } catch(e) { console.log(ed,ctx,fn[0],"ERR",e.message); continue; }
        const cs = new Set(c.map(x=>JSON.stringify(x))), ds = new Set(d.map(x=>JSON.stringify(x)));
        const missing = d.filter(x=>!cs.has(JSON.stringify(x))), extra = c.filter(x=>!ds.has(JSON.stringify(x)));
        // czy c jest podciągiem d z zachowaną kolejnością
        let i=0; for (const x of d) if (i<c.length && JSON.stringify(c[i])===JSON.stringify(x)) i++;
        console.log(ed, ctx, fn[0], `comb=${c.length} disc=${d.length} brak=${missing.length} nadmiar=${extra.length} podciag=${i===c.length}`, JSON.stringify(missing.map(x=>x[0]+"|"+x[2])));
      }
    }
  }
  CONFIG.worldofdarkness.attributeSettings = "20th";
});
async function roll(actor, type, d1, d2) {
  env = installFoundryEnv({ actors:[actor], config:{ attributeSettings:"20th", rollSettings:true } });
  const r = installScriptedRoll(Array(40).fill(6));
  const p = new BasePower({ _id:"p", name:"P", type:"Power", system:{ type, dice1:d1, dice2:d2, bonus:0, difficulty:6, description:"", details:"" } });
  const dlg = new DialogPower(actor, p); await dlg.getData(); await dlg._rollPower(); await new Promise(r=>setImmediate(r));
  const t = env.renderedTemplates.at(-1);
  return { rolled: r.rolls.length, msgRolls: env.chatMessages.at(-1)?.rolls?.length, tpl: t?.template, title: t?.data?.data?.title };
}
test("karta czatu", async () => {
  for (const [n,f] of [["PC",pc],["legacy",legacy]]) for (const [d1,d2] of [["manipulation","path"],["path","manipulation"],["","path"],["path",""]])
    console.log(n, d1+"+"+d2, JSON.stringify(await roll(f(),"wod.types.combination",d1,d2)));
});
