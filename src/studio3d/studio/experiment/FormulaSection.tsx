import { useEffect, useState } from "react";
import type { CatalogueFile, CatalogueTechnique } from "../../experiment/catalogue";
import type { DocumentPart } from "../../experiment/document";
import { formulaToText } from "../../experiment/formulaText";
import { Icon } from "../../ui/Icon";
import { Section } from "../Inspector";
import { capital, setFormula } from "./experimentEdits";
import { connectionRowText } from "./partConnections";
import { formulaDraft, formulaInputs, readFormula, type ConstantDraft, type FormulaDraft, type FormulaField } from "./partFormula";
import { SourceChips } from "./PartSections";
import { settingText } from "./partValues";
import type { ExperimentController } from "./useExperimentDraft";

/**
 * A part's formula (stage S06 step 6 of the composable 3D plan, 2026-11-11), for a part the parts library gives a
 * formula input: the calculating part's last step, which students answer. The section shows the values the formula
 * can read, each with the short name typed in the formula and where its value comes from (connected under
 * Connections or on the canvas, never typed); the formula as text, with the parser's sentence under it; its constants,
 * each with a value, a label and a source; the answer's unit and rounding; and the tolerance, which stays the part's
 * setting. The fields are a draft: "Use this formula" makes one edit, and the 3D preview and the checks follow it.
 */
interface Props {
  experiment: ExperimentController;
  part: DocumentPart;
  partTitle: string;
  entry: CatalogueTechnique;
  titleOf: (instanceId: string) => string;
}

export const FormulaSection = (props: Props) =>
  props.entry.part.formula && props.experiment.catalogue ? <FormulaEditor {...props} catalogue={props.experiment.catalogue} /> : null;

const BLANK_CONSTANT: ConstantDraft = { name: "", value: "", label: "", source: "" };

