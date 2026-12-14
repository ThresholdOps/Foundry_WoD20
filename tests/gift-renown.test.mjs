import test from "node:test";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { installFoundryEnv } from "./helpers/foundry-env.mjs";
import { installScriptedRoll } from "./helpers/scripted-roll.mjs";
import { resolvePCRenownTrait } from "../module/scripts/renown-helpers.js";
import { getPowerDice1List, getPowerDice2List } from "../module/scripts/select/power-roll.js";

const env = installFoundryEnv({ config: { attributeSettings: "20th", specialityLevel: 4 } });
globalThis.Actor = class {};
let opened;
globalThis.FormApplication = class extends FormApplication {
    constructor(...args) {
        super(...args);
        this.options.classes = [];
    }
    render() {
        opened = this;
    }
    close() {}
};
const { WoDActor } = await import("../module/actor/data/wod-actor-base.js");
const { default: Action } = await import("../module/scripts/action-helpers.js");

const data = JSON.parse(readFileSync(new URL("../template.json", import.meta.url)));
const ids =
    "glory honor wisdom ferocity cunning infamy obligation chie toku kagayaki humor succor valor harmony innovation obedience".split(
        " ",
    );
const slots = ["glory", "honor", "wisdom"];
const label = (id) => "wod.advantages." + id;
const options = (actor, type = "gift") =>
    [getPowerDice1List, getPowerDice2List].map((fn) =>
        fn({
            actor,
            type: type === "othertraits" ? "Trait" : "Power",
            system: { value: 0, type: "wod.types." + type },
        }).map((x) => x.value),
    );
const renown = (id) => "renown:" + id;

function owner(type, breed, ratings = { honor: 4 }) {
    const actor = Object.assign(new WoDActor(), {
        id: "actor",
        _id: "actor",
        type,
        name: breed,
        items: [],
        system: {
            settings: { powers: {} },
            abilities: {},
            advantages: {},
            attributes: {
                wits: { total: 3, value: 3, label: "Wits", speciality: "" },
            },
            conditions: {},
            listdata: { powerAbilities: [] },
            health: { damage: { woundpenalty: 0, woundlevel: "" } },
        },
    });
    actor.items.get = (id) => actor.items.find((x) => x._id === id);
    actor.getEmbeddedDocument = (_, id) => actor.items.get(id);
    env.actors.set(actor.id, actor);
    if (type === "PC") {
        actor.system.settings.splat = breed === "Garou" ? "werewolf" : "changingbreed";
        for (const [id, permanent] of Object.entries(ratings)) {
            actor.items.push({
                _id: "adv-" + id,
                type: "Advantage",
                system: {
                    id,
                    group: "renown",
                    label: label(id),
                    permanent,
                    temporary: 9,
                    roll: 0,
                    settings: { useroll: false, isvisible: true },
                },
            });
        }
    } else {
        actor.system.changingbreed = breed;
        actor.system.tribe = type === "Werewolf" ? breed : "unrelated tribe";
        if (type === "Werewolf") actor.system.changingbreed = "Rokea";
        actor.system.renown = structuredClone(data.Actor.templates.werewolf.renown);
        for (const id of slots) Object.assign(actor.system.renown[id], { permanent: ratings[id] ?? 0, temporary: 9 });
    }
    return actor;
}

