const VIETNAM_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export const VIETNAM_PRICE_REFRESH_HOUR = 7;

export function getVietnamPriceRefreshWindow(now = new Date()) {
  const vietnamNow = new Date(now.getTime() + VIETNAM_OFFSET_MS);
  const todayRefreshAt = Date.UTC(
    vietnamNow.getUTCFullYear(),
    vietnamNow.getUTCMonth(),
    vietnamNow.getUTCDate(),
    VIETNAM_PRICE_REFRESH_HOUR,
  );
  const nextRefreshAt =
    todayRefreshAt > vietnamNow.getTime() ? todayRefreshAt : todayRefreshAt + DAY_MS;

  return {
    cycle: new Date(nextRefreshAt - DAY_MS).toISOString().slice(0, 10),
    millisecondsUntilNextRefresh: nextRefreshAt - vietnamNow.getTime(),
  };
}

/** Calendar date in Vietnam, used to label the 07:00 daily cron snapshot. */
export function getVietnamPriceSnapshotDate(now = new Date()) {
  return new Date(now.getTime() + VIETNAM_OFFSET_MS).toISOString().slice(0, 10);
}

export function hasConsecutivePriceSnapshots(
  latestDate: string | null,
  previousDate: string | null,
  expectedDate: string,
) {
  if (!latestDate || !previousDate || latestDate !== expectedDate) return false;
  const previousDay = new Date(`${latestDate}T00:00:00.000Z`);
  previousDay.setUTCDate(previousDay.getUTCDate() - 1);
  return previousDay.toISOString().slice(0, 10) === previousDate;
}
