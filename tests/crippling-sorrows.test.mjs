import test from "node:test";
import assert from "node:assert/strict";
import {installFoundryEnv} from "./helpers/foundry-env.mjs";
import {createPcActor, createAdvantage} from "./helpers/fake-actor.mjs";
import {installScriptedRoll} from "./helpers/scripted-roll.mjs";

const env = installFoundryEnv();
const {default: ActionHelper} = await import("../module/scripts/action-helpers.js");

test("Crippling Sorrows uses the target's Willpower and optional Empathy without spending Chi", async () => {
    const chi = createAdvantage({id: "chi", temporary: 3});
    let active = true;
    chi.getFlag = () => active;
    const actor = createPcActor({system: {settings: {variant: "relentlessage"}, attributes: {charisma: {total: 3}}}});
    actor.items.push(chi);
    const virtue = {system: {group: "virtue", permanent: 2, label: "Renunciation"}};
    let empathy;
    actor.api = {getAdvantage: () => virtue, getAbility: () => empathy};
    const target = {system: {advantages: {willpower: {permanent: 6}}}};
    game.user = {targets: {size: 1, first: () => ({actor: target})}};
    const item = {name: "Crippling Sorrows"};
    for (const [wp, value] of [[6, 0], [8, 2]]) {
        target.system.advantages.willpower.permanent = wp;
        empathy = value ? {system: {value, label: "Empathy"}} : false;
        const dice = installScriptedRoll(Array(7).fill(5));
        await ActionHelper.RollCripplingSorrows(actor, item);
        assert.equal(dice.rolls.length, 5 + value);
        const card = env.renderedTemplates.at(-1).data.data;
        assert.equal(card.action, item.name);
        assert.ok(card.info.some(line => String(line).includes(String(wp))));
        assert.equal(card.title.includes("Empathy"), Boolean(value));
        assert.equal(chi.system.temporary, 3);
    }
    const before = env.renderedTemplates.length;
    active = false;
    await ActionHelper.RollCripplingSorrows(actor, item);
    active = true;
    game.user.targets.size = 0;
    await ActionHelper.RollCripplingSorrows(actor, item);
    assert.equal(env.renderedTemplates.length, before);
});
