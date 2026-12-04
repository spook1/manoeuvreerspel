import './style.css';
import { gameState } from '../core/GameState';
import { Constants } from '../core/Constants';
import { input } from '../core/Input';
import { Boat } from '../sim/Boat';
import { Render } from '../ui/Render';
import { camera } from '../core/Camera';
import { touchUI } from '../ui/TouchUI';
import { Attempt, BERTH, LEVELS, QUAY } from './Attempt';
import { ApiClient } from '../core/ApiClient';
import type { TrackPoint } from '../core/Voyage';

let exampleRoute: TrackPoint[] = [];
let sharedLevel: number | null = null;
let currentShareUrl = '';

const render = new Render('simCanvas', '#153f50');
render.setGameState(gameState);
const element = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const result = element<HTMLDialogElement>('result');
const help = element<HTMLDialogElement>('help-dialog');
let attempt: Attempt;
let accumulator = 0;
let previousTime = performance.now();
let hasStarted = false;
let suspended = false;
let attemptNumber = 0;
const requestedLevel = Number(new URLSearchParams(location.search).get('niveau'));
let level = [1, 2, 3].includes(requestedLevel) ? requestedLevel : 1;
const step = Constants.DT;
const isTouch = navigator.maxTouchPoints > 0 || 'ontouchstart' in window;

function resetInput() {
    input.resetSteer();
    input.touchThrottleOverride = null;
    input.touchRudderOverride = null;
    input.state.throttleUp = false;
    input.state.throttleDown = false;
    input.state.throttleDoubleUp = false;
    input.state.throttleDoubleDown = false;
    input.state.throttleStop = false;
}

function fitCamera() {
    const availableHeight = Math.max(100, innerHeight - 330);
    camera.mode = 'free';
    camera.zoom = Math.min(1.7, (innerWidth - 60) / (530 * Constants.GAME_SCALE),
        availableHeight / (210 * Constants.GAME_SCALE));
    camera.x = 530;
    camera.y = 392 - 90 / (camera.zoom * Constants.GAME_SCALE);
}

function restart() {
    currentShareUrl = '';
    if (result.open) result.close();
    if (help.open) help.close();
    resetInput();
    touchUI.syncVisibility('edit');
    Constants.reset();
    attemptNumber++;
    gameState.gameMode = 'game';
    gameState.scenario = null;
    gameState.harbor = {
        id: 'achteruit-v1', name: 'De eerste ligplaats', version: '1',
        boatStart: { x: 620, y: 392, heading: 0 },
        wind: { direction: 0, force: 0 },
        piles: level === 3 ? [
            { id: 'paal-a', type: 'pile', x: 395, y: 340 },
            { id: 'paal-b', type: 'pile', x: 455, y: 340 },
            { id: 'paal-c', type: 'pile', x: 515, y: 340 }
        ] : [],
        jetties: level === 3 ? [
            { id: 'wal-' + attemptNumber, x: QUAY.x, y: QUAY.y, w: QUAY.width, h: QUAY.height, angle: 0 }
        ] : []
    };
    gameState.resetBoat();
    gameState.boat.propDirection = 'rechts';
    gameState.selectedPrefix = null;
    gameState.score = 100;
    if (level === 2) gameState.boat.vx = -Constants.PX_PER_KNOT;
    attempt = new Attempt(gameState.boat, level);
    hasStarted = level === 2;
    accumulator = 0;
    previousTime = performance.now();
    const lesson = LEVELS[level - 1];
    element('instruction').textContent = lesson.task;
    element('level-title').textContent = lesson.title;
    element('level-help').textContent = lesson.help;
    element('help-title').textContent = lesson.title;
    element('rule').textContent = lesson.rule;
    element('controls-hint').textContent = isTouch
        ? 'Stuurwiel links · gashendel rechts · midden is neutraal'
        : level === 2 ? 'Tik ↑ om af te remmen · Spatie neutraal · houd ← → vast om te sturen'
            : 'Tik ↓ voor achteruit · houd ← → vast om te sturen · Spatie neutraal';
    document.querySelectorAll<HTMLButtonElement>('[data-level]').forEach(button => {
        if (Number(button.dataset.level) === level) button.setAttribute('aria-current', 'step');
        else button.removeAttribute('aria-current');
    });
    element('hold').hidden = level === 1;
    element('speed').textContent = '0,0';
    element('engine').textContent = 'Neutraal';
    element('clock').textContent = '0 s';
    element<HTMLProgressElement>('hold').value = 0;
    element('share-status').textContent = '';
    element('share-link').hidden = true;
    fitCamera();
    touchUI.syncVisibility('game');
    render.canvas.focus();
}

