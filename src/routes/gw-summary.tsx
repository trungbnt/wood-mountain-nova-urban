import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Award,
  CalendarDays,
  ChevronDown,
  Crown,
  Skull,
  Sofa,
  TrendingDown,
  TrendingUp,
  Trophy,
  X,
} from "lucide-react";
import { getGwSummary, type GwSummaryTeam } from "@/lib/fpl";
import { Shell } from "@/components/shell";
import { PlayerPhoto } from "@/components/player-photo";

export const Route = createFileRoute("/gw-summary")({
  validateSearch: (search: Record<string, unknown>) => {
    const gw = Number(search.gw);
    return Number.isInteger(gw) && gw >= 1 && gw <= 38 ? { gw } : {};
  },
  loaderDeps: ({ search }) => ({ gw: search.gw }),
  loader: ({ deps }) => getGwSummary({ data: { gw: deps.gw } }),
  component: GwSummaryPage,
});

function GwSummaryPage() {
  const initial = Route.useLoaderData();
  const router = useRouter();
  const managersDialogRef = useRef<HTMLDialogElement>(null);
  const [gw, setGw] = useState(initial.gw);
  const [data, setData] = useState(initial);
  const [loading, setLoading] = useState(false);
  const [managerDialog, setManagerDialog] = useState<{
    title: string;
    teams: GwSummaryTeam[];
  } | null>(null);

  useEffect(() => {
    setGw(initial.gw);
    setData(initial);
  }, [initial]);

  useEffect(() => {
    const dialog = managersDialogRef.current;
    if (!dialog) return;
    if (managerDialog && !dialog.open) dialog.showModal();
    if (!managerDialog && dialog.open) dialog.close();
  }, [managerDialog]);

  const selectGw = async (next: number) => {
    setGw(next);
    setManagerDialog(null);
    setLoading(true);
    try {
      await router.navigate({ to: "/gw-summary", search: { gw: next } });
    } finally {
      setLoading(false);
    }
  };

  const date = new Date(data.deadline).toLocaleDateString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
  const completed = data.finished ? "Đã kết thúc" : "Đang cập nhật";
  const gameweekStarted = data.fixtures.some((fixture) => fixture.started);
  const matchdayStatus = data.finished
    ? "Đã kết thúc"
    : gameweekStarted
      ? "Đang diễn ra"
      : "Sắp diễn ra";

  if (data.upcoming) {
    return (
      <Shell>
        <div className="gw-summary-head">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">MUSVN · TỔNG KẾT VÒNG</p>
            <h1 className="gw-title"><span>Tổng kết</span><strong>Vòng đấu</strong></h1>
          </div>
          <div className="gw-picker-wrap">
            <select aria-label="Chọn Gameweek" value={gw} disabled={loading} onChange={(e) => void selectGw(Number(e.target.value))} className="gw-picker">
              {Array.from({ length: 38 }, (_, i) => i + 1).map((id) => <option key={id} value={id}>GW{id}</option>)}
            </select>
            <ChevronDown className="pointer-events-none size-4" />
          </div>
        </div>
        <div className="gw-meta"><span>{date}</span><span className="gw-meta-line" /><span>MUSVN Premier League</span><strong>GW{gw}</strong></div>
        <section className="gw-upcoming-notice" aria-live="polite">
          <CalendarDays className="size-8 shrink-0" aria-hidden="true" />
          <div>
            <h2>Gameweek này chưa diễn ra</h2>
            <p>Điểm số và các thành tích sẽ xuất hiện sau khi trận đấu đầu tiên bắt đầu. Hẹn bạn quay lại vào ngày {date} nhé!</p>
          </div>
        </section>
        {data.fixtures.length ? (
          <section className="gw-fixtures" aria-label={`Lịch thi đấu Gameweek ${gw}`}>
            <div className="gw-fixtures-heading"><div><p className="gw-fixtures-kicker">PREMIER LEAGUE · GAMEWEEK {gw}</p><h2>Lịch thi đấu</h2></div><span>{data.fixtures.length} trận</span></div>
            <div className="gw-fixtures-grid">
              {data.fixtures.map((fixture) => (
                <article className="gw-fixture-card" key={fixture.id}>
                  <div className="gw-fixture-match"><strong>{fixture.homeTeam}</strong><span className="gw-fixture-score">VS</span><strong>{fixture.awayTeam}</strong></div>
                  <div className="gw-fixture-meta"><span className="gw-fixture-status">Sắp diễn ra</span><time>{formatKickoff(fixture.kickoffTime)}</time></div>
                </article>
              ))}
            </div>
          </section>
        ) : null}
      </Shell>
    );
  }

  return (
    <Shell>
      <div className="gw-summary-head">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">
            MUSVN · {completed}
          </p>
          <h1 className="gw-title">
            <span>Tổng kết</span>
            <strong>Vòng đấu</strong>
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
        <PlayerPhoto
          photo={data.topPlayer?.photo}
          name={data.topPlayer?.name ?? "Cầu thủ"}
          className="gw-player-photo"
          loading="eager"
        />
        <div className="gw-top-copy">
          <p><Award className="size-4" /> Cầu thủ ghi nhiều điểm nhất vòng</p>
          <h2>{data.topPlayer?.name ?? "Chưa có cầu thủ ghi điểm"}</h2>
          {data.topPlayer ? (
            <div className="gw-owner-list">
              {data.topPlayer.owners.map((owner) => owner.manager).join(", ")}
            </div>
          ) : null}
        </div>
        <div className="gw-top-score">
          <strong>{data.topPlayer?.points ?? 0}</strong>
          <span>điểm</span>
        </div>
      </section>

      <section className="gw-stat-grid" aria-label="Thành tích Gameweek">
        <StatCard
          icon={<Trophy />}
          tone="gold"
          label="Điểm cao nhất"
          value={data.highest?.gwPoints}
          unit="điểm"
          team={data.highest}
          tieCount={data.tieCounts.highest}
          onShowManagers={() => setManagerDialog({ title: "Điểm cao nhất", teams: data.tiedTeams.highest })}
        />
        <StatCard
          icon={<Skull />}
          tone="red"
          label="Điểm thấp nhất"
          value={data.lowest?.gwPoints}
          unit="điểm"
          team={data.lowest}
          tieCount={data.tieCounts.lowest}
          onShowManagers={() => setManagerDialog({ title: "Điểm thấp nhất", teams: data.tiedTeams.lowest })}
        />
        <StatCard
          icon={<Crown />}
          tone="blue"
          label="Đội trưởng hiệu quả nhất"
          value={data.bestCaptain?.captainPoints}
          unit="điểm đội trưởng"
          team={data.bestCaptain}
          detail={data.bestCaptain?.captainName}
          detailPhoto={data.bestCaptain?.captainPhoto}
          tieCount={data.tieCounts.bestCaptain}
          onShowManagers={() => setManagerDialog({ title: "Đội trưởng hiệu quả nhất", teams: data.tiedTeams.bestCaptain })}
        />
        <StatCard
          icon={<Sofa />}
          tone="violet"
          label="Điểm dự bị cao nhất"
          value={data.biggestBench?.benchPoints}
          unit="điểm"
          team={data.biggestBench}
          tieCount={data.tieCounts.biggestBench}
          onShowManagers={() => setManagerDialog({ title: "Điểm dự bị cao nhất", teams: data.tiedTeams.biggestBench })}
        />
        <StatCard
          icon={<TrendingUp />}
          tone="green"
          label="Chuyển nhượng hiệu quả nhất"
          value={data.bestTransfer?.transferGain}
          unit="điểm chênh lệch"
          team={data.bestTransfer}
          detail={data.bestTransfer ? `${data.bestTransfer.transferCount} lượt chuyển nhượng` : undefined}
          tieCount={data.tieCounts.bestTransfer}
          unavailable={!data.transfersAvailable}
          onShowManagers={() => setManagerDialog({ title: "Chuyển nhượng hiệu quả nhất", teams: data.tiedTeams.bestTransfer })}
        />
        <StatCard
          icon={<TrendingDown />}
          tone="orange"
          label="Chuyển nhượng kém hiệu quả nhất"
          value={data.worstTransfer?.transferGain}
          unit="điểm chênh lệch"
          team={data.worstTransfer}
          detail={data.worstTransfer ? `${data.worstTransfer.transferCount} lượt chuyển nhượng` : undefined}
          tieCount={data.tieCounts.worstTransfer}
          unavailable={!data.transfersAvailable}
          onShowManagers={() => setManagerDialog({ title: "Chuyển nhượng kém hiệu quả nhất", teams: data.tiedTeams.worstTransfer })}
        />
      </section>

      <section className="gw-fixtures" aria-label={`Các trận đấu Gameweek ${gw}`}>
        <div className="gw-fixtures-heading">
          <div>
            <p className="gw-fixtures-kicker">PREMIER LEAGUE · GAMEWEEK {gw}</p>
            <h2>Các cặp đấu</h2>
          </div>
          <span>{data.fixtures.length} trận</span>
        </div>
        {data.fixtures.length ? (
          <div className="gw-fixtures-grid">
            {data.fixtures.map((fixture) => (
              <article className="gw-fixture-card" key={fixture.id}>
                <div className="gw-fixture-match">
                  <strong>{fixture.homeTeam}</strong>
                  <span className={fixture.finished ? "gw-fixture-score finished" : "gw-fixture-score"}>
                    {fixture.started
                      ? `${fixture.homeScore ?? "—"} – ${fixture.awayScore ?? "—"}`
                      : "VS"}
                  </span>
                  <strong>{fixture.awayTeam}</strong>
                </div>
                <div className="gw-fixture-meta">
                  <span className={`gw-fixture-status ${fixture.finished ? "finished" : fixture.started ? "live" : ""}`}>
                    {fixture.finished ? "Kết thúc" : fixture.started ? "Đang đá" : "Sắp diễn ra"}
                  </span>
                  <time>
                    {formatKickoff(fixture.kickoffTime)}
                  </time>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="gw-fixtures-empty">Chưa có lịch thi đấu cho Gameweek này.</p>
        )}
      </section>

      <section className="gw-fixtures gw-league-fixtures" aria-label={`Các cặp đấu MUSVN Gameweek ${gw}`}>
        <div className="gw-fixtures-heading">
          <div>
            <p className="gw-fixtures-kicker">MUSVN FPL LEAGUE · GAMEWEEK {gw}</p>
            <h2>Đối đầu các đội MUSVN</h2>
          </div>
          <span>{data.leagueMatches.length} cặp đấu</span>
        </div>
        {data.leagueMatches.length ? (
          <div className="gw-league-match-grid">
            {data.leagueMatches.map((match) => {
              const entryOneWon = match.entry_1_points > match.entry_2_points;
              const entryTwoWon = match.entry_2_points > match.entry_1_points;
              return (
                <article className="gw-league-match-card" key={match.id}>
                  <div className="gw-league-match-row">
                    <Link
                      to="/team/$entryId"
                      params={{ entryId: String(match.entry_1_entry) }}
                      className={`gw-league-team ${entryOneWon ? "winner" : entryTwoWon ? "loser" : ""}`}
                    >
                      <strong>{match.entry_1_name}</strong>
                      <small>{match.entry_1_player_name}</small>
                    </Link>
                    <div className="gw-league-score" aria-label="Điểm FPL">
                      {gameweekStarted || data.finished ? (
                        <>
                          <strong className={entryOneWon ? "winner" : entryTwoWon ? "loser" : ""}>
                            {match.entry_1_points}
                          </strong>
                          <span>–</span>
                          <strong className={entryTwoWon ? "winner" : entryOneWon ? "loser" : ""}>
                            {match.entry_2_points}
                          </strong>
                        </>
                      ) : (
                        <strong className="gw-league-score-pending">VS</strong>
                      )}
                    </div>
                    <Link
                      to="/team/$entryId"
                      params={{ entryId: String(match.entry_2_entry) }}
                      className={`gw-league-team away ${entryTwoWon ? "winner" : entryOneWon ? "loser" : ""}`}
                    >
                      <strong>{match.entry_2_name}</strong>
                      <small>{match.entry_2_player_name}</small>
                    </Link>
                  </div>
                  <div className="gw-league-match-footer">
                    <span>{matchdayStatus}</span>
                    <small>Điểm FPL</small>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <p className="gw-fixtures-empty">Chưa có dữ liệu đối đầu cho Gameweek này.</p>
        )}
      </section>

      <section className="gw-ranking">
        <div className="gw-ranking-head">
          <h2>Điểm từng team</h2>
          <Link to="/live">Xem đối đầu trực tiếp</Link>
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

      <dialog
        ref={managersDialogRef}
        className="gw-managers-dialog"
        aria-labelledby="gw-managers-dialog-title"
        onCancel={(event) => {
          event.preventDefault();
          setManagerDialog(null);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) setManagerDialog(null);
        }}
      >
        {managerDialog ? (
          <div className="gw-managers-dialog-content">
            <header className="gw-managers-dialog-heading">
              <div>
                <p>GAMEWEEK {gw} · MANAGERS</p>
                <h2 id="gw-managers-dialog-title">{managerDialog.title}</h2>
                <span>{managerDialog.teams.length} đội cùng đạt thành tích này</span>
              </div>
              <button
                type="button"
                className="gw-managers-dialog-close"
                aria-label="Đóng danh sách đội"
                onClick={() => setManagerDialog(null)}
              >
                <X aria-hidden="true" />
              </button>
            </header>
            <div className="gw-manager-list">
              {managerDialog.teams.map((manager) => (
                <Link
                  key={manager.entry}
                  to="/team/$entryId"
                  params={{ entryId: String(manager.entry) }}
                  className="gw-manager-list-row"
                >
                  <span>
                    <strong>{manager.name}</strong>
                    <small>{manager.manager}</small>
                  </span>
                  <span aria-hidden="true">↗</span>
                </Link>
              ))}
            </div>
          </div>
        ) : null}
      </dialog>
    </Shell>
  );
}

function formatKickoff(kickoffTime: string | null) {
  if (!kickoffTime) return "Chưa chốt lịch";
  const kickoff = new Date(kickoffTime);
  if (Number.isNaN(kickoff.getTime())) return "Chưa chốt lịch";
  return kickoff.toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function StatCard({
  icon,
  tone,
  label,
  value,
  unit,
  team,
  detail,
  detailPhoto,
  tieCount,
  unavailable = false,
  onShowManagers,
}: {
  icon: ReactNode;
  tone: string;
  label: string;
  value?: number | null;
  unit: string;
  team: GwSummaryTeam | null;
  detail?: string;
  detailPhoto?: string | null;
  tieCount?: number | null;
  unavailable?: boolean;
  onShowManagers?: () => void;
}) {
  return (
    <article className={`gw-stat-card tone-${tone}`}>
      <div className="gw-stat-icon">{icon}</div>
      <p>{label}</p>
      {detail ? (
        detailPhoto !== undefined ? (
          <div className="gw-stat-detail-player">
            <PlayerPhoto photo={detailPhoto} name={detail} className="gw-stat-player-photo" />
            <span className="gw-stat-detail">{detail}</span>
          </div>
        ) : (
          <span className="gw-stat-detail">{detail}</span>
        )
      ) : null}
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
        {team && tieCount !== null && tieCount !== undefined ? (
          tieCount > 1 && onShowManagers ? (
            <button
              type="button"
              className="gw-stat-tie-count"
              aria-haspopup="dialog"
              onClick={onShowManagers}
            >
              {tieCount} đội
            </button>
          ) : (
            <span className="gw-stat-tie-count">1 đội</span>
          )
        ) : null}
      </div>
    </article>
  );
}
