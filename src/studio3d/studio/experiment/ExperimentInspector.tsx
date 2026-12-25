import { useEffect, useMemo, useState, type ReactNode } from "react";
import { equipmentById } from "../../../equipment/catalog";
import { catalogueTechnique, type CatalogueTechnique } from "../../experiment/catalogue";
import type { DocumentLabStep, DocumentPart, DocumentSetupField, ExperimentDocument } from "../../experiment/document";
import { Icon } from "../../ui/Icon";
import { ProvenanceChip } from "../../ui/ProvenanceChip";
import { StartingInventory, StartingItemInspector, type StartingBenchSource } from "../BenchSetupView";
import { CommitField, InspectorShell, Section, type InspectorTab } from "../Inspector";
import { Thumbnail } from "../LibraryPanel";
import { SlotControl, SlotField } from "../SetupSlotsForm";
import {
  addRule, exposeValue, followField, movePart, moveSetupField, removeBenchItem, removePart, removeRule, removeStepGroup, renamePart, setExperimentId, setExperimentInfo, setFieldWords, setSetupField, slugOf,
  startingValue, startWorkingOut, stopWorkingOut, unexposeValue, unusedBenchItems, workOutFrom, type FieldWords, type SetupFieldText,
} from "./experimentEdits";
import { RunStatusChip } from "./ExperimentFlow";
import { FormulaSection } from "./FormulaSection";
import { ConnectionsSection, EquipmentSection, MaterialsSection, WordingSection } from "./PartSections";
import { checkItems, plural, runCards, runVerdict, type CheckItem, type RunCard } from "./experimentFlowModel";
import { sharedItems } from "./partEquipment";
import { changeValue, fieldUses, followableFields, limitsText, parseValue, partValueRows, rowText, workedOutView, type PartValueRow, type WorkedOutView } from "./partValues";
import type { ExperimentController } from "./useExperimentDraft";

/**
 * The inspector in experiment mode (stage S09 of the composable 3D plan, 2026-11-10; handoff §4.7 with a part where
 * the technique inspector has a step). Selected: a part's title, values, connections and equipment, a group of lab steps, or a
 * starting bench item (the starting bench's own inspector, with the jobs the item does); with nothing selected, the
 * run in order, or in the Starting bench view every item on the bench and the shelf. Setup: what the experiment is for, and the "Before you start" page. Checks:
 * everything the last build and automatic run said. Every change is one labelled `edit`, and a value is shown with
 * the same field pieces as the technique's setup form.
 */
type Toast = (text: string, action?: { label: string; run: () => void }) => void;

const lines = (text: string) => text.split("\n").map((line) => line.trim()).filter(Boolean);

/**
 * A value's control that takes what was typed once, when the field is left or a choice is made, and only when it
 * is a value of the right kind inside its limits; otherwise it says what is wanted and changes nothing.
 */
const CommittedValue = ({ id, value, valueType, allowedValues, text, onCommit }: {
  id: string;
  value: PartValueRow["value"];
  valueType: PartValueRow["valueType"];
  allowedValues?: PartValueRow["allowedValues"];
  text: SetupFieldText;
  onCommit: (value: number | string | boolean) => void;
}) => {
  const shown = value === undefined ? "" : String(value);
  const [draft, setDraft] = useState(shown);
  const [error, setError] = useState<string>();
  useEffect(() => { setDraft(shown); setError(undefined); }, [shown]);
  const take = (input: string) => {
    if (input === shown) { setError(undefined); return; }
    const parsed = parseValue(input, { valueType, ...(allowedValues ? { allowedValues } : {}), text });
    if ("error" in parsed) { setError(parsed.error); return; }
    setError(undefined);
    onCommit(parsed.value);
  };
  const list = Boolean(allowedValues?.length) || valueType === "boolean";
  return (
    <>
      <SlotControl id={id} mode={valueType === "number" ? "numeric" : valueType === "boolean" ? "boolean" : "text"} {...(allowedValues ? { allowedValues } : {})}
        value={draft} {...(text.unit ? { unit: text.unit } : {})} {...(list && value === undefined ? { placeholder: "No value yet" } : {})}
        onChange={(next) => { setDraft(next); if (list) take(next); }} {...(list ? {} : { onBlur: () => take(draft) })} />
      {error ? <p className="s3d-field__error" role="alert">{error}</p> : null}
    </>
  );
};

/**
 * A value shown, not typed: a name the Studio gives, or a value worked out from a field. (A record the part reads
 * from an earlier part is in the Connections section.)
 */
const ReadOnlyValue = ({ id, value, unit }: { id: string; value: PartValueRow["value"]; unit?: string }) => (
  <output id={id} className="s3d-input s3d-input--readonly">
    <span className={typeof value === "string" ? "s3d-mono" : undefined}>{value === undefined ? "No value" : String(value)}</span>
    {unit ? <span className="s3d-input__unit s3d-mono">{unit}</span> : null}
  </output>
);

/**
 * A number value worked out from a number field on the "Before you start" page plus an amount (S09's question 2,
 * built in S10): the intro pours 1 mL under the sample's line, so its pour is the line minus 1 mL and follows it.
 */
