import type { BoatState } from '../types';

export const BERTH = { x: 380, y: 350, width: 145, height: 85, angle: 0 };
export const MAX_SPEED = 0.5;
export const HOLD_SECONDS = 3;
export const MAX_SECONDS = 180;
const PIXELS_PER_KNOT = 3.43;

export function insideBerth(boat: BoatState): boolean {
    const centerX = BERTH.x + BERTH.width / 2;
    const centerY = BERTH.y + BERTH.height / 2;
    const angle = -BERTH.angle * Math.PI / 180;
    return [-1, 1].every(front => [-1, 1].every(side => {
        const x = boat.x + front * boat.length / 2 * Math.cos(boat.heading)
            - side * boat.width / 2 * Math.sin(boat.heading) - centerX;
        const y = boat.y + front * boat.length / 2 * Math.sin(boat.heading)
            + side * boat.width / 2 * Math.cos(boat.heading) - centerY;
        const localX = x * Math.cos(angle) - y * Math.sin(angle);
        const localY = x * Math.sin(angle) + y * Math.cos(angle);
        return Math.abs(localX) <= BERTH.width / 2 && Math.abs(localY) <= BERTH.height / 2;
    }));
}

export class Attempt {
    elapsed = 0;
    held = 0;
    enteredBackwards = false;
    finished = false;
    success = false;
    contacts = 0;
    previousX: number;
    track: { x: number; y: number }[] = [];
    private sampleTime = 0;

    constructor(start: { x: number; y: number }) {
        this.previousX = start.x;
        this.track.push({ ...start });
    }

    update(boat: BoatState, dt: number): string {
        if (this.finished) return '';
        this.elapsed += dt;
        this.sampleTime += dt;
        if (this.sampleTime >= 0.15) {
            this.track.push({ x: boat.x, y: boat.y });
            this.sampleTime = 0;
        }
        const longitudinalSpeed = boat.vx * Math.cos(boat.heading) + boat.vy * Math.sin(boat.heading);
        const forwardFacing = Math.cos(boat.heading) > Math.cos(20 * Math.PI / 180);
        const mouthX = BERTH.x + BERTH.width;
        if (this.previousX >= mouthX && boat.x < mouthX) {
            this.enteredBackwards = longitudinalSpeed < 0 && forwardFacing
                && boat.y > BERTH.y && boat.y < BERTH.y + BERTH.height;
        }
        if (boat.x > mouthX) this.enteredBackwards = false;
        this.previousX = boat.x;
        const speed = Math.hypot(boat.vx, boat.vy) / PIXELS_PER_KNOT;
        const inPlace = insideBerth(boat);
        const correct = inPlace && forwardFacing && this.enteredBackwards && speed <= MAX_SPEED;
        this.held = correct ? this.held + dt : 0;
        if (this.held >= HOLD_SECONDS) {
            this.success = true;
            this.finished = true;
        } else if (this.elapsed >= MAX_SECONDS) {
            this.finished = true;
        }
        if (!inPlace) return 'Vaar achteruit het gele vak in. Houd je boeg naar buiten.';
        if (!forwardFacing || !this.enteredBackwards) return 'Vaar naar buiten en steek achteruit in, met de boeg naar rechts.';
        if (speed > MAX_SPEED) return 'Bijna! Rem rustig af tot onder 0,5 knoop.';
        return 'Goed zo. Houd de boot hier nog even rustig.';
    }
}
