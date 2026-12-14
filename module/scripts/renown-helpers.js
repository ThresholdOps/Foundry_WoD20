const RENOWN_TRAIT_IDS = Object.freeze([
    "glory", "honor", "wisdom", "ferocity", "cunning", "infamy", "obligation", "chie",
    "toku", "kagayaki", "humor", "succor", "valor", "harmony", "innovation", "obedience"
]);

export function resolvePCRenownTrait(advantage) {
    const system = advantage?.system;
    if (advantage?.type !== "Advantage" || system?.group !== "renown" ||
        !RENOWN_TRAIT_IDS.includes(system.id) || system.settings?.useroll === true) {
        return null;
    }

    const permanent = Number.parseInt(system.permanent, 10);
    return {value: Number.isFinite(permanent) ? permanent : 0, label: system.label};
}

const LEGACY_SLOTS = ["glory", "honor", "wisdom"];
const GIFT_CATEGORIES = [...RENOWN_TRAIT_IDS, "power"];
const categoryLabel = id => "wod.advantages." + id;

function legacyTracks(actor) {
    if (actor.type !== "Werewolf" && actor.type !== "Changing Breed") return [];
    const breed = actor.type === "Werewolf" ? actor.system.tribe : actor.system.changingbreed;
    if (actor.type === "Changing Breed" && breed?.toLowerCase() === "nagah") return [];
    return LEGACY_SLOTS.filter(slot => actor.system.renown?.[slot]).map(slot => ({
        slot, label: actor.GetShifterRenownName(breed || "", slot),
        value: Number.parseInt(actor.system.renown[slot].permanent, 10) || 0
    }));
}

function isPCTrack(item) {
    return item.type === "Advantage" && item.system.group === "renown" && RENOWN_TRAIT_IDS.includes(item.system.id);
}

// A tag identifies a category. An old untagged legacy key identifies a physical slot.
export function giftRenownComponent(actor, type, key, field) {
    if (type !== "wod.types.gift" || !key) return null;
    const tagged = key.startsWith("renown:");
    const id = tagged ? key.slice(7) : key;
    if (!tagged && !RENOWN_TRAIT_IDS.includes(id)) return null;

    if (actor?.type === "PC") {
        if (!tagged && (actor.system.attributes?.[id]?.value != null || actor.api.getAbility(id))) return null;
        const item = tagged ? actor.items.find(i => i.system.id === id && isPCTrack(i)) : actor.api.getAdvantage(id);
        if (item && isPCTrack(item) && item.system.id === id) {
            return resolvePCRenownTrait(item) ?? {label: item.system.label, value: Number.parseInt(item.system.roll, 10) || 0};
        }
    } else if (actor) {
        if (!tagged && (actor.system.attributes?.[id]?.value != null || actor.system.abilities?.[id]?.value != null ||
            (field === "dice1" && actor.system.advantages?.[id]?.roll != null) || actor.system.advantages?.virtues?.[id]?.roll != null)) return null;
        const track = legacyTracks(actor).find(track => tagged ? track.label === categoryLabel(id) : track.slot === id);
        if (track && (id !== "power" || actor.type === "Werewolf")) return track;
    }
    return tagged ? {unavailable: true, label: GIFT_CATEGORIES.includes(id) ? categoryLabel(id) : id || key} : null;
}

export function appendGiftRenownOptions(list, item, field) {
    if (item?.system?.type !== "wod.types.gift") return list;
    const group = game.i18n.localize("wod.advantages.renown");
    const {actor} = item;
    let tracks;
    if (!actor) tracks = GIFT_CATEGORIES.map(id => ({id, label: categoryLabel(id)}));
    else if (actor.type === "PC") tracks = actor.items.filter(i => isPCTrack(i) && i.system.settings?.isvisible).map(i => i.system);
    else tracks = legacyTracks(actor).filter(track => track.label !== categoryLabel("power") || actor.type === "Werewolf")
        .map(({label}) => ({id: label.slice("wod.advantages.".length), label}));

    for (const {id, label} of tracks) {
        const value = "renown:" + id;
        if (!list.some(o => o.value === value)) list.push({value, label: game.i18n.localize(label), group});
    }
    const saved = item.system[field];
    if (saved && !list.some(o => o.value === saved)) {
        const component = giftRenownComponent(actor, item.system.type, saved, field);
        const label = game.i18n.localize(component?.label ?? actor?.system.attributes?.[saved]?.label ??
            CONFIG.worldofdarkness.attributes20?.[saved] ?? CONFIG.worldofdarkness.attributes?.[saved] ?? saved);
        list.push({value: saved, label: game.i18n.format("wod.dialog.savedTraitOption", {label})});
    }
    return list;
}
