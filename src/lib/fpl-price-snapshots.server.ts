import { dbSource, getSql } from "./db";
import { hasConsecutivePriceSnapshots } from "./fpl-price-refresh";

type SnapshotPlayer = { id: number; now_cost: number };

export type DailyPriceSnapshotStatus = "ready" | "waiting" | "stale" | "storage-unavailable";

export async function getDailyPriceChanges(expectedDate: string) {
  if (process.env.NODE_ENV === "production" && dbSource !== "neon") {
    return {
      status: "storage-unavailable" as const,
      latestDate: null,
      previousDate: null,
      changes: new Map<number, number>(),
    };
  }

  const sql = await getSql();
  const dates = await sql.query<{ snapshot_date: string }>(
    `SELECT run.snapshot_date::text AS snapshot_date
     FROM fpl_price_snapshot_runs AS run
     JOIN (
       SELECT snapshot_date, COUNT(*)::integer AS player_count
       FROM fpl_price_snapshots
       GROUP BY snapshot_date
     ) AS stored USING (snapshot_date)
     WHERE run.player_count = stored.player_count
     ORDER BY run.snapshot_date DESC
     LIMIT 2`,
  );
  const latestDate = dates[0]?.snapshot_date ?? null;
  const previousDate = dates[1]?.snapshot_date ?? null;

  if (!latestDate) {
    return {
      status: "waiting" as const,
      latestDate,
      previousDate,
      changes: new Map<number, number>(),
    };
  }

  if (latestDate !== expectedDate) {
    return {
      status: "stale" as const,
      latestDate,
      previousDate,
      changes: new Map<number, number>(),
    };
  }

  if (!hasConsecutivePriceSnapshots(latestDate, previousDate, expectedDate)) {
    return {
      status: dates.length < 2 ? ("waiting" as const) : ("stale" as const),
      latestDate,
      previousDate,
      changes: new Map<number, number>(),
    };
  }

  const rows = await sql.query<{ player_id: number; price_change: number }>(
    `SELECT latest.player_id, latest.price - previous.price AS price_change
     FROM fpl_price_snapshots AS latest
     JOIN fpl_price_snapshots AS previous USING (player_id)
     WHERE latest.snapshot_date = $1::date
       AND previous.snapshot_date = $2::date`,
    [latestDate, previousDate],
  );

  return {
    status: "ready" as const,
    latestDate,
    previousDate,
    changes: new Map(rows.map((row) => [row.player_id, row.price_change])),
  };
}

export async function saveDailyPriceSnapshot(date: string, players: SnapshotPlayer[]) {
  if (process.env.NODE_ENV === "production" && dbSource !== "neon") {
    throw new Error("A persistent Neon database is required for daily FPL price snapshots");
  }

  const sql = await getSql();
  if (!players.length) throw new Error("Cannot save an empty FPL price snapshot");

  const playerIds = players.map((player) => player.id);
  await sql.query(
    `DELETE FROM fpl_price_snapshots
     WHERE snapshot_date = $1::date
       AND NOT (player_id = ANY($2::integer[]))`,
    [date, playerIds],
  );

  const params: unknown[] = [];
  const values = players.map((player, index) => {
    const start = index * 3 + 1;
    params.push(date, player.id, player.now_cost);
    return `($${start}::date, $${start + 1}, $${start + 2})`;
  });
  params.push(players.length);

  await sql.query(
    `WITH written AS (
       INSERT INTO fpl_price_snapshots (snapshot_date, player_id, price)
       VALUES ${values.join(", ")}
       ON CONFLICT (snapshot_date, player_id)
       DO UPDATE SET price = EXCLUDED.price
       RETURNING player_id
     )
     INSERT INTO fpl_price_snapshot_runs (snapshot_date, player_count, completed_at)
     SELECT $1::date, COUNT(*)::integer, NOW()
     FROM written
     HAVING COUNT(*) = $${params.length}
     ON CONFLICT (snapshot_date)
     DO UPDATE SET player_count = EXCLUDED.player_count,
                   completed_at = EXCLUDED.completed_at`,
    params,
  );
}
