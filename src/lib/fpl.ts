import { createServerFn } from "@tanstack/react-start";
import { projectExpectedPoints } from "./fpl-expected-points";
import { getVietnamPriceRefreshWindow } from "./fpl-price-refresh";

const LEAGUE_ID = 216235;

export type Standing = {
  entry: number;
  entry_name: string;
  player_name: string;
  rank: number;
  last_rank: number;
  total: number;
  matches_played: number;
  matches_won: number;
  matches_drawn: number;
  matches_lost: number;
  points_for: number;
};

export type H2HMatch = {
  id: number;
  event: number;
  entry_1_entry: number;
  entry_1_name: string;
  entry_1_player_name: string;
  entry_1_points: number;
  entry_2_entry: number;
  entry_2_name: string;
  entry_2_player_name: string;
  entry_2_points: number;
  entry_1_win: number;
  entry_1_draw: number;
  entry_1_loss: number;
};

export type GwMeta = {
  id: number;
  name: string;
  finished: boolean;
  is_current: boolean;
  is_next: boolean;
  deadline_time: string;
  average_entry_score: number;
};

export type LiveScore = {
  event: number;
  entries: Record<number, LiveEntry>;
};

export type LivePlayer = {
  id: number;
  name: string;
  photo: string | null;
  team: string;
  position: "GKP" | "DEF" | "MID" | "FWD";
  points: number;
  minutes: number;
  fixtureFinished: boolean;
  multiplier: number;
  isCaptain: boolean;
  isViceCaptain: boolean;
  bench: boolean;
};

export type LiveEntry = {
  teamValue: number;
  bank: number;
  transfers: number | null;
  transferCost: number;
  chipsUsed: { name: string; event: number }[];
  players: LivePlayer[];
};

export type LeagueBundle = {
  leagueName: string;
  leagueId: number;
  updatedAt: string;
  standings: Standing[];
  matches: H2HMatch[];
  events: GwMeta[];
  live: LiveScore | null;
};

type Cache = { at: number; data: LeagueBundle };
let cache: Cache | null = null;
const TTL = 20_000;

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    cache: "no-store",
    headers: { "User-Agent": "musvn-fpl-dashboard/1.0" },
  });
  if (!res.ok) throw new Error(`FPL ${res.status} ${url}`);
  return (await res.json()) as T;
}

async function loadBundle(): Promise<LeagueBundle> {
  if (cache && Date.now() - cache.at < TTL) return cache.data;

  const standingsUrl = `https://fantasy.premierleague.com/api/leagues-h2h/${LEAGUE_ID}/standings/`;
  const bootUrl = "https://fantasy.premierleague.com/api/bootstrap-static/";

  const [standingsJson, boot] = await Promise.all([
    fetchJson<{
      league: { name: string; id: number };
      standings: { results: Standing[] };
    }>(standingsUrl),
    fetchJson<{ events: GwMeta[] }>(bootUrl),
  ]);

  const matches: H2HMatch[] = [];
  const entryIds = standingsJson.standings.results.map(
    (standing) => standing.entry,
  );
  let page = 1;
  while (true) {
    const chunk = await fetchJson<{
      has_next: boolean;
      results: H2HMatch[];
    }>(
      `https://fantasy.premierleague.com/api/leagues-h2h-matches/league/${LEAGUE_ID}/?page=${page}`,
    );
    matches.push(...chunk.results);
    if (!chunk.has_next) break;
    page += 1;
  }

  const data: LeagueBundle = {
    leagueName: standingsJson.league.name,
    leagueId: standingsJson.league.id,
    updatedAt: new Date().toISOString(),
    standings: standingsJson.standings.results,
    matches,
    events: boot.events.map((e) => ({
      id: e.id,
      name: e.name,
      finished: e.finished,
      is_current: e.is_current,
      is_next: e.is_next,
      deadline_time: e.deadline_time,
      average_entry_score: e.average_entry_score,
    })),
    live: null,
  };
  const current = data.events.find((e) => e.is_current);
  const deadlinePassed = current
    ? Date.parse(current.deadline_time) <= Date.now()
    : false;
  data.live =
    current && deadlinePassed && !current.finished
      ? await loadLive(current.id, entryIds)
      : null;

  cache = { at: Date.now(), data };
  return data;
}

async function loadLive(
  eventId: number,
  entryIds: number[],
): Promise<LiveScore> {
  const [live, fixtures, boot] = await Promise.all([
    fetchJson<{
      elements: {
        id: number;
        stats: { total_points: number; minutes: number };
      }[];
    }>(`https://fantasy.premierleague.com/api/event/${eventId}/live/`),
    fetchJson<
      { team_h: number; team_a: number; started: boolean; finished: boolean }[]
    >(`https://fantasy.premierleague.com/api/fixtures/?event=${eventId}`),
    fetchJson<{
      elements: {
        id: number;
        team: number;
        web_name: string;
        photo: string;
        element_type: number;
      }[];
      teams: { id: number; short_name: string }[];
    }>("https://fantasy.premierleague.com/api/bootstrap-static/"),
  ]);

  const pts = new Map<number, { points: number; minutes: number }>();
  for (const el of live.elements) {
    pts.set(el.id, {
      points: el.stats.total_points,
      minutes: el.stats.minutes,
    });
  }
  const teamOf = new Map(boot.elements.map((e) => [e.id, e.team]));
  const teamName = new Map(
    boot.teams.map((team) => [team.id, team.short_name]),
  );
  const elementName = new Map(
    boot.elements.map((element) => [element.id, element.web_name]),
  );
  const elementPhoto = new Map(
    boot.elements.map((element) => [element.id, element.photo]),
  );
  const elementType = new Map(
    boot.elements.map((element) => [element.id, element.element_type]),
  );
  const fxByTeam = new Map<number, { started: boolean; finished: boolean }[]>();
  for (const f of fixtures) {
    for (const t of [f.team_h, f.team_a]) {
      const list = fxByTeam.get(t) ?? [];
      list.push({ started: f.started, finished: f.finished });
      fxByTeam.set(t, list);
    }
  }

  const fixturesFinished = (id: number) => {
    const games = fxByTeam.get(teamOf.get(id) ?? -1) ?? [];
    return games.length > 0 && games.every((game) => game.finished);
  };
  const didNotPlay = (id: number) => {
    const row = pts.get(id);
    if (!row || row.minutes > 0) return false;
    return fixturesFinished(id);
  };

  const entryData: Record<number, LiveEntry> = {};
  const chunkSize = 5;
  for (let i = 0; i < entryIds.length; i += chunkSize) {
    const slice = entryIds.slice(i, i + chunkSize);
    const packs = await Promise.all(
      slice.map(async (entry) => {
        try {
          const [body, history] = await Promise.all([
            fetchJson<{
              entry_history: {
                event: number;
                event_transfers: number;
                event_transfers_cost: number;
                value: number;
                bank: number;
              };
              picks: {
                element: number;
                position: number;
                multiplier: number;
                is_captain: boolean;
                is_vice_captain: boolean;
              }[];
            }>(
              `https://fantasy.premierleague.com/api/entry/${entry}/event/${eventId}/picks/`,
            ),
            fetchJson<{ chips: { name: string; event: number }[] }>(
              `https://fantasy.premierleague.com/api/entry/${entry}/history/`,
            ).catch(() => ({ chips: [] })),
          ]);
          return { entry, body, chips: history.chips };
        } catch {
          return {
            entry,
            body: {
              entry_history: {
                event: eventId,
                event_transfers: 0,
                event_transfers_cost: 0,
                value: 0,
                bank: 0,
              },
              picks: [] as {
                element: number;
                position: number;
                multiplier: number;
                is_captain: boolean;
                is_vice_captain: boolean;
              }[],
            },
            chips: [] as { name: string; event: number }[],
          };
        }
      }),
    );
    for (const pack of packs) {
      const picks = pack.body.picks;
      const xi = picks.filter((p) => p.position <= 11);
      const bench = picks
        .filter((p) => p.position > 11)
        .sort((a, b) => a.position - b.position);
      const active = xi.map((p) => ({ ...p }));
      for (const slot of active) {
        if (!didNotPlay(slot.element)) continue;
        const sub = bench.find(
          (b) =>
            !didNotPlay(b.element) && (pts.get(b.element)?.minutes ?? 0) > 0,
        );
        if (!sub) continue;
        slot.element = sub.element;
        bench.splice(bench.indexOf(sub), 1);
      }
      const positionName = (type: number): LivePlayer["position"] =>
        type === 1 ? "GKP" : type === 2 ? "DEF" : type === 3 ? "MID" : "FWD";
      const toPlayer = (
        pick: {
          element: number;
          position: number;
          multiplier: number;
          is_captain: boolean;
          is_vice_captain: boolean;
        },
        isBench: boolean,
      ): LivePlayer => ({
        id: pick.element,
        name: elementName.get(pick.element) ?? `Player ${pick.element}`,
        photo: elementPhoto.get(pick.element) ?? null,
        team: teamName.get(teamOf.get(pick.element) ?? -1) ?? "—",
        position: positionName(elementType.get(pick.element) ?? 4),
        points: pts.get(pick.element)?.points ?? 0,
        minutes: pts.get(pick.element)?.minutes ?? 0,
        fixtureFinished: fixturesFinished(pick.element),
        multiplier: pick.multiplier || 1,
        isCaptain: pick.is_captain,
        isViceCaptain: pick.is_vice_captain,
        bench: isBench,
      });
      entryData[pack.entry] = {
        teamValue: (pack.body.entry_history.value ?? 0) / 10,
        bank: (pack.body.entry_history.bank ?? 0) / 10,
        transfers: pack.body.entry_history.event_transfers ?? null,
        transferCost: pack.body.entry_history.event_transfers_cost ?? 0,
        chipsUsed: pack.chips
          .filter((chip) => chip.event <= eventId)
          .map((chip) => ({ name: chip.name, event: chip.event })),
        players: [
          ...active.map((pick) => toPlayer(pick, false)),
          ...bench.map((pick) => toPlayer(pick, true)),
        ],
      };
    }
  }

  return { event: eventId, entries: entryData };
}

