import { ApiClient } from '../core/ApiClient';
import { hasOfficialCurationAccess, canEditOwnedContent } from '../core/roles';

// Define Game Interface used for the builder
export interface GameData {
    id: string;
    name: string;
    description: string;
    end_message?: string;
    user_id?: number;
    scenarios: any[];
    is_public: boolean;
    is_official?: boolean;
    startPoints?: number;
    targetPoints?: number;
}

let activeGame: GameData = { id: 'new', name: '', description: '', scenarios: [], is_public: false, startPoints: 100, targetPoints: 80 };
let allScenarios: any[] = [];
let isAdmin = false;

export class GameBuilderController {

    static onExit: (() => void) | null = null;

    static async mount() {
        // Haal ALLE scenario's op (officieel + eigen) voor de beschikbare lijst
        try {
            if (ApiClient.isLoggedIn) {
                const officialRecs = await ApiClient.getOfficialScenarios();
                const myRecs = await ApiClient.getMyScenarios();
                const offIds = new Set(officialRecs.map((o: any) => String(o.id)));
                // Eigen scenario's die ook officieel zijn samenvoegen via de map (deduplicate op id)
                const customOnly = myRecs.filter((s: any) => !offIds.has(String(s.id)));

                const map = new Map<string | number, any>();
                // Standaardscenario's krijgen is_official vlag zodat de UI ze correct labelt
                [...officialRecs.map((s: any) => ({...s, is_official: true})), ...customOnly]
                    .forEach(s => map.set(String(s.id), s));
                allScenarios = Array.from(map.values());
            }
        } catch (e) {
            console.error('Kon scenario\'s niet laden voor Game Builder:', e);
        }

        this.renderAvailableScenarios();
        this.renderSelectedScenarios();

        // Bind Search
        const searchInput = document.getElementById('gbSearchInput') as HTMLInputElement;
        if (searchInput) {
            searchInput.oninput = () => this.renderAvailableScenarios(searchInput.value);
        }

        // Fetch user context for admin rights
        try {
            if (ApiClient.isLoggedIn) {
                const user = await ApiClient.getUser();
                isAdmin = hasOfficialCurationAccess(user.role);
            }
        } catch (e) { }

        // Bind Save
        const bSave = document.getElementById('gbSaveBtn');
        if (bSave) bSave.onclick = () => this.saveGame();
        const bSaveCopy = document.getElementById('gbSaveCopyBtn');
        if (bSaveCopy) bSaveCopy.onclick = () => this.saveGame(true);
        const previewEndMessage = document.getElementById('gbPreviewEndMessageBtn');
        if (previewEndMessage) previewEndMessage.onclick = () => this.previewEndMessage();

        // Bind Exit
        const bExit = document.getElementById('gbExitBtn');
        if (bExit) {
            bExit.onclick = () => (window as any).openMainMenu();
        }

        // Bind delete & mark official
        const btnDelete = document.getElementById('gbDeleteBtn');
        if (btnDelete) btnDelete.onclick = () => this.deleteGame();

        const btnOfficial = document.getElementById('gbToggleOfficialBtn');
        if (btnOfficial) btnOfficial.onclick = () => this.toggleOfficial();
    }

