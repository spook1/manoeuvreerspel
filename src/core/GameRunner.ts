import { ApiClient } from './ApiClient';
import { gameState } from './GameState';
import { GameManager } from './GameManager';
import { scenarioRunner } from './ScenarioRunner';
import { camera } from './Camera';
import { showVoyagePanel } from '../ui/VoyagePanel';
import { GameProgress } from './GameProgress';

export class GameRunner {
    static activeGame: any = null;
    static currentIndex: number = 0;
    static gameManager: GameManager | null = null;
    static isPlaying: boolean = false;
    private static gameOverShown: boolean = false;
    private static replaying = false;
    private static loadId = 0;

    static get isTutorialSession(): boolean {
        return this.isPlaying && /tutorial/i.test(this.activeGame?.name ?? '');
    }

    static async start(gameId: number | string, manager: GameManager, replayIndex?: number) {
        const loadId = ++this.loadId;
        this.gameManager = manager;
        try {
            await manager.ready;
            const gameData = await ApiClient.getGame(Number(gameId));
            await manager.populateHarborSelector();
            if (loadId !== this.loadId) return true;
            this.activeGame = gameData;
            
            if (!this.activeGame.scenarios || this.activeGame.scenarios.length === 0) {
                this.activeGame = null;
                this.isPlaying = false;
                this.updateUI();
                alert("Deze game bevat geen scenario's.");
                return false;
            }

            const progress = GameProgress.forGame(gameData);
            this.replaying = replayIndex !== undefined;
            if (this.replaying && !progress.completed.includes(replayIndex!)) {
                this.activeGame = null;
                this.isPlaying = false;
                this.updateUI();
                this.refreshReplayOptions();
                manager.startGameMode();
                return true;
            }
            this.currentIndex = replayIndex ?? progress.index;
            if (!Number.isInteger(this.currentIndex) || this.currentIndex < 0 || this.currentIndex > gameData.scenarios.length) {
                this.currentIndex = 0;
            }
            if (this.currentIndex === gameData.scenarios.length) {
                this.activeGame = null;
                this.isPlaying = false;
                this.updateUI();
                this.refreshReplayOptions();
                manager.startGameMode();
                return true;
            }
            gameState.score = this.replaying ? (gameData.start_points ?? 100) : progress.score;
            this.isPlaying = true;
            this.gameOverShown = false;
            if (!this.replaying) GameProgress.save(gameData, this.currentIndex, gameState.score);
            this.updateUI();
            this.refreshReplayOptions();
            this.playCurrentScenario();
            return true;
        } catch(e) {
            if (loadId !== this.loadId) return true;
            this.isPlaying = false;
            this.activeGame = null;
            this.updateUI();
            console.error("Could not load game:", e);
            alert("Spel kon niet geladen worden.");
            return false;
        }
    }

    static refreshReplayOptions() {
        const group = document.getElementById('completedLevelsGroup');
        if (!group) return;
        group.replaceChildren();
        for (const level of GameProgress.completedLevels()) {
            const option = document.createElement('option');
            option.value = `repeat_${level.gameId}_${level.index}`;
            option.textContent = level.name;
            group.append(option);
        }
        group.hidden = !group.childElementCount;
    }

    static restartCurrentScenario() {
        // Remove points from collected goals before resetting those same goals.
        const coinPoints = scenarioRunner.coins.reduce((sum, coin) => sum + (coin.completed ? coin.data.value : 0), 0);
        const spotPoints = scenarioRunner.spots.reduce((sum, spot) => sum + (spot.completed ? spot.data.points : 0), 0);
        gameState.score -= coinPoints + spotPoints;
        if (!this.replaying) GameProgress.save(this.activeGame, this.currentIndex, gameState.score);
        this.playCurrentScenario();
    }

