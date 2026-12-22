// Pure helpers for updating a Power on a PC from its compendium source.
import { strictVirtueKey, supportsStrictVirtues } from "./select/virtue-labels.js";

/**
 * The groups of fields that can be synced. Add new fields here.
 * Fields not listed here are never synced: name, parentid, settings.*, category,
 * level, value, max, order and secondaryabilityid (see buildPowerChanges).
 */
export const SYNC_GROUPS = [
    { key: "description", paths: ["description"], label: "wod.labels.description", html: true },
    { key: "details", paths: ["details"], label: "wod.labels.power.system" },
    { key: "difficulty", paths: ["difficulty"], label: "wod.labels.difficulty", loose: true },
    { key: "pool", paths: ["dice1", "dice2", "bonus", "isrollable"], label: "wod.powerSync.pool" }
];

const POOL_SLOTS = ["dice1", "dice2"];

export function isPower(item) {
    return item?.documentName === "Item" && item.type === "Power";
}

/** The compendium uuid of a Power: _stats.compendiumSource, else settings.itemuuid (splat-installed). */
export function getPowerSourceUuid(item) {
    for (const uuid of [item?._stats?.compendiumSource, item?.system?.settings?.itemuuid]) {
        if (typeof uuid === "string" && uuid.startsWith("Compendium.")) return uuid;
    }
    return null;
}

function usesCustomSlot(system) {
    return POOL_SLOTS.some(slot => system?.[slot] === "custom");
}

function sameValue(group, before, after) {
    // Older Powers may store the same difficulty as a string or a number.
    return group.loose ? String(before) === String(after) : before === after;
}

/** The values of one group, keyed by path. */
export function groupValues(group, item) {
    const values = Object.fromEntries(group.paths.map(path => [path, item.system?.[path]]));
    if (group.key === "pool") {
        values.strictVirtue = Object.fromEntries(POOL_SLOTS.map(slot => [slot, strictVirtueKey(item, slot)]));
    }
    return values;
}

/**
 * The groups where at least one field differs. A field that is missing in the
 * source is not a difference. The pool is not offered when the source uses a
 * secondary ability ("custom"), since that points at an item on another actor.
 */
export function diffPower(target, source) {
    const diffs = [];
    for (const group of SYNC_GROUPS) {
        if (group.key === "pool" && usesCustomSlot(source.system)) continue;
        const local = groupValues(group, target);
        const incoming = groupValues(group, source);
        const differs = group.paths.some(path => incoming[path] !== undefined &&
            (!sameValue(group, local[path], incoming[path]) || local.strictVirtue?.[path] !== incoming.strictVirtue?.[path]));
        if (!differs) continue;
        diffs.push({
            key: group.key,
            label: group.label,
            group,
            local,
            source: incoming
        });
    }
    return diffs;
}

/** One embedded Item update for all selected fields and their pool modes. */
export function buildPowerChanges(diffs, selectedKeys, target) {
    const changes = {};
    for (const diff of diffs) {
        if (!selectedKeys.includes(diff.key)) continue;
        for (const path of diff.group.paths) {
            const value = diff.source[path];
            if (value !== undefined) changes["system." + path] = value;
        }
        if (diff.key === "pool" && supportsStrictVirtues(target)) {
            for (const slot of POOL_SLOTS) {
                if (diff.source[slot] === undefined) continue;
                if (diff.source.strictVirtue[slot]) changes["flags.worldofdarkness.strictVirtue." + slot] = true;
                else if (Object.hasOwn(target.flags?.worldofdarkness?.strictVirtue ?? {}, slot)) {
                    changes["flags.worldofdarkness.strictVirtue.-=" + slot] = null;
                }
            }
        }
        // A local secondary ability belongs to the old pool; clear it when the pool is replaced.
        if (diff.key === "pool" && usesCustomSlot(target.system)) {
            changes["system.secondaryabilityid"] = "";
        }
    }
    return changes;
}
