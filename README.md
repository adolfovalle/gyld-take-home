# Gyld Mini Take-Home — Team Re-Assignment

This project provides a deterministic system to reassign players into balanced teams for a new season. The output includes a detailed per-team summary, a statistical comparison of assignment strategies, and the required raw player-to-team mappings.

## How to Run

1.  **Prerequisites:** Node.js (v18+) must be installed.
2.  **Install dependencies:** `npm install`
3.  **Run the script:**
    ```bash
    npm start -- --teams <number_of_teams>
    # Example for 3 teams:
    npm start -- --teams 3
    ```
4.  **Run tests (Optional):** To verify the balance logic: `npm test`

## Approach

The core of this system is to create a fair and transparent team shuffle. My approach is as follows:

1.  **Engagement Score:** A composite 'engagement score' is calculated for each player by normalizing and summing five key metrics from the Level A dataset. This provides a holistic view of a player's contribution.
2.  **Deterministic Sorting:** Players are sorted in descending order by their engagement score.
3.  **Snake Draft Assignment:** A "snake draft" method is used for assignment. This method distributes the highest-scoring players evenly and ensures team sizes are as close as possible.
4.  **Statistical Proof:** The script also generates assignments using a simpler "round-robin" method and provides a statistical comparison. The **Standard Deviation** of the average team scores is calculated for both methods, objectively proving that the Snake Draft produces more balanced teams.

## One Modeling Choice & Why

My key modeling choice was the composition of the **engagement score**. I chose to combine five different metrics (`events_participated`, `event_engagements`, `points_earned`, `messages_sent`, `days_active_last_30`) and normalize them using a min-max scale. This ensures that no single metric with a large scale (like points) can dominate the score. It treats different forms of engagement—recent activity, social interaction, and in-game success—as equally valuable components of a player's community contribution, leading to a more holistic and fair assessment.

## Tie-Break Rule & Seed Argument

-   **Tie-Break:** When two players have the exact same engagement score, they are sorted alphabetically by their `player_id` in ascending order for deterministic assignment.
-   **Seed Argument:** The script accepts an optional `--seed` argument to match the required run command format. However, because the entire assignment logic (scoring, sorting, and tie-breaking) is fully deterministic by design, no random processes are used, and the seed value is not needed.

## Assumptions

-   The input data file will be an `.xlsx` file located at `data/level_a_players.xlsx`.
-   The input file contains a sheet with the player data, and that sheet is the first one in the workbook.
-   The column headers in the input file match the expected fields defined in the `Player` interface.

## Security Note: `npm audit` Finding

Upon running `npm install`, a high-severity vulnerability was reported in the `xlsx` package. This vulnerability requires a maliciously crafted input file to be exploited. As this script is only intended for internal use with a trusted, company-provided data file, the risk is assessed as negligible for this specific context.

## Key Tradeoffs

-   Given the time limit, I focused on a robust Level A implementation with statistical validation rather than incorporating the Level B raw data logs.
-   The engagement score uses equal weighting for all metrics. A more complex version could allow for configurable weights.

## If I had more time, I would…

-   Incorporate Level B data to derive more nuanced features, such as player churn risk or social network centrality from message replies.
-   Containerize the application with Docker for perfectly reproducible builds.
-   Address the `xlsx` vulnerability by migrating to an alternative library like `exceljs` if this were a production application that handled external files.
-   Build a fun animation or simulation with graphics representing the teams.

---
-   **AI Usage:** Yes
-   **Time Spent:** 02:00