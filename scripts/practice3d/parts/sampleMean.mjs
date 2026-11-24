import { trialMean } from "./trialMean.mjs";

/**
 * Average a Sample's Trials, a generic part (stage S19, the titration pack, 2026-11-24): the shipped redox titration's
 * "Average Sample A percent H2O2" (`public/techniques/redox-titration.json`), the mean of two Titrate a Hydrogen
 * Peroxide Sample trials of one sample, judged within 0.15 as the hydrogen peroxide titration judges it. Played alone,
 * each trial's percent is Sample A's label claim in that lab, 3.0%.
 */
const built = trialMean({
  id: "sample-mean-3d",
  partId: "sample-mean",
  presetId: "sample-mean-of-trials-3d",
  title: "Average a Sample's Trials",
  learningGoal: "Average a hydrogen peroxide sample's two trials and report its percent H2O2 by mass.",
  description: "The mean of a hydrogen peroxide sample's two trials: its percent H2O2 by mass.",
  count: 2,
  tags: ["hydrogen-peroxide"],
  result: {
    label: "Average the sample's percent H2O2",
    question: "Average the two trials' percent H2O2 and enter the mean.",
    inputLabel: "Mean percent H2O2",
    quantity: "percent H2O2",
    calculationId: "sample-mean-percent",
    tolerance: 0.15,
    unit: "% H2O2 by mass",
    evidence: ["sample", "replicate-mean"],
    accessibleLabel: "Average the accepted replicate percentages.",
    success: "Sample mean calculated.",
    resultLabel: "the sample's percent H2O2",
  },
  noted: { value: 3, source: "The hydrogen peroxide titration labels Sample A 3.0%." },
});

/** The part with the sheet's defaults: the composable part an experiment composes, `sample-mean-3d`. */
export default built.part;
export const sheet = built.sheet;
/** As an experiment composes it after a sample's two trials, `sample-mean-of-trials-3d`. */
export const twins = built.twins;
