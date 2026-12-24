import { createFileRoute } from "@tanstack/react-router";
import { getVietnamPriceSnapshotDate } from "@/lib/fpl-price-refresh";
import { saveDailyPriceSnapshot } from "@/lib/fpl-price-snapshots.server";

export const Route = createFileRoute("/api/cron/fpl-price-snapshot")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const secret = process.env.CRON_SECRET;
        if (!secret) {
          return new Response("CRON_SECRET is not configured", { status: 500 });
        }
        if (request.headers.get("authorization") !== `Bearer ${secret}`) {
          return new Response("Unauthorized", { status: 401 });
        }

        const response = await fetch("https://fantasy.premierleague.com/api/bootstrap-static/", {
          cache: "no-store",
          headers: { "User-Agent": "musvn-fpl-dashboard/1.0" },
        });
        if (!response.ok) {
          throw new Error(`FPL ${response.status} bootstrap-static`);
        }
        const bootstrap = (await response.json()) as {
          elements: { id: number; now_cost: number }[];
        };
        // The cron represents today's 07:00 Vietnam snapshot. The refresh-window
        // helper intentionally returns yesterday before 07:00, so it must not
        // be used to label this scheduled write.
        const snapshotDate = getVietnamPriceSnapshotDate();
        await saveDailyPriceSnapshot(snapshotDate, bootstrap.elements);

        return Response.json({
          snapshotDate,
          players: bootstrap.elements.length,
        });
      },
    },
  },
});
