// Run with NODE_PATH pointing to handlebars 4 and jsdom 26, and FOUNDRY_CLIENT
// pointing to an installed Foundry V14 public/scripts/foundry.mjs.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import vm from "node:vm";
import test from "node:test";
import { installFoundryEnv } from "../helpers/foundry-env.mjs";
import { installScriptedRoll } from "../helpers/scripted-roll.mjs";
import { getPowerDice1List, getPowerDice2List } from "../../module/scripts/select/power-roll.js";

const require = createRequire(import.meta.url);
const { JSDOM } = require("jsdom");
const hb = require("handlebars").create();
const env = installFoundryEnv({ config: { attributeSettings: "20th", specialityLevel: 4 } });
globalThis.Handlebars = hb;
globalThis.Actor = class {};
globalThis.FormApplication.prototype.close = () => {};
foundry.appv1 = {
    sheets: {
        ItemSheet: class {
            async _updateObject(event, form) {
                return this.item.update(form);
            }
        },
    },
};
const { default: ItemSheet } = await import("../../module/items/template/item-sheet.js");
const { WoDActor } = await import("../../module/actor/data/wod-actor-base.js");
const { Gift, DialogPower } = await import("../../module/dialogs/dialog-power.js");
const { registerHandlebarsHelpers } = await import("../../module/handlebars.js");
registerHandlebarsHelpers();

const load = (path) => readFileSync(new URL("../../" + path, import.meta.url), "utf8");
const translations = JSON.parse(load("lang/es.json"));
game.i18n.localize = (key) => key.split(".").reduce((o, k) => o?.[k], translations) ?? key;
game.i18n.format = (key, { label }) => game.i18n.localize(key).replace("{label}", label);
const { window } = new JSDOM();
const { document } = window;
// jsdom implements textContent but does not serialize the innerText setter used by Foundry.
Object.defineProperty(window.HTMLElement.prototype, "innerText", {
    set(value) {
        this.textContent = value;
    },
    get() {
        return this.textContent;
    },
});
const client = readFileSync(process.env.FOUNDRY_CLIENT, "utf8");
const names = [
    "selectOptions",
    "createSelectInput",
    "setInputAttributes",
    "prepareSelectOptionGroups",
    "_appendOption",
    "_appendOptgroup",
];
const helpers = names
    .map((name) => {
        const start = client.indexOf("function " + name + "(");
        assert.ok(start >= 0, name);
        return client.slice(start, client.indexOf("\n}", start) + 2);
    })
    .join("\n");
