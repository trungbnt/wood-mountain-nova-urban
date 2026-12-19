import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { getLeague } from "@/lib/fpl";
import { Shell } from "@/components/shell";

export const Route = createFileRoute("/live")({
  loader: () => getLeague(),
  component: Live,
});

function Live() {
  const data = Route.useLoaderData();
  const router = useRouter();
  const played = [...new Set(data.matches.map((m) => m.event))].sort((a, b) => a - b);
  const current = data.events.find((e) => e.is_current)?.id ?? played.at(-1) ?? 1;
  const [gw, setGw] = useState(current);
  const liveOn = data.live?.event === gw;
  const rows = data.matches.filter((m) => m.event === gw);

  useEffect(() => {
    if (!data.live) return;
    const timer = setInterval(() => {
      router.invalidate();
    }, 30_000);
    return () => clearInterval(timer);
  }, [data.live, router]);

  return (
    <Shell updated={data.updatedAt}>
      <p className="text-xs font-semibold tracking-[0.16em] text-primary">LIVE H2H</p>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-display text-4xl">Vòng đấu</h1>
        {data.live ? (
          <span className="rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-fg">
            Tự động · FPL live mỗi 30 giây
          </span>
        ) : (
          <span className="text-xs text-muted">Điểm chính thức từ API FPL</span>
        )}
      </div>
      <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
        {played.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setGw(id)}
            className={`h-10 shrink-0 rounded-full px-4 text-sm font-medium ${
              gw === id ? "bg-primary text-primary-fg" : "border border-line bg-surface"
            }`}
          >
            GW{id}
          </button>
        ))}
      </div>
      {liveOn ? (
        <p className="mt-2 text-sm text-muted">
          Điểm tạm tính từ đội hình × live points (có auto-sub đơn giản khi trận đã kết thúc mà cầu thủ không ra sân). Chip captain đã nhân hệ số.
        </p>
      ) : null}
      <ul className="mt-4 grid gap-3">
        {rows.map((m) => {
          const p1 = liveOn ? (data.live?.byEntry[m.entry_1_entry] ?? m.entry_1_points) : m.entry_1_points;
          const p2 = liveOn ? (data.live?.byEntry[m.entry_2_entry] ?? m.entry_2_points) : m.entry_2_points;
          const homeWin = p1 > p2;
          const awayWin = p2 > p1;
          return (
            <li
              key={m.id}
              className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-card border border-line bg-surface px-4 py-4"
            >
              <div className={homeWin ? "font-semibold" : "text-muted"}>
                <div>{m.entry_1_name}</div>
                <div className="text-xs">{m.entry_1_player_name}</div>
              </div>
              <div className="rounded-xl bg-bg px-3 py-2 text-center font-display text-2xl tabular-nums">
                {p1}
                <span className="mx-1 text-muted">–</span>
                {p2}
              </div>
              <div className={`text-right ${awayWin ? "font-semibold" : "text-muted"}`}>
                <div>{m.entry_2_name}</div>
                <div className="text-xs">{m.entry_2_player_name}</div>
              </div>
            </li>
          );
        })}
        {rows.length === 0 ? <li className="text-sm text-muted">Chưa có cặp đấu cho vòng này.</li> : null}
      </ul>
    </Shell>
  );
}