export const getLeague = createServerFn({ method: "GET" }).handler(async () => {
  return loadBundle();
});

export type AchievementData = {
  events: GwMeta[];
  matches: H2HMatch[];
  teams: {
    entry: number;
    name: string;
    manager: string;
    rank: number;
    chipsUsed: number;
    usedTripleCaptain: boolean;
    usedBenchBoost: boolean;
    tripleCaptainPoints: number;
    tripleCaptainBestPoints: number;
    tripleCaptainBestEvents: number[];
    benchBoostPoints: number;
  }[];
};

export const getAchievementData = createServerFn({ method: "GET" }).handler(
  async (): Promise<AchievementData> => {
    const bundle = await loadBundle();
    const histories: {
      entry: number;
      chips: { name: string; event: number }[];
      current: {
        event: number;
        points: number;
      }[];
    }[] = [];

    for (let index = 0; index < bundle.standings.length; index += 5) {
      const batch = bundle.standings.slice(index, index + 5);
      histories.push(
        ...(await Promise.all(
          batch.map(async (standing) => {
            const history = await fetchJson<{
              chips: { name: string; event: number }[];
              current: { event: number; points: number }[];
            }>(
              `https://fantasy.premierleague.com/api/entry/${standing.entry}/history/`,
            );
            return { entry: standing.entry, ...history };
          }),
        )),
      );
    }

    const tripleCaptainChips = histories.flatMap((history) =>
      history.chips
        .filter((chip) => ["3xc", "triplecaptain", "triple_captain"].includes(chip.name.toLowerCase()))
        .map((chip) => ({ entry: history.entry, event: chip.event })),
    );
    const tripleCaptainEvents = [...new Set(tripleCaptainChips.map((chip) => chip.event))];
    const liveByEvent = new Map<
      number,
      Map<number, { total_points: number; minutes: number }>
    >();
    await Promise.all(
      tripleCaptainEvents.map(async (event) => {
        const live = await fetchJson<{
          elements: { id: number; stats: { total_points: number; minutes: number } }[];
        }>(`https://fantasy.premierleague.com/api/event/${event}/live/`);
        liveByEvent.set(
          event,
          new Map(live.elements.map((element) => [element.id, element.stats])),
        );
      }),
    );

    const captainPicks = new Map<string, number>();
    for (let index = 0; index < tripleCaptainChips.length; index += 5) {
      const batch = tripleCaptainChips.slice(index, index + 5);
      const picks = await Promise.all(
        batch.map(async ({ entry, event }) => {
          const data = await fetchJson<{
            picks: { element: number; is_captain: boolean; is_vice_captain: boolean }[];
          }>(`https://fantasy.premierleague.com/api/entry/${entry}/event/${event}/picks/`);
          const captain = data.picks.find((pick) => pick.is_captain);
          const viceCaptain = data.picks.find((pick) => pick.is_vice_captain);
          const live = liveByEvent.get(event);
          const captainStats = captain ? live?.get(captain.element) : undefined;
          const effectiveCaptain = captainStats?.minutes
            ? captain
            : viceCaptain;
          const points = effectiveCaptain
            ? (live?.get(effectiveCaptain.element)?.total_points ?? 0) * 3
            : 0;
          return [`${entry}:${event}`, points] as const;
        }),
      );
      for (const [key, points] of picks) captainPicks.set(key, points);
    }

    const historiesByEntry = new Map(histories.map((history) => [history.entry, history]));
    return {
      events: bundle.events,
      matches: bundle.matches,
      teams: bundle.standings.map((standing) => {
        const history = historiesByEntry.get(standing.entry);
        const chips = history?.chips ?? [];
        const tripleCaptainUses = chips
          .filter((chip) => ["3xc", "triplecaptain", "triple_captain"].includes(chip.name.toLowerCase()))
          .map((chip) => ({
            event: chip.event,
            points: captainPicks.get(`${standing.entry}:${chip.event}`) ?? 0,
          }));
        const tripleCaptainPoints = tripleCaptainUses.reduce((sum, use) => sum + use.points, 0);
        const tripleCaptainBestPoints = Math.max(0, ...tripleCaptainUses.map((use) => use.points));
        const tripleCaptainBestEvents = tripleCaptainUses
          .filter((use) => use.points === tripleCaptainBestPoints)
          .map((use) => use.event);
        const benchBoostPoints = chips
          .filter((chip) => ["bboost", "benchboost", "bench_boost"].includes(chip.name.toLowerCase()))
          .reduce(
            (sum, chip) =>
              sum + (history?.current.find((row) => row.event === chip.event)?.points ?? 0),
            0,
          );
        return {
          entry: standing.entry,
          name: standing.entry_name,
          manager: standing.player_name,
          rank: standing.rank,
          chipsUsed: chips.length,
          usedTripleCaptain: chips.some((chip) =>
            ["3xc", "triplecaptain", "triple_captain"].includes(chip.name.toLowerCase()),
          ),
          usedBenchBoost: chips.some((chip) =>
            ["bboost", "benchboost", "bench_boost"].includes(chip.name.toLowerCase()),
          ),
          tripleCaptainPoints,
          tripleCaptainBestPoints,
          tripleCaptainBestEvents,
          benchBoostPoints,
        };
      }),
    };
  },
);

const eventLiveCache = new Map<number, { at: number; data: LiveScore }>();

export const getLeagueEvent = createServerFn({ method: "GET" })
  .validator((d: { eventId: number }) => {
    const eventId = Number(d?.eventId);
    if (!Number.isInteger(eventId) || eventId <= 0) {
      throw new Error("Gameweek không hợp lệ");
    }
    return { eventId };
  })
  .handler(async ({ data }) => {
    const cached = eventLiveCache.get(data.eventId);
    if (cached && Date.now() - cached.at < TTL) return cached.data;

    const bundle = await loadBundle();
    const event = bundle.events.find((item) => item.id === data.eventId);
    if (!event?.finished) throw new Error("Chỉ có thể tải đội hình của vòng đã kết thúc");

    const live = await loadLive(
      data.eventId,
      bundle.standings.map((standing) => standing.entry),
    );
    eventLiveCache.set(data.eventId, { at: Date.now(), data: live });
    return live;
  });

