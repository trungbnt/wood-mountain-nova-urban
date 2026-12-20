import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { getPlayerProfile } from "@/lib/fpl";
import { PlayerPhoto } from "@/components/player-photo";
import { Link } from "@tanstack/react-router";

type PlayerProfile = Awaited<ReturnType<typeof getPlayerProfile>>;

const availabilityLabels: Record<string, string> = {
  a: "Sẵn sàng",
  d: "Nghi vấn",
  i: "Chấn thương",
  s: "Treo giò",
  u: "Không sẵn sàng",
  n: "Không có trong đội",
};

export function PlayerProfileDialog({
  playerId,
  onClose,
}: {
  playerId: number | null;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [historyPage, setHistoryPage] = useState(0);

  useEffect(() => {
    setHistoryPage(0);
  }, [playerId]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (playerId !== null && !dialog.open) dialog.showModal();
    if (playerId === null && dialog.open) dialog.close();
  }, [playerId]);

  useEffect(() => {
    if (playerId === null) {
      setProfile(null);
      setError(null);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);
    setProfile(null);

    void getPlayerProfile({ data: { playerId } })
      .then((data) => {
        if (active) setProfile(data);
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : "Không tải được dữ liệu cầu thủ.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [playerId]);

  return (
    <dialog
      ref={dialogRef}
      className="player-profile-dialog"
      aria-label={profile ? `Hồ sơ cầu thủ ${profile.name}` : "Hồ sơ cầu thủ"}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="player-profile-shell">
        <div className="player-profile-toolbar">
          <span>Hồ sơ cầu thủ</span>
          <button type="button" className="player-profile-close" aria-label="Đóng" onClick={onClose}>
            <X aria-hidden="true" />
          </button>
        </div>

        {loading ? <p className="player-profile-state" role="status">Đang tải thống kê FPL…</p> : null}
        {error ? <p className="player-profile-state error" role="alert">{error}</p> : null}

        {profile ? (
          <>
            <section className="player-profile-hero">
              <PlayerPhoto
                photo={profile.photo}
                name={profile.name}
                className="player-profile-photo"
                loading="eager"
              />
              <div className="player-profile-heading">
                <p>{profile.team} · {profile.position}</p>
                <h2 id="player-profile-title">{profile.name}</h2>
                <span>£{profile.price.toFixed(1)}m · Sở hữu {profile.selectedBy.toFixed(1)}%</span>
                {profile.news ? <small>{profile.news}</small> : null}
              </div>
              <div className={`player-profile-status ${profile.status === "a" ? "available" : ""}`}>
                {availabilityLabels[profile.status] ?? "Chưa rõ"}
              </div>
            </section>

            <section className="player-profile-card" aria-label="Thống kê mùa hiện tại">
              <div className="player-profile-stats">
                <Metric label="Điểm / trận" value={profile.stats.pointsPerGame.toFixed(2)} />
                <Metric label="xGI / 90" value={profile.stats.xGIper90.toFixed(2)} />
                <Metric label="Số trận" value={String(profile.stats.appearances)} />
                <Metric label="Bàn thắng" value={String(profile.stats.goals)} />
                <Metric label="Kiến tạo" value={String(profile.stats.assists)} />
                <Metric label="Số phút" value={profile.stats.minutes.toLocaleString("vi-VN")} />
                <Metric label="xG" value={profile.stats.xG.toFixed(2)} />
                <Metric label="xA" value={profile.stats.xA.toFixed(2)} />
                <Metric label="xGI" value={profile.stats.xGI.toFixed(2)} />
              </div>
              <div className="player-profile-extra">
                <span>{profile.stats.points} điểm mùa</span>
                <span>{profile.stats.cleanSheets} trận sạch lưới</span>
                <span>{profile.stats.bonus} bonus</span>
                <span>Form {profile.form.toFixed(1)}</span>
              </div>
            </section>

            <section className="player-profile-section player-upcoming-section">
              <div className="player-profile-section-heading">
                <div>
                  <h3>10 vòng đấu sắp tới</h3>
                  <p>Độ khó FPL theo lịch của {profile.team} · 1 dễ nhất, 5 khó nhất</p>
                </div>
                <span>{profile.upcoming.length} GW</span>
              </div>
              {profile.upcoming.length ? (
                <div className="player-upcoming-grid">
                  {profile.upcoming.map((week) => (
                    <article
                      className={`player-upcoming-card ${week.fixtures.length ? "" : "blank"}`}
                      key={week.gameweek}
                    >
                      <header>
                        <strong>GW{week.gameweek}</strong>
                        {week.fixtures.length > 1 ? <span>DGW</span> : null}
                      </header>
                      {week.fixtures.length ? week.fixtures.map((fixture, index) => (
                        <div
                          className={`player-upcoming-fixture fdr-rating-${fixture.difficulty}`}
                          key={`${fixture.opponent}-${index}`}
                        >
                          <span className="player-upcoming-venue">{fixture.home ? "NHÀ" : "KHÁCH"}</span>
                          <strong>{fixture.home ? "vs" : "@"} {fixture.opponent}</strong>
                          <b>FDR {fixture.difficulty}</b>
                          <small>{formatFixtureDate(fixture.kickoffTime)}</small>
                        </div>
                      )) : (
                        <p className="player-upcoming-blank">Nghỉ vòng này</p>
                      )}
                    </article>
                  ))}
                </div>
              ) : (
                <p className="player-profile-empty">FPL chưa công bố lịch thi đấu tiếp theo.</p>
              )}
            </section>

            <section className="player-profile-section">
              <div className="player-profile-section-heading">
                <div>
                  <h3>Đối đầu từng đội</h3>
                  <p>Điểm trung bình mỗi lần ra sân · mùa hiện tại</p>
                </div>
                <span>{profile.opponents.length} đội</span>
              </div>
              {profile.opponents.length ? (
                <div className="player-opponent-grid">
                  {profile.opponents.map((opponent) => (
                    <article
                      key={opponent.name}
                      className={`player-opponent-card ${opponent.pointsPerApp >= profile.stats.pointsPerGame ? "above" : "below"}`}
                    >
                      <strong>{opponent.name}</strong>
                      <b>{opponent.pointsPerApp >= 0 ? "+" : ""}{opponent.pointsPerApp.toFixed(2)}</b>
                      <span>{opponent.appearances} trận · {opponent.points} điểm</span>
                      <small>{opponent.goals} bàn · {opponent.assists} kiến tạo</small>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="player-profile-empty">Chưa có lần ra sân nào trong mùa này.</p>
              )}
            </section>

            <section className="player-profile-section player-history-section">
              <div className="player-profile-section-heading">
                <div>
                  <h3>Lịch sử tất cả vòng đấu</h3>
                  <p>Điểm, đối thủ và thống kê của từng Gameweek · mới nhất trước</p>
                </div>
                <span>{profile.history.length} GW</span>
              </div>
              {profile.history.length ? (
                <>
                  <div className="manager-history-table-wrap">
                    <table className="manager-history-table player-history-table">
                      <thead>
                        <tr>
                          <th>Vòng</th>
                          <th>Đối thủ</th>
                          <th>Điểm</th>
                          <th>Phút</th>
                          <th>Bàn</th>
                          <th>Kiến tạo</th>
                          <th>xGI</th>
                        </tr>
                      </thead>
                      <tbody>
                        {profile.history
                          .slice(historyPage * 5, historyPage * 5 + 5)
                          .map((match) => (
                            <tr key={match.gameweek}>
                              <td>
                                <Link
                                  to="/gw-summary"
                                  search={{ gw: match.gameweek }}
                                  className="manager-data-link"
                                >
                                  <strong>GW{match.gameweek}</strong>
                                  {match.opponents.length > 1 ? <small> · DGW</small> : null}
                                </Link>
                              </td>
                              <td>
                                {match.opponents.length
                                  ? match.opponents.map((opponent) => `${opponent.home ? "vs" : "@"} ${opponent.name}`).join(" · ")
                                  : "Nghỉ vòng này"}
                              </td>
                              <td className="manager-history-points">{match.points}</td>
                              <td>{match.minutes}′</td>
                              <td>{match.goals}</td>
                              <td>{match.assists}</td>
                              <td>{match.xGI.toFixed(2)}</td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                  <PlayerHistoryPagination
                    page={historyPage}
                    totalItems={profile.history.length}
                    onPageChange={setHistoryPage}
                  />
                </>
              ) : (
                <p className="player-profile-empty">Chưa có dữ liệu gameweek.</p>
              )}
            </section>
          </>
        ) : null}
      </div>
    </dialog>
  );
}

function PlayerHistoryPagination({
  page,
  totalItems,
  onPageChange,
}: {
  page: number;
  totalItems: number;
  onPageChange: (page: number) => void;
}) {
  const pageCount = Math.ceil(totalItems / 5);
  if (pageCount <= 1) return null;

  const firstItem = page * 5 + 1;
  const lastItem = Math.min(firstItem + 4, totalItems);
  return (
    <nav className="manager-pagination" aria-label="Phân trang lịch sử cầu thủ">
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

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="player-profile-metric">
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

function formatFixtureDate(kickoffTime: string | null) {
  if (!kickoffTime) return "Chưa chốt lịch";
  return new Date(kickoffTime).toLocaleDateString("vi-VN", {
    timeZone: "UTC",
    day: "2-digit",
    month: "short",
  });
}
