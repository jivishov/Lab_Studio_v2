import { useMemo } from "react";
import type { LabDefinition, RuntimeState } from "../../../domain/types";
import { playTo } from "../../check/autoPlay";
import { Icon } from "../../ui/Icon";
import { PreviewPlayer } from "../PreviewView";
import { runCards } from "./experimentFlowModel";
import type { ExperimentController } from "./useExperimentDraft";

/**
 * The experiment's preview (stage S09 of the composable 3D plan, 2026-11-11): the 3D player on the last build, in
 * the preview chrome the technique draft uses. "Preview from here" on a part has the automatic player play the
 * experiment to the part's first step (`playTo`, with the experiment's model answers) and opens the player in that
 * state, so the earlier parts' measurements and records are there; Restart goes back to it. A group of the
 * experiment's own steps has it too, from its first step (the fidelity review of S00-S20, Low, 2026-11-27). There is
 * no 2D preview of an experiment built from parts.
 */

/** Where the preview starts: a part or a group of lab steps, by its run card's id, asked for the `version`th time. */
export interface PreviewFrom {
  instanceId: string;
  /** For a group of lab steps: its first step's id. */
  firstStepId?: string;
  version: number;
}

/**
 * The first step of a part that the run reaches: one of the part's compiled steps that the experiment starts with,
 * or that a step of something else leads to.
 */
export const partEntryNode = (lab: LabDefinition, instanceId: string): string | undefined => {
  const prefix = `${instanceId}--`;
  const inPart = (id: string) => id.startsWith(prefix);
  const { nodes, edges, startNodeId } = lab.process;
  const entry = nodes.find((node) => inPart(node.id) && (node.id === startNodeId || edges.some((edge) => edge.to === node.id && !inPart(edge.from))));
  return (entry ?? nodes.find((node) => inPart(node.id)))?.id;
};

/** A lab step's node, when the build has it: lab steps keep their ids when compiled, as `<id>-node` (labSteps.ts). */
export const labStepNode = (lab: LabDefinition, stepId: string): string | undefined => {
  const id = `${stepId}-node`;
  return lab.process.nodes.some((node) => node.id === id) ? id : undefined;
};

export type PreviewStart = { nodeId: string; state: RuntimeState } | { error: string };

/**
 * The state the experiment is in at a part's first step, or at the first step of a group of lab steps (`firstStepId`),
 * as the automatic player leaves it; or why it cannot get there.
 */
export const previewStart = (lab: LabDefinition, instanceId: string, answers: Record<string, string | number> = {}, firstStepId?: string): PreviewStart => {
  const nodeId = firstStepId !== undefined ? labStepNode(lab, firstStepId) : partEntryNode(lab, instanceId);
  if (!nodeId) return { error: firstStepId !== undefined ? "The last build does not have these steps yet." : "The last build has no steps for this part yet." };
  try {
    return { nodeId, state: playTo(lab, { nodeId }, { answers }) };
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error) };
  }
};

export const ExperimentPreview = ({ experiment, from, onFromStart, expanded, onExpand }: {
  experiment: ExperimentController;
  from?: PreviewFrom;
  /** Plays the whole experiment again. */
  onFromStart: () => void;
  expanded: boolean;
  onExpand: (expanded: boolean) => void;
}) => {
  const { good, revision, checking, document } = experiment;
  const lab = good?.built.lab;
  const answers = document.modelAnswers;
  // Played again on each new build and each "Preview from here", so it never starts from a state the build has not got.
  const start = useMemo(() => (lab && from ? previewStart(lab, from.instanceId, answers, from.firstStepId) : undefined),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lab, from?.instanceId, from?.firstStepId, from?.version]);
  if (!good || !lab) {
    return (
      <div className="s3d-stage-empty">
        <div className="s3d-glass-card">
          <div className="s3d-eyebrow">Preview</div>
          <p><b>No preview yet.</b> The preview plays the experiment once it builds. See Checks.</p>
        </div>
      </div>
    );
  }
  const partTitle = from ? runCards(document, experiment.catalogue, experiment.check).find((card) => card.id === from.instanceId)?.title ?? from.instanceId : undefined;
  const startState = start && "state" in start ? start.state : undefined;
  return (
    <PreviewPlayer definition={lab} authoredDefinition={good.built.authored} parts={good.built.parts} startState={startState} expanded={expanded} onExpand={onExpand}>
      {good.revision !== revision && !checking ? (
        <div className="s3d-preview__notice" role="status"><Icon name="warn" />Showing the last build: the experiment as it is now does not build. See Checks.</div>
      ) : null}
      {start && "state" in start ? (
        <div className="s3d-preview__notice" role="status"><Icon name="play" />Playing from “{partTitle}”. The automatic player did the steps before it.
          <button type="button" className="s3d-link" onClick={onFromStart}>Play from the start</button></div>
      ) : start ? (
        <div className="s3d-preview__notice" role="status"><Icon name="warn" />The preview cannot start at “{partTitle}”, so it plays from the start. {start.error}
          <button type="button" className="s3d-link" onClick={onFromStart}>Dismiss</button></div>
      ) : null}
    </PreviewPlayer>
  );
};
