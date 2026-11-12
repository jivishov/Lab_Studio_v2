import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, fireEvent, render, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { ExperimentDocument } from "../experiment/document";
import { ExperimentSetup } from "../studio/experiment/ExperimentInspector";
import { EditRefused } from "../studio/experiment/experimentEdits";
import type { ExperimentController } from "../studio/experiment/useExperimentDraft";

/**
 * The experiment's "Before you start" page in the Studio, as a teacher rebuilding the shipped hard-water experiment by
 * hand needed it (stage S11 of the composable 3D plan, 2026-11-11): the worksheet's own words and limits for each
 * field. It is drawn from the shipped experiment; each change is caught as the document it would make, or the reason
 * it was refused.
 */
const shipped = JSON.parse(readFileSync(join(process.cwd(), "public", "labs-3d", "documents", "hard-water-demo.json"), "utf8")) as ExperimentDocument;

/** A stand-in for the experiment controller: the document, and each change asked of it, kept or refused. */
const controllerFor = (document: ExperimentDocument) => {
  const kept: Array<[string, ExperimentDocument]> = [];
  const refused: string[] = [];
  const edit = (label: string, change: (current: ExperimentDocument) => ExperimentDocument) => {
    try {
      kept.push([label, change(document)]);
      return true;
    } catch (error) {
      if (!(error instanceof EditRefused)) throw error;
      refused.push(error.message);
      return false;
    }
  };
  return { experiment: { document, edit } as unknown as ExperimentController, kept, refused };
};

const commit = (field: HTMLElement, value: string) => {
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};

afterEach(cleanup);

describe("the experiment's \"Before you start\" page in the Studio", () => {
  it("rewrites a field's name and limits, and puts back a limit it refuses", () => {
    const { experiment, kept, refused } = controllerFor(shipped);
    const { container } = render(<ExperimentSetup experiment={experiment} />);
    const entries = [...container.querySelectorAll<HTMLElement>(".s3d-fieldentry")];
    expect(entries).toHaveLength(shipped.setup.length);

    const sample = within(entries[0]!);
    commit(sample.getByLabelText("Name on the page"), "Water sample");
    expect(kept.map(([label]) => label)).toEqual(["Rename Sample volume to Water sample"]);
    expect(kept[0]![1].setup[0]!.label).toBe("Water sample");
    commit(sample.getByLabelText("Highest"), "");
    expect(kept[1]![0]).toBe("Change the highest value of Sample volume");
    expect(kept[1]![1].setup[0]).not.toHaveProperty("max");

    commit(sample.getByLabelText("Lowest"), "lots");
    expect(refused).toEqual(["A limit must be a number."]);
    expect(kept).toHaveLength(2);
    expect((sample.getByLabelText("Lowest") as HTMLInputElement).value).toBe("5");

    // A text field has a name and help, and no unit or limits.
    const observation = within(entries[1]!);
    expect(observation.queryByLabelText("Unit")).toBeNull();
    commit(observation.getByLabelText("Help"), "  What the student sees.  ");
    expect(kept[2]![1].setup[1]!.help).toBe("What the student sees.");
  });
});
