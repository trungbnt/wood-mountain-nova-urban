import { d as Link, f as useNavigate, m as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
import { a as Star, i as Swords, n as Trophy, o as ScrollText } from "../_libs/lucide-react.mjs";
import { t as Shell } from "./shell-m7CwK-D6.mjs";
import { t as currentSerie } from "./series-DYEKTMR4.mjs";
import { o as Route$5 } from "./router-J8GSkHIn.mjs";
// node_modules/.nitro/vite/services/ssr/assets/routes-DfmTClAf.js
var import_jsx_runtime = require_jsx_runtime();
function Home() {
	const data = Route$5.useLoaderData();
	const navigate = useNavigate();
	const gw = data.events.find((e) => e.is_current) ?? [...data.events].reverse().find((e) => e.finished);
	const serie = currentSerie(gw?.id ?? 1);
	const leader = data.standings[0];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Shell, {
		updated: data.updatedAt,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
			className: "grid gap-4 lg:grid-cols-[1.4fr_0.8fr]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-card border border-line bg-surface p-6 sm:p-8",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs font-semibold tracking-[0.18em] text-primary",
						children: "2026/27 · HEAD-TO-HEAD · 20 ĐỘI"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
						className: "mt-3 font-display text-4xl leading-none text-ink sm:text-6xl",
						children: ["MUSVN", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "block text-primary",
							children: "PREMIER LEAGUE"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-4 max-w-xl text-muted",
						children: "Điểm H2H, kết quả từng vòng, đua Serie và đội hình — lấy trực tiếp từ FPL, không cần đăng nhập."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
								k: "Dẫn đầu",
								v: leader?.entry_name ?? "—"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
								k: "Điểm H2H",
								v: String(leader?.total ?? "—")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
								k: "Vòng hiện tại",
								v: gw ? `GW${gw.id}` : "—"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
								k: "Serie",
								v: `S${serie.id}`
							})
						]
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-card border border-line bg-surface p-6",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-2xl",
						children: "Xem đội của bạn"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-sm text-muted",
						children: "Chọn team trong giải để mở dashboard."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "mt-4 block text-xs font-medium text-muted",
						htmlFor: "team",
						children: "Team"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						id: "team",
						className: "mt-1 w-full rounded-xl border border-line bg-bg px-3 py-3 text-sm",
						defaultValue: "",
						onChange: (e) => {
							if (e.target.value) navigate({
								to: "/team/$entryId",
								params: { entryId: e.target.value }
							});
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "",
							disabled: true,
							children: "Chọn team…"
						}), data.standings.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
							value: String(s.entry),
							children: [
								s.rank,
								". ",
								s.entry_name,
								" — ",
								s.player_name
							]
						}, s.entry))]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/standings",
						className: "mt-4 flex h-12 items-center justify-center rounded-xl bg-primary text-sm font-semibold text-primary-fg",
						children: "Xem bảng xếp hạng"
					})
				]
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
			className: "mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					to: "/live",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Swords, { className: "size-5" }),
					title: "Live H2H",
					body: "Tỉ số từng cặp theo gameweek."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					to: "/series",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "size-5" }),
					title: "Serie",
					body: "Mỗi 4 vòng một Serie. Serie 10 là vòng 37–38."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					to: "/rules",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScrollText, { className: "size-5" }),
					title: "Điều lệ",
					body: "Cách tính điểm, chỉ số phụ và kỷ luật."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					to: "/standings",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Star, { className: "size-5" }),
					title: "Bảng tổng",
					body: "Thắng, hòa, thua và điểm FPL cả mùa."
				})
			]
		})]
	});
}
function Stat({ k, v }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-2xl bg-bg px-3 py-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "text-[11px] uppercase tracking-wide text-muted",
			children: k
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "mt-1 truncate text-sm font-semibold",
			children: v
		})]
	});
}
function Card({ to, icon, title, body }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
		to,
		className: "rounded-card border border-line bg-surface p-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid size-10 place-items-center rounded-xl bg-bg text-primary",
				children: icon
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-3 font-semibold",
				children: title
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-sm text-muted",
				children: body
			})
		]
	});
}
export { Home as component };