    static async show(gameId: string | number = 'new') {
        isAdmin = hasOfficialCurationAccess((window as any)._currentUser?.role);
        const overlay = document.getElementById('gameBuilderOverlay');
        if (overlay) overlay.style.display = 'flex';

        if (gameId === 'new') {
            activeGame = { id: 'new', name: '', description: '', scenarios: [], is_public: false, startPoints: 100, targetPoints: 80 };
        } else {
            try {
                const btn = document.getElementById('gbSaveBtn');
                if (btn) btn.textContent = '⏳ Laden...';

                const dbGame = await ApiClient.getGame(Number(gameId));
                activeGame = {
                    id: dbGame.id.toString(),
                    name: dbGame.name,
                    description: dbGame.description || '',
                    end_message: dbGame.end_message || '',
                    user_id: dbGame.user_id,
                    scenarios: dbGame.scenarios || [],
                    is_public: dbGame.is_public || false,
                    is_official: dbGame.is_official || false,
                    startPoints: dbGame.start_points !== undefined ? dbGame.start_points : 100,
                    targetPoints: dbGame.target_points !== undefined ? dbGame.target_points : 80
                };
            } catch (e: any) {
                alert("Game kon niet in de editor geladen worden.");
                activeGame = { id: 'new', name: '', description: '', scenarios: [], is_public: false, startPoints: 100, targetPoints: 80 };
            }
        }

        // Populate game selector
        const selector = document.getElementById('gbGameSelector') as HTMLSelectElement | null;
        if (selector) {
            try {
                let html = '<option value="new">➕ Nieuwe Game Maken</option>';
                if (ApiClient.isLoggedIn) {
                    const offGames = await ApiClient.getOfficialGames();
                    const myGames = await ApiClient.getMyGames();
                    const offIds = new Set(offGames.map((g: any) => g.id));
                    const myFiltered = myGames.filter((g: any) => !offIds.has(g.id));

                    if (offGames.length > 0) {
                        html += '<optgroup label="⭐ Standaard Games">' + offGames.map((g: any) => `<option value="${g.id}">⭐ ${g.name}</option>`).join('') + '</optgroup>';
                    }
                    if (myFiltered.length > 0) {
                        html += '<optgroup label="Mijn Games">' + myFiltered.map((g: any) => `<option value="${g.id}">${g.name}</option>`).join('') + '</optgroup>';
                    }
                }
                selector.innerHTML = html;
                selector.value = activeGame.id;
            } catch (e) {
                console.error("Kon games niet laden voor selector", e);
            }

            selector.onchange = () => {
                this.show(selector.value);
            };
        }

        (document.getElementById('gbGameNameInput') as HTMLInputElement).value = activeGame.name;
        (document.getElementById('gbGameDescInput') as HTMLTextAreaElement).value = activeGame.description;
        (document.getElementById('gbGameEndMessageInput') as HTMLTextAreaElement).value = activeGame.end_message ?? '';
        (document.getElementById('gbStartPointsInput') as HTMLInputElement).value = activeGame.startPoints?.toString() || '100';
        (document.getElementById('gbTargetPointsInput') as HTMLInputElement).value = activeGame.targetPoints?.toString() || '80';

        const btnDelete = document.getElementById('gbDeleteBtn');
        if (btnDelete) btnDelete.style.display = activeGame.id !== 'new' && this.canEditGame() ? 'block' : 'none';

        const btnOfficial = document.getElementById('gbToggleOfficialBtn');
        if (btnOfficial) {
            btnOfficial.style.display = (isAdmin && activeGame.id !== 'new') ? 'block' : 'none';
            btnOfficial.style.backgroundColor = activeGame.is_official ? '#22c55e' : '#a855f7';
        }

        const bSave = document.getElementById('gbSaveBtn');
        if (bSave) {
            bSave.textContent = '💾 Game Opslaan';
            (bSave as HTMLButtonElement).disabled = !this.canEditGame();
        }
        const ownershipHint = document.getElementById('gbOwnershipHint');
        if (ownershipHint) {
            ownershipHint.hidden = this.canEditGame();
            ownershipHint.textContent = 'Deze game is van een andere maker. Gebruik Kopie opslaan voor een eigen versie. Het origineel wijzigen vraagt eigenaars- of beheerdersrechten.';
        }

        this.mount();
    }

    static hide(options: { skipOnExit?: boolean } = {}) {
        const overlay = document.getElementById('gameBuilderOverlay');
        if (overlay) overlay.style.display = 'none';

        // Let GameManager refresh
        if ((window as any).refreshGames) (window as any).refreshGames();

        if (!options.skipOnExit && this.onExit) this.onExit();
    }

    static renderAvailableScenarios(filter: string = '') {
        const container = document.getElementById('gbAvailableScenariosList');
        if (!container) return;

        container.innerHTML = '';
        const f = filter.toLowerCase();

        const visible = allScenarios.filter(s => s.name.toLowerCase().includes(f));

        if (visible.length === 0) {
            container.innerHTML = `<div style="text-align:center; padding:20px; color:#64748b; font-size:13px;">Geen scenario's beschikbaar</div>`;
            return;
        }

        visible.forEach(scen => {
            const el = document.createElement('div');
            el.style.cssText = `background:rgba(15,23,42,0.8); border:1px solid #334155; padding:8px 12px; border-radius:6px; cursor:pointer; display:flex; justify-content:space-between; align-items:center; transition:background 0.2s;`;
            el.innerHTML = `
                <div>
                    <div style="font-size:13px; color:#e2e8f0; font-weight:bold;">${scen.name}</div>
                    <div style="font-size:10px; color:#94a3b8;">${scen.is_official ? '⭐ Standaard Scenario' : 'Mijn Scenario'}</div>
                </div>
                <div style="font-size:16px;">➕</div>
            `;
            el.addEventListener('mouseover', () => el.style.background = 'rgba(30,41,59,0.9)');
            el.addEventListener('mouseout', () => el.style.background = 'rgba(15,23,42,0.8)');
            el.onclick = () => {
                activeGame.scenarios.push(scen);
                this.renderSelectedScenarios();
            };
            container.appendChild(el);
        });
    }

