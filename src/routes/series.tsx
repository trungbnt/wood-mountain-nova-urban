import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { getLeague } from "@/lib/fpl";
import { Shell } from "@/components/shell";
import { currentSerie, serieRanges, serieTable } from "@/lib/series";

export const Route = createFileRoute("/series")({
  loader: () => getLeague(),
  component: SeriesPage,
});

function SeriesPage() {
  const data = Route.useLoaderData();
  const ranges = serieRanges();
  const nextUnfinishedEvent = data.events
    .filter((event) => !event.finished)
    .sort((a, b) => a.id - b.id)[0];
  const initial = nextUnfinishedEvent
    ? currentSerie(nextUnfinishedEvent.id).id
    : ranges[ranges.length - 1].id;
  const [id, setId] = useState(initial);
  const range = ranges.find((r) => r.id === id) ?? ranges[0];
  const rows = useMemo(() => serieTable(data.matches, data.standings, range), [data, range]);

  return (
    <Shell updated={data.updatedAt}>
      <p className="text-xs font-semibold tracking-[0.16em] text-primary">MUSVN · BẢNG ĐUA</p>
      <h1 className="font-display text-4xl">Đua Serie</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted">
        9 Serie đầu gồm 4 vòng liên tiếp, có giải nhất và nhì. Serie 10 chỉ vòng 37–38, chỉ giải nhất. Xếp hạng trong Serie theo điểm H2H, hòa thì xét tổng điểm FPL trong Serie.
      </p>
      <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
        {ranges.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => setId(r.id)}
            className={`h-10 shrink-0 rounded-full px-4 text-sm ${
              id === r.id ? "bg-primary text-primary-fg" : "border border-line bg-surface"
            }`}
          >
            Serie {r.id}
          </button>
        ))}
      </div>
      <p className="mt-2 text-sm font-medium">{range.label}</p>
      <div className="mt-3 overflow-x-auto rounded-card border border-line bg-surface">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="text-xs uppercase tracking-wide text-muted">
            <tr className="border-b border-line">
              <th className="px-4 py-3">#</th>
              <th className="px-4 py-3">Đội</th>
              <th className="px-3 py-3 text-right">Trận</th>
              <th className="px-3 py-3 text-right">Thắng</th>
              <th className="px-3 py-3 text-right">Hòa</th>
              <th className="px-3 py-3 text-right">Thua</th>
              <th className="px-3 py-3 text-right">Điểm FPL</th>
              <th className="px-4 py-3 text-right">Điểm H2H</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.entry} className="border-b border-line last:border-0">
                <td className="px-4 py-3">
                  {i === 0 ? <span className="font-semibold text-gold">1</span> : i + 1}
                </td>
                <td className="px-4 py-3">
                  <Link to="/team/$entryId" params={{ entryId: String(r.entry) }} className="font-semibold hover:text-primary">
                    {r.name}
                  </Link>
                  <div className="text-xs text-muted">{r.manager}</div>
                </td>
                <td className="px-3 py-3 text-right">{r.played}</td>
                <td className="px-3 py-3 text-right">{r.w}</td>
                <td className="px-3 py-3 text-right">{r.d}</td>
                <td className="px-3 py-3 text-right">{r.l}</td>
                <td className="px-3 py-3 text-right">{r.fpl}</td>
                <td className="px-4 py-3 text-right text-lg font-bold">{r.pts}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Shell>
  );
}
