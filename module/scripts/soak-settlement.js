export const SOAK_DAMAGE_VERSION = 1;

const scope = "worldofdarkness";
const settlementKey = cardId => `soakSettlements.${cardId}`;

export function getSoakSettlement(actor, cardId) {
    return actor.getFlag(scope, settlementKey(cardId));
}

async function writeSettlement(actor, cardId, guardId, state, changes = {}, spend) {
    const guard = {
        _id: guardId,
        name: game.i18n.localize("wod.health.soak"),
        disabled: true,
        transfer: false,
        flags: {[scope]: {soakGuard: cardId}}
    };
    const patch = {...changes, [`flags.${scope}.${settlementKey(cardId)}`]: state};
    if (spend) {
        if (spend.document === actor) patch[spend.path] = spend.remaining;
        else patch.items = [{_id: spend.document.id, system: {temporary: spend.remaining}}];
    }

    // Both a replacement reservation and a settlement must create the same guard for the old attempt.
    // The guard stays in place, so a delayed operation still fails after the replacement has finished.
    const operations = [{
        action: "create", documentName: "ActiveEffect", parent: actor, keepId: true, noHook: true,
        render: !actor.isToken, data: [guard]
    }];
    if (actor.isToken) {
        const token = actor.parent;
        // Merge only this guard into ActorDelta. The Token update carries unrelated delta data forward.
        operations.push({
            action: "update", documentName: "Token", parent: token.parent, noHook: true,
            updates: [{
                _id: token.id,
                ...Object.fromEntries(Object.entries(patch).map(([key, value]) => [`delta.${key}`, value])),
                "delta.effects": [guard]
            }]
        });
    } else {
        operations.push({
            action: "update", documentName: "Actor", noHook: true, updates: [{_id: actor.id, ...patch}]
        });
    }
    try {
        const results = await foundry.documents.modifyBatch(operations);
        const saved = getSoakSettlement(actor, cardId);
        return results?.length === operations.length && results.every(result => result?.length === 1) &&
            results[0][0]?.id === guardId && saved?.attempt === state.attempt && saved.resultId === state.resultId;
    } catch (error) {
        console.warn("WoD | Could not confirm Soak settlement", error);
        return false;
    }
}

export async function reserveSoak(actor, cardId, expectedAttempt) {
    const current = getSoakSettlement(actor, cardId);
    if (current?.resultId || current?.attempt !== expectedAttempt) return null;

    const attempt = foundry.utils.randomID();
    return await writeSettlement(actor, cardId, expectedAttempt ?? cardId, {attempt}) ? attempt : null;
}

export async function finishSoak(actor, cardId, attempt, changes, chat, spend, outcome) {
    const current = getSoakSettlement(actor, cardId);
    if (current?.resultId || current?.attempt !== attempt) return false;
    if (spend && !spend.isCurrent()) return false;

    const resultId = foundry.utils.randomID();
    if (!(await writeSettlement(actor, cardId, attempt, {attempt, resultId, ...outcome}, changes, spend))) return false;

    // Foundry may expose dry-run results from a rejected batch to the requesting client.
    // Publish only after all of the settlement writes have been acknowledged.
    try {
        await ChatMessage.create({...chat, _id: resultId}, {keepId: true});
    } catch (error) {
        console.warn("WoD | Could not publish the confirmed Soak result", error);
    }
    return true;
}