export type Pick = {
  element: number;
  position: number;
  multiplier: number;
  is_captain: boolean;
  is_vice_captain: boolean;
};

export type ElementLite = {
  id: number;
  web_name: string;
  team: number;
  element_type: number;
  now_cost: number;
  photo?: string;
};

export type TeamDash = {
  entry: {
    id: number;
    name: string;
    player_first_name: string;
    player_last_name: string;
    summary_overall_points: number;
    summary_overall_rank: number;
    summary_event_points: number;
    summary_event_rank: number;
  };
  history: {
    event: number;
    points: number;
    total_points: number;
    rank: number;
    event_transfers: number;
    event_transfers_cost: number;
    points_on_bench: number;
    transfers: {
      elementIn: number;
      elementInName: string;
      elementOut: number;
      elementOutName: string;
      pointDifference: number | null;
    }[];
  }[];
  chips: { name: string; event: number }[];
  picks: Pick[];
  automaticSubs: { element_in: number; element_out: number }[];
  playerScores: Record<number, { points: number; minutes: number }>;
  gw: number;
  players: Record<number, ElementLite>;
  upcoming: {
    gameweek: number;
    deadlineTime: string;
    fixtures: {
      id: number;
      homeTeamId: number;
      awayTeamId: number;
      homeTeam: string;
      awayTeam: string;
      kickoffTime: string | null;
      players: { id: number; name: string; home: boolean }[];
    }[];
  }[];
  upcomingH2h: {
    gameweek: number;
    deadlineTime: string;
    opponentEntry: number;
    opponentName: string;
  }[];
};

export type GwSummaryPlayer = {
  id: number;
  name: string;
  team: number;
  photo: string | null;
  points: number;
  owners: { entry: number; name: string; manager: string }[];
};

export type GwSummaryFixture = {
  id: number;
  homeTeam: string;
  awayTeam: string;
  homeScore: number | null;
  awayScore: number | null;
  kickoffTime: string | null;
  started: boolean;
  finished: boolean;
};

export type GwSummaryTeam = {
  entry: number;
  name: string;
  manager: string;
  gwPoints: number;
  benchPoints: number;
  captainName: string;
  captainPhoto: string | null;
  captainPoints: number;
  transferCount: number | null;
  transferGain: number | null;
};

export type GwSummary = {
  gw: number;
  eventName: string;
  deadline: string;
  finished: boolean;
  upcoming: boolean;
  topPlayer: GwSummaryPlayer | null;
  highest: GwSummaryTeam | null;
  lowest: GwSummaryTeam | null;
  bestCaptain: GwSummaryTeam | null;
  biggestBench: GwSummaryTeam | null;
  bestTransfer: GwSummaryTeam | null;
  worstTransfer: GwSummaryTeam | null;
  tieCounts: {
    highest: number;
    lowest: number;
    bestCaptain: number;
    biggestBench: number;
    bestTransfer: number | null;
    worstTransfer: number | null;
  };
  transfersAvailable: boolean;
  teams: GwSummaryTeam[];
  tiedTeams: {
    highest: GwSummaryTeam[];
    lowest: GwSummaryTeam[];
    bestCaptain: GwSummaryTeam[];
    biggestBench: GwSummaryTeam[];
    bestTransfer: GwSummaryTeam[];
    worstTransfer: GwSummaryTeam[];
  };
  fixtures: GwSummaryFixture[];
  leagueMatches: H2HMatch[];
};

export const getTeam = createServerFn({ method: "GET" })
  .validator((d: { entryId: number }) => {
    const id = Number(d?.entryId);
    if (!Number.isFinite(id) || id <= 0) throw new Error("entry không hợp lệ");
    return { entryId: id };
  })
  .handler(async ({ data }) => {
    const bundle = await loadBundle();
    const allowed = bundle.standings.some((s) => s.entry === data.entryId);
    if (!allowed) throw new Error("Team không thuộc MUSVN Premier League");

    const current =
      bundle.events.find((e) => e.is_current)?.id ??
      [...bundle.events].reverse().find((e) => e.finished)?.id ??
      1;

    const [entry, history, picks, boot, live, fixtures, transfers] = await Promise.all([
      fetchJson<TeamDash["entry"]>(
        `https://fantasy.premierleague.com/api/entry/${data.entryId}/`,
      ),
      fetchJson<{
        current: Omit<TeamDash["history"][number], "transfers">[];
        chips: TeamDash["chips"];
      }>(
        `https://fantasy.premierleague.com/api/entry/${data.entryId}/history/`,
      ),
      fetchJson<{
        picks: Pick[];
        automatic_subs?: { element_in: number; element_out: number }[];
      }>(
        `https://fantasy.premierleague.com/api/entry/${data.entryId}/event/${current}/picks/`,
      ),
      fetchJson<{
        elements: ElementLite[];
        events: { id: number; finished: boolean; deadline_time: string }[];
        teams: { id: number; short_name: string }[];
      }>(
        "https://fantasy.premierleague.com/api/bootstrap-static/",
      ),
      fetchJson<{
        elements: {
          id: number;
          stats: { total_points: number; minutes: number };
        }[];
      }>(`https://fantasy.premierleague.com/api/event/${current}/live/`),
      fetchJson<
        {
          id: number;
          event: number | null;
          team_h: number;
          team_a: number;
          kickoff_time: string | null;
        }[]
      >("https://fantasy.premierleague.com/api/fixtures/"),
      fetchJson<
        { element_in: number; element_out: number; event: number }[]
      >(`https://fantasy.premierleague.com/api/entry/${data.entryId}/transfers/`)
        .catch(() => []),
    ]);

    const historyEventsWithTransfers = new Set(
      history.current
        .filter((gameweek) => transfers.some((transfer) => transfer.event === gameweek.event))
        .map((gameweek) => gameweek.event),
    );
    const transferPointsByEvent = new Map<number, Map<number, number>>();
    const transferEvents = [...historyEventsWithTransfers];
    for (let index = 0; index < transferEvents.length; index += 5) {
      const batch = transferEvents.slice(index, index + 5);
      const eventPoints = await Promise.all(
        batch.map(async (eventId) => {
          try {
            const eventLive = eventId === current
              ? live
              : await fetchJson<{
                  elements: { id: number; stats: { total_points: number } }[];
                }>(`https://fantasy.premierleague.com/api/event/${eventId}/live/`);
            return [
              eventId,
              new Map(eventLive.elements.map((element) => [element.id, element.stats.total_points])),
            ] as const;
          } catch {
            return [eventId, null] as const;
          }
        }),
      );
      for (const [eventId, points] of eventPoints) {
        if (points) transferPointsByEvent.set(eventId, points);
      }
    }

    const wanted = new Set(picks.picks.map((p) => p.element));
    const selectedPlayers = boot.elements.filter((element) => wanted.has(element.id));
    const clubById = new Map(boot.teams.map((club) => [club.id, club.short_name]));
    const players: Record<number, ElementLite> = {};
    const playerScores: TeamDash["playerScores"] = {};
    for (const el of boot.elements) {
      if (wanted.has(el.id)) {
        players[el.id] = {
          id: el.id,
          web_name: el.web_name,
          team: el.team,
          element_type: el.element_type,
          now_cost: el.now_cost,
          photo: el.photo,
        };
      }
    }
    for (const element of live.elements) {
      if (wanted.has(element.id)) {
        playerScores[element.id] = {
          points: element.stats.total_points,
          minutes: element.stats.minutes,
        };
      }
    }

    return {
      entry,
      history: history.current.map((gameweek) => {
        const eventTransfers = transfers.filter(
          (transfer) => transfer.event === gameweek.event,
        );
        const points = transferPointsByEvent.get(gameweek.event);
        return {
          ...gameweek,
          transfers: eventTransfers.map((transfer) => ({
            elementIn: transfer.element_in,
            elementInName:
              boot.elements.find((player) => player.id === transfer.element_in)?.web_name ??
              `#${transfer.element_in}`,
            elementOut: transfer.element_out,
            elementOutName:
              boot.elements.find((player) => player.id === transfer.element_out)?.web_name ??
              `#${transfer.element_out}`,
            pointDifference: points
              ? (points.get(transfer.element_in) ?? 0) -
                (points.get(transfer.element_out) ?? 0)
              : null,
          })),
        };
      }),
      chips: history.chips,
      picks: picks.picks,
      automaticSubs: picks.automatic_subs ?? [],
      playerScores,
      gw: current,
      players,
      upcoming: boot.events
        .filter((gameweek) => gameweek.id > current && !gameweek.finished)
        .sort((a, b) => a.id - b.id)
        .map((gameweek) => ({
          gameweek: gameweek.id,
          deadlineTime: gameweek.deadline_time,
          fixtures: fixtures
            .filter((fixture) => fixture.event === gameweek.id)
            .flatMap((fixture) => {
              const fixturePlayers = selectedPlayers
                .filter(
                  (player) =>
                    player.team === fixture.team_h ||
                    player.team === fixture.team_a,
                )
                .map((player) => ({
                  id: player.id,
                  name: player.web_name,
                  home: player.team === fixture.team_h,
                }));
              if (!fixturePlayers.length) return [];
              return [{
                id: fixture.id,
                homeTeamId: fixture.team_h,
                awayTeamId: fixture.team_a,
                homeTeam: clubById.get(fixture.team_h) ?? "—",
                awayTeam: clubById.get(fixture.team_a) ?? "—",
                kickoffTime: fixture.kickoff_time,
                players: fixturePlayers,
              }];
            }),
        })),
      upcomingH2h: bundle.matches
        .filter(
          (match) =>
            match.event > current &&
            (match.entry_1_entry === data.entryId ||
              match.entry_2_entry === data.entryId),
        )
        .sort((a, b) => a.event - b.event)
        .map((match) => {
          const isEntryOne = match.entry_1_entry === data.entryId;
          return {
            gameweek: match.event,
            deadlineTime:
              bundle.events.find((event) => event.id === match.event)
                ?.deadline_time ?? "",
            opponentEntry: isEntryOne
              ? match.entry_2_entry
              : match.entry_1_entry,
            opponentName: isEntryOne ? match.entry_2_name : match.entry_1_name,
          };
        }),
    } satisfies TeamDash;
  });

