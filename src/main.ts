import yargs from 'yargs';
import { hideBin } from 'yargs/helpers';
import * as XLSX from 'xlsx';
import chalk from 'chalk';
import type { Player, ScoredPlayer } from './player';
import { 
    calculateEngagementScores, 
    assignTeams, 
    analyzeStrategy, 
    StrategyResult 
} from './logic';

const DATA_FILE_PATH = 'data/level_a_players.xlsx';

async function loadPlayers(filePath: string): Promise<Player[]> {
    try {
        const workbook = XLSX.readFile(filePath);
        const sheetName = workbook.SheetNames[0];
        if (!sheetName) throw new Error("The provided XLSX file contains no sheets.");
        const worksheet = workbook.Sheets[sheetName];
        if (!worksheet) throw new Error(`Could not find sheet with name "${sheetName}" in the file.`);
        return XLSX.utils.sheet_to_json<Player>(worksheet);
    } catch (error) {
        console.error(chalk.red(`Error: Could not read or parse the data file at '${filePath}'.`));
        console.error(error);
        process.exit(1);
    }
}

function createSparkline(value: number, max: number, width = 20): string {
    const percentage = max > 0 ? value / max : 0;
    const filledBlocks = Math.round(width * percentage);
    const emptyBlocks = width - filledBlocks;
    return chalk.green('█'.repeat(filledBlocks)) + chalk.gray('░'.repeat(emptyBlocks));
}

// The function now accepts the 'snakeAssignments' map as an argument.
function printFullReport(
    snakeResult: StrategyResult, 
    roundRobinResult: StrategyResult, 
    snakeAssignments: Map<string, string>
): void {
    console.log(chalk.yellowBright(`
                                        
    mmmm             mmmm            mm 
  ##""""#            ""##            ## 
 ##        "##  ###    ##       m###m## 
 ##  mmmm   ##m ##     ##      ##"  "## 
 ##  ""##    ####"     ##      ##    ## 
  ##mmm##     ###      ##mmm   "##mm### 
    """"      ##        """"     """ "" 
            ###                         
                                        
    `));
    console.log(chalk.bold.yellowBright('                  Team Re-Assignment Report\n'));

    console.log(chalk.cyan('┌' + '─'.repeat(50) + '┐'));
    console.log(chalk.cyan('│ ') + chalk.bold.white('Primary Method: Snake Draft Team Summary') + chalk.cyan(' '.repeat(9) + '│'));
    console.log(chalk.cyan('├' + '─'.repeat(50) + '┤'));
    const sortedSnakeTeams = Array.from(snakeResult.teamStats.entries()).sort();
    const maxAvgScore = Math.max(...Array.from(snakeResult.teamStats.values()).map(s => s.avgScore));
    for (const [teamId, data] of sortedSnakeTeams) {
        const teamInfo = `  ${chalk.white(teamId)}: Size: ${chalk.bold(data.size)}`;
        const scoreInfo = `Avg Score: ${chalk.bold.green(data.avgScore.toFixed(4))}`;
        const sparkline = createSparkline(data.avgScore, maxAvgScore);
        console.log(chalk.cyan('│') + teamInfo);
        console.log(chalk.cyan('│') + `    └─ ${scoreInfo} ${sparkline}`);
    }
    console.log(chalk.cyan('└' + '─'.repeat(50) + '┘\n'));

    console.log(chalk.bold.white('\nJustification for Fairness Stat:'));
    console.log(chalk.italic(
        "Our fairness stat is the 'Average Engagement Score'. A user can trust the shuffle when these average scores are very close, as it proves that no single team received an unfair concentration of the most engaged players."
    ));

    console.log(chalk.magenta('┌' + '─'.repeat(65) + '┐'));
    console.log(chalk.magenta('│ ') + chalk.bold.white('📊 Statistical Comparison of Assignment Strategies') + chalk.magenta(' '.repeat(16) + '│'));
    console.log(chalk.magenta('├' + '─'.repeat(20) + '┬' + '─'.repeat(25) + '┬' + '─'.repeat(18) + '┤'));
    console.log(chalk.magenta('│ ') + chalk.white('Strategy'.padEnd(18)) + chalk.magenta(' │ ') + chalk.white('Std. Dev. of Avg Scores'.padEnd(23)) + chalk.magenta(' │ ') + chalk.white('Score Range'.padEnd(16)) + chalk.magenta(' │'));
    console.log(chalk.magenta('├' + '─'.repeat(20) + '┼' + '─'.repeat(25) + '┼' + '─'.repeat(18) + '┤'));
    const winner = snakeResult.stdDevOfAvgScores <= roundRobinResult.stdDevOfAvgScores ? 'snake' : 'round-robin';
    const snakeLine = `│ ${'snake'.padEnd(18)} │ ${snakeResult.stdDevOfAvgScores.toFixed(4).padEnd(23)} │ ${snakeResult.scoreRange.toFixed(4).padEnd(16)} │`;
    const roundRobinLine = `│ ${'round-robin'.padEnd(18)} │ ${roundRobinResult.stdDevOfAvgScores.toFixed(4).padEnd(23)} │ ${roundRobinResult.scoreRange.toFixed(4).padEnd(16)} │`;
    console.log(winner === 'snake' ? chalk.bold.green(snakeLine + ' 🏆') : chalk.magenta(snakeLine));
    console.log(winner === 'round-robin' ? chalk.bold.green(roundRobinLine + ' 🏆') : chalk.magenta(roundRobinLine));
    console.log(chalk.magenta('└' + '─'.repeat(20) + '┴' + '─'.repeat(25) + '┴' + '─'.repeat(18) + '┘'));
    console.log(chalk.dim.italic('   Lower values for Std. Deviation and Score Range indicate better balance.\n'));
    
    console.log(chalk.bold.white('--- Full Player Assignments (Snake Draft) ---'));
    // The logic here is now correct because 'snakeAssignments' is available.
    snakeResult.teamStats.forEach((_, teamId) => {
        console.log(chalk.bold.cyan(`\n--- ${teamId} ---`));
        const playersInTeam = Array.from(snakeAssignments.entries())
            .filter(([_, t]) => t === teamId)
            .map(([p]) => p);
        console.log(chalk.dim(playersInTeam.join(', ')));
    });
}


