// Probe WORLD/SPLAT: which copy of a trait does ImportAbility give the actor?
// Runs the production DropHelper from the checkout given in argv[2]; Foundry is replaced by stubs.
import path from "node:path";
const repo = path.resolve(process.argv[2]);
const { installFoundryEnv } = await import(path.join(repo, "tests/helpers/foundry-env.mjs"));
installFoundryEnv();
globalThis.foundry.utils.duplicate = v => JSON.parse(JSON.stringify(v));
const { default: DropHelper } = await import(path.join(repo, "module/scripts/drop-helpers.js"));
console.warn = () => {}; console.log = () => {};

const ID = "fqxk2XuoVKLTyb8A";
const TEMPLATE_UUID = `Compendium.world.pr001-source.Item.${ID}`;          // stored in the Splat (as in TEST-010 C)
// World item imported from that pack: Foundry gives a world Item the uuid "Item.<_id>".
const world = { _id: ID, uuid: `Item.${ID}`, name: "Test Talent", type: "Ability",
  system: { id: "testtalent", type: "wod.abilities.talent", value: 1, description: "WORLD", settings: {} } };
const splatCopy = uuid => ({ name: "Test Talent", type: "Ability", uuid,
  system: { id: "testtalent", type: "wod.abilities.talent", value: 1, description: "SPLAT", settings: {} } });
const actor = { system: { abilities: {}, settings: { game: "werewolf" } } };

game.packs = { get: () => undefined };   // world.pr001-source deleted
game.items = [world];

for (const [label, uuid] of [["template uuid = compendium uuid (TEST-010 C)", TEMPLATE_UUID], ["control: template uuid = world uuid", world.uuid]]) {
  const got = await DropHelper.ImportAbility(actor, splatCopy(uuid));
  process.stdout.write(JSON.stringify({ case: label, template_uuid: uuid, world_uuid: world.uuid, actor_got_description: got.system.description }) + "\n");
}
