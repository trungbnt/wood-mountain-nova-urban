import assert from "node:assert/strict";
import test from "node:test";
import { getVietnamPriceRefreshWindow, hasConsecutivePriceSnapshots } from "./fpl-price-refresh.ts";

test("uses the previous refresh cycle before 07:00 Vietnam time", () => {
  const window = getVietnamPriceRefreshWindow(new Date("2026-12-21T23:59:00.000Z"));

  assert.equal(window.cycle, "2026-12-21");
  assert.equal(window.millisecondsUntilNextRefresh, 60_000);
});

test("starts a new cycle at 07:00 Vietnam time and schedules the following day", () => {
  const window = getVietnamPriceRefreshWindow(new Date("2026-12-22T00:00:00.000Z"));

  assert.equal(window.cycle, "2026-12-22");
  assert.equal(window.millisecondsUntilNextRefresh, 24 * 60 * 60 * 1000);
});

test("accepts only consecutive snapshots for the current refresh date", () => {
  assert.equal(hasConsecutivePriceSnapshots("2026-12-22", "2026-12-21", "2026-12-22"), true);
  assert.equal(hasConsecutivePriceSnapshots("2026-12-22", "2026-12-20", "2026-12-22"), false);
  assert.equal(hasConsecutivePriceSnapshots("2026-12-21", "2026-12-20", "2026-12-22"), false);
});
