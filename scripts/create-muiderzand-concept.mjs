import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

// Hand-traced from the user's 400 x 400 map. North is up.
// The supplied 200 m scale bar is about 108 image pixels. Dimensions are indicative.
const SCALE = 12;
const scale = point => ({ x: point[0] * SCALE, y: point[1] * SCALE });
const round = value => Math.round(value * 100) / 100;
const harbor = {
    id: 'muiderzand-kaartconcept', name: 'Muiderzand (kaartconcept)', version: 'concept-1',
    boatStart: { ...scale([102, 340]), heading: -Math.PI / 2 },
    bounds: { minX: -1680, minY: -720, maxX: 6480, maxY: 5520 },
    worldBounds: { minX: -1680, minY: -720, maxX: 6480, maxY: 5520 },
    wind: { direction: 0, force: 0 }, jetties: [], piles: [], shores: [], npcs: [],
    concept: {
        source: 'Door de gebruiker gedeelde plattegrond en luchtfoto van Muiderzand',
        indicative: true, northUp: true, approximateUnitsPerMeter: 6.48,
        note: 'Hoofdvorm en steigerindeling zijn een eerste interpretatie. Aantal steigers, ligplaatsen en maatvoering nog controleren. Niet gebruiken voor echte navigatie.'
    }
};

// Mainland, including the northern head, eastern quay and southern shoreline.
// Extend land to the world edges, so panning behind a quay does not reveal a sea.
const land = [[120,-60],[540,-60],[540,460],[405,460],[338,400],
    [310,374],[286,363],[266,349],[248,344],[238,350],[220,362],[200,365],
    [176,357],[158,355],[147,371],[129,359],[116,346],[113,333],[118,319],
    [162,327],[249,154],[250,136],[149,78],[130,112],[127,99],[120,48]];

// Native harbor data uses rectangular shores. Scan the traced polygon into narrow
// horizontal strips, retaining the existing renderer/editor/collision format.
for (let top = -60; top < 460; top += 1.5) {
    const middle = top + 0.75;
    const crossings = [];
    for (let i = 0; i < land.length; i++) {
        const [ax, ay] = land[i], [bx, by] = land[(i + 1) % land.length];
        if ((ay <= middle && by > middle) || (by <= middle && ay > middle)) {
            crossings.push(ax + (middle - ay) * (bx - ax) / (by - ay));
        }
    }
    crossings.sort((a, b) => a - b);
    for (let i = 0; i + 1 < crossings.length; i += 2) {
        harbor.shores.push({ id: `land-${harbor.shores.length}`, type: 'concrete',
            x: round(crossings[i] * SCALE), y: round(top * SCALE),
            w: round((crossings[i + 1] - crossings[i]) * SCALE), h: 1.5 * SCALE, angle: 0 });
    }
}

function segment(a, b, width, id, type = 'jetty') {
    const start = scale(a), end = scale(b);
    const length = Math.hypot(end.x - start.x, end.y - start.y);
    const item = { id, x: round((start.x + end.x - length) / 2),
        y: round((start.y + end.y - width * SCALE) / 2), w: round(length), h: width * SCALE,
        angle: round(Math.atan2(end.y - start.y, end.x - start.x) * 180 / Math.PI) };
    if (type === 'jetty') harbor.jetties.push(item);
    else harbor.shores.push({ ...item, type });
}

const breakwater = [[149,78],[130,115],[103,167],[79,221],[71,244],
    [63,291],[68,304],[81,317],[87,330],[87,343]];
for (let i = 1; i < breakwater.length; i++) {
    segment(breakwater[i - 1], breakwater[i], 4, `golfbreker-${i}`, 'rock');
}
segment([249,154], [162,327], 2.2, 'oostkade');
segment([149,78], [250,136], 2.2, 'noordkade');
segment([118,319], [162,327], 2.2, 'zuidkade');

