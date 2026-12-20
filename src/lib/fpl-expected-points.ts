export type ExpectedPointPlayerMetrics = {
  position: number;
  minutes: number;
  starts: number;
  expectedGoals: number;
  expectedGoalsPer90: number;
  expectedAssists: number;
  expectedAssistsPer90: number;
  expectedGoalsConceded: number;
  expectedGoalsConcededPer90: number;
  saves: number;
  savesPer90: number;
  penaltiesSaved: number;
  bonus: number;
  defensiveContributionPer90: number;
  ownGoals: number;
  penaltiesMissed: number;
  yellowCards: number;
  redCards: number;
  chanceOfPlayingNextRound: number | null;
  status: string;
};

export type ExpectedPointRecentStats = {
  seasonFixtures: number;
  recentFixtures: number;
  recentMinutes: number;
  recentAppearances: number;
  recentSixtyMinuteAppearances: number;
};

export type ExpectedPointFixture = {
  difficulty: number;
  home: boolean;
  teamExpectedGoalsConcededPer90: number;
  opponentTeamExpectedGoalsConcededPer90: number;
  opponentExpectedGoalsPerMatch: number;
  leagueAverageTeamExpectedGoalsPerMatch: number;
  leagueAverageTeamExpectedGoalsConcededPer90: number;
};

