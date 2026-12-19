import { t as Shell } from "./shell-m7CwK-D6.mjs";
import { n as Route } from "./router-J8GSkHIn.mjs";
import { m as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
// node_modules/.nitro/vite/services/ssr/assets/team._entryId-CQnWSj5X.js
var import_jsx_runtime = require_jsx_runtime();
var POS = [
	"",
	"Thủ môn",
	"Hậu vệ",
	"Tiền vệ",
	"Tiền đạo"
];
function TeamPage() {
	const { league, team } = Route.useLoaderData();
	const row = league.standings.find((s) => s.entry === team.entry.id);
	const recent = [...team.history].slice(-6).reverse();
	const xi = team.picks.filter((p) => p.position <= 11);
	const bench = team.picks.filter((p) => p.position > 11);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Shell, {
		updated: league.updatedAt,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs font-semibold tracking-[0.16em] text-primary",
				children: "DASHBOARD"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "font-display text-4xl",
				children: team.entry.name
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "text-sm text-muted",
				children: [
					team.entry.player_first_name,
					" ",
					team.entry.player_last_name,
					row ? ` · hạng H2H #${row.rank}` : ""
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Box, {
						k: "Điểm mùa",
						v: String(team.entry.summary_overall_points)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Box, {
						k: "Rank thế giới",
						v: team.entry.summary_overall_rank.toLocaleString("vi-VN")
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Box, {
						k: `GW${team.gw}`,
						v: String(team.entry.summary_event_points)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Box, {
						k: "H2H",
						v: row ? `${row.total} pts` : "—"
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "mt-6",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
						className: "font-display text-2xl",
						children: ["Đội hình GW", team.gw]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
						className: "mt-3 grid gap-2 sm:grid-cols-2",
						children: xi.map((p) => {
							const el = team.players[p.element];
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
								className: "flex items-center justify-between rounded-2xl border border-line bg-surface px-4 py-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "font-semibold",
									children: [el?.web_name ?? `#${p.element}`, p.is_captain ? " (C)" : p.is_vice_captain ? " (V)" : ""]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-xs text-muted",
									children: POS[el?.element_type ?? 0]
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-xs text-muted",
									children: ["x", p.multiplier]
								})]
							}, p.element);
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-3 text-xs uppercase tracking-wide text-muted",
						children: "Dự bị"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-sm",
						children: bench.map((p) => team.players[p.element]?.web_name ?? String(p.element)).join(" · ")
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "mt-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "font-display text-2xl",
					children: "6 vòng gần nhất"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-3 overflow-x-auto rounded-card border border-line bg-surface",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
						className: "w-full min-w-[520px] text-left text-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
							className: "text-xs uppercase text-muted",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
								className: "border-b border-line",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-4 py-3",
										children: "GW"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3 py-3 text-right",
										children: "Điểm"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3 py-3 text-right",
										children: "Bench"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3 py-3 text-right",
										children: "Hits"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-4 py-3 text-right",
										children: "Tổng"
									})
								]
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: recent.map((h) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
							className: "border-b border-line last:border-0",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
									className: "px-4 py-3",
									children: ["GW", h.event]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-3 py-3 text-right font-semibold",
									children: h.points
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-3 py-3 text-right",
									children: h.points_on_bench
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-3 py-3 text-right",
									children: h.event_transfers_cost ? `-${h.event_transfers_cost}` : "0"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-4 py-3 text-right",
									children: h.total_points
								})
							]
						}, h.event)) })]
					})
				})]
			})
		]
	});
}
function Box({ k, v }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-2xl border border-line bg-surface px-4 py-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "text-xs uppercase tracking-wide text-muted",
			children: k
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "mt-1 font-display text-2xl",
			children: v
		})]
	});
}
export { TeamPage as component };
