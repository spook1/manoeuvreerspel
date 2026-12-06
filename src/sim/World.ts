import { GameState } from '../core/GameState';
import { Constants } from '../core/Constants';
import { BoatState } from '../types';
import { NPC_SPECS } from '../ui/DrawNPC';
import type { HarborJetty } from '../data/harbors';

export class World {
    private static lastCollisionTime: Record<string, number> = {};

    private static applyPenalty(gameState: GameState, objectId: string | number | undefined, objectType: string, vRelSpeed: number, isFender: boolean) {
        if (!objectId || gameState.gameMode !== 'game') return;
        const key = objectId.toString();
        const typeKey = `type:${objectType}`;

        const now = Date.now();
        if (this.lastCollisionTime[key] && now - this.lastCollisionTime[key] < 1000) {
            return;
        }

        const pen = gameState.scenario?.objectPenalties?.[key]
            ?? gameState.scenario?.objectPenalties?.[typeKey]
            ?? {
            speedThresholdSoft: 1,
            speedThresholdHard: 2,
            hullPenaltySoft: 2,
            hullPenaltyHard: 40,
            fenderPenaltySoft: 1,
            fenderPenaltyHard: 3
        };

        const vKnot = Math.abs(vRelSpeed) / Constants.PX_PER_KNOT;
        const tSoft = pen.speedThresholdSoft ?? 1;
        const tHard = pen.speedThresholdHard ?? pen.maxSpeedKnots ?? 2;

        let penalty = 0;
        let typeStr = "";

        if (vKnot >= tHard) {
            penalty = isFender ? (pen.fenderPenaltyHard ?? 3) : (pen.hullPenaltyHard ?? 40);
            typeStr = "Harde botsing";
        } else if (vKnot >= tSoft) {
            penalty = isFender ? (pen.fenderPenaltySoft ?? 1) : (pen.hullPenaltySoft ?? 2);
            typeStr = "Zachte botsing";
        }

        if (penalty > 0) {
            this.lastCollisionTime[key] = now;
            const contactStr = isFender ? 'Fender' : 'Romp';
            gameState.score -= penalty;
            console.log(`[Penalty] ${typeStr} ${contactStr} met ${objectId} (${vKnot.toFixed(1)} kn) -> -${penalty} pt. Score: ${gameState.score}`);

            const status = document.getElementById('status');
            const box = document.getElementById('status-message-box');
            if (status && box) {
                status.textContent = `${typeStr} ${contactStr}! -${penalty}pt`;
                status.style.color = '#ef4444';
                box.style.display = 'block';
                setTimeout(() => box.style.display = 'none', 2000);
            }
        }
    }

    private static getFenderLocalY(boat: BoatState, fx: number): number {
        const halfWidth = boat.width / 2;
        const sternHalfWidth = halfWidth * 0.55;
        if (fx > boat.length / 4) {
            const t = (fx - boat.length / 4) / (boat.length / 4);
            return halfWidth * (1 - t * 0.6);
        }
        if (fx < -boat.length / 4) return sternHalfWidth + 1;
        return halfWidth;
    }

    private static resolveCircleContact(
        boat: BoatState,
        gameState: GameState,
        objectId: string | number | undefined,
        objectType: string,
        circleX: number,
        circleY: number,
        radius: number,
        contactLocalX: number,
        contactLocalY: number,
        isFender: boolean,
        mass: number,
        inertia: number
    ) {
        const cosH = Math.cos(boat.heading);
        const sinH = Math.sin(boat.heading);
        const wx = boat.x + contactLocalX * cosH - contactLocalY * sinH;
        const wy = boat.y + contactLocalX * sinH + contactLocalY * cosH;
        const dx = wx - circleX;
        const dy = wy - circleY;
        const dist = Math.hypot(dx, dy);
        if (dist <= 0.001 || dist >= radius) return;

        const penetration = radius - dist;
        const nx = dx / dist;
        const ny = dy / dist;
        const contactWorldX = wx - boat.x;
        const contactWorldY = wy - boat.y;
        const vContactX = boat.vx - boat.omega * contactWorldY;
        const vContactY = boat.vy + boat.omega * contactWorldX;
        const vRel = vContactX * nx + vContactY * ny;

        if (vRel < 0) {
            this.applyPenalty(gameState, objectId, objectType, vRel, isFender);
            const rCrossN = contactWorldX * ny - contactWorldY * nx;
            const effectiveMass = 1 / (1 / mass + (rCrossN * rCrossN) / inertia);
            const impulseMag = -vRel * effectiveMass;
            boat.vx += impulseMag * nx / mass;
            boat.vy += impulseMag * ny / mass;
            boat.omega += (rCrossN * impulseMag) / inertia;
        }

        boat.x += nx * penetration * 0.08;
        boat.y += ny * penetration * 0.08;
    }

