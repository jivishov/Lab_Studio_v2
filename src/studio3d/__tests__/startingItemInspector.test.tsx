import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { EquipmentInstance, LabDefinition } from "../../domain/types";
import { StartingItemInspector, type StartingBenchSource } from "../studio/BenchSetupView";

/**
 * The starting bench's item inspector, as a teacher rebuilding the shipped hard-water experiment by hand needed it
 * (stage S11 of the composable 3D plan, 2026-11-11). It is drawn from the shipped lab's starting bench; each change
 * it makes is caught as the write it hands the bench source, which is where the technique and the experiment differ.
 */
const lab = JSON.parse(readFileSync(join(process.cwd(), "public", "labs-3d", "hard-water-demo.json"), "utf8")) as LabDefinition;

const sourceFor = (bench: LabDefinition = lab, extra: Partial<StartingBenchSource> = {}) => {
  const writes: Array<[string, EquipmentInstance]> = [];
  const source: StartingBenchSource = {
    lab: bench,
    readOnly: false,
    selectedId: undefined,
    select: () => undefined,
    authored: (id) => bench.initialState?.equipment.find((instance) => instance.id === id),
    write: (label, instance) => { writes.push([label, instance]); return true; },
    setBefore: () => undefined,
    cannotDraw: "",
    ...extra,
  };
  return { source, writes };
};

/** The shipped lab with one starting item changed. */
const withItem = (id: string, change: (instance: EquipmentInstance) => EquipmentInstance): LabDefinition => ({
  ...lab,
  initialState: { ...lab.initialState!, equipment: lab.initialState!.equipment.map((instance) => (instance.id === id ? change(instance) : instance)) },
});

const commit = (field: HTMLElement, value: string) => {
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};

afterEach(cleanup);

