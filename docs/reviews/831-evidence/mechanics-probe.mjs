import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(process.env.WOD_REPO || path.join(here, '../dev/upstream-main'));
const sha = 'fc15340ee24fddd1102cb1d3bc05df201f0b801c';
const imp = file => import(pathToFileURL(path.join(root,file)));
const {installFoundryEnv} = await imp('tests/helpers/foundry-env.mjs');
const {installScriptedRoll} = await imp('tests/helpers/scripted-roll.mjs');
const env = installFoundryEnv({config:{attributeSettings:'20th',specialityLevel:4,rollSettings:true}});
game.system.version='7.6.0';
let opened;
globalThis.FormApplication = class extends FormApplication {
    constructor(...args){super(...args);this.options.classes=[];}
    render(){opened=this;}
    close(){}
};
globalThis.Actor=class {};
const {WoDActor}=await imp('module/actor/data/wod-actor-base.js');
const {WoDItem}=await imp('module/items/data/wod-item-base.js');
const {default:Action}=await imp('module/scripts/action-helpers.js');
const {DisciplinePower,ArtPower}=await imp('module/dialogs/dialog-power.js');
const {getPowerDice1List,getPowerDice2List}=await imp('module/scripts/select/power-roll.js');
const model=JSON.parse(fs.readFileSync(path.join(root,'template.json'))).Actor;
const {ClassicLevel}=createRequire(import.meta.url)(process.env.CLASSIC_LEVEL || '../app/node_modules/classic-level');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'wod831-'));
fs.cpSync(path.join(root,'packs/splats'),path.join(tmp,'splats'),{recursive:true});
const db=new ClassicLevel(path.join(tmp,'splats'),{valueEncoding:'json',createIfMissing:false});
let splats;
try {splats=(await db.values().all()).filter(x=>x.type==='Splat').sort((a,b)=>a._id.localeCompare(b._id));}
finally {await db.close();fs.rmSync(tmp,{recursive:true});}
const powerTypes=['gift','rite','charm','power','disciplinepower','combination','ritual','artpower','edgepower','lorepower','arcanoipower','hekaupower','numinapower','horror','exaltedcharm','exaltedsorcery'];
const adjacent=['othertraits','shapeform','device','talisman','trinket','treasure','relic'];
const keys=(s)=>Object.values(s?.system?.advantages || {});
const byName=name=>{const s=splats.find(x=>x.name===name);assert.ok(s,name);return s;};
function merge(target,fields){
    for(const [k,v] of Object.entries(fields)){
        if(v && typeof v === 'object' && !Array.isArray(v))merge(target[k]??={},v);
        else target[k]=structuredClone(v);
    }
    return target;
}
function actor(type,splat){
    const a=Object.assign(new WoDActor(),{_id:type,id:type,type,name:type,items:[],system:{}});
    for(const t of model[type].templates || [])merge(a.system,model.templates[t]);
    const sys=a.system;
    sys.settings??={};sys.settings.powers??={};sys.settings.powers.hasarts=false;
    sys.attributes??={};sys.attributes.wits={label:'Wits',value:2,total:3,max:5};
    sys.health??={};sys.health.damage={woundpenalty:0,woundlevel:''};sys.conditions??={};
    sys.listdata={powerAbilities:[]};sys.advantages??={};sys.abilities??={};
    if(splat){
        sys.settings.splat=splat.system.settings.id;
        a.items=structuredClone(keys(splat));
        for(const i of a.items){
            sys.advantages[i.system.id]=structuredClone(i);
            if(i.system.group==='virtue' && i.system.settings.isvisible)sys.settings.hasvirtue=true;

        }
        const abilities=structuredClone(Object.values(splat.system.abilities || {}));
        a.items.push(...abilities);
        for(const i of abilities)if(i.system)sys.abilities[i.system.id]=i;
    }
    a.items.get=id=>a.items.find(i=>i._id===id);
    a.getEmbeddedDocument=(kind,id)=>a.items.get(id);
    env.actors.set(type,a);
    return a;
}
function menus(a,t){
    const item={actor:a,system:{type:'wod.types.'+t}};
    return [getPowerDice1List(item),getPowerDice2List(item)];
}
const has=(list,key)=>list.some(x=>x.value===key);
const cases=[];
async function cast(a,t,one,two,expected,extra={}){
    const doc={_id:'qa831',name:'QA',type:'Power',system:{type:'wod.types.'+t,dice1:one,dice2:two,bonus:0,difficulty:6,description:'',details:'',...extra}};
    a.items.push(doc);opened=null;
    try{
        await Action.RollDialog({rollitem:'true',itemid:doc._id,object:doc.system.type},a);
        assert.ok(opened);
        if(['combination','disciplinepower'].includes(t))assert.ok(opened.object instanceof DisciplinePower);
        if(t==='artpower')opened.object.selectedRealms[0].isselected=true;
        await opened.getData();
        const spy=installScriptedRoll(Array(30).fill(7));
        const count=env.chatMessages.length;
        await opened._rollPower();await new Promise(r=>setImmediate(r));
        assert.equal(env.chatMessages.length,count+1);
        assert.ok(spy.rolls.every(r=>r.formula==='1d10' && r.terms[0].results.length===1));
        const rolled=env.chatMessages.at(-1).rolls.length;
        assert.equal(rolled,spy.rolls.length);
        const row={actor:a.type,splat:a.system.settings.splat,type:t,dice1:one,dice2:two,first:opened.object.attributeValue,second:opened.object.abilityValue,d10:rolled};
        assert.equal(rolled,expected,JSON.stringify(row));cases.push(row);
    }finally{a.items.pop();}
}
const matrix={sha,lists:[],contexts:[],rolls:cases};
const indices=new Map();
function listIndex(list){
    const tuples=list.map(x=>[x.value,x.label,x.group||'']);
    const key=JSON.stringify(tuples);
    if(!indices.has(key)){indices.set(key,matrix.lists.length);matrix.lists.push(tuples);}
    return indices.get(key);
}
test('exact selector inventory for both editions, every shipped splat, every legacy actor and unowned Items',()=>{
    for(const [name,a,s] of [['directory / compendium',null,null],...model.types.filter(k=>k!=='PC').map(k=>[k,actor(k),null]),
        ...splats.map(s=>[s.name,actor('PC',s),s])]){
        const row={name,type:a?.type??null,splatId:s?._id,game:s?.system.settings.game,splat:s?.system.settings.id,variant:s?.system.settings.variant};
        if(s)row.advantages=keys(s).map(({system:v})=>({id:v.id,group:v.group,roll:v.roll,permanent:v.permanent,temporary:v.temporary,useroll:v.settings.useroll,isvisible:v.settings.isvisible}));
        if(a && !s)row.legacy={flat:Object.keys(a.system.advantages).filter(k=>a.system.advantages[k]?.roll!=null),virtues:Object.keys(a.system.advantages.virtues||{}),renown:Object.keys(a.system.renown||{})};
        for(const edition of ['5th','20th']){
            CONFIG.worldofdarkness.attributeSettings=edition;
            row[edition]={};
            for(const type of [...powerTypes,...adjacent]){
                const pair=menus(a,type);row[edition][type]=pair.map(listIndex);
                if(type==='charm')assert.deepEqual(pair.map(l=>l.map(x=>x.value)),[['','rage','gnosis','willpower'],['']]);
                if(type==='combination'){assert.equal(has(pair[1],'conscience'),false);assert.equal(has(pair[1],'wits'),false);}
                if(type==='disciplinepower'){assert.ok(has(pair[1],'conscience'));assert.ok(has(pair[1],'wits'));}
            }
        }
        matrix.contexts.push(row);
    }
    assert.equal(splats.length,115);assert.equal(matrix.contexts.length,128);
});
test('Combination and Discipline use the same dialog; Road in slot two differs by actor model', async()=>{
    const pc=actor('PC',byName('Vampire [modern]'));
    const legacy=actor('Vampire');
    pc.api.getAdvantage('conscience').system.roll=4;
    legacy.system.advantages.virtues.conscience.roll=4;
    pc.system.advantages.path.system.roll=5;pc.api.getAdvantage('path').system.roll=5;
    legacy.system.advantages.path.roll=5;
    for(const a of [pc,legacy]){
        assert.equal(has(menus(a,'combination')[0],'conscience'),a===pc);
        for(const type of ['combination','disciplinepower']){
            await cast(a,type,'conscience','wits',7);
            await cast(a,type,'wits','conscience',7);
            await cast(a,type,'path','wits',8);
            await cast(a,type,'wits','path',a===pc?3:8);
        }
    }
});
test('Renown with four permanent dots, visible PC Advantage and legacy renown structure',async()=>{
    const pc=actor('PC',byName('Werewolf [modern]'));
    const glory=pc.api.getAdvantage('glory');glory.system.permanent=4;
    const updated=await WoDItem.prototype._handleAdvantagesCalculations.call({actor:pc},structuredClone(glory));
    assert.deepEqual([updated.system.settings.useroll,updated.system.roll],[false,0]);
    glory.system=updated.system;
    const legacy=actor('Werewolf');legacy.system.renown.glory.permanent=4;
    for(const a of [pc,legacy]){
        assert.ok(menus(a,'gift').every(list=>!has(list,'glory')));
        await cast(a,'gift','glory','wits',3);
        await cast(a,'gift','wits','glory',3);
    }
    assert.ok(has(menus(pc,'othertraits')[0],'glory'));
});
test('Ability in slot one: a second trait can overwrite its contribution on PC',async()=>{
    const pc=actor('PC');const legacy=actor('Mummy');
    const skill={id:'alertness',label:'Alertness',value:4,settings:{isvisible:true}};
    pc.items.push({_id:'qaAbility',type:'Ability',system:skill});
    legacy.system.abilities.alertness={...skill,_id:'alertness',altlabel:''};
    for(const a of [pc,legacy]){
        a.items.push({_id:'parent',type:'Power',name:'QA Hekau',system:{value:2}});
        await cast(a,'hekaupower','alertness','',a===pc?2:6,{parentid:'parent'});
        await cast(a,'combination','alertness','wits',a===pc?3:7);
    }
});
test('legacy flat resource in slot two is ignored; Hunter is tested on stock fc15340',async()=>{
    for(const [type,pcSplat,key] of [['gift','Werewolf [modern]','rage'],['edgepower','Hunter [modern]','zeal']]){
        const pc=actor('PC',byName(pcSplat)),legacy=actor(type==='gift'?'Werewolf':'Hunter');
        const i=pc.api.getAdvantage(key);i.system.permanent=4;
        i.system=(await WoDItem.prototype._handleAdvantagesCalculations.call({actor:pc},structuredClone(i))).system;
        const old=type==='gift'?legacy.system.advantages.rage:legacy.system.advantages.virtues.zeal;
        old.permanent=4;old.roll=4;
        await cast(pc,type,'wits',key,type==='gift'?7:4);
        await cast(legacy,type,'wits',key,type==='gift'?3:7);
    }
});
test('fixed Art slots and controls across other Power dispatchers',async()=>{
    const art=new ArtPower({system:{type:'wod.types.artpower',dice1:'wits',dice2:'path'}});
    assert.deepEqual([art.dice1,art.dice2],['art','realm']);
    const fae=actor('Changeling');
    fae.system.settings.powers.hasarts=true;
    fae.system.listdata.powers={arts:{realms:[{label:'wod.realms.actor',value:3}]}};
    fae.items.push({_id:'parent',type:'Power',name:'QA Art',system:{value:2}});
    await cast(fae,'artpower','wits','path',5,{parentid:'parent',arttype:'chimerical'});
    for(const [actorType,type] of [['Vampire','ritual'],['Wraith','horror'],['Exalted','exaltedsorcery'],['Mortal','numinapower'],['Mage','numinapower'],['Wraith','arcanoipower'],['Demon','lorepower'],['Creature','charm'],['Exalted','exaltedcharm'],['Changing Breed','rite'],['Changeling','power']]){
        const a=actor(actorType);a.items.push({_id:'parent',name:'QA Parent',type:'Power',system:{value:2}});
        if(type==='charm'){a.system.advantages.rage.roll=4;await cast(a,type,'rage','',4);}
        else await cast(a,type,'wits','',['numinapower','arcanoipower'].includes(type)?5:3,{parentid:'parent'});
    }
});
test('resource lookup in each slot across the shipped character models',async()=>{
    for(const entry of matrix.contexts.filter(row=>row.type)){
        const splat=splats.find(s=>s._id===entry.splatId);
        const a=actor(entry.type,splat);
        const ratings=new Map();
        if(splat){
            for(const i of keys(splat)){
                const key=i.system.id;
                ratings.set(key,[i.system.roll??0,key==='path'?0:i.system.roll??0]);
            }
        }else{
            for(const [id,value] of Object.entries(a.system.advantages)){
                if(id==='virtues')continue;
                // Give existing roll fields a non-zero sentinel to distinguish a read from a missing lookup.
                if(Object.hasOwn(value,'roll'))value.roll=4;
                ratings.set(id,[value.roll??0,id==='path'?value.roll??0:0]);
            }
            for(const [id,value] of Object.entries(a.system.advantages.virtues||{})){
                value.roll=4;ratings.set(id,[4,4]);
            }
            for(const id of Object.keys(a.system.renown||{}))ratings.set(id,[0,0]);
        }
        entry.probes={};
        for(const [id,[first,second]] of ratings){
            if(!id)continue;
            const start=cases.length;
            await cast(a,'power',id,'wits',3+first);
            await cast(a,'power','wits',id,3+second);
            entry.probes[id]=[start,start+1];
        }
    }
});