type PlayerHistoryRow = {
  round: number;
  opponent_team: number;
  was_home: boolean;
  total_points: number;
  minutes: number;
  goals_scored: number;
  assists: number;
  clean_sheets: number;
  bonus: number;
  yellow_cards: number;
  red_cards: number;
  saves: number;
  expected_goals: string;
  expected_assists: string;
};

type PlayerUpcomingFixture = {
  event: number | null;
  team_h: number;
  team_a: number;
  is_home: boolean;
  difficulty: number;
  kickoff_time: string | null;
};

type PlayerProfile = {
  id: number;
  name: string;
  firstName: string;
  lastName: string;
  photo: string;
  team: string;
  position: string;
  price: number;
  status: string;
  news: string;
  selectedBy: number;
  form: number;
  stats: {
    points: number;
    minutes: number;
    goals: number;
    assists: number;
    xG: number;
    xA: number;
    xGI: number;
    pointsPerGame: number;
    appearances: number;
    xGIper90: number;
    cleanSheets: number;
    bonus: number;
    yellowCards: number;
    redCards: number;
    saves: number;
  };
  history: {
    gameweek: number;
    opponents: { name: string; home: boolean }[];
    points: number;
    minutes: number;
    goals: number;
    assists: number;
    xGI: number;
  }[];
  upcoming: {
    gameweek: number;
    fixtures: {
      opponent: string;
      home: boolean;
      difficulty: number;
      kickoffTime: string | null;
    }[];
  }[];
  opponents: {
    name: string;
    appearances: number;
    points: number;
    pointsPerApp: number;
    goals: number;
    assists: number;
    xGI: number;
  }[];
};

const playerProfileCache = new Map<
  number,
  { at: number; data: PlayerProfile }
>();

export const getPlayerProfile = createServerFn({ method: "GET" })
  .validator((d: { playerId: number }) => {
    const playerId = Number(d?.playerId);
    if (!Number.isInteger(playerId) || playerId <= 0) {
      throw new Error("Cầu thủ không hợp lệ");
    }
    return { playerId };
  })
  .handler(async ({ data }) => {
    const cached = playerProfileCache.get(data.playerId);
    if (cached && Date.now() - cached.at < 60_000) return cached.data;

    const [boot, summary] = await Promise.all([
      fetchJson<{
        events: {
          id: number;
          is_current: boolean;
          is_next: boolean;
          finished: boolean;
        }[];
        elements: {
          id: number;
          web_name: string;
          first_name: string;
          second_name: string;
          photo: string;
          team: number;
          element_type: number;
          now_cost: number;
          status: string;
          news: string;
          selected_by_percent: string;
        }[];
        teams: { id: number; name: string; short_name: string }[];
      }>("https://fantasy.premierleague.com/api/bootstrap-static/"),
      fetchJson<{
        history: PlayerHistoryRow[];
        fixtures: PlayerUpcomingFixture[];
      }>(
        `https://fantasy.premierleague.com/api/element-summary/${data.playerId}/`,
      ),
    ]);

    const player = boot.elements.find(
      (element) => element.id === data.playerId,
    );
    if (!player) throw new Error("Không tìm thấy cầu thủ trong dữ liệu FPL");

    const teamById = new Map(
      boot.teams.map((team) => [team.id, team.short_name]),
    );
    const positionNames = ["", "Thủ môn", "Hậu vệ", "Tiền vệ", "Tiền đạo"];
    const currentEvent = boot.events.find((event) => event.is_current);
    const latestHistoryEvent = Math.max(
      0,
      ...boot.events
        .filter((event) => event.finished || event.is_current)
        .map((event) => event.id),
    );
    const firstUpcomingEvent =
      boot.events.find((event) => event.is_next) ??
      boot.events.find((event) => event.id > (currentEvent?.id ?? 0));
    const upcomingGameweeks = firstUpcomingEvent
      ? boot.events
          .filter((event) => event.id >= firstUpcomingEvent.id)
          .slice(0, 10)
          .map((event) => event.id)
      : [];
    const appearances = summary.history.filter(
      (match) => match.minutes > 0,
    ).length;
    const totals = summary.history.reduce(
      (acc, match) => ({
        points: acc.points + match.total_points,
        minutes: acc.minutes + match.minutes,
        goals: acc.goals + match.goals_scored,
        assists: acc.assists + match.assists,
        xG: acc.xG + (Number(match.expected_goals) || 0),
        xA: acc.xA + (Number(match.expected_assists) || 0),
        cleanSheets: acc.cleanSheets + (match.clean_sheets ?? 0),
        bonus: acc.bonus + (match.bonus ?? 0),
        yellowCards: acc.yellowCards + (match.yellow_cards ?? 0),
        redCards: acc.redCards + (match.red_cards ?? 0),
        saves: acc.saves + (match.saves ?? 0),
      }),
      {
        points: 0,
        minutes: 0,
        goals: 0,
        assists: 0,
        xG: 0,
        xA: 0,
        cleanSheets: 0,
        bonus: 0,
        yellowCards: 0,
        redCards: 0,
        saves: 0,
      },
    );
    const xG = totals.xG;
    const xA = totals.xA;
    const minutes = totals.minutes;
    const lastFive = summary.history
      .filter((match) => match.minutes > 0)
      .slice(-5);
    const historyByGameweek = new Map<
      number,
      PlayerProfile["history"][number]
    >();
    for (const match of summary.history) {
      const gameweek = historyByGameweek.get(match.round) ?? {
        gameweek: match.round,
        opponents: [],
        points: 0,
        minutes: 0,
        goals: 0,
        assists: 0,
        xGI: 0,
      };
      gameweek.opponents.push({
        name: teamById.get(match.opponent_team) ?? "—",
        home: match.was_home,
      });
      gameweek.points += match.total_points;
      gameweek.minutes += match.minutes;
      gameweek.goals += match.goals_scored;
      gameweek.assists += match.assists;
      gameweek.xGI +=
        (Number(match.expected_goals) || 0) +
        (Number(match.expected_assists) || 0);
      historyByGameweek.set(match.round, gameweek);
    }

    const grouped = new Map<
      number,
      {
        appearances: number;
        points: number;
        goals: number;
        assists: number;
        xGI: number;
      }
    >();

    for (const match of summary.history) {
      if (match.minutes <= 0) continue;
      const opponent = grouped.get(match.opponent_team) ?? {
        appearances: 0,
        points: 0,
        goals: 0,
        assists: 0,
        xGI: 0,
      };
      opponent.appearances += 1;
      opponent.points += match.total_points;
      opponent.goals += match.goals_scored;
      opponent.assists += match.assists;
      opponent.xGI +=
        (Number(match.expected_goals) || 0) +
        (Number(match.expected_assists) || 0);
      grouped.set(match.opponent_team, opponent);
    }

    const profile: PlayerProfile = {
      id: player.id,
      name: player.web_name,
      firstName: player.first_name,
      lastName: player.second_name,
      photo: player.photo,
      team: teamById.get(player.team) ?? "—",
      position: positionNames[player.element_type] ?? "—",
      price: player.now_cost / 10,
      status: player.status,
      news: player.news,
      selectedBy: Number(player.selected_by_percent) || 0,
      form: lastFive.length
        ? lastFive.reduce((sum, match) => sum + match.total_points, 0) /
          lastFive.length
        : 0,
      stats: {
        points: totals.points,
        minutes,
        goals: totals.goals,
        assists: totals.assists,
        xG,
        xA,
        xGI: xG + xA,
        pointsPerGame: appearances ? totals.points / appearances : 0,
        appearances,
        xGIper90: minutes > 0 ? ((xG + xA) * 90) / minutes : 0,
        cleanSheets: totals.cleanSheets,
        bonus: totals.bonus,
        yellowCards: totals.yellowCards,
        redCards: totals.redCards,
        saves: totals.saves,
      },
      history: Array.from({ length: latestHistoryEvent }, (_, index) => {
        const gameweek = latestHistoryEvent - index;
        return (
          historyByGameweek.get(gameweek) ?? {
            gameweek,
            opponents: [],
            points: 0,
            minutes: 0,
            goals: 0,
            assists: 0,
            xGI: 0,
          }
        );
      }),
      upcoming: upcomingGameweeks.map((gameweek) => ({
        gameweek,
        fixtures: summary.fixtures
          .filter((fixture) => fixture.event === gameweek)
          .map((fixture) => ({
            opponent:
              teamById.get(fixture.is_home ? fixture.team_a : fixture.team_h) ??
              "—",
            home: fixture.is_home,
            difficulty: fixture.difficulty,
            kickoffTime: fixture.kickoff_time,
          })),
      })),
      opponents: [...grouped.entries()]
        .map(([teamId, stats]) => ({
          name: teamById.get(teamId) ?? "—",
          ...stats,
          pointsPerApp: stats.points / stats.appearances,
        }))
        .sort((a, b) => b.pointsPerApp - a.pointsPerApp),
    };

    playerProfileCache.set(data.playerId, { at: Date.now(), data: profile });
    return profile;
  });

