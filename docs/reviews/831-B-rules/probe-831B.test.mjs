// Proba Morosa 831-B (Node, atrapy z tests/helpers). Uruchamiac z katalogu tests/ czystego repo.
import test from "node:test";
import { installFoundryEnv } from "./helpers/foundry-env.mjs";
import { installScriptedRoll } from "./helpers/scripted-roll.mjs";
let env = installFoundryEnv({ config: { attributeSettings: "20th", rollSettings: true } });
globalThis.Actor ??= class {};
const { DialogPower, BasePower } = await import("../module/dialogs/dialog-power.js");
const { getPowerDice1List, getPowerDice2List } = await import("../module/scripts/select/power-roll.js");
const PCActorAPI = (await import("../module/actor/api-handler.js")).default;

const V = "wod.advantages.virtue.";
const adv = (id, perm, label, { group = "virtue", useroll = true, roll = perm, max = 5 } = {}) => ({ _id: `adv-${id}`, type: "Advantage", name: id,
  system: { id, group, label, permanent: perm, temporary: 0, max, roll, settings: { isvisible: true, usepermanent: true, usetemporary: false, useroll } } });
function pc(name, items, settings = {}) {
  Object.defineProperty(items, "get", { value: id => items.find(i => i._id === id) });
  const a = { _id: name, id: name, name, type: "PC", items, system: {
    attributes: { manipulation: { label: "wod.attributes.manipulation", value: 3, total: 3, speciality: "" } }, abilities: {},
    advantages: Object.fromEntries(items.map(i => [i.system.id, structuredClone(i)])), health: { damage: { woundpenalty: 0, woundlevel: "" } }, conditions: {},
    settings: { powers: { hasarts: false }, ...settings } } };
  a.api = new PCActorAPI(a); return a;
}
function legacy(name, type, virtues, settings = {}, extra = {}) {
  return { _id: name, id: name, name, type, items: [], system: {
    attributes: { manipulation: { label: "wod.attributes.manipulation", value: 3, total: 3, speciality: "" } }, abilities: {},
    advantages: { path: { roll: 6, permanent: 6, label: "wod.advantages.path.humanity" }, virtues, ...extra }, health: { damage: { woundpenalty: 0, woundlevel: "" } }, conditions: {},
    settings: { powers: { hasarts: false }, ...settings }, listdata: { powerAbilities: [] } } };
}
const lv = (perm, label) => ({ permanent: perm, roll: perm, max: 5, label });
const ACTORS = {
  "PC Vampire Humanity (Consc 4, SC 3, Cour 2)": () => pc("pcH", [adv("path", 6, "wod.advantages.path.humanity", { group: "" }), adv("conscience", 4, V+"conscience"), adv("selfcontrol", 3, V+"selfcontrol"), adv("courage", 2, V+"courage")], { splat: "vampire", haspath: true, hasvirtue: true }),
  "PC Vampire Path (Conv 2 w slocie conscience, Inst 5 w slocie selfcontrol)": () => pc("pcP", [adv("path", 6, "wod.advantages.path.humanity", { group: "" }), adv("conscience", 2, V+"conviction"), adv("selfcontrol", 5, V+"instinct"), adv("courage", 2, V+"courage")], { splat: "vampire", haspath: true, hasvirtue: true }),
  "PC Demon (Consc 2, Conviction 4 id conviction, Cour 3)": () => pc("pcD", [adv("conscience", 2, V+"conscience"), adv("conviction", 4, V+"conviction", { group: "" }), adv("courage", 3, V+"courage")], { splat: "demon", hasvirtue: true }),
  "PC Hunter (Conviction perm 6, roll 0 z paczki, useroll=false)": () => pc("pcHu", [adv("conviction", 6, V+"conviction", { group: "", useroll: false, roll: 0, max: 10 })], { splat: "hunter" }),
  "Legacy Vampire Humanity (Consc 4, SC 3)": () => legacy("lvH", "Vampire", { conscience: lv(4, V+"conscience"), selfcontrol: lv(3, V+"selfcontrol"), courage: lv(2, V+"courage") }, { haspath: true, hasvirtue: true }),
  "Legacy Vampire Path (Conv 2, Inst 5)": () => legacy("lvP", "Vampire", { conscience: lv(2, V+"conviction"), selfcontrol: lv(5, V+"instinct"), courage: lv(2, V+"courage") }, { haspath: true, hasvirtue: true }),
  "Legacy Demon (Consc 2, Conviction 4 w slocie selfcontrol)": () => legacy("lvD", "Demon", { conscience: lv(2, V+"conscience"), selfcontrol: lv(4, V+"conviction"), courage: lv(3, V+"courage") }, { hasvirtue: true, hasfaith: true, hastorment: true }),
  "Legacy Hunter (conviction perm 6 roll 6; virtues mortal 0)": () => legacy("lvHu", "Hunter", { conscience: lv(0, V+"conscience"), selfcontrol: lv(0, V+"selfcontrol"), courage: lv(0, V+"courage") }, { hasvirtue: true, hasconviction: true }, { conviction: { permanent: 6, roll: 6, max: 10, label: "wod.advantages.conviction" } }),
};
const VIRT = /conscience|conviction|selfcontrol|instinct|courage/;
test("listy wyboru", () => {
  const it = (t, actor) => ({ type: "Power", actor, system: { type: t, game: "vampire", isrollable: true } });
  for (const t of ["wod.types.disciplinepower", "wod.types.combination", "wod.types.othertraits"]) {
    for (const [ctx, mk] of [["bez aktora", () => null], ...Object.entries(ACTORS)]) {
      const a = mk();
      const d1 = getPowerDice1List(it(t, a)).filter(e => VIRT.test(e.value) || VIRT.test(e.label));
      const d2 = getPowerDice2List(it(t, a)).filter(e => VIRT.test(e.value) || VIRT.test(e.label));
      console.log(`LIST ${t.replace("wod.types.","")} | ${ctx} | dice1: ${d1.map(e=>e.value+"="+e.label.replace(V,"")).join(", ")} | dice2: ${d2.map(e=>e.value+"="+e.label.replace(V,"")).join(", ")}`);
    }
  }
});
async function roll(actor, d1, d2) {
  env = installFoundryEnv({ actors: [actor], config: { attributeSettings: "20th", rollSettings: true } });
  const r = installScriptedRoll(Array(40).fill(6));
  const p = new BasePower({ _id: "p", name: "P", type: "Power", system: { type: "wod.types.disciplinepower", dice1: d1, dice2: d2, bonus: 0, difficulty: 6, description: "", details: "" } });
  const dlg = new DialogPower(actor, p);
  try { await dlg.getData(); await dlg._rollPower(); await new Promise(r => setImmediate(r)); }
  catch (e) { return { err: e.message.slice(0, 80) }; }
  const t = env.renderedTemplates.at(-1);
  return { dice: r.rolls.length, title: (t?.data?.data?.title ?? "").replaceAll(V, "") };
}
test("pule", async () => {
  for (const [ctx, mk] of Object.entries(ACTORS))
    for (const v of ["conscience", "selfcontrol", "courage", "conviction", "instinct"]) {
      const a = await roll(mk(), "manipulation", v);
      const b = await roll(mk(), v, "");
      console.log(`POOL ${ctx} | zapis ${v} | Manip+${v}: ${JSON.stringify(a)} | sama ${v}: ${JSON.stringify(b)}`);
    }
});
