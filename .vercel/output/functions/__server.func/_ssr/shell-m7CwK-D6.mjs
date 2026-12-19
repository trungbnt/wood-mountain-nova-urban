import { r as __toESM } from "../_runtime.mjs";
import { d as Link, h as require_react, i as useRouterState, m as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
import { s as Menu, t as X } from "../_libs/lucide-react.mjs";
// node_modules/.nitro/vite/services/ssr/assets/shell-m7CwK-D6.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var links = [
	{
		to: "/",
		label: "Trang chủ"
	},
	{
		to: "/live",
		label: "Live H2H"
	},
	{
		to: "/series",
		label: "Serie"
	},
	{
		to: "/standings",
		label: "Bảng xếp hạng"
	},
	{
		to: "/rules",
		label: "Điều lệ"
	}
];
function Shell({ updated, children }) {
	const path = useRouterState({ select: (s) => s.location.pathname });
	const [open, setOpen] = (0, import_react.useState)(false);
	const stamp = updated ? new Date(updated).toLocaleString("vi-VN", {
		day: "2-digit",
		month: "short",
		hour: "2-digit",
		minute: "2-digit"
	}) : null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-screen",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
			className: "sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mx-auto flex max-w-6xl items-center gap-3 px-4 py-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: "/",
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "grid size-9 place-items-center rounded-xl bg-primary text-sm font-bold text-primary-fg",
							children: "M"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "leading-tight",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "block text-sm font-semibold tracking-wide",
								children: "MUSVN"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "block text-xs text-muted",
								children: "Premier League"
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
						className: "ml-4 hidden items-center gap-1 md:flex",
						children: links.map((l) => {
							const active = path === l.to;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: l.to,
								className: `rounded-full px-3 py-2 text-sm ${active ? "bg-ink text-surface" : "text-muted hover:bg-surface hover:text-ink"}`,
								children: l.label
							}, l.to);
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "ml-auto flex items-center gap-3",
						children: [stamp ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "hidden text-xs text-muted sm:inline",
							children: ["Cập nhật ", stamp]
						}) : null, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "grid size-11 place-items-center rounded-xl border border-line bg-surface md:hidden",
							"aria-label": "Menu",
							onClick: () => setOpen((v) => !v),
							children: open ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Menu, { className: "size-5" })
						})]
					})
				]
			}), open ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
				className: "flex flex-col gap-1 border-t border-line px-4 py-3 md:hidden",
				children: links.map((l) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: l.to,
					onClick: () => setOpen(false),
					className: "rounded-xl px-3 py-3 text-sm font-medium hover:bg-surface",
					children: l.label
				}, l.to))
			}) : null]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
			className: "mx-auto max-w-6xl px-4 py-6",
			children
		})]
	});
}
export { Shell as t };
