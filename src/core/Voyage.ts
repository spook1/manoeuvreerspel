import type { HarborData, ScenarioData, ScenarioPhysics } from '../data/harbors';
import type { GameState } from './GameState';
import { Constants } from './Constants';

export interface TrackPoint { x: number; y: number; t: number }
export interface SharedVoyage {
    version: number;
    track: TrackPoint[];
    harbor?: HarborData;
    scenario?: ScenarioData | null;
    practicePhysics?: ScenarioPhysics;
    lesson?: number;
}

export class Voyage {
    track: TrackPoint[] = [];
    elapsed = 0;
    harbor: HarborData | null = null;
    scenario: ScenarioData | null = null;
    wind = { direction: 0, force: 0 };
    physics: ScenarioPhysics = {};
    private interval = 0.25;
    private sampleTime = 0;

    begin(state: GameState) {
        this.track = [{ x: state.boat.x, y: state.boat.y, t: 0 }];
        this.elapsed = 0;
        this.interval = 0.25;
        this.sampleTime = 0;
        this.harbor = structuredClone(state.harbor);
        this.scenario = state.scenario ? structuredClone(state.scenario) : null;
        this.wind = { ...state.activeWind };
        this.physics = {
            mass: Constants.MASS, dragCoeff: Constants.DRAG_COEFF,
            lateralDragCoeff: Constants.LATERAL_DRAG_COEFF, thrustGain: Constants.THRUST_GAIN,
            windForceFactor: Constants.WIND_FORCE_FACTOR,
            rudderWashGain: Constants.RUDDER_WASH_GAIN, rudderHydroGain: Constants.RUDDER_HYDRO_GAIN,
            lineStrength: Constants.LINE_STRENGTH, propDirection: state.boat.propDirection
        };
    }

    update(state: GameState, dt: number) {
        if (!this.harbor) this.begin(state);
        this.elapsed = Math.min(604800, this.elapsed + dt);
        this.sampleTime += dt;
        if (this.sampleTime < this.interval) return;
        this.sampleTime = 0;
        if (this.track.length >= 5999) {
            this.track = this.track.filter((_, index) => index % 2 === 0);
            this.interval *= 2;
        }
        this.track.push({ x: state.boat.x, y: state.boat.y, t: this.elapsed });
    }

    payload() {
        const harbor = this.harbor as (HarborData & { db_id?: number }) | null;
        const harborId = Number(harbor?.db_id ?? harbor?.id.replace(/^(official_|custom_)/, ''));
        if (!harborId || !Number.isInteger(harborId)) {
            throw new Error('Sla de haven eerst op voordat je een route deelt.');
        }
        const scenarioId = this.scenario ? Number(this.scenario.id) : null;
        if (this.scenario && (!scenarioId || !Number.isInteger(scenarioId))) {
            throw new Error('Sla de opdracht eerst op voordat je een route deelt.');
        }
        return {
            harbor_id: harborId, scenario_id: scenarioId, track: this.track,
            wind: this.wind, physics: this.physics
        };
    }
}

export const voyage = new Voyage();
