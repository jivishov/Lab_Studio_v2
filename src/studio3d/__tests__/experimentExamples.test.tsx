import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ExperimentDocument } from "../experiment/document";
import type { Lab3DSummary } from "../labs3dSetup";
import { ALL_TOPICS, libraryGroups } from "../library";
import { exampleGroups, examplePartTitles } from "../studio/experiment/exampleGroups";
import { readRepoJson } from "./support/publicFiles";

// The Studio's Open… dialog (S22-examples, 2026-12-14): the shipped experiments as examples, grouped by topic as on
// the home page, with a search box; an example opens as the teacher's own experiment and the shipped file is read only.

const index = readRepoJson("public/labs-3d/index.json") as Lab3DSummary[];
const documentPath = (id: string) => join(process.cwd(), "public", "labs-3d", "documents", `${id}.json`);

vi.mock("../labs3d", () => ({
  loadLab3DSummaries: () => Promise.resolve(index),
  load3DExampleDocument: (id: string) => Promise.resolve(JSON.parse(readFileSync(documentPath(id), "utf8"))),
}));
const { ExperimentOpenDialog } = await import("../studio/experiment/ExperimentOpenDialog");

afterEach(cleanup);

const renderDialog = (onOpen = vi.fn()) => {
  render(<ExperimentOpenDialog current={{ title: "Untitled experiment", parts: 0 }}
    other={{ title: "Weigh a Sample", kind: "technique", steps: 5, readOnly: false, onOpen: () => undefined }}
    onOpen={onOpen} onClose={() => undefined} />);
  return onOpen;
};

describe("the examples' groups", () => {
  it("are the home page library's groups when nothing is searched", () => {
    const groups = exampleGroups(index, "");
    expect(groups.map((group) => [group.topic, group.entries.map((e) => e.id)]))
      .toEqual(libraryGroups(index, { query: "", topic: ALL_TOPICS }).map((group) => [group.topic, group.entries.map((e) => e.id)]));
    expect(groups.reduce((count, group) => count + group.entries.length, 0)).toBe(index.length);
  });

  it("find an example by its parts' titles too, every word in any order", () => {
    const found = exampleGroups(index, "hardness SUCTION").flatMap((group) => group.entries.map((e) => e.id));
    expect(found).toEqual(["hard-water-analysis-3d"]);
    expect(exampleGroups(index, "BURETTE prepare").flatMap((group) => group.entries.map((e) => e.id)))
      .toEqual(expect.arrayContaining(["acid-base-endpoint-titration", "hydrogen-peroxide-titration"]));
    expect(exampleGroups(index, "no such experiment")).toEqual([]);
  });

  it("count an example's parts without its own steps", () => {
    expect(examplePartTitles(index.find((e) => e.id === "paper-chromatography")!)).toEqual(["Water trial", "2-Propanol trial"]);
  });
});

describe("the Open… dialog's examples", () => {
  it("lists every shipped experiment under its topic, with its minutes and level", async () => {
    renderDialog();
    const kinetics = await screen.findByRole("region", { name: "Kinetics" });
    expect(within(kinetics).getByText("Crystal Violet Fading")).toBeTruthy();
    expect(within(kinetics).getByText(/About 40 min · Advanced/)).toBeTruthy();
    expect(screen.getAllByRole("button").filter((button) => button.classList.contains("s3d-open-example"))).toHaveLength(index.length);
  });

  it("narrows to the search, says when nothing matches and shows every example again", async () => {
    renderDialog();
    const search = await screen.findByLabelText("Search the examples");
    fireEvent.change(search, { target: { value: "crystal violet" } });
    expect(screen.getAllByRole("region").map((region) => region.getAttribute("aria-label"))).toEqual(["Solutions and colour", "Kinetics"]);
    fireEvent.change(search, { target: { value: "zzz" } });
    expect(screen.getByText(/No example matches “zzz”/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Show every example" }));
    expect(screen.getAllByRole("region").length).toBeGreaterThan(5);
  });

  it("opens the shipped document as it is, and leaves the shipped file unchanged", async () => {
    const before = readFileSync(documentPath("determine-sulfate-in-water"), "utf8");
    const onOpen = renderDialog();
    fireEvent.click(await screen.findByRole("button", { name: /Determine Sulfate in Water/ }));
    await waitFor(() => expect(onOpen).toHaveBeenCalledTimes(1));
    const [opened, action] = onOpen.mock.calls[0] as [ExperimentDocument, string];
    expect(action).toBe("Open Determine Sulfate in Water");
    expect(opened).toEqual(JSON.parse(before));
    opened.title = "My sulfate experiment";
    expect(readFileSync(documentPath("determine-sulfate-in-water"), "utf8")).toBe(before);
  });
});
