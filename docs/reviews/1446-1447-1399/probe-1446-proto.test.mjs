// Sondy: #1446, #1447, #1399 na upstream main. UP=<repo> node --test probe-1446.test.mjs. Atrapy Foundry, nie Foundry.
import test from "node:test";
const up = process.env.UP;
const { installEnvWithRegister } = await import(`${up}/tests/helpers/advantage-register.mjs`);
const { installScriptedRoll } = await import(`${up}/tests/helpers/scripted-roll.mjs`);
const F = await import(`${up}/tests/helpers/fake-actor.mjs`);
const cfg = { config: { attributeSettings: "20th", rollSettings: true, specialityLevel: 4 } };
let env = installEnvWithRegister(cfg);
globalThis.Actor = class {};
foundry.abstract = { DataModel: class {}, TypeDataModel: class { prepareDerivedData() {} } };
const imp = p => import(`${up}/module/${p}`);
const BonusHelper = (await imp("scripts/bonus-helpers.js")).default;
const { DialogGeneralRoll, GeneralRoll } = await imp("dialogs/dialog-generalroll.js");
const { DialogPower, Power } = await imp("dialogs/dialog-power.js");
const { DialogAreteCasting, Rote } = await imp("dialogs/dialog-aretecasting.js");
const { DialogCheckFrenzy, VampireFrenzy } = await imp("dialogs/dialog-checkfrenzy.js");
const API = (await imp("actor/api-handler.js")).default;
const { WoDActor } = await imp("actor/data/wod-actor-base.js");
const { calculateTotals } = await imp("scripts/totals.js");
const ActionHelper = (await imp("scripts/action-helpers.js")).default;
const out = (id, v) => console.log(`>> ${id}: ${typeof v === "string" ? v : JSON.stringify(v)}`);
class FA { constructor(o, p) { this.object = o; this.options = { classes: [], ...p }; } getData() { return { object: this.object }; } render() {} close() {} }

const adv = (id, roll, extra = {}) => ({ _id: "adv-" + id, type: "Advantage", name: id, system: { id, label: id, group: "", permanent: roll, temporary: roll, max: 10, roll,
    settings: { isvisible: true, useroll: true, usepermanent: true, usetemporary: true }, ...extra } });
const bonus = (type, settingtype, value, isactive = true) => ({ name: type, type, settingtype, value, isactive });
const standalone = b => ({ _id: "bonus-" + b.type + b.settingtype, type: "Bonus", name: b.name, system: { type: b.type, settingtype: b.settingtype, value: b.value, isactive: b.isactive } });
const carrier = (...list) => ({ _id: "relic", type: "Item", name: "Relic", system: { type: "wod.types.item", isactive: true, bonuslist: list } });
function pc(items = []) {
    const a = F.actorDocument(F.createPcActor({ items }));
    for (const k of Object.keys(a.system.attributes)) a.system.attributes[k].speciality = "";
    a.system.abilities = {}; a.system.bio = { splatfields: {} };
    a.system.settings.powers = { defaultmaxvalue: 5 }; a.system.settings.abilities = { defaultmaxvalue: 5 }; a.system.settings.attributes = { defaultmaxvalue: 5 };
    a.system.advantages = Object.fromEntries(items.filter(i => i.type === "Advantage").map(i => [i.system.id, structuredClone(i)]));
    a.api = new API(a);
    a.getEmbeddedDocument = (t, id) => items.find(i => i._id === id);
    env = installEnvWithRegister({ ...cfg, actors: [a] }); globalThis.FormApplication = FA;
    return a;
}
const mk = (C, a, o) => { const d = new C(a, o); d.options ??= { classes: [] }; return d; };
const direct = (a, key) => { const r = new GeneralRoll(key, "noability", a); return Object.assign(Object.create(DialogGeneralRoll.prototype), { actor: a, object: r, options: { classes: [] }, close() {}, render() {} }); };
const powerD = (a, dice1, dice2 = "") => mk(DialogPower, a, new Power({ _id: "p", name: "P", type: "Power", system: { type: "wod.types.power", dice1, dice2, bonus: 0, difficulty: 6, description: "", details: "" } }));
async function count(d, fn) { const r = installScriptedRoll(Array(30).fill(6)); await d[fn]({ preventDefault() {} }); await new Promise(s => setImmediate(s)); return r.rolls.length; }

