import { createFileRoute, useRouter } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  Camera,
  Share2,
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
  const [imageAction, setImageAction] = useState<"idle" | "working">("idle");
  const [imageMessage, setImageMessage] = useState("");
  const [horizon, setHorizon] = useState(
    Math.min(6, data.fdrGameweeks.length) || 1,
  );
  const priceChangesDescription =
    data.priceSnapshotStatus === "ready"
      ? `Biến động từ 07:00 ngày ${formatSnapshotDate(data.previousPriceSnapshotDate)} đến 07:00 ngày ${formatSnapshotDate(data.priceSnapshotDate)}`
      : data.priceSnapshotStatus === "storage-unavailable"
        ? "Chưa có dữ liệu lịch sử để thống kê biến động giá hằng ngày."
        : data.priceSnapshotStatus === "stale"
          ? `Snapshot gần nhất là ${formatSnapshotDate(data.priceSnapshotDate)}; chưa có dữ liệu mới lúc 07:00 hôm nay.`
          : "Chưa đủ hai snapshot liên tiếp để tính biến động trong ngày.";
  const priceChangesEmptyMessage =
    data.priceSnapshotStatus === "ready"
      ? "Không có biến động giá trong khoảng thời gian này."
      : data.priceSnapshotStatus === "storage-unavailable"
        ? "Chưa có dữ liệu lịch sử để thống kê biến động giá hằng ngày."
        : "Biến động hằng ngày sẽ hiện sau khi có hai snapshot lúc 07:00 liên tiếp.";

  async function savePriceImage(share: boolean) {
    setImageAction("working");
    setImageMessage("");
    try {
      const file = await createPriceChangesImage({
        risers: data.risers,
        fallers: data.fallers,
        date: formatSnapshotDate(data.priceSnapshotDate),
        description: priceChangesDescription,
      });
      if (share && navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "Biến động giá FPL · MUSVN" });
        setImageMessage("Đã mở bảng chia sẻ — chọn Messenger để gửi ảnh.");
      } else {
        const downloadUrl = URL.createObjectURL(file);
        const link = document.createElement("a");
        link.href = downloadUrl;
        link.download = file.name;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1_000);
        setImageMessage(share
          ? "Thiết bị chưa hỗ trợ chia sẻ ảnh trực tiếp. Ảnh đã tải xuống để bạn đính kèm trong Messenger."
          : "Ảnh biến động giá đã được tải xuống.");
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setImageMessage(error instanceof Error ? error.message : "Chưa thể tạo ảnh lúc này.");
    } finally {
      setImageAction("idle");
    }
  }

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
              MUSVN · CÔNG CỤ FPL · GW{data.gameweek ?? "—"}
            </p>
            <h1>Công cụ FPL</h1>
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
            Biến động giá
          </ToolTabButton>
          <ToolTabButton id="fdr" selected={tab === "fdr"} onSelect={setTab}>
            Lịch độ khó (FDR)
          </ToolTabButton>
          <ToolTabButton
            id="expected"
            selected={tab === "expected"}
            onSelect={setTab}
          >
            Điểm dự kiến
          </ToolTabButton>
          <ToolTabButton
            id="transfers"
            selected={tab === "transfers"}
            onSelect={setTab}
          >
            Chuyển nhượng nhiều nhất
          </ToolTabButton>
        </div>

        {tab === "prices" ? (
          <section
            id="fpl-panel-prices"
            role="tabpanel"
            aria-label="Biến động giá cầu thủ"
          >
            <div className="fpl-panel-heading">
              <div>
                <h2>
                  Biến động giá <span>(hằng ngày)</span>
                </h2>
                <p>
                  {priceChangesDescription} · cập nhật tự động mỗi ngày lúc{" "}
                  {String(VIETNAM_PRICE_REFRESH_HOUR).padStart(2, "0")}:00 giờ
                  Việt Nam
                </p>
              </div>
              <div className="price-share-actions">
                <span className="fpl-panel-tag">£ · triệu</span>
                <button type="button" className="price-share-button" onClick={() => void savePriceImage(false)} disabled={imageAction === "working"}>
                  <Camera aria-hidden="true" />
                  <span>Chụp ảnh</span>
                </button>
                <button type="button" className="price-share-button primary" onClick={() => void savePriceImage(true)} disabled={imageAction === "working"}>
                  <Share2 aria-hidden="true" />
                  <span>{imageAction === "working" ? "Đang tạo ảnh…" : "Chia sẻ ảnh"}</span>
                </button>
              </div>
            </div>
            {imageMessage ? <p className="price-share-message" role="status">{imageMessage}</p> : null}
            <div className="market-columns">
              <MarketColumn
                title="Tăng giá"
                players={data.risers}
                direction="up"
                emptyMessage={priceChangesEmptyMessage}
                onSelect={setSelectedPlayerId}
              />
              <MarketColumn
                title="Giảm giá"
                players={data.fallers}
                direction="down"
                emptyMessage={priceChangesEmptyMessage}
                onSelect={setSelectedPlayerId}
              />
            </div>
          </section>
        ) : null}

        {tab === "fdr" ? (
          <section id="fpl-panel-fdr" role="tabpanel" aria-label="Lịch độ khó">
            <div className="fpl-panel-heading fdr-panel-heading">
              <div>
                <h2>Độ khó lịch thi đấu</h2>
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
                      <th scope="col">CLB</th>
                      <th scope="col">Cầu thủ</th>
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
            aria-label="Chuyển nhượng nhiều nhất vòng này"
          >
            <div className="fpl-panel-heading">
              <div>
                <h2>Chuyển nhượng nhiều nhất vòng này</h2>
                <p>
                  Lượt chuyển nhượng vào và ra trong GW{data.gameweek ?? "—"}.
                </p>
              </div>
              <span className="fpl-panel-tag">Lượt chuyển nhượng</span>
            </div>
            <div className="transfer-columns">
              <TransferColumn
                title="Được mua nhiều nhất"
                players={data.transfersIn}
                direction="in"
                onSelect={setSelectedPlayerId}
              />
              <TransferColumn
                title="Bị bán nhiều nhất"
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
      aria-label="Điểm dự kiến"
    >
      <div className="fpl-panel-heading expected-panel-heading">
        <div>
          <h2>Điểm dự kiến</h2>
          <p>Dự báo điểm cầu thủ và các đội trong MUSVN Premier League.</p>
        </div>
        <GameweekHorizonSelector
          value={horizon}
          available={available}
          onChange={onHorizonChange}
        />
      </div>
      <p className="expected-points-note">
        Điểm dự kiến (xP) ước tính điểm mỗi vòng dựa trên thời gian thi đấu,
        phong độ và lịch đối thủ. Đây chỉ là thông tin tham khảo, không đảm bảo
        kết quả thực tế. Bảng đội giả định giữ nguyên đội hình hiện tại, chưa
        tính thay người, chuyển nhượng hoặc chip.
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

function escapeSvg(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&apos;",
  })[character] ?? character);
}

