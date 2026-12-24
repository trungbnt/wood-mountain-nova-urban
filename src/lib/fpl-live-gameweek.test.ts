import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getLiveGameweekId, type LiveGameweekMeta } from "./fpl-live-gameweek.ts";

const event = (
  id: number,
  options: Partial<Omit<LiveGameweekMeta, "id">> = {},
): LiveGameweekMeta => ({
  id,
  finished: false,
  is_current: false,
  is_next: false,
  ...options,
});

describe("getLiveGameweekId", () => {
  it("keeps using the current event while it is unfinished", () => {
    assert.equal(
      getLiveGameweekId([
        event(16, { is_current: true }),
        event(17, { is_next: true }),
      ]),
      16,
    );
  });

  it("moves to the next event as soon as the current one is finished", () => {
    assert.equal(
      getLiveGameweekId([
        event(16, { is_current: true, finished: true }),
        event(17, { is_next: true }),
      ]),
      17,
    );
  });

  it("finds the first unfinished later event if is_next is not set", () => {
    assert.equal(
      getLiveGameweekId([
        event(16, { is_current: true, finished: true }),
        event(17, { finished: true }),
        event(18),
      ]),
      18,
    );
  });

  it("returns undefined when there is no current or future event", () => {
    assert.equal(
      getLiveGameweekId([event(16, { is_current: true, finished: true })]),
      undefined,
    );
  });
});
