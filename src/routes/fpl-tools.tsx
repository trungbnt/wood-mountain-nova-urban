import { createFileRoute, useRouter } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  Search,
} from "lucide-react";
import { useEffect, useState } from "react";
import { PlayerPhoto } from "@/components/player-photo";
import { PlayerProfileDialog } from "@/components/player-profile-dialog";
import { Shell } from "@/components/shell";
import {
  getVietnamPriceRefreshWindow,
  VIETNAM_PRICE_REFRESH_HOUR,
} from "@/lib/fpl-price-refresh";
import {
  getFplTools,
  type ExpectedLeagueTeam,
  type ExpectedPlayer,
  type FdrTeam,
  type MarketPlayer,
} from "@/lib/fpl";

export const Route = createFileRoute("/fpl-tools")({
  loader: () => getFplTools(),
  component: FplToolsPage,
});

type ToolTab = "prices" | "fdr" | "expected" | "transfers";
type ExpectedPointRow = {
  key: string;
  playerId?: number;
  name: string;
  detail: string;
  values: number[];
  minutes?: number[];
};

function FplToolsPage() {
  const data = Route.useLoaderData();
  const router = useRouter();
  const [tab, setTab] = useState<ToolTab>("prices");
  const [sortEasyFirst, setSortEasyFirst] = useState(true);
  const [selectedPlayerId, setSelectedPlayerId] = useState<number | null>(null);
  const [horizon, setHorizon] = useState(
    Math.min(6, data.fdrGameweeks.length) || 1,
  );
  const priceChangesDescription =
    data.priceSnapshotStatus === "ready"
      ? `Biến động từ 07:00 ngày ${formatSnapshotDate(data.previousPriceSnapshotDate)} đến 07:00 ngày ${formatSnapshotDate(data.priceSnapshotDate)}`
      : data.priceSnapshotStatus === "storage-unavailable"
        ? "Chưa cấu hình cơ sở dữ liệu bền vững để lưu snapshot giá hằng ngày."
        : data.priceSnapshotStatus === "stale"
          ? `Snapshot gần nhất là ${formatSnapshotDate(data.priceSnapshotDate)}; chưa có dữ liệu mới lúc 07:00 hôm nay.`
          : "Chưa đủ hai snapshot liên tiếp để tính biến động trong ngày.";
  const priceChangesEmptyMessage =
    data.priceSnapshotStatus === "ready"
      ? "Không có biến động giá trong khoảng thời gian này."
      : data.priceSnapshotStatus === "storage-unavailable"
        ? "Price Changes theo ngày chưa khả dụng vì thiếu cơ sở dữ liệu bền vững."
        : "Biến động hằng ngày sẽ hiện sau khi có hai snapshot lúc 07:00 liên tiếp.";

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const scheduleRefresh = () => {
      const { millisecondsUntilNextRefresh } = getVietnamPriceRefreshWindow();
      timer = setTimeout(() => {
        scheduleRefresh();
        void router.invalidate();
      }, millisecondsUntilNextRefresh + 60_000);
    };

    scheduleRefresh();
    return () => clearTimeout(timer);
  }, [router]);

  const fdrTeams = data.fdrTeams
    .map((team) => {
      const fixtures = team.fixtures.slice(0, horizon);
      const scheduledFixtures = fixtures.flat();
      return {
        ...team,
        fixtures,
        averageDifficulty: scheduledFixtures.length
          ? scheduledFixtures.reduce(
              (total, fixture) => total + fixture.difficulty,
              0,
            ) / scheduledFixtures.length
          : null,
      };
    })
    .sort((a, b) => {
      if (a.averageDifficulty === null) return 1;
      if (b.averageDifficulty === null) return -1;
      return sortEasyFirst
        ? a.averageDifficulty - b.averageDifficulty
        : b.averageDifficulty - a.averageDifficulty;
    });

  return (
    <Shell updated={data.updatedAt}>
      <div className="fpl-tools-page">
        <header className="fpl-tools-heading">
          <div>
            <p className="fpl-tools-kicker">
              MUSVN · FPL ANALYTICS · GW{data.gameweek ?? "—"}
            </p>
            <h1>FPL Tools</h1>
            <p>
              Biến động giá, lịch thi đấu và xu hướng chuyển nhượng từ dữ liệu
              Fantasy Premier League.
            </p>
          </div>
        </header>

        <div className="fpl-tool-tabs" role="tablist" aria-label="Công cụ FPL">
          <ToolTabButton
            id="prices"
            selected={tab === "prices"}
            onSelect={setTab}
          >
            Price Changes
          </ToolTabButton>
          <ToolTabButton id="fdr" selected={tab === "fdr"} onSelect={setTab}>
            FDR Table
          </ToolTabButton>
          <ToolTabButton
            id="expected"
            selected={tab === "expected"}
            onSelect={setTab}
          >
            Expected Points
          </ToolTabButton>
          <ToolTabButton
            id="transfers"
            selected={tab === "transfers"}
            onSelect={setTab}
          >
            Top GW Transfers
          </ToolTabButton>
        </div>

        {tab === "prices" ? (
          <section
            id="fpl-panel-prices"
            role="tabpanel"
            aria-label="Price Changes"
          >
            <div className="fpl-panel-heading">
              <div>
                <h2>
                  Price Changes <span>(Daily)</span>
                </h2>
                <p>
                  {priceChangesDescription} · cập nhật tự động mỗi ngày lúc{" "}
                  {String(VIETNAM_PRICE_REFRESH_HOUR).padStart(2, "0")}:00 giờ
                  Việt Nam
                </p>
              </div>
              <span className="fpl-panel-tag">£ · triệu</span>
            </div>
            <div className="market-columns">
              <MarketColumn
                title="Risers"
                players={data.risers}
                direction="up"
                emptyMessage={priceChangesEmptyMessage}
                onSelect={setSelectedPlayerId}
              />
              <MarketColumn
                title="Fallers"
                players={data.fallers}
                direction="down"
                emptyMessage={priceChangesEmptyMessage}
                onSelect={setSelectedPlayerId}
              />
            </div>
          </section>
        ) : null}

        {tab === "fdr" ? (
          <section id="fpl-panel-fdr" role="tabpanel" aria-label="FDR Table">
            <div className="fpl-panel-heading fdr-panel-heading">
              <div>
                <h2>Fixture Difficulty Rating</h2>
                <p>
                  Lịch{" "}
                  {data.fdrGameweeks.length
                    ? `GW${data.fdrGameweeks[0]}–GW${data.fdrGameweeks[horizon - 1]}`
                    : "sắp tới"}{" "}
                  · độ khó trung bình theo khoảng đã chọn
                </p>
              </div>
              <div className="fpl-panel-controls">
                <GameweekHorizonSelector
                  value={horizon}
                  available={data.fdrGameweeks.length}
                  onChange={setHorizon}
                />
                <button
                  type="button"
                  className="fdr-sort-button"
                  onClick={() => setSortEasyFirst((current) => !current)}
                >
                  <ArrowUpDown aria-hidden="true" />
                  <span>
                    {sortEasyFirst ? "Dễ nhất trước" : "Khó nhất trước"}
                  </span>
                </button>
              </div>
            </div>
            <div className="fdr-legend" aria-label="Thang độ khó">
              <span>Dễ</span>
              {[1, 2, 3, 4, 5].map((rating) => (
                <span
                  className={`fdr-legend-chip fdr-rating-${rating}`}
                  key={rating}
                >
                  {rating}
                </span>
              ))}
              <span>Khó</span>
            </div>
            {data.fdrGameweeks.length ? (
              <div className="fdr-table-scroll">
                <table className="fdr-table">
                  <thead>
                    <tr>
                      <th scope="col">Team</th>
                      <th scope="col">Players</th>
                      {data.fdrGameweeks.slice(0, horizon).map((gameweek) => (
                        <th scope="col" key={gameweek}>
                          GW {gameweek}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {fdrTeams.map((team) => (
                      <FdrTeamRow
                        key={team.id}
                        team={team}
                        onSelect={setSelectedPlayerId}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="fpl-empty">Chưa có lịch thi đấu sắp tới từ FPL.</p>
            )}
          </section>
        ) : null}

        {tab === "expected" ? (
          <ExpectedPointsPanel
            gameweeks={data.fdrGameweeks.slice(0, horizon)}
            horizon={horizon}
            available={data.fdrGameweeks.length}
            onHorizonChange={setHorizon}
            players={data.expectedPlayers}
            teams={data.expectedLeagueTeams}
            onSelectPlayer={setSelectedPlayerId}
          />
        ) : null}

        {tab === "transfers" ? (
          <section
            id="fpl-panel-transfers"
            role="tabpanel"
            aria-label="Top GW Transfers"
          >
            <div className="fpl-panel-heading">
              <div>
                <h2>Top Gameweek Transfers</h2>
                <p>
                  Lượt chuyển nhượng vào và ra trong GW{data.gameweek ?? "—"}.
                </p>
              </div>
              <span className="fpl-panel-tag">Lượt chuyển nhượng</span>
            </div>
            <div className="transfer-columns">
              <TransferColumn
                title="Most transferred in"
                players={data.transfersIn}
                direction="in"
                onSelect={setSelectedPlayerId}
              />
              <TransferColumn
                title="Most transferred out"
                players={data.transfersOut}
                direction="out"
                onSelect={setSelectedPlayerId}
              />
            </div>
          </section>
        ) : null}
      </div>

      <PlayerProfileDialog
        playerId={selectedPlayerId}
        onClose={() => setSelectedPlayerId(null)}
      />
    </Shell>
  );
}

function ToolTabButton({
  id,
  selected,
  onSelect,
  children,
}: {
  id: ToolTab;
  selected: boolean;
  onSelect: (tab: ToolTab) => void;
  children: string;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={selected}
      aria-controls={`fpl-panel-${id}`}
      className={`fpl-tool-tab ${selected ? "selected" : ""}`}
      onClick={() => onSelect(id)}
    >
      {children}
    </button>
  );
}

function GameweekHorizonSelector({
  value,
  available,
  onChange,
}: {
  value: number;
  available: number;
  onChange: (value: number) => void;
}) {
  return (
    <div
      className="gameweek-horizon-selector"
      role="group"
      aria-label="Số vòng đấu hiển thị"
    >
      <span>Số vòng</span>
      <div className="gameweek-horizon-options">
        {Array.from({ length: 10 }, (_, index) => index + 1).map((count) => (
          <button
            type="button"
            key={count}
            aria-label={`${count} vòng`}
            aria-pressed={value === count}
            disabled={count > available}
            className={value === count ? "selected" : ""}
            onClick={() => onChange(count)}
          >
            {count}
          </button>
        ))}
      </div>
    </div>
  );
}

function ExpectedPointsPanel({
  gameweeks,
  horizon,
  available,
  onHorizonChange,
  players,
  teams,
  onSelectPlayer,
}: {
  gameweeks: number[];
  horizon: number;
  available: number;
  onHorizonChange: (value: number) => void;
  players: ExpectedPlayer[];
  teams: ExpectedLeagueTeam[];
  onSelectPlayer: (id: number) => void;
}) {
  const [view, setView] = useState<"players" | "teams">("players");
  const [search, setSearch] = useState("");
  const query = search.trim().toLocaleLowerCase("vi");
  const matchingPlayers = players
    .filter((player) =>
      `${player.name} ${player.teamShort} ${player.position}`
        .toLocaleLowerCase("vi")
        .includes(query),
    )
    .sort(
      (a, b) =>
        b.expectedPoints
          .slice(0, gameweeks.length)
          .reduce((sum, point) => sum + point, 0) -
        a.expectedPoints
          .slice(0, gameweeks.length)
          .reduce((sum, point) => sum + point, 0),
    );
  const playerRows = matchingPlayers.slice(0, 50).map((player) => ({
    key: String(player.id),
    playerId: player.id,
    name: player.name,
    detail: `${player.teamShort} · ${player.position} · £${player.price.toFixed(1)}m`,
    values: player.expectedPoints,
    minutes: player.expectedMinutes,
  }));
  const teamRows = teams
    .slice()
    .sort(
      (a, b) =>
        b.expectedPoints
          .slice(0, gameweeks.length)
          .reduce((sum, point) => sum + point, 0) -
        a.expectedPoints
          .slice(0, gameweeks.length)
          .reduce((sum, point) => sum + point, 0),
    )
    .map((team) => ({
      key: String(team.entry),
      name: team.name,
      detail: `${team.manager} · H2H #${team.rank}`,
      values: team.expectedPoints,
    }));

  return (
    <section
      id="fpl-panel-expected"
      role="tabpanel"
      aria-label="Expected Points"
    >
      <div className="fpl-panel-heading expected-panel-heading">
        <div>
          <h2>Expected Points</h2>
          <p>Dự báo điểm cầu thủ và các đội trong MUSVN Premier League.</p>
        </div>
        <GameweekHorizonSelector
          value={horizon}
          available={available}
          onChange={onHorizonChange}
        />
      </div>
      <p className="expected-points-note">
        xP cộng các thành phần theo luật FPL: phút dự kiến, xG/xA, xác suất sạch
        lưới, cứu thua, bonus, điểm phòng ngự và các điểm trừ; sức mạnh tấn
        công/phòng thủ đối thủ dựa trên xG/xGC mùa này và sân nhà, dùng FDR khi
        chưa đủ dữ liệu. xMins được ước tính từ số phút và lần đá chính mùa này,
        kết hợp 5 GW gần nhất. Đội giả định giữ nguyên 11 cầu thủ, đội trưởng và
        đội phó hiện tại; chưa mô phỏng thay người tự động, chuyển nhượng hay
        chip. Đây là ước tính từ dữ liệu công khai, không phải dự báo chính thức
        hay điểm số được đảm bảo.
      </p>
      <div
        className="expected-view-tabs"
        role="tablist"
        aria-label="Loại dự báo"
      >
        <button
          type="button"
          role="tab"
          aria-selected={view === "players"}
          className={view === "players" ? "selected" : ""}
          onClick={() => setView("players")}
        >
          Cầu thủ
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={view === "teams"}
          className={view === "teams" ? "selected" : ""}
          onClick={() => setView("teams")}
        >
          Đội MUSVN ({teams.length})
        </button>
      </div>
      {view === "players" ? (
        <>
          <label className="expected-player-search">
            <Search aria-hidden="true" />
            <span className="sr-only">Tìm cầu thủ</span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.currentTarget.value)}
              placeholder="Tìm cầu thủ hoặc CLB"
            />
            <small>
              {playerRows.length < matchingPlayers.length
                ? `Hiển thị ${playerRows.length}/${matchingPlayers.length}`
                : `${matchingPlayers.length} kết quả`}
            </small>
          </label>
          {gameweeks.length ? (
            <ExpectedPointsTable
              gameweeks={gameweeks}
              rows={playerRows}
              onSelectPlayer={onSelectPlayer}
            />
          ) : (
            <p className="fpl-empty">Chưa có vòng đấu sắp tới từ FPL.</p>
          )}
        </>
      ) : gameweeks.length ? (
        <ExpectedPointsTable gameweeks={gameweeks} rows={teamRows} />
      ) : (
        <p className="fpl-empty">Chưa có vòng đấu sắp tới từ FPL.</p>
      )}
    </section>
  );
}

function ExpectedPointsTable({
  gameweeks,
  rows,
  onSelectPlayer,
}: {
  gameweeks: number[];
  rows: ExpectedPointRow[];
  onSelectPlayer?: (id: number) => void;
}) {
  return (
    <div className="expected-points-table-scroll">
      <table className="expected-points-table">
        <thead>
          <tr>
            <th scope="col">{onSelectPlayer ? "Cầu thủ" : "Đội MUSVN"}</th>
            {gameweeks.map((gameweek) => (
              <th scope="col" key={gameweek}>
                <span>GW{gameweek}</span>
                <small>
                  {rows.some((row) => row.minutes) ? "xP · xMins" : "xP"}
                </small>
              </th>
            ))}
            <th scope="col">Tổng</th>
          </tr>
        </thead>
        <tbody>
          {rows.length ? (
            rows.map((row) => {
              const playerId = row.playerId;
              return (
                <tr key={row.key}>
                  <th scope="row">
                    {playerId !== undefined && onSelectPlayer ? (
                      <button
                        type="button"
                        onClick={() => onSelectPlayer(playerId)}
                        aria-label={`Xem hồ sơ ${row.name}`}
                      >
                        {row.name}
                      </button>
                    ) : (
                      <strong>{row.name}</strong>
                    )}
                    <small>{row.detail}</small>
                  </th>
                  {gameweeks.map((_, index) => (
                    <td key={`${row.key}-${index}`}>
                      <span className="expected-point-value">
                        {(row.values[index] ?? 0).toFixed(1)}
                      </span>
                      {row.minutes ? (
                        <small>{Math.round(row.minutes[index] ?? 0)} min</small>
                      ) : null}
                    </td>
                  ))}
                  <td className="expected-points-total">
                    {row.values
                      .slice(0, gameweeks.length)
                      .reduce((sum, point) => sum + point, 0)
                      .toFixed(1)}
                  </td>
                </tr>
              );
            })
          ) : (
            <tr>
              <td
                colSpan={gameweeks.length + 2}
                className="expected-points-empty"
              >
                Chưa tìm thấy dữ liệu phù hợp.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function MarketColumn({
  title,
  players,
  direction,
  emptyMessage,
  onSelect,
}: {
  title: string;
  players: MarketPlayer[];
  direction: "up" | "down";
  emptyMessage: string;
  onSelect: (id: number) => void;
}) {
  const isUp = direction === "up";
  const MovementIcon = isUp ? ArrowUp : ArrowDown;

  return (
    <div className={`market-column ${isUp ? "riser-column" : "faller-column"}`}>
      <h3>
        <span>{title}</span>
        <span>({players.length})</span>
      </h3>
      {players.length ? (
        players.map((player) => (
          <button
            type="button"
            className="market-player-row"
            key={player.id}
            onClick={() => onSelect(player.id)}
            aria-label={`Xem hồ sơ ${player.name}`}
          >
            <span className="market-movement">
              <MovementIcon aria-hidden="true" />
            </span>
            <PlayerPhoto
              photo={player.photo}
              name={player.name}
              className="market-player-photo"
            />
            <span className="market-player-info">
              <strong>
                {player.name} <small>({player.teamShort})</small>
              </strong>
              <span>£{player.price.toFixed(1)}m</span>
            </span>
            <span className="market-price-delta">
              {player.priceChange > 0 ? "+" : "−"}£
              {Math.abs(player.priceChange).toFixed(1)}
            </span>
          </button>
        ))
      ) : (
        <p className="fpl-empty market-empty">{emptyMessage}</p>
      )}
    </div>
  );
}

function formatSnapshotDate(date: string | null) {
  if (!date) return "—";
  const [year, month, day] = date.split("-");
  return `${day}/${month}/${year}`;
}

function TransferColumn({
  title,
  players,
  direction,
  onSelect,
}: {
  title: string;
  players: MarketPlayer[];
  direction: "in" | "out";
  onSelect: (id: number) => void;
}) {
  const isIn = direction === "in";
  const DirectionIcon = isIn ? ArrowRight : ArrowLeft;

  return (
    <div className={`transfer-column ${isIn ? "transfer-in" : "transfer-out"}`}>
      <h3>
        <span className="transfer-direction-icon">
          <DirectionIcon aria-hidden="true" />
        </span>
        {title}
      </h3>
      {players.length ? (
        players.map((player, index) => (
          <button
            type="button"
            className="transfer-player-row"
            key={player.id}
            onClick={() => onSelect(player.id)}
            aria-label={`Xem hồ sơ ${player.name}`}
          >
            <span className="transfer-rank">{index + 1}</span>
            <PlayerPhoto
              photo={player.photo}
              name={player.name}
              className="transfer-player-photo"
            />
            <span className="transfer-player-info">
              <strong>{player.name}</strong>
              <small>
                {player.teamShort} · £{player.price.toFixed(1)}m
              </small>
            </span>
            <b>
              {player[isIn ? "transfersIn" : "transfersOut"].toLocaleString(
                "vi-VN",
              )}
            </b>
          </button>
        ))
      ) : (
        <p className="fpl-empty">Chưa có dữ liệu chuyển nhượng.</p>
      )}
    </div>
  );
}

function FdrTeamRow({
  team,
  onSelect,
}: {
  team: FdrTeam;
  onSelect: (id: number) => void;
}) {
  return (
    <tr>
      <th scope="row" className="fdr-team-cell">
        <span className="fdr-team-badge">{team.shortName}</span>
        <span className="fdr-team-name">{team.name}</span>
        <small>
          {team.averageDifficulty === null
            ? "—"
            : `AVG ${team.averageDifficulty.toFixed(1)}`}
        </small>
      </th>
      <td className="fdr-player-cell">
        {team.players.length ? (
          team.players.map((player) => (
            <button
              type="button"
              key={player.id}
              onClick={() => onSelect(player.id)}
            >
              {player.name}
            </button>
          ))
        ) : (
          <span className="fdr-no-players">—</span>
        )}
      </td>
      {team.fixtures.map((fixtures, index) => (
        <td
          className={`fdr-fixture-cell ${fixtures.length ? `fdr-rating-${fixtureRating(fixtures)}` : "fdr-no-fixture"}`}
          key={`${team.id}-${index}`}
        >
          {fixtures.length
            ? fixtures.map((fixture, fixtureIndex) => (
                <span key={`${fixture.opponent}-${fixtureIndex}`}>
                  {fixture.home ? "vs" : "@"} {fixture.opponent}
                </span>
              ))
            : "—"}
        </td>
      ))}
    </tr>
  );
}

function fixtureRating(fixtures: FdrTeam["fixtures"][number]) {
  const average =
    fixtures.reduce((total, fixture) => total + fixture.difficulty, 0) /
    fixtures.length;
  return Math.max(1, Math.min(5, Math.round(average)));
}
