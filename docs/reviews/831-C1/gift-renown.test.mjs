import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { installFoundryEnv } from "../../../tests/helpers/foundry-env.mjs";
import { installScriptedRoll } from "../../../tests/helpers/scripted-roll.mjs";
import { resolvePCRenownTrait } from "../../../module/scripts/renown-helpers.js";
import { getPowerDice1List, getPowerDice2List } from "../../../module/scripts/select/power-roll.js";

const env = installFoundryEnv({config:{attributeSettings:"20th", specialityLevel:4}});
globalThis.Actor = class {};
let opened;
globalThis.FormApplication = class extends FormApplication {
    constructor(...args) { super(...args); this.options.classes = []; }
    render() { opened = this; }
    close() {}
};
const { WoDActor } = await import("../../../module/actor/data/wod-actor-base.js");
const { default: Action } = await import("../../../module/scripts/action-helpers.js");
const { DialogPower } = await import("../../../module/dialogs/dialog-power.js");
const data = JSON.parse(readFileSync(new URL("../../../template.json",import.meta.url)));
const ids = "glory honor wisdom ferocity cunning infamy obligation chie toku kagayaki humor succor valor harmony innovation obedience".split(" ");
const slots = ["glory","honor","wisdom"];
const label = id => "wod.advantages." + id;
const options = (actor, type="gift") => [getPowerDice1List,getPowerDice2List].map(fn =>
    fn({actor, type:"Power",system:{type:"wod.types."+type}}).map(x=>x.value));
const renown = id => "renown:" + id;

function owner(type, breed, ratings={honor:4}) {
    const actor = Object.assign(new WoDActor(), {id:"actor", _id:"actor", type, name:breed,
        items:[], system:{settings:{powers:{}}, abilities:{}, advantages:{}, attributes:{
            wits:{total:3,value:3,label:"Wits",speciality:""}},
            conditions:{}, listdata:{powerAbilities:[]}, health:{damage:{woundpenalty:0,woundlevel:""}}}});
    actor.items.get = id => actor.items.find(x=>x._id===id);
    actor.getEmbeddedDocument = (_,id)=>actor.items.get(id);
    env.actors.set(actor.id,actor);
    if(type==="PC") {
        actor.system.settings.splat = breed==="Garou"?"werewolf":"changingbreed";
        for(const [id,permanent] of Object.entries(ratings)) {
            actor.items.push({_id:"adv-"+id,type:"Advantage",system:{id,group:"renown",label:label(id),
                permanent,temporary:9,roll:0,settings:{useroll:false,isvisible:true}}});
        }
    } else {
        actor.system.changingbreed = breed;
        actor.system.tribe = breed;
        actor.system.renown = structuredClone(data.Actor.templates.werewolf.renown);
        for(const id of slots) Object.assign(actor.system.renown[id],{permanent:ratings[id]??0, temporary:9});
    }
    return actor;
}

async function cast(actor,dice1,dice2) {
    const gift = {_id:"gift",name:"QA Gift",type:"Power",system:{type:"wod.types.gift",isrollable:true,
        dice1,dice2,difficulty:6,bonus:0,details:"",description:""}};
    const writes=[];
    actor.items.push(gift);
    for(const doc of [actor,...actor.items]) for(const m of ["update","updateEmbeddedDocuments","setFlag"]) {
        Object.defineProperty(doc,m,{configurable:true,value:()=>writes.push([doc._id,m])});
    }
    const before=JSON.stringify([actor.system,actor.items]);
    try {
        opened=null;
        await Action.RollDialog({rollitem:"true",itemid:"gift",object:gift.system.type},actor);
        assert.ok(opened instanceof DialogPower);
        await opened.getData();
        const spy=installScriptedRoll(Array(32).fill(7));
        const count=env.chatMessages.length;
        await opened._rollPower();
        await new Promise(resolve=>setImmediate(resolve));
        assert.deepEqual(writes,[]);
        assert.equal(JSON.stringify([actor.system,actor.items]),before);
        const cards=env.chatMessages.slice(count);
        if (!cards.length) return {dice:null,title:null};
        assert.equal(cards.length,1);
        assert.equal(cards[0].rolls.length,spy.rolls.length);
        assert.ok(cards[0].rolls.every(r=>r.formula==="1d10" && r.terms[0].results.length===1));
        return {dice:cards[0].rolls.length,title:env.renderedTemplates.at(-1).data.data.title};
    } finally {actor.items.pop();}
}

// Evidence cases should pass on the dependency today.
test("dependency: all sixteen PC IDs resolve independently without mutating their Items",()=>{
    const a=owner("PC","matrix",Object.fromEntries(ids.map((id,i)=>[id,i+1])));
    for(const [i,id] of ids.entries()) {
        const item=a.api.getAdvantage(id),before=structuredClone(item);
        assert.deepEqual(resolvePCRenownTrait(item),{value:i+1,label:label(id)});
        assert.deepEqual(item,before);
    }
});
test("dependency: legacy sheet maps the same physical slot differently by owner",()=>{
    for(const [type,breed,expected] of [
        ["Werewolf","Garou",slots],["Changing Breed","Gurahl",["honor","succor","wisdom"]],
        ["Changing Breed","Ratkin",["infamy","obligation","cunning"]],
        ["Changing Breed","Rokea",["valor","harmony","innovation"]],
        ["Werewolf","wod.bio.werewolf.blackspiraldancer",["power","infamy","cunning"]]]) {
        const a=owner(type,breed);
        assert.deepEqual(slots.map(k=>a.GetShifterRenownName(breed,k)),expected.map(label));
    }
});
test("current bare keys retain explicit roll, custom Advantage, Rank and same-ID Ability", async()=>{
    const a=owner("PC","Garou",{honor:4,reputation:2,rank:4});
    for(const [key,value] of [["honor",13],["reputation",5],["rank",2]]) {
        const i=a.api.getAdvantage(key); i.system.roll=value;
        i.system.settings.useroll=key==="honor";
        for(const pair of [[key,""],["",key]]) assert.equal((await cast(a,...pair)).dice,value);
    }
    a.items.push({_id:"local-ability",type:"Ability",system:{id:"honor",label:"Local Ability",value:2,settings:{}}});
    for(const pair of [["honor",""],["","honor"]]) assert.equal((await cast(a,...pair)).dice,2);
});