async function cast(
    actor,
    dice1,
    dice2,
    { type = "gift", beforeSubmit, secondaryabilityid = "", customWrite = false } = {},
) {
    const gift = {
        _id: "gift",
        name: "QA Gift",
        type: type === "othertraits" ? "Trait" : "Power",
        system: {
            value: 0,
            type: "wod.types." + type,
            secondaryabilityid,
            isrollable: true,
            dice1,
            dice2,
            difficulty: 6,
            bonus: 0,
            details: "",
            description: "",
        },
    };
    const writes = [];
    actor.items.push(gift);
    for (const doc of [actor, ...actor.items])
        for (const m of ["update", "updateEmbeddedDocuments", "setFlag"]) {
            Object.defineProperty(doc, m, {
                configurable: true,
                value: async (payload) => {
                    writes.push([doc._id, m, payload]);
                    return doc;
                },
            });
        }
    const before = JSON.stringify([actor.system, actor.items]);
    try {
        opened = null;
        await Action.RollDialog({ rollitem: "true", itemid: "gift", object: gift.system.type }, actor);
        assert.ok(opened);
        await opened.getData();
        const spy = installScriptedRoll(Array(32).fill(7));
        const count = env.chatMessages.length;
        if (beforeSubmit) await beforeSubmit(opened);
        const preRoll = JSON.stringify([actor.system, actor.items]);
        await opened._rollPower();
        await new Promise((resolve) => setImmediate(resolve));
        if (customWrite) {
            const saved = structuredClone(gift);
            saved.system.secondaryabilityid = opened.object.secondaryabilityid;
            assert.deepEqual(writes, [["gift", "update", saved]]);
        } else assert.deepEqual(writes, []);
        assert.equal(JSON.stringify([actor.system, actor.items]), beforeSubmit ? preRoll : before);
        const cards = env.chatMessages.slice(count);
        if (!cards.length) {
            assert.equal(spy.rolls.length, 0);
            return { dice: null, title: null };
        }
        assert.equal(cards.length, 1);
        assert.equal(cards[0].rolls.length, spy.rolls.length);
        assert.ok(cards[0].rolls.every((r) => r.formula === "1d10" && r.terms[0].results.length === 1));
        return { dice: cards[0].rolls.length, title: env.renderedTemplates.at(-1).data.data.title };
    } finally {
        actor.items.splice(actor.items.indexOf(gift), 1);
    }
}

// Baseline controls distinguish a new Gift component from existing Advantage reads.
test("dependency: all sixteen PC IDs resolve independently without mutating their Items", () => {
    const a = owner("PC", "matrix", Object.fromEntries(ids.map((id, i) => [id, i + 1])));
    for (const [i, id] of ids.entries()) {
        const item = a.api.getAdvantage(id),
            before = structuredClone(item);
        assert.deepEqual(resolvePCRenownTrait(item), { value: i + 1, label: label(id) });
        assert.deepEqual(item, before);
    }
});
test("dependency: legacy sheet maps the same physical slot differently by owner", () => {
    for (const [type, breed, expected] of [
        ["Werewolf", "Garou", slots],
        ["Changing Breed", "Gurahl", ["honor", "succor", "wisdom"]],
        ["Changing Breed", "Ratkin", ["infamy", "obligation", "cunning"]],
        ["Changing Breed", "Rokea", ["valor", "harmony", "innovation"]],
        ["Werewolf", "wod.bio.werewolf.blackspiraldancer", ["power", "infamy", "cunning"]],
    ]) {
        const a = owner(type, breed);
        assert.deepEqual(
            slots.map((k) => a.GetShifterRenownName(breed, k)),
            expected.map(label),
        );
    }
});
test("current bare keys retain explicit roll, custom Advantage, Rank and same-ID Ability", async () => {
    const a = owner("PC", "Garou", { honor: 4, reputation: 2, rank: 4 });
    for (const [key, value] of [
        ["honor", 13],
        ["reputation", 5],
        ["rank", 2],
    ]) {
        const i = a.api.getAdvantage(key);
        i.system.roll = value;
        i.system.settings.useroll = key === "honor";
        for (const pair of [
            [key, ""],
            ["", key],
        ])
            assert.equal((await cast(a, ...pair)).dice, value);
    }
    a.items.push({
        _id: "local-ability",
        type: "Ability",
        system: { id: "honor", label: "Local Ability", value: 2, settings: {} },
    });
    for (const pair of [
        ["honor", ""],
        ["", "honor"],
    ])
        assert.equal((await cast(a, ...pair)).dice, 2);
});