test("A #1446 rzut bezposredni i moc", async () => {
    for (const [name, items] of [["bez premii", []],
        ["attribute_dice_buff/willpower samodzielny", [standalone(bonus("attribute_dice_buff", "willpower", 2))]],
        ["attribute_dice_buff/willpower bonuslist", [carrier(bonus("attribute_dice_buff", "willpower", 2))]],
        ["ability_buff/willpower bonuslist", [carrier(bonus("ability_buff", "willpower", 2))]],
        ["ability_buff/willpower samodzielny", [standalone(bonus("ability_buff", "willpower", 2))]],
        ["advantage_dice_buff/willpower", [carrier(bonus("advantage_dice_buff", "willpower", 2))]]]) {
        const a = pc([adv("willpower", 5), ...items]);
        const g = direct(a, "willpower"); await g.getData(); const n0 = await count(g, "_generalRoll");
        const p1 = powerD(a, "willpower"); await p1.getData(); const n1 = await count(p1, "_rollPower");
        const p2 = powerD(a, "wits", "willpower"); await p2.getData(); const n2 = await count(p2, "_rollPower");
        const r = installScriptedRoll(Array(30).fill(6)); await a.api.rollAdvantage("willpower");
        out("A " + name, { direct: n0, "moc dice1": n1, "moc wits+dice2": n2, api: r.rolls.length });
    }
});
test("B2 proto", async () => { const e=(k,v,a=true)=>carrier(bonus("advantage_dice_buff",k,v,a)); const W=async(items,d1,d2)=>{const a=pc(items);const p=powerD(a,d1,d2);const r=[];for(let i=0;i<3;i++){await p.getData();r.push([p.object.attributeValue,p.object.abilityValue]);}return JSON.stringify(r)+" kosci "+await count(p,"_rollPower")};
out("B2 brak willpower",await W([e("willpower",2)],"wits","willpower"));out("B2 willpower 0",await W([adv("willpower",0),e("willpower",2)],"wits","willpower"));out("B2 nieaktywna",await W([adv("willpower",5),e("willpower",2,false)],"wits","willpower"));out("B2 ta sama cecha w obu polach",await W([adv("willpower",5),e("willpower",2)],"willpower","willpower"));out("B2 path",await W([adv("path",7),e("path",1)],"path","path"));
out("B2 conviction Hunter+Demon",await W([adv("conviction",3,{group:"virtue"}),e("conviction",2)],"wits","conviction"));
const a=pc([adv("selfcontrol",3),adv("bloodpool",0,{temporary:4,roll:0}),e("selfcontrol",3)]);const z=new VampireFrenzy({type:"Vampire"});z.rageBonus=0;z.totalDifficulty=6;out("B2 szal, krew 4",await count(Object.assign(Object.create(DialogCheckFrenzy.prototype),{actor:a,object:z,close(){},render(){},_calculateDifficulty:()=>true}),"_checkFrenzy"));});
test("B zero i brak cechy", async () => {
    for (const [name, items] of [["willpower 0", [adv("willpower", 0)]], ["brak willpower", []]]) {
        const a = pc(items);
        const p = powerD(a, "wits", "willpower"); await p.getData(); out("B moc " + name, { v: p.object.abilityValue, nazwa: p.object.abilityName, kosci: await count(p, "_rollPower") });
        const ce = console.error; let errs = 0; console.error = () => errs++;
        const g = direct(a, "willpower"); await g.getData(); out("B direct " + name, { v: String(g.object.attributeValue), nazwa: g.object.attributeName, bledyKonsoli: errs, kosci: await count(g, "_generalRoll") }); console.error = ce;
    }
});
test("C ponowny render: wzorzec += na nierozwiazanej cesze", async () => {
    const a = pc([carrier(bonus("ability_buff", "occult", 2))]);
    const p = powerD(a, "wits", "occult"); const v = []; for (let i = 0; i < 3; i++) { await p.getData(); v.push(p.object.abilityValue); }
    out("C moc, PC bez Occult, ability_buff +2, 3 rendery abilityValue", v);
    const b = pc([carrier(bonus("ability_buff", "occult", 2)), { _id: "ab", type: "Ability", name: "Occult", system: { id: "occult", label: "occult", value: 3, speciality: "", settings: { isvisible: true } } }]);
    const q = powerD(b, "wits", "occult"); const w = []; for (let i = 0; i < 3; i++) { await q.getData(); w.push(q.object.abilityValue); }
    out("C moc, PC z Occult 3", w);
});
test("D attribute_auto_buff na kluczu Zalety", async () => {
    const a = pc([adv("willpower", 5), carrier(bonus("attribute_auto_buff", "willpower", 1))]);
    out("D GetAttributeAutoBuff(willpower)", String(await BonusHelper.GetAttributeAutoBuff(a, "willpower")));
});
test("E szal wampira: kolejnosc premii i limit krwi", async () => {
    const a = pc([adv("selfcontrol", 3), adv("bloodpool", 0, { temporary: 4, roll: 0 }), carrier(bonus("frenzy_buff", "", 3))]);
    const z = new VampireFrenzy({ type: "Vampire" }); z.rageBonus = 0; z.totalDifficulty = 6;
    const d = Object.assign(Object.create(DialogCheckFrenzy.prototype), { actor: a, object: z, close() {}, render() {}, _calculateDifficulty: () => true });
    out("E Samokontrola 3, frenzy_buff 3, krew 4 -> kosci", await count(d, "_checkFrenzy"));
});
test("F #1447 pula krwi", async () => {
    const base = WoDActor.prototype;
    const run = (gen, max, temp) => { const b = adv("bloodpool", 0, { max, temporary: temp, perturn: 1 }); const a = pc([b]);
        if (gen) a.system.bio.splatfields.generation = { value: gen, mod: 0 };
        const l = []; base._applyGenerationToBloodPool.call(Object.assign(Object.create(base), {}), a, "bloodpool", b, l); return { max: a.system.advantages.bloodpool.system.max, temp: a.system.advantages.bloodpool.system.temporary, zapisy: l.length }; };
    out("F gen 13, zapisany max 12 (reczny +2), krew 12", run(13, 12, 12));
    out("F bez pokolenia (ghul), zapisany max 12, krew 12", run(null, 12, 12));
    out("F gen 13, max 10, krew 10", run(13, 10, 10));
    // naiwny wspolny kolektor: max = max + premia przy kazdym przeliczeniu
    let g = 10; const s = []; for (let i = 0; i < 3; i++) { g = g + 2; s.push(g); } out("F model: dopisywanie +2 do zapisanego max (ghul), 3 przeliczenia", s);
});
test("G #1399 Prime", async () => {
    const sphere = (id, value) => ({ _id: "s" + id, type: "Sphere", name: id, system: { id, label: id, value, max: 5, speciality: "", settings: { isvisible: true, order: 0 } } });
    for (const [n, items] of [["Prime 2 + relikt", [sphere("prime", 2)]], ["Prime 0 + relikt", [sphere("prime", 0)]], ["brak Itemu Prime + relikt", []]]) {
        const a = pc([adv("arete", 3), ...items, carrier(bonus("sphere_value_buff", "prime", 1), bonus("attribute_buff", "prime", 1))]);
        const d = mk(DialogAreteCasting, a, new Rote());
        out("G okno czaru, " + n, d.getData().spheres.map(s => s.system.id + "=" + s.system.value + (s.system.value ? "" : " (ukryta)")));
        const sys = { ...Object.fromEntries(Object.keys(CONFIG.worldofdarkness.allSpheres).map(k => [k, 0])), prime: 3, description: "", spelltype: "coincidental", instrument: {}, spendingtime: 0, isextended: false };
        const r = mk(DialogAreteCasting, a, new Rote({ name: "R", system: sys })); r.close = () => {};
        try { out("G Rota wymagajaca Prime 3, " + n, { trudnosc: r.object.totalDifficulty, kosci: await count(r, "_castSpell") }); } catch (e) { out("G Rota wymagajaca Prime 3, " + n, String(e)); }
    }
});
test("H wspoldzielenie przez .roll: kara Rage > Willpower (legacy)", async () => {
    for (const rage of [5, 7]) {
        const a = F.createPcActor({ type: "Werewolf" }); a.system.settings.hasrage = true; a.system.advantages = { rage: { roll: rage }, willpower: { roll: 5 } };
        installEnvWithRegister({ config: { ...cfg.config, wererwolfrageSettings: true }, actors: [a] });
        const t = await calculateTotals(a); out(`H rage.roll ${rage}, willpower.roll 5`, { charisma: t.system.attributes.charisma.total, manipulation: t.system.attributes.manipulation.total });
    }
});
test("I wspolne id conviction / faith", () => {
    const a = pc([adv("conviction", 3, { group: "virtue", label: "Virtue" }), { ...adv("conviction", 6), _id: "hunter-pool" }]);
    out("I getAdvantage(conviction) przy dwoch Itemach", a.api.getAdvantage("conviction")._id + ", trafien po id: " + a.items.filter(i => i.system.id === "conviction").length);
});
test("J Fetysz na PC bez Gnozy", async () => {
    const f = { _id: "fet", type: "Fetish", name: "Fet", system: { difficulty: 6, details: "", bonuslist: [] } };
    const a = pc([adv("willpower", 5), f]); a.system.settings.hasgnosis = false;
    const r = installScriptedRoll(Array(30).fill(6)); await ActionHelper.RollDialog({ rollitem: "true", itemid: "fet", object: "Fetish" }, a); await new Promise(s => setImmediate(s));
    out("J kosci przy Sile Woli 5", r.rolls.length + ", tytul: " + JSON.stringify(env.renderedTemplates.at(-1)?.data?.data?.title));
});
test("K wpis: normalizacja przeciagnietego Bonusu", () => {
    for (const v of [2, "2", "", null, -1]) out("K value " + JSON.stringify(v), BonusHelper.bonusItemToListEntry({ name: "B", system: { type: "advantage_dice_buff", settingtype: "willpower", value: v } }));
    out("K Talen przyjmuje premie", String(BonusHelper.supportsEmbeddedBonuses({ type: "Fetish", system: { type: "wod.types.talen", bonuslist: [] } })));
});
