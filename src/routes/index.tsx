import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Trophy, Swords, ScrollText, Star, BarChart3, ArrowLeftRight, Award } from "lucide-react";
import { getLeague } from "@/lib/fpl";
import { Shell } from "@/components/shell";
import { currentSerie } from "@/lib/series";
import { getLiveGameweekId } from "@/lib/fpl-live-gameweek";
import { getAchievementData } from "@/lib/fpl";
import { buildAwardSummary } from "@/lib/achievement-awards";
import { MoneyLeaderboard } from "@/components/money-leaderboard";

export const Route = createFileRoute("/")({
  loader: () => Promise.all([getLeague(), getAchievementData()]),
  component: Home,
});

function Home() {
  const [data, achievementData] = Route.useLoaderData();
  const awardSummary = buildAwardSummary(achievementData);
  const navigate = useNavigate();
  const gw = data.events.find((event) => event.id === getLiveGameweekId(data.events));
  const serie = currentSerie(gw?.id ?? 1);
  const leader = data.standings[0];
  const liveMatches = data.matches
    .filter((match) => match.event === gw?.id)
    .sort((a, b) => a.id - b.id);
  const isLive = gw !== undefined && data.live?.event === gw.id;

  return (
    <Shell updated={data.updatedAt}>
      <section className="grid gap-4 lg:grid-cols-[1.4fr_0.8fr]">
        <div className="rounded-card border border-line bg-surface p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <img
              src="/logo.png"
              alt="Manchester United Supporters Club in Vietnam — Fantasy Premier League"
              className="size-24 shrink-0 rounded-full sm:size-32"
            />
            <div>
              <p className="text-xs font-semibold tracking-[0.18em] text-gold">
                2026/27 · HEAD-TO-HEAD · 20 ĐỘI
              </p>
              <h1 className="mt-2 font-display text-4xl leading-none text-ink sm:text-6xl">
                MUSVN
                <span className="block text-primary">PREMIER LEAGUE</span>
              </h1>
            </div>
          </div>
          <p className="mt-4 max-w-xl text-muted">
            Điểm H2H, kết quả từng vòng, đua Serie và đội hình — lấy trực tiếp từ FPL, không cần đăng nhập.
          </p>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat k="Dẫn đầu" v={leader?.entry_name ?? "—"} />
            <Stat k="Điểm H2H" v={String(leader?.total ?? "—")} />
            <Stat k="Vòng hiện tại" v={gw ? `GW${gw.id}` : "—"} />
            <Stat k="Serie" v={`S${serie.id}`} />
          </div>
        </div>
        <div className="flex min-h-full flex-col rounded-card border border-line bg-surface p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">
              <Star className="size-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold tracking-[0.18em] text-primary">TEAM DASHBOARD</p>
              <h2 className="mt-0.5 font-display text-2xl">Mở trang đội</h2>
            </div>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Chọn đội để xem đội hình, lịch thi đấu và phong độ H2H.
          </p>
          <label className="mt-5 block text-xs font-semibold text-ink" htmlFor="team">
            Chọn đội trong giải
          </label>
          <select
            id="team"
            className="mt-2 min-h-12 w-full rounded-xl border border-line bg-bg px-4 py-3 text-sm font-medium text-ink outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) {
                navigate({ to: "/team/$entryId", params: { entryId: e.target.value } });
              }
            }}
          >
            <option value="" disabled>
              Chọn team…
            </option>
            {data.standings.map((s) => (
              <option key={s.entry} value={String(s.entry)}>
                {s.rank}. {s.entry_name} — {s.player_name}
              </option>
            ))}
          </select>
          <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-5">
            <div>
              <p className="text-[10px] font-bold tracking-[0.14em] text-muted">MUSVN PREMIER LEAGUE</p>
              <p className="mt-1 flex items-center gap-2 text-xs text-ink">
                <span className="size-2 rounded-full bg-primary" />
                {data.standings.length} đội tham gia
              </p>
            </div>
            <span className="rounded-xl bg-bg px-3 py-2 text-xs font-bold text-primary">
              {gw ? `GW${gw.id}` : "2026/27"}
            </span>
          </div>
        </div>
      </section>

      <section className="mt-6 grid gap-4 xl:grid-cols-2">
        <div className="overflow-hidden rounded-card border border-line bg-surface xl:flex xl:flex-col">
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="grid size-10 place-items-center rounded-xl bg-bg text-gold">
                <Trophy className="size-5" />
              </div>
              <div>
                <h2 className="font-display text-2xl">Bảng xếp hạng</h2>
                <p className="text-xs text-muted">Top 5 · {data.leagueName}</p>
              </div>
            </div>
            <Link to="/standings" className="whitespace-nowrap text-xs font-semibold text-primary hover:underline">
              Xem tất cả ↗
            </Link>
          </div>
          <ol className="divide-y divide-line xl:flex xl:flex-1 xl:flex-col">
            {data.standings.slice(0, 5).map((standing) => (
              <li key={standing.entry} className="xl:flex-1">
                <Link
                  to="/team/$entryId"
                  params={{ entryId: String(standing.entry) }}
                  className="grid grid-cols-[2rem_1fr_auto] items-center gap-3 px-5 py-3 transition hover:bg-bg/60 xl:h-full"
                >
                  <span className={`text-center font-display text-xl ${standing.rank === 1 ? "text-gold" : "text-muted"}`}>
                    {standing.rank}
                  </span>
                  <span className="min-w-0">
                    <strong className="block truncate text-sm">{standing.entry_name}</strong>
                    <span className="block truncate text-xs text-muted">{standing.player_name} · {standing.matches_won}-{standing.matches_drawn}-{standing.matches_lost}</span>
                  </span>
                  <span className="text-right">
                    <strong className="block text-lg text-primary">{standing.total}</strong>
                    <span className="text-[10px] uppercase tracking-wide text-muted">điểm H2H</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </div>

        <div className="overflow-hidden rounded-card border border-line bg-surface">
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="grid size-10 place-items-center rounded-xl bg-bg text-primary">
                <Swords className="size-5" />
              </div>
              <div>
                <h2 className="font-display text-2xl">Live H2H</h2>
                <p className="text-xs text-muted">
                  {gw ? `${gw.name} · ${isLive ? "đang diễn ra" : "vòng tiếp theo"}` : "Chưa có vòng đấu"}
                </p>
              </div>
            </div>
            <Link to="/live" className="whitespace-nowrap text-xs font-semibold text-primary hover:underline">
              Xem chi tiết ↗
            </Link>
          </div>
          {liveMatches.length > 0 ? (
            <ul className="divide-y divide-line">
              {liveMatches.map((match) => (
                <li key={match.id} className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 px-5 py-2.5 text-sm">
                  <Link to="/team/$entryId" params={{ entryId: String(match.entry_1_entry) }} className="truncate text-right font-semibold hover:text-primary">
                    {match.entry_1_name}
                  </Link>
                  <strong className="whitespace-nowrap font-display text-lg">
                    <span className={match.entry_1_points > match.entry_2_points ? "text-primary" : ""}>{match.entry_1_points}</span>
                    <span className="px-1.5 text-muted">–</span>
                    <span className={match.entry_2_points > match.entry_1_points ? "text-primary" : ""}>{match.entry_2_points}</span>
                  </strong>
                  <Link to="/team/$entryId" params={{ entryId: String(match.entry_2_entry) }} className="truncate font-semibold hover:text-primary">
                    {match.entry_2_name}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-8 text-center text-sm text-muted">Chưa có cặp đấu cho vòng này.</p>
          )}
        </div>
      </section>

      <section className="mt-4 rounded-card border border-line bg-surface p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold tracking-[0.16em] text-primary">GIẢI THƯỞNG MÙA</p>
            <h2 className="mt-1 font-display text-2xl">Bảng thành tích</h2>
            <p className="mt-1 text-xs text-muted">20 đội · giải mùa và CocoChip tạm tính theo thành tích hiện tại.</p>
          </div>
          <Link to="/achievements" className="rounded-xl border border-line px-3 py-2 text-sm font-semibold text-primary transition hover:bg-bg">Xem chi tiết <span aria-hidden="true">→</span></Link>
        </div>
        <MoneyLeaderboard rows={awardSummary.leaderboard} />
      </section>

      <section className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card to="/live" icon={<Swords className="size-5" />} title="Live H2H" body="Tỉ số từng cặp theo gameweek." />
        <Card to="/gw-summary" icon={<BarChart3 className="size-5" />} title="Tổng kết GW" body="Top cầu thủ, điểm cao nhất và chỉ số phụ." />
        <Card to="/fpl-tools" icon={<ArrowLeftRight className="size-5" />} title="FPL Tools" body="Giá cầu thủ, độ khó lịch và chuyển nhượng." />
        <Card to="/series" icon={<Trophy className="size-5" />} title="Serie" body="Mỗi 4 vòng một Serie. Serie 10 là vòng 37–38." />
        <Card to="/rules" icon={<ScrollText className="size-5" />} title="Điều lệ" body="Cách tính điểm, chỉ số phụ và kỷ luật." />
        <Card to="/standings" icon={<Star className="size-5" />} title="Bảng tổng" body="Thắng, hòa, thua và điểm FPL cả mùa." />
        <Card to="/achievements" icon={<Award className="size-5" />} title="Bảng thành tích" body="Cơ cấu giải thưởng theo vòng, Serie, mùa và CocoChip." />
      </section>

    </Shell>
  );
}

function Stat({ k, v }: { k: string; v: string }) {
  return (
    <div className="rounded-2xl bg-bg px-3 py-3">
      <div className="text-[11px] uppercase tracking-wide text-muted">{k}</div>
      <div className="mt-1 truncate text-sm font-semibold">{v}</div>
    </div>
  );
}

function Card({
  to,
  icon,
  title,
  body,
}: {
  to: "/live" | "/gw-summary" | "/fpl-tools" | "/series" | "/rules" | "/standings" | "/achievements";
  icon: ReactNode;
  title: string;
  body: string;
}) {
  return (
    <Link to={to} className="rounded-card border border-line bg-surface p-4">
      <div className="grid size-10 place-items-center rounded-xl bg-bg text-primary">{icon}</div>
      <div className="mt-3 font-semibold">{title}</div>
      <p className="mt-1 text-sm text-muted">{body}</p>
    </Link>
  );
}