const WorkOutFrom = ({ experiment, part, row }: { experiment: ExperimentController; part: DocumentPart; row: PartValueRow }) => {
  const fields = experiment.document.setup.filter((field) => field.kind === "number");
  const [fieldId, setFieldId] = useState(row.field?.id ?? fields[0]?.id ?? "");
  const [amount, setAmount] = useState(String(row.offset ?? 0));
  if (!fields.length) return null;
  const chosen = fields.find((field) => field.id === fieldId) ?? fields[0];
  const id = `xwork-${part.instanceId}-${row.slot}`;
  const apply = () => {
    const offset = amount.trim() ? Number(amount) : 0;
    const how = offset ? ` ${offset < 0 ? "minus" : "plus"} ${Math.abs(offset)}` : "";
    experiment.edit(`Work ${rowText(row).label} out from ${chosen.label}${how}`, (current) => workOutFrom(current, part.instanceId, row.slot, chosen.id, offset, row.place ?? "values"));
  };
  return (
    <details className="s3d-workout">
      <summary>Work it out from a “Before you start” value</summary>
      <div className="s3d-workout__row">
        <select id={`${id}-field`} aria-label="The value it follows" value={chosen.id} onChange={(event) => setFieldId(event.target.value)}>
          {fields.map((field) => <option key={field.id} value={field.id}>{field.label}</option>)}
        </select>
        <span>plus</span>
        <input id={`${id}-amount`} type="number" step="any" aria-label="Amount to add; a minus amount takes away" value={amount} onChange={(event) => setAmount(event.target.value)} />
        <button type="button" className="s3d-button" onClick={apply}>Apply</button>
      </div>
      <p className="s3d-small">A minus amount takes away: the intro's pour is the sample's line minus 1 mL.</p>
    </details>
  );
};

/**
 * A value set from a field already on the "Before you start" page, as the field holds it (S11 friction 12): two parts
 * that read one value follow one field, where ticking "The teacher can change this before class" in the second part
 * would make a second field.
 */
const FollowField = ({ experiment, part, partTitle, row }: { experiment: ExperimentController; part: DocumentPart; partTitle: string; row: PartValueRow }) => {
  const fields = followableFields(experiment.document, row);
  if (!fields.length) return null;
  const label = rowText(row).label;
  const follow = (fieldId: string) => {
    const field = fields.find((entry) => entry.id === fieldId);
    if (field) experiment.edit(`Set ${label} of ${partTitle} from ${field.label}`, (current) => followField(current, part.instanceId, row.slot, field.id, row.place ?? "values"));
  };
  return (
    <label className="s3d-follow">
      <span>Same as a field on the page</span>
      <select value="" onChange={(event) => follow(event.target.value)}>
        <option value="">Choose a field…</option>
        {fields.map((field) => <option key={field.id} value={field.id}>{field.label}</option>)}
      </select>
    </label>
  );
};

const ValueRowView = ({ experiment, part, partTitle, row, aside }: {
  experiment: ExperimentController; part: DocumentPart; partTitle: string; row: PartValueRow; aside?: ReactNode;
}) => {
  const { edit } = experiment;
  const text = rowText(row);
  const id = `xvalue-${part.instanceId}-${row.slot}`;
  const unit = text.unit ? ` ${text.unit}` : "";
  // A value the "Before you start" page sets with an offset follows that field and is changed there.
  const derived = Boolean(row.field) && row.offset !== undefined;
  const editable = row.role === "setting" && !derived;
  const cannotShow = row.role === "name" ? "The Studio names this record; nobody types it."
      : row.valueType === "boolean" ? "A yes-or-no value cannot go on the “Before you start” page."
        : row.value === undefined ? "Give it a value first." : undefined;
  const others = row.sharedUses ? ` The same field sets ${plural(row.sharedUses, "other value")}.` : "";
  const hint = row.role === "name" ? "The Studio names this record; nobody types it."
      : derived ? `Worked out from “${row.field!.label}” on the “Before you start” page: ${row.offset! < 0 ? "minus" : "plus"} ${Math.abs(row.offset!)}${unit}.${others}`
        : [row.field ? `Set on the “Before you start” page as “${row.field.label}”.${others}` : undefined, text.help, limitsText(text)].filter(Boolean).join(" ");
  const commit = (value: number | string | boolean) => edit(
    row.field ? `Set ${row.field.label} to ${String(value)}${unit}` : `Set ${text.label} of ${partTitle} to ${String(value)}${unit}`,
    (current) => changeValue(current, part.instanceId, row, value),
  );
  const place = row.place ?? "values";
  const show = (on: boolean) => (on
    ? edit(`Show ${text.label} before class`, (current) => exposeValue(current, part.instanceId, row.slot, text, place))
    : edit(`Keep ${text.label} fixed`, (current) => unexposeValue(current, part.instanceId, row.slot, place)));
  return (
    <SlotField fieldId={id} label={text.label} slotId={row.slot} {...(aside ? { aside } : {})} {...(hint ? { hint } : {})}>
      {editable
        ? <CommittedValue id={id} value={row.value} valueType={row.valueType} {...(row.allowedValues ? { allowedValues: row.allowedValues } : {})} text={text} onCommit={commit} />
        : <ReadOnlyValue id={id} value={row.value} {...(text.unit ? { unit: text.unit } : {})} />}
      <label className="s3d-xcheck" title={!row.field ? cannotShow : undefined}>
        <input type="checkbox" checked={Boolean(row.field)} disabled={!row.field && Boolean(cannotShow)} onChange={(event) => show(event.target.checked)} />
        <span>The teacher can change this before class</span>
      </label>
      <FollowField experiment={experiment} part={part} partTitle={partTitle} row={row} />
      {row.role === "setting" && row.valueType === "number" ? <WorkOutFrom experiment={experiment} part={part} row={row} /> : null}
    </SlotField>
  );
};

/**
 * A setting the experiment may work out from amounts (stage S17, 2026-11-20; Emil's yes to
 * `proposals/C3D_WORKED_OUT_MASS_DESIGN.md`): a switch; with it on, the amounts as value rows and the setting shown,
 * not typed, as they give it, or the sentence saying why they give nothing; with it off, the setting's own row. Both
 * carry the "Teacher setting" chip, since both are settings on the teacher's page, and the words beside it say which.
 * Turning it on removes a typed value, a step the undo list names with that value; turning it off types the last
 * worked-out value, so nothing jumps, and keeps the amounts.
 */
