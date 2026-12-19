import { t as Shell } from "./shell-m7CwK-D6.mjs";
import { m as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
// node_modules/.nitro/vite/services/ssr/assets/rules-CxzXIED5.js
var import_jsx_runtime = require_jsx_runtime();
function Rules() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Shell, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-xs font-semibold tracking-[0.16em] text-primary",
			children: "ĐIỀU LỆ GIẢI ĐẤU"
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
			className: "font-display text-4xl",
			children: "MUSVN Premier League 2026/27"
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-2 text-sm text-muted",
			children: "Head-to-Head · League #216235 · 20 đội"
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mt-5 grid gap-3 sm:grid-cols-3",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
					n: "10",
					l: "Serie trong mùa"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
					n: "4",
					l: "Vòng mỗi Serie (1–9)"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
					n: "3·1·0",
					l: "Thắng · Hòa · Thua"
				})
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
			className: "mt-6 space-y-6 rounded-card border border-line bg-surface p-6",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "font-display text-2xl",
					children: "1. Cách tính điểm"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
					className: "mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-ink",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Thi đấu và xếp hạng theo lịch H2H trên FPL." }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Mỗi Serie gồm 4 vòng liên tiếp (Serie 1: V1–V4, Serie 2: V5–V8…). 9 Serie đầu trao nhất và nhì. Serie 10 (V37–V38) chỉ giải nhất." }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Hòa điểm trong tuần / Serie: xét lần lượt tổng điểm FPL (bàn thắng tương đương điểm), điểm captain, số transfer, điểm bench, ít thẻ, rồi bốc thăm." }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Cả hai dùng Wildcard trong cùng vòng: chỉ số transfer được coi là hòa." }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Một bên Wildcard, bên kia transfer thường: bên dùng Wildcard thua chỉ số phụ transfer." }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Giải năm hòa điểm: điểm tổng, hiệu số, đối đầu, tổng FT, tổng điểm captain, bốc thăm." })
					]
				})] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "font-display text-2xl",
					children: "2. Kỷ luật"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
					className: "mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Không chỉnh đội hình 5 vòng liên tiếp (không đổi captain/vice, không đổi bench): trừ 3 điểm H2H." }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "6 vòng: trừ 6 điểm. Từ 7 vòng: loại khỏi giải. Đối thủ của đội bị loại đá với điểm trung bình 19 HLV còn lại." }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Mua bán −12 trong một trận: −3 điểm H2H. −16: −6 điểm và xử thua 3–0. −20: −9 điểm và xử thua 3–0." }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Không tôn trọng quyết định BTC: loại và cấm mùa sau. Khiếu nại gửi BTC. Quyết định cuối cùng thuộc BTC." })
					]
				})] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "font-display text-2xl",
					children: "3. Ghi chú trên web"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-3 text-sm leading-relaxed text-muted",
					children: "Bảng điểm, kết quả H2H và Serie được tính từ dữ liệu công khai của Fantasy Premier League (thắng 3, hòa 1). Phạt kỷ luật và tiền thưởng do BTC ghi nhận riêng — site không tự trừ điểm phạt nếu FPL chưa phản ánh."
				})] })
			]
		})
	] });
}
function Pill({ n, l }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-card border border-line bg-surface px-4 py-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "font-display text-3xl text-primary",
			children: n
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "text-sm text-muted",
			children: l
		})]
	});
}
export { Rules as component };
