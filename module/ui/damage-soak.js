import { openSoakDialog } from "../dialogs/dialog-soak.js";

function soakTarget(message) {
    const damage = message?.getFlag("worldofdarkness", "soakDamage");
    if (!message?.isContentVisible || !damage || !Number.isSafeInteger(damage.amount) || damage.amount <= 0 ||
        !Object.hasOwn(CONFIG.worldofdarkness.damageTypes, damage.damageKey)) return;

    const actor = game.scenes.get(damage.sceneId)?.tokens.get(damage.tokenId)?.actor;
    if (actor?.isOwner && actor.system.health?.damage && actor.system.soak?.[damage.damageKey] !== undefined) {
        return actor;
    }
}

export function addDamageSoakButton(message, html) {
    if (!soakTarget(message)) return;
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
        if (!actor) {
            ui.notifications.warn(game.i18n.localize("wod.dialog.soak.unavailable"));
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
                canConfirm: () => soakTarget(game.messages.get(message.id)) === actor
            });
        } finally {
            button.disabled = false;
        }
    });
    card.append(button);
}