// Gift acceptance cases exercise the sheet action and the dice attached to the chat message.
test("contract: an ownerless Gift offers each portable track once in both lists", () => {
    const both = options(null);
    for (const list of both)
        for (const key of [...ids, "power"]) assert.equal(list.filter((k) => k === renown(key)).length, 1, key);
    assert.ok(both.every((l) => !l.includes(renown("rank"))));
});
test("other power editors do not acquire Gift options", () => {
    for (const type of ["rite", "power", "charm", "othertraits"]) {
        assert.ok(options(null, type).every((list) => list.every((k) => !k.startsWith("renown:"))));
    }
});
test("contract: PC portable tracks use the selected category in either slot", async () => {
    const a = owner("PC", "matrix", Object.fromEntries(ids.map((id, i) => [id, i + 1])));
    const observed = [];
    for (const id of ids) {
        const pair = [];
        for (const k of [
            [renown(id), ""],
            ["", renown(id)],
        ])
            pair.push(await cast(a, ...k));
        observed.push(pair);
    }
    for (const [i, pair] of observed.entries())
        for (const r of pair) {
            assert.equal(r.dice, i + 1, ids[i]);
            assert.ok(r.title.includes(label(ids[i]) + " (" + (i + 1) + ")"));
        }
});
test("contract: four Honor pools on both actor models", async () => {
    for (const type of ["PC", "Werewolf"]) {
        const a = owner(type, "Garou");
        const h = renown("honor");
        const actual = [];
        for (const pair of [
            [h, ""],
            ["", h],
            ["wits", h],
            [h, "wits"],
        ])
            actual.push((await cast(a, ...pair)).dice);
        assert.deepEqual(actual, [4, 4, 7, 7]);
    }
});
test("contract: a compendium Honor Gift reads Gurahl's first slot, not its Succor", async () => {
    const a = owner("Changing Breed", "Gurahl", { glory: 2, honor: 6, wisdom: 3 });
    for (const [id, n] of [
        ["honor", 2],
        ["succor", 6],
    ])
        for (const pair of [
            [renown(id), ""],
            ["", renown(id)],
        ]) {
            const r = await cast(a, ...pair);
            assert.equal(r.dice, n);
            assert.ok(r.title.includes(label(id) + " (" + n + ")"));
        }
});
test("contract: legacy positional honor on Ratkin reads and labels Obligation", async () => {
    const a = owner("Changing Breed", "Ratkin", { honor: 5 });
    for (const pair of [
        ["honor", ""],
        ["", "honor"],
    ]) {
        const r = await cast(a, ...pair);
        assert.equal(r.dice, 5);
        assert.ok(r.title.includes(label("obligation") + " (5)"));
    }
});
test("contract: changing temporary alone does not affect a real zero or positive rating", async () => {
    const a = owner("PC", "Ratkin", { obligation: 4 });
    const outcomes = [];
    for (const [p, t] of [
        [4, 9],
        [0, 9],
        [4, 1],
    ]) {
        Object.assign(a.api.getAdvantage("obligation").system, { permanent: p, temporary: t });
        outcomes.push((await cast(a, "wits", renown("obligation"))).dice);
    }
    assert.deepEqual(outcomes, [7, 3, 7]);
});
test("contract: explicit category retains configured useroll even beside a same-ID Ability", async () => {
    const a = owner("PC", "Garou"),
        h = a.api.getAdvantage("honor");
    Object.assign(h.system.settings, { useroll: true, usebothrolls: true });
    h.system.roll = 13;
    a.items.push({
        _id: "ability",
        type: "Ability",
        system: { id: "honor", label: "Local Ability", value: 2, settings: {} },
    });
    assert.equal((await cast(a, "wits", renown("honor"))).dice, 16);
});
test("contract: a missing explicit track does not send a partial chat card", async () => {
    for (const a of [owner("Changing Breed", "Nagah", { honor: 4 }), owner("PC", "Ratkin", { obligation: 4 })]) {
        assert.equal((await cast(a, "wits", renown("honor"))).dice, null);
    }
});
test("contract: three legacy positions resolve to their named categories in both Gift slots", async () => {
    const names = {
        Ananasi: ["obedience", "cunning", "wisdom"],
        Ajaba: ["ferocity", "obligation", "cunning"],
        Bastet: ["ferocity", "honor", "cunning"],
        Gurahl: ["honor", "succor", "wisdom"],
        Kitsune: ["chie", "toku", "kagayaki"],
        Nuwisha: ["glory", "humor", "cunning"],
        Ratkin: ["infamy", "obligation", "cunning"],
        Rokea: ["valor", "harmony", "innovation"],
        Garou: slots,
        "wod.bio.werewolf.blackspiraldancer": ["power", "infamy", "cunning"],
    };
    const differences = [];
    for (const [breed, keys] of Object.entries(names)) {
        const a = owner(breed === "Garou" || breed.startsWith("wod.") ? "Werewolf" : "Changing Breed", breed, {
            glory: 2,
            honor: 4,
            wisdom: 6,
        });
        for (const [i, id] of keys.entries())
            for (const side of [0, 1]) {
                const pair = ["", ""];
                pair[side] = renown(id);
                const r = await cast(a, ...pair),
                    n = 2 * (i + 1);
                if (r.dice !== n || !r.title?.includes(label(id) + " (" + n + ")"))
                    differences.push([breed, id, side + 1, n, r.dice]);
            }
    }
    assert.equal(differences.length, 0, "Mismatches: " + JSON.stringify(differences));
});

