import { r as __toESM } from "../_runtime.mjs";
import { h as require_react, m as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
import { t as Shell } from "./shell-m7CwK-D6.mjs";
import { a as Route$4 } from "./router-J8GSkHIn.mjs";
// node_modules/.nitro/vite/services/ssr/assets/live-oBCd1UIY.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function Live() {
	const data = Route$4.useLoaderData();
	const played = [...new Set(data.matches.map((m) => m.event))].sort((a, b) => a - b);
	const current = data.events.find((e) => e.is_current)?.id ?? played.at(-1) ?? 1;
	const [gw, setGw] = (0, import_react.useState)(current);
	const rows = data.matches.filter((m) => m.event === gw);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Shell, {
		updated: data.updatedAt,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs font-semibold tracking-[0.16em] text-primary",
				children: "LIVE H2H"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "font-display text-4xl",
				children: "Vòng đấu"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-4 flex gap-2 overflow-x-auto pb-2",
				children: played.map((id) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => setGw(id),
					className: `h-10 shrink-0 rounded-full px-4 text-sm font-medium ${gw === id ? "bg-ink text-surface" : "border border-line bg-surface"}`,
					children: ["GW", id]
				}, id))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
				className: "mt-4 grid gap-3",
				children: [rows.map((m) => {
					const homeWin = m.entry_1_points > m.entry_2_points;
					const awayWin = m.entry_2_points > m.entry_1_points;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-card border border-line bg-surface px-4 py-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: homeWin ? "font-semibold" : "text-muted",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: m.entry_1_name }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-xs",
									children: m.entry_1_player_name
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl bg-bg px-3 py-2 text-center font-display text-2xl tabular-nums",
								children: [
									m.entry_1_points,
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "mx-1 text-muted",
										children: "–"
									}),
									m.entry_2_points
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: `text-right ${awayWin ? "font-semibold" : "text-muted"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: m.entry_2_name }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-xs",
									children: m.entry_2_player_name
								})]
							})
						]
					}, m.id);
				}), rows.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
					className: "text-sm text-muted",
					children: "Chưa có cặp đấu cho vòng này."
				}) : null]
			})
		]
	});
}
export { Live as component };
