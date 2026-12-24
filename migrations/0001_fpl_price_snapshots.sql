CREATE TABLE IF NOT EXISTS fpl_price_snapshots (
  snapshot_date DATE NOT NULL,
  player_id INTEGER NOT NULL,
  price INTEGER NOT NULL,
  PRIMARY KEY (snapshot_date, player_id)
);

CREATE INDEX IF NOT EXISTS fpl_price_snapshots_date_idx
  ON fpl_price_snapshots (snapshot_date DESC);