export const getGwSummary = createServerFn({ method: "GET" })
  .validator((d: { gw?: number }) => {
    const gw = d?.gw ? Number(d.gw) : undefined;
    if (gw !== undefined && (!Number.isFinite(gw) || gw <= 0)) {
      throw new Error("Gameweek không hợp lệ");
    }
    return { gw };
  })
  .handler(async ({ data }) => {
    const bundle = await loadBundle();
    const latest =
      bundle.events.find((e) => e.is_current)?.id ??
      [...bundle.events].reverse().find((e) => e.finished)?.id ??
      1;
    const gw = data.gw ?? latest;
    const event = bundle.events.find((e) => e.id === gw);
    if (!event) throw new Error("Không tìm thấy Gameweek");

    const fixtures = await fetchJson<
      {
        id: number;
        team_h: number;
        team_a: number;
        team_h_score: number | null;
        team_a_score: number | null;
        kickoff_time: string | null;
        started: boolean;
        finished: boolean;
        finished_provisional: boolean;
      }[]
    >(`https://fantasy.premierleague.com/api/fixtures/?event=${gw}`);
    const upcoming = !event.finished && !fixtures.some((fixture) => fixture.started);
    if (upcoming) {
      const boot = await fetchJson<{
        teams: { id: number; short_name: string }[];
      }>("https://fantasy.premierleague.com/api/bootstrap-static/");
      const teamNames = new Map(boot.teams.map((team) => [team.id, team.short_name]));
      return {
        gw,
        eventName: event.name,
        deadline: event.deadline_time,
        finished: false,
        upcoming: true,
        topPlayer: null,
        highest: null,
        lowest: null,
        bestCaptain: null,
        biggestBench: null,
        bestTransfer: null,
        worstTransfer: null,
        tieCounts: { highest: 0, lowest: 0, bestCaptain: 0, biggestBench: 0, bestTransfer: null, worstTransfer: null },
        transfersAvailable: false,
        teams: [],
        tiedTeams: { highest: [], lowest: [], bestCaptain: [], biggestBench: [], bestTransfer: [], worstTransfer: [] },
        fixtures: fixtures.map((fixture) => ({
          id: fixture.id,
          homeTeam: teamNames.get(fixture.team_h) ?? "—",
          awayTeam: teamNames.get(fixture.team_a) ?? "—",
          homeScore: fixture.team_h_score,
          awayScore: fixture.team_a_score,
          kickoffTime: fixture.kickoff_time,
          started: fixture.started,
          finished: fixture.finished || fixture.finished_provisional,
        })),
        leagueMatches: bundle.matches
          .filter((match) => match.event === gw)
          .sort((a, b) => a.entry_1_name.localeCompare(b.entry_1_name, "vi")),
      } satisfies GwSummary;
    }

    const [live, boot] = await Promise.all([
      fetchJson<{
        elements: { id: number; stats: { total_points: number } }[];
      }>(`https://fantasy.premierleague.com/api/event/${gw}/live/`),
      fetchJson<{
        elements: ElementLite[];
        teams: { id: number; short_name: string }[];
      }>("https://fantasy.premierleague.com/api/bootstrap-static/"),
    ]);
    const playerPoints = new Map(
      live.elements.map((el) => [el.id, el.stats.total_points]),
    );
    const teamNames = new Map(
      boot.teams.map((team) => [team.id, team.short_name]),
    );
    const gameweekFixtures: GwSummaryFixture[] = fixtures
      .map((fixture) => ({
        id: fixture.id,
        homeTeam: teamNames.get(fixture.team_h) ?? "—",
        awayTeam: teamNames.get(fixture.team_a) ?? "—",
        homeScore: fixture.team_h_score,
        awayScore: fixture.team_a_score,
        kickoffTime: fixture.kickoff_time,
        started: fixture.started,
        finished: fixture.finished || fixture.finished_provisional,
      }))
      .sort((a, b) => {
        if (!a.kickoffTime) return b.kickoffTime ? 1 : 0;
        if (!b.kickoffTime) return -1;
        return a.kickoffTime.localeCompare(b.kickoffTime);
      });

    const teams: GwSummaryTeam[] = [];
    const playerOwners = new Map<number, GwSummaryPlayer["owners"]>();
    const chunkSize = 5;

    for (let i = 0; i < bundle.standings.length; i += chunkSize) {
      const chunk = bundle.standings.slice(i, i + chunkSize);
      const packs = await Promise.all(
        chunk.map(async (standing) => {
          const [picksJson, transfers] = await Promise.all([
            fetchJson<{
              entry_history: {
                event: number;
                points: number;
                points_on_bench: number;
              };
              picks: Pick[];
            }>(
              `https://fantasy.premierleague.com/api/entry/${standing.entry}/event/${gw}/picks/`,
            ),
            fetchJson<
              {
                element_in: number;
                element_out: number;
                event: number;
              }[]
            >(
              `https://fantasy.premierleague.com/api/entry/${standing.entry}/transfers/`,
            ).catch((error: unknown) => {
              console.error(
                `Unable to load FPL transfers for entry ${standing.entry}`,
                error,
              );
              return null;
            }),
          ]);
          if (picksJson.entry_history.event !== gw) {
            throw new Error(
              `FPL returned no GW${gw} points for entry ${standing.entry}`,
            );
          }
          return {
            standing,
            entryHistory: picksJson.entry_history,
            picks: picksJson.picks,
            transfers,
          };
        }),
      );

      for (const pack of packs) {
        const history = pack.entryHistory;
        const captain = pack.picks.find((p) => p.is_captain);
        const captainPlayer = boot.elements.find(
          (el) => el.id === captain?.element,
        );
        const captainName = captainPlayer?.web_name ?? "—";
        const captainPoints = captain
          ? (playerPoints.get(captain.element) ?? 0) * (captain.multiplier || 1)
          : 0;

        const gwTransfers =
          pack.transfers?.filter((t) => t.event === gw) ?? null;
        const transferGain =
          gwTransfers?.reduce(
            (sum, t) =>
              sum +
              (playerPoints.get(t.element_in) ?? 0) -
              (playerPoints.get(t.element_out) ?? 0),
            0,
          ) ?? null;

        teams.push({
          entry: pack.standing.entry,
          name: pack.standing.entry_name,
          manager: pack.standing.player_name,
          gwPoints: history?.points ?? 0,
          benchPoints: history?.points_on_bench ?? 0,
          captainName,
          captainPhoto: captainPlayer?.photo ?? null,
          captainPoints,
          transferCount: gwTransfers?.length ?? null,
          transferGain,
        });

        for (const pick of pack.picks) {
          const owners = playerOwners.get(pick.element) ?? [];
          owners.push({
            entry: pack.standing.entry,
            name: pack.standing.entry_name,
            manager: pack.standing.player_name,
          });
          playerOwners.set(pick.element, owners);
        }
      }
    }

    const topCandidates: GwSummaryPlayer[] = [];
    for (const el of boot.elements) {
      const points = playerPoints.get(el.id) ?? 0;
      if (points <= 0) continue;
      const owners = playerOwners.get(el.id);
      if (!owners?.length) continue;
      topCandidates.push({
        id: el.id,
        name: el.web_name,
        team: el.team,
        photo: el.photo ?? null,
        points,
        owners,
      });
    }

    const sortedTeams = [...teams].sort((a, b) => b.gwPoints - a.gwPoints);
    const highest = sortedTeams[0] ?? null;
    const lowest =
      [...teams].sort((a, b) => a.gwPoints - b.gwPoints)[0] ?? null;
    const bestCaptain =
      [...teams].sort((a, b) => b.captainPoints - a.captainPoints)[0] ?? null;
    const biggestBench =
      [...teams].sort((a, b) => b.benchPoints - a.benchPoints)[0] ?? null;
    const transfersAvailable = teams.every(
      (team) => team.transferCount !== null,
    );
    const transferTeams = transfersAvailable
      ? teams.filter((team) => (team.transferCount ?? 0) > 0)
      : [];
    const bestTransfer =
      [...transferTeams].sort(
        (a, b) => (b.transferGain ?? 0) - (a.transferGain ?? 0),
      )[0] ?? null;
    const worstTransfer =
      [...transferTeams].sort(
        (a, b) => (a.transferGain ?? 0) - (b.transferGain ?? 0),
      )[0] ?? null;
    const topPlayer =
      [...topCandidates].sort((a, b) => b.points - a.points)[0] ?? null;
    const collectTies = (
      selected: GwSummaryTeam | null,
      getValue: (team: GwSummaryTeam) => number | null,
      candidates: GwSummaryTeam[] = teams,
    ): GwSummaryTeam[] => {
      if (!selected) return [];
      const value = getValue(selected);
      return candidates.filter((team) => getValue(team) === value);
    };
    const tiedTeams = {
      highest: collectTies(highest, (team) => team.gwPoints),
      lowest: collectTies(lowest, (team) => team.gwPoints),
      bestCaptain: collectTies(bestCaptain, (team) => team.captainPoints),
      biggestBench: collectTies(biggestBench, (team) => team.benchPoints),
      bestTransfer: collectTies(
        bestTransfer,
        (team) => team.transferGain,
        transferTeams,
      ),
      worstTransfer: collectTies(
        worstTransfer,
        (team) => team.transferGain,
        transferTeams,
      ),
    };

    return {
      gw,
      eventName: event.name,
      deadline: event.deadline_time,
      finished: event.finished,
      upcoming: false,
      topPlayer,
      highest,
      lowest,
      bestCaptain,
      biggestBench,
      bestTransfer,
      worstTransfer,
      tieCounts: {
        highest: tiedTeams.highest.length,
        lowest: tiedTeams.lowest.length,
        bestCaptain: tiedTeams.bestCaptain.length,
        biggestBench: tiedTeams.biggestBench.length,
        bestTransfer: transfersAvailable ? tiedTeams.bestTransfer.length : null,
        worstTransfer: transfersAvailable
          ? tiedTeams.worstTransfer.length
          : null,
      },
      transfersAvailable,
      teams,
      tiedTeams,
      fixtures: gameweekFixtures,
      leagueMatches: bundle.matches
        .filter((match) => match.event === gw)
        .sort((a, b) => a.entry_1_name.localeCompare(b.entry_1_name, "vi")),
    } satisfies GwSummary;
  });