    private static resolveRectangleContact(
        boat: BoatState,
        gameState: GameState,
        rectangle: HarborJetty,
        objectType: 'jetty' | 'shore',
        cosH: number,
        sinH: number,
        hullPoints: { x: number; y: number }[]
    ) {
        // Use the same centre and rotation as the renderer. Contact detection is
        // calculated in the rectangle's frame; the response remains in world space.
        const angle = (rectangle.angle ?? 0) * Math.PI / 180;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const halfWidth = rectangle.w / 2;
        const halfHeight = rectangle.h / 2;
        const dx = boat.x - rectangle.x - halfWidth;
        const dy = boat.y - rectangle.y - halfHeight;
        const boatX = dx * cos + dy * sin;
        const boatY = -dx * sin + dy * cos;
        const radius = Math.hypot(boat.length / 2, boat.width / 2) + Constants.FENDER_RADIUS;
        if (Math.abs(boatX) > halfWidth + radius || Math.abs(boatY) > halfHeight + radius) return;

        const relativeCos = cosH * cos + sinH * sin;
        const relativeSin = sinH * cos - cosH * sin;
        let hit = false;
        let isFender = false;
        let overlapX = 0;
        let overlapY = 0;
        let contactX = 0;
        let contactY = 0;

        for (const point of hullPoints) {
            const x = boatX + point.x * relativeCos - point.y * relativeSin;
            const y = boatY + point.x * relativeSin + point.y * relativeCos;
            if (x > -halfWidth && x < halfWidth && y > -halfHeight && y < halfHeight) {
                hit = true;
                contactX = point.x;
                contactY = point.y;
                const left = x + halfWidth;
                const right = halfWidth - x;
                const top = y + halfHeight;
                const bottom = halfHeight - y;
                const depth = Math.min(left, right, top, bottom);
                if (depth === left) overlapX = -left;
                else if (depth === right) overlapX = right;
                else if (depth === top) overlapY = -top;
                else overlapY = bottom;
                break;
            }
        }

        for (const side of [-1, 1]) {
            for (const fx of Constants.FENDER_POSITIONS) {
                const fy = side * this.getFenderLocalY(boat, fx);
                const x = boatX + fx * relativeCos - fy * relativeSin;
                const y = boatY + fx * relativeSin + fy * relativeCos;
                const closestX = Math.max(-halfWidth, Math.min(x, halfWidth));
                const closestY = Math.max(-halfHeight, Math.min(y, halfHeight));
                const deltaX = x - closestX;
                const deltaY = y - closestY;
                const distance = Math.hypot(deltaX, deltaY);
                if (distance >= Constants.FENDER_RADIUS) continue;
                const depth = Constants.FENDER_RADIUS - distance;
                if (!hit || depth > Math.hypot(overlapX, overlapY)) {
                    hit = true;
                    isFender = true;
                    overlapX = distance > 0.001 ? deltaX / distance * depth : depth;
                    overlapY = distance > 0.001 ? deltaY / distance * depth : 0;
                    contactX = fx;
                    contactY = fy;
                }
            }
        }

        const depth = Math.hypot(overlapX, overlapY);
        if (!hit || depth <= 1e-4) return;
        const worldOverlapX = overlapX * cos - overlapY * sin;
        const worldOverlapY = overlapX * sin + overlapY * cos;
        const nx = worldOverlapX / depth;
        const ny = worldOverlapY / depth;
        const contactWorldX = contactX * cosH - contactY * sinH;
        const contactWorldY = contactX * sinH + contactY * cosH;
        const velocityX = boat.vx - boat.omega * contactWorldY;
        const velocityY = boat.vy + boat.omega * contactWorldX;
        const relativeVelocity = velocityX * nx + velocityY * ny;
        if (relativeVelocity >= 0) return;

        this.applyPenalty(gameState, rectangle.id, objectType, relativeVelocity, isFender);
        const crossNormal = contactWorldX * ny - contactWorldY * nx;
        const effectiveMass = 1 / (1 / Constants.MASS + crossNormal * crossNormal / Constants.INERTIA);
        const impulse = -relativeVelocity * effectiveMass;
        boat.vx += impulse * nx / Constants.MASS;
        boat.vy += impulse * ny / Constants.MASS;
        boat.omega += crossNormal * impulse / Constants.INERTIA;
        boat.x += worldOverlapX * 0.02;
        boat.y += worldOverlapY * 0.02;

        if (objectType === 'jetty') {
            const inwardVelocity = boat.vx * nx + boat.vy * ny;
            if (inwardVelocity < 0) {
                boat.vx -= 0.1 * inwardVelocity * nx;
                boat.vy -= 0.1 * inwardVelocity * ny;
            }
            if (gameState.showForces) {
                gameState.debugVectors.push({
                    x: boat.x + contactWorldX, y: boat.y + contactWorldY,
                    vx: impulse * nx, vy: impulse * ny, color: '#ef4444'
                });
            }
        }
    }

