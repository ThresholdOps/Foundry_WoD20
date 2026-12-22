const assert = require("node:assert/strict");
const fs = require("node:fs");
const net = require("node:net");
const crypto = require("node:crypto");
const { chromium } = require(process.env.QA_PLAYWRIGHT);
const [socket] = process.argv.slice(2);
const events = [], cases = [];
let phase = "setup";
function note(event) {
    events.push({seq:events.length+1, phase, ...event});
    console.log(JSON.stringify(events.at(-1)));
}
async function main(){
    const proxy=net.createServer(client=>{
        const server=net.connect(socket);
        client.on("error",()=>server.destroy()); server.on("error",()=>client.destroy());
        client.on("close",()=>server.destroy());server.on("close",()=>client.destroy());
        client.pipe(server).pipe(client);
    });
    await new Promise(resolve=>proxy.listen(0,"127.0.0.1",resolve));
    const url="http://127.0.0.1:"+proxy.address().port;
    const browser=await chromium.launch({executablePath:process.env.QA_CHROME,args:["--enable-unsafe-swiftshader"]});
    try {
        const status=async()=>await (await fetch(url+"/api/status")).json();
        const pre=await status(); assert.deepEqual([pre.version,pre.systemVersion,pre.users],["14.371","7.7.0",0]);
        const client=async(name,password)=>{
            const context=await browser.newContext({viewport:{width:1540,height:1080}});
            const p=await context.newPage();
            await p.exposeFunction("audit", note);
            await p.addLocatorHandler(p.locator("#wod-migration-wizard:visible"), async()=>{
                await p.locator('#wod-migration-wizard header [data-action="close"]').click();
            });
            await p.goto(url+"/join");
            await p.selectOption("#join-username",{label:name});
            await p.locator("#join-password").fill(password);
            await p.locator('form[name="join"] button[type="submit"]').click(); await ready(p);console.log("ready",name);return p;
        };
        const ready=p=>p.waitForFunction(()=>globalThis.game?.ready && game.user && game.actors?.size && (game.user.isGM ? game.worldofdarkness?.advantageTraits?.vampire?.virtue?.length : true),null,{timeout:85000});
        const gm=await client("Gamemaster",fs.readFileSync(process.env.QA_PASSWORD_FILE,"utf8").trim());
        const pw=crypto.randomBytes(20).toString("hex");
        const fixture=await gm.evaluate(async pw=>{
            const player=await User.create({name:"Race Owner",role:1,password:pw});
            const a=game.actors.find(x=>x.type==="PC"&&x.system.settings.splat==="vampire");
            await a.update({["ownership."+player.id]:3,"system.bio.splatfields.generation.value":13,"system.bio.splatfields.generation.mod":0});
            const poolId=a.api.getAdvantage("bloodpool").id;
            await a.setFlag("worldofdarkness","qaQueuedPool",poolId);
            return {actorId:a.id,poolId};
        },pw);
        const {actorId}=fixture;
        const owner=await client("Race Owner",pw);
        assert.equal(await owner.evaluate(id=>game.actors.get(id).isOwner&&!game.user.isGM,actorId),true);
        async function open(p){
            await p.evaluate(async id=>{
                for(const w of [...Object.values(ui.windows),...foundry.applications.instances.values()])
                    if(w.constructor.name.includes("MigrationWizard"))await w.close();
                const a=game.actors.get(id);await a.sheet.render({force:true});a.sheet.changeTab("stats","primary");
            },actorId);
        }
        const clients=[gm,owner];
        const pair=fn=>Promise.all(clients.map(fn));
        const flag=(p,active)=>p.evaluate(([id,active])=>game.actors.get(id).setFlag("worldofdarkness","qaBloodCapacity",active).then(()=>true),[actorId,active]);
        const blood=(p,n,max)=>p.waitForFunction(([id,n,max])=>{
            const b=game.actors.get(id).api.getAdvantage("bloodpool")._source.system;
            return b.temporary===n&&(max==null||b.max===max);
        },[actorId,n,max],{timeout:14000});
        const click=(p,n)=>p.locator('#PCActorSheet-Actor-'+actorId+' section[data-tab="stats"] .tempSquareRow[data-key="bloodpool"] [data-index="'+(n-1)+'"]').click({timeout:15000});
        const arm=(p,k)=>p.evaluate(k=>{raceProbe.gates[k]=true;},k);
        const held=(p,k)=>p.waitForFunction(k=>!!raceProbe.held[k],k,{timeout:14000});
        const release=(p,k)=>p.evaluate(k=>{const done=raceProbe.held[k];delete raceProbe.held[k];done();},k);
        const snapshot=async p=>{
            const handle=await p.waitForFunction(id=>{
                const a=game.actors.get(id), b=a.api.getAdvantage("bloodpool")._source.system;
                const m=a.system.advantages.bloodpool?.system, row=a.sheet.element.querySelector('section[data-tab="stats"] .tempSquareRow[data-key="bloodpool"]');
                if(!row?.getClientRects().length||!m)return false;
                const view=[row.querySelectorAll('[data-state="x"]').length,row.querySelectorAll('[data-index]').length];
                if(view[0]!==b.temporary||view[1]!==b.max||m.temporary!==b.temporary||m.max!==b.max)return false;
                return {client:game.user.name,card:view,map:[m.temporary,m.max],item:[b.temporary,b.max],perturn:b.perturn};
            },actorId,{timeout:20000});return handle.jsonValue();
        };
        await pair(p=>p.evaluate(f=>sessionStorage.setItem("bloodFixture",JSON.stringify({...f,session:game.user.name})),fixture));
        const bonus=(p,value)=>p.evaluate(async([id,value])=>{
            const {submit}=await import("/systems/worldofdarkness/module/scripts/qa-blood-queue.js");
            const a=game.actors.get(id);
            return submit(a,a.api.getAdvantage("bloodpool"),"bonus",value);
        },[actorId,value]);
        const resetList=()=>gm.evaluate(()=>{queueAudit.list.length=0;});
        const list=()=>gm.evaluate(()=>queueAudit.list);
        const runSubmit=(p)=>p.evaluate(async id=>{
            const {submit}=await import("/systems/worldofdarkness/module/scripts/qa-blood-queue.js");
            const a=game.actors.get(id);globalThis.pendingBonus=submit(a,a.api.getAdvantage("bloodpool"),"bonus",false);
        },actorId);
        const f5=async()=>{await pair(p=>p.reload({waitUntil:"domcontentloaded"}));
            await pair(p=>p.waitForFunction(()=>globalThis.queueAudit&&globalThis.game?.ready,null,{timeout:85000}));
            await pair(open);return pair(snapshot);
        };
        function verifyState(rows,n,max){for(const row of rows){
            for(const k of ["card","map","item"])assert.deepEqual(row[k],[n,max]);
            assert.equal(row.perturn,1);
        }}
        for(const [first,who] of [["set","Owner"],["bonus","Owner"],["set","GM"],["bonus","GM"],["control","GM"]]){
            phase="setup-"+first+"-"+who;
            await pair(open);
            assert.deepEqual(await bonus(gm,true),{ok:true});
            const start=first==="control"?11:12;
            await click(gm,start);await pair(p=>blood(p,start,12));verifyState(await pair(snapshot),start,12);
            await resetList();
            phase=first+"-"+who;
            const remover=who==="GM"?gm:owner;
            if(first!=="control"){
                await gm.evaluate(()=>{queueAudit.armed=true;});
                if(first==="set")await click(owner,8);else await runSubmit(remover);
                await gm.waitForFunction(()=>!!queueAudit.release,null,{timeout:18000});
                if(first==="set")await runSubmit(remover);else await click(owner,8);
                await gm.waitForFunction(()=>queueAudit.list.filter(e=>e.kind==="queued").length===2,null,{timeout:18000});
                // Exercise upstream preparation while one write and the following request are held.
                await pair(p=>p.evaluate(id=>game.actors.get(id).prepareData(),actorId));
                const blocked=await list();
                assert.deepEqual(blocked.map(e=>e.kind),["queued","read","queued"]);
                assert.equal(blocked[1].temporary,12);
                verifyState(await pair(snapshot),12,12);
                await gm.evaluate(()=>queueAudit.release());
            }else await runSubmit(remover);
            await remover.evaluate(()=>pendingBonus);
            const count=first==="control"?1:2;
            await gm.waitForFunction(n=>queueAudit.list.filter(e=>e.kind==="committed").length===n,count,{timeout:18000});
            const be=await list();
            const reads=be.filter(e=>e.kind==="read"),done=be.filter(e=>e.kind==="committed");
            if(count===2){
                assert.deepEqual(reads.map(e=>[e.temporary,e.max]),[[12,12],first==="set"?[8,12]:[10,10]]);
                assert.ok(be.indexOf(done[0])<be.indexOf(reads[1]));
            }
            const n=first==="control"?10:8;
            await pair(p=>blood(p,n,10));
            const after=await f5();verifyState(after,n,10);
            const ev=events.filter(e=>e.phase===phase);
            assert.deepEqual(ev.filter(e=>e.kind==="boot-init").map(e=>e.client).sort(),["Gamemaster","Race Owner"]);
            assert.equal(ev.filter(e=>e.doc==="Actor" && ["attempt","send"].includes(e.kind)).length,0);
            for(const k of ["attempt","send","ack"]){
                const writes=ev.filter(e=>e.kind===k&&e.doc==="Item");
                assert.equal(writes.length,count,k+" count "+phase);
                assert.ok(writes.every(e=>e.client==="Gamemaster"),k+" non-GM writer");
                assert.deepEqual(writes.map(e=>e.id),done.map(e=>e.id),k+" outside queue");
            }
            if(count===2)assert.ok(ev.find(e=>e.kind==="ack"&&e.id===done[0].id).seq < ev.find(e=>e.kind==="read"&&e.id===done[1].id).seq);
            cases.push({phase,after,reads,done,pass:true});console.log("PASS",phase);
        }
        phase="no-GM";
        await gm.context().close();
        await owner.waitForFunction(()=>!game.users.activeGM,null,{timeout:30000});
        await owner.evaluate(()=>{globalThis.denied=[];const warn=ui.notifications.warn.bind(ui.notifications);
            ui.notifications.warn=(s,...args)=>{denied.push(s);return warn(s,...args);};});
        await click(owner,8);assert.deepEqual(await bonus(owner,true),{ok:false});
        const warnings=await owner.evaluate(()=>denied);
        assert.equal(warnings.filter(s=>s==="Blood Pool requires an active GM.").length,2);
        verifyState([await snapshot(owner)],10,10);
        assert.equal(events.filter(e=>e.phase===phase && ["attempt","send"].includes(e.kind)).length,0);
        cases.push({phase,warnings,pass:true});
        await owner.context().close();
        for(let i=0;i<50&&(await status()).users;i++)await new Promise(r=>setTimeout(r,200));
        assert.equal((await status()).users,0);console.log("users: 0");
    } finally {
        fs.writeFileSync(__dirname+"/journal.json",JSON.stringify({cases,events},null,2));
        await browser.close();proxy.close();
    }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
