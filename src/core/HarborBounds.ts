import { HarborBounds, HarborData, HarborNPC, ScenarioData } from '../data/harbors';

export const DEFAULT_HARBOR_BOUNDS: HarborBounds = { minX: 0, minY: 0, maxX: 1200, maxY: 800 };

const AUTO_EXPAND_MARGIN = 240;
const MIN_HARBOR_WIDTH = 1200;
const MIN_HARBOR_HEIGHT = 800;

type MutableBounds = HarborBounds | null;

function finiteNumber(value: unknown): value is number {
    return typeof value === 'number' && Number.isFinite(value);
}

function normalizeBounds(bounds: Partial<HarborBounds> | undefined): HarborBounds {
    if (
        bounds &&
        finiteNumber(bounds.minX) &&
        finiteNumber(bounds.minY) &&
        finiteNumber(bounds.maxX) &&
        finiteNumber(bounds.maxY) &&
        bounds.maxX > bounds.minX &&
        bounds.maxY > bounds.minY
    ) {
        return {
            minX: bounds.minX,
            minY: bounds.minY,
            maxX: bounds.maxX,
            maxY: bounds.maxY
        };
    }
    return { ...DEFAULT_HARBOR_BOUNDS };
}

function includePoint(bounds: MutableBounds, x: unknown, y: unknown): HarborBounds | null {
    if (!finiteNumber(x) || !finiteNumber(y)) return bounds;
    if (!bounds) return { minX: x, minY: y, maxX: x, maxY: y };
    bounds.minX = Math.min(bounds.minX, x);
    bounds.minY = Math.min(bounds.minY, y);
    bounds.maxX = Math.max(bounds.maxX, x);
    bounds.maxY = Math.max(bounds.maxY, y);
    return bounds;
}

function includeRect(bounds: MutableBounds, x: unknown, y: unknown, w: unknown, h: unknown): HarborBounds | null {
    if (!finiteNumber(x) || !finiteNumber(y)) return bounds;
    const width = finiteNumber(w) ? w : 0;
    const height = finiteNumber(h) ? h : 0;
    bounds = includePoint(bounds, x, y);
    return includePoint(bounds, x + width, y + height);
}

function includeRotatedRect(
    bounds: MutableBounds,
    x: unknown,
    y: unknown,
    w: unknown,
    h: unknown,
    angleDeg: unknown
): HarborBounds | null {
    if (!finiteNumber(x) || !finiteNumber(y)) return bounds;
    const width = finiteNumber(w) ? w : 0;
    const height = finiteNumber(h) ? h : 0;
    const angle = finiteNumber(angleDeg) ? angleDeg : 0;
    if (angle === 0) return includeRect(bounds, x, y, width, height);

    const cx = x + width / 2;
    const cy = y + height / 2;
    const rad = angle * Math.PI / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const corners = [
        { x: -width / 2, y: -height / 2 },
        { x: width / 2, y: -height / 2 },
        { x: width / 2, y: height / 2 },
        { x: -width / 2, y: height / 2 }
    ];

    for (const corner of corners) {
        bounds = includePoint(
            bounds,
            cx + corner.x * cos - corner.y * sin,
            cy + corner.x * sin + corner.y * cos
        );
    }
    return bounds;
}

function includeNpc(bounds: MutableBounds, npc: HarborNPC): HarborBounds | null {
    const scale = finiteNumber(npc.scale) ? npc.scale : 1;
    const radius = 50 * scale;
    bounds = includePoint(bounds, npc.x - radius, npc.y - radius);
    return includePoint(bounds, npc.x + radius, npc.y + radius);
}

function padBounds(bounds: HarborBounds, padding: number): HarborBounds {
    return {
        minX: bounds.minX - padding,
        minY: bounds.minY - padding,
        maxX: bounds.maxX + padding,
        maxY: bounds.maxY + padding
    };
}

function enforceMinimumSize(bounds: HarborBounds): HarborBounds {
    const width = bounds.maxX - bounds.minX;
    const height = bounds.maxY - bounds.minY;
    const extraW = Math.max(0, MIN_HARBOR_WIDTH - width) / 2;
    const extraH = Math.max(0, MIN_HARBOR_HEIGHT - height) / 2;
    return {
        minX: Math.floor(bounds.minX - extraW),
        minY: Math.floor(bounds.minY - extraH),
        maxX: Math.ceil(bounds.maxX + extraW),
        maxY: Math.ceil(bounds.maxY + extraH)
    };
}

function unionBounds(a: HarborBounds, b: HarborBounds): HarborBounds {
    return {
        minX: Math.min(a.minX, b.minX),
        minY: Math.min(a.minY, b.minY),
        maxX: Math.max(a.maxX, b.maxX),
        maxY: Math.max(a.maxY, b.maxY)
    };
}

export function getHarborBounds(harbor: Pick<HarborData, 'bounds'> | null | undefined): HarborBounds {
    return normalizeBounds(harbor?.bounds);
}

export function calculateHarborContentBounds(
    harbor: HarborData,
    scenario?: ScenarioData | null,
    padding: number = AUTO_EXPAND_MARGIN
): HarborBounds {
    let bounds: MutableBounds = null;

    bounds = includePoint(bounds, harbor.boatStart?.x, harbor.boatStart?.y);
    harbor.jetties?.forEach(j => {
        bounds = includeRotatedRect(bounds, j.x, j.y, j.w, j.h, j.angle);
    });
    harbor.shores?.forEach(s => {
        bounds = includeRotatedRect(bounds, s.x, s.y, s.w, s.h, s.angle);
    });
    harbor.piles?.forEach(p => {
        bounds = includePoint(bounds, p.x, p.y);
    });
    harbor.npcs?.forEach(n => {
        bounds = includeNpc(bounds, n);
    });
    harbor.mooringSpots?.forEach(s => {
        bounds = includeRotatedRect(bounds, s.x, s.y, s.width, s.height ?? 40, s.angle);
    });
    harbor.coins?.forEach(c => {
        bounds = includePoint(bounds, c.x, c.y);
    });

    if (scenario) {
        bounds = includePoint(bounds, scenario.boatStart?.x, scenario.boatStart?.y);
        scenario.mooringSpots?.forEach(s => {
            bounds = includeRotatedRect(bounds, s.x, s.y, s.width, s.height ?? 40, s.angle);
        });
        scenario.coins?.forEach(c => {
            bounds = includePoint(bounds, c.x, c.y);
        });
    }

    const base = bounds ? padBounds(bounds, padding) : { ...DEFAULT_HARBOR_BOUNDS };
    return enforceMinimumSize(base);
}

export function expandHarborBoundsToContent(harbor: HarborData, scenario?: ScenarioData | null): HarborBounds {
    const current = getHarborBounds(harbor);
    const content = calculateHarborContentBounds(harbor, scenario);
    harbor.bounds = unionBounds(current, content);
    return harbor.bounds;
}

export function normalizeHarborBounds(harbor: HarborData): HarborBounds {
    harbor.bounds = expandHarborBoundsToContent(harbor);
    return harbor.bounds;
}
