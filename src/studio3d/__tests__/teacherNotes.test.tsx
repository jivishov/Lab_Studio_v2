import { existsSync } from "node:fs";
import { join } from "node:path";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { Lab3DSummary } from "../labs3dSetup";
import { TeacherNotes } from "../player/TeacherNotes";
import { NO_LEFT_OUT_RECORD, teacherNoteFor, teacherNoteIds } from "../teacherNotes";
import { readRepoJson } from "./support/publicFiles";

// The teacher notes (S22-teacher-notes, 2026-12-14): one per shipped experiment, written as data in
// `teacherNotes.json`, and shown on the experiment's intro page under "For the teacher".

const index = readRepoJson("public/labs-3d/index.json") as Lab3DSummary[];
const entry = (id: string) => index.find((summary) => summary.id === id)!;

afterEach(cleanup);

describe("the teacher notes' data", () => {
  it("has a note for every shipped experiment", () => {
    const missing = index.map((summary) => summary.id).filter((id) => !teacherNoteFor(id));
    expect(missing, "shipped experiments with no entry in src/studio3d/teacherNotes.json").toEqual([]);
  });

  it("has no note for an experiment that does not ship", () => {
    const shipped = new Set(index.map((summary) => summary.id));
    expect(teacherNoteIds().filter((id) => !shipped.has(id))).toEqual([]);
  });

  it("says what students do, and names a source for every list of what is left out", () => {
    for (const id of teacherNoteIds()) {
      const note = teacherNoteFor(id)!;
      expect(note.studentsDo.trim().length, id).toBeGreaterThan(40);
      expect(note.leftOut.length > 0, `${id}: leftOut and sources are empty together`).toBe(note.sources.length > 0);
      for (const item of note.leftOut) expect(item.trim(), id).not.toBe("");
      for (const source of note.sources) expect(existsSync(join(process.cwd(), ...source.split("/"))), `${id}: ${source}`).toBe(true);
    }
  });

  it("answers nothing for an experiment it does not know, such as a teacher's own", () => {
    expect(teacherNoteFor("untitled-experiment")).toBeUndefined();
    expect(teacherNoteFor("toString")).toBeUndefined();
  });
});

describe("For the teacher, on the intro page", () => {
  it("shows what students do, the time and level, what is left out and the classroom values, closed at first", () => {
    const summary = entry("marble-statue-3d");
    const { container } = render(<TeacherNotes summary={summary} />);
    const details = container.querySelector("details")!;
    expect(details.open).toBe(false);
    fireEvent.click(screen.getByText("For the teacher"));
    expect(screen.getByText(teacherNoteFor("marble-statue-3d")!.studentsDo)).toBeTruthy();
    expect(screen.getByText(/About 20 min · Standard/)).toBeTruthy();
    expect(screen.getByText(/The practice run/)).toBeTruthy();
    for (const field of summary.setup) expect(screen.getByText(new RegExp(`^${field.label.replace(/[()]/g, "\\$&")}`))).toBeTruthy();
  });

  it("names the classroom values without giving their defaults", () => {
    // Since the answers of 2026-12-15 the precipitate's mass is fixed in the experiment, not a classroom value, and
    // the note says it is fixed without giving it.
    const summary = entry("intro-filtration-demo");
    render(<TeacherNotes summary={summary} />);
    expect(screen.getByText("Sodium carbonate added (mL)")).toBeTruthy();
    expect(screen.queryByText("Precipitate mass (the model's value) (g)")).toBeNull();
    expect(screen.queryByText(/0\.0075/)).toBeNull();
    // A value that is still on the setup page is named, and its default (the dry paper's 0.553 g) is not given.
    expect(screen.getByText("Dry filter paper's mass (g)")).toBeTruthy();
    expect(screen.queryByText(/0\.553/)).toBeNull();
  });

  it("leaves hard water's fixed sample volume off its classroom values", () => {
    // Since the answers of 2026-12-24 (item 1) hard water's sample volume is fixed, like its precipitate's mass, so
    // the fixed mass always gives the same hardness; Precipitate and Filter keeps its sample volume on the page.
    render(<TeacherNotes summary={entry("hard-water-demo")} />);
    expect(screen.queryByText("Sample volume (mL)")).toBeNull();
    expect(screen.getByText("Dry filter paper's mass (g)")).toBeTruthy();
    expect(screen.getByText(/the sample volume is fixed too/)).toBeTruthy();
    cleanup();
    render(<TeacherNotes summary={entry("intro-filtration-demo")} />);
    expect(screen.getByText("Sample volume (mL)")).toBeTruthy();
  });

  it("says plainly when nothing is recorded about what is left out", () => {
    render(<TeacherNotes summary={entry("weigh-dissolve-sodium-carbonate")} />);
    expect(screen.getByText(NO_LEFT_OUT_RECORD)).toBeTruthy();
  });

  it("says when an experiment has no classroom values", () => {
    render(<TeacherNotes summary={entry("acid-base-endpoint-titration")} />);
    expect(screen.getByText(/None: this experiment starts without a setup page/)).toBeTruthy();
  });

  it("draws nothing for an experiment without a note", () => {
    const { container } = render(<TeacherNotes summary={{ id: "untitled-experiment", setup: [] }} />);
    expect(container.innerHTML).toBe("");
  });
});
