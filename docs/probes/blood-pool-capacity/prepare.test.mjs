import test from "node:test";
import assert from "node:assert/strict";
import { installFoundryEnv } from "../../../tests/helpers/foundry-env.mjs";

installFoundryEnv();
globalThis.Actor ??= class {};
const { WoDActor } = await import("../../../module/actor/data/wod-actor-base.js");
const proto = WoDActor.prototype;
const patched = process.env.PROBE_CAPACITY === "1";

test("generation 13: normal, overfull, activation, shrink and stable second pass", () => {
    const adv = { _id: "blood", system: { temporary: 3, max: 10, perturn: 1 } };
    const actor = {
        flags: { worldofdarkness: { qaBloodCapacity: false } },
        system: { bio: { splatfields: { generation: { value: 13, mod: 0 } } }, advantages: {} }
    };
    function prepare() {
        actor.system.advantages.bloodpool = structuredClone(adv);
        const updates = [];
        proto._applyGenerationToBloodPool.call(proto, actor, "bloodpool", adv, updates);
        for (const { _id, ...update } of updates) {
            assert.equal(_id, adv._id);
            for (const [key, value] of Object.entries(update)) adv.system[key.slice(7)] = value;
        }
        assert.deepEqual(actor.system.advantages.bloodpool.system, adv.system);
        return updates;
    }
    assert.deepEqual(prepare(), []);
    adv.system.temporary = 11;
    prepare();
    assert.equal(adv.system.temporary, patched ? 10 : 11);
    adv.system.temporary = 3;
    actor.flags.worldofdarkness.qaBloodCapacity = true;
    prepare();
    assert.deepEqual(adv.system, { temporary: 3, max: patched ? 12 : 10, perturn: 1 });
    assert.deepEqual(prepare(), []);
    actor.flags.worldofdarkness.qaBloodCapacity = false;
    adv.system.temporary = 11;
    prepare();
    assert.equal(adv.system.temporary, patched ? 10 : 11);
    assert.deepEqual(prepare(), []);
});
