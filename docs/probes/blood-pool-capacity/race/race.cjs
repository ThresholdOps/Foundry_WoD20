const assert = require("node:assert/strict");
const fs = require("node:fs");
const net = require("node:net");
const crypto = require("node:crypto");
const { chromium } = require(process.env.QA_PLAYWRIGHT);
const [socket, mode] = process.argv.slice(2);
const events = [], cases = [];
let phase = "setup";
function note(event) {
    events.push({seq:events.length+1, phase, ...event});
    console.log(JSON.stringify(events.at(-1)));
}
async function instrument({actorId, poolId}) {
    const a=game.actors.get(actorId);
    const q=globalThis.raceProbe={gates:{}, held:{}, enabled:false};
    const log=(kind,doc,fields,author=game.user.name)=>window.audit({kind,doc,fields,author,client:game.user.name});
    q.gate=async (name,fields)=>{
        if (!q.gates[name]) return;
        delete q.gates[name];
        const gate=new Promise(resolve=>{q.held[name]=resolve;});
        await log("held-"+name,"Item",fields);
        await gate;
    };
    q.afterRead=(read,target)=>q.gate("read",{read,target});
    const socket=foundry.helpers.SocketInterface, send=socket.dispatch;
    socket.dispatch=async function(event,r,...rest){
        if(!q.enabled || event!=="modifyDocument" || r.action!=="update" || !["Item","Actor"].includes(r.type))
            return send.call(this,event,r,...rest);
        const id=r.type==="Actor"?actorId:poolId;
        const row=r.operation.updates?.find(x=>x._id===id);
        if(!row) return send.call(this,event,r,...rest);
        const flat=foundry.utils.flattenObject(row);
        const fields=Object.fromEntries(Object.entries(flat).filter(([k])=>k!=="_id"));
        if(r.type==="Item"){
            if(fields["system.temporary"]===8) await q.gate("spend",fields);
            if(fields["system.temporary"]===10) await q.gate("clamp",fields);
        }
        await log("send",r.type,fields);
        const result=await send.call(this,event,r,...rest);
        await log("ack",r.type,fields);
        return result;
    };
    for(const doc of ["Actor","Item"]) Hooks.on("update"+doc,(d,changes,options,user)=>{
        if(!q.enabled || d.id!==(doc==="Actor"?actorId:poolId))return;
        const fields=foundry.utils.flattenObject(changes);
        delete fields._id;
        void log("applied",doc,fields,game.users.get(user)?.name);
    });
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
            return {actorId:a.id,poolId:a.api.getAdvantage("bloodpool").id};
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
        for(const overlap of [false,true]){
            phase=overlap?"GM-removes-during-owner-spend":"owner-removes-then-spends";
            await pair(open);console.log("open",phase);
            await flag(gm,true);
            await gm.waitForFunction(id=>game.actors.get(id).api.getAdvantage("bloodpool")._source.system.max===12,actorId);
            await click(gm,12);await pair(p=>blood(p,12,12));
            const initial=await pair(snapshot);console.log("start",JSON.stringify(initial));
            await pair(p=>p.evaluate(instrument,fixture));
            await pair(p=>p.evaluate(()=>{raceProbe.enabled=true;}));
            const remover=overlap?gm:owner;
            const delayed=mode==="prototype"?gm:remover;
            const key=mode==="prototype"?"clamp":"read";
            await arm(delayed,key);
            if(overlap){
                await arm(owner,"spend"); await click(owner,8); await held(owner,"spend");
            }
            // Start the real actor update; the barrier must not depend on completion of its hook.
            await remover.evaluate(id=>{void game.actors.get(id).setFlag("worldofdarkness","qaBloodCapacity",false);},actorId);
            await held(delayed,key);
            if(overlap) await release(owner,"spend"); else await click(owner,8);
            await pair(p=>blood(p,8,10));
            const atEight=await pair(snapshot);
            await release(delayed,key);
            await pair(p=>blood(p,10,10));
            await pair(p=>p.reload({waitUntil:"domcontentloaded"}));
            await pair(async p=>{
                try {await p.waitForFunction(()=>globalThis.game?.ready,null,{timeout:85000});}
                catch(e){console.log("reload-state",p.url(),await p.evaluate(()=>({title:document.title,ready:globalThis.game?.ready,user:globalThis.game?.user?.name,join:!!document.querySelector("#join-username")})));throw e;}
            });await pair(open);console.log("open",phase);
            const afterF5=await pair(snapshot);
            cases.push({phase,initial,atEight,afterF5,pass:afterF5.every(x=>x.item[0]===8&&x.item[1]===10)});
            console.log("CASE",JSON.stringify(cases.at(-1)));
        }
        await Promise.all(clients.map(p=>p.context().close()));
        for(let i=0;i<50&&(await status()).users;i++)await new Promise(r=>setTimeout(r,200));
        assert.equal((await status()).users,0);
    } finally {
        fs.writeFileSync(__dirname+"/"+mode+".json",JSON.stringify({mode,cases,events},null,2));
        await browser.close();proxy.close();
    }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
