export type LiveGameweekMeta = {
  id: number;
  finished: boolean;
  is_current: boolean;
  is_next: boolean;
};

/** Prefer an unfinished current event, then the marked next event, then the first later unfinished event. */
export function getLiveGameweekId(
  events: readonly LiveGameweekMeta[],
): number | undefined {
  const current = events.find((event) => event.is_current);
  if (current && !current.finished) return current.id;

  const next = events.find((event) => event.is_next && !event.finished);
  if (next) return next.id;

  const latestFinishedId = Math.max(
    current?.id ?? 0,
    ...events.filter((event) => event.finished).map((event) => event.id),
  );
  return events
    .filter((event) => event.id > latestFinishedId && !event.finished)
    .sort((a, b) => a.id - b.id)[0]?.id;
}