test("only exact canonical tags on qualifying PC documents can roll", async () => {
    const a = owner("PC", "Garou"),
        h = a.api.getAdvantage("honor");
    a.system.settings.splat = "mortal";
    h._source = { system: { permanent: 2, roll: 2 } };
    a.system.advantages.honor = { system: { permanent: 3, roll: 3 } };
    const impostor = {
        _id: "honor",
        type: "Advantage",
        system: { id: "private", group: "renown", roll: 5, label: "Honor", settings: {} },
    };
    const otherGroup = structuredClone(h);
    otherGroup._id = "local";
    otherGroup.system.group = "private";
    otherGroup.system.roll = 8;
    a.items.unshift(impostor, otherGroup);
    const ability = {
        _id: "localAbility",
        type: "Ability",
        system: { id: "honor", value: 2, label: "Local Honor", settings: {} },
    };
    a.items.push(ability);
    for (const order of [false, true]) {
        if (order) a.items.reverse();
        assert.equal((await cast(a, "honor", "")).dice, 2);
        for (const [p, r, use, n] of [
            [4, 7, false, 4],
            [4, 13, true, 13],
            ["", 8, false, 0],
            ["x", 8, false, 0],
        ]) {
            Object.assign(h.system, { permanent: p, roll: r });
            h.system.settings.useroll = use;
            for (const pair of [
                [renown("honor"), ""],
                ["", renown("honor")],
            ])
                assert.equal((await cast(a, ...pair)).dice, n);
        }
    }
    a.system.attributes.honor = { value: 3, total: 3, label: "Attribute Honor" };
    assert.equal((await cast(a, "honor", "")).dice, 3);
    a.items.splice(a.items.indexOf(h), 1);
    for (const id of ["honor", "rank", "unknown", "HONOR", "private"]) {
        const previous = env.warnings.length;
        assert.equal((await cast(a, renown(id), "")).dice, null);
        assert.equal(env.warnings.length, previous + 1);
        assert.ok(env.warnings.at(-1).toLowerCase().includes(id.toLowerCase()));
    }
    const p = owner("PC", "Garou", { power: 3 });
    for (const useroll of [false, true]) {
        const power = p.api.getAdvantage("power");
        power.system.roll = 5;
        power.system.settings.useroll = useroll;
        assert.equal((await cast(p, "power", "")).dice, 5);
        assert.equal((await cast(p, "", renown("power"))).dice, null);
        assert.ok(options(p).every((l) => !l.includes(renown("power"))));
    }
});

