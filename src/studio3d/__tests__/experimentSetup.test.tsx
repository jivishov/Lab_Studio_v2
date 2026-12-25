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
 * field, and the rules the page checks. It is drawn from a shipped experiment; each change is caught as the document it would make, or the reason
 * it was refused. Since Emil's answers of 2026-12-24 (item 1) hard water's sample volume is fixed and off its page,
 * so the page drawn is Precipitate and Filter Calcium Carbonate's, which hard water's first four parts repeat with
 * the sample volume and the two rules it had.
 */
const shipped = JSON.parse(readFileSync(join(process.cwd(), "public", "labs-3d", "documents", "intro-filtration-demo.json"), "utf8")) as ExperimentDocument;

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

  it("lists the rules with their sums, removes one, and adds one from the form", () => {
    // The page listed the rules but had no control to add one; the shipped two were written by hand.
    const { experiment, kept, refused } = controllerFor(shipped);
    const { container } = render(<ExperimentSetup experiment={experiment} />);
    const sums = [...container.querySelectorAll(".s3d-rulelist li .s3d-small")].map((sum) => sum.textContent);
    expect(sums).toEqual([
      // The first rule names the flask it guards (M7 of the fidelity review of S00-S20, 2026-11-27).
      "Sample volume + Sodium carbonate added + 37.25 must not pass 250, in the Receiving flask.",
      "Sodium carbonate added + 1 must not pass Sodium carbonate working portion.",
    ]);
    fireEvent.click(within(container).getByRole("button", { name: "Remove rule 1" }));
    expect(kept[0]![0]).toBe(`Remove the rule “${shipped.rules[0]!.message}”`);
    expect(kept[0]![1].rules).toEqual([shipped.rules[1]]);

    const form = within(container.querySelector<HTMLElement>("details.s3d-rule-new")!);
    // Ticked in either order, the fields are added up in the page's order.
    fireEvent.click(form.getByRole("checkbox", { name: "Sodium carbonate added" }));
    fireEvent.click(form.getByRole("checkbox", { name: "Sample volume" }));
    fireEvent.change(form.getByLabelText("Amount added to the sum"), { target: { value: "37.25" } });
    fireEvent.change(form.getByLabelText("The limit"), { target: { value: "250" } });
    fireEvent.change(form.getByLabelText("The vessel the sum fills"), { target: { value: "erlenmeyer-flask-250ml-1" } });
    fireEvent.change(form.getByLabelText("What the teacher reads when the values break it"), { target: { value: "  It must fit the flask. " } });
    fireEvent.click(form.getByRole("button", { name: "Add the rule" }));
    expect(kept[1]![0]).toBe("Add a rule to the “Before you start” page");
    expect(kept[1]![1].rules.at(-1)).toEqual({
      fields: ["sampleVolumeMl", "reagentVolumeMl"], plus: 37.25, atMost: 250, message: "It must fit the flask.", vessel: "erlenmeyer-flask-250ml-1",
    });
    expect((form.getByRole("checkbox", { name: "Sample volume" }) as HTMLInputElement).checked).toBe(false);
    expect((form.getByLabelText("The vessel the sum fills") as HTMLSelectElement).value).toBe("");
    expect((form.getByLabelText("What the teacher reads when the values break it") as HTMLTextAreaElement).value).toBe("");

    // Another field as the limit; without its sentence the rule is refused, and the form keeps what was chosen.
    fireEvent.click(form.getByRole("checkbox", { name: "Sodium carbonate added" }));
    fireEvent.change(form.getByLabelText("What the sum must not pass"), { target: { value: "workingPortionMl" } });
    expect(form.queryByLabelText("The limit")).toBeNull();
    fireEvent.change(form.getByLabelText("Amount added to the sum"), { target: { value: "1" } });
    fireEvent.click(form.getByRole("button", { name: "Add the rule" }));
    expect(refused).toEqual(["A rule needs the sentence the teacher reads when the values break it."]);
    expect((form.getByRole("checkbox", { name: "Sodium carbonate added" }) as HTMLInputElement).checked).toBe(true);
    fireEvent.change(form.getByLabelText("What the teacher reads when the values break it"), { target: { value: "The portion must hold it." } });
    fireEvent.click(form.getByRole("button", { name: "Add the rule" }));
    expect(kept[2]![1].rules.at(-1)).toEqual({ fields: ["reagentVolumeMl"], plus: 1, atMost: "workingPortionMl", message: "The portion must hold it." });
  });

  it("goes back to a number for the limit when the field chosen as the limit leaves the page", () => {
    // The form kept the field: the list showed "A number" with no box for it, and adding the rule was refused.
    const { experiment, kept, refused } = controllerFor(shipped);
    const { container, rerender } = render(<ExperimentSetup experiment={experiment} />);
    const form = () => within(container.querySelector<HTMLElement>("details.s3d-rule-new")!);
    fireEvent.change(form().getByLabelText("What the sum must not pass"), { target: { value: "workingPortionMl" } });
    expect(form().queryByLabelText("The limit")).toBeNull();

    const without = { ...shipped, setup: shipped.setup.filter((field) => field.id !== "workingPortionMl"), rules: [] };
    const after = controllerFor(without);
    rerender(<ExperimentSetup experiment={after.experiment} />);
    expect((form().getByLabelText("What the sum must not pass") as HTMLSelectElement).value).toBe("");
    fireEvent.click(form().getByRole("checkbox", { name: "Sodium carbonate added" }));
    fireEvent.change(form().getByLabelText("The limit"), { target: { value: "50" } });
    fireEvent.change(form().getByLabelText("What the teacher reads when the values break it"), { target: { value: "Too much carbonate." } });
    fireEvent.click(form().getByRole("button", { name: "Add the rule" }));
    expect(after.refused).toEqual([]);
    expect(after.kept[0]![1].rules).toEqual([{ fields: ["reagentVolumeMl"], plus: 0, atMost: 50, message: "Too much carbonate." }]);
    expect([kept, refused]).toEqual([[], []]);
  });
});
