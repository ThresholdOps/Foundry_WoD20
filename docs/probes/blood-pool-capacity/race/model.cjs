const assert = require("node:assert/strict");
for (const policy of ["prepare snapshot", "after-update snapshot", "serialized operations"]) {
    for (const order of ["spend first", "remove first"]) {
        let blood = 12, max = 12;
        const spend = () => { blood = 8; };
        const reduce = () => { max = 10; blood = Math.min(blood, max); };
        if (order === "remove first") { reduce(); spend(); }
        else if (policy === "serialized operations") { spend(); reduce(); }
        else { const stale = Math.min(blood, 10); spend(); max = 10; blood = stale; }
        assert.equal(max, 10);
        assert.equal(blood, order === "spend first" && policy !== "serialized operations" ? 10 : 8);
        console.log(policy, order, blood + "/" + max);
    }
}
