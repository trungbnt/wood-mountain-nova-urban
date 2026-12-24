import { createFileRoute, Link } from "@tanstack/react-router";
import { getLeague, type H2HMatch, type Standing } from "@/lib/fpl";
import { Shell } from "@/components/shell";
import { useRouter } from "@tanstack/react-router";

type DisplayStanding = Standing & { currentH2hPoints: number };

export const Route = createFileRoute("/standings")({
  loader: () => getLeague(),
  component: Standings,
});

function Standings() {
  const data = Route.useLoaderData();
  const router = useRouter();
  const gw = data.events.find((e) => e.is_current);
  const provisional = !!gw && !gw.finished && data.live?.event === gw.id;
  const standings = provisional && gw
    ? addCurrentGameweekResults(data.standings, data.matches, gw.id)
    : data.standings.map((standing) => ({ ...standing, currentH2hPoints: 0 }));

  return (
    <Shell updated={data.updatedAt}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-[0.16em] text-primary">BẢNG XẾP HẠNG</p>
          <h1 className="font-display text-4xl">{data.leagueName}</h1>
          <p className="text-sm text-muted">
            Đối đầu · {gw ? gw.name : "Mùa 2026/27"}
            {gw?.finished ? " · đã xong" : ""}
          </p>
          {provisional ? (
            <span className="mt-3 inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              <span className="size-2 animate-pulse rounded-full bg-primary" />
              {gw.name} đang diễn ra — kết quả tạm tính
            </span>
          ) : null}
        </div>
        <button
          type="button"
          onClick={() => router.invalidate()}
          className="h-11 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-fg"
        >
          Làm mới
        </button>
      </div>
      <div className="mt-5 overflow-x-auto rounded-card border border-line bg-surface">
        <table className="w-full min-w-[340px] text-left text-sm sm:min-w-[720px]">
          <thead className="text-xs uppercase tracking-wide text-muted">
            <tr className="border-b border-line">
              <th className="px-4 py-3">#</th>
              <th className="px-4 py-3">HLV / đội</th>
              <th className="hidden px-3 py-3 text-right sm:table-cell">Thắng</th>
              <th className="hidden px-3 py-3 text-right sm:table-cell">Hòa</th>
              <th className="hidden px-3 py-3 text-right sm:table-cell">Thua</th>
              <th className="whitespace-nowrap px-1 py-3 text-right sm:hidden">T-H-B</th>
              <th className="hidden px-3 py-3 text-right sm:table-cell">Điểm FPL</th>
              <th className="px-4 py-3 text-right">Điểm H2H</th>
            </tr>
          </thead>
          <tbody>
            {standings.map((s) => (
              <tr key={s.entry} className="border-b border-line last:border-0">
                <td className="px-4 py-3 font-semibold">{s.rank}</td>
                <td className="px-4 py-3">
                  <Link to="/team/$entryId" params={{ entryId: String(s.entry) }} className="font-semibold hover:text-primary">
                    {s.player_name}
                  </Link>
                  <div className="text-xs text-muted">{s.entry_name}</div>
                </td>
                <td className="hidden px-3 py-3 text-right text-primary sm:table-cell">{s.matches_won}</td>
                <td className="hidden px-3 py-3 text-right sm:table-cell">{s.matches_drawn}</td>
                <td className="hidden px-3 py-3 text-right text-accent sm:table-cell">{s.matches_lost}</td>
                <td className="px-2 py-3 text-right text-xs sm:hidden">
                  <span className="whitespace-nowrap">{s.matches_won}-{s.matches_drawn}-{s.matches_lost}</span>
                </td>
                <td className="hidden px-3 py-3 text-right sm:table-cell">{s.points_for}</td>
                <td className="px-4 py-3 text-right">
                  <span className="text-lg font-bold">{s.total}</span>
                  {provisional ? (
                    <span className={`ml-2 text-xs font-semibold ${s.currentH2hPoints ? "text-primary" : "text-muted"}`}>
                      +{s.currentH2hPoints}
                    </span>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Shell>
  );
}

function addCurrentGameweekResults(
  standings: Standing[],
  matches: H2HMatch[],
  eventId: number,
): DisplayStanding[] {
  const byEntry = new Map(
    standings.map((standing) => [standing.entry, { ...standing, currentH2hPoints: 0 }]),
  );

  for (const match of matches) {
    if (match.event !== eventId) continue;

    const left = byEntry.get(match.entry_1_entry);
    const right = byEntry.get(match.entry_2_entry);
    if (!left || !right) continue;

    left.matches_played += 1;
    right.matches_played += 1;
    left.points_for += match.entry_1_points;
    right.points_for += match.entry_2_points;

    if (match.entry_1_points > match.entry_2_points) {
      left.matches_won += 1;
      right.matches_lost += 1;
      left.total += 3;
      left.currentH2hPoints = 3;
    } else if (match.entry_1_points < match.entry_2_points) {
      left.matches_lost += 1;
      right.matches_won += 1;
      right.total += 3;
      right.currentH2hPoints = 3;
    } else {
      left.matches_drawn += 1;
      right.matches_drawn += 1;
      left.total += 1;
      right.total += 1;
      left.currentH2hPoints = 1;
      right.currentH2hPoints = 1;
    }
  }

  return [...byEntry.values()]
    .sort((a, b) => b.total - a.total || b.points_for - a.points_for || a.rank - b.rank)
    .map((standing, index) => ({ ...standing, rank: index + 1 }));
}