export type MarketPlayer = {
  id: number;
  name: string;
  teamId: number;
  photo: string;
  team: string;
  teamShort: string;
  price: number;
  priceChange: number;
  selectedBy: number;
  transfersIn: number;
  transfersOut: number;
};

export type FdrFixture = {
  opponent: string;
  opponentId: number;
  home: boolean;
  difficulty: number;
};

export type FdrTeam = {
  id: number;
  name: string;
  shortName: string;
  averageDifficulty: number | null;
  players: { id: number; name: string }[];
  fixtures: FdrFixture[][];
};

export type ExpectedPlayer = {
  id: number;
  name: string;
  teamShort: string;
  position: string;
  price: number;
  selectedBy: number;
  expectedPoints: number[];
  expectedMinutes: number[];
};

export type ExpectedLeagueTeam = {
  entry: number;
  name: string;
  manager: string;
  rank: number;
  expectedPoints: number[];
};

export type FplToolsBundle = {
  updatedAt: string;
  gameweek: number | null;
  priceSnapshotStatus: "ready" | "waiting" | "stale" | "storage-unavailable";
  priceSnapshotDate: string | null;
  previousPriceSnapshotDate: string | null;
  fdrGameweeks: number[];
  risers: MarketPlayer[];
  fallers: MarketPlayer[];
  transfersIn: MarketPlayer[];
  transfersOut: MarketPlayer[];
  fdrTeams: FdrTeam[];
  expectedPlayers: ExpectedPlayer[];
  expectedLeagueTeams: ExpectedLeagueTeam[];
};

let fplToolsCache: { at: number; cycle: string; data: FplToolsBundle } | null =
  null;