test("revalidate missing or changed tracks before spending, custom update, or dice", async () => {
    for (const side of [0, 1]) {
        const a = owner("PC", "Garou"),
            pair = ["custom", "custom"];
        pair[side] = renown("honor");
        const before = env.warnings.length;
        const r = await cast(a, ...pair, {
            beforeSubmit: (dialog) => {
                assert.equal(dialog.object.missingRenown, "");
                dialog.object.useWillpower = true;
                a.items.splice(a.items.indexOf(a.api.getAdvantage("honor")), 1);
            },
        });
        assert.equal(r.dice, null);
        assert.equal(env.warnings.length, before + 1);
        assert.ok(env.warnings.at(-1).includes(label("honor")));
    }
    const a = owner("PC", "Garou");
    assert.equal(
        (
            await cast(a, "wits", renown("honor"), {
                beforeSubmit: () => {
                    a.api.getAdvantage("honor").system.permanent = 2;
                },
            })
        ).dice,
        5,
    );
});

test("both actor models follow permanent edits independently of temporary, roll mode and stored roll", async () => {
    for (const type of ["Werewolf", "PC"]) {
        const a = owner(type, "Garou"),
            h = type === "PC" ? a.api.getAdvantage("honor").system : a.system.renown.honor;
        if (type === "PC") {
            h.roll = 8;
            h.settings.usebothrolls = true;
        }
        const initial = CONFIG.worldofdarkness.rollSettings;
        try {
            for (const mode of [true, false]) {
                CONFIG.worldofdarkness.rollSettings = mode;
                for (const [permanent, temporary] of [
                    [4, 9],
                    [0, 9],
                    [4, 9],
                    [4, 1],
                    [0, 1],
                    [0, 9],
                ]) {
                    Object.assign(h, { permanent, temporary });
                    assert.equal((await cast(a, renown("honor"), "")).dice, permanent);
                    assert.equal((await cast(a, "wits", renown("honor"))).dice, 3 + permanent);
                }
            }
        } finally {
            CONFIG.worldofdarkness.rollSettings = initial;
        }
    }
});

test("transfer between owners, named zero and duplicate categories", async () => {
    for (const [type, breed, ratings, id, n] of [
        ["PC", "Rokea", { valor: 4 }, "valor", 7],
        ["PC", "Rokea", { valor: 2 }, "valor", 5],
        ["Changing Breed", "Rokea", { glory: 3 }, "valor", 6],
        ["PC", "Ratkin", { obligation: 3 }, "obligation", 6],
        ["Changing Breed", "Ratkin", { honor: 5 }, "obligation", 8],
    ]) {
        assert.equal((await cast(owner(type, breed, ratings), "wits", renown(id))).dice, n);
    }
    const a = owner("PC", "Kitsune", { chie: 2, toku: 4 });
    assert.equal((await cast(a, renown("chie"), renown("toku"))).dice, 6);
    assert.equal((await cast(a, renown("toku"), renown("toku"))).dice, 8);
    a.api.getAdvantage("chie").system.permanent = 0;
    assert.equal((await cast(a, "", renown("chie"))).title, label("chie") + " (0)");
    const gurahl = owner("Changing Breed", "Gurahl", { glory: 2, honor: 6 });
    for (const [key, n, shown] of [
        ["honor", 6, "succor"],
        ["glory", 2, "honor"],
    ]) {
        for (const pair of [
            [key, ""],
            ["", key],
        ])
            assert.ok((await cast(gurahl, ...pair)).title.includes(label(shown) + " (" + n + ")"));
    }
});

test("preserve the custom secondary write only on a valid roll", async () => {
    const a = owner("PC", "Garou");
    a.items.push({
        _id: "secondary",
        type: "Ability",
        system: { id: "local", value: 2, label: "Local", settings: {} },
    });
    for (const pair of [
        [renown("honor"), "custom"],
        ["custom", renown("honor")],
    ]) {
        assert.equal((await cast(a, ...pair, { secondaryabilityid: "secondary", customWrite: true })).dice, 6);
    }
    const change = (dialog) => {
        dialog.object.secondaryabilityid = "secondary";
        dialog.object.abilityName = "Local";
        dialog.object.abilityValue = 2;
    };
    assert.equal((await cast(a, "wits", "custom", { beforeSubmit: change, customWrite: true })).dice, 5);
    assert.equal((await cast(a, renown("honor"), "custom", { beforeSubmit: change, customWrite: true })).dice, 6);
});

