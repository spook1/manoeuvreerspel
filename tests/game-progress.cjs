const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

function fixture() {
    const storage = new Map();
    const window = { _currentUser: null, matchMedia: () => ({ matches: false }), location: {} };
    const localStorage = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) };
    const document = { getElementById: () => null };
    function load(file, dependencies = {}) {
        const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
            compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }
        }).outputText;
        const module = { exports: {} };
        new Function('require', 'module', 'exports', 'window', 'localStorage', 'document', 'navigator', 'alert', code)(
            name => { assert.ok(name in dependencies, `unexpected dependency ${name}`); return dependencies[name]; },
            module, module.exports, window, localStorage, document, { maxTouchPoints: 0 }, () => {}
        );
        return module.exports;
    }
    const { GameProgress } = load('src/core/GameProgress.ts');
    return { storage, window, GameProgress, load };
}

const game = { id: 1, name: 'Tutorial', start_points: 100, end_message: 'Je bent klaar met deze tutorial.', scenarios: [
    { id: 3, name: 'Vooruit varen', harbor_id: 1, json_data: {} },
    { id: 4, name: 'Sturen', harbor_id: 1, json_data: {} }
] };

test('only the owner or an administrator can edit original content', () => {
    const { load } = fixture();
    const { canEditOwnedContent } = load('src/core/roles.ts');
    assert.equal(canEditOwnedContent({ id: 2, role: 'gamemaster' }, 2), true);
    assert.equal(canEditOwnedContent({ id: '2', role: 'pro' }, 2), true);
    assert.equal(canEditOwnedContent({ id: 90000, role: 'pro' }, 2), false);
    assert.equal(canEditOwnedContent({ id: 3, role: 'gamemaster' }, 2), false);
    assert.equal(canEditOwnedContent({ id: 3, role: 'super_admin' }, 2), true);
    assert.equal(canEditOwnedContent({ id: 90000, role: 'pro' }, undefined), false);
    assert.equal(canEditOwnedContent(null, undefined), false);
});

test('completed lessons advance the checkpoint and remain available for replay after reload', () => {
    const { GameProgress, load } = fixture();
    assert.equal(GameProgress.lastGameId, null);
    GameProgress.save(game, 0, 100);
    GameProgress.save(game, 1, 120, 0);
    const reloaded = load('src/core/GameProgress.ts').GameProgress;
    assert.equal(reloaded.lastGameId, 1);
    assert.equal(reloaded.forGame(game).index, 1);
    assert.equal(reloaded.forGame(game).score, 120);
    assert.deepEqual(reloaded.completedLevels(), [{ gameId: 1, index: 0, name: 'Vooruit varen' }]);
    const edited = { ...game, scenarios: [...game.scenarios].reverse() };
    assert.equal(reloaded.forGame(edited).index, 0);
});

test('guest and account progress stay separate and registration adopts guest progress once', () => {
    const { GameProgress, window } = fixture();
    GameProgress.save(game, 1, 120, 0);
    window._currentUser = { id: 42 };
    assert.equal(GameProgress.lastGameId, null);
    GameProgress.adoptGuestProgress(42);
    assert.equal(GameProgress.forGame(game).index, 1);
    GameProgress.save(game, 2, 150, 1);
    GameProgress.adoptGuestProgress(42);
    assert.equal(GameProgress.forGame(game).index, 2);
    window._currentUser = { id: 43 };
    assert.equal(GameProgress.lastGameId, null);
    window._currentUser = null;
    assert.equal(GameProgress.forGame(game).index, 1);
});

test('invalid browser progress falls back to the first lesson', () => {
    const { GameProgress, storage } = fixture();
    storage.set('manoeuvreerspel.progress.v1.guest', '{broken');
    assert.equal(GameProgress.forGame(game).index, 0);
    storage.set('manoeuvreerspel.progress.v1.guest', JSON.stringify({ lastGameId: 1, games: { 1: { levels: [null] } } }));
    assert.equal(GameProgress.forGame(game).score, 100);
});

test('normal game entry waits for content, resumes the next lesson and isolates replay scores', async () => {
    const { GameProgress, load, window } = fixture();
    const gameState = { score: 0 };
    const scenarioRunner = { coins: [], spots: [], reset() { this.coins = []; this.spots = []; }, start() {} };
    let result;
    let contentReady;
    let requests = 0;
    let shownScenario;
    const manager = {
        ready: new Promise(resolve => { contentReady = resolve; }),
        populateHarborSelector: async () => {},
        harborIdForDatabaseId: () => 'official_1',
        startScenario: scenario => { shownScenario = scenario; },
        startGameMode() {}, startPracticeMode() {}
    };
    const { GameRunner } = load('src/core/GameRunner.ts', {
        './ApiClient': { ApiClient: { getGame: async () => { requests++; return game; }, isLoggedIn: false } },
        './GameState': { gameState }, './ScenarioRunner': { scenarioRunner },
        './Camera': { camera: { waitForThrottleThenFollow() {} } },
        '../ui/VoyagePanel': { showVoyagePanel: options => { result = options; } },
        './GameProgress': { GameProgress }
    });
    GameRunner.showTransitionScreen = () => {};
    GameProgress.save(game, 1, 120, 0);
    const starting = GameRunner.start(1, manager);
    assert.equal(requests, 0);
    contentReady();
    assert.equal(await starting, true);
    assert.equal(shownScenario.id, '4');
    assert.equal(gameState.score, 120);
    await GameRunner.start(1, manager, 0);
    assert.equal(shownScenario.id, '3');
    gameState.score = 999;
    GameRunner.onScenarioComplete();
    assert.equal(GameProgress.forGame(game).score, 120);
    assert.equal(GameProgress.forGame(game).index, 1);
    result.onContinue();
    await GameRunner.start(1, manager);
    gameState.score = 145;
    GameRunner.onScenarioComplete();
    assert.equal(GameProgress.forGame(game).index, 2);
    assert.equal(GameProgress.forGame(game).score, 145);
    assert.equal(result.title, 'Tutorial afgerond');
    assert.match(result.explanation, /Je bent klaar met deze tutorial/);
    assert.match(result.explanation, /145 punten/);
    result.onContinue();
    assert.equal(window.location.href, 'login.html?mode=register&return=games');
});

test('route strokes keep a visible screen width and distinguish shared routes with dashes', () => {
    const { load } = fixture();
    const { strokeRoute } = load('src/ui/VoyagePanel.ts', {
        './voyage.css': {}, '../core/Voyage': {}, '../core/GameState': {},
        '../core/ApiClient': {}, '../core/Input': {}, '../core/ScenarioRunner': {}
    });
    for (const zoom of [0.1, 1, 3]) {
        const widths = [];
        let dashes;
        const ctx = { save() {}, restore() {}, getTransform: () => ({ a: zoom, b: 0 }),
            setLineDash(value) { dashes = value; }, beginPath() {}, moveTo() {}, lineTo() {},
            stroke() { widths.push(this.lineWidth * zoom); } };
        strokeRoute(ctx, [{ x: 0, y: 0, t: 0 }, { x: 20, y: 20, t: 1 }]);
        assert.deepEqual(widths, [6, 3]);
        assert.deepEqual(dashes, []);
        strokeRoute(ctx, [{ x: 0, y: 0, t: 0 }], '#ffd34d', true);
        assert.deepEqual(dashes.map(value => value * zoom), [8, 6]);
    }
});
