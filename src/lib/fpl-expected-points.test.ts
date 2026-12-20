import assert from "node:assert/strict";
import test from "node:test";
import {
  projectExpectedPoints,
  type ExpectedPointFixture,
  type ExpectedPointPlayerMetrics,
  type ExpectedPointRecentStats,
} from "./fpl-expected-points.ts";

const player: ExpectedPointPlayerMetrics = {
  position: 4,
  minutes: 90,
  starts: 1,
  expectedGoals: 0.5,
  expectedGoalsPer90: 0.5,
  expectedAssists: 0.2,
  expectedAssistsPer90: 0.2,
  expectedGoalsConceded: 0,
  expectedGoalsConcededPer90: 0,
  saves: 0,
  savesPer90: 0,
  penaltiesSaved: 0,
  bonus: 0,
  defensiveContributionPer90: 0,
  ownGoals: 0,
  penaltiesMissed: 0,
  yellowCards: 0,
  redCards: 0,
  chanceOfPlayingNextRound: null,
  status: "a",
};

const history: ExpectedPointRecentStats = {
  seasonFixtures: 1,
  recentFixtures: 0,
  recentMinutes: 0,
  recentAppearances: 0,
  recentSixtyMinuteAppearances: 0,
};

const neutralFixture: ExpectedPointFixture = {
  difficulty: 3,
  home: false,
  teamExpectedGoalsConcededPer90: 0,
  opponentTeamExpectedGoalsConcededPer90: 0,
  opponentExpectedGoalsPerMatch: 0,
  leagueAverageTeamExpectedGoalsPerMatch: 0,
  leagueAverageTeamExpectedGoalsConcededPer90: 0,
};

test("projects FPL points from xG, xA and appearance points", () => {
  const [projection] = projectExpectedPoints(player, history, [[neutralFixture]]);

  assert.equal(projection.expectedMinutes, 90);
  assert.equal(projection.appearanceProbability, 1);
  assert.equal(projection.expectedPoints, 4.47);
});

test("sums a double gameweek and returns zero for a blank", () => {
  const [doubleGameweek, blankGameweek] = projectExpectedPoints(player, history, [
    [neutralFixture, neutralFixture],
    [],
  ]);

  assert.equal(doubleGameweek.expectedMinutes, 180);
  assert.equal(doubleGameweek.expectedPoints, 8.94);
  assert.deepEqual(blankGameweek, {
    expectedPoints: 0,
    expectedMinutes: 0,
    appearanceProbability: 0,
  });
});

test("applies next-gameweek availability to minutes and points", () => {
  const [projection] = projectExpectedPoints({ ...player, chanceOfPlayingNextRound: 50 }, history, [
    [neutralFixture],
  ]);

  assert.equal(projection.expectedMinutes, 45);
  assert.equal(projection.appearanceProbability, 0.5);
  assert.equal(projection.expectedPoints, 2.23);
});

test("uses start probability to account for rotation risk", () => {
  const [projection] = projectExpectedPoints(
    { ...player, minutes: 180, starts: 2 },
    { ...history, seasonFixtures: 4 },
    [[neutralFixture]],
  );

  assert.equal(projection.expectedMinutes, 45);
  assert.equal(projection.appearanceProbability, 0.5);
  assert.equal(projection.expectedPoints, 2.23);
});

test("uses opponent xG and xGC instead of FDR when team rates are available", () => {
  const fixture = {
    ...neutralFixture,
    difficulty: 5,
    opponentTeamExpectedGoalsConcededPer90: 1.5,
    opponentExpectedGoalsPerMatch: 1.4,
    leagueAverageTeamExpectedGoalsPerMatch: 1,
    leagueAverageTeamExpectedGoalsConcededPer90: 1,
  };
  const [projection] = projectExpectedPoints(player, history, [[fixture]]);
  const [withoutOpponentRates] = projectExpectedPoints(player, history, [
    [
      {
        ...fixture,
        leagueAverageTeamExpectedGoalsPerMatch: 0,
        leagueAverageTeamExpectedGoalsConcededPer90: 0,
      },
    ],
  ]);

  assert.ok(projection.expectedPoints > withoutOpponentRates.expectedPoints);
});

test("uses defensive contribution thresholds as probabilities, not raw actions", () => {
  const defender = {
    ...player,
    position: 2,
    expectedGoalsPer90: 0,
    expectedAssistsPer90: 0,
    defensiveContributionPer90: 10,
  };
  const [projection] = projectExpectedPoints(defender, history, [
    [{ ...neutralFixture, teamExpectedGoalsConcededPer90: 1.1 }],
  ]);
  const [baseline] = projectExpectedPoints(
    { ...defender, defensiveContributionPer90: 0 },
    history,
    [[{ ...neutralFixture, teamExpectedGoalsConcededPer90: 1.1 }]],
  );

  assert.ok(projection.expectedPoints - baseline.expectedPoints > 0.5);
  assert.ok(projection.expectedPoints - baseline.expectedPoints < 2);
});
