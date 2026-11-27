import { describe, expect, it } from "vitest";
import { autoPlay } from "../check/autoPlay";
import { buildShippedExperiment, shippedModelAnswers } from "../check/shipped";
import { readPublic } from "./support/publicFiles";

/**
 * The fidelity review of S00-S20 (Low, 2026-11-27): the experiment check compared the material ledger only once
 * each step was complete. The automatic player now reports each runtime action it keeps (`afterAction`), and the
 * check compares each one too, reporting only what the step's own totals do not show; the shipped experiments'
 * findings are unchanged (acceptance.test.ts).
 */
describe("the automatic player's afterAction", () => {
  it("is called once for each runtime action the run keeps, with the step it was for; a move has no action", async () => {
    const id = "intro-filtration-demo";
    const result = await buildShippedExperiment(readPublic, id);
    if (!result.ok) throw new Error(result.diagnostics[0]?.message);
    const { lab } = result.built;
    const calls: Array<{ nodeId: string; actionId?: string }> = [];
    const played = autoPlay(lab, {
      answers: { ...((await shippedModelAnswers(readPublic))[id] ?? {}) },
      afterAction: (_state, node, action) => calls.push({ nodeId: node.id, ...(action ? { actionId: action.id } : {}) }),
    });
    expect(played.completes).toBe(true);
    expect(calls).toHaveLength(played.actionsPerformed);
    expect(calls.some((call) => call.actionId === undefined)).toBe(true);
    for (const call of calls.filter((entry) => entry.actionId !== undefined)) {
      expect(lab.process.nodes.find((node) => node.id === call.nodeId)?.actionId).toBe(call.actionId);
    }
  }, 60_000);
});
