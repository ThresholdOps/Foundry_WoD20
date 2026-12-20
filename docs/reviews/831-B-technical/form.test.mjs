// Offline Chromium. Read helpers from the operator's own copy of Foundry 14.371.
import fs from "node:fs";
import path from "node:path";
import {createRequire} from "node:module";
import {pathToFileURL} from "node:url";
import test from "node:test";
import assert from "node:assert/strict";
const root=path.resolve(process.env.SYSTEM_ROOT || "../../..");
const load=rel=>import(pathToFileURL(path.join(root,rel)).href);
const {installFoundryEnv}=await load("tests/helpers/foundry-env.mjs");
installFoundryEnv({config:{attributeSettings:"20th"}});
// Persistence boundary: capture exactly what WoD20 delegates to Foundry's ItemSheet.
foundry.appv1={sheets:{ItemSheet:class {async _updateObject(_event,data){return structuredClone(data);}}}};
const {default:Sheet}=await load("module/items/template/item-sheet.js");
const {getPowerDice1List,getPowerDice2List}=await load("module/scripts/select/power-roll.js");
const lang=JSON.parse(fs.readFileSync(path.join(root,"lang/en.json")));
game.i18n.localize=k=>k.split(".").reduce((o,p)=>o?.[p],lang)??k;
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT || "playwright");
const core=fs.readFileSync(process.env.FOUNDRY_MJS,"utf8");
const names=["selectOptions","createSelectInput","setInputAttributes","prepareSelectOptionGroups","_appendOption","_appendOptgroup"];
const helpers=names.map(n=>{
    const f=core.match(new RegExp("^function "+n+"\\([^]*?^\\}","m"));
    assert.ok(f,n);return f[0];
}).join("\n");
test("both real selectors: select, serialize, reopen, transfer and serialize again",async()=>{
    const browser=await chromium.launch({executablePath:process.env.CHROMIUM || undefined});
    try {
        const page=await browser.newPage();
        await page.setContent("<form></form>");
        await page.addScriptTag({content:helpers+"\nwindow.foundry={applications:{fields:{createSelectInput}}}; window.Handlebars={SafeString:String};"});
        const item={type:"Power",system:{type:"wod.types.disciplinepower",isrollable:true}};
        const output=[];
        for(const [index,list] of [getPowerDice1List,getPowerDice2List].entries()) {
            const key="system.dice"+(index+1);
            const rows=list(item);
            const results=await page.evaluate(({key,rows})=>{
                const form=document.querySelector("form");
                function reopen(value) {
                    form.innerHTML='<select name="'+key+'">'+selectOptions(rows,{hash:{selected:value,localize:false}})+'</select>';
                    return form.elements[0];
                }
                const records=[];
                for(const label of ["Conscience","Conviction","Self-Control","Instinct","Courage"]) {
                    let s=reopen("");
                    s.selectedIndex=[...s.options].findIndex(o=>o.text===label);
                    const saved=new FormData(form).get(key);
                    s=reopen(saved);
                    records.push({key,label,saved,reopened:s.selectedOptions[0].text});
                }
                reopen("conviction");
                records.push({key,unoffered:"conviction",submitted:new FormData(form).get(key)});
                return records;
            },{key,rows});
            assert.deepEqual(results.map(r=>r.saved??r.submitted),["conscience","conscience","selfcontrol","selfcontrol","courage",""]);
            assert.deepEqual(results.slice(0,5).map(r=>r.reopened),["Conviction","Conviction","Instinct","Instinct","Courage"]);
            for(const row of results) {
                const submitted={name:"renamed", [key]:row.saved??row.submitted};
                const forwarded=await Sheet.prototype._updateObject.call({item,editors:{}},null,submitted);
                assert.deepEqual(forwarded,submitted);
            }
            output.push(...results);
        }
        if(process.env.EVIDENCE) fs.writeFileSync(path.join(process.env.EVIDENCE,"form.json"),JSON.stringify(output,null,2)+"\n");
    } finally {await browser.close();}
});