    static playCurrentScenario() {
        if (!this.activeGame || !this.isPlaying || !this.gameManager) return;

        if (this.currentIndex >= this.activeGame.scenarios.length) {
            this.endGame();
            return;
        }

        const raw = this.activeGame.scenarios[this.currentIndex];

        // Vertaal ruwe API-data naar het ScenarioData-formaat dat startScenario() verwacht.
        // De API geeft 'harbor_id' en 'json_data', maar startScenario() verwacht 'harborId', 'wind', etc.
        const sc = {
            id: String(raw.id),
            user_id: raw.user_id,
            name: raw.name,
            description: raw.description || '',
            instructions: raw.json_data?.instructions,
            harborId: raw.harbor
                ? (raw.harbor.is_official ? `official_${raw.harbor_id}` : `custom_${raw.harbor_id}`)
                : this.gameManager.harborIdForDatabaseId(raw.harbor_id),
            is_official: raw.is_official || false,
            wind: raw.json_data?.wind || { direction: 0, force: 0 },
            mooringSpots: raw.json_data?.mooringSpots || [],
            coins: raw.json_data?.coins || [],
            boatStart: raw.json_data?.boatStart,
            physics: raw.json_data?.physics,
            coinSettings: raw.json_data?.coinSettings,
            objectPenalties: raw.json_data?.objectPenalties
        };

        const title = `${this.activeGame.name} · ${this.currentIndex + 1}/${this.activeGame.scenarios.length}`;
        
        let desc = '';
        if (this.currentIndex === 0 && this.activeGame.description) {
            desc += `${this.activeGame.description}\n\n`;
        }
        
        const scDesc = this.getScenarioInstruction(sc);
        desc += `Opdracht (${sc.name}):\n${scDesc}`;

        scenarioRunner.reset();
        this.gameManager.startScenario(sc, true, { deferRunner: true, overview: true });
        this.updateUI();

        this.showTransitionScreen(title, desc, () => {
            // Override callbacks
            scenarioRunner.onComplete = () => this.onScenarioComplete();
            scenarioRunner.onFail = () => this.onScenarioFail();
            camera.waitForThrottleThenFollow();
            scenarioRunner.start(gameState);
        });
    }

    static getScenarioInstruction(sc: any): string {
        const isMobileInterface = window.matchMedia('(pointer: coarse), (max-width: 900px)').matches
            || navigator.maxTouchPoints > 0;
        const desktopText = sc.instructions?.desktop?.trim();
        const mobileText = sc.instructions?.mobile?.trim();
        const defaultText = sc.description?.trim();

        if (isMobileInterface) {
            return mobileText || desktopText || defaultText || 'Probeer alle opdrachten binnen de tijd te voltooien.';
        }
        return desktopText || defaultText || mobileText || 'Probeer alle opdrachten binnen de tijd te voltooien.';
    }

    static showTransitionScreen(title: string, desc: string, onContinue: () => void) {
        const modal = document.getElementById('messageModal');
        const titleEl = document.getElementById('msgModalTitle');
        const descEl = document.getElementById('msgModalText');
        
        if(modal && titleEl && descEl) {
            titleEl.textContent = title;
            descEl.textContent = desc;
            modal.style.display = 'flex';

            // Find the button (assuming there's only one button inside the modal for OK)
            const btn = modal.querySelector('button');
            if (btn) {
                const newBtn = btn.cloneNode(true) as HTMLButtonElement;
                btn.replaceWith(newBtn);
                newBtn.onclick = () => {
                    modal.style.display = 'none';
                    onContinue();
                };
            }
        } else {
            alert(`${title}\n\n${desc}`);
            onContinue();
        }
    }

