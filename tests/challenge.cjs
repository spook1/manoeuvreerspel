const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const Module = require('node:module');

const source = fs.readFileSync('src/challenge/Attempt.ts', 'utf8');
const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }
}).outputText;
const compiledModule = new Module('challenge');
compiledModule._compile(compiled, 'challenge.cjs');
const { Attempt, insideBerth } = compiledModule.exports;
const boat = (changes = {}) => ({
    x: 450, y: 358, heading: 0, vx: 0, vy: 0, length: 72, width: 24,
    ...changes
});
function enter(attempt, changes = {}) {
    attempt.update(boat({ x: 526, vx: -1, ...changes }), 1 / 60);
    attempt.update(boat({ x: 524, vx: -1, ...changes }), 1 / 60);
}
function settle(attempt, changes = {}) {
    for (let i = 0; i < 181; i++) attempt.update(boat(changes), 1 / 60, 3);
}

test('requires a backwards entrance and three slow seconds with the entire hull in the berth', () => {
    const attempt = new Attempt({ x: 620, y: 392 });
    enter(attempt);
    settle(attempt);
    assert.equal(attempt.success, true);
    assert.equal(attempt.finished, true);
    assert.ok(attempt.track.length > 1);
});
test('a forward entrance, excessive speed, wrong heading or partial hull cannot finish', () => {
    for (const invalid of [{ vx: 3 }, { heading: Math.PI / 2 }, { x: 570 }]) {
        const attempt = new Attempt({ x: 620, y: 392 });
        enter(attempt);
        settle(attempt, invalid);
        assert.equal(attempt.success, false);
    }
    const forward = new Attempt({ x: 620, y: 392 });
    enter(forward, { vx: 1 });
    settle(forward);
    assert.equal(forward.success, false);
    assert.equal(insideBerth(boat({ x: 570 })), false);
});
test('a moored boat close to the quay counts, while open water and overlapping the quay do not', () => {
    for (const y of [355, 358, 370]) {
        assert.equal(insideBerth(boat({ y })), true);
        const attempt = new Attempt({ x: 620, y: 392 }, 3);
        enter(attempt);
        settle(attempt, { y });
        assert.equal(attempt.success, true);
    }
    assert.equal(insideBerth(boat({ y: 392 })), false);
    assert.equal(insideBerth(boat({ y: 346 })), false);
});
test('a new attempt has a fresh clock, track, entrance and hold state', () => {
    const first = new Attempt({ x: 620, y: 392 });
    enter(first);
    settle(first);
    const second = new Attempt({ x: 620, y: 392 });
    assert.equal(second.elapsed, 0);
    assert.equal(second.held, 0);
    assert.equal(second.enteredBackwards, false);
    assert.equal(second.track.length, 1);
});
test('leaving the berth restarts the required hold and timeout ends a failed attempt', () => {
    const attempt = new Attempt({ x: 620, y: 392 });
    enter(attempt);
    attempt.update(boat(), 1, 3);
    attempt.update(boat({ y: 440 }), 1 / 60);
    assert.equal(attempt.held, 0);
    for (let i = 0; i < 180 * 60; i++) attempt.update(boat({ x: 620 }), 1 / 60);
    assert.equal(attempt.finished, true);
    assert.equal(attempt.success, false);
});
test('level 1 requires reverse travel past the line and does not require stopping', () => {
    const attempt = new Attempt({ x: 620, y: 392 }, 1);
    attempt.update(boat({ x: 500, vx: 4 }), 1 / 60);
    assert.equal(attempt.success, false);
    attempt.update(boat({ x: 500, vx: -4 }), 1 / 60);
    assert.equal(attempt.success, true);
});
test('level 2 requires three seconds below 0.5 knots on open water', () => {
    const attempt = new Attempt({ x: 620, y: 392 }, 2);
    for (let i = 0; i < 240; i++) attempt.update(boat({ x: 560, vx: 0.5 * 3.43 }), 1 / 60);
    assert.equal(attempt.success, false);
    for (let i = 0; i < 181; i++) attempt.update(boat({ x: 560 }), 1 / 60);
    assert.equal(attempt.success, true);
});
test('level 3 requires three mooring lines before the hold can complete', () => {
    const attempt = new Attempt({ x: 620, y: 392 }, 3);
    enter(attempt);
    for (let i = 0; i < 240; i++) attempt.update(boat(), 1 / 60, 2);
    assert.equal(attempt.success, false);
    settle(attempt);
    assert.equal(attempt.success, true);
});