const WorkedOutSetting = ({ experiment, part, partTitle, row, view, entry }: {
  experiment: ExperimentController; part: DocumentPart; partTitle: string; row: PartValueRow; view: WorkedOutView; entry: CatalogueTechnique;
}) => {
  const { edit } = experiment;
  const text = rowText(row);
  const unit = text.unit ? ` ${text.unit}` : "";
  const id = `xvalue-${part.instanceId}-${row.slot}`;
  const mass = view.result.ok ? view.result.massG : undefined;
  const fallback = startingValue(entry, { id: row.slot });
  const keep = mass ?? (typeof fallback === "number" ? fallback : undefined);
  const turnOn = () => edit(`Work out the precipitate mass of ${partTitle} from amounts${view.typed !== undefined ? ` (it was ${view.typed}${unit}, typed)` : ""}`,
    (current) => startWorkingOut(current, part.instanceId, row.slot, view.starting));
  const turnOff = () => keep !== undefined
    && edit(`Type the precipitate mass of ${partTitle} (${keep}${unit})`, (current) => stopWorkingOut(current, part.instanceId, row.slot, keep));
  const chip = (words: string) => <><ProvenanceChip kind="teacher" studio /> {words}</>;
  return (
    <>
      <label className="s3d-xcheck">
        <input type="checkbox" checked={view.on} disabled={view.on && keep === undefined} onChange={(event) => (event.target.checked ? turnOn() : turnOff())} />
        <span>Work the mass out from amounts</span>
      </label>
      {view.on ? (
        <>
          {view.amounts.map((amount) => <ValueRowView key={amount.slot} experiment={experiment} part={part} partTitle={partTitle} row={amount} />)}
          <SlotField fieldId={id} label={text.label} slotId={row.slot} aside={chip(view.words)} {...(limitsText(text) ? { hint: limitsText(text) } : {})}>
            <ReadOnlyValue id={id} value={mass} {...(text.unit ? { unit: text.unit } : {})} />
            {!view.result.ok ? <p className="s3d-field__error" role="alert">{view.result.reason}</p> : null}
          </SlotField>
        </>
      ) : (
        <>
          <ValueRowView experiment={experiment} part={part} partTitle={partTitle} row={row} aside={chip("typed")} />
          {view.held && mass !== undefined && view.typed !== undefined && mass !== view.typed ? (
            <div className="s3d-diag is-warning">
              <Icon name="warn" />
              <div>
                <p>The amounts kept for this part work out to {mass}{unit}; the typed {view.typed}{unit} is used.</p>
                <button type="button" className="s3d-button" onClick={turnOn}>Use the worked-out mass</button>
              </div>
            </div>
          ) : null}
        </>
      )}
    </>
  );
};

const PartInspector = ({ experiment, card, cards, onToast, onPreview }: {
  experiment: ExperimentController; card: RunCard; cards: RunCard[]; onToast: Toast; onPreview?: (instanceId: string) => void;
}) => {
  const { document, edit, catalogue, check } = experiment;
  const part = document.parts.find((candidate) => candidate.instanceId === card.id);
  if (!part) return null;
  const index = document.parts.indexOf(part);
  const entry = catalogue ? catalogueTechnique(catalogue, part.part) : undefined;
  const technique = check?.techniques.get(part.instanceId);
  const rows = entry && technique ? partValueRows(document, part.instanceId, entry, technique) : undefined;
  const worked = entry ? workedOutView(document, part.instanceId, entry) : undefined;
  const titleOf = (instanceId: string) => cards.find((candidate) => candidate.id === instanceId)?.title ?? instanceId;
  const settings = rows?.filter((row) => row.role === "setting") ?? [];
  // The values the part reads from earlier parts are in the Connections section, not here.
  const records = rows?.filter((row) => row.role === "name") ?? [];
  const remove = () => {
    if (edit(`Remove ${card.title}`, (current) => removePart(current, part.instanceId, catalogue), { selection: undefined })) {
      onToast(`Removed ${card.title}.`, { label: "Undo", run: experiment.undo });
    }
  };
  return (
    <>
      <div className="s3d-eyebrow">Part · {card.eyebrow}</div>
      <div className="s3d-ins-title">{card.title}</div>
      <div className="s3d-chips">
        {card.steps !== undefined ? <span className="s3d-chip s3d-chip--neutral">{plural(card.steps, "step")}</span> : null}
        <RunStatusChip status={card.status} />
      </div>
      {card.status.reason && (card.status.tone === "err" || card.status.tone === "warn") ? (
        <div className={`s3d-diag is-${card.status.tone === "err" ? "fail" : "warning"}`}><Icon name={card.status.tone === "err" ? "x" : "warn"} /><div>{card.status.reason}</div></div>
      ) : null}
      {card.capacity?.map((text) => <div className="s3d-diag is-warning" key={text}><Icon name="warn" /><div>{text}</div></div>)}
      <Section title="Part">
        <CommitField label="Title on the step cards" value={part.title ?? ""}
          onCommit={(title) => edit(title.trim() ? `Rename ${card.title} to ${title.trim()}` : `Give ${card.title} its own title back`, (current) => renamePart(current, part.instanceId, title))} />
        <p className="s3d-small">Left empty, the part keeps its own title{technique ? `: “${technique.title}”` : ""}.</p>
        <div className="s3d-row">
          <button type="button" className="s3d-button" disabled={index === 0}
            onClick={() => edit(`Move ${card.title} earlier`, (current) => movePart(current, part.instanceId, index - 1, catalogue))}><Icon name="chevron-up" />Earlier</button>
          <button type="button" className="s3d-button" disabled={index === document.parts.length - 1}
            onClick={() => edit(`Move ${card.title} later`, (current) => movePart(current, part.instanceId, index + 1, catalogue))}><Icon name="chevron-down" />Later</button>
        </div>
      </Section>
      <Section title="Values">
        {!entry ? <p className="s3d-small">Reading the parts library…</p>
          : !rows ? <p className="s3d-small">{check?.refusals.has(part.instanceId) ? "This part could not be made, so its values cannot be shown." : "Making the part…"}</p>
            : (
              <div className="s3d-setup-form">
                {settings.length === 0 ? <p className="s3d-small">This part has no values to set.</p> : null}
                {settings.map((row) => (row.slot === worked?.slot && entry
                  ? <WorkedOutSetting key={row.slot} experiment={experiment} part={part} partTitle={card.title} row={row} view={worked} entry={entry} />
                  : <ValueRowView key={row.slot} experiment={experiment} part={part} partTitle={card.title} row={row} />))}
                {records.map((row) => <ValueRowView key={row.slot} experiment={experiment} part={part} partTitle={card.title} row={row} />)}
              </div>
            )}
      </Section>
      <ConnectionsSection experiment={experiment} part={part} partTitle={card.title} titleOf={titleOf} />
      {entry ? <FormulaSection experiment={experiment} part={part} partTitle={card.title} entry={entry} titleOf={titleOf} /> : null}
      {entry ? (
        <>
          <EquipmentSection experiment={experiment} part={part} entry={entry} titleOf={titleOf} />
          <MaterialsSection experiment={experiment} part={part} entry={entry} titleOf={titleOf} />
          <WordingSection experiment={experiment} part={part} entry={entry} />
        </>
      ) : <Section title="Equipment"><p className="s3d-small">Reading the parts library…</p></Section>}
      <div className="s3d-row s3d-ins-actions">
        {onPreview ? <button type="button" className="s3d-button" disabled={!experiment.good} onClick={() => onPreview(part.instanceId)}><Icon name="play" />Preview from here</button> : null}
        <button type="button" className="s3d-button s3d-button--danger-quiet" onClick={remove}>Remove part</button>
      </div>
    </>
  );
};

