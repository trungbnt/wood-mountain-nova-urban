import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { getFplTools, getLeague, getTeam, type ElementLite, type GwMeta, type Pick } from "@/lib/fpl";
import { Shell } from "@/components/shell";
import { PlayerPhoto } from "@/components/player-photo";
import { PlayerProfileDialog } from "@/components/player-profile-dialog";

export const Route = createFileRoute("/team/$entryId")({
  loader: async ({ params }) => {
    const entryId = Number(params.entryId);
    const [league, team, expectedResult] = await Promise.all([
      getLeague(),
      getTeam({ data: { entryId } }),
      getFplTools().then((data) => ({ data })).catch(() => ({ data: null })),
    ]);
    return { league, team, projections: expectedResult.data };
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

const POSITIONS: Record<number, string> = {
  1: "Thủ môn",
  2: "Hậu vệ",
  3: "Tiền vệ",
  4: "Tiền đạo",
};

const CHIP_LABELS: Record<string, string> = {
  "3xc": "Triple Captain",
  bboost: "Bench Boost",
  freehit: "Free Hit",
  wildcard: "Wildcard",
};

function formatExpectedPoints(value: number | null): string {
  return value === null ? "—" : value.toFixed(1);
}

function formatTransferSummary(
  count: number,
  transfers: { pointDifference: number | null }[],
): string {
  if (count === 0) return "0 lượt";
  if (
    transfers.length !== count ||
    transfers.some((transfer) => transfer.pointDifference === null)
  ) {
    return `${count} lượt`;
  }
  const difference = transfers.reduce(
    (total, transfer) => total + (transfer.pointDifference ?? 0),
    0,
  );
  return `${count} lượt (${difference > 0 ? "+" : ""}${difference} điểm)`;
}

function TeamPage() {
  const { league, team, projections } = Route.useLoaderData();
  const [selectedPlayerId, setSelectedPlayerId] = useState<number | null>(null);
  const [historyPage, setHistoryPage] = useState(0);
  const [h2hPage, setH2hPage] = useState(0);
  const [upcomingPage, setUpcomingPage] = useState(0);
  const [upcomingH2hPage, setUpcomingH2hPage] = useState(0);
  const [expandedTransferEvents, setExpandedTransferEvents] = useState<Set<number>>(
    () => new Set(),
  );
  const row = league.standings.find((standing) => standing.entry === team.entry.id);
  const liveEntry = league.live?.event === team.gw ? league.live.entries[team.entry.id] : undefined;
  const completedGameweeks = new Set(
    league.events.filter((gameweek) => gameweek.finished).map((gameweek) => gameweek.id),
  );
  const h2hMatches = league.matches
    .filter((match) =>
      completedGameweeks.has(match.event)
      && (match.entry_1_entry === team.entry.id || match.entry_2_entry === team.entry.id),
    )
    .sort((a, b) => b.event - a.event);
  const historyRounds = [...team.history].sort((a, b) => b.event - a.event);
  const historyRows = pageItems(historyRounds, historyPage, 3);
  const h2hRows = pageItems(h2hMatches, h2hPage, 3);
  const upcomingRounds = pageItems(team.upcoming, upcomingPage, 1);
  const expectedGameweeks = projections?.fdrGameweeks ?? [];
  const expectedByEntry = new Map(
    (projections?.expectedLeagueTeams ?? []).map((projection) => [projection.entry, projection]),
  );
  const expectedByPlayerId = new Map(
    (projections?.expectedPlayers ?? []).map((projection) => [projection.id, projection]),
  );
  const fdrByTeamId = new Map(
    (projections?.fdrTeams ?? []).map((fdrTeam) => [fdrTeam.id, fdrTeam]),
  );
  const upcomingH2hRounds = team.upcomingH2h.map((match) => {
    const expectedIndex = expectedGameweeks.indexOf(match.gameweek);
    return {
      ...match,
      ownExpectedPoints:
        expectedIndex >= 0
          ? expectedByEntry.get(team.entry.id)?.expectedPoints[expectedIndex] ?? null
          : null,
      opponentExpectedPoints:
        expectedIndex >= 0
          ? expectedByEntry.get(match.opponentEntry)?.expectedPoints[expectedIndex] ?? null
          : null,
    };
  });
  const upcomingH2hRows = pageItems(upcomingH2hRounds, upcomingH2hPage, 3);
  const currentHistory = team.history.find((history) => history.event === team.gw);
  const starters = team.picks.filter((pick) => pick.position <= 11).sort((a, b) => a.position - b.position);
  const bench = team.picks.filter((pick) => pick.position > 11).sort((a, b) => a.position - b.position);
  const currentChips = team.chips.filter((chip) => chip.event === team.gw);
  const autoSubsIn = new Set(team.automaticSubs.map((sub) => sub.element_in));
  const autoSubsOut = new Set(team.automaticSubs.map((sub) => sub.element_out));
  const event = league.events.find((gameweek) => gameweek.id === team.gw);
  const nextEvent = league.events.find((gameweek) => gameweek.is_next);
  const captain = team.picks.find((pick) => pick.is_captain);
  const teamInitials = team.entry.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  const eventStatus = liveEntry ? "ĐANG LIVE" : event?.finished ? "ĐÃ KẾT THÚC" : "SẮP DIỄN RA";

  useEffect(() => {
    setHistoryPage(0);
    setH2hPage(0);
    setUpcomingPage(0);
    setUpcomingH2hPage(0);
    setExpandedTransferEvents(new Set());
  }, [team.entry.id]);

  return (
    <Shell updated={league.updatedAt}>
      <div className="manager-dashboard">
        <section className="manager-summary-card" aria-label="Tổng quan đội">
          <div className="manager-summary-top">
            <div className="manager-identity">
              <div className="manager-crest" aria-hidden="true">{teamInitials || "FPL"}</div>
              <div className="manager-identity-copy">
                <p className="manager-eyebrow">MUSVN · MANAGER DASHBOARD</p>
                <h1>{team.entry.name}</h1>
                <p className="manager-owner">
                  {team.entry.player_first_name} {team.entry.player_last_name}
                  {row ? <span> · H2H #{row.rank}</span> : null}
                </p>
                {row ? (
                  <p className="manager-record">
                    {row.matches_won} thắng · {row.matches_drawn} hòa · {row.matches_lost} thua
                    <span> · {row.total} điểm H2H</span>
                  </p>
                ) : null}
              </div>
              <Link to="/standings" className="manager-table-link">Bảng xếp hạng <span aria-hidden="true">↗</span></Link>
            </div>
            <DeadlineCard event={nextEvent} />
          </div>

          <div className="manager-metrics-grid">
            <MetricCard
              label={`GW${team.gw} points`}
              value={String(team.entry.summary_event_points)}
              detail={`${eventStatus} · hạng GW ${formatFplNumber(team.entry.summary_event_rank)}`}
              highlight
            />
            <MetricCard
              label="Total points"
              value={formatFplNumber(team.entry.summary_overall_points)}
              detail="Tổng điểm mùa giải"
            />
            <MetricCard
              label="H2H rank"
              value={row ? `#${row.rank}` : "—"}
              detail={`trên ${league.standings.length} đội`}
            />
            <MetricCard
              label="Overall rank"
              value={formatFplNumber(team.entry.summary_overall_rank)}
              detail="Thứ hạng toàn cầu"
            />
          </div>
        </section>

        <nav className="manager-section-nav" aria-label="Điều hướng đội">
          <a className="active" href="#team-squad">Đội hình GW{team.gw}</a>
          <a href="#team-form">Phong độ</a>
          <a href="#team-h2h-upcoming">H2H sắp tới</a>
          <a href="#team-h2h">Đối đầu H2H</a>
          <a href="#team-fixtures">Lịch thi đấu</a>
          <a href="#team-chips">Chips & thay người</a>
        </nav>

        <section id="team-squad" className="manager-section">
          <div className="manager-section-heading">
            <div>
              <p className="manager-eyebrow">MY TEAM · GAMEWEEK {team.gw}</p>
              <h2>Đội hình của bạn</h2>
              <p>Chọn cầu thủ để xem hồ sơ, lịch thi đấu và thống kê chi tiết.</p>
            </div>
            <span className={`manager-live-pill ${liveEntry ? "is-live" : ""}`}>
              {liveEntry ? <span className="manager-live-dot" /> : null}
              {eventStatus}
            </span>
          </div>

          <div className="manager-team-layout">
            <div className="manager-squad-column">
              <div className="manager-pitch" aria-label={`Đội hình xuất phát GW${team.gw}`}>
                {[1, 2, 3, 4].map((position) => {
                  const positionPicks = starters.filter((pick) => team.players[pick.element]?.element_type === position);
                  if (positionPicks.length === 0) return null;
                  return (
                    <div className="manager-position-row" key={position} aria-label={POSITIONS[position]}>
                      {positionPicks.map((pick) => (
                        <TeamPlayerCard
                          key={pick.element}
                          pick={pick}
                          player={team.players[pick.element]}
                          points={team.playerScores[pick.element]?.points ?? 0}
                          autoSubIn={autoSubsIn.has(pick.element)}
                          autoSubOut={autoSubsOut.has(pick.element)}
                          onSelect={() => setSelectedPlayerId(pick.element)}
                        />
                      ))}
                    </div>
                  );
                })}
              </div>

              <div className="manager-bench">
                <div className="manager-bench-heading">
                  <div>
                    <h3>Dự bị</h3>
                    <p>Điểm dự bị: {currentHistory?.points_on_bench ?? 0}</p>
                  </div>
                  <span>{bench.length} cầu thủ</span>
                </div>
                <div className="manager-bench-grid">
                  {bench.map((pick) => (
                    <TeamPlayerCard
                      key={pick.element}
                      pick={pick}
                      player={team.players[pick.element]}
                      points={team.playerScores[pick.element]?.points ?? 0}
                      bench
                      autoSubIn={autoSubsIn.has(pick.element)}
                      autoSubOut={autoSubsOut.has(pick.element)}
                      onSelect={() => setSelectedPlayerId(pick.element)}
                    />
                  ))}
                </div>
              </div>

              <div className="manager-pitch-legend" aria-label="Chú thích đội hình">
                <span><b className="legend-captain">C</b> Đội trưởng</span>
                <span><b className="legend-vice">V</b> Đội phó</span>
                <span><b className="legend-sub-in">↑</b> Vào sân tự động</span>
                <span><b className="legend-sub-out">↓</b> Không thi đấu</span>
              </div>
            </div>

            <aside className="manager-aside">
              <div className="manager-aside-card manager-score-card">
                <div className="manager-aside-card-heading">
                  <div>
                    <p className="manager-eyebrow">GAMEWEEK {team.gw}</p>
                    <h3>Điểm hiện tại</h3>
                  </div>
                  <span>{eventStatus}</span>
                </div>
                <strong className="manager-big-score">{team.entry.summary_event_points}</strong>
                <div className="manager-score-breakdown">
                  <span>Hạng GW<strong>{formatFplNumber(team.entry.summary_event_rank)}</strong></span>
                  <span>Hits<strong>{currentHistory?.event_transfers_cost ? `-${currentHistory.event_transfers_cost}` : "0"}</strong></span>
                  <span>Dự bị<strong>{currentHistory?.points_on_bench ?? 0}</strong></span>
                </div>
              </div>

              <div className="manager-aside-card">
                <p className="manager-eyebrow">ĐỘI TRƯỞNG</p>
                {captain ? (
                  <button
                    type="button"
                    className="manager-captain-button"
                    onClick={() => setSelectedPlayerId(captain.element)}
                  >
                    <PlayerPhoto
                      photo={team.players[captain.element]?.photo}
                      name={team.players[captain.element]?.web_name ?? "Đội trưởng"}
                      className="manager-captain-photo"
                    />
                    <span>
                      <strong>{team.players[captain.element]?.web_name ?? `#${captain.element}`}</strong>
                      <small>{team.playerScores[captain.element]?.points ?? 0} điểm · x{captain.multiplier}</small>
                    </span>
                    <span className="manager-captain-mark">C</span>
                  </button>
                ) : <p className="manager-empty">Chưa có dữ liệu đội trưởng.</p>}
              </div>

              <div id="team-chips" className="manager-aside-card">
                <p className="manager-eyebrow">CHIPS & THAY NGƯỜI</p>
                <h3>Gameweek {team.gw}</h3>
                {currentChips.length > 0 ? (
                  <div className="manager-chip-list">
                    {currentChips.map((chip) => (
                      <span className="manager-chip" key={`${chip.name}-${chip.event}`}>
                        {CHIP_LABELS[chip.name.toLowerCase()] ?? chip.name}
                      </span>
                    ))}
                  </div>
                ) : <p className="manager-empty">Không sử dụng chip ở vòng này.</p>}
                <div className="manager-auto-subs">
                  {team.automaticSubs.length > 0 ? team.automaticSubs.map((sub) => (
                    <p key={`${sub.element_out}-${sub.element_in}`}>
                      <span className="legend-sub-in">↑</span>
                      {team.players[sub.element_in]?.web_name ?? "Dự bị"}
                      <span className="manager-sub-arrow">thay</span>
                      <span className="legend-sub-out">↓</span>
                      {team.players[sub.element_out]?.web_name ?? "Cầu thủ"}
                    </p>
                  )) : <p className="manager-empty">Không có thay người tự động.</p>}
                </div>
              </div>
            </aside>
          </div>
        </section>

        <section id="team-form" className="manager-section manager-history-section">
          <div className="manager-section-heading">
            <div>
              <p className="manager-eyebrow">SEASON FORM</p>
              <h2>Lịch sử gameweek</h2>
              <p>{historyRounds.length} vòng đã ghi nhận · sắp xếp từ vòng mới nhất.</p>
            </div>
          </div>
          <div className="manager-history-table-wrap">
            <table className="manager-history-table">
              <thead>
                <tr>
                  <th>Vòng</th>
                  <th>Điểm GW</th>
                  <th>Dự bị</th>
                  <th>Chuyển nhượng</th>
                  <th>Hits</th>
                  <th>Tổng điểm</th>
                  <th>Rank GW</th>
                </tr>
              </thead>
              <tbody>
                {historyRows.length > 0 ? historyRows.map((history) => (
                  <tr key={history.event}>
                    <td>
                      <Link
                        to="/gw-summary"
                        search={{ gw: history.event }}
                        className="manager-data-link"
                      >
                        <strong>GW{history.event}</strong>
                      </Link>
                    </td>
                    <td className="manager-history-points">{history.points}</td>
                    <td>{history.points_on_bench}</td>
                    <td className="manager-transfer-history-cell">
                      <strong>
                        {formatTransferSummary(history.event_transfers, history.transfers)}
                      </strong>
                      {history.transfers.length > 0 ? (
                        <div className="manager-transfer-history-list">
                          {history.transfers
                            .slice(
                              0,
                              expandedTransferEvents.has(history.event)
                                ? history.transfers.length
                                : 3,
                            )
                            .map((transfer, index) => (
                            <div
                              className="manager-transfer-history-item"
                              key={`${history.event}-${transfer.elementIn}-${transfer.elementOut}-${index}`}
                            >
                              <span>Ra {transfer.elementOutName}</span>
                              <span className="manager-transfer-arrow" aria-hidden="true">→</span>
                              <span>Vào {transfer.elementInName}</span>
                              <strong
                                className={
                                  transfer.pointDifference === null
                                    ? "is-neutral"
                                    : transfer.pointDifference > 0
                                      ? "is-positive"
                                      : transfer.pointDifference < 0
                                        ? "is-negative"
                                        : "is-neutral"
                                }
                              >
                                {transfer.pointDifference === null
                                  ? "Chưa có điểm"
                                  : `${transfer.pointDifference > 0 ? "+" : ""}${transfer.pointDifference} điểm`}
                              </strong>
                            </div>
                            ))}
                          {history.transfers.length > 3 ? (
                            <button
                              type="button"
                              className="manager-transfer-history-toggle"
                              aria-expanded={expandedTransferEvents.has(history.event)}
                              onClick={() =>
                                setExpandedTransferEvents((currentEvents) => {
                                  const nextEvents = new Set(currentEvents);
                                  if (nextEvents.has(history.event)) {
                                    nextEvents.delete(history.event);
                                  } else {
                                    nextEvents.add(history.event);
                                  }
                                  return nextEvents;
                                })
                              }
                            >
                              {expandedTransferEvents.has(history.event)
                                ? "Thu gọn"
                                : `Xem thêm (${history.transfers.length - 3})`}
                            </button>
                          ) : null}
                        </div>
                      ) : null}
                    </td>
                    <td>{history.event_transfers_cost ? `-${history.event_transfers_cost}` : "0"}</td>
                    <td>{formatFplNumber(history.total_points)}</td>
                    <td>#{formatFplNumber(history.rank)}</td>
                  </tr>
                )) : (
                  <tr><td className="manager-empty-cell" colSpan={7}>Chưa có lịch sử gameweek.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          <PaginationControls
            page={historyPage}
            totalItems={historyRounds.length}
            onPageChange={setHistoryPage}
            ariaLabel="Phân trang lịch sử gameweek"
            pageSize={3}
          />
          <p className="manager-data-note">
            Điểm cầu thủ hiển thị theo dữ liệu FPL trực tiếp; tổng điểm và hạng lấy từ hồ sơ chính thức của đội.
          </p>
        </section>

        <section id="team-h2h-upcoming" className="manager-section manager-history-section">
          <div className="manager-section-heading">
            <div>
              <p className="manager-eyebrow">UPCOMING HEAD-TO-HEAD</p>
              <h2>Lịch thi đấu H2H</h2>
              <p>
                {team.upcomingH2h.length
                  ? `${team.upcomingH2h.length} vòng H2H tiếp theo · điểm dự kiến theo mô hình FPL.`
                  : "Không còn lịch H2H phía trước trong mùa giải."}
              </p>
            </div>
          </div>
          <div className="manager-history-table-wrap">
            <table className="manager-history-table manager-h2h-table">
              <thead>
                <tr>
                  <th>Vòng</th>
                  <th>Đối thủ</th>
                  <th>Expected point · bạn</th>
                  <th>Expected point · đối thủ</th>
                </tr>
              </thead>
              <tbody>
                {upcomingH2hRows.length ? upcomingH2hRows.map((match) => (
                  <tr key={`${match.gameweek}-${match.opponentEntry}`}>
                    <td>
                      <strong>GW{match.gameweek}</strong>
                      {match.deadlineTime ? <small className="manager-h2h-deadline">{formatVietnamDateTime(match.deadlineTime)}</small> : null}
                    </td>
                    <td>
                      <Link
                        to="/team/$entryId"
                        params={{ entryId: String(match.opponentEntry) }}
                        className="manager-data-link"
                      >
                        {match.opponentName}
                      </Link>
                    </td>
                    <td className="manager-history-points">{formatExpectedPoints(match.ownExpectedPoints)}</td>
                    <td className="manager-history-points">{formatExpectedPoints(match.opponentExpectedPoints)}</td>
                  </tr>
                )) : (
                  <tr><td className="manager-empty-cell" colSpan={4}>Chưa có lịch thi đấu H2H sắp tới.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          <PaginationControls
            page={upcomingH2hPage}
            totalItems={upcomingH2hRounds.length}
            onPageChange={setUpcomingH2hPage}
            ariaLabel="Phân trang lịch thi đấu H2H"
            pageSize={3}
          />
          <p className="manager-data-note">
            Expected point là ước tính dựa trên đội hình đã chốt và mô hình dự điểm của FPL Tools; vòng chưa có dữ liệu hiển thị –.
          </p>
        </section>

        <section id="team-h2h" className="manager-section manager-history-section">
          <div className="manager-section-heading">
            <div>
              <p className="manager-eyebrow">HEAD-TO-HEAD</p>
              <h2>Lịch sử đối đầu</h2>
              <p>{h2hMatches.length} trận H2H đã hoàn tất · sắp xếp từ vòng mới nhất.</p>
            </div>
          </div>
          <div className="manager-history-table-wrap">
            <table className="manager-history-table manager-h2h-table">
              <thead>
                <tr>
                  <th>Vòng</th>
                  <th>Đối thủ</th>
                  <th>Tỉ số FPL</th>
                  <th>Kết quả</th>
                  <th>Điểm H2H</th>
                </tr>
              </thead>
              <tbody>
                {h2hRows.length > 0 ? h2hRows.map((match) => {
                  const isEntryOne = match.entry_1_entry === team.entry.id;
                  const ownPoints = isEntryOne ? match.entry_1_points : match.entry_2_points;
                  const opponentPoints = isEntryOne ? match.entry_2_points : match.entry_1_points;
                  const opponent = isEntryOne ? match.entry_2_name : match.entry_1_name;
                  const opponentEntry = isEntryOne ? match.entry_2_entry : match.entry_1_entry;
                  const result = ownPoints > opponentPoints ? "Thắng" : ownPoints < opponentPoints ? "Thua" : "Hòa";
                  const h2hPoints = result === "Thắng" ? 3 : result === "Hòa" ? 1 : 0;
                  return (
                    <tr key={match.id}>
                      <td>
                        <Link
                          to="/gw-summary"
                          search={{ gw: match.event }}
                          className="manager-data-link"
                        >
                          <strong>GW{match.event}</strong>
                        </Link>
                      </td>
                      <td>
                        <Link
                          to="/team/$entryId"
                          params={{ entryId: String(opponentEntry) }}
                          className="manager-data-link"
                        >
                          {opponent}
                        </Link>
                      </td>
                      <td>{ownPoints} – {opponentPoints}</td>
                      <td>
                        <span className={`manager-result-pill ${result === "Thắng" ? "is-win" : result === "Thua" ? "is-loss" : "is-draw"}`}>
                          {result}
                        </span>
                      </td>
                      <td className="manager-history-points">{h2hPoints}</td>
                    </tr>
                  );
                }) : (
                  <tr><td className="manager-empty-cell" colSpan={5}>Chưa có lịch sử đối đầu.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          <PaginationControls
            page={h2hPage}
            totalItems={h2hMatches.length}
            onPageChange={setH2hPage}
            ariaLabel="Phân trang lịch sử đối đầu"
            pageSize={3}
          />
        </section>

        <section id="team-fixtures" className="manager-section manager-history-section">
          <div className="manager-section-heading">
            <div>
              <p className="manager-eyebrow">UPCOMING GAMEWEEKS</p>
              <h2>Lịch thi đấu</h2>
              <p>
                {team.upcoming.length
                  ? `${team.upcoming.length} vòng tiếp theo · hiển thị 1 vòng mỗi trang.`
                  : "Mùa giải hiện không còn vòng đấu nào phía trước."}
              </p>
            </div>
          </div>

          {upcomingRounds.length ? (
            <div className="manager-fixture-rounds">
              {upcomingRounds.map((round) => (
                <article className="manager-fixture-round" key={round.gameweek}>
                  <header className="manager-fixture-round-heading">
                    <div>
                      <span className="manager-fixture-gameweek">GW{round.gameweek}</span>
                      <span className="manager-fixture-deadline">
                        Deadline {formatVietnamDateTime(round.deadlineTime)}
                      </span>
                    </div>
                    <strong>
                      {round.fixtures.length} trận có cầu thủ trong đội
                    </strong>
                  </header>
                  {round.fixtures.length ? (
                    <div className="manager-fixture-list">
                      {round.fixtures.map((fixture) => {
                        const expectedIndex = expectedGameweeks.indexOf(round.gameweek);
                        return (
                        <div className="manager-fixture-row" key={fixture.id}>
                          <div className="manager-fixture-match">
                            <strong>{fixture.homeTeam} <span>vs</span> {fixture.awayTeam}</strong>
                            <small>{formatVietnamDateTime(fixture.kickoffTime)}</small>
                          </div>
                          <div className="manager-fixture-players" aria-label="Cầu thủ trong trận">
                            {fixture.players.map((player) => {
                              const clubId = team.players[player.id]?.team;
                              const opponentId = player.home
                                ? fixture.awayTeamId
                                : fixture.homeTeamId;
                              const difficulty = clubId !== undefined && expectedIndex >= 0
                                ? fdrByTeamId
                                    .get(clubId)
                                    ?.fixtures[expectedIndex]
                                    ?.find((fdrFixture) => fdrFixture.opponentId === opponentId)
                                    ?.difficulty ?? null
                                : null;
                              const expectedPoints = expectedIndex >= 0
                                ? expectedByPlayerId.get(player.id)?.expectedPoints[expectedIndex] ?? null
                                : null;
                              const difficultyClass = difficulty === null
                                ? "is-unknown"
                                : difficulty <= 2
                                  ? "is-easy"
                                  : difficulty === 3
                                    ? "is-medium"
                                    : "is-hard";
                              return (
                                <span
                                  className={`manager-fixture-player ${difficultyClass}`}
                                  key={`${fixture.id}-${player.id}`}
                                  aria-label={`${player.name}, ${player.home ? "sân nhà" : "sân khách"}, expected point ${formatExpectedPoints(expectedPoints)}, độ khó ${difficulty ?? "chưa có"}`}
                                  title={`Độ khó FDR ${difficulty ?? "chưa có dữ liệu"}`}
                                >
                                  <span className="manager-fixture-player-name">{player.name}</span>
                                  <small>{player.home ? "Sân nhà" : "Sân khách"}</small>
                                  <strong className="manager-fixture-player-ep">EP {formatExpectedPoints(expectedPoints)}</strong>
                                </span>
                              );
                            })}
                          </div>
                        </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="manager-fixture-empty">
                      Chưa có lịch trận đấu cho các cầu thủ trong đội ở vòng này.
                    </p>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <p className="manager-fixture-empty manager-fixture-empty-state">
              Chưa có vòng đấu tương lai từ dữ liệu FPL.
            </p>
          )}
          <PaginationControls
            page={upcomingPage}
            totalItems={team.upcoming.length}
            onPageChange={setUpcomingPage}
            ariaLabel="Phân trang lịch thi đấu"
            pageSize={1}
          />
        </section>
      </div>

      <PlayerProfileDialog playerId={selectedPlayerId} onClose={() => setSelectedPlayerId(null)} />
    </Shell>
  );
}

function pageItems<T>(items: T[], page: number, pageSize = 5): T[] {
  const start = page * pageSize;
  return items.slice(start, start + pageSize);
}

function PaginationControls({
  page,
  totalItems,
  onPageChange,
  ariaLabel,
  pageSize = 5,
}: {
  page: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  ariaLabel: string;
  pageSize?: number;
}) {
  const pageCount = Math.ceil(totalItems / pageSize);
  if (pageCount <= 1) return null;

  const firstItem = page * pageSize + 1;
  const lastItem = Math.min(firstItem + pageSize - 1, totalItems);
  return (
    <nav className="manager-pagination" aria-label={ariaLabel}>
      <span>Hiển thị {firstItem}–{lastItem} / {totalItems}</span>
      <div>
        <button type="button" disabled={page === 0} onClick={() => onPageChange(page - 1)}>
          ← Trước
        </button>
        <strong>Trang {page + 1} / {pageCount}</strong>
        <button type="button" disabled={page >= pageCount - 1} onClick={() => onPageChange(page + 1)}>
          Sau →
        </button>
      </div>
    </nav>
  );
}

function formatVietnamDateTime(value: string | null): string {
  if (!value) return "Chưa xếp lịch";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Chưa xếp lịch";
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Ho_Chi_Minh",
    weekday: "short",
    day: "numeric",
    month: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? "";
  const weekday = ({
    Mon: "Thứ 2",
    Tue: "Thứ 3",
    Wed: "Thứ 4",
    Thu: "Thứ 5",
    Fri: "Thứ 6",
    Sat: "Thứ 7",
    Sun: "CN",
  } as Record<string, string>)[part("weekday")] ?? part("weekday");
  const month = [
    "", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12",
  ][Number(part("month"))] ?? part("month");
  return `${part("hour")}:${part("minute")} ${weekday}, ${part("day")} thg ${month}`;
}

function TeamPlayerCard({
  pick,
  player,
  points,
  bench = false,
  autoSubIn,
  autoSubOut,
  onSelect,
}: {
  pick: Pick;
  player?: ElementLite;
  points: number;
  bench?: boolean;
  autoSubIn: boolean;
  autoSubOut: boolean;
  onSelect: () => void;
}) {
  const didNotPlay = autoSubOut || (!bench && pick.multiplier === 0);
  const name = player?.web_name ?? `Cầu thủ ${pick.element}`;

  return (
    <button
      type="button"
      className={`manager-player-card${bench ? " is-bench" : ""}${didNotPlay ? " did-not-play" : ""}`}
      onClick={onSelect}
      aria-label={`Xem hồ sơ ${name}, ${points} điểm${pick.is_captain ? ", đội trưởng" : ""}${pick.is_vice_captain ? ", đội phó" : ""}`}
    >
      <span className="manager-player-photo-wrap">
        <PlayerPhoto photo={player?.photo} name={name} className="manager-player-photo" />
        <span className="manager-player-score">{points}</span>
        {pick.is_captain ? <span className="manager-player-role captain">C</span> : null}
        {pick.is_vice_captain ? <span className="manager-player-role vice">V</span> : null}
        {autoSubIn ? <span className="manager-player-sub in" aria-label="Vào sân tự động">↑</span> : null}
        {autoSubOut ? <span className="manager-player-sub out" aria-label="Được thay tự động">↓</span> : null}
      </span>
      <strong className="manager-player-name">{name}</strong>
      <small className="manager-player-meta">
        {POSITIONS[player?.element_type ?? 0] ?? "Cầu thủ"}
        {player ? ` · £${(player.now_cost / 10).toFixed(1)}m` : ""}
      </small>
      {didNotPlay ? <span className="manager-player-status">Không thi đấu</span> : null}
    </button>
  );
}

function MetricCard({
  label,
  value,
  detail,
  highlight = false,
}: {
  label: string;
  value: string;
  detail: string;
  highlight?: boolean;
}) {
  return (
    <div className={`manager-metric-card${highlight ? " is-highlight" : ""}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{detail}</small>
    </div>
  );
}

function formatFplNumber(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function DeadlineCard({ event }: { event?: GwMeta }) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    if (!event) return;
    const update = () => setNow(Date.now());
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, [event]);

  if (!event) {
    return (
      <div className="manager-deadline-card">
        <span className="manager-deadline-icon" aria-hidden="true">◷</span>
        <span><small>Lịch thi đấu</small><strong>Không có deadline sắp tới</strong></span>
      </div>
    );
  }

  const deadline = new Date(event.deadline_time);
  const remainingMs = now === null ? 0 : Math.max(0, deadline.getTime() - now);
  const days = Math.floor(remainingMs / 86_400_000);
  const hours = Math.floor((remainingMs % 86_400_000) / 3_600_000);
  const minutes = Math.floor((remainingMs % 3_600_000) / 60_000);
  const deadlineLabel = now === null
    ? "Đang cập nhật..."
    : deadline.toLocaleString("vi-VN", {
        timeZone: "Asia/Ho_Chi_Minh",
        weekday: "short",
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      });

  return (
    <div className="manager-deadline-card">
      <span className="manager-deadline-icon" aria-hidden="true">◷</span>
      <span className="manager-deadline-copy">
        <small>{event.name} deadline</small>
        <strong>{deadlineLabel}</strong>
      </span>
      <span className="manager-countdown" aria-label="Thời gian còn lại">
        <b>{now === null ? "--" : String(days).padStart(2, "0")}<small>ngày</small></b>
        <b>{now === null ? "--" : String(hours).padStart(2, "0")}<small>giờ</small></b>
        <b>{now === null ? "--" : String(minutes).padStart(2, "0")}<small>phút</small></b>
      </span>
    </div>
  );
}
