const SCOPE = "worldofdarkness";
const RECEIPT = "essenceReceipt";
const BALANCE = "system.advantages.essence.temporary";

export function creatureSystemChanges(before, after) {
    const {advantages, ...system} = foundry.utils.diffObject(before, after);
    // Essence is written with its receipt and effects by writeEssenceBalance.
    const {essence, ...otherAdvantages} = advantages ?? {};
    const {temporary, ...essenceSettings} = essence ?? {};
    if (Object.keys(essenceSettings).length) otherAdvantages.essence = essenceSettings;
    if (Object.keys(otherAdvantages).length) system.advantages = otherAdvantages;
    return {system};
}

export function isSpiritCharm(item) {
    return item?.type === "Power" && item.system?.type === "wod.types.charm";
}

export function parseEssenceCost(value) {
    if (value == null) return 0;
    if (typeof value === "string") value = Number(value.trim());
    return Number.isSafeInteger(value) && value >= 0 ? value : null;
}

async function commitEssenceBalance(actor, remaining) {
    const previous = actor.getFlag(SCOPE, RECEIPT);
    const receipt = foundry.utils.randomID();
    // Keep the first lock when the receipt rotates so a delayed first write still conflicts.
    const markers = (previous ? [receipt] : ["EssenceFirstLock", receipt]).map(_id => ({
        _id, name: "Essence balance", disabled: true, transfer: false, flags: {[SCOPE]: {[RECEIPT]: receipt}}
    }));
    const update = {
        action: "update", documentName: "Actor", parent: actor.parent, render: actor.isToken === true, updates: [{
            _id: actor.id, [BALANCE]: remaining, [`flags.${SCOPE}.${RECEIPT}`]: receipt
        }]
    };
    const create = {
        action: "create", documentName: "ActiveEffect", parent: actor, keepId: true, render: !actor.isToken, data: markers
    };
    // Foundry also writes the parent ActorDelta when creating an effect. Persist the token balance after that write.
    const operations = actor.isToken ? [create, update] : [update, create];
    if (previous) operations.unshift({
        action: "delete", documentName: "ActiveEffect", parent: actor, render: false, ids: [previous]
    });

    const results = await foundry.documents.modifyBatch(operations);
    if (!Array.isArray(results) || results.length !== operations.length || !results.every(Array.isArray)) return false;
    const actorResults = results[operations.indexOf(update)];
    const created = results[operations.indexOf(create)];
    const [updated] = actorResults;
    const isMarker = (doc, id) => doc?.documentName === "ActiveEffect" && doc.parent === actor && doc.id === id;
    return actorResults.length === 1 && updated?.uuid === actor.uuid &&
        updated._source.system.advantages.essence.temporary === remaining &&
        updated.getFlag(SCOPE, RECEIPT) === receipt && actor.getFlag(SCOPE, RECEIPT) === receipt &&
        created.length === markers.length && markers.every(marker => created.some(doc =>
            isMarker(doc, marker._id) && doc.getFlag(SCOPE, RECEIPT) === receipt)) &&
        (!previous || (results[0].length === 1 && isMarker(results[0][0], previous)));
}

export async function writeEssenceBalance(actor, remaining) {
    if (actor.type !== "Creature" || !actor.isOwner) return false;
    try {
        if (Number.isSafeInteger(remaining) && remaining >= 0 && await commitEssenceBalance(actor, remaining)) return true;
    } catch (error) {
        console.warn("WoD | Essence change could not be confirmed", error);
    }
    ui.notifications.warn(game.i18n.localize("wod.charmEssence.unconfirmed"));
    return false;
}
