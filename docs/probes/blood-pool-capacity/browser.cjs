const assert = require("node:assert/strict");
const fs = require("node:fs");
const net = require("node:net");
const [socket, mode] = process.argv.slice(2);
const { chromium } = require(process.env.QA_PLAYWRIGHT);

async function main() {
    const proxy = net.createServer(client => {
        const server = net.connect(socket);
        client.on("error", () => server.destroy());
        server.on("error", () => client.destroy());
        client.on("close", () => server.destroy());
        server.on("close", () => client.destroy());
        client.pipe(server).pipe(client);
    });
    await new Promise(resolve => proxy.listen(0, "127.0.0.1", resolve));
    let browser;
    try {
        const url = "http://127.0.0.1:" + proxy.address().port;
        const status = await (await fetch(url + "/api/status")).json();
        assert.deepEqual([status.world, status.version, status.systemVersion, status.users],
            ["wod20-831-acceptance", "14.371", "7.7.0", 0]);
        browser = await chromium.launch({executablePath: process.env.QA_CHROME, args: ["--enable-unsafe-swiftshader"]});
        const p = await browser.newPage({ viewport: {width: 1550, height: 1100} });
        await p.goto(url + "/join");
        await p.selectOption("#join-username", {label: "Gamemaster"});
        await p.locator("#join-password").fill(fs.readFileSync(process.env.QA_PASSWORD_FILE, "utf8").trim());
        await p.locator('form[name="join"] button[type="submit"]').click();
        const ready = () => p.waitForFunction(() => globalThis.game?.ready && game.user?.isGM && game.worldofdarkness?.advantageTraits?.vampire?.virtue?.length, null, {timeout: 85000});
        await ready();
        const id = await p.evaluate(async () => {
            const a = game.actors.find(x => x.type === "PC" && x.system.settings.splat === "vampire");
            await a.update({"system.bio.splatfields.generation.value": 13, "system.bio.splatfields.generation.mod": 0});
            await a.api.getAdvantage("bloodpool").update({"system.temporary": 3});
            return a.id;
        });
        const open = async () => {
            await p.evaluate(async id => {
                for (const w of [...Object.values(ui.windows), ...foundry.applications.instances.values()])
                    if (w.constructor.name.includes("MigrationWizard")) await w.close();
                const a = game.actors.get(id);
                await a.sheet.render({force: true});
                a.sheet.changeTab("stats", "primary");
            }, id);
        };
        const reload = async () => { await p.reload({waitUntil:"domcontentloaded"}); await ready(); await open(); };
        const toggle = active => p.evaluate(([id, active]) => game.actors.get(id).setFlag("worldofdarkness", "qaBloodCapacity", active).then(() => true), [id, active]);
        const row = p.locator('#PCActorSheet-Actor-' + id + ' section[data-tab="stats"] .tempSquareRow[data-key="bloodpool"]');
        const click = n => row.locator('[data-index="' + (n-1) + '"]').click({timeout: 8000});
        async function read(step, current, max) {
            const result = await p.waitForFunction(([id, current, max]) => {
                const a = game.actors.get(id), b = a.api.getAdvantage("bloodpool");
                const fields = s => [s.temporary, s.max, s.perturn];
                const row = a.sheet.element.querySelector('section[data-tab="stats"] .tempSquareRow[data-key="bloodpool"]');
                if (!row?.getClientRects().length) return false;
                const text = [...a.sheet.element.querySelectorAll('section[data-tab="stats"] .information-area')].map(e=>e.textContent.trim()).find(s=>s.startsWith(game.i18n.localize("wod.advantages.perturn")+":"));
                const ui = [row.querySelectorAll('[data-state="x"]').length,row.querySelectorAll("[data-index]").length, Number(text?.split(":").at(-1))];
                const snapshot = {ui, actor: fields(a.system.advantages.bloodpool.system), item: fields(b._source.system)};
                return Object.values(snapshot).every(v=>v[0]===current && v[1]===max && v[2]===1) ? snapshot : false;
            }, [id, current, max], {timeout: 12000});
            console.log(JSON.stringify({step, ...await result.jsonValue()}));
        }
        await open();
        await read("start",3,10);
        if (mode === "base") {
            await click(10); await read("base-feed",10,10);
            assert.equal(await row.locator('[data-index="10"]').count(), 0);
            await click(7); await read("base-spend-three-one-click",7,10);
            return;
        }
        await toggle(true); await read("activate",3,12);
        for (let n=1; n<=3; n++) {
            await p.evaluate(id=>game.actors.get(id).prepareData(),id);
            await read("recalculate-"+n,3,12);
        }
        await reload(); await read("reload-active",3,12);
        await click(12); await read("feed",12,12);
        assert.equal(await row.locator('[data-index="12"]').count(), 0);
        await click(12); await read("last-square-again",12,12);
        await click(11); await read("spend-one",11,12);
        await toggle(false); await read("remove-above-cap",10,10);
        await reload(); await read("reload-clamped",10,10);
        await toggle(true); await read("reactivate",10,12);
        await click(7); await read("set-seven",7,12);
        await toggle(false); await read("remove-below-cap",7,10);
        await reload(); await read("reload-seven",7,10);
    } finally { await browser?.close(); proxy.close(); }
}
main().catch(e=>{ console.error(e); process.exitCode=1; });
