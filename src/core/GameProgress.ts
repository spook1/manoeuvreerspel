interface ProgressGame {
    id: number | string;
    start_points?: number;
    scenarios: { id: number | string; name: string }[];
}

interface SavedGame {
    index: number;
    score: number;
    levels: { id: string; name: string }[];
    completed: number[];
}

interface SavedProgress {
    lastGameId: number | null;
    games: Record<string, SavedGame>;
}

export class GameProgress {
    private static key() {
        const userId = (window as any)._currentUser?.id;
        return `manoeuvreerspel.progress.v1.${userId ? `user-${userId}` : 'guest'}`;
    }

    private static read(): SavedProgress {
        try {
            const data = JSON.parse(localStorage.getItem(this.key()) ?? 'null');
            if (data && Number.isInteger(data.lastGameId) && data.lastGameId > 0
                && data.games && typeof data.games === 'object' && !Array.isArray(data.games)) {
                return data;
            }
        } catch {
            // Playing remains possible when browser storage is unavailable or invalid.
        }
        return { lastGameId: null, games: {} };
    }

    static get lastGameId() {
        return this.read().lastGameId;
    }

    static adoptGuestProgress(userId: number | string) {
        try {
            const userKey = `manoeuvreerspel.progress.v1.user-${userId}`;
            const guest = localStorage.getItem('manoeuvreerspel.progress.v1.guest');
            if (guest && !localStorage.getItem(userKey)) localStorage.setItem(userKey, guest);
        } catch {
            // Account creation must succeed even when local storage is unavailable.
        }
    }

    static forGame(game: ProgressGame): SavedGame {
        const saved = this.read().games[String(game.id)];
        const levels = game.scenarios.map(level => ({ id: String(level.id), name: level.name }));
        const sameOrder = Array.isArray(saved?.levels) && saved.levels.length === levels.length
            && saved.levels.every((level, index) => level?.id === levels[index].id);
        if (sameOrder && Number.isInteger(saved.index) && saved.index >= 0 && saved.index <= levels.length
            && Number.isFinite(saved.score) && Array.isArray(saved.completed)) {
            return { ...saved, levels, completed: saved.completed.filter(index => Number.isInteger(index) && index >= 0 && index < levels.length) };
        }
        return { index: 0, score: game.start_points ?? 100, levels, completed: [] };
    }

    static save(game: ProgressGame, index: number, score: number, completedIndex?: number) {
        const progress = this.read();
        const saved = this.forGame(game);
        saved.index = index;
        saved.score = score;
        if (completedIndex !== undefined && !saved.completed.includes(completedIndex)) saved.completed.push(completedIndex);
        progress.lastGameId = Number(game.id);
        progress.games[String(game.id)] = saved;
        try {
            localStorage.setItem(this.key(), JSON.stringify(progress));
        } catch {
            // Storage restrictions must not interrupt a lesson.
        }
    }

    static completedLevels() {
        const levels: { gameId: number; index: number; name: string }[] = [];
        for (const [gameId, saved] of Object.entries(this.read().games)) {
            if (!Number.isInteger(Number(gameId)) || !Array.isArray(saved?.levels) || !Array.isArray(saved.completed)) continue;
            for (const index of saved.completed) {
                const level = saved.levels[index];
                if (Number.isInteger(index) && level && typeof level.name === 'string') {
                    levels.push({ gameId: Number(gameId), index, name: level.name });
                }
            }
        }
        return levels;
    }
}
