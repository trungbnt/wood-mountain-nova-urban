import { createServerFn } from "@tanstack/react-start";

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
  provisional: boolean;
  byEntry: Record<number, number>;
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
  let page = 1;
  for (let i = 0; i < 12; i++) {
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
  const deadlinePassed = current ? Date.parse(current.deadline_time) <= Date.now() : false;
  data.live =
    current && deadlinePassed && !current.finished
      ? await loadLive(current.id, data.standings.map((s) => s.entry))
      : null;

  cache = { at: Date.now(), data };
  return data;
}

async function loadLive(eventId: number, entries: number[]): Promise<LiveScore> {
  const [live, fixtures, boot] = await Promise.all([
    fetchJson<{ elements: { id: number; stats: { total_points: number; minutes: number } }[] }>(
      `https://fantasy.premierleague.com/api/event/${eventId}/live/`,
    ),
    fetchJson<{ team_h: number; team_a: number; started: boolean; finished: boolean }[]>(
      `https://fantasy.premierleague.com/api/fixtures/?event=${eventId}`,
    ),
    fetchJson<{ elements: { id: number; team: number }[] }>(
      "https://fantasy.premierleague.com/api/bootstrap-static/",
    ),
  ]);

  const pts = new Map<number, { points: number; minutes: number }>();
  for (const el of live.elements) {
    pts.set(el.id, { points: el.stats.total_points, minutes: el.stats.minutes });
  }
  const teamOf = new Map(boot.elements.map((e) => [e.id, e.team]));
  const fxByTeam = new Map<number, { started: boolean; finished: boolean }[]>();
  for (const f of fixtures) {
    for (const t of [f.team_h, f.team_a]) {
      const list = fxByTeam.get(t) ?? [];
      list.push({ started: f.started, finished: f.finished });
      fxByTeam.set(t, list);
    }
  }

  const didNotPlay = (id: number) => {
    const row = pts.get(id);
    if (!row || row.minutes > 0) return false;
    const games = fxByTeam.get(teamOf.get(id) ?? -1) ?? [];
    return games.length > 0 && games.every((g) => g.finished);
  };

  const byEntry: Record<number, number> = {};
  const chunkSize = 5;
  for (let i = 0; i < entries.length; i += chunkSize) {
    const slice = entries.slice(i, i + chunkSize);
    const packs = await Promise.all(
      slice.map(async (entry) => {
        try {
          const body = await fetchJson<{
            picks: { element: number; position: number; multiplier: number }[];
          }>(`https://fantasy.premierleague.com/api/entry/${entry}/event/${eventId}/picks/`);
          return { entry, picks: body.picks };
        } catch {
          return { entry, picks: [] as { element: number; position: number; multiplier: number }[] };
        }
      }),
    );
    for (const pack of packs) {
      const xi = pack.picks.filter((p) => p.position <= 11);
      const bench = pack.picks.filter((p) => p.position > 11).sort((a, b) => a.position - b.position);
      const active = xi.map((p) => ({ ...p }));
      for (const slot of active) {
        if (!didNotPlay(slot.element)) continue;
        const sub = bench.find((b) => !didNotPlay(b.element) && (pts.get(b.element)?.minutes ?? 0) > 0);
        if (!sub) continue;
        slot.element = sub.element;
        bench.splice(bench.indexOf(sub), 1);
      }
      byEntry[pack.entry] = active.reduce((sum, p) => sum + (pts.get(p.element)?.points ?? 0) * (p.multiplier || 1), 0);
    }
  }

  return { event: eventId, provisional: true, byEntry };
}

export const getLeague = createServerFn({ method: "GET" }).handler(async () => {
  return loadBundle();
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
  history: { event: number; points: number; total_points: number; rank: number; event_transfers: number; event_transfers_cost: number; points_on_bench: number }[];
  chips: { name: string; event: number }[];
  picks: Pick[];
  gw: number;
  players: Record<number, ElementLite>;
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

    const [entry, history, picks, boot] = await Promise.all([
      fetchJson<TeamDash["entry"]>(
        `https://fantasy.premierleague.com/api/entry/${data.entryId}/`,
      ),
      fetchJson<{
        current: TeamDash["history"];
        chips: TeamDash["chips"];
      }>(`https://fantasy.premierleague.com/api/entry/${data.entryId}/history/`),
      fetchJson<{ picks: Pick[] }>(
        `https://fantasy.premierleague.com/api/entry/${data.entryId}/event/${current}/picks/`,
      ),
      fetchJson<{ elements: ElementLite[] }>(
        "https://fantasy.premierleague.com/api/bootstrap-static/",
      ),
    ]);

    const wanted = new Set(picks.picks.map((p) => p.element));
    const players: Record<number, ElementLite> = {};
    for (const el of boot.elements) {
      if (wanted.has(el.id)) {
        players[el.id] = {
          id: el.id,
          web_name: el.web_name,
          team: el.team,
          element_type: el.element_type,
          now_cost: el.now_cost,
        };
      }
    }

    return {
      entry,
      history: history.current,
      chips: history.chips,
      picks: picks.picks,
      gw: current,
      players,
    } satisfies TeamDash;
  });
