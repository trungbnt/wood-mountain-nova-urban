import { createFileRoute, Link } from "@tanstack/react-router";
import { getLeague } from "@/lib/fpl";
import { Shell } from "@/components/shell";
import { useRouter } from "@tanstack/react-router";

export const Route = createFileRoute("/standings")({
  loader: () => getLeague(),
  component: Standings,
});

function Standings() {
  const data = Route.useLoaderData();
  const router = useRouter();
  const gw = data.events.find((e) => e.is_current);

  return (
    <Shell updated={data.updatedAt}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-[0.16em] text-primary">BẢNG XẾP HẠNG</p>
          <h1 className="font-display text-4xl">{data.leagueName}</h1>
          <p className="text-sm text-muted">
            Head-to-Head · {gw ? gw.name : "Mùa 2026/27"}
            {gw?.finished ? " · đã xong" : ""}
          </p>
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
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="text-xs uppercase tracking-wide text-muted">
            <tr className="border-b border-line">
              <th className="px-4 py-3">#</th>
              <th className="px-4 py-3">Manager</th>
              <th className="px-3 py-3 text-right">W</th>
              <th className="px-3 py-3 text-right">D</th>
              <th className="px-3 py-3 text-right">L</th>
              <th className="px-3 py-3 text-right">FPL</th>
              <th className="px-4 py-3 text-right">H2H</th>
            </tr>
          </thead>
          <tbody>
            {data.standings.map((s) => (
              <tr key={s.entry} className="border-b border-line last:border-0">
                <td className="px-4 py-3 font-semibold">{s.rank}</td>
                <td className="px-4 py-3">
                  <Link to="/team/$entryId" params={{ entryId: String(s.entry) }} className="font-semibold hover:text-primary">
                    {s.player_name}
                  </Link>
                  <div className="text-xs text-muted">{s.entry_name}</div>
                </td>
                <td className="px-3 py-3 text-right text-primary">{s.matches_won}</td>
                <td className="px-3 py-3 text-right">{s.matches_drawn}</td>
                <td className="px-3 py-3 text-right text-accent">{s.matches_lost}</td>
                <td className="px-3 py-3 text-right">{s.points_for}</td>
                <td className="px-4 py-3 text-right text-lg font-bold">{s.total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Shell>
  );
}