describe("the starting bench's item inspector", () => {
  it("renames an item, and does not take an empty name", () => {
    const { source, writes } = sourceFor();
    render(<StartingItemInspector source={source} instanceId="beral-pipette-1" />);
    const name = screen.getByLabelText("Name") as HTMLInputElement;
    expect(name.value).toBe("Dropping pipette (carbonate)");
    commit(name, "  Carbonate pipette ");
    expect(writes).toHaveLength(1);
    expect(writes[0][0]).toBe("Rename Dropping pipette (carbonate) to Carbonate pipette");
    expect(writes[0][1]).toEqual({ ...source.authored("beral-pipette-1"), label: "Carbonate pipette" });

    commit(screen.getByLabelText("Name"), "   ");
    expect(writes).toHaveLength(1);
    expect((screen.getByLabelText("Name") as HTMLInputElement).value).toBe("Dropping pipette (carbonate)");
  });

  it("lets the bench place an item that was put somewhere, and keeps it on the bench", () => {
    const placed = withItem("drying-oven-1", (instance) => ({ ...instance, x: 604, y: 0 }));
    const { source, writes } = sourceFor(placed);
    render(<StartingItemInspector source={source} instanceId="drying-oven-1" />);
    expect(screen.getByText("It stands where it was put.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Let the bench place it" }));
    expect(writes).toHaveLength(1);
    expect(writes[0][0]).toBe("Let the bench place Drying oven");
    const { x: _x, y: _y, ...unplaced } = source.authored("drying-oven-1")!;
    expect(writes[0][1]).toEqual(unplaced);
    expect(writes[0][1].location).toBe("workbench");
  });

  it("gives a vessel filled on the bench the look of what it holds, from the liquid palette", () => {
    // Filling the carbonate beaker in Starting contents left its look "empty"; the look was set only in the raw JSON.
    const filled = withItem("reagent-beaker-1", (instance) => ({ ...instance, contents: { ...instance.contents, visualState: "empty" } }));
    const { source, writes } = sourceFor(filled);
    render(<StartingItemInspector source={source} instanceId="reagent-beaker-1" />);
    fireEvent.click(screen.getByRole("button", { name: "Starting contents" }));
    const look = screen.getByLabelText("Look") as HTMLSelectElement;
    expect([...look.options].map((option) => option.value)).toEqual(expect.arrayContaining(["clear-solution", "clear-liquid"]));
    fireEvent.change(look, { target: { value: "clear-solution" } });
    expect(writes).toHaveLength(1);
    expect(writes[0][0]).toBe("Change look of Sodium carbonate solution");
    const before = source.authored("reagent-beaker-1")!;
    expect(writes[0][1]).toEqual({ ...before, contents: { ...before.contents, visualState: "clear-solution" } });
  });

  it("says when contents have no look, and gives them the palette's first look when it is chosen", () => {
    // Without the "No look set" entry the list showed the palette's first look, and choosing it changed nothing. The
    // type says contents always have a look; a file written by hand or by an older Studio can leave it out.
    const bare = withItem("reagent-beaker-1", (instance) => {
      const { visualState: _look, ...contents } = instance.contents!;
      return { ...instance, contents } as EquipmentInstance;
    });
    const { source, writes } = sourceFor(bare);
    render(<StartingItemInspector source={source} instanceId="reagent-beaker-1" />);
    fireEvent.click(screen.getByRole("button", { name: "Starting contents" }));
    const look = screen.getByLabelText("Look") as HTMLSelectElement;
    expect(look.value).toBe("");
    expect(look.options[0].textContent).toBe("No look set");
    const first = look.options[1].value;
    fireEvent.change(look, { target: { value: first } });
    expect(writes).toHaveLength(1);
    const before = source.authored("reagent-beaker-1")!;
    expect(writes[0][1]).toEqual({ ...before, contents: { ...before.contents, visualState: first } });
  });

  it("puts a starting volume on the \"Before you start\" page, and takes it off again", () => {
    // The working portion of sodium carbonate is a value the teacher sets before class; the bench had no control for it.
    const calls: Array<[string, boolean]> = [];
    const volumeBeforeClass = (instance: EquipmentInstance, on: boolean) => { calls.push([instance.id, on]); };
    const { source } = sourceFor(lab, { volumeBeforeClass });
    render(<StartingItemInspector source={source} instanceId="reagent-beaker-1" />);
    fireEvent.click(screen.getByRole("button", { name: "Starting contents" }));
    const tick = screen.getByLabelText("The teacher can change this before class") as HTMLInputElement;
    expect(tick.checked).toBe(false);
    fireEvent.click(tick);
    expect(calls).toEqual([["reagent-beaker-1", true]]);
    cleanup();

    const onPage = sourceFor(lab, { volumeBeforeClass, setBefore: (_instance, key) => (key === "volumeMl" ? "Set on the page" : undefined) });
    render(<StartingItemInspector source={onPage.source} instanceId="reagent-beaker-1" />);
    fireEvent.click(screen.getByRole("button", { name: "Starting contents" }));
    const ticked = screen.getByLabelText("The teacher can change this before class") as HTMLInputElement;
    expect(ticked.checked).toBe(true);
    fireEvent.click(ticked);
    expect(calls).toEqual([["reagent-beaker-1", true], ["reagent-beaker-1", false]]);
  });

  it("puts a shelf item on the bench in a spot the bench's plan picks (S11 friction 11)", () => {
    // The wash bottle starts on the bench; the only way to put it there was to drag its shelf card in the Starting
    // bench view and then let the bench place it.
    const shelved = withItem("wash-bottle-1", (instance) => ({ ...instance, location: "shelf", x: 120, y: 40 }));
    const { source, writes } = sourceFor(shelved);
    render(<StartingItemInspector source={source} instanceId="wash-bottle-1" />);
    expect(screen.queryByRole("button", { name: "Return to shelf" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Put on the bench" }));
    expect(writes).toHaveLength(1);
    expect(writes[0][0]).toBe("Put Wash bottle on the bench");
    const { x: _x, y: _y, ...unplaced } = source.authored("wash-bottle-1")!;
    expect(writes[0][1]).toEqual({ ...unplaced, location: "workbench" });
    cleanup();

    // An item on the bench offers the way back to the shelf instead.
    render(<StartingItemInspector source={sourceFor().source} instanceId="wash-bottle-1" />);
    expect(screen.queryByRole("button", { name: "Put on the bench" })).toBeNull();
    expect(screen.getByRole("button", { name: "Return to shelf" })).toBeTruthy();
  });

  it("has nothing to give back for an item the bench's plan already places", () => {
    const { source } = sourceFor();
    render(<StartingItemInspector source={source} instanceId="drying-oven-1" />);
    expect(screen.getByText("The bench's plan places it, in a free spot.")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Let the bench place it" }) as HTMLButtonElement).disabled).toBe(true);
  });
});