test("Rite, Other Trait and other power families keep the dependency's roll behavior", async () => {
    const a = owner("PC", "Garou");
    for (const type of [
        "rite",
        "power",
        "disciplinepower",
        "combination",
        "charm",
        "edgepower",
        "arcanoipower",
        "hekaupower",
        "numinapower",
    ]) {
        assert.equal((await cast(a, "wits", "honor", { type })).dice, 3, type);
        assert.equal((await cast(a, "wits", renown("honor"), { type })).dice, 3, type);
    }
    assert.equal((await cast(a, "honor", "", { type: "othertraits" })).dice, 4);
    assert.equal((await cast(a, "wits", "honor")).dice, 7);
    a.items.push({
        _id: "bonus",
        type: "Bonus",
        system: { type: "ability_buff", settingtype: "honor", value: 5, isactive: true },
    });
    assert.equal((await cast(a, "wits", renown("honor"))).dice, 7);
});

test("both menus preserve a saved unavailable tag and out-of-menu Attribute", () => {
    const a = owner("PC", "Garou");
    for (const field of ["dice1", "dice2"]) {
        const listFor = field === "dice1" ? getPowerDice1List : getPowerDice2List;
        for (const value of [renown("obligation"), renown("power"), renown("unknown")]) {
            const list = listFor({ actor: a, type: "Power", system: { type: "wod.types.gift", [field]: value } });
            const saved = list.filter((x) => x.value === value);
            assert.equal(saved.length, 1);
            assert.match(saved[0].label, /savedTraitOption/);
            assert.equal(saved[0].disabled, undefined);
        }
    }
    assert.ok(
        getPowerDice2List({ actor: a, system: { type: "wod.types.gift", dice2: "wits" } }).some(
            (x) => x.value === "wits",
        ),
    );
    a.api.getAdvantage("honor").system.settings.isvisible = false;
    assert.ok(options(a).every((l) => !l.includes(renown("honor"))));
});

test("tagged dialog slot is resolved before confirmation; missing track is identified on open and submit", async () => {
    const a = owner("PC", "Rokea", { valor: 2 });
    const result = await cast(a, "wits", renown("valor"), {
        beforeSubmit: (dialog) => {
            assert.deepEqual(
                [dialog.object.attributeValue, dialog.object.abilityValue, dialog.object.abilityName],
                [3, 2, label("valor")],
            );
            a.api.getAdvantage("valor").system.permanent = 4;
        },
    });
    assert.equal(result.dice, 7);
    for (const pair of [
        [renown("valor"), ""],
        ["", renown("valor")],
    ]) {
        const missing = await cast(owner("PC", "Garou"), ...pair, {
            beforeSubmit: (dialog) => {
                assert.ok(dialog.object.missingRenown.includes(label("valor")));
            },
        });
        assert.equal(missing.dice, null);
        assert.ok(env.warnings.at(-1).includes(label("valor")));
    }
});

test("arbitrary document IDs, lookalike names and rollable IDs with a reserved prefix cannot supply a category", async () => {
    const a = owner("PC", "Garou");
    const real = a.items.shift();
    const wrong = structuredClone(real);
    wrong._id = "honor";
    wrong.system.id = "wrong";
    wrong.system.label = label("honor");
    wrong.system.settings.useroll = true;
    a.items.push(wrong);
    assert.equal((await cast(a, "", renown("honor"))).dice, null);
    wrong.system.id = "renown:honor";
    assert.ok(!options(a)[0].includes(renown("honor")));
    a.items.push(real);
    assert.equal(options(a)[0].filter((k) => k === renown("honor")).length, 1);
    assert.equal((await cast(a, "", renown("honor"))).dice, 4);
});

