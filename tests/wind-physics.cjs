const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

function load(file, dependencies = {}, globals = {}) {
    const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }
    }).outputText;
    const module = { exports: {} };
    new Function('require', 'module', 'exports', ...Object.keys(globals), code)(name => {
        assert.ok(name in dependencies, `unexpected dependency: ${name}`);
        return dependencies[name];
    }, module, module.exports, ...Object.values(globals));
    return module.exports;
}

test('wind factor scales drift and turning, including zero and fractional factors', () => {
    const { Constants } = load('src/core/Constants.ts');
    const { Physics } = load('src/sim/Physics.ts', { '../core/Constants': { Constants } });
    const { Boat } = load('src/sim/Boat.ts', {
        '../core/Constants': { Constants }, './Physics': { Physics }, './World': { World: { checkCollisions() {} } }
    });
    // Isolate wind from water drag, engine, rudder, lines and collisions.
    Constants.DRAG_COEFF = 0;
    function sail(factor, direction, heading) {
        Constants.WIND_FORCE_FACTOR = factor;
        const state = { activeWind: { force: 10, direction }, showForces: true, lines: [],
            boat: { x: 0, y: 0, vx: 0, vy: 0, omega: 0, heading, length: 72, throttle: 0, rudder: 0 } };
        Boat.updatePhysics(state);
        return state.boat;
    }
    for (const [direction, heading] of [[0, 0], [90, Math.PI / 3], [225, -Math.PI / 4]]) {
        const calm = sail(0, direction, heading);
        assert.equal(Math.hypot(calm.vx, calm.vy, calm.omega), 0);
        const original = sail(1, direction, heading);
        assert.ok(Math.abs(Math.hypot(original.vx, original.vy) - 5 / Constants.MASS * Constants.DT) < 1e-12);
        assert.ok(Math.abs(original.omega) > 0);
        const amplified = sail(2.34567, direction, heading);
        assert.ok(Math.abs(amplified.vx - original.vx * 2.34567) < 1e-12);
        assert.ok(Math.abs(amplified.vy - original.vy * 2.34567) < 1e-12);
        assert.ok(Math.abs(amplified.omega - original.omega * 2.34567) < 1e-7);
    }
});

test('fractional wind factors survive scenario save/load, UI display and voyage snapshots', async () => {
    const { Constants } = load('src/core/Constants.ts');
    const { Voyage } = load('src/core/Voyage.ts', { './Constants': { Constants } });
    const scenario = { id: 'new_test', name: 'Windtest', harborId: 'official_7' };
    const gameState = { scenario, activeWind: { direction: 60, force: 10 },
        boat: { x: 200, y: 200, propDirection: 'rechts' }, harbor: { id: 'official_7' } };
    let saved;
    const ApiClient = { isLoggedIn: true, getMyScenarios: async () => [],
        saveScenario: async payload => { saved = payload; return { scenario: { id: 101 } }; } };
    const dependencies = Object.fromEntries(['./Input', '../editor/HarborEditor', '../data/harbors', './ScenarioRunner',
        '../editor/ScenarioEditorController', '../editor/GameBuilderController', './GameRunner', './GameProgress',
        './roles', './Camera', './HarborBounds', './Voyage', '../ui/VoyagePanel'].map(name => [name, {}]));
    Object.assign(dependencies, { './Constants': { Constants }, './GameState': { gameState }, './ApiClient': { ApiClient } });
    const elements = { windForceFactorSlider: {}, windForceFactorValue: {} };
    const { GameManager } = load('src/core/GameManager.ts', dependencies, {
        window: { _currentUser: { id: 2 } }, document: { getElementById: id => elements[id] ?? null },
        alert: message => assert.fail(message)
    });
    const manager = Object.assign(Object.create(GameManager.prototype), {
        officialScenarios: [], customScenarios: [], refreshAllScenarios: async () => {}
    });
    for (const factor of [0, 1.234567, 5]) {
        scenario.id = 'new_test';
        Constants.WIND_FORCE_FACTOR = factor;
        await manager.saveScenario(scenario, true);
        Constants.reset();
        assert.equal(Constants.WIND_FORCE_FACTOR, 1);
        manager.applyScenarioPhysics(saved.json_data.physics);
        manager.updateUI();
        assert.equal(Constants.WIND_FORCE_FACTOR, factor);
        assert.equal(Number(elements.windForceFactorSlider.value), factor);
        assert.equal(elements.windForceFactorValue.textContent, factor.toFixed(2).replace('.', ',') + '×');
        const voyage = new Voyage();
        voyage.begin(gameState);
        assert.equal(voyage.payload().physics.windForceFactor, factor);
    }
    Constants.reset();
    manager.applyScenarioPhysics({ mass: 5 }); // Older scenarios retain the original wind behavior.
    assert.equal(Constants.WIND_FORCE_FACTOR, 1);
});