// Ten piers follow the diagonal shoreline. Finger spacing is sized for the
// game's 72 x 24 hull: about 48 units between fingers, with 60-unit fingers.
const pierLabels = [];
for (let row = 0; row < 10; row++) {
    const y = 158 + row * 16.8;
    const east = [249 - 87 * (y - 154) / 173, y];
    const west = [east[0] - 90, east[1] - 44];
    const length = Math.hypot(east[0] - west[0], east[1] - west[1]);
    const dx = (east[0] - west[0]) / length, dy = (east[1] - west[1]) / length;
    const letter = String.fromCharCode(65 + row);
    segment(west, east, 1.8, `steiger-${letter}`);
    pierLabels.push({ letter, point: scale([west[0] - 5, west[1] - 3]) });
    for (let along = 8; along < length - 9; along += 4) {
        const root = [west[0] + dx * along, west[1] + dy * along];
        for (const side of [-1, 1]) {
            const tip = [root[0] - dy * side * 5, root[1] + dx * side * 5];
            const id = `vinger-${letter}-${along}-${side}`;
            segment(root, tip, 0.65, id);
            harbor.piles.push({ ...scale(tip), id: `paal-${id}`, type: 'pile' });
            harbor.piles.push({ ...scale([root[0] - dy * side, root[1] + dx * side]),
                id: `kikker-${id}`, type: 'cleat' });
        }
    }
}

const rect = (item, fill) => `<rect x="${item.x}" y="${item.y}" width="${item.w}" height="${item.h}" fill="${fill}" transform="rotate(${item.angle} ${item.x + item.w / 2} ${item.y + item.h / 2})"/>`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4800 5300" width="900" height="994" style="max-width:100%;height:auto;background:#102e3b" role="img" aria-labelledby="title description">
<title id="title">Muiderzand — eerste kaartconcept voor het manoeuvreerspel</title>
<desc id="description">Haven met schuine oostkade, tien conceptsteigers, westelijke golfbreker en zuidelijke haveningang. Noord is boven. Maatvoering en ligplaatsen zijn indicatief.</desc>
<defs><clipPath id="map"><rect width="4800" height="4800" rx="80"/></clipPath></defs>
<rect width="4800" height="5300" fill="#102e3b"/>
<g clip-path="url(#map)"><rect width="4800" height="4800" fill="#153f50"/>
<polygon points="${land.map(p => p.map(n => n * SCALE).join(',')).join(' ')}" fill="#62816b"/>
${harbor.shores.filter(s => s.type === 'rock').map(s => rect(s, '#9ba6a0')).join('\n')}
${harbor.jetties.map(j => rect(j, '#bda16b')).join('\n')}
${harbor.piles.filter(p => p.type === 'pile').map(p => `<circle cx="${p.x}" cy="${p.y}" r="7" fill="#d5c9a5"/>`).join('')}
${pierLabels.map(({letter,point}) => `<text x="${point.x}" y="${point.y}" fill="#c9eee4" font-family="system-ui" font-size="58" text-anchor="end">${letter}</text>`).join('')}
<g transform="translate(${harbor.boatStart.x},${harbor.boatStart.y}) rotate(-90)"><path d="M -36 -12 H 23 L 36 0 L 23 12 H -36 Z" fill="#f4cb69" stroke="#fff" stroke-width="3"/></g>
<g fill="#f4cb69" font-family="system-ui" font-size="70"><text x="210" y="4200">HAVENINGANG</text><text x="3550" y="1700">OOSTKADE</text><text x="130" y="2650" transform="rotate(-64 130 2650)">GOLFBREKER</text></g>
<g stroke="#f4cb69" stroke-width="12" fill="#f4cb69"><path d="M 4500 4460 V 4200 M 4500 4200 L 4450 4300 M 4500 4200 L 4550 4300"/></g><text x="4500" y="4140" text-anchor="middle" fill="#fff" font-family="system-ui" font-size="90">N</text>
<path d="M 220 4500 V 4550 H 1516 V 4500" fill="none" stroke="#fff" stroke-width="12"/><text x="220" y="4470" fill="#fff" font-family="system-ui" font-size="72">circa 200 m</text></g>
<text x="180" y="5010" fill="#f4cb69" font-family="system-ui" font-size="145">Muiderzand · kaartconcept</text>
<text x="180" y="5170" fill="#c5d9d7" font-family="system-ui" font-size="67">Gebaseerd op jouw plattegrond · steigers en maten nog controleren</text></svg>`;

const output = fileURLToPath(new URL('../public/harbors/', import.meta.url));
await mkdir(output, { recursive: true });
await writeFile(output + '/muiderzand-concept.json', JSON.stringify(harbor, null, 2) + '\n');
await writeFile(output + '/muiderzand-concept.svg', svg);
console.log(`Muiderzand concept: ${harbor.jetties.length} steigeronderdelen, ${harbor.piles.length} palen/kikkers, ${harbor.shores.length} oeverdelen.`);
