import test from "node:test";
import assert from "node:assert/strict";
import {registerBloodQueue,submit} from "../../../../module/scripts/qa-blood-queue.js";

test("the executor waits for the Item write, then reads the live document", async()=>{
    const track=[];
    const gm={id:"gm",name:"GM",isGM:true};
    const owner={id:"owner",name:"Owner"};
    globalThis.CONFIG={queries:{}};
    globalThis.foundry={utils:{randomID:()=>String(Math.random())}};
    globalThis.Hooks={callAll:(key,stage,req,user,state)=>track.push({stage,user,...state})};
    globalThis.ui={notifications:{warn:()=>{}}};
    const actor={id:"v",type:"PC",flags:{worldofdarkness:{qaQueuedPool:"blood"}},
        system:{bio:{splatfields:{generation:{value:13,mod:0}}}},
        testUserPermission:u=>[gm,owner].includes(u),_calculteMaxBlood:()=>10,_calculteMaxBloodSpend:()=>1};
    const item={id:"blood",uuid:"Actor.v.Item.blood",type:"Advantage",system:{id:"bloodpool"},getFlag:()=>true};
    actor.items=new Map([[item.id,item]]);
    globalThis.game={users:{activeGM:gm},user:gm,actors:new Map([[actor.id,actor]])};
    registerBloodQueue();
    const enqueue=CONFIG.queries["worldofdarkness.qaBloodPool"];
    for(const first of ["set","bonus"]){
        track.length=0;item._source={system:{temporary:12,max:12,perturn:1}};
        let release,started;
        const held=new Promise(res=>{started=res;});
        let writes=0;
        item.update=async fields=>{
            if(++writes===1){started();await new Promise(res=>{release=res;});}
            for(const field of ["temporary","max","perturn"])item._source.system[field]=fields["system."+field];
            if(Object.hasOwn(fields,"flags.worldofdarkness.qaBloodCapacity"))item.getFlag=()=>fields["flags.worldofdarkness.qaBloodCapacity"];
        };
        item.getFlag=()=>true;
        const run=kind=>enqueue({id:kind,actor:"v",item:"blood",kind,value:kind==="set"?8:false},{user:owner});
        const a=run(first);await held;const b=run(first==="set"?"bonus":"set");
        assert.deepEqual(track.map(e=>e.stage),["queued","read","queued"]);
        release();await Promise.all([a,b]);
        assert.equal(writes,2);
        assert.equal(track[4].stage,"read");
        assert.deepEqual([track[4].temporary,track[4].max],first==="set"?[8,12]:[10,10]);
        assert.deepEqual(item._source.system,{temporary:8,max:10,perturn:1});
    }
    assert.throws(()=>enqueue({actor:"v",item:"blood",kind:"bonus",value:true},{user:{id:"observer"}}),/unavailable/);
    game.users.activeGM=null;
    assert.deepEqual(await submit(actor,item,"set",8),{ok:false});
});