// Acceptance cases can run independently. Red on the dependency means missing Gift behavior.
test("contract: an ownerless Gift offers each portable track once in both lists",()=>{
    const both=options(null);
    for(const list of both) for(const key of [...ids,"power"]) assert.equal(list.filter(k=>k===renown(key)).length,1,key);
    assert.ok(both.every(l=>!l.includes(renown("rank"))));
});
test("other power editors do not acquire Gift options",()=>{
    for(const type of ["rite","power","charm","othertraits"]) {
        assert.ok(options(null,type).every(list=>list.every(k=>!k.startsWith("renown:"))));
    }
});
test("contract: PC portable tracks use the selected category in either slot",async()=>{
    const a=owner("PC","matrix",Object.fromEntries(ids.map((id,i)=>[id,i+1])));
    const observed=[];
    for(const id of ids) {
        const pair=[];
        for(const k of [[renown(id),""],["",renown(id)]]) pair.push(await cast(a,...k));
        observed.push(pair);
    }
    for(const [i,pair] of observed.entries()) for(const r of pair) {
        assert.equal(r.dice,i+1,ids[i]); assert.ok(r.title.includes(label(ids[i])+" ("+(i+1)+")"));
    }
});
test("contract: four Honor pools on both actor models",async()=>{
    for(const type of ["PC","Werewolf"]) {
        const a=owner(type,"Garou");
        const h=renown("honor");
        const actual=[];
        for(const pair of [[h,""],["",h],["wits",h],[h,"wits"]]) actual.push((await cast(a,...pair)).dice);
        assert.deepEqual(actual,[4,4,7,7]);
    }
});
test("contract: a compendium Honor Gift reads Gurahl's first slot, not its Succor",async()=>{
    const a=owner("Changing Breed","Gurahl",{glory:2,honor:6,wisdom:3});
    for(const [id,n] of [["honor",2],["succor",6]]) for(const pair of [[renown(id),""],["",renown(id)]]) {
        const r=await cast(a,...pair);assert.equal(r.dice,n);assert.ok(r.title.includes(label(id)+" ("+n+")"));
    }
});
test("contract: legacy positional honor on Ratkin reads and labels Obligation",async()=>{
    const a=owner("Changing Breed","Ratkin",{honor:5});
    for(const pair of [["honor",""],["","honor"]]) {
        const r=await cast(a,...pair);assert.equal(r.dice,5);assert.ok(r.title.includes(label("obligation")+" (5)"));
    }
});
test("contract: changing temporary alone does not affect a real zero or positive rating",async()=>{
    const a=owner("PC","Ratkin",{obligation:4});
    const outcomes=[];
    for(const [p,t] of [[4,9],[0,9],[4,1]]) {
        Object.assign(a.api.getAdvantage("obligation").system,{permanent:p,temporary:t});
        outcomes.push((await cast(a,"wits",renown("obligation"))).dice);
    }
    assert.deepEqual(outcomes,[7,3,7]);
});
test("contract: explicit category retains configured useroll even beside a same-ID Ability",async()=>{
    const a=owner("PC","Garou"),h=a.api.getAdvantage("honor");
    Object.assign(h.system.settings,{useroll:true,usebothrolls:true});
    h.system.roll=13;
    a.items.push({_id:"ability",type:"Ability",system:{id:"honor",label:"Local Ability",value:2,settings:{}}});
    assert.equal((await cast(a,"wits",renown("honor"))).dice,16);
});
test("contract: a missing explicit track does not send a partial chat card",async()=>{
    for(const a of [owner("Changing Breed","Nagah",{honor:4}),owner("PC","Ratkin",{obligation:4})]) {
        assert.equal((await cast(a,"wits",renown("honor"))).dice,null);
    }
});
test("contract: three legacy positions resolve to their named categories in both Gift slots",async()=>{
    const names={
        Ananasi:["obedience","cunning","wisdom"], Ajaba:["ferocity","obligation","cunning"],
        Bastet:["ferocity","honor","cunning"], Gurahl:["honor","succor","wisdom"],
        Kitsune:["chie","toku","kagayaki"], Nuwisha:["glory","humor","cunning"],
        Ratkin:["infamy","obligation","cunning"], Rokea:["valor","harmony","innovation"],
        Garou:slots, "wod.bio.werewolf.blackspiraldancer":["power","infamy","cunning"]
    };
    const differences=[];
    for(const [breed,keys] of Object.entries(names)) {
        const a=owner(breed==="Garou"||breed.startsWith("wod.")?"Werewolf":"Changing Breed",breed,{glory:2,honor:4,wisdom:6});
        for(const [i,id] of keys.entries()) for(const side of [0,1]) {
            const pair=["",""];pair[side]=renown(id);
            const r=await cast(a,...pair),n=2*(i+1);
            if(r.dice!==n || !r.title?.includes(label(id)+" ("+n+")")) differences.push([breed,id,side+1,n,r.dice]);
        }
    }
    assert.equal(differences.length,0,"Mismatches: "+JSON.stringify(differences));
});