    static renderSelectedScenarios() {
        const container = document.getElementById('gbSelectedScenariosList');
        if (!container) return;

        if (activeGame.scenarios.length === 0) {
            container.innerHTML = `
                <div id="gbEmptyState" style="text-align:center; padding:40px 20px; border:2px dashed #334155; border-radius:8px; color:#64748b;">
                    Voeg scenario's toe uit de linker menubalk om je game-reeks te bouwen.
                </div>
            `;
            return;
        }

        container.innerHTML = '';
        activeGame.scenarios.forEach((scen, index) => {
            const el = document.createElement('div');
            el.style.cssText = `background:rgba(30,41,59,0.9); border:1px solid #475569; padding:12px; border-radius:6px; display:flex; align-items:center; justify-content:space-between;`;

            el.innerHTML = `
                <div style="display:flex; align-items:center; gap:12px;">
                    <div style="background:#3b82f6; width:24px; height:24px; border-radius:50%; color:white; font-size:12px; font-weight:bold; display:flex; align-items:center; justify-content:center;">${index + 1}</div>
                    <div>
                        <div style="font-size:14px; color:#e2e8f0; font-weight:bold;">${scen.name}</div>
                        <div style="font-size:11px; color:#94a3b8;">Scenario ID: ${scen.id}</div>
                    </div>
                </div>
                <div style="display:flex; gap:6px;">
                    <button class="up-btn" style="background:transparent; border:none; cursor:pointer; color:#94a3b8; font-size:16px;">⬆️</button>
                    <button class="down-btn" style="background:transparent; border:none; cursor:pointer; color:#94a3b8; font-size:16px;">⬇️</button>
                    <button class="del-btn" style="background:transparent; border:none; cursor:pointer; color:#ef4444; font-size:16px; margin-left:8px;">🗑️</button>
                </div>
            `;

            const btnUp = el.querySelector('.up-btn') as HTMLButtonElement;
            const btnDown = el.querySelector('.down-btn') as HTMLButtonElement;
            const btnDel = el.querySelector('.del-btn') as HTMLButtonElement;

            if (index === 0) btnUp.style.opacity = '0.2';
            else btnUp.onclick = () => this.moveScenario(index, -1);

            if (index === activeGame.scenarios.length - 1) btnDown.style.opacity = '0.2';
            else btnDown.onclick = () => this.moveScenario(index, 1);

            btnDel.onclick = () => {
                activeGame.scenarios.splice(index, 1);
                this.renderSelectedScenarios();
            };

            container.appendChild(el);
        });
    }

    static moveScenario(index: number, diff: number) {
        const item = activeGame.scenarios.splice(index, 1)[0];
        activeGame.scenarios.splice(index + diff, 0, item);
        this.renderSelectedScenarios();
    }

    private static previewEndMessage() {
        const message = (document.getElementById('gbGameEndMessageInput') as HTMLTextAreaElement).value.trim();
        if (!message) {
            alert('Vul een afsluitende boodschap in om die te bekijken.');
            return;
        }
        const dialog = document.createElement('dialog');
        dialog.className = 'voyage-dialog ui-dialog';
        dialog.setAttribute('aria-label', 'Voorbeeld van de afsluitende boodschap');
        const heading = document.createElement('h2');
        heading.textContent = 'Afsluitende boodschap';
        const text = document.createElement('p');
        text.className = 'voyage-explanation';
        text.textContent = message;
        const close = document.createElement('button');
        close.className = 'ui-button ui-button-primary';
        close.textContent = 'Terug naar de gamebuilder';
        close.onclick = () => dialog.close();
        dialog.addEventListener('close', () => dialog.remove());
        dialog.append(heading, text, close);
        document.body.append(dialog);
        dialog.showModal();
    }

    private static canEditGame(): boolean {
        const user = (window as any)._currentUser;
        return activeGame.id === 'new' || canEditOwnedContent(user, activeGame.user_id);
    }

