import { trialMean } from "./trialMean.mjs";

/**
 * Average the Standardizations, a generic part (stage S19, the titration pack, 2026-11-24): the shipped redox
 * titration's "Accept standardized KMnO4 mean" (`public/techniques/redox-titration.json`), the mean of three
 * Standardize the Permanganate trials, judged within 0.0005 M as the hydrogen peroxide titration judges it. The
 * sample trials read this mean as the permanganate's molarity.
 * Played alone, each trial's molarity is the lab's stock, 0.020408 M.
 */
const built = trialMean({
  id: "standardization-mean-3d",
  partId: "standardization-mean",
  presetId: "standardization-mean-of-trials-3d",
  title: "Average the Standardizations",
  learningGoal: "Average the three standardization trials' molarities and accept the permanganate's standardized molarity.",
  description: "The mean of three standardization trials: the permanganate's standardized molarity, which the sample trials read.",
  count: 3,
  tags: ["standardization"],
  result: {
    label: "Accept standardized KMnO4 mean",
    question: "Average the three trials' KMnO4 molarities and enter the mean.",
    inputLabel: "Mean standardized KMnO4 molarity",
    quantity: "KMnO4 molarity",
    calculationId: "standardized-kmno4-molarity",
    tolerance: 0.0005,
    unit: "M KMnO4",
    evidence: ["standardization-gate", "replicate-mean", "precision"],
    accessibleLabel: "Average the accepted standardization trials.",
    success: "Standardization accepted; the H2O2 analysis branch is unlocked.",
    resultLabel: "the permanganate's standardized molarity",
  },
  noted: { value: 0.020408, source: "The hydrogen peroxide titration's stock is 0.020408 M." },
});

/** The part with the sheet's defaults: the composable part an experiment composes, `standardization-mean-3d`. */
export default built.part;
export const sheet = built.sheet;
/** As an experiment composes it after its three trials, `standardization-mean-of-trials-3d`. */
export const twins = built.twins;
