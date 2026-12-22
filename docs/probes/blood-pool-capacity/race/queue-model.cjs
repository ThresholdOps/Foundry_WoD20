const {test} = require("node:test");
const assert = require("node:assert/strict");
function gate(){let release;const done=new Promise(resolve=>{release=resolve;});return {done,release};}
for(const first of ["remove","set-eight"]) test("one writer, queued first: "+first,async()=>{
    const db={blood:12,max:12}, read=gate(), resume=gate(), trace=[];
    let tail=Promise.resolve();
    function submit(operation){
        const result=tail.then(async()=>{
            const old=db.blood;
            trace.push(operation+" read "+old);
            if(operation===first){read.release();await resume.done;}
            if(operation==="remove"){db.max=10;db.blood=Math.min(old,db.max);}
            else db.blood=Math.min(8,db.max);
            trace.push(operation+" saved "+db.blood);
        });
        tail=result.catch(()=>{});
        return result;
    }
    const a=submit(first);
    await read.done;
    const second=first==="remove"?"set-eight":"remove", b=submit(second);
    await Promise.resolve();
    assert.deepEqual(trace,[first+" read 12"]);
    resume.release();await Promise.all([a,b]);
    assert.deepEqual(db,{blood:8,max:10});
    assert.equal(trace[2],second+" read "+(first==="remove"?10:8));
});