function drawBerth(ctx: CanvasRenderingContext2D) {
    if (level < 3) {
        ctx.strokeStyle = '#f4cb69';
        ctx.fillStyle = '#f4cb6918';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        if (level === 1) {
            ctx.moveTo(540, 300);
            ctx.lineTo(540, 480);
        } else {
            ctx.arc(560, 392, 95, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#f4cb69';
        ctx.font = '12px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText(level === 1 ? 'VAAR ACHTERUIT VOORBIJ DEZE LIJN' : 'STILLIGGEN · MINDER DAN 0,5 kn', 530, 280);
        return;
    }
    ctx.fillStyle = '#f4cb6925';
    ctx.strokeStyle = '#f4cb69';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.fillRect(BERTH.x, BERTH.y, BERTH.width, BERTH.height);
    ctx.strokeRect(BERTH.x, BERTH.y, BERTH.width, BERTH.height);
    ctx.setLineDash([]);
    ctx.fillStyle = '#f4cb69';
    ctx.font = '12px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('LANGSZIJ AANLEGGEN', BERTH.x + BERTH.width / 2, BERTH.y - 22);
}

function drawTrack(ctx: CanvasRenderingContext2D) {
    if (sharedLevel === level && exampleRoute.length) {
        ctx.save();
        ctx.strokeStyle = '#f4cb6988';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        exampleRoute.forEach((point, index) => index ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y));
        ctx.stroke(); ctx.restore();
    }
    ctx.strokeStyle = '#bdeee1';
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    attempt.track.forEach((point, index) => {
        if (index === 0) ctx.moveTo(point.x, point.y);
        else ctx.lineTo(point.x, point.y);
    });
    ctx.lineTo(gameState.boat.x, gameState.boat.y);
    ctx.stroke();
}

function finish() {
    gameState.boat.throttle = 0;
    touchUI.syncVisibility('edit');
    resetInput();
    element('result-title').textContent = attempt.success ? LEVELS[level - 1].success : 'Nog een keer proberen?';
    const seconds = Math.round(attempt.elapsed);
    element('result-detail').textContent = attempt.success
        ? `Niveau ${level} voltooid in ${seconds} s. ${level === 3 ? 'Je ligt vast met 3 landvasten.' : level === 1 ? 'Dit is jouw route. Met Route delen stuur je deze oefening en jouw route naar iemand die het zelf kan proberen. Dit kan bij ieder level, ook in een eigen haven.' : 'Klaar voor de volgende stap?'}`
        : `Je poging duurde ${seconds} s. ${LEVELS[level - 1].help}`;
    element('next').hidden = !attempt.success || level === 3;
    element('continue-routes').hidden = !attempt.success || level !== 3;
    const map = element<HTMLCanvasElement>('track-map');
    const ctx = map.getContext('2d')!;
    ctx.fillStyle = '#153f50';
    ctx.fillRect(0, 0, map.width, map.height);
    const xs = attempt.track.map(p => p.x).concat(310, 730, gameState.boat.x);
    const ys = attempt.track.map(p => p.y).concat(300, 490, gameState.boat.y);
    const minX = Math.min(...xs) - 25;
    const minY = Math.min(...ys) - 25;
    const width = Math.max(...xs) + 25 - minX;
    const height = Math.max(...ys) + 25 - minY;
    const scale = Math.min(map.width / width, map.height / height);
    ctx.save();
    ctx.translate((map.width - width * scale) / 2, (map.height - height * scale) / 2);
    ctx.scale(scale, scale);
    ctx.translate(-minX, -minY);
    ctx.fillStyle = '#9b7d4c';
    for (const jetty of gameState.harbor.jetties) ctx.fillRect(jetty.x, jetty.y, jetty.w, jetty.h);
    drawBerth(ctx);
    drawTrack(ctx);
    ctx.fillStyle = '#f4cb69';
    ctx.beginPath();
    ctx.arc(gameState.boat.x, gameState.boat.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    result.showModal();
    element(attempt.success && level < 3 ? 'next' : 'again').focus();
}

function frame(now: number) {
    const blocked = suspended || help.open || result.open || document.hidden;
    const elapsed = Math.min((now - previousTime) / 1000, 0.1);
    previousTime = now;
    if (!blocked) {
        accumulator += elapsed;
        while (accumulator >= step) {
            input.applyToBoat(gameState.boat);
            hasStarted ||= Math.abs(gameState.boat.throttle) > 0;
            if (hasStarted && !attempt.finished) {
                const oldScore = gameState.score;
                Boat.updatePhysics(gameState);
                if (gameState.score < oldScore) attempt.contacts++;
                element('instruction').textContent = attempt.update(gameState.boat, step, gameState.lines.length);
            }
            accumulator -= step;
        }
        if (attempt.finished) finish();
    } else {
        accumulator = 0;
    }
    render.draw(gameState);
    const ctx = render.ctx;
    ctx.save();
    ctx.scale(Constants.GAME_SCALE, Constants.GAME_SCALE);
    camera.applyTransform(ctx, render.canvas.width, render.canvas.height);
    drawBerth(ctx);
    drawTrack(ctx);
    ctx.restore();
    const speed = Math.hypot(gameState.boat.vx, gameState.boat.vy) / Constants.PX_PER_KNOT;
    element('speed').textContent = speed.toFixed(1).replace('.', ',');
    element('speed').classList.toggle('speed-ready', level > 1 && speed < 0.5);
    element('engine').textContent = gameState.boat.throttle === 0 ? 'Neutraal'
        : `${gameState.boat.throttle > 0 ? 'Vooruit' : 'Achteruit'} ${Math.round(Math.abs(gameState.boat.throttle) * 100)}%`;
    element('clock').textContent = Math.floor(attempt.elapsed) + ' s';
    element<HTMLProgressElement>('hold').value = attempt.held;
    requestAnimationFrame(frame);
}

async function share() {
    const text = attempt.success
        ? `Ik haalde niveau ${level} in ${Math.round(attempt.elapsed)} seconden. Lukt het jou ook?`
        : `Probeer niveau ${level} van het manoeuvreerspel.`;
    const field = element<HTMLInputElement>('share-link');
    const button = element<HTMLButtonElement>('share');
    button.disabled = true;
    element('share-status').textContent = 'Deellink met je route maken…';
    try {
        if (!currentShareUrl) {
            const track = attempt.track.map((point, index) => ({ ...point, t: Math.min(attempt.elapsed, index * 0.15) }));
            const created = await ApiClient.createSharedVoyage({ lesson: level, track });
            currentShareUrl = new URL(`uitdaging.html?share=${created.token}`, location.href).href;
        }
        const url = currentShareUrl;
        field.hidden = false;
        field.value = url;
        element('share-status').textContent = 'De link bevat deze oefening en jouw voorbeeldroute.';
        if (navigator.share) await navigator.share({ title: 'Achteruit aanleggen', text, url });
        else {
            await navigator.clipboard.writeText(text + ' ' + url);
            element('share-status').textContent = 'Uitdaging gekopieerd. Plak de link in een bericht.';
        }
    } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        if (currentShareUrl) { field.select(); element('share-status').textContent = 'Kopieer deze link om iemand uit te dagen.'; }
        else element('share-status').textContent = (error as Error).message;
    } finally { button.disabled = false; }
}

element('restart').onclick = restart;
function selectLevel(selected: number) {
    level = selected;
    const url = new URL(location.href);
    url.searchParams.set('niveau', String(level));
    history.replaceState(null, '', url);
    restart();
    help.showModal();
}
document.querySelectorAll<HTMLButtonElement>('[data-level]').forEach(button => {
    button.onclick = () => selectLevel(Number(button.dataset.level));
});
element('next').onclick = () => selectLevel(level + 1);
element('review').onclick = () => {
    attempt.finished = true;
    finish();
};
element('again').onclick = restart;
element('share').onclick = share;
element('help').onclick = () => { resetInput(); help.showModal(); };
element('close-help').onclick = () => help.close();
help.addEventListener('close', () => {
    previousTime = performance.now();
    resetInput();
    render.canvas.focus();
});
result.addEventListener('cancel', event => event.preventDefault());
window.addEventListener('keydown', event => {
    if (event.key.toLowerCase() === 'r' && !help.open) restart();
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
});
window.addEventListener('resize', fitCamera);
window.addEventListener('blur', () => {
    suspended = true;
    resetInput();
    element('paused').hidden = false;
});
window.addEventListener('focus', () => {
    suspended = false;
    previousTime = performance.now();
    element('paused').hidden = true;
});
async function initialize() {
    const token = new URLSearchParams(location.search).get('share');
    if (token) {
        try {
            const snapshot = await ApiClient.getSharedVoyage(token);
            if (!snapshot.lesson) {
                location.replace(`index.html?share=${encodeURIComponent(token)}`);
                return;
            }
            level = snapshot.lesson;
            sharedLevel = level;
            exampleRoute = snapshot.track;
        } catch (error) {
            element('share-status').textContent = (error as Error).message;
            alert('De gedeelde route kon niet worden geladen. Je kunt de oefening wel zelf proberen.');
        }
    }
    restart();
    if (exampleRoute.length) element('level-help').textContent += ' De gestippelde gele lijn is de gedeelde voorbeeldroute.';
    help.showModal();
    requestAnimationFrame(frame);
}
void initialize();
