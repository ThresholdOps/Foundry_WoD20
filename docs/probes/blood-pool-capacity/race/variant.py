# Reconstruction: cap metadata in preparation, a clamp after the actor update on its origin client.
# afterRead is a scheduling point for the probe, not a document write.
import pathlib, sys
p=pathlib.Path(sys.argv[1])
s=p.read_text()
a=s.index('        if ((adv.system.max != bloodpoolMax)',s.index('    _applyGenerationToBloodPool('))
b=s.index('\n    }',a)
s=s[:a]+'''        if (adv.system.max !== bloodpoolMax || adv.system.perturn !== bloodSpending) {
            Object.assign(actorData.system.advantages[key].system, {max: bloodpoolMax, perturn: bloodSpending});
            itemList.push({_id: adv.id, "system.max": bloodpoolMax, "system.perturn": bloodSpending});
        }'''+s[b:]
s+='''
const previousUpdate = WoDActor.prototype._onUpdate;
WoDActor.prototype._onUpdate = async function(changes, options, userId) {
    await previousUpdate.call(this, changes, options, userId);
    if (this.type !== "PC" || userId !== game.user.id ||
        changes.flags?.worldofdarkness?.qaBloodCapacity !== false) return;
    const pool = this.api.getAdvantage("bloodpool");
    const g = this.system.bio.splatfields.generation;
    const cap = this._calculteMaxBlood(g.value - g.mod);
    const read = pool._source.system.temporary;
    if (read <= cap) return;
    const target = Math.min(read, cap);
    await globalThis.raceProbe?.afterRead?.(read, target);
    await pool.update({"system.temporary": target});
};
'''
p.write_text(s)
