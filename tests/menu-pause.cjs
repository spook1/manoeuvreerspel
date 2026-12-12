const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

function load(file, dependencies, globals = {}) {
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

test('menu pause freezes deadlines and mooring hold time across repeated pauses', () => {
    let now = 1000;
    const { ScenarioRunner } = load('src/core/ScenarioRunner.ts', { './Constants': { Constants: {} } }, {
        window: {}, Date: { now: () => now }
    });
    const runner = new ScenarioRunner();
    runner.start({ scenario: { mooringSpots: [{ timeLimit: 60 }], coins: [{ timeLimit: 30 }] } });
    now = 5000;
    runner.spots[0].mooredAt = now;
    now = 6000;
    const remaining = runner.getCoinTimeRemaining(runner.coins[0]);
    runner.setPaused(true);
    now += 90000;
    runner.setPaused(true);
    runner.update({}, 16);
    assert.equal(runner.state, 'running');
    assert.equal(runner.getCoinTimeRemaining(runner.coins[0]), remaining);
    runner.setPaused(false);
    assert.equal(runner.getCoinTimeRemaining(runner.coins[0]), remaining);
    assert.equal(now - runner.spots[0].mooredAt, 1000);
    now += 2000;
    runner.setPaused(true);
    now += 20000;
    runner.setPaused(false);
    assert.equal(now - runner.spots[0].mooredAt, 3000);
    assert.ok(Math.abs(runner.getCoinTimeRemaining(runner.coins[0]) - (1 - 7 / 30)) < 1e-12);
    runner.reset();
    runner.start({ scenario: { mooringSpots: [], coins: [{ timeLimit: 30 }] } });
    assert.equal(runner.getCoinTimeRemaining(runner.coins[0]), 1);
});

test('opening a menu clears pending controls without changing the boat settings', () => {
    const { Constants } = load('src/core/Constants.ts', {});
    const { InputManager } = load('src/core/Input.ts', { './Constants': { Constants } }, {
        window: { addEventListener() {} }
    });
    const input = new InputManager();
    input.handleTouchDown('up');
    input.handleTouchDown('left');
    input.touchThrottleOverride = 0.8;
    input.touchRudderOverride = 40;
    input.clearPending();
    const boat = { throttle: 0.15, rudder: 0 };
    input.applyToBoat(boat);
    assert.equal(boat.throttle, 0.15);
    assert.equal(boat.rudder, 0);
    assert.equal(input.state.steerLeft, false);
    assert.equal(input.touchThrottleOverride, null);
    assert.equal(input.touchRudderOverride, null);
});
