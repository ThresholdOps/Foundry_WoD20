// Run from the report directory. Open only disposable copies: LevelDB takes a lock.
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { ClassicLevel } = require(process.env.CLASSIC_LEVEL || "classic-level");
const root = path.resolve(process.env.SYSTEM_ROOT || "../../..");
const keep = new Set(["path","conscience","selfcontrol","conviction","instinct","courage","mercy","vision","zeal"]);
const read = f => JSON.parse(fs.readFileSync(path.join(root,f)));
function trait(i) {
    const s=i.system;
    return {name:i.name,source:i._id,id:s.id,label:s.label,group:s.group,roll:s.roll,
        permanent:s.permanent,temporary:s.temporary,max:s.max,settings:Object.fromEntries(
            ["isvisible","useroll","usepermanent","usetemporary","usebothrolls","highertemporary"].map(k=>[k,s.settings?.[k]]))};
}
async function items(pack) {
    const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"virtue-inventory-"));
    const db=new ClassicLevel(tmp,{valueEncoding:"json",createIfMissing:false});
    try {
        fs.cpSync(path.join(root,"packs",pack),tmp,{recursive:true});
        await db.open();
        const docs=[];
        for await(const [key,value] of db.iterator()) if(key.startsWith("!items!")) docs.push(value);
        return docs;
    } finally {await db.close();fs.rmSync(tmp,{recursive:true});}
}
(async()=>{
    const splats=(await items("splats")).filter(i=>i.type==="Splat").map(i=>{
        const s=i.system, cfg=s.settings;
        return {name:i.name,_id:i._id,game:cfg.game,era:cfg.era,splat:cfg.id,variant:cfg.variant,
            traits:Object.values(s.advantages||{}).filter(a=>keep.has(a.system?.id)||a.system?.group==="virtue").map(trait)};
    });
    const matches = [], counts = {};
    for(const entry of fs.readdirSync(path.join(root,"packs"),{withFileTypes:true}).filter(e=>e.isDirectory())) {
        const docs=await items(entry.name);
        counts[entry.name]=docs.length;
        for(const doc of docs) {
            const s=doc.system??{};
            if((doc.type==="Power" && [s.dice1,s.dice2].some(k=>keep.has(k))) ||
               (doc.type==="Ability" && [s.id,doc._id].some(k=>keep.has(k)))) {
                matches.push({pack:entry.name,documentId:doc._id,name:doc.name,type:doc.type,systemId:s.id,dice1:s.dice1,dice2:s.dice2});
            }
        }
    }
    const advantages=(await items("advantages")).filter(i=>keep.has(i.system?.id)||i.system?.group==="virtue").map(trait);
    const schema=read("template.json").Actor;
    const legacy={};
    for(const [type,def] of Object.entries(schema)) if(def.templates) {
        const layers=def.templates.map(t=>schema.templates[t]);
        const virtues=Object.assign({},...layers.map(t=>t.advantages?.virtues),def.advantages?.virtues);
        legacy[type]={templates:def.templates,virtues,conviction:layers.find(t=>t.advantages?.conviction)?.advantages.conviction??null,
            // Creation and variant flags are documented separately from schema availability.
            path:layers.find(t=>t.advantages?.path)?.advantages.path??null};
    }
    fs.writeFileSync("inventory.json",JSON.stringify({splats,advantages,legacy,packScan:{counts,matches}},null,2)+"\n");
})().catch(err=>{console.error(err);process.exitCode=1;});