export const getFplTools = createServerFn({ method: "GET" }).handler(
  async () => {
    const refreshWindow = getVietnamPriceRefreshWindow();
    if (
      fplToolsCache &&
      fplToolsCache.cycle === refreshWindow.cycle &&
      Date.now() - fplToolsCache.at < 60_000
    ) {
      return fplToolsCache.data;
    }

    const [bootstrap, fixtures, league] = await Promise.all([
      fetchJson<{
        events: GwMeta[];
        teams: { id: number; name: string; short_name: string }[];
        elements: {
          id: number;
          web_name: string;
          photo: string;
          team: number;
          element_type: number;
          now_cost: number;
          cost_change_event: number;
          transfers_in_event: number;
          transfers_out_event: number;
          selected_by_percent: string;
          minutes: number;
          starts: number;
          goals_scored: number;
          assists: number;
          clean_sheets: number;
          goals_conceded: number;
          own_goals: number;
          penalties_saved: number;
          penalties_missed: number;
          yellow_cards: number;
          red_cards: number;
          saves: number;
          bonus: number;
          defensive_contribution_per_90: number;
          expected_goals: string;
          expected_assists: string;
          expected_goals_conceded: string;
          expected_goals_per_90: number;
          expected_assists_per_90: number;
          expected_goals_conceded_per_90: number;
          saves_per_90: number;
          chance_of_playing_next_round: number | null;
          status: string;
        }[];
      }>("https://fantasy.premierleague.com/api/bootstrap-static/"),
      fetchJson<
        {
          event: number | null;
          team_h: number;
          team_a: number;
          team_h_difficulty: number;
          team_a_difficulty: number;
        }[]
      >("https://fantasy.premierleague.com/api/fixtures/"),
      fetchJson<{ standings: { results: Standing[] } }>(
        `https://fantasy.premierleague.com/api/leagues-h2h/${LEAGUE_ID}/standings/`,
      ),
    ]);
    const { getDailyPriceChanges } =
      await import("./fpl-price-snapshots.server");
    const priceSnapshot = await getDailyPriceChanges(refreshWindow.cycle);

    const currentEvent =
      bootstrap.events.find((event) => event.is_current) ??
      [...bootstrap.events].reverse().find((event) => event.finished);
    const nextEvent =
      bootstrap.events.find((event) => event.is_next) ??
      bootstrap.events.find((event) => event.id > (currentEvent?.id ?? 0));
    const firstFdrEvent = nextEvent?.id ?? currentEvent?.id ?? 1;
    const fdrGameweeks = bootstrap.events
      .filter((event) => event.id >= firstFdrEvent)
      .map((event) => event.id);
    const teamById = new Map(bootstrap.teams.map((team) => [team.id, team]));
    const marketPlayers: MarketPlayer[] = bootstrap.elements.map((player) => {
      const team = teamById.get(player.team);
      return {
        id: player.id,
        name: player.web_name,
        teamId: player.team,
        photo: player.photo,
        team: team?.name ?? "—",
        teamShort: team?.short_name ?? "—",
        price: player.now_cost / 10,
        priceChange: (priceSnapshot.changes.get(player.id) ?? 0) / 10,
        selectedBy: Number(player.selected_by_percent) || 0,
        transfersIn: player.transfers_in_event,
        transfersOut: player.transfers_out_event,
      };
    });
    const teamPlayers = new Map<number, MarketPlayer[]>();
    for (const player of [...marketPlayers].sort(
      (a, b) => b.selectedBy - a.selectedBy,
    )) {
      const players = teamPlayers.get(player.teamId) ?? [];
      if (players.length < 3) {
        players.push(player);
        teamPlayers.set(player.teamId, players);
      }
    }

    const fixtureByTeam = new Map<number, Map<number, FdrFixture[]>>();
    for (const fixture of fixtures) {
      if (fixture.event === null || !fdrGameweeks.includes(fixture.event))
        continue;
      const homeTeam = teamById.get(fixture.team_h);
      const awayTeam = teamById.get(fixture.team_a);
      if (!homeTeam || !awayTeam) continue;

      const homeEvents =
        fixtureByTeam.get(fixture.team_h) ?? new Map<number, FdrFixture[]>();
      const homeGames = homeEvents.get(fixture.event) ?? [];
      homeGames.push({
        opponent: awayTeam.short_name,
        opponentId: awayTeam.id,
        home: true,
        difficulty: fixture.team_h_difficulty,
      });
      homeEvents.set(fixture.event, homeGames);
      fixtureByTeam.set(fixture.team_h, homeEvents);

      const awayEvents =
        fixtureByTeam.get(fixture.team_a) ?? new Map<number, FdrFixture[]>();
      const awayGames = awayEvents.get(fixture.event) ?? [];
      awayGames.push({
        opponent: homeTeam.short_name,
        opponentId: homeTeam.id,
        home: false,
        difficulty: fixture.team_a_difficulty,
      });
      awayEvents.set(fixture.event, awayGames);
      fixtureByTeam.set(fixture.team_a, awayEvents);
    }

    const fdrTeams: FdrTeam[] = bootstrap.teams.map((team) => {
      const teamFixtures = fixtureByTeam.get(team.id);
      const gameweekFixtures = fdrGameweeks.map(
        (gameweek) => teamFixtures?.get(gameweek) ?? [],
      );
      const allFixtures = gameweekFixtures.flat();
      return {
        id: team.id,
        name: team.name,
        shortName: team.short_name,
        averageDifficulty: allFixtures.length
          ? allFixtures.reduce(
              (total, fixture) => total + fixture.difficulty,
              0,
            ) / allFixtures.length
          : null,
        players: (teamPlayers.get(team.id) ?? []).map(({ id, name }) => ({
          id,
          name,
        })),
        fixtures: gameweekFixtures,
      };
    });

    const recentGameweeks = bootstrap.events
      .filter((event) => event.finished)
      .slice(-5);
    const recentGameweekIds = new Set(recentGameweeks.map((event) => event.id));
    const recentFixturesByTeam = new Map<number, number>();
    const seasonGameweekIds = new Set(
      bootstrap.events
        .filter((event) => event.finished || event.is_current)
        .map((event) => event.id),
    );
    const seasonFixturesByTeam = new Map<number, number>();
    for (const fixture of fixtures) {
      if (fixture.event === null) continue;
      if (recentGameweekIds.has(fixture.event)) {
        recentFixturesByTeam.set(
          fixture.team_h,
          (recentFixturesByTeam.get(fixture.team_h) ?? 0) + 1,
        );
        recentFixturesByTeam.set(
          fixture.team_a,
          (recentFixturesByTeam.get(fixture.team_a) ?? 0) + 1,
        );
      }
      if (seasonGameweekIds.has(fixture.event)) {
        seasonFixturesByTeam.set(
          fixture.team_h,
          (seasonFixturesByTeam.get(fixture.team_h) ?? 0) + 1,
        );
        seasonFixturesByTeam.set(
          fixture.team_a,
          (seasonFixturesByTeam.get(fixture.team_a) ?? 0) + 1,
        );
      }
    }

    const recentStatsByPlayer = new Map<
      number,
      { minutes: number; appearances: number; sixtyMinuteAppearances: number }
    >();
    const recentScores = await Promise.all(
      recentGameweeks.map((event) =>
        fetchJson<{ elements: { id: number; stats: { minutes: number } }[] }>(
          `https://fantasy.premierleague.com/api/event/${event.id}/live/`,
        ),
      ),
    );
    for (const score of recentScores) {
      for (const element of score.elements) {
        const recent = recentStatsByPlayer.get(element.id) ?? {
          minutes: 0,
          appearances: 0,
          sixtyMinuteAppearances: 0,
        };
        recent.minutes += element.stats.minutes;
        if (element.stats.minutes > 0) recent.appearances += 1;
        if (element.stats.minutes >= 60) recent.sixtyMinuteAppearances += 1;
        recentStatsByPlayer.set(element.id, recent);
      }
    }

    const positionCodes = ["", "GKP", "DEF", "MID", "FWD"];
    const expectedGoalsConcededByTeam = new Map<
      number,
      { total: number; minutes: number }
    >();
    const expectedGoalsByTeam = new Map<number, number>();
    for (const player of bootstrap.elements) {
      expectedGoalsByTeam.set(
        player.team,
        (expectedGoalsByTeam.get(player.team) ?? 0) +
          (Number(player.expected_goals) || 0),
      );
      if (player.minutes <= 0) continue;
      const teamRate = expectedGoalsConcededByTeam.get(player.team) ?? {
        total: 0,
        minutes: 0,
      };
      teamRate.total += player.expected_goals_conceded_per_90 * player.minutes;
      teamRate.minutes += player.minutes;
      expectedGoalsConcededByTeam.set(player.team, teamRate);
    }

    const teamExpectedGoalsPerMatch = new Map<number, number>();
    const teamExpectedGoalsConcededPer90 = new Map<number, number>();
    for (const team of bootstrap.teams) {
      const fixturesPlayed = seasonFixturesByTeam.get(team.id) ?? 0;
      if (fixturesPlayed > 0) {
        teamExpectedGoalsPerMatch.set(
          team.id,
          (expectedGoalsByTeam.get(team.id) ?? 0) / fixturesPlayed,
        );
      }

      const conceded = expectedGoalsConcededByTeam.get(team.id);
      if (conceded && conceded.minutes > 0) {
        teamExpectedGoalsConcededPer90.set(
          team.id,
          conceded.total / conceded.minutes,
        );
      }
    }
    const leagueAverageTeamExpectedGoalsPerMatch =
      teamExpectedGoalsPerMatch.size
        ? [...teamExpectedGoalsPerMatch.values()].reduce(
            (total, value) => total + value,
            0,
          ) / teamExpectedGoalsPerMatch.size
        : 0;
    const leagueAverageTeamExpectedGoalsConcededPer90 =
      teamExpectedGoalsConcededPer90.size
        ? [...teamExpectedGoalsConcededPer90.values()].reduce(
            (total, value) => total + value,
            0,
          ) / teamExpectedGoalsConcededPer90.size
        : 0;

    const expectedProjectionsByPlayerId = new Map<
      number,
      ReturnType<typeof projectExpectedPoints>
    >();
    const expectedPlayers: ExpectedPlayer[] = bootstrap.elements.map(
      (player) => {
        const team = teamById.get(player.team);
        const teamFixtures = fixtureByTeam.get(player.team);
        const recentStats = recentStatsByPlayer.get(player.id);
        const projections = projectExpectedPoints(
          {
            position: player.element_type,
            minutes: player.minutes,
            starts: player.starts,
            expectedGoals: Number(player.expected_goals) || 0,
            expectedGoalsPer90: player.expected_goals_per_90,
            expectedAssists: Number(player.expected_assists) || 0,
            expectedAssistsPer90: player.expected_assists_per_90,
            expectedGoalsConceded: Number(player.expected_goals_conceded) || 0,
            expectedGoalsConcededPer90: player.expected_goals_conceded_per_90,
            saves: player.saves,
            savesPer90: player.saves_per_90,
            penaltiesSaved: player.penalties_saved,
            bonus: player.bonus,
            defensiveContributionPer90: player.defensive_contribution_per_90,
            ownGoals: player.own_goals,
            penaltiesMissed: player.penalties_missed,
            yellowCards: player.yellow_cards,
            redCards: player.red_cards,
            chanceOfPlayingNextRound: player.chance_of_playing_next_round,
            status: player.status,
          },
          {
            seasonFixtures: seasonFixturesByTeam.get(player.team) ?? 0,
            recentFixtures: recentFixturesByTeam.get(player.team) ?? 0,
            recentMinutes: recentStats?.minutes ?? 0,
            recentAppearances: recentStats?.appearances ?? 0,
            recentSixtyMinuteAppearances:
              recentStats?.sixtyMinuteAppearances ?? 0,
          },
          fdrGameweeks.map((gameweek) =>
            (teamFixtures?.get(gameweek) ?? []).map((fixture) => ({
              ...fixture,
              teamExpectedGoalsConcededPer90:
                teamExpectedGoalsConcededPer90.get(player.team) ?? 1.35,
              opponentTeamExpectedGoalsConcededPer90:
                teamExpectedGoalsConcededPer90.get(fixture.opponentId) ??
                leagueAverageTeamExpectedGoalsConcededPer90 ??
                1.35,
              opponentExpectedGoalsPerMatch:
                teamExpectedGoalsPerMatch.get(fixture.opponentId) ??
                leagueAverageTeamExpectedGoalsPerMatch,
              leagueAverageTeamExpectedGoalsPerMatch,
              leagueAverageTeamExpectedGoalsConcededPer90,
            })),
          ),
        );
        expectedProjectionsByPlayerId.set(player.id, projections);

        return {
          id: player.id,
          name: player.web_name,
          teamShort: team?.short_name ?? "—",
          position: positionCodes[player.element_type] ?? "—",
          price: player.now_cost / 10,
          selectedBy: Number(player.selected_by_percent) || 0,
          expectedPoints: projections.map(
            (projection) => projection.expectedPoints,
          ),
          expectedMinutes: projections.map(
            (projection) => projection.expectedMinutes,
          ),
        };
      },
    );

    const picksEvent =
      currentEvent?.id ??
      [...bootstrap.events].reverse().find((event) => event.finished)?.id;
    const picksByTeam: { standing: Standing; picks: Pick[] }[] = [];
    if (picksEvent) {
      const chunkSize = 5;
      for (
        let index = 0;
        index < league.standings.results.length;
        index += chunkSize
      ) {
        const chunk = league.standings.results.slice(index, index + chunkSize);
        const teamPicks = await Promise.all(
          chunk.map(async (standing) => ({
            standing,
            picks: (
              await fetchJson<{ picks: Pick[] }>(
                `https://fantasy.premierleague.com/api/entry/${standing.entry}/event/${picksEvent}/picks/`,
              )
            ).picks,
          })),
        );
        picksByTeam.push(...teamPicks);
      }
    }

    const expectedByPlayerId = new Map(
      expectedPlayers.map((player) => [player.id, player]),
    );
    const expectedLeagueTeams: ExpectedLeagueTeam[] = picksByTeam.map(
      ({ standing, picks }) => ({
        entry: standing.entry,
        name: standing.entry_name,
        manager: standing.player_name,
        rank: standing.rank,
        expectedPoints: fdrGameweeks.map((_, gameweekIndex) => {
          const startingPicks = picks.filter((pick) => pick.position <= 11);
          const expected = startingPicks.reduce((total, pick) => {
            const playerPoints =
              expectedByPlayerId.get(pick.element)?.expectedPoints[
                gameweekIndex
              ] ?? 0;
            return total + playerPoints;
          }, 0);
          const captain = startingPicks.find((pick) => pick.is_captain);
          const viceCaptain = startingPicks.find(
            (pick) => pick.is_vice_captain,
          );
          const captainProjection = captain
            ? expectedProjectionsByPlayerId.get(captain.element)?.[
                gameweekIndex
              ]
            : undefined;
          const viceCaptainPoints = viceCaptain
            ? (expectedByPlayerId.get(viceCaptain.element)?.expectedPoints[
                gameweekIndex
              ] ?? 0)
            : 0;
          const captainAbsentProbability = captainProjection
            ? 1 - captainProjection.appearanceProbability
            : 0;
          return Number(
            (
              expected +
              (captain
                ? (expectedByPlayerId.get(captain.element)?.expectedPoints[
                    gameweekIndex
                  ] ?? 0)
                : 0) +
              viceCaptainPoints * captainAbsentProbability
            ).toFixed(2),
          );
        }),
      }),
    );

    const data: FplToolsBundle = {
      updatedAt: new Date().toISOString(),
      gameweek: currentEvent?.id ?? null,
      priceSnapshotStatus: priceSnapshot.status,
      priceSnapshotDate: priceSnapshot.latestDate,
      previousPriceSnapshotDate: priceSnapshot.previousDate,
      fdrGameweeks,
      risers: marketPlayers
        .filter((player) => player.priceChange > 0)
        .sort(
          (a, b) =>
            b.priceChange - a.priceChange || b.transfersIn - a.transfersIn,
        ),
      fallers: marketPlayers
        .filter((player) => player.priceChange < 0)
        .sort(
          (a, b) =>
            a.priceChange - b.priceChange || b.transfersOut - a.transfersOut,
        ),
      transfersIn: [...marketPlayers]
        .filter((player) => player.transfersIn > 0)
        .sort((a, b) => b.transfersIn - a.transfersIn)
        .slice(0, 10),
      transfersOut: [...marketPlayers]
        .filter((player) => player.transfersOut > 0)
        .sort((a, b) => b.transfersOut - a.transfersOut)
        .slice(0, 10),
      fdrTeams,
      expectedPlayers,
      expectedLeagueTeams,
    };
    fplToolsCache = { at: Date.now(), cycle: refreshWindow.cycle, data };
    return data;
  },
);
