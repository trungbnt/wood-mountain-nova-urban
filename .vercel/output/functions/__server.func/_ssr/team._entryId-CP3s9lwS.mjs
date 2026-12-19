import { d as Link, m as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
import { t as Shell } from "./shell-m7CwK-D6.mjs";
// node_modules/.nitro/vite/services/ssr/assets/team._entryId-CP3s9lwS.js
var import_jsx_runtime = require_jsx_runtime();
var SplitErrorComponent = ({ error }) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Shell, { children: [
	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
		className: "font-display text-3xl",
		children: "Không mở được đội"
	}),
	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "mt-2 text-sm text-muted",
		children: error instanceof Error ? error.message : "Lỗi không xác định"
	}),
	/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
		to: "/",
		className: "mt-4 inline-flex h-11 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-fg",
		children: "Về trang chủ"
	})
] });
export { SplitErrorComponent as errorComponent };
