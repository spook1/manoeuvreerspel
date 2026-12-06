import './style.css';
import { gameState } from './core/GameState';
import { input } from './core/Input';
import { Boat } from './sim/Boat';
import { Render } from './ui/Render';
import { GameManager } from './core/GameManager';
import { UserBar } from './ui/UserBar';
import { scenarioRunner } from './core/ScenarioRunner';
import { touchUI } from './ui/TouchUI';
import { camera } from './core/Camera';
import { GameRunner } from './core/GameRunner';
import { AdminPanel } from './ui/AdminPanel';
import { voyage } from './core/Voyage';
import { ApiClient } from './core/ApiClient';
import { Constants } from './core/Constants';
import { validWorldBounds, keepBoatInWorld } from './core/WorldBounds';
import { mountVoyageButton, voyagePanelOpen, sharedRoute, setSharedRoute, strokeRoute } from './ui/VoyagePanel';

const userBar = new UserBar();
AdminPanel.mount();
const render = new Render('simCanvas');
render.setGameState(gameState);
const gameManager = new GameManager();
gameManager.setupGlobalbindings();
mountVoyageButton();
const boundaryNotice = document.createElement('p');
boundaryNotice.style.cssText = 'position:fixed;bottom:90px;left:50%;transform:translateX(-50%);background:#102e3b;color:#f4cb69;padding:10px 18px;border-radius:10px;z-index:45;pointer-events:none';
boundaryNotice.textContent = 'Wereldgrens bereikt. Vaar terug de haven in.';
boundaryNotice.hidden = true;
document.body.append(boundaryNotice);
let boundaryUntil = 0;
let previousFrame = performance.now();
let starting = true;
let startupNavigationRequested = false;
const navigation = document.getElementById('mainNavGroup');
navigation?.addEventListener('click', () => { startupNavigationRequested = true; });
navigation?.addEventListener('change', () => { startupNavigationRequested = true; });

function makeDraggable(headerId: string, panelId: string) {
    const header = document.getElementById(headerId);
    const panel = document.getElementById(panelId);
    if (!header || !panel) return;

    let isDragging = false;
    let startX = 0, startY = 0, initialLeft = 0, initialTop = 0;

    header.addEventListener('mousedown', (e) => {
        if ((e.target as HTMLElement).tagName.toLowerCase() === 'button') return; // Ignore exit button clicks
        isDragging = true;
        startX = e.clientX;
        startY = e.clientY;
        
        // Convert to absolute so we can move it freely, removing layout constraints
        const rect = panel.getBoundingClientRect();
        panel.style.position = 'absolute';
        panel.style.margin = '0';
        panel.style.left = rect.left + 'px';
        panel.style.top = rect.top + 'px';
        panel.style.transform = 'none';

        initialLeft = rect.left;
        initialTop = rect.top;
        header.style.cursor = 'grabbing';
    });

    window.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        panel.style.left = `${initialLeft + dx}px`;
        panel.style.top = `${initialTop + dy}px`;
    });

    window.addEventListener('mouseup', () => {
        isDragging = false;
        header.style.cursor = 'grab';
    });
}

// Make panels draggable
makeDraggable('heHeader', 'hePanel');
makeDraggable('seHeader', 'seRightPanel');
makeDraggable('gbHeader', 'gbPanel');

(window as any).practiceMenuClosed = false;

function syncControlHint() {
    const hintEl = document.getElementById('controlHintLine');
    if (!hintEl) return;

    const isTouchProfile = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
    hintEl.textContent = isTouchProfile
        ? 'Mobiel: gebruik het stuurwiel en de gashendel (Vooruit / Neutraal / Achteruit).'
        : 'Desktop: stuur met pijltjes of WASD, gas met omhoog/omlaag, en Spatie voor neutraal.';
}

function showIntroModal() {
    const introModal = document.getElementById('introModal');
    if (introModal) introModal.style.display = 'flex';
}

function hideIntroModal() {
    const introModal = document.getElementById('introModal');
    if (introModal) introModal.style.display = 'none';
}

function bindIntroModalDismiss() {
    const introModal = document.getElementById('introModal');
    const closeBtn = document.getElementById('introModalCloseBtn');
    if (!introModal) return;

    if (closeBtn) {
        closeBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            hideIntroModal();
        });
    }

    introModal.addEventListener('click', (e) => {
        if (e.target === introModal) {
            hideIntroModal();
        }
    });
}

const abortGameSession = () => {
    const wasGameMode = gameState.gameMode === 'game';

    scenarioRunner.reset();

    const messageModal = document.getElementById('messageModal');
    if (messageModal) messageModal.style.display = 'none';

    if (GameRunner.isPlaying) {
        GameRunner.stop();
    }

    gameState.scenario = null;
    (window as any).practiceMenuClosed = false;

    if (wasGameMode) {
        gameManager.startGameMode();
    } else {
        gameManager.startPracticeMode();
    }

    showIntroModal();
};
(window as any).abortGameSession = abortGameSession;

