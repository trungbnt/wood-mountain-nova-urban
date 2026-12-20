import { createFileRoute } from "@tanstack/react-router";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ArrowUpDown } from "lucide-react";
import { useState } from "react";
import { PlayerPhoto } from "@/components/player-photo";
import { PlayerProfileDialog } from "@/components/player-profile-dialog";
import { Shell } from "@/components/shell";
import { getFplTools, type FdrTeam, type MarketPlayer } from "@/lib/fpl";

export const Route = createFileRoute("/fpl-tools")({
  loader: () => getFplTools(),
  component: FplToolsPage,
});

type ToolTab = "prices" | "fdr" | "transfers";

function FplToolsPage() {
  const data = Route.useLoaderData();
  const [tab, setTab] = useState<ToolTab>("prices");
  const [sortEasyFirst, setSortEasyFirst] = useState(true);
  const [selectedPlayerId, setSelectedPlayerId] = useState<number | null>(null);

  const fdrTeams = [...data.fdrTeams].sort((a, b) => {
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
            <p className="fpl-tools-kicker">MUSVN · FPL ANALYTICS · GW{data.gameweek ?? "—"}</p>
            <h1>FPL Tools</h1>
            <p>Biến động giá, lịch thi đấu và xu hướng chuyển nhượng từ dữ liệu Fantasy Premier League.</p>
          </div>
        </header>

        <div className="fpl-tool-tabs" role="tablist" aria-label="Công cụ FPL">
          <ToolTabButton id="prices" selected={tab === "prices"} onSelect={setTab}>
            Price Changes
          </ToolTabButton>
          <ToolTabButton id="fdr" selected={tab === "fdr"} onSelect={setTab}>
            FDR Table
          </ToolTabButton>
          <ToolTabButton id="transfers" selected={tab === "transfers"} onSelect={setTab}>
            Top GW Transfers
          </ToolTabButton>
        </div>

        {tab === "prices" ? (
          <section id="fpl-panel-prices" role="tabpanel" aria-label="Price Changes">
            <div className="fpl-panel-heading">
              <div>
                <h2>Price Changes <span>(Latest)</span></h2>
                <p>Giá cầu thủ thay đổi trong GW{data.gameweek ?? "—"}</p>
              </div>
              <span className="fpl-panel-tag">£ · triệu</span>
            </div>
            <div className="market-columns">
              <MarketColumn
                title="Risers"
                players={data.risers}
                direction="up"
                onSelect={setSelectedPlayerId}
              />
              <MarketColumn
                title="Fallers"
                players={data.fallers}
                direction="down"
                onSelect={setSelectedPlayerId}
              />
            </div>
          </section>
        ) : null}

        {tab === "fdr" ? (
          <section id="fpl-panel-fdr" role="tabpanel" aria-label="FDR Table">
            <div className="fpl-panel-heading">
              <div>
                <h2>Fixture Difficulty Rating</h2>
                <p>Lịch {data.fdrGameweeks.length ? `GW${data.fdrGameweeks[0]}–GW${data.fdrGameweeks[data.fdrGameweeks.length - 1]}` : "sắp tới"} · cầu thủ nổi bật theo tỉ lệ sở hữu</p>
              </div>
              <button
                type="button"
                className="fdr-sort-button"
                onClick={() => setSortEasyFirst((current) => !current)}
              >
                <ArrowUpDown aria-hidden="true" />
                <span>{sortEasyFirst ? "Dễ nhất trước" : "Khó nhất trước"}</span>
              </button>
            </div>
            <div className="fdr-legend" aria-label="Thang độ khó">
              <span>Dễ</span>
              {[1, 2, 3, 4, 5].map((rating) => (
                <span className={`fdr-legend-chip fdr-rating-${rating}`} key={rating}>{rating}</span>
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
                      {data.fdrGameweeks.map((gameweek) => (
                        <th scope="col" key={gameweek}>GW {gameweek}</th>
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

        {tab === "transfers" ? (
          <section id="fpl-panel-transfers" role="tabpanel" aria-label="Top GW Transfers">
            <div className="fpl-panel-heading">
              <div>
                <h2>Top Gameweek Transfers</h2>
                <p>Lượt chuyển nhượng vào và ra trong GW{data.gameweek ?? "—"}.</p>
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

function MarketColumn({
  title,
  players,
  direction,
  onSelect,
}: {
  title: string;
  players: MarketPlayer[];
  direction: "up" | "down";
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
      {players.length ? players.map((player) => (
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
          <PlayerPhoto photo={player.photo} name={player.name} className="market-player-photo" />
          <span className="market-player-info">
            <strong>{player.name} <small>({player.teamShort})</small></strong>
            <span>£{player.price.toFixed(1)}m</span>
          </span>
          <span className="market-price-delta">
            {player.priceChange > 0 ? "+" : "−"}£{Math.abs(player.priceChange).toFixed(1)}
          </span>
        </button>
      )) : (
        <p className="fpl-empty market-empty">Chưa có biến động giá trong gameweek này.</p>
      )}
    </div>
  );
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
        <span className="transfer-direction-icon"><DirectionIcon aria-hidden="true" /></span>
        {title}
      </h3>
      {players.length ? players.map((player, index) => (
        <button
          type="button"
          className="transfer-player-row"
          key={player.id}
          onClick={() => onSelect(player.id)}
          aria-label={`Xem hồ sơ ${player.name}`}
        >
          <span className="transfer-rank">{index + 1}</span>
          <PlayerPhoto photo={player.photo} name={player.name} className="transfer-player-photo" />
          <span className="transfer-player-info">
            <strong>{player.name}</strong>
            <small>{player.teamShort} · £{player.price.toFixed(1)}m</small>
          </span>
          <b>{player[isIn ? "transfersIn" : "transfersOut"].toLocaleString("vi-VN")}</b>
        </button>
      )) : (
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
        <small>{team.averageDifficulty === null ? "—" : `AVG ${team.averageDifficulty.toFixed(1)}`}</small>
      </th>
      <td className="fdr-player-cell">
        {team.players.length ? team.players.map((player) => (
          <button type="button" key={player.id} onClick={() => onSelect(player.id)}>
            {player.name}
          </button>
        )) : <span className="fdr-no-players">—</span>}
      </td>
      {team.fixtures.map((fixtures, index) => (
        <td
          className={`fdr-fixture-cell ${fixtures.length ? `fdr-rating-${fixtureRating(fixtures)}` : "fdr-no-fixture"}`}
          key={`${team.id}-${index}`}
        >
          {fixtures.length ? fixtures.map((fixture, fixtureIndex) => (
            <span key={`${fixture.opponent}-${fixtureIndex}`}>
              {fixture.home ? "vs" : "@"} {fixture.opponent}
            </span>
          )) : "—"}
        </td>
      ))}
    </tr>
  );
}

function fixtureRating(fixtures: FdrTeam["fixtures"][number]) {
  const average = fixtures.reduce((total, fixture) => total + fixture.difficulty, 0) / fixtures.length;
  return Math.max(1, Math.min(5, Math.round(average)));
}