const LAB_STEP: Record<DocumentLabStep["kind"], { label: string; icon: "note" | "calc" | "check" }> = {
  record: { label: "Notebook entry", icon: "note" },
  calculation: { label: "Calculation", icon: "calc" },
  approval: { label: "Teacher's check", icon: "check" },
};

const GroupInspector = ({ experiment, card, cards, onToast, onPreview }: {
  experiment: ExperimentController; card: RunCard; cards: RunCard[]; onToast: Toast; onPreview?: (id: string, firstStepId?: string) => void;
}) => {
  const group = experiment.document.steps?.find((candidate) => candidate.id === card.id);
  if (!group) return null;
  const after = group.after ? cards.find((candidate) => candidate.id === group.after)?.title ?? group.after : undefined;
  const remove = () => {
    if (experiment.edit(`Remove ${card.title}`, (current) => removeStepGroup(current, group.id), { selection: undefined })) {
      onToast(`Removed ${card.title}.`, { label: "Undo", run: experiment.undo });
    }
  };
  return (
    <>
      <div className="s3d-eyebrow">Lab steps</div>
      <div className="s3d-ins-title">{card.title}</div>
      <div className="s3d-chips">
        <span className="s3d-chip s3d-chip--neutral">{plural(group.steps.length, "step")}</span>
        <RunStatusChip status={card.status} />
      </div>
      {card.status.reason && (card.status.tone === "err" || card.status.tone === "warn") ? (
        <div className={`s3d-diag is-${card.status.tone === "err" ? "fail" : "warning"}`}><Icon name={card.status.tone === "err" ? "x" : "warn"} /><div>{card.status.reason}</div></div>
      ) : null}
      <p className="s3d-small">{after ? `Runs after “${after}”.` : "Runs before the first part."}</p>
      <ul className="s3d-eq-list">
        {group.steps.map((step) => (
          <li key={step.id}><Icon name={LAB_STEP[step.kind].icon} /><span>{step.title}<br /><span className="s3d-small">{LAB_STEP[step.kind].label}</span></span></li>
        ))}
      </ul>
      <p className="s3d-small">These steps came with the experiment. They can be removed here, but not yet written or changed.</p>
      <div className="s3d-row s3d-ins-actions">
        {onPreview && group.steps[0] ? (
          <button type="button" className="s3d-button" disabled={!experiment.good} onClick={() => onPreview(group.id, group.steps[0].id)}><Icon name="play" />Preview from here</button>
        ) : null}
        <button type="button" className="s3d-button s3d-button--danger-quiet" onClick={remove}>Remove these steps</button>
      </div>
    </>
  );
};

