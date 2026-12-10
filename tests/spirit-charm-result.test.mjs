import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createPcActor } from "./helpers/fake-actor.mjs";
import { installFoundryEnv } from "./helpers/foundry-env.mjs";
import { installScriptedRoll } from "./helpers/scripted-roll.mjs";

installFoundryEnv();
const { default: ActionHelper } = await import("../module/scripts/action-helpers.js");
const { DialogPower } = await import("../module/dialogs/dialog-power.js");
const savedCharm = readFileSync(new URL("./fixtures/legacy-spirit-charm.json", import.meta.url), "utf8");

for (const result of [undefined, "power", "bashing", "lethal", "aggravated"]) {
    test(`Spirit Charm: ${result ?? "previously saved item without rollresult"}`, async t => {
        const env = installFoundryEnv({ config: { usehandleOnes: true, useOnesDamage: false } });
        const item = JSON.parse(savedCharm);
        assert.equal(Object.hasOwn(item.system, "rollresult"), false);
        if (result !== undefined) item.system.rollresult = result;

        const actor = createPcActor({ type: "Creature", system: {
            settings: { variant: "spirit", powers: { hascharms: true } },
            listdata: { powerAbilities: [] },
            advantages: { rage: { roll: 6, label: "wod.advantages.rage" }, essence: { temporary: 7 } }
        } });
        actor.items.push(item);
        actor.getEmbeddedDocument = (type, id) => actor.items.find(i => i._id === id);
        let dialog;
        t.mock.method(DialogPower.prototype, "render", function () { dialog = this; });
        await ActionHelper.RollDialog({ rollitem: "true", itemid: item._id, object: item.system.type }, actor);
        await dialog.getData();
        assert.equal(dialog.object.attributeValue, 6);
        assert.equal(env.chatMessages.length, 0);

        installScriptedRoll([8, 1, 2, 3, 4, 5]);
        await dialog._rollPower();
        assert.equal(env.chatMessages.length, 1);
        assert.equal(env.chatMessages[0].rolls.length, 6);
        assert.equal(env.renderedTemplates.length, 1);
        const { template, data: { data: card } } = env.renderedTemplates[0];
        assert.ok(template.endsWith("/dialogs/roll-template.hbs"));
        const damage = result !== undefined && result !== "power";
        assert.equal(card.type, damage ? "damage" : "power");
        assert.equal(card.action, damage ? `Blast (wod.dialog.power.${result}damage)` : "Blast");
        assert.equal(card.multipleresult[0].successes, `wod.dice.successes: ${damage ? 1 : 0}`);
        assert.equal(actor.system.advantages.essence.temporary, 7);
    });
}
