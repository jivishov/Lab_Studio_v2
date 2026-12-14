import { describe, expect, it } from "vitest";
import { emptyContents, type EquipmentInstance } from "../../domain/types";
import { deriveLegacyAttachments } from "../../runtime/attachments";
import { ownHolders, seatOnOwnHolders, type PartSeating } from "../experiment/holders";

/**
 * Each seated item starts on its own part's holder (S11 friction 15, 2026-12-14): the composition orders the holders
 * of a kind so the runtime's rule, the first holder of the zone's kind with room, finds the right one.
 */

const item = (id: string, definitionId: string, seat?: string): EquipmentInstance => ({
  id,
  definitionId,
  label: id,
  location: seat ? "snapZone" : "workbench",
  ...(seat ? { snapZoneId: seat } : {}),
  contents: emptyContents(),
});
const SEAT = "watch-glass-paper-seat";
const holderOf = (bench: EquipmentInstance[], childId: string) =>
  deriveLegacyAttachments(bench).find((entry) => entry.childInstanceId === childId)?.parentInstanceId;

/** A part whose own bench seats its paper on its own watch glass, put into the experiment as `paper` on `glass`. */
const part = (name: string, paper: string, glass: string): PartSeating => ({
  instanceId: name,
  name,
  items: { "filter-paper-1": paper, "watch-glass-1": glass },
  equipment: [item("watch-glass-1", "watch-glass"), item("filter-paper-1", "filter-paper", SEAT)],
});

describe("seating each item on its own part's holder", () => {
  it("moves the watch glasses so the calculation part's paper starts on the calculation part's glass", () => {
    const bench = [item("glass-a", "watch-glass"), item("beaker", "beaker-150ml"), item("glass-b", "watch-glass"), item("paper-b", "filter-paper", SEAT)];
    expect(holderOf(bench, "paper-b")).toBe("glass-a");
    const own = ownHolders([part("Calculation", "paper-b", "glass-b")], bench);
    const seated = seatOnOwnHolders(bench, own);
    expect(seated.misseated).toEqual([]);
    expect(seated.bench.map((entry) => entry.id)).toEqual(["glass-b", "beaker", "glass-a", "paper-b"]);
    expect(holderOf(seated.bench, "paper-b")).toBe("glass-b");
  });

  it("returns the same bench when the run already seats every item on its own holder", () => {
    const bench = [item("glass-a", "watch-glass"), item("glass-b", "watch-glass"), item("paper-a", "filter-paper", SEAT)];
    const seated = seatOnOwnHolders(bench, ownHolders([part("Drying", "paper-a", "glass-a")], bench));
    expect(seated.bench).toBe(bench);
    expect(seated.misseated).toEqual([]);
  });

  it("seats two parts' papers each on its own glass, whatever order the glasses had", () => {
    const bench = [item("glass-a", "watch-glass"), item("glass-b", "watch-glass"), item("paper-b", "filter-paper", SEAT), item("paper-a", "filter-paper", SEAT)];
    const own = ownHolders([part("Drying", "paper-a", "glass-a"), part("Calculation", "paper-b", "glass-b")], bench);
    const seated = seatOnOwnHolders(bench, own);
    expect(seated.misseated).toEqual([]);
    expect(holderOf(seated.bench, "paper-a")).toBe("glass-a");
    expect(holderOf(seated.bench, "paper-b")).toBe("glass-b");
  });

  it("leaves a shared item two parts seat on different holders to the run", () => {
    const bench = [item("glass-a", "watch-glass"), item("glass-b", "watch-glass"), item("paper", "filter-paper", SEAT)];
    const own = ownHolders([part("Drying", "paper", "glass-a"), part("Calculation", "paper", "glass-b")], bench);
    expect(own.size).toBe(0);
    expect(seatOnOwnHolders(bench, own).bench).toBe(bench);
  });

  it("names an item no order can seat on its own holder, and keeps the bench", () => {
    // Two parts each seat their paper on the same glass, which holds one: whichever order the glasses take, one paper
    // starts on the other glass.
    const bench = [item("glass-b", "watch-glass"), item("glass-a", "watch-glass"), item("paper-1", "filter-paper", SEAT), item("paper-2", "filter-paper", SEAT)];
    const own = ownHolders([part("Drying", "paper-1", "glass-a"), part("Calculation", "paper-2", "glass-a")], bench);
    const seated = seatOnOwnHolders(bench, own);
    expect(seated.bench).toBe(bench);
    expect(seated.misseated).toEqual([{ childId: "paper-1", holderId: "glass-a", zoneId: SEAT, instanceId: "Drying", part: "Drying", startsOn: "glass-b" }]);
  });
});
