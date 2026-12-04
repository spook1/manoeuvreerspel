const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
function load(file, dependencies = {}) {
    const source = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }
    }).outputText;
    const module = { exports: {} };
    new Function('require', 'module', 'exports', source)(name => {
        assert.ok(name in dependencies, `unexpected dependency: ${name}`);
        return dependencies[name];
    }, module, module.exports);
    return module.exports;
}
const { validWorldBounds, boundedCamera, keepBoatInWorld } = load('src/core/WorldBounds.ts');
const bounds = { minX: -100, minY: 0, maxX: 900, maxY: 700 };
test('camera keeps the full viewport inside the world at every edge and on large screens', () => {
    for (const [width, height] of [[800, 600], [2400, 1600], [300, 900]]) {
        for (const x of [-10000, 200, 10000]) for (const y of [-10000, 200, 10000]) {
            const camera = boundedCamera(x, y, 0.1, width, height, bounds);
            assert.ok(camera.x - width / camera.zoom / 2 >= bounds.minX - 1e-8);
            assert.ok(camera.x + width / camera.zoom / 2 <= bounds.maxX + 1e-8);
            assert.ok(camera.y - height / camera.zoom / 2 >= bounds.minY - 1e-8);
            assert.ok(camera.y + height / camera.zoom / 2 <= bounds.maxY + 1e-8);
        }
    }
});
test('entire rotated hull stays inside boundary and loses outward motion', () => {
    for (const heading of [0, Math.PI / 2, Math.PI / 4]) {
        const boat = { x: 1000, y: -100, heading, length: 72, width: 24, vx: 10, vy: -10, omega: 2, throttle: 0.8 };
        assert.equal(keepBoatInWorld(boat, bounds), true);
        for (const a of [-1, 1]) for (const b of [-1, 1]) {
            const x = boat.x + a * 36 * Math.cos(heading) - b * 12 * Math.sin(heading);
            const y = boat.y + a * 36 * Math.sin(heading) + b * 12 * Math.cos(heading);
            assert.ok(x >= bounds.minX - 1e-8 && x <= bounds.maxX + 1e-8);
            assert.ok(y >= bounds.minY - 1e-8 && y <= bounds.maxY + 1e-8);
        }
        assert.equal(boat.vx + boat.vy + boat.omega + boat.throttle, 0);
        assert.equal(keepBoatInWorld(boat, bounds), false);
    }
    assert.equal(validWorldBounds(undefined), false);
    assert.equal(validWorldBounds({ ...bounds, maxX: NaN }), false);
    assert.equal(validWorldBounds({ ...bounds, maxX: -90 }), false);
});
const { Constants } = load('src/core/Constants.ts');
const { Voyage } = load('src/core/Voyage.ts', { './Constants': { Constants } });
function state() {
    return { boat: { x: 200, y: 200, propDirection: 'rechts' }, activeWind: { direction: 60, force: 10 },
        harbor: { id: 'custom_8', db_id: 8, name: 'Eigen haven' }, scenario: { id: '12' } };
}
test('voyages capture source settings, reset per attempt and require saved sources', () => {
    const route = new Voyage(), gs = state();
    route.begin(gs);
    gs.harbor.name = 'Changed';
    gs.boat.x = 300;
    route.update(gs, 0.25);
    assert.equal(route.harbor.name, 'Eigen haven');
    assert.equal(route.track[0].x, 200);
    assert.equal(route.payload().harbor_id, 8);
    assert.equal(route.payload().scenario_id, 12);
    route.begin(gs);
    assert.equal(route.elapsed, 0);
    assert.equal(route.track.length, 1);
    gs.harbor = { id: 'new_template' };
    route.begin(gs);
    assert.throws(() => route.payload(), /Sla de haven/);
});
test('long voyages preserve the beginning and end while fitting the API point limit', () => {
    const route = new Voyage(), gs = state();
    route.begin(gs);
    for (let i = 1; i < 25000; i++) { gs.boat.x = i; route.update(gs, 1); }
    assert.ok(route.track.length < 6000);
    assert.equal(route.track[0].x, 200);
    assert.ok(route.track.at(-1).x > 24980);
    for (let i = 1; i < route.track.length; i++) assert.ok(route.track[i].t > route.track[i - 1].t);
});
