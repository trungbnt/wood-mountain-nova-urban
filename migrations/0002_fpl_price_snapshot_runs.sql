CREATE TABLE IF NOT EXISTS fpl_price_snapshot_runs (
  snapshot_date DATE PRIMARY KEY,
  player_count INTEGER NOT NULL CHECK (player_count > 0),
  completed_at TIMESTAMPTZ NOT NULL
);
