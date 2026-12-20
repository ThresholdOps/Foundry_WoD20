import {createRequire} from "node:module";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {pathToFileURL} from "node:url";
import {execFileSync} from "node:child_process";

const root = path.resolve(process.env.SYSTEM_ROOT || "../../..");
const load = name => import(pathToFileURL(path.join(root, name)).href);
const git = (...args) => execFileSync("git", ["-C", root, ...args], {encoding:"utf8"}).trim();
const tree = git("rev-parse","HEAD^{tree}");

const withA = tree === "bd330b5bc0d8ac45577dbc2e1a8143c4bd9a7600";
if (!withA && git("diff","3d598d9","HEAD","--","module","templates","packs","template.json")) throw Error("unexpected system tree");
const inventory = JSON.parse(fs.readFileSync(new URL("inventory.json",import.meta.url)));
const english = JSON.parse(fs.readFileSync(path.join(root,"lang/en.json")));
const i18n = key => typeof key === "string" ? key.split(".").reduce((o,k)=>o?.[k],english) ?? key : key;
const {installFoundryEnv} = await load("tests/helpers/foundry-env.mjs");
const {installScriptedRoll} = await load("tests/helpers/scripted-roll.mjs");
installFoundryEnv();
const {default:API} = await load("module/actor/api-handler.js");
const {default:Action} = await load("module/scripts/action-helpers.js");
const {DialogPower} = await load("module/dialogs/dialog-power.js");
const {WoDItem} = await load("module/items/data/wod-item-base.js");
const {getPowerDice1List,getPowerDice2List} = await load("module/scripts/select/power-roll.js");
const hbs=createRequire(import.meta.url)(process.env.HANDLEBARS || "handlebars").create();
globalThis.Handlebars=hbs;
(await load("module/handlebars.js")).registerHandlebarsHelpers();
hbs.registerHelper({localize:i18n,eq:(a,b)=>a===b,ne:(a,b)=>a!==b,gt:(a,b)=>a>b,
    eqAny:(a,...rest)=>rest.slice(0,-1).includes(a),SvgHtml:()=>""});
