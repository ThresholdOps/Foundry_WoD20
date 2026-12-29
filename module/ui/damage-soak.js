import { openSoakDialog } from "../dialogs/dialog-soak.js";
import { SOAK_DAMAGE_VERSION, finishSoak, getSoakSettlement, reserveSoak } from "../scripts/soak-settlement.js";

function soakTarget(message) {
    const damage = message?.getFlag("worldofdarkness", "soakDamage");
    if (!message?.isContentVisible || damage?.version !== SOAK_DAMAGE_VERSION ||
        !Number.isSafeInteger(damage.amount) || damage.amount <= 0 ||
        !Object.hasOwn(CONFIG.worldofdarkness.damageTypes, damage.damageKey)) return;

    const token = game.scenes.get(damage.sceneId)?.tokens.get(damage.tokenId);
    if (token?.actorId !== damage.actorId || token?.actorLink !== damage.actorLink) return;
    const actor = token?.actor;
    if (actor?.isOwner && actor.system.health?.damage && actor.system.soak?.[damage.damageKey] !== undefined) {
        return actor;
    }
}

export function addDamageSoakButton(message, html) {
    const target = soakTarget(message);
    if (!target) return;
    const card = html.querySelector(".message-content .wod20-roll");
    if (!card || card.querySelector(".wod20-damage-soak, .wod20-soak-resolved")) return;

    const button = document.createElement("button");
    button.type = "button";
    button.className = "wod20-damage-soak ui-control";
    const updateAction = state => {
        if (state?.resultId) {
            const resolved = document.createElement("span");
            resolved.className = "wod20-soak-resolved";
            resolved.textContent = game.i18n.localize("wod.dialog.soak.resolved");
            if (!game.messages.has(state.resultId)) {
                const detail = document.createElement("span");
                detail.className = "tray-action-area";
                detail.textContent = game.i18n.format("wod.dice.markedhealth", {
                    amount: state.marked,
                    type: game.i18n.localize(CONFIG.worldofdarkness.damageTypes[state.damageKey])
                });
                resolved.append(" ", detail);
            }
            button.replaceWith(resolved);
            return;
        }
        button.textContent = game.i18n.localize(state ? "wod.dialog.soak.resume" : "wod.health.soak");
    };
    const syncAction = () => updateAction(getSoakSettlement(target, message.id));
    let dialog;
    button.addEventListener("click", async () => {
        if (button.disabled) return;
        const source = game.messages.get(message.id);
        const actor = soakTarget(source);
        if (!actor) {
            ui.notifications.warn(game.i18n.localize("wod.dialog.soak.unavailable"));
            button.remove();
            return;
        }
        const state = getSoakSettlement(actor, message.id);
        updateAction(state);
        if (state?.resultId) return;
        if (dialog?.rendered) {
            dialog.bringToTop();
            return;
        }

        button.disabled = true;
        try {
            dialog = await openSoakDialog(actor, {
                damage: source.getFlag("worldofdarkness", "soakDamage"),
                canConfirm: async () => {
                    if (soakTarget(game.messages.get(message.id)) !== actor) return null;
                    const attempt = await reserveSoak(actor, message.id, state?.attempt);
                    if (attempt) syncAction();
                    return attempt;
                },
                completeSoak: async (attempt, changes, chat, spend, outcome) => {
                    if (soakTarget(game.messages.get(message.id)) !== actor) return false;
                    const saved = await finishSoak(actor, message.id, attempt, changes, chat, spend, outcome);
                    if (saved) syncAction();
                    return saved;
                }
            });
        } finally {
            button.disabled = false;
        }
    });
    card.append(button);
    syncAction();
}