/** A starting bench item: what the starting bench's inspector shows, with the jobs it does in the parts that use it. */
const ItemInspector = ({ experiment, bench, cards, id }: { experiment: ExperimentController; bench: StartingBenchSource; cards: RunCard[]; id: string }) => {
  const { document, catalogue } = experiment;
  const jobs = document.parts.flatMap((part) => Object.entries(part.items).filter(([, benchId]) => benchId === id).map(([itemId]) => {
    const entry = catalogue ? catalogueTechnique(catalogue, part.part) : undefined;
    return { part, label: entry?.part.jobs.find((job) => job.itemId === itemId)?.label ?? itemId };
  }));
  const remove = (itemId: string) => {
    const item = document.bench.find((entry) => entry.id === itemId);
    experiment.edit(`Remove ${item?.label ?? itemId} from the bench`, (current) => removeBenchItem(current, itemId), { selection: undefined });
  };
  if (!jobs.length) {
    const item = document.bench.find((entry) => entry.id === id);
    const unused = (
      <section className="s3d-ins-sec">
        <div className="s3d-ins-sec__head is-static">Jobs</div>
        <div className="s3d-diag is-warning"><Icon name="warn" /><div>No part uses it, so the experiment will not build while it is on the bench. Give it a job in a part, or remove it.</div></div>
      </section>
    );
    // The bench draws it once the experiment has built; until then, its name and the Remove button are enough.
    if (!bench.lab || !item) {
      return (
        <>
          <div className="s3d-eyebrow">Starting equipment</div>
          <div className="s3d-ins-title">{item?.label ?? id}</div>
          {unused}
          {item ? <div className="s3d-row"><button type="button" className="s3d-button s3d-button--danger-quiet" onClick={() => remove(id)}>Remove</button></div> : null}
        </>
      );
    }
    return <StartingItemInspector source={{ ...bench, remove }} instanceId={id} about={unused} />;
  }
  const about = (
    <section className="s3d-ins-sec">
      <div className="s3d-ins-sec__head is-static">Jobs</div>
      <ul className="s3d-eq-list">
        {jobs.map(({ part, label }) => (
          <li key={`${part.instanceId}:${label}`}>
            <button type="button" className="s3d-eq-list__button" onClick={() => experiment.setSelection({ kind: "part", id: part.instanceId })}>
              <Icon name="cards" /><span>{label}<br /><span className="s3d-small">in {cards.find((card) => card.id === part.instanceId)?.title ?? part.instanceId}</span></span>
            </button>
          </li>
        ))}
      </ul>
      <p className="s3d-small">It came with {jobs.length > 1 ? "these parts" : "this part"} and leaves the bench with the last part that uses it.</p>
    </section>
  );
  return <StartingItemInspector source={bench} instanceId={id} about={about} />;
};

/** The experiment's parts and lab steps in the order they run, each opening its own inspector. */
const RunList = ({ experiment, cards }: { experiment: ExperimentController; cards: RunCard[] }) => (
  <>
    <div className="s3d-eyebrow">Run order</div>
    {cards.length === 0 ? <p className="s3d-small">No parts yet. Add one from the library, or drag it onto the canvas.</p> : null}
    <ol className="s3d-outline">
      {cards.map((card, index) => (
        <li key={card.id}>
          <button type="button" onClick={() => experiment.setSelection({ kind: card.kind, id: card.id })}>
            <span className="s3d-count">{index + 1}</span>
            <Icon name={card.kind === "part" ? "cards" : "list"} />
            <span className="s3d-outline__title">{card.title}</span>
            <RunStatusChip status={card.status} />
          </button>
        </li>
      ))}
    </ol>
  </>
);

