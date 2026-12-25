import assert from "node:assert/strict";
import test from "node:test";
import type { AchievementData } from "@/lib/fpl";
import { buildAwardSummary } from "./achievement-awards.ts";

const sample: AchievementData = {
  events: [1, 2, 3, 4, 5].map((id) => ({
    id,
    name: `Gameweek ${id}`,
    finished: id <= 4,
    is_current: id === 5,
    is_next: false,
    deadline_time: "2026-01-01T00:00:00Z",
    average_entry_score: 60,
  })),
  teams: [
    { entry: 1, name: "Alpha", manager: "A", rank: 1, chipsUsed: 2, usedTripleCaptain: true, usedBenchBoost: true, tripleCaptainPoints: 60, tripleCaptainBestPoints: 36, tripleCaptainBestEvents: [3], benchBoostPoints: 18 },
    { entry: 2, name: "Bravo", manager: "B", rank: 2, chipsUsed: 1, usedTripleCaptain: true, usedBenchBoost: true, tripleCaptainPoints: 60, tripleCaptainBestPoints: 40, tripleCaptainBestEvents: [4], benchBoostPoints: 18 },
    { entry: 3, name: "Charlie", manager: "C", rank: 3, chipsUsed: 0, usedTripleCaptain: false, usedBenchBoost: false, tripleCaptainPoints: 0, tripleCaptainBestPoints: 0, tripleCaptainBestEvents: [], benchBoostPoints: 0 },
  ],
  matches: [
    { id: 1, event: 1, entry_1_entry: 1, entry_1_name: "Alpha", entry_1_player_name: "A", entry_1_points: 80, entry_2_entry: 2, entry_2_name: "Bravo", entry_2_player_name: "B", entry_2_points: 70, entry_1_win: 1, entry_1_draw: 0, entry_1_loss: 0 },
    { id: 2, event: 1, entry_1_entry: 3, entry_1_name: "Charlie", entry_1_player_name: "C", entry_1_points: 60, entry_2_entry: 1, entry_2_name: "Alpha", entry_2_player_name: "A", entry_2_points: 80, entry_1_win: 0, entry_1_draw: 0, entry_1_loss: 1 },
    { id: 3, event: 2, entry_1_entry: 2, entry_1_name: "Bravo", entry_1_player_name: "B", entry_1_points: 90, entry_2_entry: 3, entry_2_name: "Charlie", entry_2_player_name: "C", entry_2_points: 50, entry_1_win: 1, entry_1_draw: 0, entry_1_loss: 0 },
    { id: 4, event: 2, entry_1_entry: 1, entry_1_name: "Alpha", entry_1_player_name: "A", entry_1_points: 75, entry_2_entry: 2, entry_2_name: "Bravo", entry_2_player_name: "B", entry_2_points: 90, entry_1_win: 0, entry_1_draw: 0, entry_1_loss: 1 },
    { id: 5, event: 3, entry_1_entry: 1, entry_1_name: "Alpha", entry_1_player_name: "A", entry_1_points: 95, entry_2_entry: 3, entry_2_name: "Charlie", entry_2_player_name: "C", entry_2_points: 65, entry_1_win: 1, entry_1_draw: 0, entry_1_loss: 0 },
    { id: 6, event: 3, entry_1_entry: 2, entry_1_name: "Bravo", entry_1_player_name: "B", entry_1_points: 85, entry_2_entry: 1, entry_2_name: "Alpha", entry_2_player_name: "A", entry_2_points: 95, entry_1_win: 0, entry_1_draw: 0, entry_1_loss: 1 },
    { id: 7, event: 4, entry_1_entry: 2, entry_1_name: "Bravo", entry_1_player_name: "B", entry_1_points: 100, entry_2_entry: 1, entry_2_name: "Alpha", entry_2_player_name: "A", entry_2_points: 70, entry_1_win: 1, entry_1_draw: 0, entry_1_loss: 0 },
    { id: 8, event: 4, entry_1_entry: 3, entry_1_name: "Charlie", entry_1_player_name: "C", entry_1_points: 65, entry_2_entry: 2, entry_2_name: "Bravo", entry_2_player_name: "B", entry_2_points: 100, entry_1_win: 0, entry_1_draw: 0, entry_1_loss: 1 },
  ],
};

test("builds completed Gameweek winners and two paid places per completed Serie", () => {
  const summary = buildAwardSummary(sample);

  assert.equal(summary.weeks.length, 4);
  assert.deepEqual(summary.weeks.map((row) => row.winner.name), ["Alpha", "Bravo", "Alpha", "Bravo"]);
  assert.equal(summary.series.length, 1);
  assert.equal(summary.series[0].first.name, "Bravo");
  assert.equal(summary.series[0].second.name, "Alpha");
});

test("adds provisional season and CocoChip prizes to the 20-team money ranking", () => {
  const summary = buildAwardSummary(sample);

  assert.deepEqual(summary.chips.map((award) => award.teams.map((team) => team.name)), [
    ["Charlie"],
    ["Alpha", "Bravo"],
    ["Alpha", "Bravo"],
  ]);
  assert.equal(summary.chips[2].measure, 18);
  assert.equal(summary.chips[1].prizePerTeam, 50_000);
  assert.equal(summary.chips[2].prizePerTeam, 50_000);
  assert.equal(summary.leaderboard.length, 3);
  assert.ok(summary.leaderboard.every((row, index, rows) => index === 0 || rows[index - 1].total >= row.total));
  assert.equal(summary.leaderboard[0].team.name, "Alpha");
  assert.equal(summary.leaderboard[0].confirmed, 120_000);
  assert.equal(summary.leaderboard[0].provisional, 1_200_000);
  assert.equal(summary.leaderboard[0].total, 1_320_000);
});