    static onScenarioComplete() {
        if (!this.isPlaying) return;
        if (!this.replaying) GameProgress.save(this.activeGame, this.currentIndex + 1, gameState.score, this.currentIndex);
        this.refreshReplayOptions();
        const finishedGame = !this.replaying && this.currentIndex + 1 === this.activeGame.scenarios.length;
        const firstTutorial = this.currentIndex === 0 && this.isTutorialSession;
        showVoyagePanel({ title: finishedGame ? `${this.activeGame.name} afgerond` : 'Level voltooid!',
            explanation: finishedGame ? this.getEndMessage() : firstTutorial ? 'Dit is jouw gevaren route. Je kunt je route na ieder level delen, zodat iemand dezelfde opdracht kan proberen.' : undefined,
            next: this.replaying ? 'Terug naar spelkeuze' : this.currentIndex + 1 === this.activeGame.scenarios.length ? 'Verder spelen' : 'Volgende oefening', onContinue: () => {
                if (this.replaying) {
                    this.stop();
                    this.gameManager?.startGameMode();
                    return;
                }
                this.currentIndex++;
                this.playCurrentScenario();
            } });
    }

    static onScenarioFail() {
        if (!this.isPlaying) return;
        
        const penalty = 10;
        gameState.score -= penalty;

        if (gameState.score < 0) {
            this.showGameOver();
        } else {
            const status = document.getElementById('status');
            const box = document.getElementById('status-message-box');
            if (status && box) {
                status.textContent = `Scenario mislukt! Je verliest ${penalty} punten. Resterend: ${Math.floor(gameState.score)}`;
                status.style.color = '#ef4444';
                box.style.display = 'block';
                setTimeout(() => {
                    box.style.display = 'none';
                    this.gameManager?.resetCurrentLevel();
                    
                    // Re-override callbacks just in case reset breaks them
                    scenarioRunner.onComplete = () => this.onScenarioComplete();
                    scenarioRunner.onFail = () => this.onScenarioFail();
                }, 3000);
            }
        }
    }

    static checkGameOver() {
        if (!this.isPlaying || this.gameOverShown || gameState.score >= 0) return;
        this.showGameOver();
    }

    private static showGameOver() {
        if (this.gameOverShown) return;
        this.gameOverShown = true;
        this.isPlaying = false;
        if (!this.replaying) GameProgress.save(this.activeGame, 0, this.activeGame.start_points ?? 100);
        scenarioRunner.reset();
        this.updateUI();
        this.showTransitionScreen("💥 Game Over", "Je score is negatief. Game Over.", () => {
            this.stop();
        });
    }

    static getEndMessage(): string {
        const target = this.activeGame.target_points || 0;
        const result = gameState.score >= target
             ? `Gefeliciteerd! Je hebt het minimum doel van ${target} behaald met ${Math.floor(gameState.score)} punten!`
             : `Helaas! Je eindigde met ${Math.floor(gameState.score)} punten, maar je had er ${target} nodig.`;
        const message = this.activeGame.end_message?.trim()
            || (/tutorial/i.test(this.activeGame.name) ? 'Je hebt alle tutorialopdrachten afgerond. Bekijk en deel je route. Met Verder spelen kun je een volgend spel kiezen.' : 'Je hebt alle opdrachten van deze game afgerond.');
        return `${message}\n\n${result}`;
    }

    static endGame() {
        const tutorial = /tutorial/i.test(this.activeGame?.name ?? '');
        this.stop();
        if (tutorial && !ApiClient.isLoggedIn) {
            window.location.href = 'login.html?mode=register&return=games';
        } else {
            this.gameManager?.startGameMode();
        }
    }

    static stop(returnToPractice = true) {
        this.loadId++;
        this.isPlaying = false;
        this.gameOverShown = false;
        this.activeGame = null;
        this.updateUI();
        if (returnToPractice && this.gameManager) {
            this.gameManager.startPracticeMode();
        }
    }

    static updateUI() {
        const pill = document.getElementById('gameProgressPill');
        const display = document.getElementById('gameProgressDisplay');
        
        if (this.isPlaying && this.activeGame) {
            if (pill) pill.style.display = 'flex';
            if (display) display.textContent = `${this.currentIndex + 1}/${this.activeGame.scenarios.length}`;
        } else {
            if (pill) pill.style.display = 'none';
        }
    }
}
