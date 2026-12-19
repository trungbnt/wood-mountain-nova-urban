import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import {
  Award,
  ChevronDown,
  Crown,
  Skull,
  Sofa,
  TrendingDown,
  TrendingUp,
  Trophy,
} from "lucide-react";
import { getGwSummary, type GwSummaryTeam } from "@/lib/fpl";
import { Shell } from "@/components/shell";

export const Route = createFileRoute("/gw-summary")({
  loader: () => getGwSummary({ data: {} }),
  component: GwSummaryPage,
});

function GwSummaryPage() {
  const initial = Route.useLoaderData();
  const router = useRouter();
  const [gw, setGw] = useState(initial.gw);
  const [data, setData] = useState(initial);
  const [loading, setLoading] = useState(false);

  const selectGw = async (next: number) => {
    setGw(next);
    setLoading(true);
    try {
      const nextData = await getGwSummary({ data: { gw: next } });
      setData(nextData);
      await router.invalidate();
    } finally {
      setLoading(false);
    }
  };

  const date = new Date(data.deadline).toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
  const completed = data.finished ? "Đã kết thúc" : "Đang cập nhật";

  return (
    <Shell>
      <div className="gw-summary-head">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">
            MUSVN · {completed}
          </p>
          <h1 className="gw-title">
            <span>Gameweek</span>
            <strong>Summary</strong>
          </h1>
        </div>
        <div className="gw-picker-wrap">
          <select
            aria-label="Chọn Gameweek"
            value={gw}
            disabled={loading}
            onChange={(e) => void selectGw(Number(e.target.value))}
            className="gw-picker"
          >
            {Array.from({ length: 38 }, (_, i) => i + 1).map((id) => (
              <option key={id} value={id}>GW{id}</option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none size-4" />
        </div>
      </div>

      <div className="gw-meta">
        <span>{date}</span>
        <span className="gw-meta-line" />
        <span>MUSVN Premier League</span>
        <strong>GW{gw}</strong>
      </div>

      <section className="gw-top-card">
        <div className="gw-player-badge" aria-hidden="true">
          <span>{data.topPlayer?.name.slice(0, 1) ?? "F"}</span>
        </div>
        <div className="gw-top-copy">
          <p><Award className="size-4" /> Top player this GW</p>
          <h2>{data.topPlayer?.name ?? "Chưa có dữ liệu"}</h2>
          {data.topPlayer ? (
            <div className="gw-owner-list">
              {data.topPlayer.owners.map((owner) => owner.manager).join(", ")}
            </div>
          ) : null}
        </div>
        <div className="gw-top-score">
          <strong>{data.topPlayer?.points ?? 0}</strong>
          <span>PTS</span>
        </div>
      </section>

      <section className="gw-stat-grid">
        <StatCard
          icon={<Trophy />}
          tone="gold"
          label="Highest"
          value={data.highest?.gwPoints}
          unit="pts"
          team={data.highest}
        />
        <StatCard
          icon={<Skull />}
          tone="red"
          label="Lowest"
          value={data.lowest?.gwPoints}
          unit="pts"
          team={data.lowest}
        />
        <StatCard
          icon={<Crown />}
          tone="blue"
          label="Best captain"
          value={data.bestCaptain?.captainPoints}
          unit="cap pts"
          team={data.bestCaptain}
          detail={data.bestCaptain?.captainName}
        />
        <StatCard
          icon={<Sofa />}
          tone="violet"
          label="Biggest bench"
          value={data.biggestBench?.benchPoints}
          unit="pts"
          team={data.biggestBench}
        />
        <StatCard
          icon={<TrendingUp />}
          tone="green"
          label="Best transfer"
          value={data.bestTransfer?.transferGain}
          unit="transfer pts"
          team={data.bestTransfer}
          detail={data.bestTransfer ? `${data.bestTransfer.transferCount} transfer${data.bestTransfer.transferCount === 1 ? "" : "s"}` : undefined}
          unavailable={!data.transfersAvailable}
        />
        <StatCard
          icon={<TrendingDown />}
          tone="orange"
          label="Worst transfer"
          value={data.worstTransfer?.transferGain}
          unit="transfer pts"
          team={data.worstTransfer}
          detail={data.worstTransfer ? `${data.worstTransfer.transferCount} transfer${data.worstTransfer.transferCount === 1 ? "" : "s"}` : undefined}
          unavailable={!data.transfersAvailable}
        />
      </section>

      <section className="gw-ranking">
        <div className="gw-ranking-head">
          <h2>Điểm từng team</h2>
          <Link to="/live">Xem Live H2H</Link>
        </div>
        <div className="gw-ranking-grid">
          {[...data.teams]
            .sort((a, b) => b.gwPoints - a.gwPoints)
            .map((team, index) => (
              <Link
                key={team.entry}
                to="/team/$entryId"
                params={{ entryId: String(team.entry) }}
                className="gw-ranking-row"
              >
                <span className={index === 0 ? "gw-rank gold" : "gw-rank"}>{index + 1}</span>
                <span className="gw-team">
                  <strong>{team.name}</strong>
                  <small>{team.manager}</small>
                </span>
                <b>{team.gwPoints}</b>
              </Link>
            ))}
        </div>
      </section>
    </Shell>
  );
}

function StatCard({
  icon,
  tone,
  label,
  value,
  unit,
  team,
  detail,
  unavailable = false,
}: {
  icon: ReactNode;
  tone: string;
  label: string;
  value?: number | null;
  unit: string;
  team: GwSummaryTeam | null;
  detail?: string;
  unavailable?: boolean;
}) {
  return (
    <article className={`gw-stat-card tone-${tone}`}>
      <div className="gw-stat-icon">{icon}</div>
      <p>{label}</p>
      {detail ? <span className="gw-stat-detail">{detail}</span> : null}
      {team ? (
        <Link
          to="/team/$entryId"
          params={{ entryId: String(team.entry) }}
          className="gw-stat-team"
        >
          {team.name}
        </Link>
      ) : (
        <span className="gw-stat-team">
          {unavailable ? "Tạm thời không khả dụng" : "Chưa có dữ liệu"}
        </span>
      )}
      <div className="gw-stat-score">
        <strong>{value ?? "—"}</strong>
        <span>{unit}</span>
      </div>
    </article>
  );
}
