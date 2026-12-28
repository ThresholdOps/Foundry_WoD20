import test from "node:test";
import assert from "node:assert/strict";
import {installFoundryEnv} from "./helpers/foundry-env.mjs";
import {createPcActor, createAdvantage, createAbility, createBonus} from "./helpers/fake-actor.mjs";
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

for (const [label, value, wound, ignorePain, expected] of [
    ["wounded without Empathy", 0, -2, false, 3],
    ["ignoring pain without Empathy", 0, -2, true, 5],
    ["trained Empathy with its bonus", 2, 0, false, 8],
    ["wounded with trained Empathy and its bonus", 2, -2, false, 6]
]) {
    test(`Crippling Sorrows: ${label}`, async () => {
        const actor = createPcActor({system: {
            settings: {variant: "relentlessage"}, attributes: {charisma: {total: 3}},
            health: {damage: {woundpenalty: wound}}, conditions: {isignoringpain: ignorePain}
        }});
        const chi = createAdvantage({id: "chi", temporary: 3});
        chi.system.max = 10;
        chi.getFlag = () => true;
        actor.items.push(chi, createBonus({type: "ability_buff", settingtype: "empathy", value: 1}));
        const empathy = createAbility({id: "empathy", label: "Empathy"});
        empathy.system.value = value;
        if (value) actor.items.push(empathy);
        actor.api = {
            getAdvantage: () => ({system: {group: "virtue", permanent: 2, label: "Renunciation"}}),
            getAbility: id => actor.items.find(item => item.type === "Ability" && item.system.id === id)
        };
        game.user = {targets: {size: 1, first: () => ({actor: {system: {advantages: {willpower: {permanent: 6}}}}})}};
        const dice = installScriptedRoll(Array(expected).fill(6));
        const before = env.renderedTemplates.length;
        await ActionHelper.RollCripplingSorrows(actor, {name: "Crippling Sorrows"});
        assert.equal(dice.rolls.length, expected);
        assert.equal(env.renderedTemplates.length, before + 1);
        assert.ok(env.renderedTemplates.at(-1).data.data.info.includes(game.i18n.localize("wod.labels.difficulty") + ": 6"));
        assert.deepEqual([chi.system.temporary, chi.system.max], [3, 10]);
    });
}
