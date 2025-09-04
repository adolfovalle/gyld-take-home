import type { Player, ScoredPlayer } from './player';

// --- TYPE DEFINITIONS for our analysis results ---

export interface TeamStats {
    size: number;
    avgScore: number;
    totalScore: number;
}

export interface StrategyResult {
    strategyName: string;
    stdDevOfAvgScores: number;
    scoreRange: number;
    teamStats: Map<string, TeamStats>;
}

// --- CORE LOGIC FUNCTIONS ---

export function calculateStdDev(arr: number[]): number {
    if (arr.length === 0) return 0;
    const mean = arr.reduce((acc, val) => acc + val, 0) / arr.length;
    const squaredDiffs = arr.map(val => Math.pow(val - mean, 2));
    const avgSquaredDiff = squaredDiffs.reduce((acc, val) => acc + val, 0) / arr.length;
    return Math.sqrt(avgSquaredDiff);
}

export function calculateEngagementScores(players: Player[]): ScoredPlayer[] {
    const features: (keyof Player)[] = [
        'historical_events_participated',
        'historical_event_engagements',
        'historical_points_earned',
        'historical_messages_sent',
        'days_active_last_30'
    ];

    const minMax: Record<string, { min: number; max: number }> = {};
    for (const feature of features) {
        const values = players.map(p => Number(p[feature])).filter(v => !isNaN(v));
        if (values.length > 0) {
            minMax[feature] = { min: Math.min(...values), max: Math.max(...values) };
        }
    }

    return players.map(player => {
        let score = 0;
        for (const feature of features) {
            const minMaxForFeature = minMax[feature];

            // We must check that the min/max values exist before using them.
            if (minMaxForFeature) {
                const { min, max } = minMaxForFeature;
                const value = Number(player[feature]);
                let normalized = 0;
                if (max - min > 0 && !isNaN(value)) {
                    normalized = (value - min) / (max - min);
                }
                score += normalized;
            }
            // If minMaxForFeature is undefined, we add 0 to the score, which is safe.
        }
        return { ...player, engagementScore: score };
    });
}

export function assignTeams(
    sortedPlayers: ScoredPlayer[], 
    numTeams: number, 
    strategy: 'snake' | 'round-robin'
): Map<string, string> {
    const assignments = new Map<string, string>();

    if (strategy === 'snake') {
        let teamIndex = 0;
        let direction = 1;
        sortedPlayers.forEach(player => {
            const teamId = `team_${teamIndex + 1}`;
            assignments.set(player.player_id.toString(), teamId);
            teamIndex += direction;
            if (teamIndex >= numTeams) {
                direction = -1;
                teamIndex = numTeams - 1;
            } else if (teamIndex < 0) {
                direction = 1;
                teamIndex = 0;
            }
        });
    } else if (strategy === 'round-robin') {
        sortedPlayers.forEach((player, index) => {
            const teamIndex = index % numTeams;
            const teamId = `team_${teamIndex + 1}`;
            assignments.set(player.player_id.toString(), teamId);
        });
    }

    return assignments;
}

export function analyzeStrategy(
    strategyName: 'snake' | 'round-robin',
    assignments: Map<string, string>, 
    scoredPlayers: ScoredPlayer[]
): StrategyResult {
    const teamsData = new Map<string, ScoredPlayer[]>();
    assignments.forEach((teamId) => {
        if (!teamsData.has(teamId)) teamsData.set(teamId, []);
    });

    scoredPlayers.forEach(player => {
        const teamId = assignments.get(player.player_id.toString());
        if (teamId) {
            teamsData.get(teamId)!.push(player);
        }
    });

    const teamStats = new Map<string, TeamStats>();
    teamsData.forEach((players, teamId) => {
        const totalScore = players.reduce((sum, p) => sum + p.engagementScore, 0);
        const size = players.length;
        teamStats.set(teamId, {
            size: size,
            totalScore: totalScore,
            avgScore: size > 0 ? totalScore / size : 0,
        });
    });

    const avgScores = Array.from(teamStats.values()).map(s => s.avgScore);
    const stdDevOfAvgScores = calculateStdDev(avgScores);
    const scoreRange = avgScores.length > 0 ? Math.max(...avgScores) - Math.min(...avgScores) : 0;

    return { strategyName, stdDevOfAvgScores, scoreRange, teamStats };
}