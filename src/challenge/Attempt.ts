import type { BoatState } from '../types';

// The water-side edge of the quay and the assessment area share the same boundary.
export const QUAY = { x: 330, y: 330, width: 270, height: 12 };
export const BERTH = { x: 350, y: QUAY.y + QUAY.height, width: 230, height: 48, angle: 0 };
export const MAX_SPEED = 0.5;
export const HOLD_SECONDS = 3;
export const MAX_SECONDS = 180;
export const LEVELS = [
    { title: 'Achteruit varen', task: 'Vaar recht achteruit tot voorbij de gele lijn.',
      rule: 'Eerst gevoel krijgen voor achteruit varen.',
      help: 'Geef een klein beetje achteruit. Houd de boeg naar rechts en vaar met de hele boot voorbij de gele lijn.',
      success: 'Goed achteruit gevaren.' },
    { title: 'Afremmen en stilliggen', task: 'Je vaart achteruit. Rem af en blijf rustig in de cirkel.',
      rule: 'Onder 0,5 knoop · 3 seconden · op open water',
      help: 'Je begint met achterwaartse vaart. Geef een beetje vooruit om af te remmen. Zet daarna neutraal. Blijf 3 seconden onder 0,5 knoop in de cirkel.',
      success: 'Je hebt de boot stilgelegd.' },
    { title: 'Langszij aanleggen', task: 'Leg achteruit langszij de wal aan en maak 3 landvasten vast.',
      rule: 'Onder 0,5 knoop · 3 landvasten · 3 seconden',
      help: 'Vaar achteruit naast de wal, met de boeg naar rechts. Leg de boot dicht langs de wal in de gele strook. Rem af. Klik of tik op een kruisje op de boot en daarna op een paal aan de wal om een landvast vast te maken. Herhaal voor 3 lijnen. Blijf 3 seconden onder 0,5 knoop.',
      success: 'Aangelegd en vastgemaakt.' }
];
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
    private reverseDistance = 0;

    constructor(start: { x: number; y: number }, public readonly level = 3) {
        this.previousX = start.x;
        this.track.push({ ...start });
    }

    update(boat: BoatState, dt: number, lines = 0): string {
        if (this.finished) return '';
        this.elapsed += dt;
        this.sampleTime += dt;
        if (this.sampleTime >= 0.15) {
            this.track.push({ x: boat.x, y: boat.y });
            this.sampleTime = 0;
        }
        const longitudinalSpeed = boat.vx * Math.cos(boat.heading) + boat.vy * Math.sin(boat.heading);
        const forwardFacing = Math.cos(boat.heading) > Math.cos(20 * Math.PI / 180);
        if (longitudinalSpeed < 0 && forwardFacing) {
            this.reverseDistance += Math.max(0, this.previousX - boat.x);
            this.enteredBackwards ||= this.reverseDistance >= 10;
        }
        this.previousX = boat.x;
        const speed = Math.hypot(boat.vx, boat.vy) / PIXELS_PER_KNOT;
        if (this.level === 1) {
            this.success = boat.x + boat.length / 2 <= 540 && Math.abs(boat.y - 392) < 70
                && forwardFacing && longitudinalSpeed < 0;
            this.finished = this.success || this.elapsed >= MAX_SECONDS;
            return LEVELS[0].task;
        }
        if (this.level === 2) {
            const inCircle = Math.hypot(boat.x - 560, boat.y - 392) <= 95;
            this.held = inCircle && speed < MAX_SPEED ? this.held + dt : 0;
            this.success = this.held >= HOLD_SECONDS;
            this.finished = this.success || this.elapsed >= MAX_SECONDS;
            if (!inCircle) return 'Vaar terug naar de cirkel en rem rustig af.';
            return speed >= MAX_SPEED ? 'Geef kort vooruit om af te remmen. Zet daarna neutraal.'
                : 'Onder 0,5 knoop. Houd de boot hier 3 seconden rustig.';
        }
        const inPlace = insideBerth(boat);
        const correct = inPlace && forwardFacing && this.enteredBackwards && speed < MAX_SPEED && lines >= 3;
        this.held = correct ? this.held + dt : 0;
        if (this.held >= HOLD_SECONDS) {
            this.success = true;
            this.finished = true;
        } else if (this.elapsed >= MAX_SECONDS) {
            this.finished = true;
        }
        if (!inPlace) return 'Leg de boot dicht langszij de wal, binnen de gele strook.';
        if (!forwardFacing || !this.enteredBackwards) return 'Vaar een stukje achteruit langs de wal, met de boeg naar rechts.';
        if (speed >= MAX_SPEED) return 'Bijna! Rem rustig af tot onder 0,5 knoop.';
        if (lines < 3) return `Maak nu 3 landvasten vast. Er zitten ${lines} vast.`;
        return 'Goed zo. Houd de boot hier nog even rustig.';
    }
}