export type ExpectedPointProjection = {
  expectedPoints: number;
  expectedMinutes: number;
  appearanceProbability: number;
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function ratePer90(rate: number, total: number, minutes: number): number {
  if (Number.isFinite(rate) && rate >= 0) return rate;
  return minutes > 0 ? (Math.max(0, total) * 90) / minutes : 0;
}

function poissonProbabilityAtLeast(mean: number, threshold: number): number {
  if (mean <= 0) return 0;

  let probability = Math.exp(-mean);
  let cumulative = probability;
  for (let count = 1; count < threshold; count += 1) {
    probability *= mean / count;
    cumulative += probability;
  }
  return clamp(1 - cumulative, 0, 1);
}

function nextRoundAvailability(player: ExpectedPointPlayerMetrics): number {
  if (player.chanceOfPlayingNextRound !== null) {
    return clamp(player.chanceOfPlayingNextRound / 100, 0, 1);
  }
  if (["i", "s", "u", "n"].includes(player.status)) return 0;
  if (player.status === "d") return 0.5;
  return 1;
}

function perFixtureRates(fixture: ExpectedPointFixture) {
  const attackByDifficulty = [1.16, 1.08, 1, 0.92, 0.84];
  const opponentAttackByDifficulty = [0.84, 0.92, 1, 1.08, 1.16];
  const index = clamp(Math.round(fixture.difficulty), 1, 5) - 1;
  const opponentDefenseFactor =
    fixture.leagueAverageTeamExpectedGoalsConcededPer90 > 0
      ? clamp(
          fixture.opponentTeamExpectedGoalsConcededPer90 /
            fixture.leagueAverageTeamExpectedGoalsConcededPer90,
          0.75,
          1.25,
        )
      : attackByDifficulty[index];
  const opponentAttackFactor =
    fixture.leagueAverageTeamExpectedGoalsPerMatch > 0
      ? clamp(
          fixture.opponentExpectedGoalsPerMatch / fixture.leagueAverageTeamExpectedGoalsPerMatch,
          0.75,
          1.25,
        )
      : opponentAttackByDifficulty[index];

  return {
    attack: opponentDefenseFactor * (fixture.home ? 1.05 : 0.95),
    opponentAttack: opponentAttackFactor * (fixture.home ? 0.95 : 1.05),
  };
}

export function projectExpectedPoints(
  player: ExpectedPointPlayerMetrics,
  history: ExpectedPointRecentStats,
  fixturesByGameweek: ExpectedPointFixture[][],
): ExpectedPointProjection[] {
  const seasonFixtureCount = Math.max(0, history.seasonFixtures);
  const recentFixtureCount = Math.max(0, history.recentFixtures);
  const seasonMinutesPerFixture = seasonFixtureCount > 0 ? player.minutes / seasonFixtureCount : 0;
  const recentMinutesPerFixture =
    recentFixtureCount > 0 ? history.recentMinutes / recentFixtureCount : seasonMinutesPerFixture;
  const recentWeight = recentFixtureCount > 0 ? Math.min(0.6, (recentFixtureCount / 5) * 0.6) : 0;
  const expectedMinutesPerFixture = clamp(
    seasonMinutesPerFixture * (1 - recentWeight) + recentMinutesPerFixture * recentWeight,
    0,
    90,
  );

  const startsPerFixture =
    seasonFixtureCount > 0 ? clamp(player.starts / seasonFixtureCount, 0, 1) : 0;
  const seasonAppearanceProbability = startsPerFixture;
  const averageMinutesPerStart = player.starts > 0 ? player.minutes / player.starts : 0;
  const seasonSixtyMinuteProbability =
    startsPerFixture * clamp((averageMinutesPerStart - 45) / 15, 0, 1);
  const recentAppearanceProbability =
    recentFixtureCount > 0
      ? clamp(history.recentAppearances / recentFixtureCount, 0, 1)
      : seasonAppearanceProbability;
  const recentSixtyMinuteProbability =
    recentFixtureCount > 0
      ? clamp(history.recentSixtyMinuteAppearances / recentFixtureCount, 0, 1)
      : seasonSixtyMinuteProbability;
  const baseAppearanceProbability = clamp(
    seasonAppearanceProbability * (1 - recentWeight) + recentAppearanceProbability * recentWeight,
    0,
    1,
  );
  const baseSixtyMinuteProbability = clamp(
    seasonSixtyMinuteProbability * (1 - recentWeight) + recentSixtyMinuteProbability * recentWeight,
    0,
    baseAppearanceProbability,
  );

  const xgPer90 = ratePer90(player.expectedGoalsPer90, player.expectedGoals, player.minutes);
  const xaPer90 = ratePer90(player.expectedAssistsPer90, player.expectedAssists, player.minutes);
  const xgcPer90 = ratePer90(
    player.expectedGoalsConcededPer90,
    player.expectedGoalsConceded,
    player.minutes,
  );
  const savesPer90 = ratePer90(player.savesPer90, player.saves, player.minutes);
  const dcPer90 = Math.max(0, player.defensiveContributionPer90);
  const bonusPer90 = player.minutes > 0 ? (player.bonus * 90) / player.minutes : 0;
  const ownGoalsPer90 = player.minutes > 0 ? (player.ownGoals * 90) / player.minutes : 0;
  const penaltiesMissedPer90 =
    player.minutes > 0 ? (player.penaltiesMissed * 90) / player.minutes : 0;
  const penaltiesSavedPer90 =
    player.minutes > 0 ? (player.penaltiesSaved * 90) / player.minutes : 0;
  const yellowCardsPer90 = player.minutes > 0 ? (player.yellowCards * 90) / player.minutes : 0;
  const redCardsPer90 = player.minutes > 0 ? (player.redCards * 90) / player.minutes : 0;
  const goalPoints = [0, 10, 6, 5, 4][player.position] ?? 0;
  const cleanSheetPoints = player.position <= 2 ? 4 : player.position === 3 ? 1 : 0;
  const defensiveContributionThreshold = player.position <= 2 ? 10 : 12;

  return fixturesByGameweek.map((fixtures, gameweekIndex) => {
    if (!fixtures.length) {
      return { expectedPoints: 0, expectedMinutes: 0, appearanceProbability: 0 };
    }

    const availability = gameweekIndex === 0 ? nextRoundAvailability(player) : 1;
    const expectedMinutes = expectedMinutesPerFixture * availability;
    const appearanceProbability = baseAppearanceProbability * availability;
    const sixtyMinuteProbability = baseSixtyMinuteProbability * availability;
    const exposure = expectedMinutes / 90;
    let expectedPoints = 0;
    let noAppearanceProbability = 1;

    for (const fixture of fixtures) {
      const multipliers = perFixtureRates(fixture);
      const expectedGoals = xgPer90 * exposure * multipliers.attack;
      const expectedAssists = xaPer90 * exposure * multipliers.attack;
      const expectedConceded = Math.max(
        0,
        fixture.teamExpectedGoalsConcededPer90 * multipliers.opponentAttack,
      );
      const cleanSheetProbability = Math.exp(-expectedConceded);

      expectedPoints += appearanceProbability + sixtyMinuteProbability;
      expectedPoints += expectedGoals * goalPoints;
      expectedPoints += expectedAssists * 3;
      expectedPoints += cleanSheetProbability * sixtyMinuteProbability * cleanSheetPoints;

      if (player.position <= 2) {
        expectedPoints -= (xgcPer90 * exposure * multipliers.opponentAttack) / 2;
      }
      if (player.position === 1) {
        expectedPoints += (savesPer90 * exposure) / 3;
        expectedPoints += penaltiesSavedPer90 * exposure * 5;
      }

      const expectedDefensiveContributions = poissonProbabilityAtLeast(
        dcPer90 * exposure,
        defensiveContributionThreshold,
      );
      expectedPoints += expectedDefensiveContributions * 2;
      expectedPoints += bonusPer90 * exposure;
      expectedPoints -= ownGoalsPer90 * exposure * 2;
      expectedPoints -= penaltiesMissedPer90 * exposure * 2;
      expectedPoints -= yellowCardsPer90 * exposure;
      expectedPoints -= redCardsPer90 * exposure * 3;
      noAppearanceProbability *= 1 - appearanceProbability;
    }

    return {
      expectedPoints: Number(expectedPoints.toFixed(2)),
      expectedMinutes: Number((expectedMinutes * fixtures.length).toFixed(1)),
      appearanceProbability: Number((1 - noAppearanceProbability).toFixed(4)),
    };
  });
}
