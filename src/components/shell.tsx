import { Link, useRouterState } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { useState, type ReactNode } from "react";

const links = [
  { to: "/", label: "Trang chủ" },
  { to: "/live", label: "Đối đầu trực tiếp" },
  { to: "/gw-summary", label: "Tổng kết GW" },
  { to: "/fpl-tools", label: "Công cụ FPL" },
  { to: "/series", label: "Serie" },
  { to: "/standings", label: "Bảng xếp hạng" },
  { to: "/achievements", label: "Bảng thành tích" },
  { to: "/rules", label: "Điều lệ" },
] as const;

export function Shell({
  updated,
  children,
}: {
  updated?: string;
  children: ReactNode;
}) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);
  const stamp = updated
    ? new Date(updated).toLocaleString("vi-VN", {
        timeZone: "Asia/Ho_Chi_Minh",
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <Link to="/" className="flex items-center gap-2">
            <img src="/logo.png" alt="MUSVN Fantasy Premier League" className="size-11 rounded-full" />
            <span className="leading-tight">
              <span className="block text-sm font-semibold tracking-wide">MUSVN</span>
              <span className="block text-xs text-muted">Premier League</span>
            </span>
          </Link>
          <nav className="ml-4 hidden items-center gap-1 md:flex">
            {links.map((l) => {
              const active = path === l.to;
              return (
                <Link
                  key={l.to}
                  to={l.to}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-full px-3 py-2 text-sm ${
                    active ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface hover:text-ink"
                  }`}
                >
                  {l.label}
                </Link>
              );
            })}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            {stamp ? <span className="hidden text-xs text-muted sm:inline">Dữ liệu lúc {stamp}</span> : null}
            <button
              type="button"
              className="grid size-11 place-items-center rounded-xl border border-line bg-surface md:hidden"
              aria-label="Menu"
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>
        {open ? (
          <nav className="flex flex-col gap-1 border-t border-line px-4 py-3 md:hidden">
            {links.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                onClick={() => setOpen(false)}
                aria-current={path === l.to ? "page" : undefined}
                className={`rounded-xl px-3 py-3 text-sm font-medium transition ${
                  path === l.to
                    ? "bg-primary text-primary-fg"
                    : "text-muted hover:bg-surface hover:text-ink"
                }`}
              >
                {l.label}
              </Link>
            ))}
          </nav>
        ) : null}
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}
