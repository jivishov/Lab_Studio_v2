import { useMemo } from "react";
import type { CatalogueTechnique } from "../../experiment/catalogue";
import type { DocumentPart } from "../../experiment/document";
import type { ContentsMaterial, ContentsMaterialKind } from "../../experiment/partChoices";
import { Icon } from "../../ui/Icon";
import { ProvenanceChip } from "../../ui/ProvenanceChip";
import { CommitField, Section } from "../Inspector";
import { Thumbnail } from "../LibraryPanel";
import { capital, confirmConnection, connectResult, disconnectResult, kindName, liquidLooks, sameLiquidLater, setContentsMaterial, setProductMaterial, setWord } from "./experimentEdits";
import { plural } from "./experimentFlowModel";
import {
  choicesFor, connectionRowText, needPoints, needText, resultFor, resultPoints, resultProvenance, type NeedPoint, type ResultChoice,
} from "./partConnections";
import { chooseForJob, jobRows, listText, type JobRow } from "./partEquipment";
import { amountText, contentsFill, lookFill, lookName, materialRows, wordRows, type ContentsMaterialRow, type ProductMaterialRow, type WordRow } from "./partMaterials";
import type { ExperimentController } from "./useExperimentDraft";

/**
 * The experiment inspector's sections about what a part works with (stage S10 of the composable 3D plan,
 * 2026-11-11): which bench item does each job, what its vessels start with, the words its steps use, and the results
 * it reads from parts before it. Each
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

/** Each job of the part and the bench item doing it, with a list wherever another bench item or kind could do it. */
export const EquipmentSection = ({ experiment, part, entry, titleOf }: {
  experiment: ExperimentController; part: DocumentPart; entry: CatalogueTechnique; titleOf: (instanceId: string) => string;
}) => {
  const rows = jobRows(experiment.document, part.instanceId, entry, titleOf);
  const choosing = rows.filter((row) => row.choices).length;
  return (
    <Section title="Equipment">
      <p className="s3d-small">
        {choosing
          ? `${plural(choosing, "job")} of ${rows.length} can be done by another bench item, one an earlier part uses among them, or a new one. Nothing else on the bench could do the others.`
          : "Nothing else on the bench could do these jobs, so there is nothing to choose."}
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
  const { catalogue } = experiment;
  // The later parts that hold the same liquid take a change too (S12 friction 3), so the sample is named once.
  const along = catalogue ? [...new Set(sameLiquidLater(experiment.document, part.instanceId, input, catalogue).map((later) => titleOf(later.part.instanceId)))] : [];
  const set = (label: string, next: ContentsMaterial) =>
    experiment.edit(along.length ? `${label}, here and in ${listText(along)}` : label, (document) => setContentsMaterial(document, part.instanceId, input, next, catalogue));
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
      {along.length ? <p className="s3d-small">The same liquid in {listText(along)} changes with it.</p> : null}
      {row.changed ? (
        <button type="button" className="s3d-link" onClick={() => set(`Give ${input.label} the part's own material back`, input.defaultValue)}>
          Use the part's own: {input.defaultValue.label}
        </button>
      ) : null}
    </div>
  );
};

/**
 * What the part's steps make, by name (stage S12, gap 1 in `evidence/C3D_S12_GAPS.md`): the student reads it on the
 * mixture and on the solid they collect. Its look stays the steps' own, since the colour resolvers know looks, not
 * substances.
 */
const ProductView = ({ experiment, part, row }: { experiment: ExperimentController; part: DocumentPart; row: ProductMaterialRow }) => {
  const { input, value } = row;
  const set = (name: string, label = `Call ${input.label} ${name.trim()}`) =>
    experiment.edit(label, (document) => setProductMaterial(document, part.instanceId, input, name));
  return (
    <div className="s3d-material">
      <div className="s3d-material__head">{capital(input.label)}</div>
      <CommitField label="Name" value={value.substance} onCommit={(name) => set(name)} />
      <p className="s3d-small">The part's steps make it, and the student reads this name on it. It looks the way the steps draw any precipitate.</p>
      {row.changed ? (
        <button type="button" className="s3d-link" onClick={() => set(input.defaultValue.substance, `Give ${input.label} the part's own name back`)}>
          Use the part's own: {input.defaultValue.substance}
        </button>
      ) : null}
    </div>
  );
};

/**
 * What the part's vessels start with: a name, a kind the steps handle and a look the liquid colour resolver draws;
 * and what its steps make, by name. Nothing to show, no section.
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
      {products.map((row) => <ProductView key={row.input.id} experiment={experiment} part={part} row={row} />)}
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

/** A result's place in the list of choices: the part that records it and the result's name. */
const choiceValue = (from: ResultChoice["from"]) => JSON.stringify([from.part, from.output]);

/**
 * The provenance chip a value the part reads takes: its result's when it is connected, "Teacher setting" when a name
 * was typed, with "default" when that name is the parts library's stand-in that nobody chose.
 */