    static async saveGame(saveAsCopy: boolean = false) {
        if (!saveAsCopy && !this.canEditGame()) {
            alert('Gebruik Kopie opslaan voor een eigen versie van deze game.');
            return;
        }
        const nameInput = document.getElementById('gbGameNameInput') as HTMLInputElement;
        const descInput = document.getElementById('gbGameDescInput') as HTMLTextAreaElement;
        const endMessageInput = document.getElementById('gbGameEndMessageInput') as HTMLTextAreaElement;
        const startPointsInput = document.getElementById('gbStartPointsInput') as HTMLInputElement | null;
        const targetPointsInput = document.getElementById('gbTargetPointsInput') as HTMLInputElement | null;

        if (!nameInput.value.trim()) {
            alert('Geef je game een naam!');
            return;
        }

        let name = nameInput.value.trim();
        if (saveAsCopy) {
            const copyName = window.prompt('Naam voor de gamekopie:', `${name} kopie`);
            if (copyName === null) return;
            name = copyName.trim() || `${name} kopie`;
            nameInput.value = name;
        }

        let targetDbId: number | null = !saveAsCopy && activeGame.id !== 'new' ? Number(activeGame.id) : null;
        if (!Number.isFinite(targetDbId)) targetDbId = null;

        // Alleen nieuwe games of expliciete kopieen controleren op naam. Bestaande games worden op ID bijgewerkt.
        try {
            if (ApiClient.isLoggedIn) {
                const myGames = await ApiClient.getMyGames();
                // Vind game met exact deze naam
                const existingGame = myGames.find((g: any) => g.name.toLowerCase() === name.toLowerCase());

                if (!targetDbId && existingGame && !saveAsCopy) {
                    const confirmOverwrite = confirm(`Je hebt al een game met de naam "${existingGame.name}".\nWeet je zeker dat je deze wilt overschrijven met de huidige reeks?`);
                    if (!confirmOverwrite) {
                        return; // Cancelled
                    } else {
                        // User wants to overwrite
                        targetDbId = Number(existingGame.id);
                        activeGame.id = String(existingGame.id);
                    }
                } else if (!targetDbId && !saveAsCopy) {
                    targetDbId = null; // Nieuwe game (heeft deze unieke naam nog niet)
                }
            }
        } catch (e) {
            console.error("Kon bestaande games niet verifiëren", e);
        }

        if (activeGame.scenarios.length === 0) {
            alert('Voeg ten minste één scenario toe!');
            return;
        }

        const description = descInput.value;
        const readPoints = (input: HTMLInputElement | null, fallback: number) => {
            const value = Number.parseInt(input?.value ?? '', 10);
            return Number.isFinite(value) && value >= 0 ? value : fallback;
        };
        const startPoints = readPoints(startPointsInput, activeGame.startPoints ?? 100);
        const targetPoints = readPoints(targetPointsInput, activeGame.targetPoints ?? 80);
        activeGame.startPoints = startPoints;
        activeGame.targetPoints = targetPoints;

        const validIds = activeGame.scenarios.map(scenario => Number(scenario.id));
        if (validIds.some(id => !Number.isInteger(id) || id <= 0)) {
            alert('Sla alle opdrachten eerst op voordat je deze game opslaat.');
            return;
        }

        const payload = {
            name: name,
            description: description,
            end_message: endMessageInput.value.trim() || null,
            is_public: saveAsCopy ? false : activeGame.is_public,
            scenario_ids: validIds,
            start_points: startPoints,
            target_points: targetPoints
        };

        const btn = document.getElementById(saveAsCopy ? 'gbSaveCopyBtn' : 'gbSaveBtn');
        if (btn) btn.textContent = '⏳ ...';

        try {
            if (!targetDbId) {
                await ApiClient.saveGame(payload);
            } else {
                await ApiClient.updateGame(targetDbId, payload);
            }
            if (btn) btn.textContent = '✅ Opgeslagen';
            setTimeout(() => {
                if (btn) btn.textContent = saveAsCopy ? 'Kopie opslaan' : '💾 Game Opslaan';
                this.hide();
            }, 1000);
        } catch (e: any) {
            alert('Mislukt: ' + e.message);
            if (btn) btn.textContent = saveAsCopy ? 'Kopie opslaan' : '💾 Game Opslaan';
        }
    }

    static async deleteGame() {
        if (activeGame.id === 'new') return;
        if (!confirm("Weet je zeker dat je deze game wilt verwijderen?")) return;

        try {
            await ApiClient.deleteGame(Number(activeGame.id));
            alert("Game verwijderd!");
            this.hide();
        } catch (e: any) {
            alert("Verwijderen mislukt: " + e.message);
        }
    }

    static async toggleOfficial() {
        if (activeGame.id === 'new') return;

        try {
            const res = await ApiClient.toggleOfficialGame(Number(activeGame.id));
            if (res.game) {
                activeGame.is_official = res.game.is_official;
                const btnOfficial = document.getElementById('gbToggleOfficialBtn');
                if (btnOfficial) {
                    btnOfficial.style.backgroundColor = activeGame.is_official ? '#22c55e' : '#a855f7';
                }
            }
        } catch (e: any) {
            alert("Status veranderen mislukt: " + e.message);
        }
    }
}
