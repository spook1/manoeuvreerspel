import type { HarborBounds } from '../data/harbors';
import type { BoatState } from '../types';

export function validWorldBounds(bounds: HarborBounds | undefined): bounds is HarborBounds {
    return !!bounds && Object.values(bounds).every(Number.isFinite)
        && bounds.maxX - bounds.minX >= 160 && bounds.maxY - bounds.minY >= 140;
}

export function boundedCamera(x: number, y: number, zoom: number, width: number, height: number, bounds: HarborBounds) {
    const minimumZoom = Math.max(width / (bounds.maxX - bounds.minX), height / (bounds.maxY - bounds.minY));
    const nextZoom = Math.max(zoom, minimumZoom);
    const halfWidth = width / nextZoom / 2;
    const halfHeight = height / nextZoom / 2;
    return {
        x: Math.max(bounds.minX + halfWidth, Math.min(bounds.maxX - halfWidth, x)),
        y: Math.max(bounds.minY + halfHeight, Math.min(bounds.maxY - halfHeight, y)),
        zoom: nextZoom
    };
}

export function keepBoatInWorld(boat: BoatState, bounds: HarborBounds): boolean {
    const halfWidth = Math.abs(Math.cos(boat.heading)) * boat.length / 2
        + Math.abs(Math.sin(boat.heading)) * boat.width / 2;
    const halfHeight = Math.abs(Math.sin(boat.heading)) * boat.length / 2
        + Math.abs(Math.cos(boat.heading)) * boat.width / 2;
    const x = Math.max(bounds.minX + halfWidth, Math.min(bounds.maxX - halfWidth, boat.x));
    const y = Math.max(bounds.minY + halfHeight, Math.min(bounds.maxY - halfHeight, boat.y));
    const outside = x !== boat.x || y !== boat.y;
    if (outside) {
        boat.x = x;
        boat.y = y;
        boat.vx = 0;
        boat.vy = 0;
        boat.omega = 0;
        boat.throttle = 0;
    }
    return outside;
}
