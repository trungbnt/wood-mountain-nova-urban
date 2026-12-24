import type { AchievementData } from "@/lib/fpl";

const WEEKLY_PRIZE = 40_000;
const SERIE_FIRST_PRIZE = 80_000;
const SERIE_SECOND_PRIZE = 40_000;
const SEASON_PRIZES = [1_100_000, 600_000, 550_000, 350_000, 180_000, 150_000, 50_000, 50_000, 50_000, 50_000];
const CHIP_PRIZE = 100_000;
const TOTAL_CHIP_USES = 8;

export type AwardTeam = AchievementData["teams"][number];
export type AwardSummary = {
  weeks: { event: number; winner: AwardTeam; points: number }[];
  series: {
    serie: number;
    from: number;
    to: number;
    first: AwardTeam;
    second: AwardTeam;
    firstPoints: number;
    secondPoints: number;
  }[];
  season: { team: AwardTeam; prize: number }[];
  chips: {
    key: "remaining" | "tripleCaptain" | "benchBoost";
    title: string;
    teams: AwardTeam[];
    measure: number;
    prize: number;
    prizePerTeam: number;
  }[];
  leaderboard: {
    team: AwardTeam;
    confirmed: number;
    provisional: number;
    total: number;
  }[];
};

export function buildAwardSummary(data: AchievementData): AwardSummary {
  const teamsByEntry = new Map(data.teams.map((team) => [team.entry, team]));
  const finished = new Set(data.events.filter((event) => event.finished).map((event) => event.id));
  const weeklyScores = new Map<number, Map<number, number>>();
  for (const match of data.matches) {
    const scores = weeklyScores.get(match.event) ?? new Map<number, number>();
    scores.set(match.entry_1_entry, match.entry_1_points);
    scores.set(match.entry_2_entry, match.entry_2_points);
    weeklyScores.set(match.event, scores);
  }

  const weeks = [...finished]
    .sort((a, b) => a - b)
    .flatMap((event) => {
      const scores = weeklyScores.get(event);
      const winner = [...(scores?.entries() ?? [])]
        .map(([entry, points]) => ({ team: teamsByEntry.get(entry), points }))
        .filter((row): row is { team: AwardTeam; points: number } => Boolean(row.team))
        .sort((a, b) => b.points - a.points || a.team.rank - b.team.rank)[0];
      return winner ? [{ event, winner: winner.team, points: winner.points }] : [];
    });

  const series = Array.from({ length: 10 }, (_, index) => {
    const serie = index + 1;
    const from = serie <= 9 ? (serie - 1) * 4 + 1 : 37;
    const to = serie <= 9 ? serie * 4 : 38;
    return { serie, from, to };
  })
    .filter(({ from, to }) => Array.from({ length: to - from + 1 }, (_, i) => from + i).every((id) => finished.has(id)))
    .flatMap(({ serie, from, to }) => {
      const totals = new Map(data.teams.map((team) => [team.entry, { h2h: 0, fpl: 0 }]));
      for (const match of data.matches) {
        if (match.event < from || match.event > to) continue;
        const left = totals.get(match.entry_1_entry);
        const right = totals.get(match.entry_2_entry);
        if (!left || !right) continue;
        left.fpl += match.entry_1_points;
        right.fpl += match.entry_2_points;
        if (match.entry_1_points > match.entry_2_points) left.h2h += 3;
        else if (match.entry_1_points < match.entry_2_points) right.h2h += 3;
        else {
          left.h2h += 1;
          right.h2h += 1;
        }
      }
      const ranked = data.teams
        .map((team) => ({ team, ...totals.get(team.entry)! }))
        .sort((a, b) => b.h2h - a.h2h || b.fpl - a.fpl || a.team.rank - b.team.rank);
      const first = ranked[0];
      const second = ranked[1];
      return first && second
        ? [{ serie, from, to, first: first.team, second: second.team, firstPoints: first.h2h, secondPoints: second.h2h }]
        : [];
    });

  const season = [...data.teams]
    .sort((a, b) => a.rank - b.rank)
    .slice(0, SEASON_PRIZES.length)
    .map((team, index) => ({ team, prize: SEASON_PRIZES[index] }));

  const chipCandidates = [
    {
      key: "remaining" as const,
      title: "Số chip còn lại",
      candidates: data.teams,
      compare: (a: AwardTeam, b: AwardTeam) => a.chipsUsed - b.chipsUsed || a.rank - b.rank,
      measure: (team: AwardTeam) => Math.max(0, TOTAL_CHIP_USES - team.chipsUsed),
      hasData: () => data.teams.length > 0,
    },
    {
      key: "tripleCaptain" as const,
      title: "Điểm Triple Captain cao nhất",
      candidates: data.teams.filter((team) => team.usedTripleCaptain),
      compare: (a: AwardTeam, b: AwardTeam) => b.tripleCaptainPoints - a.tripleCaptainPoints || a.rank - b.rank,
      measure: (team: AwardTeam) => team.tripleCaptainPoints,
      hasData: () => data.teams.some((team) => team.usedTripleCaptain),
    },
    {
      key: "benchBoost" as const,
      title: "Điểm Bench Boost cao nhất",
      candidates: data.teams.filter((team) => team.usedBenchBoost),
      compare: (a: AwardTeam, b: AwardTeam) => b.benchBoostPoints - a.benchBoostPoints || a.rank - b.rank,
      measure: (team: AwardTeam) => team.benchBoostPoints,
      hasData: () => data.teams.some((team) => team.usedBenchBoost),
    },
  ];
  const chips = chipCandidates.flatMap((category) => {
    if (!category.hasData()) return [];
    const best = [...category.candidates].sort(category.compare)[0];
    const measure = best ? category.measure(best) : undefined;
    const winners = measure === undefined
      ? []
      : category.candidates.filter((team) => category.measure(team) === measure);
    if (measure === undefined || winners.length === 0) return [];
    return [{
      key: category.key,
      title: category.title,
      teams: winners,
      measure,
      prize: CHIP_PRIZE,
      prizePerTeam: Math.round(CHIP_PRIZE / winners.length),
    }];
  });

  const scores = new Map(data.teams.map((team) => [team.entry, { confirmed: 0, provisional: 0 }]));
  for (const { winner } of weeks) scores.get(winner.entry)!.confirmed += WEEKLY_PRIZE;
  for (const { first, second } of series) {
    scores.get(first.entry)!.confirmed += SERIE_FIRST_PRIZE;
    scores.get(second.entry)!.confirmed += SERIE_SECOND_PRIZE;
  }
  for (const { team, prize } of season) scores.get(team.entry)!.provisional += prize;
  for (const { teams, prizePerTeam } of chips) {
    for (const team of teams) scores.get(team.entry)!.provisional += prizePerTeam;
  }

  const leaderboard = data.teams
    .map((team) => {
      const score = scores.get(team.entry)!;
      return { team, ...score, total: score.confirmed + score.provisional };
    })
    .sort((a, b) => b.total - a.total || b.confirmed - a.confirmed || a.team.rank - b.team.rank);

  return { weeks, series, season, chips, leaderboard };
}

export const awardAmounts = {
  weekly: WEEKLY_PRIZE,
  serieFirst: SERIE_FIRST_PRIZE,
  serieSecond: SERIE_SECOND_PRIZE,
};
