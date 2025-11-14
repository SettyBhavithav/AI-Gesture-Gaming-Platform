export interface Score {
    game: string;
    player: string;
    score: number;
    timestamp?: string;
}

export const api = {
    getScores: async (): Promise<Score[]> => {
        try {
            const res = await fetch('/api/scores');
            if (!res.ok) throw new Error('Failed to fetch scores');
            return await res.json();
        } catch (err) {
            console.error(err);
            return [];
        }
    },

    submitScore: async (game: string, player: string, score: number) => {
        try {
            const res = await fetch('/api/scores', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ game, player, score })
            });
            if (!res.ok) throw new Error('Failed to submit score');
            return await res.json();
        } catch (err) {
            console.error(err);
        }
    }
};
