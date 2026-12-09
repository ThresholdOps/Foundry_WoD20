import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { installFoundryEnv } from "./helpers/foundry-env.mjs";
import { installScriptedRoll } from "./helpers/scripted-roll.mjs";

installFoundryEnv();
const { Charm, DialogPower } = await import("../module/dialogs/dialog-power.js");

function spirit() {
    return {
        _id: "spirit-1", name: "Spirit", type: "Creature", items: [],
        system: {
            settings: { splat: "spirit", powers: { hasarts: false } },
            listdata: { powerAbilities: [] },
            advantages: { rage: { roll: 6, label: "wod.advantages.rage" } },
            health: { damage: { woundpenalty: 0, woundlevel: "" } },
            conditions: {}
        }
    };
}

async function rollCharm(rollResult) {
    const actor = spirit();
    const env = installFoundryEnv({ actors: [actor] });
    const dice = installScriptedRoll([6, 7, 8, 2, 4, 9]);
    const system = {
        type: "wod.types.charm", dice1: "rage", dice2: "",
        bonus: 0, difficulty: 6, description: "", details: ""
    };
    if (rollResult !== undefined) system.rollresult = rollResult;
    const dialog = new DialogPower(actor, new Charm({ _id: "blast", name: "Blast", system }));
    await dialog.getData();
    await dialog._rollPower();
    await new Promise(resolve => setImmediate(resolve));
    return { env, dice };
}

test("Blast uses its Rage pool for exactly one aggravated damage card", async () => {
    const { env, dice } = await rollCharm("aggravated");
    assert.equal(env.chatMessages.length, 1);
    assert.equal(dice.rolls.length, 6);
    assert.equal(dice.remaining(), 0);
    const card = env.renderedTemplates.at(-1).data.data;
    assert.equal(card.type, "damage");
    assert.equal(card.action, "Blast");
    assert.match(card.title, /wod\.health\.aggravated/);
});

test("all Charm damage choices use damage cards", async () => {
    for (const type of ["bashing", "lethal", "aggravated"]) {
        const { env } = await rollCharm(type);
        const card = env.renderedTemplates.at(-1).data.data;
        assert.equal(env.chatMessages.length, 1);
        assert.equal(card.type, "damage");
        assert.match(card.title, new RegExp(`wod\\.health\\.${type}`));
    }
});

test("legacy Charm without result choice remains a power test", async () => {
    const { env } = await rollCharm();
    assert.equal(env.chatMessages.length, 1);
    assert.equal(env.renderedTemplates.at(-1).data.data.type, "power");
});

test("Charm editor and item default expose all four result choices", () => {
    const template = readFileSync(new URL("../templates/sheets/parts/power_rollable.html", import.meta.url), "utf8");
    const model = JSON.parse(readFileSync(new URL("../template.json", import.meta.url), "utf8"));
    assert.match(template, /name="system\.rollresult"/);
    for (const result of ["power", "bashing", "lethal", "aggravated"]) {
        assert.match(template, new RegExp(`value="${result}"`));
    }
    assert.equal(model.Item.templates.power.rollresult, "power");
});