function bindPlayHudMenuButton() {
    const menuBtn = document.getElementById('playHudMenu') as HTMLButtonElement | null;
    if (!menuBtn) return;
    let guardUntil = 0;

    const handleMenuTap = (e: Event) => {
        const now = Date.now();
        if (now < guardUntil) return;
        guardUntil = now + 250;
        e.preventDefault();
        e.stopPropagation();
        abortGameSession();
    };

    menuBtn.onclick = handleMenuTap as any;
    menuBtn.onpointerup = handleMenuTap as any;
    menuBtn.ontouchend = handleMenuTap as any;

    const hudSettingsBtn = document.getElementById('playHudSettingsBtn') as HTMLButtonElement | null;
    if (hudSettingsBtn) {
        const handleSettingsTap = (e: Event) => {
            const now = Date.now();
            if (now < guardUntil) return;
            guardUntil = now + 250;
            e.preventDefault();
            e.stopPropagation();
            
            const pnl = document.getElementById('settingsPanel');
            if (pnl) {
                pnl.classList.add('hud-active');
                pnl.style.display = 'block';
            }
        };
        hudSettingsBtn.onclick = handleSettingsTap as any;
        hudSettingsBtn.onpointerup = handleSettingsTap as any;
        hudSettingsBtn.ontouchend = handleSettingsTap as any;
    }
}

function syncGameplayChrome() {
    const isPlayingSession = (gameState.gameMode === 'game' && (scenarioRunner.state !== 'idle' || GameRunner.isPlaying))
        || (gameState.gameMode === 'practice' && (window as any).practiceMenuClosed);

    document.body.classList.toggle('playing-session', isPlayingSession);
}

function loop() {
    const isHarborEdit = gameState.gameMode === 'harbor-edit';
    const isEdit = gameState.gameMode === 'edit'
        || isHarborEdit
        || gameState.gameMode === 'scenario-edit';

    const now = performance.now();
    const dt = Math.min((now - previousFrame) / 1000, 0.1);
    previousFrame = now;
    camera.setWorldBounds(isEdit ? undefined : gameState.harbor.worldBounds);
    const modalOpen = voyagePanelOpen || ['introModal', 'messageModal'].some(id => document.getElementById(id)?.style.display === 'flex');
    if (!isEdit && !modalOpen && !starting) {
        camera.active = true;
        input.applyToBoat(gameState.boat);
        camera.update(gameState);

        // Physics
        Boat.updatePhysics(gameState);
        if (validWorldBounds(gameState.harbor.worldBounds) && keepBoatInWorld(gameState.boat, gameState.harbor.worldBounds)) boundaryUntil = now + 2500;
        if (voyage.harbor?.id !== gameState.harbor.id) voyage.begin(gameState);
        voyage.update(gameState, dt);

        if (gameState.gameMode === 'game') {
            scenarioRunner.update(gameState, 16.666);
            GameRunner.checkGameOver();
        }
    } else if (!isEdit || isHarborEdit) {
        camera.active = true;
    } else {
        camera.active = false;
    }

    syncGameplayChrome();
    boundaryNotice.hidden = now > boundaryUntil || isEdit;

    // Touch controls visibility
    touchUI.syncVisibility(gameState.gameMode);

    // Render
    render.draw(gameState);
    if (!isEdit) {
        render.ctx.save();
        render.ctx.scale(Constants.GAME_SCALE, Constants.GAME_SCALE);
        camera.applyTransform(render.ctx, render.canvas.width, render.canvas.height);
        strokeRoute(render.ctx, sharedRoute, '#ffd34d', true);
        strokeRoute(render.ctx, voyage.track);
        render.ctx.restore();
    }

    requestAnimationFrame(loop);
}


// Start loop
syncControlHint();
bindPlayHudMenuButton();
bindIntroModalDismiss();
requestAnimationFrame(loop);

async function openRequestedMode() {
    const params = new URLSearchParams(window.location.search);
    await userBar.ready;
    await gameManager.ready;
    GameRunner.refreshReplayOptions();
    if (startupNavigationRequested) return;
    if (params.get('resume') === 'harbor-save') return;
    const token = params.get('share');
    if (token) {
        try {
            const snapshot = await ApiClient.getSharedVoyage(token);
            if (startupNavigationRequested) return;
            if (snapshot.lesson && !snapshot.harbor) {
                GameRunner.showTransitionScreen('Oude oefenlink', 'Deze losse beginnersoefening is vervallen. Je kunt verder met de bestaande tutorial van de gamemaster.', () => {
                    void gameManager.startDefaultTutorial();
                });
                return;
            }
            gameManager.openSharedVoyage(snapshot);
            setSharedRoute(snapshot, token);
            GameRunner.showTransitionScreen('Gedeelde route', 'De gele lijn is de voorbeeldroute. Je eigen route verschijnt lichtgroen. Probeer deze haven of opdracht zelf en deel daarna jouw route.', () => {
                if (gameState.scenario) scenarioRunner.start(gameState);
            });
        } catch (error) {
            GameRunner.showTransitionScreen('Route niet beschikbaar', (error as Error).message, showIntroModal);
        }
        return;
    }
    const mode = params.get('start');
    if (mode === 'practice') {
        gameManager.startPracticeMode();
    } else if (mode === 'games') {
        gameManager.startGameMode();
    } else {
        await gameManager.startOrResumeGame();
    }
}
void openRequestedMode().catch(error => {
    console.error('Opstarten mislukt:', error);
    GameRunner.showTransitionScreen('Spel niet geladen', 'Probeer het opnieuw of kies een game uit de bestaande spelkeuze.', () => gameManager.startGameMode());
}).finally(() => { starting = false; });
