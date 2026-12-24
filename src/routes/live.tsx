import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ChevronDown, RefreshCw } from "lucide-react";
import { getLeague, getLeagueEvent, type LiveEntry, type LivePlayer, type LiveScore } from "@/lib/fpl";
import { Shell } from "@/components/shell";
import { PlayerPhoto } from "@/components/player-photo";
import { PlayerProfileDialog } from "@/components/player-profile-dialog";
import { getLiveGameweekId } from "@/lib/fpl-live-gameweek";

export const Route = createFileRoute("/live")({
  loader: () => getLeague(),
  component: Live,
});

function Live() {
  const data = Route.useLoaderData();
  const router = useRouter();
  const defaultGameweek = getLiveGameweekId(data.events);
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);
  const current = selectedEventId ?? defaultGameweek;
  const selectedEvent = data.events.find((event) => event.id === current);
  const pastEvents = data.events.filter((event) => event.finished).sort((a, b) => b.id - a.id);
  const [expandedMatch, setExpandedMatch] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const [selectedPlayerId, setSelectedPlayerId] = useState<number | null>(null);
  const [pastLive, setPastLive] = useState<LiveScore | null>(null);
  const [pastLiveLoading, setPastLiveLoading] = useState(false);
  const [pastLiveError, setPastLiveError] = useState<string | null>(null);
  const loadLeagueEvent = useServerFn(getLeagueEvent);
  const liveOn = current !== undefined && data.live?.event === current;
  const viewingPastEvent = selectedEvent?.finished === true;
  const eventLive = data.live?.event === current
    ? data.live
    : pastLive?.event === current
      ? pastLive
      : null;
  const rows = current === undefined ? [] : data.matches.filter((m) => m.event === current);

  useEffect(() => {
    if (!viewingPastEvent || current === undefined || data.live?.event === current) {
      setPastLive(null);
      setPastLiveLoading(false);
      setPastLiveError(null);
      return;
    }

    let cancelled = false;
    setPastLiveLoading(true);
    setPastLiveError(null);
    void loadLeagueEvent({ data: { eventId: current } })
      .then((result) => {
        if (!cancelled) setPastLive(result);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setPastLiveError(error instanceof Error ? error.message : "Không tải được đội hình vòng này.");
        }
      })
      .finally(() => {
        if (!cancelled) setPastLiveLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [current, data.live?.event, loadLeagueEvent, viewingPastEvent]);

  const refreshLive = async () => {
    setRefreshing(true);
    setRefreshError(null);
    try {
      await router.invalidate();
    } catch (error) {
      setRefreshError(error instanceof Error ? error.message : "Không thể cập nhật điểm live.");
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <Shell updated={data.updatedAt}>
      <div className="live-head">
        <div>
          <p className="live-kicker">
            MUSVN · {liveOn ? "Live H2H" : viewingPastEvent ? "Kết quả chính thức" : "Điểm FPL"} · GW{current ?? "—"}
          </p>
          <h1>Vòng đấu</h1>
        </div>
        <div className="live-controls">
          {pastEvents.length > 0 ? (
            <label className="live-event-picker">
              <span className="sr-only">Xem lại vòng đã diễn ra</span>
              <select
                aria-label="Xem lại vòng đã diễn ra"
                value={viewingPastEvent ? current : ""}
                onChange={(event) =>
                  setSelectedEventId(event.target.value ? Number(event.target.value) : null)
                }
              >
                <option value="">Vòng hiện tại / tiếp theo</option>
                {pastEvents.map((event) => (
                  <option key={event.id} value={event.id}>
                    {event.name} · đã kết thúc
                  </option>
                ))}
              </select>
              <ChevronDown aria-hidden="true" />
            </label>
          ) : null}
          {liveOn ? (
            <span className="live-status">Đang live</span>
          ) : (
            <span className="live-status muted">Điểm FPL</span>
          )}
          <button
            type="button"
            className="live-refresh-button"
            onClick={() => void refreshLive()}
            disabled={refreshing}
            aria-label={refreshing ? "Đang cập nhật điểm live" : "Cập nhật điểm live"}
          >
            <RefreshCw className={refreshing ? "is-refreshing" : ""} />
            <span>{refreshing ? "Đang tải" : "Cập nhật"}</span>
          </button>
        </div>
      </div>
      {refreshError ? <p className="live-refresh-error" role="alert">{refreshError}</p> : null}
      <ul className="live-matches">
        {rows.map((m) => {
          const p1 = m.entry_1_points;
          const p2 = m.entry_2_points;
          const e1 = eventLive?.entries[m.entry_1_entry];
          const e2 = eventLive?.entries[m.entry_2_entry];
          const expanded = expandedMatch === m.id;
          const leftTone = scoreTone(p1, p2);
          const rightTone = scoreTone(p2, p1);
          return (
            <li key={m.id} className={`live-match ${expanded ? "expanded" : ""}`}>
              <button
                type="button"
                className="live-summary"
                aria-expanded={expanded}
                aria-controls={`live-details-${m.id}`}
                onClick={() => setExpandedMatch(expanded ? null : m.id)}
              >
                <TeamSummary name={m.entry_1_name} entry={e1} align="left" tone={leftTone} />
                <span className="live-summary-score">
                  <strong className={leftTone}>{p1}</strong>
                  <span>–</span>
                  <strong className={rightTone}>{p2}</strong>
                </span>
                <TeamSummary name={m.entry_2_name} entry={e2} align="right" tone={rightTone} />
                <ChevronDown className="live-expand-icon" />
              </button>
              <div id={`live-details-${m.id}`} className="live-details" hidden={!expanded}>
                {e1 && e2 ? (
                  <>
                    <ChipRow left={e1} right={e2} />
                    <LineupComparison
                      left={e1}
                      right={e2}
                      onPlayerSelect={setSelectedPlayerId}
                    />
                  </>
                ) : pastLiveLoading && viewingPastEvent ? (
                  <p className="live-details-empty">Đang tải đội hình và thông số của vòng đấu…</p>
                ) : pastLiveError && viewingPastEvent ? (
                  <p className="live-details-empty" role="alert">{pastLiveError}</p>
                ) : (
                  <p className="live-details-empty">
                    Đội hình chi tiết chưa có cho vòng này.
                  </p>
                )}
              </div>
            </li>
          );
        })}
        {rows.length === 0 ? (
          <li className="text-sm text-muted">
            {current === undefined ? "Chưa có vòng đấu hiện tại hoặc tiếp theo." : "Chưa có cặp đấu cho vòng này."}
          </li>
        ) : null}
      </ul>
      <PlayerProfileDialog
        playerId={selectedPlayerId}
        onClose={() => setSelectedPlayerId(null)}
      />
    </Shell>
  );
}

function TeamSummary({
  name,
  entry,
  align,
  tone,
}: {
  name: string;
  entry?: LiveEntry;
  align: "left" | "right";
  tone: ScoreTone;
}) {
  const captain = entry?.players.find((player) => player.isCaptain);
  const viceCaptain = entry?.players.find((player) => player.isViceCaptain);
  const remaining = entry?.players.filter(
    (player) => !player.bench && player.minutes === 0 && !player.fixtureFinished,
  ).length;

  return (
    <span className={`live-summary-team ${align} ${tone}`}>
      <strong className="live-summary-name">{name}</strong>
      <span className="live-summary-role">
        <b className="captain">C</b>
        <span>{captain?.name ?? "—"}</span>
      </span>
      <span className="live-summary-role">
        <b className="vice">V</b>
        <span>{viceCaptain?.name ?? "—"}</span>
      </span>
      <span className="live-summary-remaining">
        Còn <strong>{remaining ?? "—"}</strong> chưa thi đấu
      </span>
    </span>
  );
}

type ScoreTone = "winner" | "loser" | "draw";

function scoreTone(points: number, opposingPoints: number): ScoreTone {
  if (points > opposingPoints) return "winner";
  if (points < opposingPoints) return "loser";
  return "draw";
}

function ChipRow({ left, right }: { left?: LiveEntry; right?: LiveEntry }) {
  const chipCode: Record<string, string> = {
    freehit: "FH",
    free_hit: "FH",
    wildcard: "WC",
    bboost: "BB",
    bench_boost: "BB",
    triplecaptain: "TC",
    triple_captain: "TC",
    "3xc": "3XC",
  };
  const formatChips = (chips: LiveEntry["chipsUsed"] | undefined) =>
    chips?.map((chip) => `${chipCode[chip.name] ?? chip.name} (GW${chip.event})`).join(" · ") ?? "";
  const leftChips = formatChips(left?.chipsUsed);
  const rightChips = formatChips(right?.chipsUsed);
  return (
    <div className="live-chip-row" title="Chip đã dùng">
      <span>{leftChips || "—"}</span>
      <small>Chip đã dùng</small>
      <span>{rightChips || "—"}</span>
    </div>
  );
}

function LineupComparison({
  left,
  right,
  onPlayerSelect,
}: {
  left: LiveEntry;
  right: LiveEntry;
  onPlayerSelect: (playerId: number) => void;
}) {
  const leftStarting = left.players.filter((player) => !player.bench);
  const rightStarting = right.players.filter((player) => !player.bench);
  const leftBench = left.players.filter((player) => player.bench);
  const rightBench = right.players.filter((player) => player.bench);
  const leftIds = new Set(leftStarting.map((player) => player.id));
  const rightIds = new Set(rightStarting.map((player) => player.id));
  const common = leftStarting.filter((player) => rightIds.has(player.id));
  const leftDifferent = leftStarting.filter((player) => !rightIds.has(player.id));
  const rightDifferent = rightStarting.filter((player) => !leftIds.has(player.id));
  const differentCount = leftDifferent.length;
  const benchCommonCount = leftBench.filter((leftPlayer) =>
    rightBench.some((rightPlayer) => rightPlayer.id === leftPlayer.id),
  ).length;

  return (
    <div className="live-lineups">
      <SectionTitle tone="pink" label={`Cầu thủ khác nhau (${differentCount} / 11 mỗi đội)`} />
      {buildDifferenceRows(leftDifferent, rightDifferent).map((row, index) => (
        <PlayerPair
          key={`${row.left?.id ?? "l"}-${row.right?.id ?? "r"}-${index}`}
          left={row.left}
          right={row.right}
          onPlayerSelect={onPlayerSelect}
        />
      ))}

      <SectionTitle tone="green" label={`Cầu thủ chung (${common.length} / 11)`} />
      {common.map((player) => (
        <PlayerPair
          key={player.id}
          left={player}
          right={rightStarting.find((rightPlayer) => rightPlayer.id === player.id)}
          common
          onPlayerSelect={onPlayerSelect}
        />
      ))}

      <SectionTitle tone="green" label={`Cầu thủ dự bị (${benchCommonCount} / 4 chung)`} />
      {buildBenchRows(leftBench, rightBench).map((row, index) => (
        <PlayerPair
          key={`${row.left?.id ?? "l"}-${row.right?.id ?? "r"}-${index}`}
          left={row.left}
          right={row.right}
          bench
          onPlayerSelect={onPlayerSelect}
        />
      ))}
    </div>
  );
}

function buildDifferenceRows(left: LivePlayer[], right: LivePlayer[]) {
  const total = Math.max(left.length, right.length);
  return Array.from({ length: total }, (_, index) => ({
    left: left[index],
    right: right[index],
  }));
}

function buildBenchRows(left: LivePlayer[], right: LivePlayer[]) {
  const total = Math.max(left.length, right.length);
  return Array.from({ length: total }, (_, index) => ({
    left: left[index],
    right: right[index],
  }));
}

function SectionTitle({ tone, label }: { tone: "pink" | "green"; label: string }) {
  return <h2 className={`live-section-title ${tone}`}>{label}</h2>;
}

function PlayerPair({
  left,
  right,
  common = false,
  bench = false,
  onPlayerSelect,
}: {
  left?: LivePlayer;
  right?: LivePlayer;
  common?: boolean;
  bench?: boolean;
  onPlayerSelect: (playerId: number) => void;
}) {
  return (
    <div className={`live-player-row ${bench ? "bench" : ""}`}>
      <PlayerSide player={left} align="left" onPlayerSelect={onPlayerSelect} />
      <div className="live-player-score">
        {common ? (
          <>
            <strong>{left ? left.points * left.multiplier : 0}</strong>
            <strong>{right ? right.points * right.multiplier : 0}</strong>
          </>
        ) : (
          <>
            <strong>{left ? left.points * left.multiplier : 0}</strong>
            <strong>{right ? right.points * right.multiplier : 0}</strong>
          </>
        )}
      </div>
      <PlayerSide player={right} align="right" onPlayerSelect={onPlayerSelect} />
    </div>
  );
}

function PlayerSide({
  player,
  align,
  onPlayerSelect,
}: {
  player?: LivePlayer;
  align: "left" | "right";
  onPlayerSelect: (playerId: number) => void;
}) {
  if (!player) return <div className={`live-player-empty ${align}`} />;
  return (
    <button
      type="button"
      className={`live-player ${align}`}
      aria-label={`Xem thống kê ${player.name}`}
      onClick={() => onPlayerSelect(player.id)}
    >
      <div className="live-avatar">
        <PlayerPhoto photo={player.photo} name={player.name} className="live-avatar-image" />
        {player.isCaptain ? <b className="live-c">C</b> : null}
        {player.isViceCaptain ? <b className="live-v">V</b> : null}
      </div>
      <div className="live-player-copy">
        <strong>{player.name}</strong>
        <div>
          <span className={`live-position ${player.position.toLowerCase()}`}>{player.position}</span>
          <span>{player.team}</span>
          {player.minutes > 0 ? <span className="live-minute">● {player.minutes}'</span> : null}
        </div>
        {player.multiplier > 1 ? <em>{player.multiplier}×</em> : null}
      </div>
    </button>
  );
}
