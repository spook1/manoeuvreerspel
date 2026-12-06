import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const sourcePath = process.argv[2];
if (!sourcePath) throw new Error('Gebruik: node scripts/export-standard-content.mjs <catalogus.json>');
const source = JSON.parse(await readFile(sourcePath, 'utf8'));
const harbors = source.harbors.filter(harbor => harbor.is_official).map(harbor => {
    const data = structuredClone(harbor.json_data);
    delete data.id;
    delete data.db_id;
    delete data.is_official;
    return { key: `harbor-${harbor.id}`, data };
});
const scenarios = source.scenarios.filter(scenario => scenario.is_official).map(scenario => ({
    key: `scenario-${scenario.id}`, harbor: `harbor-${scenario.harbor_id}`,
    name: scenario.name, description: scenario.description,
    points: scenario.points, time_limit: scenario.time_limit, data: scenario.json_data
}));
const games = source.games.filter(game => game.is_official).map(game => ({
    key: `game-${game.id}`, name: game.name, description: game.description,
    end_message: game.end_message ?? null,
    start_points: game.start_points, target_points: game.target_points,
    scenarios: game.scenarios.map(scenario => `scenario-${scenario.id}`)
}));
const harborKeys = new Set(harbors.map(harbor => harbor.key));
const scenarioKeys = new Set(scenarios.map(scenario => scenario.key));
for (const scenario of scenarios) {
    if (!harborKeys.has(scenario.harbor)) throw new Error(`Haven ontbreekt voor ${scenario.name}`);
}
for (const game of games) {
    if (!game.scenarios.length || game.scenarios.some(key => !scenarioKeys.has(key))) {
        throw new Error(`Scenario ontbreekt voor ${game.name}`);
    }
}
const destination = resolve('backend/database/data/standard-content.json');
await mkdir(dirname(destination), { recursive: true });
await writeFile(destination, JSON.stringify({ version: 1, harbors, scenarios, games }, null, 2) + '\n');
console.log(`Basisset opgeslagen: ${harbors.length} havens, ${scenarios.length} opdrachten, ${games.length} games.`);
