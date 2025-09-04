// This file contains automated tests for our core logic using the Jest framework.
// It verifies that our assignment strategies are correct and that the snake
// draft is demonstrably more balanced.

import type { ScoredPlayer } from './player';
import { assignTeams, analyzeStrategy } from './logic';

// Create a predictable, mock dataset for our tests.
// This ensures our tests are fast and always produce the same result.
// The scores descend in a predictable way (100, 96, 92, etc.).
const mockPlayers: ScoredPlayer[] = Array.from({ length: 20 }, (_, i) => ({
    player_id: `player_${String(i + 1).padStart(2, '0')}`,
    engagementScore: 100 - i * 4,
    // The properties below are required to match the 'Player' type, but aren't used in these specific tests.
    historical_events_participated: 0,
    historical_event_engagements: 0,
    historical_points_earned: 0,
    historical_messages_sent: 0,
    days_active_last_30: 0,
}));

// A "describe" block groups related tests together.
describe('Team Assignment Strategies', () => {

    // Test 1: A basic sanity check to ensure the fundamentals are working.
    test('should assign every player and create teams of the correct size', () => {
        const numTeams = 4;
        const assignments = assignTeams(mockPlayers, numTeams, 'snake');

        // Property 1: Every single player must be assigned to a team.
        expect(assignments.size).toBe(mockPlayers.length);

        // Property 2: Team sizes should be perfectly balanced for this ideal dataset.
        const teamSizes = new Map<string, number>();
        assignments.forEach(teamId => {
            teamSizes.set(teamId, (teamSizes.get(teamId) || 0) + 1);
        });

        // Check that each team has the expected number of players (20 players / 4 teams = 5).
        teamSizes.forEach(size => {
            expect(size).toBe(mockPlayers.length / numTeams);
        });
    });

    // Test 2: This is our key "Property-Based Test".
    // It verifies our hypothesis that the snake draft is superior.
    test('PROPERTY: The "snake" draft should produce a more balanced result (lower std. deviation) than "round-robin"', () => {
        const numTeams = 4;

        // 1. Run both assignment strategies on the same sorted data.
        const snakeAssignments = assignTeams(mockPlayers, numTeams, 'snake');
        const roundRobinAssignments = assignTeams(mockPlayers, numTeams, 'round-robin');
        
        // 2. Analyze the statistical results of both outcomes.
        const snakeResult = analyzeStrategy('snake', snakeAssignments, mockPlayers);
        const roundRobinResult = analyzeStrategy('round-robin', roundRobinAssignments, mockPlayers);

        // (Optional) Log the results to the console when the test runs. This is helpful for debugging.
        console.log(`\n--- Test Log: Standard Deviation Comparison ---`);
        console.log(`Snake Draft Std. Dev:      ${snakeResult.stdDevOfAvgScores.toFixed(4)}`);
        console.log(`Round Robin Std. Dev:    ${roundRobinResult.stdDevOfAvgScores.toFixed(4)}`);
        console.log(`---------------------------------------------\n`);

        // 3. Assert the property. This is the core of the test.
        // We expect the snake draft's measure of imbalance (std. dev.) to be less than
        // or equal to the round-robin's. It should never be worse.
        expect(snakeResult.stdDevOfAvgScores).toBeLessThanOrEqual(roundRobinResult.stdDevOfAvgScores);
    });
});