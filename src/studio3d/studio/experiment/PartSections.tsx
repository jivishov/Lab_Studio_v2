import { useMemo } from "react";
import type { CatalogueTechnique } from "../../experiment/catalogue";
import type { DocumentPart } from "../../experiment/document";
import type { ContentsMaterial, ContentsMaterialKind } from "../../experiment/partChoices";
import { Icon } from "../../ui/Icon";
import { CommitField, Section } from "../Inspector";
import { Thumbnail } from "../LibraryPanel";
import { capital, kindName, liquidLooks, setContentsMaterial, setWord } from "./experimentEdits";
import { plural } from "./experimentFlowModel";
import { chooseForJob, jobRows, type JobRow } from "./partEquipment";
import { amountText, contentsFill, lookFill, lookName, materialRows, wordRows, type ContentsMaterialRow, type WordRow } from "./partMaterials";
import type { ExperimentController } from "./useExperimentDraft";

/**
 * The experiment inspector's sections about what a part works with (stage S10 of the composable 3D plan,
 * 2026-11-11): which bench item does each job, what its vessels start with, and the words its steps use. Each
 * change is one labelled `edit`; a change the edits refuse says why in the experiment's message line and changes
 * nothing.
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

/** One of the part's contents materials: its name, kind and look, and the bench items it starts in. */
const MaterialView = ({ experiment, part, row, titleOf }: { experiment: ExperimentController; part: DocumentPart; row: ContentsMaterialRow; titleOf: (instanceId: string) => string }) => {
  const looks = useMemo(liquidLooks, []);
  const { input, value } = row;
  const id = `xmat-${part.instanceId}-${input.id}`;
  const set = (label: string, next: ContentsMaterial) => experiment.edit(label, (document) => setContentsMaterial(document, part.instanceId, input, next));
  return (
    <div className="s3d-material">
      <div className="s3d-material__head"><span className="s3d-swatch" style={{ background: lookFill(value) }} aria-hidden="true" />{capital(input.label)}</div>
      <CommitField label="Name" value={value.label} onCommit={(label) => set(`Call ${input.label} ${label.trim()}`, { ...value, label })} />
      <div className="s3d-material__pair">
        {input.accepts.length > 1 ? (
          <div className="s3d-field">
            <label htmlFor={`${id}-kind`}>Kind</label>
            <select id={`${id}-kind`} value={value.kind ?? input.accepts[0]}
              onChange={(event) => set(`Make ${input.label} a ${event.target.value}`, { ...value, kind: event.target.value as ContentsMaterialKind })}>
              {input.accepts.map((kind) => <option key={kind} value={kind}>{kind}</option>)}
            </select>
          </div>
        ) : null}
        <div className="s3d-field">
          <label htmlFor={`${id}-look`}>Look</label>
          <select id={`${id}-look`} value={value.visualState ?? ""}
            onChange={(event) => set(`Make ${input.label} look ${lookName(event.target.value)}`, { ...value, visualState: event.target.value })}>
            {value.visualState ? null : <option value="">The Studio's choice</option>}
            {looks.map((look) => <option key={look} value={look}>{lookName(look)}</option>)}
          </select>
        </div>
      </div>
      <ul className="s3d-eq-list">
        {row.holders.map((holder) => {
          const fill = holder.from || holder.empty ? undefined : contentsFill(holder.item);
          const what = holder.from ? `holds what “${titleOf(holder.from)}” leaves in it`
            : holder.empty ? "empty; fill it on the starting bench" : `${amountText(experiment.document, holder.item)} · ${holder.item.contents.label}`;
          return (
            <li key={holder.benchId}>
              <button type="button" className="s3d-eq-list__button" title="Show it on the starting bench" onClick={() => experiment.setSelection({ kind: "item", id: holder.benchId })}>
                {fill ? <span className="s3d-swatch" style={{ background: fill }} aria-hidden="true" /> : <Icon name="beaker" size={12} />}
                <span>{holder.item.label}<br /><span className="s3d-small">{what}</span></span>
              </button>
            </li>
          );
        })}
      </ul>
      {row.changed ? (
        <button type="button" className="s3d-link" onClick={() => set(`Give ${input.label} the part's own material back`, input.defaultValue)}>
          Use the part's own: {input.defaultValue.label}
        </button>
      ) : null}
    </div>
  );
};

/**
 * What the part's vessels start with: a name, a kind the steps handle and a look the liquid colour resolver draws.
 * What the steps make is shown, not chosen: the colour resolvers know looks, not substances, so a new product is
 * content for the parts library. Nothing to show, no section.
 */
export const MaterialsSection = ({ experiment, part, entry, titleOf }: {
  experiment: ExperimentController; part: DocumentPart; entry: CatalogueTechnique; titleOf: (instanceId: string) => string;
}) => {
  const { contents, products } = materialRows(experiment.document, part.instanceId, entry);
  if (!contents.length && !products.length) return null;
  return (
    <Section title="Materials" defaultOpen={false}>
      {contents.length ? <p className="s3d-small">What the part's vessels start with. The looks are the ones the Studio can draw; a new one is added to the parts library, not here.</p> : null}
      {contents.map((row) => <MaterialView key={row.input.id} experiment={experiment} part={part} row={row} titleOf={titleOf} />)}
      {products.map(({ input, value }) => (
        <p className="s3d-small" key={input.id}>{capital(input.label)}: {value.substance}. The part's steps make it, so it is not chosen here.</p>
      ))}
    </Section>
  );
};

const WordView = ({ experiment, part, row }: { experiment: ExperimentController; part: DocumentPart; row: WordRow }) => {
  const { word } = row;
  const change = (text: string) => experiment.edit(
    text.trim() && text.trim() !== word.defaultValue ? `Change ${word.label} to “${text.trim()}”` : `Give ${word.label} the part's own wording back`,
    (document) => setWord(document, part.instanceId, word, text),
  );
  return (
    <div className="s3d-word">
      <CommitField label={capital(word.label)} value={row.text} multiline={word.defaultValue.length > 60} onCommit={change} />
      <p className="s3d-small">
        {row.changed ? <>The part's own: “{word.defaultValue}”. <button type="button" className="s3d-link" onClick={() => change("")}>Use it</button></> : "The part's own wording."}
      </p>
    </div>
  );
};

/** The words the part's steps use, each with the part's own; the step text and the preview follow a change. */
export const WordingSection = ({ experiment, part, entry }: { experiment: ExperimentController; part: DocumentPart; entry: CatalogueTechnique }) => {
  const rows = wordRows(experiment.document, part.instanceId, entry);
  if (!rows.length) return null;
  return (
    <Section title="Wording" defaultOpen={false}>
      <p className="s3d-small">The words the part's steps use. Left empty, a word goes back to the part's own.</p>
      {rows.map((row) => <WordView key={row.word.id} experiment={experiment} part={part} row={row} />)}
    </Section>
  );
};
