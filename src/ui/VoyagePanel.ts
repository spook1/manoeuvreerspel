import './voyage.css';
import { voyage, type SharedVoyage, type TrackPoint } from '../core/Voyage';
import { gameState } from '../core/GameState';
import { ApiClient } from '../core/ApiClient';
import { input } from '../core/Input';
import { scenarioRunner } from '../core/ScenarioRunner';
import type { HarborData } from '../data/harbors';

export let voyagePanelOpen = false;
export let sharedRoute: TrackPoint[] = [];
let loadedShare: SharedVoyage | null = null;
let loadedToken: string | null = null;

export function setSharedRoute(snapshot: SharedVoyage, token: string) {
    sharedRoute = snapshot.track;
    loadedShare = snapshot;
    loadedToken = token;
}

export function clearSharedRoute() {
    sharedRoute = [];
    loadedShare = null;
    loadedToken = null;
}

export function strokeRoute(ctx: CanvasRenderingContext2D, track: TrackPoint[], color = '#3bf6d3', dashed = false) {
    if (!track.length) return;
    ctx.save();
    const transform = ctx.getTransform();
    const scale = Math.hypot(transform.a, transform.b) || 1;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.setLineDash(dashed ? [8 / scale, 6 / scale] : []);
    ctx.beginPath();
    track.forEach((point, index) => index ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y));
    ctx.strokeStyle = '#082635';
    ctx.lineWidth = 6 / scale;
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3 / scale;
    ctx.stroke();
    ctx.restore();
}