test("complete selectors match the dependency in both attribute editions, apart from Gift tags", () => {
    const types = [
        "gift",
        "rite",
        "power",
        "charm",
        "combination",
        "disciplinepower",
        "edgepower",
        "artpower",
        "arcanoipower",
        "hekaupower",
        "numinapower",
        "othertraits",
    ];
    const digest = createHash("sha256");
    const previous = CONFIG.worldofdarkness.attributeSettings;
    try {
        for (const edition of ["5th", "20th"]) {
            CONFIG.worldofdarkness.attributeSettings = edition;
            for (const actor of [
                null,
                owner("PC", "Garou"),
                owner("Werewolf", "Garou"),
                owner("Changing Breed", "Nagah"),
            ]) {
                for (const type of types) {
                    const item = { actor, system: { type: "wod.types." + type } };
                    for (const select of [getPowerDice1List, getPowerDice2List]) {
                        const options = select(item);
                        digest.update(
                            JSON.stringify(
                                type === "gift" ? options.filter((o) => !o.value.startsWith("renown:")) : options,
                            ),
                        );
                    }
                }
            }
        }
        // Includes the blank option, order, groups and labels from the dependency.
        assert.equal(digest.digest("hex"), "710ec56983bcb0db967e98a90ff6b6f14378468856773adedcdacc74bad5ee43");
    } finally {
        CONFIG.worldofdarkness.attributeSettings = previous;
    }
});

test("secondary selection preserves the dependency's Item update and chat result", async () => {
    const actor = owner("PC", "Garou");
    actor.items.push({
        _id: "secondary",
        type: "Ability",
        system: { id: "local", value: 2, label: "Local", settings: {} },
    });
    const result = await cast(actor, "wits", "custom", {
        customWrite: true,
        beforeSubmit: (dialog) => {
            Object.assign(dialog.object, { secondaryabilityid: "secondary", abilityName: "Local", abilityValue: 2 });
        },
    });
    assert.equal(result.dice, 5);
    assert.ok(result.title.includes("Local (2)"));
});

test("legacy untagged keys respect the existing precedence of each slot", async () => {
    const actor = owner("Changing Breed", "Gurahl", { glory: 2, honor: 6 });
    actor.system.advantages.honor = { roll: 8, label: "House Honor", speciality: "" };
    assert.equal((await cast(actor, "honor", "")).dice, 8);
    assert.equal((await cast(actor, "", "honor")).dice, 6);
    assert.equal((await cast(actor, "renown:honor", "")).dice, 2);
});

test("untagged PC Gurahl categories and portable Ratkin tags use the owner's live label and rating", async () => {
    const gurahl = owner("PC", "Gurahl", { honor: 2, succor: 6 });
    for (const [id, rating] of [
        ["honor", 2],
        ["succor", 6],
    ]) {
        const name = "House " + id;
        gurahl.api.getAdvantage(id).system.label = name;
        for (const key of [id, renown(id)]) {
            for (const slots of [
                [key, ""],
                ["", key],
            ]) {
                assert.deepEqual(await cast(gurahl, ...slots), { dice: rating, title: name + " (" + rating + ")" });
            }
        }
    }
    for (const [type, ratings, rating] of [
        ["PC", { obligation: 3 }, 3],
        ["Changing Breed", { honor: 5 }, 5],
    ]) {
        assert.equal((await cast(owner(type, "Ratkin", ratings), "", renown("obligation"))).dice, rating);
    }
});

test("an imported Gift with PC Brawl in dice1 keeps both named contributions", async () => {
    const actor = owner("PC", "Garou", { honor: 4 });
    actor.items.push({
        _id: "local-brawl",
        type: "Ability",
        system: { id: "brawl", label: "Brawl", value: 2, settings: {} },
    });
    actor.api.getAdvantage("honor").system.label = "Honor";
    const result = await cast(actor, "brawl", "renown:honor");
    assert.deepEqual(result, { dice: 6, title: "Brawl (2) + Honor (4)" });
});