const context = vm.createContext({ document, Handlebars: hb, foundry, game });
vm.runInContext(helpers, context);
foundry.applications.fields = { createSelectInput: context.createSelectInput };
hb.registerHelper({
    selectOptions: context.selectOptions,
    localize: (key) => game.i18n.localize(key),
    eq: (a, b) => a === b,
    ne: (a, b) => a !== b,
    gt: (a, b) => a > b,
    and: (...xs) => xs.slice(0, -1).every(Boolean),
    or: (...xs) => xs.slice(0, -1).some(Boolean),
    SvgHtml: () => "",
});
hb.registerPartial(
    "systems/worldofdarkness/templates/actor/parts/list_icons.hbs",
    load("templates/actor/parts/list_icons.hbs"),
);
const render = (path, ctx) => hb.compile(load("templates/" + path))(ctx);
const text = (html) => new JSDOM(html).window.document.body.textContent.trim().replace(/\s+/g, " ");
const gift = (dice1 = "", dice2 = "") => ({
    _id: "gift",
    name: "Gift",
    type: "Power",
    system: {
        dice1,
        dice2,
        type: "wod.types.gift",
        difficulty: 6,
        isrollable: true,
        bonus: 0,
        description: "",
        details: "",
    },
});
function editor(item) {
    const html = render("sheets/parts/power_rollable.html", {
        data: item,
        listData: {
            Dice1List: getPowerDice1List(item),
            Dice2List: getPowerDice2List(item),
            DifficultyList: [{ value: 6, label: "6" }],
        },
    });
    const form = document.createElement("form");
    form.innerHTML = '<input name="name">' + html;
    form.elements.name.value = item.name;
    return form;
}
async function submit(item, form) {
    // Exercise the real system submit handler. The parent Foundry sheet persists to a fixture document.
    Object.defineProperty(item, "update", {
        configurable: true,
        value: async (fields) => {
            for (const [key, value] of Object.entries(fields)) {
                if (key.startsWith("system.")) item.system[key.slice(7)] = value;
                else item[key] = value;
            }
        },
    });
    await ItemSheet.prototype._updateObject.call(
        { item, editors: {} },
        {},
        Object.fromEntries(new window.FormData(form)),
    );
}
test("create, save, transfer, rename, reopen and deliberately clear actual HTML select fields", async () => {
    for (const mode of ["20th", "5th"])
        for (const side of ["dice1", "dice2"]) {
            CONFIG.worldofdarkness.attributeSettings = mode;
            const original = gift(),
                key = "system." + side;
            const form = editor(original);
            for (const f of ["system.dice1", "system.dice2"]) {
                const select = form.elements[f],
                    group = select.querySelector('optgroup[label="Renombre"]');
                assert.equal(select.options[0].value, "");
                assert.equal(group.children.length, 17);
                assert.equal(
                    group.querySelector('[value="renown:obligation"]').textContent,
                    game.i18n.localize("wod.advantages.obligation"),
                );
            }
            form.elements[key].value = "renown:obligation";
            await submit(original, form);
            assert.equal(editor(original).elements[key].value, "renown:obligation");
            const saved = JSON.stringify(original);
            const copy = JSON.parse(saved);
            copy.actor = { type: "PC", items: [], system: {} };
            if (side === "dice1") copy.system.dice2 = "wits";
            const rename = editor(copy);
            rename.elements.name.value = "Renamed";
            const option = rename.elements[key].selectedOptions[0];
            assert.equal(option.value, "renown:obligation");
            assert.ok(option.textContent.includes(game.i18n.localize("wod.advantages.obligation")));
            assert.ok(option.textContent.includes("guardado"));
            await submit(copy, rename);
            const reopened = editor(JSON.parse(JSON.stringify(copy)));
            assert.equal(copy.name, "Renamed");
            assert.equal(reopened.elements[key].value, "renown:obligation");
            if (side === "dice1") assert.equal(reopened.elements["system.dice2"].value, "wits");
            reopened.elements[key].value = "";
            await submit(copy, reopened);
            assert.equal(copy.system[side], "");
            assert.equal(JSON.stringify(original), saved);
        }
});
test("real Gift row, dialog and chat templates render the owner's translated second component", async () => {
    CONFIG.worldofdarkness.attributeSettings = "20th";
    for (const type of ["PC", "Changing Breed"]) {
        const a = Object.assign(new WoDActor(), {
            _id: type,
            id: type,
            type,
            name: "Ratkin",
            items: [],
            system: {
                settings: { powers: {} },
                changingbreed: "Ratkin",
                renown: { honor: { permanent: 0, temporary: 9 } },
                attributes: {},
                abilities: {},
                advantages: {},
                conditions: {},
                listdata: { powerAbilities: [] },
                health: { damage: { woundpenalty: 0, woundlevel: "" } },
            },
        });
        a.items.get = (id) => a.items.find((i) => i._id === id);
        if (type === "PC") {
            a.system.settings.splat = "changingbreed";
            a.items.push({
                type: "Advantage",
                system: {
                    id: "obligation",
                    label: "wod.advantages.obligation",
                    group: "renown",
                    permanent: 0,
                    roll: 9,
                    settings: { useroll: false, isvisible: true },
                },
            });
        }
        const item = gift("", "renown:obligation"),
            dialog = new DialogPower(a, new Gift(item));
        const data = await dialog.getData();
        const label = game.i18n.localize("wod.advantages.obligation");
        assert.notEqual(label, "wod.advantages.obligation");
        const row = render("actor/parts/" + (type === "PC" ? "power_listpower.hbs" : "power_list.html"), {
            actor: a,
            item,
            config: CONFIG.worldofdarkness,
        });
        assert.ok(text(row).includes(label));
        assert.ok(!text(row).includes("renown:"));
        const pool = new JSDOM(render("dialogs/dialog-power.hbs", data)).window.document.querySelectorAll(
            ".dialog-area",
        )[1];
        assert.equal(pool.querySelector(".headline + .infobox").textContent.trim(), label + " (0)");
        foundry.applications.handlebars.renderTemplate = async (path, ctx) => render(path.split("/templates/")[1], ctx);
        installScriptedRoll([]);
        const before = env.chatMessages.length;
        await dialog._rollPower();
        await new Promise((r) => setImmediate(r));
        assert.equal(env.chatMessages.length, before + 1);
        const msg = env.chatMessages.at(-1),
            chat = new JSDOM(msg.content);
        assert.equal(chat.window.document.querySelector(".tray-action-area").textContent, label + " (0)");
        assert.equal(msg.rolls.length, 0);
    }
});
