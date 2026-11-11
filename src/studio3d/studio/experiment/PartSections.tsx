import type { CatalogueTechnique } from "../../experiment/catalogue";
import type { DocumentPart } from "../../experiment/document";
import { Icon } from "../../ui/Icon";
import { Section } from "../Inspector";
import { Thumbnail } from "../LibraryPanel";
import { capital, kindName } from "./experimentEdits";
import { plural } from "./experimentFlowModel";
import { chooseForJob, jobRows, type JobRow } from "./partEquipment";
import type { ExperimentController } from "./useExperimentDraft";

/**
 * The experiment inspector's sections about what a part works with (stage S10 of the composable 3D plan,
 * 2026-11-11): which bench item does each job. Each change is one labelled `edit`; a change the edits refuse says
 * why in the experiment's message line and changes nothing.
 */

const JobRowView = ({ experiment, part, row, titleOf }: { experiment: ExperimentController; part: DocumentPart; row: JobRow; titleOf: (instanceId: string) => string }) => {
  const current = `item:${row.benchId}`;
  const choices = row.choices && !row.choices.some((choice) => choice.value === current)
    ? [{ value: current, label: row.item?.label ?? row.benchId }, ...row.choices]
    : row.choices;
  const choose = (value: string) => {
    const label = choices?.find((choice) => choice.value === value)?.label ?? value;
    const what = value.startsWith("new:") ? `a new ${kindName(value.slice(4))}` : label.split(" · ")[0];
    experiment.edit(`Use ${what} for ${row.job.label}`, (document) => chooseForJob(document, part.instanceId, row.job, value));
  };
  const kind = row.item ? kindName(row.item.definitionId) : undefined;
  const id = `xjob-${part.instanceId}-${row.job.itemId}`;
  return (
    <li className="s3d-job">
      {row.item ? (
        <button type="button" className="s3d-job__thumb" title="Show it on the starting bench" aria-label={`Show ${row.item.label} on the starting bench`}
          onClick={() => experiment.setSelection({ kind: "item", id: row.benchId })}>
          <Thumbnail definitionId={row.item.definitionId} size={32} />
        </button>
      ) : <Icon name="warn" />}
      <div className="s3d-job__body s3d-field">
        <label htmlFor={id}>{capital(row.job.label)}</label>
        {choices ? (
          <select id={id} value={current} onChange={(event) => choose(event.target.value)}>
            {choices.map((choice) => <option key={choice.value} value={choice.value}>{choice.label}</option>)}
          </select>
        ) : (
          <output id={id} className="s3d-job__item">
            {row.item?.label ?? row.benchId}
            {kind && row.item && row.item.label.toLowerCase() !== kind.toLowerCase() ? <span className="s3d-small"> · {kind}</span> : null}
          </output>
        )}
        {row.sharedWith.length ? (
          <span className="s3d-job__shared"><Icon name="link" size={12} />Shared with {row.sharedWith.map(titleOf).join(", ")}</span>
        ) : null}
      </div>
    </li>
  );
};

/** Each job of the part and the bench item doing it, with a list wherever the parts library allows another kind. */
export const EquipmentSection = ({ experiment, part, entry, titleOf }: {
  experiment: ExperimentController; part: DocumentPart; entry: CatalogueTechnique; titleOf: (instanceId: string) => string;
}) => {
  const rows = jobRows(experiment.document, part.instanceId, entry, titleOf);
  const choosing = rows.filter((row) => row.choices).length;
  return (
    <Section title="Equipment">
      <p className="s3d-small">
        {choosing
          ? `${plural(choosing, "job")} of ${rows.length} can be done by another bench item or another kind of equipment. The others take one kind only.`
          : "Each job here takes one kind of equipment only, so there is nothing to choose."}
      </p>
      <ul className="s3d-jobs">
        {rows.map((row) => <JobRowView key={row.job.itemId} experiment={experiment} part={part} row={row} titleOf={titleOf} />)}
      </ul>
    </Section>
  );
};
