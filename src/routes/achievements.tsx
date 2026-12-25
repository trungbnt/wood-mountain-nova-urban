import { createFileRoute, Link } from "@tanstack/react-router";
import { Award, CalendarDays, Gift, Medal, Trophy } from "lucide-react";
import { Shell } from "@/components/shell";
import { MoneyLeaderboard } from "@/components/money-leaderboard";
import { buildAwardSummary, awardAmounts } from "@/lib/achievement-awards";
import { getAchievementData } from "@/lib/fpl";

export const Route = createFileRoute("/achievements")({
  loader: () => getAchievementData(),
  component: AchievementsPage,
});

const currency = (value: number) => `${new Intl.NumberFormat("vi-VN").format(value)}đ`;

function AchievementsPage() {
  const data = Route.useLoaderData();
  const summary = buildAwardSummary(data);
  const latestFinished = summary.weeks.at(-1)?.event ?? 0;

  return (
    <Shell>
      <header className="relative overflow-hidden rounded-card border border-line bg-surface p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-10 -top-16 size-56 rounded-full bg-primary/10 blur-3xl" />
        <p className="flex items-center gap-2 text-xs font-bold tracking-[0.18em] text-gold">
          <Award className="size-4" /> MÙA GIẢI 2026/27
        </p>
        <h1 className="mt-2 font-display text-4xl sm:text-5xl">Bảng thành tích</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
          Kết quả giải thưởng đã hoàn tất và bảng xếp hạng tiền thưởng tạm tính từ dữ liệu MUSVN Premier League.
        </p>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <Summary icon={<CalendarDays className="size-5" />} label="Giải nhất vòng" value={`${summary.weeks.length} GW đã chốt`} />
          <Summary icon={<Medal className="size-5" />} label="Giải Serie" value={`${summary.series.length} Serie đã chốt`} />
          <Summary icon={<Trophy className="size-5" />} label="Giải mùa" value="Tạm tính theo BXH H2H" />
        </div>
      </header>

      <section className="mt-5 grid gap-4 lg:grid-cols-2">
        <article className="rounded-card border border-line bg-surface p-5 sm:p-6">
          <SectionTitle icon={<CalendarDays className="size-5" />} title="Giải nhất Gameweek" subtitle={`Mỗi GW: ${currency(awardAmounts.weekly)} · chốt theo điểm FPL từng vòng`} />
          {summary.weeks.length ? (
            <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {summary.weeks.map(({ event, winner, points }) => (
                <div key={event} className="flex items-center justify-between gap-3 rounded-xl bg-bg px-3 py-2.5 text-sm">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="shrink-0 rounded-lg bg-primary/10 px-2 py-1 text-xs font-bold text-primary">GW{event}</span>
                    <TeamLink entry={winner.entry} name={winner.name} />
                  </div>
                  <span className="shrink-0 text-right">
                    <strong>{points}đ</strong>
                    <small className="ml-1 text-muted">FPL</small>
                  </span>
                </div>
              ))}
            </div>
          ) : <Empty>Chưa có vòng đấu nào kết thúc để chốt giải.</Empty>}
          <p className="mt-4 text-xs leading-relaxed text-muted">
            Nếu bằng điểm FPL, ưu tiên đội có thứ hạng H2H mùa hiện tại cao hơn. Tổng GW và tổng tiền có thể thay đổi nếu BTC áp dụng tiêu chí phụ khác.
          </p>
        </article>

        <article className="rounded-card border border-line bg-surface p-5 sm:p-6">
          <SectionTitle icon={<Medal className="size-5" />} title="Giải Serie" subtitle="Xếp theo điểm H2H, sau đó xét tổng điểm FPL trong Serie" />
          {summary.series.length ? (
            <div className="mt-5 space-y-2">
              {summary.series.map((serie) => (
                <div key={serie.serie} className="rounded-xl bg-bg p-3 sm:px-4">
                  <div className="flex items-center justify-between gap-3">
                    <strong className="text-sm">Serie {serie.serie} · GW{serie.from}–{serie.to}</strong>
                    <span className="text-[11px] text-muted">Điểm H2H</span>
                  </div>
                  <div className="mt-2 grid gap-1.5 text-sm sm:grid-cols-2">
                    <Place rank="1" team={serie.first} points={serie.firstPoints} prize={awardAmounts.serieFirst} />
                    <Place rank="2" team={serie.second} points={serie.secondPoints} prize={awardAmounts.serieSecond} />
                  </div>
                </div>
              ))}
            </div>
          ) : <Empty>Chưa có Serie nào kết thúc.</Empty>}
        </article>
      </section>

      <section className="mt-4 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <article className="rounded-card border border-line bg-surface p-5 sm:p-6">
          <SectionTitle icon={<Trophy className="size-5" />} title="Giải mùa · tạm tính" subtitle={`Dựa trên BXH H2H sau GW${latestFinished || "—"}`} />
          <div className="mt-5 grid gap-2 sm:grid-cols-2">
            {summary.season.map(({ team, prize }, index) => (
              <div key={team.entry} className="flex items-center justify-between gap-3 rounded-xl bg-bg px-3 py-2.5">
                <div className="flex min-w-0 items-center gap-3 text-sm font-semibold">
                  <span className={`grid size-8 shrink-0 place-items-center rounded-full text-xs ${index < 3 ? "bg-gold/15 text-gold" : "bg-surface text-muted"}`}>{index + 1}</span>
                  <TeamLink entry={team.entry} name={team.name} />
                </div>
                <span className="shrink-0 text-sm font-bold text-primary">{currency(prize)}</span>
              </div>
            ))}
          </div>
        </article>

        <article className="rounded-card border border-line bg-surface p-5 sm:p-6">
          <SectionTitle icon={<Gift className="size-5" />} title="CocoChip · tạm tính" subtitle="100.000đ mỗi hạng mục · chia đều nếu đồng hạng" />
          {summary.chips.length ? (
            <div className="mt-5 space-y-3">
              {summary.chips.map((award) => (
                <div key={award.key} className="rounded-xl bg-bg p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold">{award.title}</h3>
                      <p className="mt-1 text-xs text-muted">
                        {award.key === "remaining"
                          ? `${award.measure} chip còn lại`
                          : award.key === "benchBoost"
                            ? `${award.measure} điểm tổng Gameweek khi dùng BB`
                          : award.key === "tripleCaptain"
                            ? `${award.measure} điểm TC cộng dồn`
                            : `${award.measure} điểm tổng Gameweek khi dùng BB`}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-primary/10 px-3 py-1 text-sm font-bold text-primary">{currency(award.prizePerTeam)} / đội</span>
                  </div>
                  <ul className="mt-3 space-y-1.5">
                    {award.teams.map((team) => (
                      <li key={team.entry} className="flex items-center justify-between gap-3 rounded-lg border border-line/70 px-3 py-2 text-sm">
                        <div className="min-w-0">
                          <TeamLink entry={team.entry} name={team.name} />
                          {award.key === "tripleCaptain" ? (
                            <p className="mt-0.5 text-[11px] text-muted">
                              TC cao nhất: {team.tripleCaptainBestEvents.length
                                ? team.tripleCaptainBestEvents.map((event) => `GW${event}`).join(", ")
                                : "chưa có dữ liệu vòng"} · {team.tripleCaptainBestPoints}đ
                            </p>
                          ) : null}
                        </div>
                        <span className="shrink-0 text-xs font-semibold text-muted">{currency(award.prizePerTeam)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ) : <Empty>Chưa có lượt chip ghi nhận trong dữ liệu.</Empty>}
        </article>
      </section>

      <section className="mt-4 rounded-card border border-line bg-surface p-5 sm:p-6">
        <div className="mb-4 flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gold/10 text-gold"><Trophy className="size-5" /></span>
          <div>
            <h2 className="font-display text-2xl">20 đội nhận tiền nhiều nhất</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Tổng gồm giải Gameweek/Serie đã chốt và giải mùa/CocoChip tạm tính. Các hạng mục tạm tính có thể thay đổi đến khi mùa giải kết thúc.
            </p>
          </div>
        </div>
        <MoneyLeaderboard rows={summary.leaderboard} />
      </section>

    </Shell>
  );
}

function Place({ rank, team, points, prize }: { rank: string; team: { entry: number; name: string }; points: number; prize: number }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg border border-line/70 px-2.5 py-2">
      <div className="flex min-w-0 items-center gap-2">
        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-surface text-[10px] font-bold text-gold">{rank}</span>
        <TeamLink entry={team.entry} name={team.name} />
      </div>
      <span className="shrink-0 text-right text-xs"><b>{points}</b><small className="ml-1 text-muted">· {currency(prize)}</small></span>
    </div>
  );
}

function TeamLink({ entry, name }: { entry: number; name: string }) {
  return <Link to="/team/$entryId" params={{ entryId: String(entry) }} className="truncate font-semibold hover:text-primary">{name}</Link>;
}

function Summary({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-bg p-4">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">{icon}</span>
      <span className="min-w-0"><span className="block text-xs text-muted">{label}</span><strong className="mt-1 block text-sm">{value}</strong></span>
    </div>
  );
}

function SectionTitle({ icon, title, subtitle }: { icon: React.ReactNode; title: string; subtitle: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">{icon}</span>
      <div><h2 className="font-display text-2xl">{title}</h2><p className="mt-0.5 text-xs text-muted">{subtitle}</p></div>
    </div>
  );
}

function Empty({ children }: { children: string }) {
  return <p className="mt-5 rounded-xl border border-dashed border-line px-4 py-6 text-center text-sm text-muted">{children}</p>;
}