    static checkCollisions(boat: BoatState, gameState: GameState): void {
        const cosH = Math.cos(boat.heading);
        const sinH = Math.sin(boat.heading);
        const L = boat.length / 2;
        const W = boat.width / 2;
        const mass = Constants.MASS;
        const inertia = Constants.INERTIA;

        // Check hull points and fenders against the rendered, rotated rectangles.
        // Hull axial points (Bow, Stern, Beam)
        const corners = [
            { x: L, y: 0 }, { x: -L, y: 0 }, { x: 0, y: W }, { x: 0, y: -W }
        ];

        for (const jetty of gameState.harbor.jetties) {
            this.resolveRectangleContact(boat, gameState, jetty, 'jetty', cosH, sinH, corners);
        }
        for (const shore of gameState.harbor.shores ?? []) {
            this.resolveRectangleContact(boat, gameState, shore, 'shore', cosH, sinH, corners);
        }

        // 4. NPC COLLISION (circle-based — radius proportional to scale)
        for (const pile of gameState.harbor.piles || []) {
            const pileRadius = pile.type === 'cleat' ? 4 : (Constants.PILE_RADIUS ?? 5);
            const broad = L + W + pileRadius + Constants.FENDER_RADIUS;
            if (Math.hypot(boat.x - pile.x, boat.y - pile.y) > broad) continue;

            for (const c of corners) {
                this.resolveCircleContact(boat, gameState, pile.id, 'pile', pile.x, pile.y, pileRadius, c.x, c.y, false, mass, inertia);
            }

            for (const side of [-1, 1]) {
                for (const fx of Constants.FENDER_POSITIONS) {
                    const fy = side * this.getFenderLocalY(boat, fx);
                    this.resolveCircleContact(boat, gameState, pile.id, 'pile', pile.x, pile.y, pileRadius + Constants.FENDER_RADIUS, fx, fy, true, mass, inertia);
                }
            }
        }

        if (gameState.harbor.npcs) {
            for (const npc of gameState.harbor.npcs) {
                const scale = npc.scale ?? 1;
                const spec = NPC_SPECS[npc.type] ?? NPC_SPECS.motorboat;
                const npcRadius = spec.W * 0.85 * scale;
                const npcL = spec.L * scale; // half-length for broad phase
                const npcHeading = (npc.heading ?? 0) * Math.PI / 180;
                const nCos = Math.cos(npcHeading);
                const nSin = Math.sin(npcHeading);

                if (Math.hypot(boat.x - npc.x, boat.y - npc.y) > L + npcL + npcRadius) continue;

                // Check fenders against NPC circle
                for (const side of [-1, 1]) {
                    for (const fx of Constants.FENDER_POSITIONS) {
                        const fy = side * this.getFenderLocalY(boat, fx);
                        const wx = boat.x + fx * cosH - fy * sinH;
                        const wy = boat.y + fx * sinH + fy * cosH;
                        const dist = Math.hypot(wx - npc.x, wy - npc.y);
                        if (dist < Constants.FENDER_RADIUS + npcRadius && dist > 0.001) {
                            const pen = (Constants.FENDER_RADIUS + npcRadius) - dist;
                            const nx = (wx - npc.x) / dist;
                            const ny = (wy - npc.y) / dist;
                            const contactWorldX = wx - boat.x;
                            const contactWorldY = wy - boat.y;
                            const vContactX = boat.vx - boat.omega * contactWorldY;
                            const vContactY = boat.vy + boat.omega * contactWorldX;
                            const vRel = vContactX * nx + vContactY * ny;
                            if (vRel < 0) {
                                this.applyPenalty(gameState, npc.id, 'npc', vRel, true);
                                const rCrossN = contactWorldX * ny - contactWorldY * nx;
                                const effectiveMass = 1 / (1 / mass + (rCrossN * rCrossN) / inertia);
                                const impulseMag = -vRel * effectiveMass;
                                boat.vx += impulseMag * nx / mass;
                                boat.vy += impulseMag * ny / mass;
                                boat.omega += (rCrossN * impulseMag) / inertia;
                                boat.x += nx * pen * 0.03;
                                boat.y += ny * pen * 0.03;
                            }
                        }
                    }
                }

                const endCircles = [
                    { lx: -npcL * 0.62, r: npcRadius * 0.9 },
                    { lx: npcL * 0.58, r: npcRadius * 0.75 }
                ];

                for (const circle of endCircles) {
                    const cx = npc.x + circle.lx * nCos;
                    const cy = npc.y + circle.lx * nSin;
                    for (const c of corners) {
                        this.resolveCircleContact(boat, gameState, npc.id, 'npc', cx, cy, circle.r, c.x, c.y, false, mass, inertia);
                    }
                    for (const side of [-1, 1]) {
                        for (const fx of Constants.FENDER_POSITIONS) {
                            const fy = side * this.getFenderLocalY(boat, fx);
                            this.resolveCircleContact(boat, gameState, npc.id, 'npc', cx, cy, circle.r + Constants.FENDER_RADIUS, fx, fy, true, mass, inertia);
                        }
                    }
                }
            }
        }
    }
}