export function drawVoyageMap(canvas: HTMLCanvasElement, harbor: HarborData, track: TrackPoint[]) {
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const points: { x: number; y: number }[] = [harbor.boatStart, ...track];
    for (const jetty of harbor.jetties) {
        // Include rotated corners, so a harbor stays recognisable on the overview.
        const angle = (jetty.angle || 0) * Math.PI / 180;
        for (const x of [-jetty.w / 2, jetty.w / 2]) for (const y of [-jetty.h / 2, jetty.h / 2]) {
            points.push({ x: jetty.x + jetty.w / 2 + x * Math.cos(angle) - y * Math.sin(angle),
                y: jetty.y + jetty.h / 2 + x * Math.sin(angle) + y * Math.cos(angle) });
        }
    }
    const xs = points.map(p => p.x), ys = points.map(p => p.y);
    const left = Math.min(...xs) - 50, top = Math.min(...ys) - 50;
    const width = Math.max(...xs) + 50 - left, height = Math.max(...ys) + 50 - top;
    const scale = Math.min(canvas.width / width, canvas.height / height);
    ctx.save();
    ctx.translate((canvas.width - width * scale) / 2, (canvas.height - height * scale) / 2);
    ctx.scale(scale, scale);
    ctx.translate(-left, -top);
    ctx.fillStyle = '#9b7d4c';
    for (const jetty of harbor.jetties) {
        ctx.save(); ctx.translate(jetty.x + jetty.w / 2, jetty.y + jetty.h / 2); ctx.rotate((jetty.angle || 0) * Math.PI / 180);
        ctx.fillRect(-jetty.w / 2, -jetty.h / 2, jetty.w, jetty.h); ctx.restore();
    }
    ctx.fillStyle = '#698776';
    for (const shore of harbor.shores ?? []) {
        ctx.save(); ctx.translate(shore.x + shore.w / 2, shore.y + shore.h / 2); ctx.rotate((shore.angle || 0) * Math.PI / 180);
        ctx.fillRect(-shore.w / 2, -shore.h / 2, shore.w, shore.h); ctx.restore();
    }
    strokeRoute(ctx, track);
    for (const [index, color] of [[0, '#bdeee1'], [track.length - 1, '#f4cb69']] as const) {
        const point = track[index];
        if (point) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(point.x, point.y, 4 / scale, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.restore();
}

export function showVoyagePanel(options: { title?: string; explanation?: string; next?: string; onContinue?: () => void } = {}) {
    if (voyagePanelOpen) return;
    voyagePanelOpen = true;
    input.resetSteer();
    input.touchThrottleOverride = null;
    input.touchRudderOverride = null;
    const opened = Date.now();
    // Freeze the result. Moving on to another scenario must never change this link.
    const track = [...structuredClone(voyage.track), { x: gameState.boat.x, y: gameState.boat.y, t: voyage.elapsed }];
    const harbor = structuredClone(voyage.harbor ?? gameState.harbor);
    let payload: unknown;
    let payloadError = '';
    try { payload = { ...voyage.payload(), track }; } catch (error) { payloadError = (error as Error).message; }
    const sourceShare = loadedShare;
    const sourceToken = loadedToken;
    const dialog = document.createElement('dialog');
    dialog.className = 'voyage-dialog ui-dialog';
    dialog.setAttribute('aria-label', 'Je gevaren route');
    dialog.innerHTML = `<p class="voyage-eyebrow">JE GEVAREN ROUTE</p><h2></h2><p class="voyage-explanation"></p>
        <canvas width="720" height="300" aria-label="Kaart met je gevaren route"></canvas>
        <p class="voyage-status" role="status"></p><input class="voyage-link ui-input" aria-label="Deelbare link" readonly hidden>
        <div class="voyage-actions"><button class="voyage-continue ui-button ui-button-primary"></button><button class="voyage-share ui-button ui-button-compact">Route delen</button></div>
        <p class="voyage-share-help">Met Route delen kan iemand jouw route bekijken en dezelfde opdracht proberen.</p>`;
    dialog.querySelector('h2')!.textContent = options.title ?? gameState.scenario?.name ?? harbor.name;
    dialog.querySelector('.voyage-explanation')!.textContent = options.explanation ?? `${Math.round(voyage.elapsed)} seconden gevaren. Lichtgroen is de start; geel is het eindpunt.`;
    drawVoyageMap(dialog.querySelector('canvas')!, harbor, track);
    const status = dialog.querySelector<HTMLElement>('.voyage-status')!;
    const share = dialog.querySelector<HTMLButtonElement>('.voyage-share')!;
    const field = dialog.querySelector<HTMLInputElement>('.voyage-link')!;
    let url = '';
    share.onclick = async () => {
        share.disabled = true;
        status.textContent = 'Deellink maken…';
        try {
            if (!url) {
                if (sourceShare && sourceToken) {
                    // Re-share a copied harbor through its existing public capability,
                    // without granting edit access to the original private harbor.
                    const created = await ApiClient.createSharedVoyage({ source_token: sourceToken, track });
                    url = new URL(`index.html?share=${created.token}`, location.href).href;
                } else {
                    if (payloadError) throw new Error(payloadError);
                    const created = await ApiClient.createSharedVoyage(payload);
                    url = new URL(`index.html?share=${created.token}`, location.href).href;
                }
            }
            field.hidden = false;
            field.value = url;
            if (navigator.share) await navigator.share({ title: harbor.name, text: 'Bekijk mijn route en probeer deze opdracht zelf.', url });
            else await navigator.clipboard.writeText(url);
            status.textContent = 'Deellink klaar. Je kunt hem ook hieronder kopiëren.';
        } catch (error) {
            status.textContent = url ? 'Kopieer de link hieronder.' : (error as Error).message;
        } finally { share.disabled = false; }
    };
    dialog.querySelector<HTMLButtonElement>('.voyage-continue')!.textContent = options.next ?? 'Verder varen';
    const close = () => {
        const pause = Date.now() - opened;
        for (const spot of scenarioRunner.spots) {
            if (spot.activatedAt !== null) spot.activatedAt += pause;
            if (spot.mooredAt !== null) spot.mooredAt += pause;
        }
        for (const coin of scenarioRunner.coins) if (coin.activatedAt !== null) coin.activatedAt += pause;
        voyagePanelOpen = false;
        dialog.close(); dialog.remove();
        input.resetSteer();
        input.state.throttleUp = false;
        input.state.throttleDown = false;
        input.state.throttleDoubleUp = false;
        input.state.throttleDoubleDown = false;
        input.state.throttleStop = false;
        options.onContinue?.();
    };
    dialog.querySelector<HTMLButtonElement>('.voyage-continue')!.onclick = close;
    dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
    document.body.append(dialog);
    dialog.showModal();
}

export function mountVoyageControls() {
    const button = document.createElement('button');
    button.id = 'voyageButton';
    button.className = 'ui-button';
    button.textContent = 'Route & delen';
    button.onclick = () => showVoyagePanel();
    document.body.append(button);

    const practiceButton = document.getElementById('practiceVoyageButton');
    practiceButton?.addEventListener('click', () => {
        if (gameState.gameMode !== 'practice') return;
        const settings = document.getElementById('settingsPanel');
        if (settings) {
            settings.style.display = 'none';
            settings.classList.remove('hud-active');
        }
        showVoyagePanel();
    });
}
