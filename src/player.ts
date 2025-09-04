export interface Player {
    player_id: string;
    historical_events_participated: number;
    historical_event_engagements: number;
    historical_points_earned: number;
    historical_messages_sent: number;
    days_active_last_30: number;
}

export interface ScoredPlayer extends Player {
    engagementScore: number;
}