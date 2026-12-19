import { createFileRoute } from "@tanstack/react-router";
import { Shell } from "@/components/shell";

export const Route = createFileRoute("/rules")({
  component: Rules,
});

function Rules() {
  return (
    <Shell>
      <p className="text-xs font-semibold tracking-[0.16em] text-primary">ĐIỀU LỆ GIẢI ĐẤU</p>
      <h1 className="font-display text-4xl">MUSVN Premier League 2026/27</h1>
      <p className="mt-2 text-sm text-muted">Head-to-Head · League #216235 · 20 đội</p>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <Pill n="10" l="Serie trong mùa" />
        <Pill n="4" l="Vòng mỗi Serie (1–9)" />
        <Pill n="3·1·0" l="Thắng · Hòa · Thua" />
      </div>

      <article className="mt-6 space-y-6 rounded-card border border-line bg-surface p-6">
        <section>
          <h2 className="font-display text-2xl">1. Cách tính điểm</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-ink">
            <li>Thi đấu và xếp hạng theo lịch H2H trên FPL.</li>
            <li>Mỗi Serie gồm 4 vòng liên tiếp (Serie 1: V1–V4, Serie 2: V5–V8…). 9 Serie đầu trao nhất và nhì. Serie 10 (V37–V38) chỉ giải nhất.</li>
            <li>
              Hòa điểm trong tuần / Serie: xét lần lượt tổng điểm FPL (bàn thắng tương đương điểm), điểm captain, số transfer, điểm bench, ít thẻ, rồi bốc thăm.
            </li>
            <li>Cả hai dùng Wildcard trong cùng vòng: chỉ số transfer được coi là hòa.</li>
            <li>Một bên Wildcard, bên kia transfer thường: bên dùng Wildcard thua chỉ số phụ transfer.</li>
            <li>Giải năm hòa điểm: điểm tổng, hiệu số, đối đầu, tổng FT, tổng điểm captain, bốc thăm.</li>
          </ul>
        </section>
        <section>
          <h2 className="font-display text-2xl">2. Kỷ luật</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed">
            <li>Không chỉnh đội hình 5 vòng liên tiếp (không đổi captain/vice, không đổi bench): trừ 3 điểm H2H.</li>
            <li>6 vòng: trừ 6 điểm. Từ 7 vòng: loại khỏi giải. Đối thủ của đội bị loại đá với điểm trung bình 19 HLV còn lại.</li>
            <li>Mua bán −12 trong một trận: −3 điểm H2H. −16: −6 điểm và xử thua 3–0. −20: −9 điểm và xử thua 3–0.</li>
            <li>Không tôn trọng quyết định BTC: loại và cấm mùa sau. Khiếu nại gửi BTC. Quyết định cuối cùng thuộc BTC.</li>
          </ul>
        </section>
        <section>
          <h2 className="font-display text-2xl">3. Ghi chú trên web</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Bảng điểm, kết quả H2H và Serie được tính từ dữ liệu công khai của Fantasy Premier League (thắng 3, hòa 1). Phạt kỷ luật và tiền thưởng do BTC ghi nhận riêng — site không tự trừ điểm phạt nếu FPL chưa phản ánh.
          </p>
        </section>
      </article>
    </Shell>
  );
}

function Pill({ n, l }: { n: string; l: string }) {
  return (
    <div className="rounded-card border border-line bg-surface px-4 py-4">
      <div className="font-display text-3xl text-primary">{n}</div>
      <div className="text-sm text-muted">{l}</div>
    </div>
  );
}