const chatTemplate=hbs.compile(fs.readFileSync(path.join(root,"templates/dialogs/roll-template.hbs"),"utf8"));
const observed = [], profiles = [], owners = {};
const listTypes = "disciplinepower combination power edgepower othertraits charm gift rite artpower hekaupower arcanoipower numinapower lorepower ritual device relic shapeform talisman treasure trinket".split(" ");
const tracked = new Set(["path","conscience","selfcontrol","conviction","instinct","courage","mercy","vision","zeal"]);
function actor(type, traits=[], flags={}) {
    const pc = type === "PC";
    const a = {type,_id:"subject",name:type,items:[],writes:[],system:{
        settings:{splat:type.toLowerCase(),powers:{defaultmaxvalue:5},...flags},
        attributes:{wits:{label:"Wits",value:3,total:3}},advantages:{virtues:{}},abilities:{},
        conditions:{},health:{damage:{woundpenalty:0,woundlevel:""}},listdata:{powerAbilities:[]}
    }};
    for (const [i,t] of traits.entries()) {
        const system = {settings:{isvisible:true,useroll:true,usepermanent:true},...structuredClone(t)};
        if (pc) {
            const item={_id:t.source || "embedded-"+i,type:t.type || "Advantage",system};
            a.items.push(item);
            a.system.advantages[t.id]=structuredClone(item);
        } else if (t.id==="path" || t.direct) a.system.advantages[t.id]=system;
        else a.system.advantages.virtues[t.id]=system;
    }
    const spy = method => (...args)=>{a.writes.push(method);};
    for (const method of ["update","updateEmbeddedDocuments","createEmbeddedDocuments","deleteEmbeddedDocuments"]) a[method]=spy(method);
    for(const item of a.items) Object.defineProperty(item,"update",{value:spy("Item.update")});
    a.items.get = id=>a.items.find(i=>i._id===id);
    a.getEmbeddedDocument = (_,id)=>a.items.get(id);
    if(pc) a.api=new API(a);
    return a;
}
function lists(a,type) {
    const item={type:"Power",actor:a,system:{isrollable:true,type:"wod.types."+type}};
    return [getPowerDice1List(item),getPowerDice2List(item)];
}
function setup(a,edition) {
    const env=installFoundryEnv({actors:a?[a]:[],config:{attributeSettings:edition,rollSettings:true}});
    game.i18n.localize=i18n;
    return env;
}
test("selector matrix from the published splats and independent legacy Virtue and Path flags",()=>{
    const inputs=[["unowned",null], ...inventory.splats.map(s=>[s._id,actor("PC",s.traits,{splat:s.splat,hasvirtue:s.traits.some(t=>t.group==="virtue" && t.settings.isvisible)})])];
    for(const type of Object.keys(inventory.legacy)) for(const hasvirtue of [false,true]) for(const haspath of [false,true]) {
        inputs.push([type+"/virtue="+hasvirtue+"/path="+haspath,actor(type,[],{hasvirtue,haspath})]);
    }
    const rows=[], keyToIndex=new Map();
    for(const [owner,a] of inputs) for(const edition of ["20th","5th"]) {
        setup(a,edition);
        const profile={};
        for(const type of listTypes) {
            const filtered=lists(a,type).map(l=>l.filter(e=>tracked.has(e.value)).map(e=>[e.value,e.label]));
            const key=JSON.stringify(filtered);
            if(!keyToIndex.has(key)) {keyToIndex.set(key,rows.length);rows.push(filtered);}
            profile[type]=keyToIndex.get(key);
        }
        let idx=profiles.findIndex(p=>JSON.stringify(p)===JSON.stringify(profile));
        if(idx<0) {idx=profiles.length;profiles.push(profile);}
        (owners[owner]??={})[edition]=idx;
    }
    const aliases=rows[profiles[owners.unowned["20th"]].disciplinepower];
    for(const options of aliases) for(const key of ["conscience","selfcontrol"]) assert.equal(options.filter(o=>o[0]===key).length,2);
    assert.equal(rows[profiles[owners.unowned["5th"]].combination][0].some(o=>o[0]==="conscience"),withA);
    assert.equal(Object.keys(owners).length,164);
    output("selectors",{owners,profiles,rows});
});
const trait=(id,label,roll,extra={})=>({id,label,roll,permanent:roll,...extra});
const humanity=trait("path","wod.advantages.path.humanity",7);
const v=[trait("conscience","Conscience",2),trait("selfcontrol","Self-Control",3),trait("courage","Courage",5),humanity];
const road=[trait("conscience","Conviction",4),trait("selfcontrol","Instinct",1),v[2],trait("path","QA Road",7)];
const demon=[v[0],trait("conviction","Conviction",4),v[2]];
async function roll(a,d1,d2,expected,caption,edition="20th",type="disciplinepower",dropped=null) {
    const env=setup(a,edition);
    foundry.applications.handlebars.renderTemplate=async (template,data)=>{
        env.renderedTemplates.push({template,data});
        return chatTemplate(data);
    };
    const raw=dropped??{_id:"power",type:"Power",name:"QA",system:{type:"wod.types."+type,dice1:d1,dice2:d2,bonus:0,difficulty:6,description:"",details:""}};
    assert.deepEqual([raw.system.dice1,raw.system.dice2],[d1,d2]);
    const existing=a.items.findIndex(i=>i._id==="power");
    if(existing>=0) a.items.splice(existing,1);
    a.items.push(structuredClone(raw));
    Object.defineProperty(a.items.at(-1),"update",{value:()=>a.writes.push("Power.update")});
    let dialog;
    const original=DialogPower.prototype.render;
    try {
        DialogPower.prototype.render=function(){dialog=this;};
        await Action.RollDialog({rollitem:"true",object:raw.system.type,itemid:"power"},a);
    } finally {DialogPower.prototype.render=original;}
    assert.ok(dialog instanceof DialogPower);
    await dialog.getData();
    const dice=installScriptedRoll(Array(30).fill(6));
    await dialog._rollPower();
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(env.chatMessages.length,1);
    const rolls=env.chatMessages[0].rolls;
    assert.equal(rolls.length,expected);
    assert.deepEqual(rolls.map(r=>[r.formula,r.terms[0].results.map(f=>f.result)]),Array.from({length:expected},()=>["1d10",[6]]));
    assert.equal(dice.rolls.length,expected);
    const card=env.renderedTemplates.at(-1);
    assert.ok(card.template.endsWith("/roll-template.hbs"));
    const title=card.data.data.title;
    if(caption) assert.ok(title.includes(caption),title);
    assert.ok(env.chatMessages[0].content.includes('<div class="tray-action-area">'+title+'</div>'),title);
    const sheet=[i18n(hbs.helpers.getAttributes(d1)),i18n(hbs.helpers.getAbility(d2,a))];
    assert.deepEqual(a.writes,[]);
    observed.push({fixture:a.name,model:a.type,edition,type,dice1:d1,dice2:d2,d10:rolls.length,title,listHelpers:sheet,warnings:env.warnings,writes:[...a.writes]});
}
const cases=[
    ["Vampire Humanity","PC",v,"conscience",2,"Conscience"],
    ["Vampire Road","PC",road,"conscience",4,"Conviction"],
    ["Road second virtue","PC",road,"selfcontrol",1,"Instinct"],
    ["Humanity second virtue","PC",v,"selfcontrol",3,"Self-Control"],
    ["legacy second virtue","Vampire",road,"selfcontrol",1,"Instinct"],
    ["legacy first virtue","Vampire",road,"conscience",4,"Conviction"],
    ["control Courage","PC",v,"courage",5,"Courage"],
    ["legacy Courage","Vampire",v,"courage",5,"Courage"],
    ["literal missing","PC",v,"conviction",0,null],
    ["literal missing Instinct","PC",road,"instinct",0,null],
    ["zero present","PC",[trait("conscience","Merciful",0)],"conscience",0,"Merciful"],
    ["Demon first slot","PC",demon,"conscience",2,"Conscience"],
    ["Demon independent virtue","PC",demon,"conviction",4,"Conviction"],
    ["legacy Demon second slot","Demon",[v[0],trait("selfcontrol","Conviction",4)],"selfcontrol",4,"Conviction"],
    ["legacy Demon literal missing","Demon",[v[0],trait("selfcontrol","Conviction",4)],"conviction",0,null],
    ["Hunter resource","PC",[trait("conviction","Conviction",0,{permanent:5,settings:{useroll:false,isvisible:true}})],"conviction",0,"Conviction"],
    ["hidden and useroll off","PC",[trait("conscience","Local",5,{permanent:3,settings:{isvisible:false,useroll:false}})],"conscience",5,"Local"],
    ["custom other group first","PC",[trait("conscience","Local",1,{group:"custom"}),...v],"conscience",1,"Local"],
    ["custom other group last","PC",[...v,trait("conscience","Local",1,{group:"custom"})],"conscience",2,"Conscience"],
    ["Ability shadows Advantage","PC",[...v,trait("conscience","Custom ability",1,{value:1,type:"Ability"})],"conscience",1,"Custom ability"],
    ["Ability document ID shadows Advantage","PC",[...v,trait("local","Document collision",1,{source:"conscience",value:1,type:"Ability"})],"conscience",1,"Document collision"]
];
for(const [name,type,traits,key,n,label] of cases) test(name,async()=>{
    for(const edition of ["20th","5th"]) {
        const a=actor(type,traits);
        a.name=name;
        await roll(a,key,"",n,label,edition);
        await roll(a,"wits",key,n+3,label,edition);
    }
});
test("same saved Combination across recipient and road edits",async()=>{
    const saved=JSON.parse(JSON.stringify({dice1:"conscience",dice2:"selfcontrol"}));
    const a=actor("PC",v);
    const cast=(recipient,n,label)=>roll(recipient,saved.dice1,saved.dice2,n,label,"20th","combination");
    await cast(a,5,"Conscience (2)");
    a.api.getAdvantage("path").system.label="QA Road";
    await cast(a,5,"Conscience (2)");
    a.api.getAdvantage("conscience").system.label="Conviction";
    await cast(a,5,"Conviction (2)");
    await cast(actor("PC",road),5,"Instinct (1)");
    await cast(actor("Demon",[v[0],trait("selfcontrol","Conviction",4)]),6,"Conviction (4)");
});
test("Path in both slots and legacy Hunter independent resource",async()=>{
    for(const type of ["PC","Vampire"]) {
        const a=actor(type,v);
        await roll(a,"path","",7,"Humanity");
        await roll(a,"wits","path",type==="PC"&&!withA?3:10,type==="PC"&&!withA?null:"Humanity");
    }
    const a=actor("Hunter",[trait("conviction","Hunter resource",5,{direct:true})]);
    await roll(a,"conviction","",5,"Hunter resource");
    await roll(a,"wits","conviction",3,null);
});
test("Advantage calculation uses its configured roll",async()=>{
    setup(null,"20th");
    const rows=[[true,true,4],[true,false,2],[false,false,9]];
    for(const [useroll,rollSettings,n] of rows) {
        CONFIG.worldofdarkness.rollSettings=rollSettings;
        const raw={system:{id:"conscience",group:"virtue",permanent:4,temporary:2,roll:9,
            settings:{useroll,usepermanent:true,usetemporary:true}}};
        await WoDItem.prototype._handleAdvantagesCalculations.call({actor:null},raw);
        assert.equal(raw.system.roll,n);
    }
});
test("shipped Demon selector ambiguity; hidden and renamed PC traits",()=>{
    setup(null,"20th");
    const s=inventory.splats.find(s=>s.splat==="demon" && s.traits.length);
    const a=actor("PC",s.traits,{hasvirtue:true});
    const rows=lists(a,"disciplinepower").map(l=>l.filter(o=>o.label==="Conviction").map(o=>o.value));
    assert.deepEqual(rows,[["conscience","conviction"],["conscience"]]);
    a.api.getAdvantage("conviction").system.settings.isvisible=false;
    assert.ok(lists(a,"disciplinepower")[0].some(o=>o.value==="conviction"));
    a.api.getAdvantage("conviction").system.settings.useroll=false;
    assert.ok(!lists(a,"disciplinepower")[0].some(o=>o.value==="conviction"));
});
test("real legacy preparation supplies the permanent rating and preserves actor labels",async()=>{
    globalThis.Actor ??= class {};
    const {WoDActor}=await load("module/actor/data/wod-actor-base.js");
    const a=actor("Demon",[v[0],trait("selfcontrol","Conviction",4),v[2],humanity]);
    a.system.settings.abilities={defaultmaxvalue:5};
    a.system.advantages.virtues.selfcontrol.roll=1;
    await WoDActor.prototype._handleVampireCalculations.call(a,a);
    assert.equal(a.system.advantages.virtues.selfcontrol.roll,4);
    await roll(a,"wits","selfcontrol",7,"Conviction (4)");
});
test("compendium drop keeps both fields; recipients roll their own values",async()=>{
    const {default:Drop}=await load("module/scripts/drop-helpers.js");
    const source={type:"Power",name:"Portable",_id:"source",system:{type:"wod.types.combination",
        dice1:"conscience",dice2:"selfcontrol",parentid:"",difficulty:6,bonus:0,description:"",details:""}};
    const before=structuredClone(source);
    for(const [type,traits,n,title] of [["PC",v,5,"Self-Control (3)"],["PC",road,5,"Instinct (1)"],
        ["Demon",[v[0],trait("selfcontrol","Conviction",4)],6,"Conviction (4)"]]) {
        const recipient=actor(type,traits);
        setup(recipient,"20th");
        recipient.isOwner=true;
        const uuid="Compendium.world.virtues.Item.portable";
        Item.implementation={fromDropData:async data=>{assert.equal(data.uuid,uuid);return source;}};
        const creates=[];
        recipient.createEmbeddedDocuments=async (type,docs)=>{assert.equal(type,"Item");creates.push(...structuredClone(docs));};
        await Drop.OnDropItem(null,{uuid},recipient);
        assert.equal(creates.length,1);
        assert.deepEqual(creates[0].system,before.system);
        const copy=creates[0];
        copy._id="power"; // Simulate the embedded ID allocated by Foundry.
        await roll(recipient,"conscience","selfcontrol",n,title,"20th","combination",copy);
        assert.equal(creates.length,1);
        assert.deepEqual(source,before);
    }
});
function output(name,data) {
    if(process.env.EVIDENCE) fs.writeFileSync(path.join(process.env.EVIDENCE,(withA?"with-a":"base")+"-"+name+".json"),
        JSON.stringify(data,null,2)+"\n");
}
test.after(()=>output("rolls",observed));
