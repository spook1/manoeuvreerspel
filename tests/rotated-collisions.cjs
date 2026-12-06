const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

function load(file, dependencies = {}) {
    const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }
    }).outputText;
    const module = { exports: {} };
    new Function('require', 'module', 'exports', code)(name => {
        assert.ok(name in dependencies, `unexpected dependency: ${name}`);
        return dependencies[name];
    }, module, module.exports);
    return module.exports;
}
const { Constants } = load('src/core/Constants.ts');
const { World } = load('src/sim/World.ts', {
    '../core/Constants': { Constants }, '../ui/DrawNPC': { NPC_SPECS: {} }
});
const boat = changes => ({ x: 150, y: -14, heading: 0, vx: 0, vy: 10, omega: 0,
    length: 72, width: 24, throttle: 0, rudder: 0, propDirection: 'rechts', ...changes });
const state = harbor => ({ harbor: { jetties: [], shores: [], piles: [], npcs: [], ...harbor },
    gameMode: 'practice', showForces: false, debugVectors: [], score: 100 });
function rotate(x, y, angle) {
    return { x: x * Math.cos(angle) - y * Math.sin(angle), y: x * Math.sin(angle) + y * Math.cos(angle) };
}

for (const kind of ['jetties', 'shores']) {
    test(`${kind} use their rendered rotation for contact position, normal and impulse`, () => {
        const wall = { id: 'wall', x: 0, y: 0, w: 300, h: 20, angle: 0, type: 'rock' };
        const reference = boat();
        World.checkCollisions(reference, state({ [kind]: [wall] }));
        assert.ok(reference.vy < 10, 'the reference wall must stop inward movement');
        for (const degrees of [26, 90, 116.7, -47, 180]) {
            const angle = degrees * Math.PI / 180;
            const position = rotate(0, -24, angle);
            const velocity = rotate(0, 10, angle);
            const rotated = boat({ x: 150 + position.x, y: 10 + position.y, heading: angle, vx: velocity.x, vy: velocity.y });
            World.checkCollisions(rotated, state({ [kind]: [{ ...wall, angle: degrees }] }));
            const expectedPosition = rotate(reference.x - 150, reference.y - 10, angle);
            const expectedVelocity = rotate(reference.vx, reference.vy, angle);
            assert.ok(Math.abs(rotated.x - 150 - expectedPosition.x) < 1e-7, `position x at ${degrees}°`);
            assert.ok(Math.abs(rotated.y - 10 - expectedPosition.y) < 1e-7, `position y at ${degrees}°`);
            assert.ok(Math.abs(rotated.vx - expectedVelocity.x) < 1e-7, `velocity x at ${degrees}°`);
            assert.ok(Math.abs(rotated.vy - expectedVelocity.y) < 1e-7, `velocity y at ${degrees}°`);
            assert.ok(Math.abs(rotated.omega - reference.omega) < 1e-7, `rotation at ${degrees}°`);
        }
    });
}

test('Muiderzand entrance water remains clear below the southernmost visible pier', () => {
    const harbor = JSON.parse(fs.readFileSync('public/harbors/muiderzand-concept.json', 'utf8'));
    for (let y = 315 * 12; y >= 285 * 12; y -= 3) {
        const passing = boat({ x: 102 * 12, y, heading: -Math.PI / 2, vx: 0, vy: -20 });
        const before = { ...passing };
        World.checkCollisions(passing, state(harbor));
        assert.deepEqual(passing, before, `unexpected collision in visible entrance water at y=${y / 12}`);
    }
});
