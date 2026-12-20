import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Trophy, Swords, ScrollText, Star, BarChart3, ArrowLeftRight } from "lucide-react";
import { getLeague } from "@/lib/fpl";
import { Shell } from "@/components/shell";
import { currentSerie } from "@/lib/series";

export const Route = createFileRoute("/")({
  loader: () => getLeague(),
  component: Home,
});

function Home() {
  const data = Route.useLoaderData();
  const navigate = useNavigate();
  const gw =
    data.events.find((e) => e.is_current) ??
    [...data.events].reverse().find((e) => e.finished);
  const serie = currentSerie(gw?.id ?? 1);
  const leader = data.standings[0];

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
        <div className="rounded-card border border-line bg-surface p-6">
          <h2 className="font-display text-2xl">Xem đội của bạn</h2>
          <p className="mt-1 text-sm text-muted">Chọn team trong giải để mở dashboard.</p>
          <label className="mt-4 block text-xs font-medium text-muted" htmlFor="team">
            Team
          </label>
          <select
            id="team"
            className="mt-1 w-full rounded-xl border border-line bg-bg px-3 py-3 text-sm"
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
          <Link
            to="/standings"
            className="mt-4 flex h-12 items-center justify-center rounded-xl bg-primary text-sm font-semibold text-primary-fg"
          >
            Xem bảng xếp hạng
          </Link>
        </div>
      </section>

      <section className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card to="/live" icon={<Swords className="size-5" />} title="Live H2H" body="Tỉ số từng cặp theo gameweek." />
        <Card to="/gw-summary" icon={<BarChart3 className="size-5" />} title="Tổng kết GW" body="Top cầu thủ, điểm cao nhất và chỉ số phụ." />
        <Card to="/fpl-tools" icon={<ArrowLeftRight className="size-5" />} title="FPL Tools" body="Giá cầu thủ, độ khó lịch và chuyển nhượng." />
        <Card to="/series" icon={<Trophy className="size-5" />} title="Serie" body="Mỗi 4 vòng một Serie. Serie 10 là vòng 37–38." />
        <Card to="/rules" icon={<ScrollText className="size-5" />} title="Điều lệ" body="Cách tính điểm, chỉ số phụ và kỷ luật." />
        <Card to="/standings" icon={<Star className="size-5" />} title="Bảng tổng" body="Thắng, hòa, thua và điểm FPL cả mùa." />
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
  to: "/live" | "/gw-summary" | "/fpl-tools" | "/series" | "/rules" | "/standings";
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