async function main() {
    const argv = await yargs(hideBin(process.argv))
        .option('teams', { type: 'number', demandOption: true })
        .option('seed', { type: 'number' })
        .help().argv;
        
    const numTeams = argv.teams;
    const players = await loadPlayers(DATA_FILE_PATH);
    const scoredPlayers = calculateEngagementScores(players);
    const sortedPlayers = [...scoredPlayers].sort((a, b) => {
        if (b.engagementScore !== a.engagementScore) return b.engagementScore - a.engagementScore;
        return a.player_id.toString().localeCompare(b.player_id.toString());
    });
    const snakeAssignments = assignTeams(sortedPlayers, numTeams, 'snake');
    const roundRobinAssignments = assignTeams(sortedPlayers, numTeams, 'round-robin');
    const snakeResult = analyzeStrategy('snake', snakeAssignments, scoredPlayers);
    const roundRobinResult = analyzeStrategy('round-robin', roundRobinAssignments, scoredPlayers);
    
    // Pass the 'snakeAssignments' map into the function call.
    printFullReport(snakeResult, roundRobinResult, snakeAssignments);

    // Print the simple, machine-readable mapping exactly as required.
    console.log(chalk.bold.white('\n--- Required player_id -> new_team Mapping ---'));
    const sortedAssignments = Array.from(snakeAssignments.entries()).sort((a, b) => 
        a[0].localeCompare(b[0]) // Sort by player_id for consistent output
    );
    for (const [playerId, teamId] of sortedAssignments) {
        console.log(`${playerId} -> ${teamId}`);
    }
}

main();