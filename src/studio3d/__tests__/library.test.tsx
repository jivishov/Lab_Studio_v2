import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  documentShapeProblems, EXPERIMENT_LEVELS, EXPERIMENT_TOPICS, MAX_MINUTES, type ExperimentDocument,
} from "../experiment/document";
import { experimentFingerprint, packShared, readShared } from "../experiment/share";
import type { Lab3DSummary } from "../labs3dSetup";
import { ALL_TOPICS, libraryGroups, libraryTopics, minutesText, NO_TOPIC } from "../library";
import { readRepoJson } from "./support/publicFiles";

// The 3D home page's library (S22-library, 2026-12-14): each shipped experiment's topic, minutes and level, carried
// from its document into the list and never into the compiled lab, and the list grouped, searched and filtered.

const index = readRepoJson("public/labs-3d/index.json") as Lab3DSummary[];
const shippedDocument = (id: string) => readRepoJson(`public/labs-3d/documents/${id}.json`) as ExperimentDocument;

vi.mock("../labs3d", () => ({ loadLab3DSummaries: () => Promise.resolve(index) }));
const { ExperimentLibrary } = await import("../player/ExperimentLibrary");

afterEach(cleanup);

describe("the shipped experiments' library fields", () => {
  it("gives every shipped experiment a topic from the list, whole minutes and a level, as its document has them", () => {
    expect(index.length).toBeGreaterThanOrEqual(22);
    for (const entry of index) {
      expect(EXPERIMENT_TOPICS, entry.id).toContain(entry.topic);
      expect(EXPERIMENT_LEVELS, entry.id).toContain(entry.level);
      expect(Number.isInteger(entry.minutes) && entry.minutes! > 0 && entry.minutes! <= MAX_MINUTES, entry.id).toBe(true);
      const document = shippedDocument(entry.id);
      expect([document.topic, document.minutes, document.level], entry.id).toEqual([entry.topic, entry.minutes, entry.level]);
    }
  });

  it("never writes them into the compiled lab", () => {
    for (const entry of index) {
      const source = readRepoJson(`public/labs-3d/${entry.file}`) as Record<string, unknown>;
      for (const key of ["topic", "minutes", "level"]) expect(source, `${entry.id}: ${key}`).not.toHaveProperty(key);
    }
  });
});

describe("the document's library fields", () => {
  const document = shippedDocument("hard-water-demo");
  const without = (({ topic: _t, minutes: _m, level: _l, ...rest }) => rest)(document);

  it("are optional, and refused when they are not from the fixed lists or not whole minutes", () => {
    expect(documentShapeProblems(document)).toEqual([]);
    expect(documentShapeProblems(without)).toEqual([]);
    expect(documentShapeProblems({ ...document, topic: "Biology" })).toEqual([expect.stringContaining("topic must be one of Measurement")]);
    expect(documentShapeProblems({ ...document, level: "Easy" })).toEqual([expect.stringContaining("level must be one of Introductory")]);
    for (const minutes of [0, 12.5, "20", MAX_MINUTES + 1]) {
      expect(documentShapeProblems({ ...document, minutes }), String(minutes)).toEqual([expect.stringContaining("minutes must be a whole number")]);
    }
  });

  it("are left out of a share's fingerprint, and a share keeps them", () => {
    expect(experimentFingerprint(document)).toBe(experimentFingerprint(without as ExperimentDocument));
    const read = readShared(JSON.parse(JSON.stringify(packShared(document, { version: "test" }))));
    expect(read.ok && [read.shared.document.topic, read.shared.document.minutes, read.shared.document.level])
      .toEqual([document.topic, document.minutes, document.level]);
  });
});

describe("grouping, searching and filtering", () => {
  const entry = (id: string, topic: string | undefined, title = id, description = ""): Lab3DSummary =>
    ({ id, title, description, file: `${id}.json`, parts: [], setup: [], rules: [], ...(topic ? { topic } : {}) }) as Lab3DSummary;
  const entries = [entry("a", "Separation", "Filter a solid"), entry("b", "Measurement", "Weigh a sample"),
    entry("c", undefined, "Something new"), entry("d", "Separation", "Paper chromatography", "Measure each band's Rf")];
  const all = { query: "", topic: ALL_TOPICS };

  it("puts topics in the fixed order, entries without one last, and keeps the build's order within a topic", () => {
    expect(libraryTopics(entries)).toEqual(["Measurement", "Separation", NO_TOPIC]);
    expect(libraryGroups(entries, all).map((group) => [group.topic, group.entries.map((e) => e.id)]))
      .toEqual([["Measurement", ["b"]], ["Separation", ["a", "d"]], [NO_TOPIC, ["c"]]]);
  });

  it("finds every word in any order, ignoring case, in the title, description or topic; and narrows to one topic", () => {
    expect(libraryGroups(entries, { query: "RF  measure", topic: ALL_TOPICS }).flatMap((g) => g.entries.map((e) => e.id))).toEqual(["d"]);
    expect(libraryGroups(entries, { query: "separation", topic: ALL_TOPICS }).flatMap((g) => g.entries.map((e) => e.id))).toEqual(["a", "d"]);
    expect(libraryGroups(entries, { query: "", topic: "Measurement" }).flatMap((g) => g.entries.map((e) => e.id))).toEqual(["b"]);
    expect(libraryGroups(entries, { query: "weigh", topic: "Separation" })).toEqual([]);
  });

  it("says about how long, or nothing without an estimate", () => {
    expect(minutesText(20)).toBe("About 20 min");
    expect(minutesText(undefined)).toBeUndefined();
  });
});

describe("the library on the 3D home page", () => {
  it("lists every shipped experiment under its topic, each card with its minutes and level and a link to it", async () => {
    render(<ExperimentLibrary />);
    const library = await screen.findByRole("region", { name: "Experiments" });
    expect(within(library).getAllByRole("link")).toHaveLength(index.length);
    const topics = libraryTopics(index);
    expect(within(library).getAllByRole("heading", { level: 3 }).map((h) => h.firstChild?.textContent?.trim())).toEqual(topics);
    const sulfate = index.find((e) => e.id === "determine-sulfate-in-water")!;
    const card = within(library).getByRole("link", { name: new RegExp(sulfate.title) });
    expect(card.getAttribute("href")).toBe("#/3d/play/determine-sulfate-in-water");
    expect(card.textContent).toContain(`About ${sulfate.minutes} min`);
    expect(card.textContent).toContain(sulfate.level);
  });

  it("narrows the list as the student types or picks a topic, and offers the whole list back when nothing matches", async () => {
    render(<ExperimentLibrary />);
    const library = await screen.findByRole("region", { name: "Experiments" });
    fireEvent.change(within(library).getByLabelText("Topic"), { target: { value: "Redox" } });
    expect(within(library).getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual(["#/3d/play/hydrogen-peroxide-titration"]);
    expect(within(library).getByRole("status").textContent).toBe(`1 of ${index.length} experiments`);
    fireEvent.change(within(library).getByLabelText("Search"), { target: { value: "no such experiment" } });
    expect(within(library).queryAllByRole("link")).toHaveLength(0);
    fireEvent.click(within(library).getByRole("button", { name: "Show every experiment" }));
    await waitFor(() => expect(within(library).getAllByRole("link")).toHaveLength(index.length));
  });
});
