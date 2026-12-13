// Próba Morosa 2026-12-13 na fc15340: #831 (Combination: listy; Path w dice1/dice2 PC vs legacy; Renown).
import test from "node:test";
import { installFoundryEnv } from "./helpers/foundry-env.mjs";
import { installScriptedRoll } from "./helpers/scripted-roll.mjs";
installFoundryEnv({ config: { attributeSettings: "20th", rollSettings: true } });
game.i18n.localize = k => k;
globalThis.Actor ??= class {};
const { DialogPower, BasePower } = await import("../module/dialogs/dialog-power.js");
const { DialogRoll, OtherTrait } = await import("../module/dialogs/dialog-trait.js");
const { getPowerDice1List, getPowerDice2List } = await import("../module/scripts/select/power-roll.js");
const PCActorAPI = (await import("../module/actor/api-handler.js")).default;

const adv = (id, perm, roll, label, group = "", useroll = true) => ({ _id: `adv-${id}`, type: "Advantage", name: id,
    system: { id, group, label, permanent: perm, temporary: 0, max: 10, roll,
        settings: { isvisible: true, usepermanent: true, usetemporary: false, useroll } } });

function pc(items) {
    const list = [...items];
    Object.defineProperty(list, "get", { value: id => list.find(i => i._id === id), enumerable: false });
    const a = { _id: "pc", id: "pc", name: "PC", type: "PC", items: list,
        system: { attributes: { manipulation: { label: "wod.attributes.manipulation", value: 3, total: 3, speciality: "" } }, abilities: {},
            // map like _prepareCharacterData: actorData.system.advantages[key] = adv.toObject()
            advantages: Object.fromEntries(items.map(i => [i.system.id, structuredClone(i)])),
            health: { damage: { woundpenalty: 0, woundlevel: "" } }, conditions: {},
            settings: { splat: "vampire", powers: { hasarts: false }, haspath: true, hasvirtue: true } } };
    a.api = new PCActorAPI(a);
    return a;
}
function legacy() {
    return { _id: "lv", id: "lv", name: "Legacy", type: "Vampire", items: [],
        system: { attributes: { manipulation: { label: "wod.attributes.manipulation", value: 3, total: 3, speciality: "" } }, abilities: {},
            advantages: { path: { roll: 7, permanent: 7, label: "wod.advantages.path.humanity" },
                virtues: { selfcontrol: { roll: 4, permanent: 4, label: "wod.advantages.virtue.selfcontrol" } } },
            health: { damage: { woundpenalty: 0, woundlevel: "" } }, conditions: {},
            settings: { powers: { hasarts: false }, haspath: true, hasvirtue: true }, listdata: { powerAbilities: [] } } };
}
async function roll(actor, type, dice1, dice2) {
    installFoundryEnv({ actors: [actor], config: { attributeSettings: "20th", rollSettings: true } });
    game.i18n.localize = k => k;
    const d = installScriptedRoll(Array(40).fill(6));
    const p = new BasePower({ _id: "p", name: "P", type: "Power", system: { type, dice1, dice2, bonus: 0, difficulty: 6, description: "", details: "" } });
    const dlg = new DialogPower(actor, p);
    const data = await dlg.getData();
    await dlg._rollPower(); await new Promise(r => setImmediate(r));
    return { a: data.object.attributeValue, an: data.object.attributeName, b: data.object.abilityValue, bn: data.object.abilityName, rolled: d.rolls.length };
}
const pcItems = () => [adv("path", 7, 7, "wod.advantages.path.humanity"), adv("selfcontrol", 4, 4, "wod.advantages.virtue.selfcontrol", "virtue"), adv("conscience", 3, 3, "wod.advantages.virtue.conscience", "virtue"), adv("glory", 3, 0, "wod.advantages.glory", "renown", false)];

test("Path/Cnota w dice1 i dice2: PC vs legacy (disciplinepower i combination)", async () => {
    for (const type of ["wod.types.disciplinepower", "wod.types.combination"]) {
        for (const [d1, d2] of [["path", ""], ["manipulation", "path"], ["selfcontrol", ""], ["manipulation", "selfcontrol"]]) {
            console.log(type, `PC ${d1}+${d2}:`, JSON.stringify(await roll(pc(pcItems()), type, d1, d2)));
            console.log(type, `legacy ${d1}+${d2}:`, JSON.stringify(await roll(legacy(), type, d1, d2)));
        }
    }
});

test("Listy wyboru: combination/disciplinepower, PC / legacy / bez aktora (kompendium)", () => {
    const has = (l, v) => l.some(e => e.value === v);
    for (const type of ["wod.types.combination", "wod.types.disciplinepower"]) {
        for (const [lab, actor] of [["PC", pc(pcItems())], ["legacy", legacy()], ["bez aktora", undefined]]) {
            const it = { system: { type }, actor };
            const d1 = getPowerDice1List(it), d2 = getPowerDice2List(it);
            console.log(type, lab, `dice1 path=${has(d1,"path")} conscience=${has(d1,"conscience")} selfcontrol=${has(d1,"selfcontrol")} courage=${has(d1,"courage")} glory=${has(d1,"glory")} | dice2 path=${has(d2,"path")} conscience=${has(d2,"conscience")} selfcontrol=${has(d2,"selfcontrol")} courage=${has(d2,"courage")} glory=${has(d2,"glory")}`);
        }
    }
    const it = { system: { type: "wod.types.gift" }, actor: pc(pcItems()) };
    console.log("gift PC dice1 glory=", has(getPowerDice1List(it), "glory"), "dice2 glory=", has(getPowerDice2List(it), "glory"));
    const ot = { system: { type: "wod.types.othertraits" }, actor: pc(pcItems()) };
    console.log("othertraits PC dice1 glory=", has(getPowerDice1List(ot), "glory"));
});

test("Renown na PC: Gift dice1=glory i Other Trait dice1=glory (permanent 3, roll z paczki 0)", async () => {
    console.log("gift PC glory:", JSON.stringify(await roll(pc(pcItems()), "wod.types.gift", "glory", "")));
    const actor = pc(pcItems());
    installFoundryEnv({ actors: [actor], config: { attributeSettings: "20th", rollSettings: true } });
    game.i18n.localize = k => k;
    const d = installScriptedRoll(Array(40).fill(6));
    const t = new OtherTrait({ _id: "ot", name: "OT", type: "Trait", system: { type: "wod.types.othertraits", value: 0, dice1: "glory", dice2: "", bonus: 0, difficulty: 6, description: "", details: "" } });
    const dlg = new DialogRoll(actor, t); const data = await dlg.getData(); await dlg._rollPower(); await new Promise(r => setImmediate(r));
    console.log("othertrait PC glory:", JSON.stringify({ a: data.object.attributeValue, rolled: d.rolls.length }));
});