async function createPriceChangesImage({
  risers,
  fallers,
  date,
  description,
}: {
  risers: MarketPlayer[];
  fallers: MarketPlayer[];
  date: string;
  description: string;
}) {
  const rows = Math.max(1, Math.min(10, Math.max(risers.length, fallers.length)));
  const height = 340 + rows * 78;
  const playerPhotos = new Map<number, string>();
  await Promise.all(
    [...risers, ...fallers].map(async (player) => {
      const photoId = player.photo.match(/^(\d+)(?:\.[a-z]+)?$/i)?.[1];
      if (!photoId) return;
      try {
        const response = await fetch(`/api/player-photo/${photoId}`);
        if (!response.ok) return;
        const photoBlob = await response.blob();
        const dataUrl = await new Promise<string | null>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : null);
          reader.onerror = () => resolve(null);
          reader.readAsDataURL(photoBlob);
        });
        if (dataUrl) playerPhotos.set(player.id, dataUrl);
      } catch {
        // Keep the initials fallback when the FPL photo is unavailable.
      }
    }),
  );
  const columnMarkup = (players: MarketPlayer[], x: number, title: string, color: string, sign: string) => {
    const shown = players.slice(0, 10);
    return `<rect x="${x}" y="220" width="536" height="${height - 264}" rx="24" fill="#ffffff" stroke="#e3e9e6"/>
      <path d="M${x + 1} 244a24 24 0 0 1 24-24h488a24 24 0 0 1 24 24v38H${x + 1}z" fill="${color}"/>
      <text x="${x + 28}" y="260" fill="#ffffff" font-size="25" font-weight="700">${title}</text>
      <text x="${x + 510}" y="260" text-anchor="end" fill="#ffffff" font-size="20" font-weight="600">${players.length}</text>
      ${shown.map((player, index) => {
        const y = 316 + index * 78;
        const initials = escapeSvg(player.name.split(/\s+/).slice(-2).map((part) => part[0]).join("").toUpperCase());
        const photo = playerPhotos.get(player.id);
        const avatar = photo
          ? `<defs><clipPath id="player-photo-${player.id}"><circle cx="${x + 39}" cy="${y}" r="22"/></clipPath></defs><image href="${photo}" x="${x + 17}" y="${y - 22}" width="44" height="44" preserveAspectRatio="xMidYMid slice" clip-path="url(#player-photo-${player.id})"/>`
          : `<circle cx="${x + 39}" cy="${y}" r="22" fill="#eef4f1"/><text x="${x + 39}" y="${y + 7}" text-anchor="middle" fill="#234d3b" font-size="14" font-weight="700">${initials}</text>`;
        return `${avatar}
          <text x="${x + 76}" y="${y - 2}" fill="#18251e" font-size="19" font-weight="700">${escapeSvg(player.name)}</text>
          <text x="${x + 76}" y="${y + 22}" fill="#718077" font-size="14">${escapeSvg(player.teamShort)} · £${player.price.toFixed(1)}m</text>
          <text x="${x + 510}" y="${y + 7}" text-anchor="end" fill="${color}" font-size="19" font-weight="800">${sign}£${Math.abs(player.priceChange).toFixed(1)}</text>
          ${index < shown.length - 1 ? `<path d="M${x + 24} ${y + 42}h488" stroke="#edf1ee"/>` : ""}`;
      }).join("")}
      ${players.length === 0 ? `<text x="${x + 268}" y="340" text-anchor="middle" fill="#718077" font-size="16">Chưa có cầu thủ trong danh sách</text>` : ""}`;
  };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="${height}" viewBox="0 0 1200 ${height}">
    <rect width="1200" height="${height}" fill="#f3f7f4"/>
    <text x="64" y="66" fill="#26724e" font-size="16" font-weight="800" letter-spacing="2">MUSVN · FANTASY PREMIER LEAGUE</text>
    <text x="64" y="130" fill="#15241b" font-size="42" font-weight="800">Biến động giá</text>
    <text x="64" y="170" fill="#68766d" font-size="17">${escapeSvg(description)}</text>
    <text x="1136" y="66" text-anchor="end" fill="#68766d" font-size="16">CẬP NHẬT ${escapeSvg(date)}</text>
    ${columnMarkup(risers, 64, "Tăng giá", "#278356", "+")}
    ${columnMarkup(fallers, 600, "Giảm giá", "#c45d57", "−")}
    <text x="600" y="${height - 24}" text-anchor="middle" fill="#87948b" font-size="13">FPL TOOLS · fpl-musvn.vercel.app</text>
  </svg>`;
  const imageUrl = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
  try {
    const image = new Image();
    image.src = imageUrl;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Không thể tạo ảnh trên thiết bị này.");
    context.drawImage(image, 0, 0);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((result) => result ? resolve(result) : reject(new Error("Không thể xuất ảnh.")), "image/png");
    });
    return new File([blob], "musvn-bien-dong-gia.png", { type: "image/png" });
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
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
            : `TB ${team.averageDifficulty.toFixed(1)}`}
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
