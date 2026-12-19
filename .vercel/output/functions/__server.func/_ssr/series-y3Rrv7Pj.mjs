import { r as __toESM } from "../_runtime.mjs";
import { d as Link, h as require_react, m as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
import { t as Shell } from "./shell-m7CwK-D6.mjs";
import { n as serieRanges, r as serieTable } from "./series-DYEKTMR4.mjs";
import { i as Route$2 } from "./router-J8GSkHIn.mjs";
// node_modules/.nitro/vite/services/ssr/assets/series-y3Rrv7Pj.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function SeriesPage() {
	const data = Route$2.useLoaderData();
	const ranges = serieRanges();
	const gw = data.events.find((e) => e.is_current)?.id ?? 1;
	const initial = ranges.find((r) => gw >= r.from && gw <= r.to)?.id ?? 1;
	const [id, setId] = (0, import_react.useState)(initial);
	const range = ranges.find((r) => r.id === id) ?? ranges[0];
	const rows = (0, import_react.useMemo)(() => serieTable(data.matches, data.standings, range), [data, range]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Shell, {
		updated: data.updatedAt,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs font-semibold tracking-[0.16em] text-primary",
				children: "SERIE & GIẢI"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "font-display text-4xl",
				children: "Đua Serie"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 max-w-2xl text-sm text-muted",
				children: "9 Serie đầu gồm 4 vòng liên tiếp, có giải nhất và nhì. Serie 10 chỉ vòng 37–38, chỉ giải nhất. Xếp hạng trong Serie theo điểm H2H, hòa thì xét tổng điểm FPL trong Serie."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-4 flex gap-2 overflow-x-auto pb-2",
				children: ranges.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => setId(r.id),
					className: `h-10 shrink-0 rounded-full px-4 text-sm ${id === r.id ? "bg-ink text-surface" : "border border-line bg-surface"}`,
					children: ["Serie ", r.id]
				}, r.id))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm font-medium",
				children: range.label
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-3 overflow-x-auto rounded-card border border-line bg-surface",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
					className: "w-full min-w-[640px] text-left text-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
						className: "text-xs uppercase tracking-wide text-muted",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
							className: "border-b border-line",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-4 py-3",
									children: "#"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-4 py-3",
									children: "Team"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-3 text-right",
									children: "Trận"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-3 text-right",
									children: "W"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-3 text-right",
									children: "D"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-3 text-right",
									children: "L"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-3 text-right",
									children: "FPL"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-4 py-3 text-right",
									children: "Pts"
								})
							]
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: rows.map((r, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
						className: "border-b border-line last:border-0",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-4 py-3",
								children: i === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-semibold text-gold",
									children: "1"
								}) : i + 1
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
								className: "px-4 py-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
									to: "/team/$entryId",
									params: { entryId: String(r.entry) },
									className: "font-semibold hover:text-primary",
									children: r.name
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-xs text-muted",
									children: r.manager
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-3 py-3 text-right",
								children: r.played
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-3 py-3 text-right",
								children: r.w
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-3 py-3 text-right",
								children: r.d
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-3 py-3 text-right",
								children: r.l
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-3 py-3 text-right",
								children: r.fpl
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-4 py-3 text-right text-lg font-bold",
								children: r.pts
							})
						]
					}, r.entry)) })]
				})
			})
		]
	});
}
export { SeriesPage as component };
