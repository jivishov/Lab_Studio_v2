import type { ProcessNode } from "../../domain/types";
import type { Lab3DPartLabel } from "../experiment/types";

/** Steps shown under each part on an experiment's intro; the rest are counted. */
const JOURNEY_PER_PART = 4;

/**
 * An experiment's intro journey (D8, "E0 design" §4): each part's heading, then its first steps in run order. Both
 * a shipped experiment's intro (`Lab3DRoute`) and a shared one's (`SharedExperimentRoute`, stage S13) show it.
 */
export const PartJourney = ({ parts, nodes, partOf }: {
  parts: readonly { instanceId: string; title: string }[];
  nodes: readonly ProcessNode[];
  partOf: ReadonlyMap<string, Lab3DPartLabel>;
}) => (
  <>
    {parts.map((part, partIndex) => {
      const steps = nodes.map((node, index) => ({ node, index })).filter(({ node }) => partOf.get(node.id)?.index === partIndex + 1);
      return (
        <section key={part.instanceId} className="s3d-journey-part" aria-label={`Part ${partIndex + 1}: ${part.title}`}>
          <h2 className="s3d-journey-part__title">Part {partIndex + 1} · {part.title}</h2>
          <ol className="s3d-journey">
            {steps.slice(0, JOURNEY_PER_PART).map(({ node, index }) => <li key={node.id}><b>{index + 1}</b>{node.title}</li>)}
            {steps.length > JOURNEY_PER_PART ? <li className="s3d-journey__more">and {steps.length - JOURNEY_PER_PART} more</li> : null}
          </ol>
        </section>
      );
    })}
  </>
);
