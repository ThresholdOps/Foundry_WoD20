import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { installFoundryEnv } from "./helpers/foundry-env.mjs";
import { installScriptedRoll } from "./helpers/scripted-roll.mjs";
import { actorDocument, createPcActor, createAdvantage } from "./helpers/fake-actor.mjs";

installFoundryEnv();
const { DialogPower, ArcanoiPower } = await import("../module/dialogs/dialog-power.js");
const wings = JSON.parse(readFileSync(new URL("../examples/wraith/phantom-wings.json", import.meta.url)));

function setup(current, cost = 1) {
    const pool = createAdvantage({id: "pathos", temporary: current});
    const argos = {_id: "argos", type: "Power", name: "Argos", system: {value: 2}};
    const actor = actorDocument(createPcActor({system: {settings: {splat: "wraith"}, attributes: {wits: {value: 3, total: 3}}}}));
    actor.items.push(pool, argos);
    actor.getEmbeddedDocument = (_, id) => actor.items.get(id);
    const writes = [];
    const env = installFoundryEnv({actors: [actor]});
    let token;
    Object.assign(pool, {id: pool._id, uuid: actor.uuid + ".Item." + pool._id, parent: actor,
        _source: {system: pool.system}, getFlag: () => token});
    foundry.utils.randomID = () => "PaymentNonce0001";
    foundry.documents = {modifyBatch: async operations => {
        writes.push(operations);
        const change = operations.at(-2).updates[0];
        pool.system.temporary = change["system.temporary"];
        token = change["flags.worldofdarkness.pathosReceipt"];
        const marker = id => ({id, parent: pool, documentName: "ActiveEffect", getFlag: () => token});
        return operations.map(op => op.action === "update" ? [pool] :
            (op.ids ?? op.data.map(doc => doc._id)).map(marker));
    }};
    const art = {...wings, _id: "embedded-wings", flags: cost === null ? {} : {worldofdarkness: {pathosCost: cost}},
        system: {...wings.system, parentid: argos._id}};
    actor.items.push(art);
    const dialog = new DialogPower(actor, new ArcanoiPower(art));
    return {env, dialog, pool, art, writes, setReceipt: value => { token = value; }};
}

test("Phantom Wings spends only on confirmation and rolls Wits + Argos once", async () => {
    const {env, dialog, pool, writes} = setup(4);
    await dialog.getData();
    assert.equal(dialog.object.pathosCost, 1);
    assert.deepEqual(writes, []);
    const dice = installScriptedRoll([8, 4, 2, 9, 3]);
    await Promise.all([dialog._rollPower(), dialog._rollPower()]);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(writes.length, 1);
    const [update, create] = writes[0];
    assert.equal(update.updates[0]["system.temporary"], 3);
    assert.deepEqual(create.data.map(doc => doc._id), ["PathosFirstSpend", pool.getFlag()]);
    assert.equal(create.keepId, true);
    assert.equal(pool.system.temporary, 3);
    assert.equal(dice.rolls.length, 5);
    assert.equal(env.chatMessages.length, 1);
    assert.match(env.renderedTemplates.at(-1).data.data.title, /wits \(3\) \+ Argos \(2\)/i);
});

test("Pathos is rechecked at confirmation and an unpriced Arcanos still rolls at zero", async () => {
    for (const priced of [true, false]) {
        const {env, dialog, pool, writes} = setup(1, priced ? 1 : null);
        await dialog.getData();
        pool.system.temporary = 0;
        const warnings = [];
        ui.notifications.warn = message => warnings.push(message);
        const dice = installScriptedRoll(Array(5).fill(7));
        await dialog._rollPower();
        await new Promise(resolve => setImmediate(resolve));
        assert.deepEqual(warnings, priced ? [game.i18n.format("wod.dialog.power.insufficientPathos", {cost: 1})] : []);
        assert.deepEqual(writes, []);
        assert.equal(dice.rolls.length, priced ? 0 : 5);
        assert.equal(env.chatMessages.length, priced ? 0 : 1);
    }
});

test("a configured three-point cost is rechecked at confirmation and charged in one payment", async () => {
    for (const balance of [4, 2]) {
        const {env, dialog, pool, writes} = setup(4, 3);
        await dialog.getData();
        assert.equal(dialog.object.pathosCost, 3);
        pool.system.temporary = balance;
        const dice = installScriptedRoll(Array(5).fill(7));
        const warnings = [];
        ui.notifications.warn = message => warnings.push(message);
        await dialog._rollPower();
        await new Promise(resolve => setImmediate(resolve));
        const paid = balance === 4;
        assert.equal(writes.length, paid ? 1 : 0);
        assert.equal(pool.system.temporary, paid ? 1 : 2);
        assert.equal(dice.rolls.length, paid ? 5 : 0);
        assert.equal(env.chatMessages.length, paid ? 1 : 0);
        assert.deepEqual(warnings, paid ? [] : [game.i18n.format("wod.dialog.power.insufficientPathos", {cost: 3})]);
    }
});

for (const initialCost of [1, 0]) {
    test(`an open Arcanos priced at ${initialCost} requires confirmation of its new cost`, async () => {
        const {env, dialog, pool, art, writes} = setup(4, initialCost);
        await dialog.getData();
        assert.equal(dialog.object.pathosCost, initialCost);
        art.flags.worldofdarkness.pathosCost = 3;
        const warnings = [];
        ui.notifications.warn = message => warnings.push(message);
        const dice = installScriptedRoll(Array(5).fill(7));
        const renders = [];
        dialog.render = () => renders.push(dialog.object.pathosCost);

        await dialog._rollPower();
        await new Promise(resolve => setImmediate(resolve));
        assert.deepEqual(warnings, [game.i18n.format("wod.dialog.power.pathosCostChanged", {cost: 3})]);
        assert.deepEqual(renders, [3]);
        assert.equal(pool.system.temporary, 4);
        assert.equal(writes.length, 0);
        assert.equal(dice.rolls.length, 0);
        assert.equal(env.chatMessages.length, 0);

        await dialog._rollPower();
        await new Promise(resolve => setImmediate(resolve));
        assert.equal(pool.system.temporary, 1);
        assert.equal(writes.length, 1);
        assert.equal(dice.rolls.length, 5);
        assert.equal(env.chatMessages.length, 1);
    });
}

for (const failure of ["id only", "foreign receipt", "missing lock", "unconfirmed deletion"]) {
    test(`Phantom Wings refuses an incomplete payment: ${failure}`, async () => {
        const {env, dialog, pool, setReceipt} = setup(4);
        if (failure === "unconfirmed deletion") setReceipt("OlderReceipt0001");
        const apply = foundry.documents.modifyBatch;
        foundry.documents.modifyBatch = async ops => {
            const results = await apply(ops);
            if (failure === "id only") results[0] = [{id: pool.id}];
            if (failure === "foreign receipt") results.at(-1)[1].getFlag = () => "foreign";
            if (failure === "missing lock") results.at(-1).shift();
            if (failure === "unconfirmed deletion") results[0] = [];
            return results;
        };
        const warnings = [];
        ui.notifications.warn = message => warnings.push(message);
        const dice = installScriptedRoll(Array(5).fill(7));
        await dialog.getData();
        await dialog._rollPower();
        assert.deepEqual(warnings, ["wod.dialog.power.pathosUnconfirmed"]);
        assert.equal(dice.rolls.length, 0);
        assert.equal(env.chatMessages.length, 0);
    });
}
