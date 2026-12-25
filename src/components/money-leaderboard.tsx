import { Link } from "@tanstack/react-router";
import type { AwardSummary } from "@/lib/achievement-awards";

const money = (value: number) => `${new Intl.NumberFormat("vi-VN").format(value)}đ`;

export function MoneyLeaderboard({ rows }: { rows: AwardSummary["leaderboard"] }) {
  const orderedRows = [...rows].sort(
    (a, b) =>
      b.total - a.total ||
      b.confirmed - a.confirmed ||
      a.team.rank - b.team.rank,
  );

  return (
    <div className="overflow-hidden rounded-2xl border border-line">
      <div className="grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-2 bg-bg px-3 py-2 text-[10px] font-bold uppercase tracking-wide text-muted sm:grid-cols-[3rem_minmax(0,1fr)_7rem_7rem_8rem] sm:gap-3 sm:px-4">
        <span>#</span><span>Đội</span><span className="text-right sm:hidden">Tổng tạm tính</span>
        <span className="hidden text-right sm:block">Đã chốt</span><span className="hidden text-right sm:block">Tạm tính</span><span className="hidden text-right sm:block">Tổng nhận</span>
      </div>
      <ol className="divide-y divide-line">
        {orderedRows.map(({ team, confirmed, provisional, total }, index) => (
          <li key={team.entry} className="grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-2 px-3 py-2.5 text-sm sm:grid-cols-[3rem_minmax(0,1fr)_7rem_7rem_8rem] sm:gap-3 sm:px-4">
            <span className={`font-display text-lg ${index === 0 ? "text-gold" : "text-muted"}`}>{index + 1}</span>
            <span className="min-w-0">
              <Link to="/team/$entryId" params={{ entryId: String(team.entry) }} className="block truncate font-semibold hover:text-primary">{team.name}</Link>
              <small className="block truncate text-xs text-muted">{team.manager}</small>
            </span>
            <span className="text-right font-bold text-primary sm:hidden">{money(total)}</span>
            <span className="hidden text-right text-xs sm:block">{money(confirmed)}</span>
            <span className="hidden text-right text-xs text-muted sm:block">{money(provisional)}</span>
            <span className="hidden text-right font-bold text-primary sm:block">{money(total)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