const FormulaEditor = ({ experiment, part, partTitle, entry, titleOf, catalogue }: Props & { catalogue: CatalogueFile }) => {
  const sheet = entry.part.formula!;
  const inputs = formulaInputs(experiment.document, part.instanceId, catalogue);
  const saved = formulaDraft(part, entry);
  const savedKey = JSON.stringify(saved);
  const [draft, setDraft] = useState<FormulaDraft>(saved);
  const [problem, setProblem] = useState<{ field: FormulaField; message: string }>();
  // A saved formula that changes (an undo, another edit) replaces the draft.
  useEffect(() => { setDraft(JSON.parse(savedKey) as FormulaDraft); setProblem(undefined); }, [savedKey]);
  const changed = JSON.stringify(draft) !== savedKey;
  const id = `xformula-${part.instanceId}`;
  const change = (next: Partial<FormulaDraft>) => setDraft((current) => ({ ...current, ...next }));
  const changeConstant = (index: number, next: Partial<ConstantDraft>) =>
    change({ constants: draft.constants.map((constant, at) => (at === index ? { ...constant, ...next } : constant)) });
  const errorFor = (field: FormulaField) => (problem?.field === field ? <p className="s3d-field__error" role="alert">{problem.message}</p> : null);
  const checkText = () => {
    if (!draft.text.trim()) return;
    const read = readFormula(draft, inputs);
    setProblem("field" in read && read.field === "formula" ? read : undefined);
  };
  const apply = () => {
    const read = readFormula(draft, inputs);
    if ("field" in read) {
      setProblem(read);
      return;
    }
    setProblem(undefined);
    experiment.edit(`Use the formula ${formulaToText(read.formula.tree)} in ${partTitle}`, (current) => setFormula(current, part.instanceId, read.formula, catalogue));
  };
  const tolerance = settingText(part, entry, sheet.tolerance);
  return (
    <Section title="Formula" defaultOpen={Boolean(part.formula)}>
      <p className="s3d-small">
        {capital(sheet.label)}: {part.formula ? "this formula. The 3D preview and the checks use it." : "the part's own calculation. Write a formula to have students work out something else, or the same thing your way."}
      </p>
      <div className="s3d-eyebrow">What it can use</div>
      <ul className="s3d-conns">
        {inputs.map(({ name, point }) => (
          <li className="s3d-conn" key={point.need.slot}>
            <span className="s3d-conn__text"><code className="s3d-formula__name">{name}</code> {connectionRowText(point, titleOf)}</span>
            <span className="s3d-conn__chips"><SourceChips experiment={experiment} point={point} /></span>
          </li>
        ))}
      </ul>
      <p className="s3d-small">A formula here uses every one. Change where a value comes from under Connections, or by dragging on the canvas.</p>
      <div className="s3d-field">
        <label htmlFor={`${id}-text`}>Formula</label>
        <input id={`${id}-text`} className="s3d-mono" value={draft.text} spellCheck={false} aria-invalid={problem?.field === "formula"}
          placeholder={`For example: ${inputs.map((row) => row.name).join(" × ")}`}
          onChange={(event) => change({ text: event.target.value })} onBlur={checkText} />
        {errorFor("formula") ?? <p className="s3d-small">The names above, numbers, + − × ÷ (or * and /) and brackets.</p>}
      </div>
      <div className="s3d-eyebrow">Constants</div>
      {draft.constants.length === 0 ? <p className="s3d-small">None. A constant is a fixed number the formula uses, with what it is and where it comes from.</p> : null}
      {draft.constants.map((constant, index) => (
        <div className="s3d-formula__constant" key={index}>
          <div className="s3d-material__pair">
            <div className="s3d-field">
              <label htmlFor={`${id}-c${index}-name`}>Name</label>
              <input id={`${id}-c${index}-name`} className="s3d-mono" value={constant.name} spellCheck={false} onChange={(event) => changeConstant(index, { name: event.target.value })} />
            </div>
            <div className="s3d-field">
              <label htmlFor={`${id}-c${index}-value`}>Value</label>
              <input id={`${id}-c${index}-value`} className="s3d-mono" inputMode="decimal" value={constant.value} onChange={(event) => changeConstant(index, { value: event.target.value })} />
            </div>
          </div>
          <div className="s3d-field">
            <label htmlFor={`${id}-c${index}-label`}>What it is</label>
            <input id={`${id}-c${index}-label`} value={constant.label} onChange={(event) => changeConstant(index, { label: event.target.value })} />
          </div>
          <div className="s3d-field">
            <label htmlFor={`${id}-c${index}-source`}>Where it comes from</label>
            <input id={`${id}-c${index}-source`} value={constant.source} placeholder="A data book, a textbook, the label on the bottle" onChange={(event) => changeConstant(index, { source: event.target.value })} />
          </div>
          <button type="button" className="s3d-link" onClick={() => change({ constants: draft.constants.filter((_, at) => at !== index) })}>
            Remove {constant.name.trim() ? `“${constant.name.trim()}”` : "this constant"}
          </button>
        </div>
      ))}
      {errorFor("constants")}
      <button type="button" className="s3d-button s3d-button--quiet" onClick={() => change({ constants: [...draft.constants, BLANK_CONSTANT] })}>
        <Icon name="plus" />Add a constant
      </button>
      <div className="s3d-material__pair">
        <div className="s3d-field">
          <label htmlFor={`${id}-unit`}>Unit of the answer</label>
          <input id={`${id}-unit`} value={draft.unit} onChange={(event) => change({ unit: event.target.value })} />
        </div>
        <div className="s3d-field">
          <label htmlFor={`${id}-places`}>Decimal places</label>
          <input id={`${id}-places`} className="s3d-mono" inputMode="numeric" value={draft.places} placeholder="Not rounded" onChange={(event) => change({ places: event.target.value })} />
        </div>
      </div>
      {errorFor("unit")}
      {errorFor("places")}
      <p className="s3d-small">
        The student's answer is marked right within the part's tolerance{tolerance ? `, “${tolerance.label}”,` : ""} set under Values, in the answer's unit.
        What the student is asked is under Wording.
      </p>
      <div className="s3d-row">
        <button type="button" className="s3d-button s3d-button--primary" disabled={!changed} onClick={apply}>
          {part.formula ? "Use the changed formula" : "Use this formula"}
        </button>
        {changed ? <button type="button" className="s3d-link" onClick={() => { setDraft(saved); setProblem(undefined); }}>Undo changes</button> : null}
      </div>
      {part.formula ? (
        <button type="button" className="s3d-link" onClick={() => experiment.edit(`Give ${partTitle} its own calculation back`, (current) => setFormula(current, part.instanceId, undefined, catalogue))}>
          Go back to the part's own calculation
        </button>
      ) : null}
    </Section>
  );
};
