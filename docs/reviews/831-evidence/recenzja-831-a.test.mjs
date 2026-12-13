import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {installFoundryEnv} from '../dev/upstream-main/tests/helpers/foundry-env.mjs';
import {installScriptedRoll} from '../dev/upstream-main/tests/helpers/scripted-roll.mjs';
const env=installFoundryEnv({config:{attributeSettings:'20th',specialityLevel:4}});
globalThis.Actor=class {};
let dialog;
globalThis.FormApplication=class extends FormApplication {
    constructor(...args){super(...args);this.options.classes=[];}
    render(){dialog=this;}
    close(){}
};
const {default:Action}=await import('../dev/upstream-main/module/scripts/action-helpers.js');
const {default:Select}=await import('../dev/upstream-main/module/scripts/select-helpers.js');
const {WoDActor}=await import('../dev/upstream-main/module/actor/data/wod-actor-base.js');
const results=[];
game.worldofdarkness={powers:{arts:[],disciplines:[],edges:[],lores:[],arcanoi:[],hekau:[],numina:[]}};
function actor(type,splat='vampire'){
    const a=Object.assign(new WoDActor(),{_id:type,id:type,type,name:type,items:[],
        system:{settings:{splat,powers:{}},attributes:{},advantages:{virtues:{}},abilities:{},
            listdata:{powerAbilities:[]},health:{damage:{woundpenalty:0,woundlevel:''}},conditions:{}}});
    for(const [id,value] of [['wits',3],['manipulation',2],['dexterity',3]]){
        a.system.attributes[id]={total:value,value,max:5,label:id};
    }
    a.items.get=id=>a.items.find(i=>i._id===id);
    a.getEmbeddedDocument=(kind,id)=>a.items.get(id);
    env.actors.set(type,a);
    return a;
}
function trait(a,id,value,label,group,extra={}){
    const data={id,label,roll:value,permanent:value,settings:{useroll:true,isvisible:true},group,...extra};
    if(a.type==='PC'){
        const item={_id:id,name:id,type:'Advantage',system:data};
        a.items.push(item);a.system.advantages[id]=structuredClone(item);
    }else if(group==='virtue')a.system.advantages.virtues[id]=data;
    else a.system.advantages[id]=data;
}
async function cast(a,key1,key2,dice,options={}){
    const {type='combination',difficulty=6,bonus=0,labels={}}=options;
    const power={_id:'qa831',name:'QA',type:'Power',system:{type:'wod.types.'+type,game:'vampire',dice1:key1,dice2:key2,difficulty,bonus,details:'',description:''}};
    a.items.push(power);dialog=null;
    try{
        await Action.RollDialog({rollitem:'true',itemid:power._id,object:power.system.type},a);
        await dialog.getData();
        const spy=installScriptedRoll(Array(24).fill(7));
        const count=env.chatMessages.length;
        await dialog._rollPower();await new Promise(r=>setImmediate(r));
        assert.equal(env.chatMessages.length,count+1);
        assert.equal(env.chatMessages.at(-1).rolls.length,dice);
        assert.equal(spy.rolls.length,dice);
        assert.ok(spy.rolls.every(r=>r.formula==='1d10' && r.terms[0].results.length===1));
        for(const [key,val] of Object.entries(labels))assert.equal(dialog.object[key],val);
        assert.ok(env.renderedTemplates.at(-1).data.data.info.includes(game.i18n.localize('wod.labels.difficulty')+': '+difficulty));
        results.push([a.type,type,key1,key2,dice,dialog.object.attributeName,dialog.object.abilityName,difficulty,bonus]);
    }finally{a.items.pop();}
}
test('ownerless Power sheet lists in both slots, both attribute editions',()=>{
    for(const edition of ['5th','20th']){
        CONFIG.worldofdarkness.attributeSettings=edition;
        for(const [type,expected] of [['combination',false],['disciplinepower',true]]){
            const r=Select.SetupItem({type:'Power',actor:null,system:{type:'wod.types.'+type,game:'vampire',isrollable:true}});
            for(const l of [r.Dice1List,r.Dice2List]){
                assert.ok(l.some(x=>x.value===''));
                for(const key of ['conscience','path','courage','selfcontrol'])assert.equal(l.some(x=>x.value===key),expected);
            }
        }
    }
    CONFIG.worldofdarkness.attributeSettings='20th';
});
test('rollable Combination renders both named selects in the ownerless sheet dice section',()=>{
    const H=createRequire(import.meta.url)('../integration-1366/app-14.371/node_modules/handlebars').create();
    const sheet=fs.readFileSync(new URL('../dev/upstream-main/templates/sheets/power-sheet.html',import.meta.url),'utf8');
    const section=sheet.split('<!-- dice -->')[1].split('{{> "systems/worldofdarkness/templates/sheets/parts/power_description.html"}}')[0];
    const partial='systems/worldofdarkness/templates/sheets/parts/power_rollable.html';
    H.registerPartial(partial,fs.readFileSync(new URL('../dev/upstream-main/templates/sheets/parts/power_rollable.html',import.meta.url),'utf8'));
    H.registerHelper('eqAny',(value,...rest)=>rest.slice(0,-1).includes(value));
    H.registerHelper('eq',(a,b)=>a===b);H.registerHelper('ne',(a,b)=>a!==b);
    H.registerHelper('and',(...args)=>args.slice(0,-1).every(Boolean));
    H.registerHelper('localize',k=>k);H.registerHelper('isChecked',v=>v?'checked':'');
    // Capture the real arrays passed by the template to Foundry's selectOptions helper.
    H.registerHelper('selectOptions',(rows)=>new H.SafeString(rows.map(r=>'<option value="'+H.escapeExpression(r.value)+'"></option>').join('')));
    const render=H.compile(section);
    for(const type of ['combination','disciplinepower']){
        const data={type:'Power',actor:null,system:{type:'wod.types.'+type,game:'vampire',isrollable:true}};
        const context={data,listData:Select.SetupItem(data)};
        const html=render(context);
        for(const slot of ['dice1','dice2']){
            const block=html.split('name="system.'+slot+'"')[1]?.split('</select>')[0];assert.ok(block?.includes('value=""'));
            for(const key of ['conscience','path'])assert.equal(block.includes('value="'+key+'"'),type==='disciplinepower');
        }
        data.system.isrollable=false;assert.doesNotMatch(render(context),/name="system\.dice[12]"/);
    }
});
test('single virtue and Road in either slot; mixed Road, custom label and alias',async()=>{
    for(const type of ['PC','Vampire']){
        const pc=type==='PC', a=actor(type);
        trait(a,'conscience',4,'Conscience','virtue');
        trait(a,'selfcontrol',3,'Instinct','virtue');
        trait(a,'path',6,pc?'QA Road':'custom','',pc?{}:{custom:'QA Road'});
        for(const family of ['combination','disciplinepower']){
            await cast(a,'conscience','',4,{type:family,labels:{attributeName:'Conscience'}});
            await cast(a,'','conscience',4,{type:family,labels:{abilityName:'Conscience'}});
            await cast(a,'path','',6,{type:family,difficulty:4,labels:{attributeName:'QA Road'}});
            await cast(a,'','path',pc?0:6,{type:family,difficulty:4,labels:{abilityName:pc?undefined:'QA Road'}});
            await cast(a,'path','wits',9,{type:family});
            await cast(a,'wits','path',pc?3:9,{type:family});
            await cast(a,'manipulation','selfcontrol',5,{type:family,labels:{abilityName:'Instinct'}});

        }
    }
});
test('Honor alone and Glory as a separate user-supplied modifier',async()=>{
    for(const type of ['PC','Werewolf']){
        const a=actor(type,'werewolf');
        if(type==='PC'){
            for(const id of ['honor','glory'])trait(a,id,0,id,'renown',{permanent:4,temporary:9,settings:{useroll:false,isvisible:true}});
            a.items.push({_id:'firearms',type:'Ability',system:{id:'firearms',value:2,label:'Firearms',settings:{}}});
        }else{
            a.system.renown={honor:{permanent:4,temporary:9},glory:{permanent:4,temporary:9},rank:1};
            a.system.abilities.firearms={_id:'firearms',value:2,label:'Firearms',altlabel:''};
        }
        await cast(a,'honor','',0,{type:'gift'});
        await cast(a,'wits','honor',3,{type:'gift'});
        await cast(a,'dexterity','firearms',5,{type:'gift'});
        await cast(a,'dexterity','firearms',9,{type:'gift',bonus:4});
    }
});
test('persisted alias keys and actor-specific labels in English and German',async()=>{
    const original=game.i18n.localize;
    try{
        for(const [lang,conscience,conviction,instinct] of [['en','Conscience','Conviction','Instinct'],['de','Gewissen','Überzeugung','Instinkt']]){
            const dict=JSON.parse(fs.readFileSync(new URL('../dev/upstream-main/lang/'+lang+'.json',import.meta.url),'utf8').replace(/^\uFEFF/,''));
            game.i18n.localize=key=>typeof key==='string' ? key.split('.').reduce((d,k)=>d?.[k],dict)??key : key;
            const source={type:'Power',actor:null,system:{type:'wod.types.disciplinepower',game:'vampire',isrollable:true}};
            const lists=Select.SetupItem(source);
            for(const l of [lists.Dice1List,lists.Dice2List]){
                assert.deepEqual(l.filter(r=>r.value==='conscience').map(r=>r.label),[conscience,conviction]);
                assert.ok(l.some(r=>r.value==='selfcontrol' && r.label===instinct));
            }
            for(const model of ['PC','Vampire']){
                const a=actor(model);
                trait(a,'conscience',4,'wod.advantages.virtue.conviction','virtue');
                trait(a,'selfcontrol',3,'wod.advantages.virtue.instinct','virtue');
                await cast(a,'conscience','',4,{labels:{attributeName:conviction}});
                assert.ok(env.renderedTemplates.at(-1).data.data.title.includes(conviction+' (4)'));
                await cast(a,'manipulation','selfcontrol',5,{labels:{abilityName:instinct}});
                assert.ok(env.renderedTemplates.at(-1).data.data.title.includes(instinct+' (3)'));
            }
        }
    }finally{game.i18n.localize=original;}
});
test.after(()=>fs.writeFileSync(new URL('./recenzja-831-a-pomiary.json',import.meta.url),JSON.stringify(results,null,2)+'\n'));
