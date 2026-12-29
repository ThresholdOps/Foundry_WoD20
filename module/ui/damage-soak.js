import { openSoakDialog } from "../dialogs/dialog-soak.js";

function soakTarget(message) {
    const damage = message?.getFlag("worldofdarkness", "soakDamage");
    if (!message?.isContentVisible || !damage || !Number.isSafeInteger(damage.amount) || damage.amount <= 0 ||
        !Object.hasOwn(CONFIG.worldofdarkness.damageTypes, damage.damageKey)) return;

    const token = game.scenes.get(damage.sceneId)?.tokens.get(damage.tokenId);
    if (damage.actorId && (token?.actorId !== damage.actorId || token?.actorLink !== damage.actorLink)) return;
    const actor = token?.actor;
    if (actor?.isOwner && actor.system.health?.damage && actor.system.soak?.[damage.damageKey] !== undefined) {
        return actor;
    }
}

async function claimSoak(message, actor) {
    if (soakTarget(message) !== actor || actor.effects.has(message.id)) return false;
    const claim = foundry.utils.randomID();
    try {
        // The card ID makes competing creates exclusive. Confirm this client's claim before rolling.
        const [effect] = await actor.createEmbeddedDocuments("ActiveEffect", [{
            _id: message.id,
            name: game.i18n.localize("wod.health.soak"),
            disabled: true,
            transfer: false,
            flags: {worldofdarkness: {soakClaim: claim}}
        }], {keepId: true});
        return effect?.id === message.id && actor.effects.get(message.id)?.getFlag("worldofdarkness", "soakClaim") === claim;
    } catch (error) {
        console.warn("WoD | Could not claim damage for Soak", error);
        return false;
    }
}

export function addDamageSoakButton(message, html) {
    const target = soakTarget(message);
    if (!target || target.effects.has(message.id)) return;
    const card = html.querySelector(".message-content .wod20-roll");
    if (!card || card.querySelector(".wod20-damage-soak")) return;

    const button = document.createElement("button");
    button.type = "button";
    button.className = "wod20-damage-soak ui-control";
    button.textContent = game.i18n.localize("wod.health.soak");
    let dialog;
    button.addEventListener("click", async () => {
        if (button.disabled) return;
        const source = game.messages.get(message.id);
        const actor = soakTarget(source);
        if (!actor || actor.effects.has(message.id)) {
            ui.notifications.warn(game.i18n.localize("wod.dialog.soak.unavailable"));
            button.remove();
            return;
        }
        if (dialog?.rendered) {
            dialog.bringToTop();
            return;
        }

        button.disabled = true;
        try {
            dialog = await openSoakDialog(actor, {
                damage: source.getFlag("worldofdarkness", "soakDamage"),
                canConfirm: async () => {
                    if (!(await claimSoak(game.messages.get(message.id), actor))) return false;
                    button.remove();
                    return true;
                }
            });
        } finally {
            button.disabled = false;
        }
    });
    card.append(button);
}
