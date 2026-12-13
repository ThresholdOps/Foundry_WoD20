import test from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";
import { installFoundryEnv } from "../../../tests/helpers/foundry-env.mjs";
import { installScriptedRoll } from "../../../tests/helpers/scripted-roll.mjs";

const { ClassicLevel } = createRequire(import.meta.url)(process.env.CLASSIC_LEVEL || "classic-level");
const env = installFoundryEnv({config: {attributeSettings: "20th", specialityLevel: 4, rollSettings: true}});
globalThis.Actor = class {};
let opened;
globalThis.FormApplication = class extends FormApplication {
    constructor(...args) { super(...args); this.options.classes = []; }
    render() { opened = this; }
    close() {}
};
const { WoDActor } = await import("../../../module/actor/data/wod-actor-base.js");
const { WoDItem } = await import("../../../module/items/data/wod-item-base.js");
const { default: Action } = await import("../../../module/scripts/action-helpers.js");
const { getPowerDice1List, getPowerDice2List } = await import("../../../module/scripts/select/power-roll.js");
const { DialogRoll } = await import("../../../module/dialogs/dialog-trait.js");
const { DialogPower } = await import("../../../module/dialogs/dialog-power.js");
const model = JSON.parse(readFileSync(new URL("../../../template.json", import.meta.url))).Actor;
const ratings = {glory: [2, 8], honor: [4, 9], wisdom: [3, 7]};

async function readPack(name) {
    const dir = mkdtempSync(join(tmpdir(), "renown-pack-"));
    const copy = join(dir, name);
    cpSync(new URL("../../../packs/" + name, import.meta.url), copy, {recursive: true});
    const db = new ClassicLevel(copy, {valueEncoding: "json", createIfMissing: false});
    try { return await db.values().all(); }
    finally { await db.close(); rmSync(dir, {recursive: true}); }
}
const splat = (await readPack("splats")).find(s => s.name === "Werewolf [modern]");
const advantages = await readPack("advantages");
const tracks = Object.values(splat.system.advantages).filter(i => Object.hasOwn(ratings, i.system.id));
const legacyTracks = model.templates.werewolf.renown;

async function wolf(type) {
    const system = {
        settings: {splat: "werewolf", powers: {hasarts: false}},
        attributes: {wits: {label: "Wits", value: 3, total: 3, speciality: ""}},
        abilities: {}, advantages: {}, conditions: {}, listdata: {powerAbilities: []},
        health: {damage: {woundpenalty: 0, woundlevel: ""}}
    };
    const actor = Object.assign(new WoDActor(), {type, id: type, _id: type, name: type, items: [], system});
    actor.items.get = id => actor.items.find(i => i._id === id);
    actor.getEmbeddedDocument = (_, id) => actor.items.get(id);
    env.actors.set(type, actor);
    if (type === "PC") {
        for (const track of structuredClone(tracks)) {
            [track.system.permanent, track.system.temporary] = ratings[track.system.id];
            const item = await WoDItem.prototype._handleAdvantagesCalculations.call({actor}, track);
            actor.items.push(item);
            system.advantages[item.system.id] = structuredClone(item);
        }
    } else {
        delete system.settings.splat;
        system.renown = structuredClone(legacyTracks);
        for (const [id, [permanent, temporary]] of Object.entries(ratings))
            Object.assign(system.renown[id], {permanent, temporary});
    }
    return actor;
}

function selectors(actor, type) {
    const doc = {actor, type: type === "gift" ? "Power" : "Trait", system: {type: "wod.types." + type, isrollable: true}};
    return [getPowerDice1List(doc), getPowerDice2List(doc)].map(list => list.map(o => o.value));
}

async function roll(actor, type, dice1, dice2, expected) {
    const gift = type === "gift";
    const item = {_id: "stored", name: "Diagnostic", type: gift ? "Power" : "Trait", system: {
        type: "wod.types." + type, isrollable: true, dice1, dice2, value: 0, bonus: 0, difficulty: 6, details: "", description: ""
    }};
    actor.items.push(item);
    try {
        opened = null;
        await Action.RollDialog({rollitem: "true", itemid: item._id, object: item.system.type}, actor);
        assert.ok(opened instanceof (gift ? DialogPower : DialogRoll));
        await opened.getData();
        const spy = installScriptedRoll(Array(24).fill(7));
        const count = env.chatMessages.length;
        await opened._rollPower();
        await new Promise(resolve => setImmediate(resolve));
        assert.equal(env.chatMessages.length, count + 1);
        const dice = env.chatMessages.at(-1).rolls;
        assert.equal(dice.length, spy.rolls.length);
        assert.ok(dice.every(r => r.formula === "1d10" && r.terms[0].results.length === 1));
        const observed = [opened.object.attributeValue, opened.object.abilityValue, dice.length];
        assert.deepEqual(observed, expected, JSON.stringify({actor: actor.type, type, dice1, dice2, observed}));
        console.log("# " + [actor.type, type, dice1 || "-", dice2 || "-", ...observed].join(" | "));
    } finally { actor.items.pop(); }
}