test.after(()=>fs.writeFileSync(path.join(here,'matrix.json'),JSON.stringify(matrix)+'\n'));
test('831 independent checks for Firm Stance, Brand and Eye',async()=>{
 for(const a of [actor('PC',byName('Werewolf [modern]')),actor('Werewolf')]){
  if(a.type==='PC') {const t=a.api.getAdvantage('honor');t.system.permanent=4;t.system.temporary=9;t.system=(await WoDItem.prototype._handleAdvantagesCalculations.call({actor:a},structuredClone(t))).system;}
  else {Object.assign(a.system.renown.honor,{permanent:4,temporary:9})}
  assert.ok(menus(a,'gift').every(list=>!has(list,'honor')))
  await cast(a,'gift','honor','wits',3)
 }
 for(const a of [actor('PC',byName('Hunter [modern]')),actor('Hunter')]){
  if(a.type==='PC'){const t=a.api.getAdvantage('zeal');t.system.permanent=4;t.system=(await WoDItem.prototype._handleAdvantagesCalculations.call({actor:a},structuredClone(t))).system;}
  else {Object.assign(a.system.advantages.virtues.zeal,{permanent:4,roll:4})}
  await cast(a,'edgepower','','zeal',a.type==='PC'?1:4);
 }
 for(const a of [actor('PC',byName('Vampire [modern]')),actor('Vampire')]){
  if(a.type==='PC') a.api.getAdvantage('conscience').system.roll=4
  else a.system.advantages.virtues.conscience.roll=4
  await cast(a,'combination','conscience','',4)
 }
})
