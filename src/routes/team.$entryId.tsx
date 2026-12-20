import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { getLeague, getTeam } from "@/lib/fpl";
import { Shell } from "@/components/shell";
import { PlayerPhoto } from "@/components/player-photo";
import { PlayerProfileDialog } from "@/components/player-profile-dialog";

export const Route = createFileRoute("/team/$entryId")({
  loader: async ({ params }) => {
    const entryId = Number(params.entryId);
    const [league, team] = await Promise.all([getLeague(), getTeam({ data: { entryId } })]);
    return { league, team, entryId };
  },
  component: TeamPage,
  errorComponent: ({ error }) => (
    <Shell>
      <h1 className="font-display text-3xl">Không mở được đội</h1>
      <p className="mt-2 text-sm text-muted">{error instanceof Error ? error.message : "Lỗi không xác định"}</p>
      <Link to="/" className="mt-4 inline-flex h-11 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-fg">
        Về trang chủ
      </Link>
    </Shell>
  ),
});

const POS = ["", "Thủ môn", "Hậu vệ", "Tiền vệ", "Tiền đạo"];

function TeamPage() {
  const { league, team } = Route.useLoaderData();
  const [selectedPlayerId, setSelectedPlayerId] = useState<number | null>(null);
  const row = league.standings.find((s) => s.entry === team.entry.id);
  const recent = [...team.history].slice(-6).reverse();
  const xi = team.picks.filter((p) => p.position <= 11);
  const bench = team.picks.filter((p) => p.position > 11);

  return (
    <Shell updated={league.updatedAt}>
      <p className="text-xs font-semibold tracking-[0.16em] text-primary">DASHBOARD</p>
      <h1 className="font-display text-4xl">{team.entry.name}</h1>
      <p className="text-sm text-muted">
        {team.entry.player_first_name} {team.entry.player_last_name}
        {row ? ` · hạng H2H #${row.rank}` : ""}
      </p>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Box k="Điểm mùa" v={String(team.entry.summary_overall_points)} />
        <Box k="Rank thế giới" v={team.entry.summary_overall_rank.toLocaleString("vi-VN")} />
        <Box k={`GW${team.gw}`} v={String(team.entry.summary_event_points)} />
        <Box k="H2H" v={row ? `${row.total} pts` : "—"} />
      </div>

      <section className="mt-6">
        <h2 className="font-display text-2xl">Đội hình GW{team.gw}</h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {xi.map((p) => {
            const el = team.players[p.element];
            return (
              <li key={p.element} className="team-player-item">
                <button
                  type="button"
                  className="team-player-button"
                  aria-label={`Xem thống kê ${el?.web_name ?? `cầu thủ ${p.element}`}`}
                  onClick={() => setSelectedPlayerId(p.element)}
                >
                  <PlayerPhoto
                    photo={el?.photo}
                    name={el?.web_name ?? `Cầu thủ ${p.element}`}
                    className="team-player-photo"
                  />
                  <span className="team-player-copy">
                    <strong>
                      {el?.web_name ?? `#${p.element}`}
                      {p.is_captain ? " (C)" : p.is_vice_captain ? " (V)" : ""}
                    </strong>
                    <small>{POS[el?.element_type ?? 0]}</small>
                  </span>
                  <span className="team-player-multiplier">x{p.multiplier}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <p className="mt-3 text-xs uppercase tracking-wide text-muted">Dự bị</p>
        <div className="team-bench-list">
          {bench.map((p) => {
            const el = team.players[p.element];
            return (
              <button
                type="button"
                key={p.element}
                className="team-bench-player"
                onClick={() => setSelectedPlayerId(p.element)}
              >
                {el?.web_name ?? String(p.element)}
              </button>
            );
          })}
        </div>
      </section>

      <section className="mt-6">
        <h2 className="font-display text-2xl">6 vòng gần nhất</h2>
        <div className="mt-3 overflow-x-auto rounded-card border border-line bg-surface">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="text-xs uppercase text-muted">
              <tr className="border-b border-line">
                <th className="px-4 py-3">GW</th>
                <th className="px-3 py-3 text-right">Điểm</th>
                <th className="px-3 py-3 text-right">Bench</th>
                <th className="px-3 py-3 text-right">Hits</th>
                <th className="px-4 py-3 text-right">Tổng</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((h) => (
                <tr key={h.event} className="border-b border-line last:border-0">
                  <td className="px-4 py-3">GW{h.event}</td>
                  <td className="px-3 py-3 text-right font-semibold">{h.points}</td>
                  <td className="px-3 py-3 text-right">{h.points_on_bench}</td>
                  <td className="px-3 py-3 text-right">{h.event_transfers_cost ? `-${h.event_transfers_cost}` : "0"}</td>
                  <td className="px-4 py-3 text-right">{h.total_points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <PlayerProfileDialog
        playerId={selectedPlayerId}
        onClose={() => setSelectedPlayerId(null)}
      />
    </Shell>
  );
}

function Box({ k, v }: { k: string; v: string }) {
  return (
    <div className="rounded-2xl border border-line bg-surface px-4 py-4">
      <div className="text-xs uppercase tracking-wide text-muted">{k}</div>
      <div className="mt-1 font-display text-2xl">{v}</div>
    </div>
  );
}
