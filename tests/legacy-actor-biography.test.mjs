import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { installFoundryEnv } from "./helpers/foundry-env.mjs";

installFoundryEnv();
game.user = {isGM: false};
const get = (object, path) => path.split(".").reduce((o, key) => o?.[key], object);
function set(object, path, value) {
    const keys = path.split(".");
    const last = keys.pop();
    const parent = keys.reduce((o, key) => o[key] ??= {}, object);
    parent[last] = value;
}
Object.assign(foundry.utils, {
    getProperty: get,
    setProperty: set,
    hasProperty: (o, k) => Object.hasOwn(o, k) || get(o, k) !== undefined
});
// In ActorSheet V1, "actor" is the live document; "data" is a detached copy.
// Its submit data includes normalized HTML for every mounted ProseMirror editor.
foundry.appv1 = {sheets: {ActorSheet: class {
    constructor(actor) { this.actor = actor; this.editors = {}; this.formValues = {}; }
    getData() {
        return {actor: this.actor, data: structuredClone(this.actor), items: [], editable: this.actor.isOwner};
    }
    _getSubmitData(update) { return {...this.formValues, ...update}; }
}}};
const {default: ItemHelper} = await import("../module/scripts/item-helpers.js");
const {default: ActionHelper} = await import("../module/scripts/action-helpers.js");
const {default: SelectHelper} = await import("../module/scripts/select-helpers.js");
ItemHelper.sortActorItems = () => {};
ActionHelper._getUserPermissions = ActionHelper._getGraphicSettings = SelectHelper.SetupItem = () => ({});

const common = ["appearance", "background", "gear"];
const focus = ["focus.paradigm", "focus.practice", "focus.instruments"];
const secret = '<section class="secret"><p>Hidden</p></section>';
const link = "@UUID[Actor.0123456789abcdef]{Other actor}";
const roll = "[[1d10]]";
const raw = field => '<p><strong>' + field + '</strong> <em>public</em> ' + link + ' ' + roll + '</p>' + secret;
const schema = JSON.parse(readFileSync(new URL("../template.json", import.meta.url))).Actor;
const legacySheets = new Map();
for (const type of schema.types.filter(type => type !== "PC")) {
    const filename = type.toLowerCase().replaceAll(" ", "") + "-actor-sheet.js";
    const {default: Sheet} = await import("../module/actor/template/" + filename);
    legacySheets.set(type, Sheet);
}

function fixture(type, fields, isOwner = true) {
    const system = {
        settings: {variant: "general", powers: {}}, listdata: {},
        health: structuredClone(schema.templates.mortal.health)
    };
    if (type === "Changeling") Object.assign(system.health.damage, structuredClone(schema.templates.changeling.health.damage));
    if (type === "Werewolf" || type === "Changing Breed") system.shapes = structuredClone(schema.templates.werewolf.shapes);
    for (const field of fields) set(system, field, raw(field));
    const actor = {type, system, items: [], isOwner};
    const Sheet = legacySheets.get(type);
    const calls = [];
    foundry.applications.ux = {TextEditor: {implementation: {
        enrichHTML: async (source, options) => {
            calls.push(options);
            return (options.secrets ? source : source.replace(secret, ""))
                .replace(link, '<a class="content-link">Other actor</a>')
                .replace(roll, '<a class="inline-result">4</a>');
        }
    }}};
    return {sheet: new Sheet(actor), actor, calls};
}

for (const type of legacySheets.keys()) {
    const fields = type === "Mage" ? [...common, ...focus] : common;
    test(type + ": a name-only save preserves all raw biography fields", async () => {
        const {sheet, actor, calls} = fixture(type, fields);
        await sheet.getData(); // Open locked, then unlock before renaming.
        sheet.locked = false;
        calls.length = 0;
        const data = await sheet.getData();
        sheet.formValues.name = "Renamed";
        for (const field of fields) {
            assert.equal(get(data.actor.system, field), raw(field));
            const key = "system." + field;
            sheet.editors[key] = {instance: {isDirty: () => false}};
            sheet.formValues[key] = raw(field).replace("<strong>", '<strong class="normalized">');
        }
        assert.deepEqual(sheet._getSubmitData(), {name: "Renamed"});
        assert.equal(calls.length, 0);
        for (const field of fields) assert.equal(get(actor.system, field), raw(field));
    });
}
for (const owner of [true, false]) {
    test("Locked Mage preview respects " + (owner ? "Owner" : "Observer") + " permissions", async () => {
        const fields = [...common, ...focus];
        const {sheet, actor, calls} = fixture("Mage", fields, owner);
        const data = await sheet.getData();
        for (const field of fields) {
            const html = get(data.enrichedBio, field);
            assert.ok(html.includes('class="content-link"') && html.includes('class="inline-result"'));
            assert.equal(html.includes(secret), owner);
            assert.equal(get(actor.system, field), raw(field));
        }
        assert.ok(calls.every(o => o.relativeTo === actor && o.secrets === owner));
    });
}
test("An open sheet that loses ownership returns to a read-only preview", async () => {
    const {sheet, actor} = fixture("Vampire", common);
    sheet.locked = false;
    await sheet.getData();
    actor.isOwner = false;
    const data = await sheet.getData();
    assert.equal(data.locked, true);
    assert.ok(data.enrichedBio.appearance.includes('class="content-link"'));
    assert.equal(data.enrichedBio.appearance.includes(secret), false);
    assert.equal(actor.system.appearance, raw("appearance"));
});
test("An edited field, an intentional clear and an explicit update all survive submission", () => {
    const {sheet} = fixture("Mage", focus);
    for (const [key, value] of Object.entries({
        "system.focus.paradigm": raw("new"), "system.focus.practice": "", "system.focus.instruments": raw("old")
    })) {
        sheet.editors[key] = {instance: {isDirty: () => !key.endsWith("instruments")}};
        sheet.formValues[key] = value;
    }
    const explicit = {"system.focus.instruments": "Explicit change"};
    assert.deepEqual(sheet._getSubmitData(explicit), {...sheet.formValues, ...explicit});
    assert.deepEqual(sheet._getSubmitData(), {"system.focus.paradigm": raw("new"), "system.focus.practice": ""});
});
for (const [type, specific, template] of [
    ["Mage", focus, "mage/focus"], ["Changeling", ["threshold", "legacyseelie", "legacyunseelie"], "changeling/bio_changeling_background"],
    ["Mummy", ["rebirth"], "mummy/bio_mummy_background"], ["Exalted", ["intimacy", "animapowers"], "exalted/bio_exalted_background"]
]) {
    test(type + ": legacy templates display previews and bind editors to raw fields", async () => {
        const {sheet} = fixture(type, [...common, ...specific]);
        const data = await sheet.getData();
        for (const [part, fields] of [["bio", common.slice(0, 2)], ["gear", ["gear"]], [template, specific]]) {
            const text = readFileSync(new URL("../templates/actor/parts/" + part + ".html", import.meta.url), "utf8");
            for (const field of fields) {
                assert.ok(get(data.enrichedBio, field)?.includes('class="content-link"'), field);
                assert.ok(text.includes("{{{enrichedBio." + field + "}}}"), field);
                assert.ok(text.includes('{{editor actor.system.' + field + ' target="system.' + field + '"'), field);
            }
        }
    });
}