test("all three Splat entries agree with standalone Advantages on their roll settings; legacy has no roll", () => {
    assert.deepEqual(tracks.map(i => i.system.id).sort(), Object.keys(ratings).sort());
    for (const i of tracks) {
        const standalone = advantages.find(a => a._id === i._id);
        for (const {system: s} of [i, standalone]) {
            assert.deepEqual([s.group, s.id, s.permanent, s.temporary, s.roll, s.settings.useroll,
                s.settings.usepermanent, s.settings.usetemporary, s.settings.highertemporary, s.settings.isvisible],
                ["renown", i.system.id, 0, 0, 0, false, true, true, true, true]);
        }
        assert.deepEqual([legacyTracks[i.system.id].permanent, legacyTracks[i.system.id].temporary,
            Object.hasOwn(legacyTracks[i.system.id], "roll")], [0, 0, false]);
    }
});

test("stock selectors: only PC Other Trait offers the three keys, in dice1", async () => {
    for (const actor of [null, await wolf("PC"), await wolf("Werewolf")]) {
        for (const type of ["gift", "othertraits"]) {
            const [first, second] = selectors(actor, type);
            for (const key of Object.keys(ratings)) {
                assert.equal(first.includes(key), actor?.type === "PC" && type === "othertraits");
                assert.equal(second.includes(key), false);
            }
            assert.ok(first.includes("wits"));
            assert.ok(!second.includes("wits"));
        }
    }
});

for (const type of ["PC", "Werewolf"]) {
    test(type + ": each Gift track alone and next to Wits, both slot orders", async () => {
        const a = await wolf(type);
        for (const [key, [permanent, temporary]] of Object.entries(ratings)) {
            const track = type === "PC" ? a.api.getAdvantage(key).system : a.system.renown[key];
            assert.deepEqual([track.permanent, track.temporary, track.roll], [permanent, temporary, type === "PC" ? 0 : undefined]);
            await roll(a, "gift", key, "", [0, 0, 0]);
            await roll(a, "gift", "", key, [0, 0, 0]);
            await roll(a, "gift", key, "wits", [0, 3, 3]);
            await roll(a, "gift", "wits", key, [3, 0, 3]);
        }
    });
}

test("saved PC Other Trait: each valid first-slot selection rolls zero", async () => {
    const a = await wolf("PC");
    for (const key of Object.keys(ratings)) await roll(a, "othertraits", key, "", [0, 0, 0]);
});

test("synthetic stale roll distinguishes the PC Advantage read from a missing lookup", async () => {
    const a = await wolf("PC");
    const honor = a.api.getAdvantage("honor");
    honor.system.roll = 6;
    assert.equal(a.system.advantages.honor.system.roll, 0);
    await roll(a, "gift", "honor", "wits", [6, 3, 9]);
    await roll(a, "gift", "wits", "honor", [3, 6, 9]);
    await roll(a, "othertraits", "honor", "", [6, 0, 6]);
});

test("opting into useroll retains the ordinary configured Advantage calculation", async () => {
    const a = await wolf("PC");
    const honor = a.api.getAdvantage("honor");
    Object.assign(honor.system.settings, {useroll: true, usebothrolls: true});
    await WoDItem.prototype._handleAdvantagesCalculations.call({actor: a}, honor);
    assert.equal(honor.system.roll, 13);
    await roll(a, "gift", "honor", "", [13, 0, 13]);
    await roll(a, "othertraits", "honor", "", [13, 0, 13]);
});

test("changing permanent dots does not refresh the stock PC roll; direct roll stays disabled", async () => {
    const a = await wolf("PC");
    const honor = a.api.getAdvantage("honor");
    for (const [permanent, temporary] of [[4, 9], [0, 9], [4, 1]]) {
        Object.assign(honor.system, {permanent, temporary});
        await WoDItem.prototype._handleAdvantagesCalculations.call({actor: a}, honor);
        assert.equal(honor.system.roll, 0);
        await roll(a, "gift", "wits", "honor", [3, 0, 3]);
    }
    const before = env.chatMessages.length;
    assert.equal(await a.api.rollAdvantage("honor"), false);
    assert.equal(env.chatMessages.length, before);
});

test("a custom Advantage with roll disabled keeps its own stored component value", async () => {
    const a = await wolf("PC");
    const custom = structuredClone(a.api.getAdvantage("honor"));
    custom._id = "custom-item";
    Object.assign(custom.system, {id: "localrenown", permanent: 4, temporary: 9, roll: 5});
    a.items.push(custom);
    await roll(a, "othertraits", "localrenown", "", [5, 0, 5]);
    assert.equal(a.api.getAdvantage("localrenown").system.settings.useroll, false);
});