export const SourceChips = ({ experiment, point }: { experiment: ExperimentController; point: NeedPoint }) => {
  const { document, catalogue } = experiment;
  const result = point.from && catalogue ? resultFor(document, point.from, catalogue) : undefined;
  return (
    <>
      {result ? <ProvenanceChip kind={resultProvenance(result.kind)} /> : point.typed ? <ProvenanceChip kind="teacher" /> : null}
      {!result && point.standIn ? <span className="s3d-small">default</span> : null}
    </>
  );
};

/**
 * One value the part reads, as a plain row: where it comes from, the provenance chip the value takes (its result's),
 * a guess to confirm, and a list of the results that fit, nearest part first.
 */
const ConnectionRow = ({ experiment, part, partTitle, point, titleOf }: {
  experiment: ExperimentController; part: DocumentPart; partTitle: string; point: NeedPoint; titleOf: (instanceId: string) => string;
}) => {
  const { document, catalogue } = experiment;
  if (!catalogue) return null;
  const { need } = point;
  const choices = choicesFor(document, part.instanceId, need, catalogue);
  const current = point.from ? choiceValue(point.from) : "";
  const result = point.from ? resultFor(document, point.from, catalogue) : undefined;
  // A connection the list would not offer (an older document) stays shown, so the list never lies about it.
  const listed = point.from && result && !choices.some((choice) => choiceValue(choice.from) === current) ? [{ from: point.from, result }, ...choices] : choices;
  const id = `xconn-${part.instanceId}-${need.slot}`;
  const choose = (value: string) => {
    if (!value) {
      experiment.edit(`Disconnect ${need.label} in ${partTitle}`, (current) => disconnectResult(current, part.instanceId, need.slot));
      return;
    }
    const [from, output] = JSON.parse(value) as [string, string];
    experiment.edit(`Connect ${need.label} in ${partTitle} to ${titleOf(from)}`, (current) => connectResult(current, part.instanceId, need.slot, { part: from, output }, catalogue));
  };
  return (
    <li className="s3d-conn">
      <span className="s3d-conn__text">{connectionRowText(point, titleOf)}</span>
      <span className="s3d-conn__chips">
        <SourceChips experiment={experiment} point={point} />
        {point.guess ? <span className="s3d-chip s3d-chip--warn">Guess</span> : null}
        {point.guess ? (
          <button type="button" className="s3d-link" onClick={() => experiment.edit(`Confirm ${need.label} in ${partTitle}`, (current) => confirmConnection(current, part.instanceId, need.slot))}>
            Confirm
          </button>
        ) : null}
      </span>
      <div className="s3d-field">
        <label htmlFor={id}>Comes from</label>
        <select id={id} value={current} onChange={(event) => choose(event.target.value)}>
          <option value="">Not connected</option>
          {listed.map((choice) => (
            <option key={choiceValue(choice.from)} value={choiceValue(choice.from)}>{capital(choice.result.label)} · {titleOf(choice.from.part)}</option>
          ))}
        </select>
      </div>
      {point.guess ? <p className="s3d-small">The Studio chose this because more than one earlier result fits. Confirm it, or choose another.</p> : null}
      {!choices.length ? <p className="s3d-small">No part before this one records {needText(need)}. Add one earlier in the run, or move this part later.</p> : null}
    </li>
  );
};

/**
 * The results the part reads from parts before it, each a plain row with a list to change it, and the results it
 * records that a later part can read, with the parts that read them. The canvas shows the same connections as lines
 * between the cards' points. Nothing to read or record, no section.
 */
export const ConnectionsSection = ({ experiment, part, partTitle, titleOf }: {
  experiment: ExperimentController; part: DocumentPart; partTitle: string; titleOf: (instanceId: string) => string;
}) => {
  const { document, catalogue } = experiment;
  if (!catalogue) return null;
  const needs = needPoints(document, part.instanceId, catalogue);
  const results = resultPoints(document, part.instanceId, catalogue);
  if (!needs.length && !results.length) return null;
  return (
    <Section title="Connections">
      {needs.length ? (
        <>
          <p className="s3d-small">What this part reads from parts before it. On the canvas, drag from a result to the value that reads it.</p>
          <ul className="s3d-conns">
            {needs.map((point) => <ConnectionRow key={point.need.slot} experiment={experiment} part={part} partTitle={partTitle} point={point} titleOf={titleOf} />)}
          </ul>
        </>
      ) : null}
      {results.length ? (
        <>
          <div className="s3d-eyebrow">Records</div>
          <ul className="s3d-conns">
            {results.map(({ result, readBy }) => (
              <li className="s3d-conn" key={result.name}>
                <span className="s3d-conn__text">
                  {capital(result.label)}: {readBy.length ? `read by ${listText([...new Set(readBy.map((reader) => titleOf(reader.part)))])}` : "no later part reads it"}
                </span>
                <span className="s3d-conn__chips"><ProvenanceChip kind={resultProvenance(result.kind)} /></span>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </Section>
  );
};