/** With nothing selected: the experiment's parts and lab steps in the order they run, and the items they share. */
const RunOutline = ({ experiment, cards }: { experiment: ExperimentController; cards: RunCard[] }) => {
  const titleOf = (instanceId: string) => cards.find((card) => card.id === instanceId)?.title ?? instanceId;
  const shared = sharedItems(experiment.document);
  const unused = unusedBenchItems(experiment.document);
  return (
    <>
      <div className="s3d-eyebrow">Experiment</div>
      <div className="s3d-ins-title">{experiment.document.title}</div>
      <RunList experiment={experiment} cards={cards} />
      {shared.length ? (
        <>
          <div className="s3d-eyebrow">Shared equipment</div>
          <p className="s3d-small">Each of these goes from part to part, with what is in it.</p>
          <ul className="s3d-shared">
            {shared.map(({ item, parts }) => (
              <li key={item.id}>
                <button type="button" onClick={() => experiment.setSelection({ kind: "item", id: item.id })}>
                  <Thumbnail definitionId={item.definitionId} size={28} />
                  <span>{item.label}<span className="s3d-shared__path">{parts.map(titleOf).join(" → ")}</span></span>
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {unused.length ? (
        <>
          <div className="s3d-eyebrow">Not used by any part</div>
          <p className="s3d-small">The experiment will not build while these are on the bench. Give each a job in a part, or remove it.</p>
          <ul className="s3d-shared">
            {unused.map((item) => (
              <li key={item.id} className="s3d-shared__unused">
                <button type="button" onClick={() => experiment.setSelection({ kind: "item", id: item.id })}>
                  <Thumbnail definitionId={item.definitionId} size={28} />
                  <span>{item.label}</span>
                </button>
                <button type="button" className="s3d-button s3d-button--danger-quiet"
                  onClick={() => experiment.edit(`Remove ${item.label} from the bench`, (current) => removeBenchItem(current, item.id), { selection: undefined })}>Remove</button>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      <div className="s3d-note">Select a part to change its title and values here.</div>
    </>
  );
};

const SetupFieldView = ({ experiment, field, index, count }: { experiment: ExperimentController; field: DocumentSetupField; index: number; count: number }) => {
  const id = `xsetup-${field.id}`;
  const uses = fieldUses(experiment.document, field.id);
  const text: SetupFieldText = {
    label: field.label, ...(field.unit ? { unit: field.unit } : {}), ...(field.min !== undefined ? { min: field.min } : {}), ...(field.max !== undefined ? { max: field.max } : {}),
  };
  const hint = [field.help, limitsText(text)].filter(Boolean).join(" ");
  // A refused change leaves the typed words in their box; drawing the boxes again puts the field's own words back.
  const [refused, setRefused] = useState(0);
  const words = (what: string, change: Partial<FieldWords>) => {
    const now: FieldWords = { label: field.label, unit: field.unit, min: field.min, max: field.max, help: field.help };
    if (!experiment.edit(what, (current) => setFieldWords(current, field.id, { ...now, ...change }))) setRefused((count) => count + 1);
  };
  // An empty box takes the limit off; anything that is not a number is refused by the change.
  const limit = (typed: string) => (typed.trim() ? Number(typed.trim()) : undefined);
  return (
    <div className="s3d-fieldentry">
      <SlotField fieldId={id} label={field.label} slotId={field.id} aside={`Sets ${plural(uses, "value")}`} {...(hint ? { hint } : {})}>
        <CommittedValue id={id} value={field.defaultValue} valueType={field.kind === "number" ? "number" : "string"} text={text}
          onCommit={(value) => experiment.edit(`Set ${field.label} to ${String(value)}${field.unit ? ` ${field.unit}` : ""}`,
            (current) => setSetupField(current, field.id, { defaultValue: value as number | string }))} />
      </SlotField>
      {count > 1 ? (
        // The page lists its fields in the order they were ticked; these put them in the worksheet's order (S11 friction 9).
        <div className="s3d-fieldorder">
          <button type="button" className="s3d-button s3d-button--icon s3d-button--quiet" disabled={index === 0} aria-label={`Move ${field.label} up the page`} title="Up the page"
            onClick={() => experiment.edit(`Move ${field.label} up the “Before you start” page`, (current) => moveSetupField(current, field.id, index - 1))}><Icon name="chevron-up" /></button>
          <button type="button" className="s3d-button s3d-button--icon s3d-button--quiet" disabled={index === count - 1} aria-label={`Move ${field.label} down the page`} title="Down the page"
            onClick={() => experiment.edit(`Move ${field.label} down the “Before you start” page`, (current) => moveSetupField(current, field.id, index + 1))}><Icon name="chevron-down" /></button>
        </div>
      ) : null}
      <details className="s3d-fieldwords">
        <summary>Name, unit, limits and help</summary>
        <div className="s3d-fieldwords__body" key={refused}>
          <CommitField label="Name on the page" value={field.label} onCommit={(label) => words(`Rename ${field.label} to ${label.trim()}`, { label })} />
          {field.kind === "number" ? (
            <div className="s3d-fieldwords__row">
              <CommitField label="Unit" value={field.unit ?? ""} onCommit={(unit) => words(`Change the unit of ${field.label}`, { unit })} />
              <CommitField label="Lowest" value={field.min === undefined ? "" : String(field.min)} onCommit={(typed) => words(`Change the lowest value of ${field.label}`, { min: limit(typed) })} />
              <CommitField label="Highest" value={field.max === undefined ? "" : String(field.max)} onCommit={(typed) => words(`Change the highest value of ${field.label}`, { max: limit(typed) })} />
            </div>
          ) : null}
          <CommitField label="Help" multiline value={field.help ?? ""} onCommit={(help) => words(`Change the help for ${field.label}`, { help })} />
        </div>
      </details>
    </div>
  );
};

/** A rule as the teacher reads it beside its sentence: the fields added up, the amount, and what the sum may not pass. */
const ruleSum = (document: ExperimentDocument, rule: ExperimentDocument["rules"][number]): string => {
  const name = (id: string) => document.setup.find((field) => field.id === id)?.label ?? id;
  const amount = rule.plus > 0 ? ` + ${rule.plus}` : rule.plus < 0 ? ` − ${-rule.plus}` : "";
  const vessel = rule.vessel === undefined ? undefined : document.bench.find((item) => item.id === rule.vessel)?.label ?? rule.vessel;
  return `${rule.fields.map(name).join(" + ")}${amount} must not pass ${typeof rule.atMost === "number" ? rule.atMost : name(rule.atMost)}${vessel ? `, in the ${vessel}` : ""}.`;
};

/** The bench items a rule can be about: those that hold an amount in mL (M7). */
const vesselsOf = (document: ExperimentDocument) => document.bench.filter((item) => {
  const capacity = equipmentById.get(item.definitionId)?.capacity;
  return capacity?.unit === "mL" && capacity.amount > 0;
});

/**
 * The rules the "Before you start" page checks before class, each with a button to remove it, and a form that adds
 * one: number fields ticked to add up, an amount added, and a number or another field the sum may not pass.
 */
const RulesEditor = ({ experiment }: { experiment: ExperimentController }) => {
  const { document, edit } = experiment;
  const numbers = document.setup.filter((field) => field.kind === "number");
  const [ticked, setTicked] = useState<ReadonlySet<string>>(new Set());
  const [plus, setPlus] = useState("0");
  const [limitField, setLimitField] = useState("");
  // A field chosen as the limit that has since left the page falls back to "A number". The list had shown "A number"
  // with no box for the number, and adding the rule was refused for a field the page no longer has (S11's fidelity
  // review).
  const limitOn = numbers.some((field) => field.id === limitField) ? limitField : "";
  const [limit, setLimit] = useState("");
  const [message, setMessage] = useState("");
  // The vessel the sum fills (M7): the check then works out the least amount the rule may add. One that has since
  // left the bench falls back to none.
  const vessels = vesselsOf(document);
  const [vesselChoice, setVesselChoice] = useState("");
  const vessel = vessels.some((item) => item.id === vesselChoice) ? vesselChoice : "";
  const tick = (id: string, on: boolean) => setTicked((current) => {
    const next = new Set(current);
    if (on) next.add(id); else next.delete(id);
    return next;
  });
  const add = () => {
    // The fields are added up in the order the page lists them, whatever order they were ticked in.
    const fields = numbers.filter((field) => ticked.has(field.id)).map((field) => field.id);
    const atMost = limitOn || (limit.trim() ? Number(limit) : Number.NaN);
    const added = edit("Add a rule to the “Before you start” page",
      (current) => addRule(current, { fields, plus: plus.trim() ? Number(plus) : 0, atMost, message, ...(vessel ? { vessel } : {}) }));
    if (!added) return;
    setTicked(new Set());
    setPlus("0");
    setLimitField("");
    setLimit("");
    setMessage("");
    setVesselChoice("");
  };
  return (
    <>
      <div className="s3d-eyebrow">Checked before class</div>
      {document.rules.length ? (
        <ul className="s3d-rulelist">
          {document.rules.map((rule, index) => (
            <li key={`${index}-${rule.message}`}>
              <div>
                <div>{rule.message}</div>
                <div className="s3d-small">{ruleSum(document, rule)}</div>
              </div>
              <button type="button" className="s3d-button s3d-button--danger-quiet" aria-label={`Remove rule ${index + 1}`}
                onClick={() => edit(`Remove the rule “${rule.message}”`, (current) => removeRule(current, index))}>Remove</button>
            </li>
          ))}
        </ul>
      ) : <p className="s3d-small">No rules yet. A rule stops the teacher from setting values that do not fit together.</p>}
      {numbers.length ? (
        <details className="s3d-rule-new">
          <summary>Add a rule</summary>
          <div className="s3d-rule-new__body">
            <fieldset className="s3d-rule-new__fields">
              <legend>Add up</legend>
              {numbers.map((field) => (
                <label className="s3d-xcheck" key={field.id}>
                  <input type="checkbox" checked={ticked.has(field.id)} onChange={(event) => tick(field.id, event.target.checked)} />
                  <span>{field.label}</span>
                </label>
              ))}
            </fieldset>
            <label className="s3d-field">
              <span>Amount added to the sum</span>
              <input type="number" step="any" value={plus} onChange={(event) => setPlus(event.target.value)} />
            </label>
            <div className="s3d-rule-new__row">
              <label className="s3d-field">
                <span>What the sum must not pass</span>
                <select value={limitOn} onChange={(event) => setLimitField(event.target.value)}>
                  <option value="">A number</option>
                  {numbers.map((field) => <option key={field.id} value={field.id}>{field.label}</option>)}
                </select>
              </label>
              {limitOn ? null : (
                <label className="s3d-field">
                  <span>The limit</span>
                  <input type="number" step="any" value={limit} onChange={(event) => setLimit(event.target.value)} />
                </label>
              )}
            </div>
            <label className="s3d-field">
              <span>The vessel the sum fills</span>
              <select value={vessel} onChange={(event) => setVesselChoice(event.target.value)}>
                <option value="">None</option>
                {vessels.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
              </select>
            </label>
            <label className="s3d-field">
              <span>What the teacher reads when the values break it</span>
              <textarea rows={2} value={message} onChange={(event) => setMessage(event.target.value)} />
            </label>
            <button type="button" className="s3d-button" onClick={add}>Add the rule</button>
          </div>
        </details>
      ) : null}
    </>
  );
};

/** The experiment's own page when no part is selected: what it is about, and the "Before you start" page. */
export const ExperimentSetup = ({ experiment }: { experiment: ExperimentController }) => {
  const { document, edit } = experiment;
  const titleId = slugOf(document.title, document.id);
  const setId = (id: string) => edit(`Give the experiment the id ${id.trim()}`, (current) => setExperimentId(current, id));
  return (
    <>
      <Section title="About this experiment">
        <CommitField label="Title" value={document.title} onCommit={(title) => edit(`Rename the experiment to ${title.trim()}`, (current) => setExperimentInfo(current, { title }))} />
        {/* The name it ships under, so it need not be set by hand at shipping (S12 friction 10). */}
        <CommitField label="Id" mono value={document.id} onCommit={setId} />
        <p className="s3d-small">
          Students never see it. The experiment ships as “{document.id}.json”, so each experiment needs its own.
          {titleId !== document.id ? <> <button type="button" className="s3d-link" onClick={() => setId(titleId)}>Use the title: {titleId}</button></> : null}
        </p>
        <CommitField label="Description" multiline value={document.description} onCommit={(description) => edit("Edit the description", (current) => setExperimentInfo(current, { description }))} />
        <CommitField label="Audience" value={document.audience} onCommit={(audience) => edit("Edit the audience", (current) => setExperimentInfo(current, { audience }))} />
        <CommitField label="Learning goals (one per line)" multiline value={document.learningGoals.join("\n")}
          onCommit={(text) => edit("Edit the learning goals", (current) => setExperimentInfo(current, { learningGoals: lines(text) }))} />
        <CommitField label="Safety notes (one per line)" multiline value={document.safetyNotes.join("\n")}
          onCommit={(text) => edit("Edit the safety notes", (current) => setExperimentInfo(current, { safetyNotes: lines(text) }))} />
      </Section>
      <Section title="Before you start">
        {document.setup.length === 0
          ? <p className="s3d-small">Nothing is set before class yet. Tick “The teacher can change this before class” beside a part's value to put it here.</p>
          : <p className="s3d-small">What the teacher sees before class, with the values the experiment starts from.</p>}
        <div className="s3d-setup-form">
          {document.setup.map((field, index) => <SetupFieldView key={field.id} experiment={experiment} field={field} index={index} count={document.setup.length} />)}
        </div>
        {document.setup.length || document.rules.length ? <RulesEditor experiment={experiment} /> : null}
      </Section>
    </>
  );
};

/** Saving the experiment to a file and opening one, as the technique's Checks tab has them. */
export interface ExperimentFiles {
  onSave: () => void;
  onOpen: () => void;
}

const ExperimentChecks = ({ experiment, cards, files, onGoTo }: { experiment: ExperimentController; cards: RunCard[]; files?: ExperimentFiles; onGoTo: (id: string) => void }) => {
  const { document, check, checking, libraryError } = experiment;
  const items = useMemo(() => checkItems(document, check), [check, document]);
  const problems = items.filter((item) => item.severity === "error");
  const warnings = items.filter((item) => item.severity === "warning");
  const verdict = check ? runVerdict(document, check, cards) : undefined;
  const item = (entry: CheckItem, index: number) => {
    const owner = entry.owner ? cards.find((card) => card.id === entry.owner) : undefined;
    return (
      <div className={`s3d-diag is-${entry.severity === "error" ? "fail" : "warning"}`} key={`${index}-${entry.message}`}>
        <Icon name={entry.severity === "error" ? "x" : "warn"} />
        <div>{entry.message}{owner ? <div><button type="button" className="s3d-link" onClick={() => onGoTo(owner.id)}>Go to {owner.title} →</button></div> : null}</div>
      </div>
    );
  };
  return (
    <>
      <div className="s3d-chips">
        <span className="s3d-chip s3d-chip--err"><Icon name="x" size={12} />{plural(problems.length, "problem")}</span>
        <span className="s3d-chip s3d-chip--warn"><Icon name="warn" size={12} />{plural(warnings.length, "warning")}</span>
        {verdict ? <span className={`s3d-chip s3d-chip--${verdict.tone}`}>{verdict.label}</span> : null}
        {checking && !libraryError ? <span className="s3d-chip s3d-chip--neutral">Checking…</span> : null}
      </div>
      <p className="s3d-small">After every change the Studio builds the experiment and plays it with the automatic player.</p>
      {libraryError ? <div className="s3d-diag is-fail"><Icon name="x" /><div>{libraryError}</div></div> : null}
      {problems.length ? <><div className="s3d-eyebrow">Problems</div>{problems.map(item)}</> : null}
      {warnings.length ? <><div className="s3d-eyebrow">Warnings</div>{warnings.map(item)}</> : null}
      {check && items.length === 0 ? <div className="s3d-small"><Icon name="check" size={12} /> The build and the automatic player found nothing to fix.</div> : null}
      {files ? (
        <Section title="Save and open">
          <div className="s3d-row">
            <button type="button" className="s3d-button" onClick={files.onSave}><Icon name="download" />Save to file</button>
            <button type="button" className="s3d-button" onClick={files.onOpen}><Icon name="upload" />Open…</button>
          </div>
          <p className="s3d-small">The experiment is also kept in this browser, apart from the technique draft.</p>
        </Section>
      ) : null}
    </>
  );
};

export const ExperimentInspector = ({ experiment, tab, onTab, onToast, onPreview, bench, showInventory, files, onSheetHeight }: {
  experiment: ExperimentController;
  tab: InspectorTab;
  onTab: (tab: InspectorTab) => void;
  onToast: Toast;
  /** Plays the experiment from the start of a part, or of a group of lab steps (its first step's id). */
  onPreview?: (id: string, firstStepId?: string) => void;
  /** The starting bench, for a selected bench item. */
  bench?: StartingBenchSource;
  /** With nothing selected, list the starting bench's items instead of the run (the Starting bench view). */
  showInventory?: boolean;
  files?: ExperimentFiles;
  onSheetHeight?: (share: number) => void;
}) => {
  const { document, selection, catalogue, check } = experiment;
  const cards = useMemo(() => runCards(document, catalogue, check), [catalogue, check, document]);
  const card = selection && selection.kind !== "item" ? cards.find((candidate) => candidate.kind === selection.kind && candidate.id === selection.id) : undefined;
  const goTo = (id: string) => {
    const target = cards.find((candidate) => candidate.id === id);
    if (!target) return;
    experiment.setSelection({ kind: target.kind, id });
    onTab("selected");
  };
  const selected = card?.kind === "part" ? <PartInspector key={card.id} experiment={experiment} card={card} cards={cards} onToast={onToast} {...(onPreview ? { onPreview } : {})} />
    : card?.kind === "group" ? <GroupInspector key={card.id} experiment={experiment} card={card} cards={cards} onToast={onToast} {...(onPreview ? { onPreview } : {})} />
      : selection?.kind === "item" && bench ? <ItemInspector key={selection.id} experiment={experiment} bench={bench} cards={cards} id={selection.id} />
        // The Starting bench view lists the parts too, so a part (and the items it uses) opens without going back to the
        // Flow view (S11 friction 13).
        : showInventory && bench ? <><RunList experiment={experiment} cards={cards} /><StartingInventory source={bench} /></>
          : <RunOutline experiment={experiment} cards={cards} />;
  return (
    <InspectorShell tab={tab} onTab={onTab} {...(onSheetHeight ? { onSheetHeight } : {})} warn={cards.some((entry) => entry.status.tone === "err")}
      {...(experiment.lastChange ? { lastChange: experiment.lastChange } : {})} canUndo={experiment.canUndo} canRedo={experiment.canRedo} onUndo={experiment.undo} onRedo={experiment.redo}>
      {tab === "selected" ? selected : tab === "setup" ? <ExperimentSetup experiment={experiment} /> : <ExperimentChecks experiment={experiment} cards={cards} onGoTo={goTo} {...(files ? { files } : {})} />}
    </InspectorShell>
  );
};
