// Kandydat łączony, Foundry 14.371, MG i gracz-właściciel. Trzy przypadki, wszystkie mają przejść.
// upgrade: pula z historią starego protokołu, jego paczka czeka, nowy kod zapisuje, stara paczka rusza.
// same-token: dwie gotowe paczki z tym samym bieżącym znacznikiem, obie kolejności, jedna zatwierdzona, druga ponawia.
// owner-after-conflict: po konflikcie i wyjściu MG właściciel zapisuje serię, zostają dwa znaczniki.
const assert=require("node:assert/strict"),fs=require("node:fs"),net=require("node:net"),crypto=require("node:crypto");
const {chromium}=require(process.env.QA_PLAYWRIGHT);
const [socket,mode]=process.argv.slice(2);
const events=[],cases=[];let phase="setup";
function note(e){events.push({seq:events.length+1,phase,...e});console.log(JSON.stringify(events.at(-1)));}

// W przeglądarce: rejestruje i wstrzymuje wysyłkę paczki ze znacznikiem krwi, po przygotowaniu jej przez klienta.
function instrument(){
    const probe=globalThis.bloodProbe={armed:false,release:null,sent:0};
    const text=value=>{const seen=new WeakSet();return JSON.stringify(value,(k,v)=>{
        if(v&&typeof v==="object"){if(seen.has(v))return undefined;seen.add(v);}return v;})??"";};
    const S=foundry.helpers.SocketInterface,send=S.dispatch;
    S.dispatch=async function(event,...args){
        const body=text(args);
        if(!body.includes("bloodReceipt")&&!body.includes("bloodToken"))return send.call(this,event,...args);
        if(probe.armed){
            probe.armed=false;await window.audit({kind:"held",client:game.user.name,event,body});
            await new Promise(resolve=>{probe.release=resolve;});probe.release=null;
        }
        probe.sent++;await window.audit({kind:"send",client:game.user.name,event,body});
        try{const r=await send.call(this,event,...args);await window.audit({kind:"response",client:game.user.name,body:text(r)});return r;}
        catch(e){await window.audit({kind:"rejected",client:game.user.name,error:String(e?.message??e)});throw e;}
    };
}
async function main(){
    const proxy=net.createServer(client=>{const server=net.connect(socket);
        client.on("error",()=>server.destroy());server.on("error",()=>client.destroy());
        client.on("close",()=>server.destroy());server.on("close",()=>client.destroy());client.pipe(server).pipe(client);});
    await new Promise(resolve=>proxy.listen(0,"127.0.0.1",resolve));
    const url="http://127.0.0.1:"+proxy.address().port;
    const browser=await chromium.launch({executablePath:process.env.QA_CHROME,args:["--enable-unsafe-swiftshader"]});
    try{
        const status=async()=>await(await fetch(url+"/api/status")).json();
        const pre=await status();assert.deepEqual([pre.version,pre.users],["14.371",0]);
        const ready=p=>p.waitForFunction(()=>globalThis.game?.ready&&game.user&&game.actors?.size,null,{timeout:85000});
        const login=async(name,password)=>{
            const p=await(await browser.newContext({viewport:{width:1540,height:1080}})).newPage();
            await p.exposeFunction("audit",note);
            await p.addLocatorHandler(p.locator("#wod-migration-wizard:visible"),async()=>{await p.locator('#wod-migration-wizard header [data-action="close"]').click();});
            await p.goto(url+"/join");await p.selectOption("#join-username",{label:name});await p.locator("#join-password").fill(password);
            await p.locator('form[name="join"] button[type="submit"]').click();await ready(p);await p.evaluate(instrument);return p;
        };
        const gm=await login("Gamemaster",fs.readFileSync(process.env.QA_PASSWORD_FILE,"utf8").trim());
        const pw=crypto.randomBytes(20).toString("hex");
        let actorId=await gm.evaluate(async pw=>{
            const player=await User.create({name:"Token Owner",role:1,password:pw});
            const a=game.actors.find(x=>x.type==="PC"&&x.system.settings.splat==="vampire");
            await a.update({["ownership."+player.id]:3});
            const g=a.system.bio.splatfields.generation;
            if(Number(g.value)-Number(g.mod||0)!==13)throw Error("Aktor QA nie jest 13. pokolenia: zmiana pokolenia zapisałaby pierwszy znacznik.");
            return a.id;
        },pw);
        const owner=await login("Token Owner",pw);
        const open=p=>p.evaluate(async id=>{
            for(const w of [...Object.values(ui.windows),...foundry.applications.instances.values()])if(w.constructor.name.includes("MigrationWizard"))await w.close();
            const a=game.actors.get(id);await a.sheet.render({force:true});a.sheet.changeTab("stats","primary");},actorId);
        const click=(p,n)=>p.locator('#PCActorSheet-Actor-'+actorId+' section[data-tab="stats"] .tempSquareRow[data-key="bloodpool"] [data-index="'+(n-1)+'"]').click({timeout:15000});
        const read=p=>p.evaluate(id=>{const a=game.actors.get(id),b=a.api.getAdvantage("bloodpool"),s=b._source.system,m=a.system.advantages.bloodpool.system;
            const row=a.sheet.element?.querySelector?.('section[data-tab="stats"] .tempSquareRow[data-key="bloodpool"]');
            return{client:game.user.name,raw:[s.temporary,s.max],perturn:s.perturn,map:[m.temporary,m.max],
                card:row?[row.querySelectorAll('[data-state="x"]').length,row.querySelectorAll('[data-index]').length]:null,
                bonus:a.items.find(i=>i.name==="QA +2")?.system.isactive??null,markers:[...b.effects].map(e=>e.id)};},actorId);
        const raw=(p,t,m)=>p.waitForFunction(([id,t,m])=>{const s=game.actors.get(id).api.getAdvantage("bloodpool")._source.system;return s.temporary===t&&s.max===m;},[actorId,t,m],{timeout:15000});
        const setBonus=(p,on)=>p.evaluate(async([id,on])=>{const a=game.actors.get(id),b=a.items.find(i=>i.name==="QA +2");
            if(b)await b.update({"system.isactive":on});else await a.createEmbeddedDocuments("Item",[{name:"QA +2",type:"Bonus",system:{type:"blood_pool_capacity",value:2,isactive:on}}]);},[actorId,on]);
        const hold=p=>p.evaluate(()=>{bloodProbe.armed=true;});
        const held=p=>p.waitForFunction(()=>!!bloodProbe.release,null,{timeout:15000});
        const release=async(p,name="Token Owner")=>{const n=events.length;await p.evaluate(()=>bloodProbe.release());
            for(let i=0;i<150&&!events.slice(n).some(e=>["response","rejected"].includes(e.kind)&&e.client===name);i++)await new Promise(r=>setTimeout(r,100));
            assert.ok(events.slice(n).some(e=>["response","rejected"].includes(e.kind)),"brak odpowiedzi na zwolnioną paczkę");await new Promise(r=>setTimeout(r,4000));};
        const f5=async pages=>{for(const p of pages){await p.reload({waitUntil:"domcontentloaded"});await ready(p);await p.evaluate(instrument);await open(p);}await new Promise(r=>setTimeout(r,1500));return Promise.all(pages.map(read));};
        const verdict=(rows,t,m,bonus)=>rows.every(r=>[r.raw,r.map,r.card].every(x=>x&&x[0]===t&&x[1]===m)&&r.perturn===1&&r.bonus===bonus);
        const finish=c=>{cases.push({phase,...c});console.log(c.pass?"PASS":"FAIL",phase);};
        await open(gm);await open(owner);
        assert.deepEqual((await read(gm)).markers,[],"pula QA ma już znaczniki");

        const copy=async name=>{actorId=await gm.evaluate(async([id,name])=>(await game.actors.get(id).clone({name},{save:true})).id,[source,name]);
            await owner.waitForFunction(id=>game.actors.get(id)?.isOwner,actorId,{timeout:15000});await open(gm);await open(owner);};
        const source=actorId;
        const oldWrite=(p,n)=>p.evaluate(async([id,n])=>{const {writeItems}=await import("/systems/worldofdarkness/module/scripts/blood-pool-old.js");
            const a=game.actors.get(id),b=a.api.getAdvantage("bloodpool");
            globalThis.pending=Promise.resolve(writeItems("update",[{_id:b.id,"system.temporary":n}],{parent:a})).then(()=>"ok",e=>String(e));},[actorId,n]);
        const last=(kind,client)=>events.filter(e=>e.phase===phase&&e.kind===kind&&e.client===client);

        await copy("QA upgrade");phase="upgrade";
        for(const n of (await read(gm)).raw[0]===2?[6,2,4]:[2,6,4]){await oldWrite(gm,n);await gm.evaluate(()=>pending);await raw(owner,n,10);}
        const oldMarkers=(await read(gm)).markers;assert.equal(oldMarkers.length,3,"historia starego protokołu");
        await hold(owner);await oldWrite(owner,3);await held(owner);
        for(const n of [5,9,10]){await click(gm,n);await raw(gm,n,10);await raw(owner,n,10);}
        await release(owner);const outcome=await owner.evaluate(()=>pending);
        let before=await Promise.all([gm,owner].map(read)),after=await f5([gm,owner]);
        finish({outcome,oldMarkers,before,after,pass:verdict([...before.map(r=>({...r,card:r.raw})),...after],10,10,null)&&
            after.every(r=>r.markers.length===5&&oldMarkers.every(id=>r.markers.includes(id)))});

        await copy("QA token");
        for(const first of ["GM","owner"]){
            phase="same-token-"+first+"-first";
            await setBonus(gm,true);await open(gm);await click(gm,11);await raw(gm,11,12);await click(gm,12);await raw(gm,12,12);await raw(owner,12,12);await open(owner);
            const start=(await read(gm)).markers;assert.equal(start.length,2);
            await hold(owner);await hold(gm);await click(owner,8);await held(owner);
            await gm.evaluate(id=>{globalThis.pending=game.actors.get(id).items.find(i=>i.name==="QA +2").update({"system.isactive":false}).then(()=>"ok",e=>String(e));},actorId);await held(gm);
            // Obie paczki muszą usuwać ten sam znacznik: ten z dwóch, który nie jest blokadą BloodRev.
            const token=start.find(id=>!id.startsWith("BloodRev"));
            const both=["Gamemaster","Token Owner"].every(c=>last("held",c).at(-1).body.includes(token));
            if(first==="GM"){await release(gm,"Gamemaster");await raw(owner,10,10);await release(owner);}
            else{await release(owner);await raw(gm,8,12);await release(gm,"Gamemaster");}
            await raw(gm,8,10);await raw(owner,8,10);
            const sends=[last("send","Gamemaster").length,last("send","Token Owner").length];
            // Zapisy przygotowujące MG też są liczone, dlatego porównujemy przyrost od chwili wstrzymania.
            const mark=Math.min(...["Gamemaster","Token Owner"].map(c=>last("held",c).at(-1).seq));
            const after2=["Gamemaster","Token Owner"].map(c=>last("send",c).filter(e=>e.seq>mark).length);
            before=await Promise.all([gm,owner].map(read));after=await f5([gm,owner]);
            finish({both,sends,sendsAfterHold:after2,before,after,pass:both&&
                JSON.stringify(after2)===JSON.stringify(first==="GM"?[1,2]:[2,1])&&
                verdict([...before.map(r=>({...r,card:r.raw})),...after],8,10,false)&&after.every(r=>r.markers.length===2)});
        }

        phase="owner-after-conflict";
        await gm.context().close();await owner.waitForFunction(()=>!game.users.activeGM,null,{timeout:30000});await open(owner);
        for(const n of [7,6,5,4,9,3]){await click(owner,n);await raw(owner,n,10);}
        await setBonus(owner,true);await raw(owner,3,12);await open(owner);await click(owner,12);await raw(owner,12,12);await setBonus(owner,false);await raw(owner,10,10);
        after=await f5([owner]);
        finish({after,pass:verdict(after,10,10,false)&&after[0].markers.length===2});
        await owner.context().close();
    }finally{
        fs.writeFileSync(__dirname+"/"+mode+".json",JSON.stringify({mode,cases,events},null,2));
        await browser.close();proxy.close();
    }
    const passed=cases.map(c=>c.pass);console.log(mode,JSON.stringify(cases.map(c=>[c.phase,c.pass])));
    assert.deepEqual(passed,[true,true,true,true],"wynik inny niż oczekiwany");
}
main().catch(e=>{console.error(e);process.exitCode=1;});
