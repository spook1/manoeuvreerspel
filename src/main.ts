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

new UserBar(); // instantiated for DOM side-effects
AdminPanel.mount();
const render = new Render('simCanvas');
render.setGameState(gameState);
const gameManager = new GameManager();
gameManager.setupGlobalbindings();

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

    if (!isEdit) {
        camera.active = true;
        input.applyToBoat(gameState.boat);
        camera.update(gameState);

        // Physics
        Boat.updatePhysics(gameState);

        if (gameState.gameMode === 'game') {
            scenarioRunner.update(gameState, 16.666);
            GameRunner.checkGameOver();
        }
    } else if (isHarborEdit) {
        camera.active = true;
    } else {
        camera.active = false;
    }

    syncGameplayChrome();

    // Touch controls visibility
    touchUI.syncVisibility(gameState.gameMode);

    // Render
    render.draw(gameState);

    requestAnimationFrame(loop);
}


// Start loop
syncControlHint();
bindPlayHudMenuButton();
bindIntroModalDismiss();
showIntroModal();
requestAnimationFrame(loop);

async function openRequestedMode() {
    const mode = new URLSearchParams(window.location.search).get('start');
    if (mode === 'practice') {
        gameManager.startPracticeMode();
    } else if (mode === 'game') {
        await gameManager.fetchOfficialHarbors();
        await gameManager.refreshAllScenarios();
        await gameManager.startDefaultDemoGame();
    }
}
void openRequestedMode();