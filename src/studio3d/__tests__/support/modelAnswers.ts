/**
 * What a student writes in the shipped 3D experiments, by compiled action id: the answers the automatic player
 * cannot work out for itself (S02). It reads the cylinders, balances and rulers, sets the oven, works out the
 * calculations and takes the teacher's approval; free text it has to be given. Filtration and Water Hardness ask
 * for none. Paper Chromatography's water trial also records its bands as overlapping, which is what they do; the
 * player's first choice would be "Resolved", which the step accepts ungraded.
 *
 * Used by `lab3d.test.ts` and `goldenLabs.test.ts`. S07 gives the experiment document a place for model answers,
 * and these move there.
 */
export const modelAnswers: Record<string, Record<string, string>> = {
  "intro-filtration-demo": {},
  "hard-water-demo": {},
  "paper-chromatography": {
    "prelab-questions": "The water climbs the paper by capillary action; cellulose hydrogen bonds to water; a dye held by the paper lags.",
    "record-imf-hypothesis": "2-Propanol will separate the dyes more than water, because the dyes differ in how strongly they hold to the paper against it.",
    "select-solvents": "Water: very polar, hydrogen bonds strongly. 2-Propanol: less polar, so the dyes' attraction to the paper matters more.",
    "configure-repeatable-procedure": "Label, measure 4 mL, pour, baseline at 15 mm, spot and dry three times, hang, close, develop, mark the front, read.",
    "design-data-table": "Solvent | front (mm) | band | centre (mm) | Rf | separation | waste",
    "evaluate-hypothesis": "Supports it: 2-propanol gave three bands, water an overlap.",
    "write-cer-conclusion": "2-Propanol separated the mixture better: three bands at Rf 0.35, 0.61 and 0.85, against water's overlap.",
    "complete-postlab-solubility": "Pyridine hydrogen bonds with water through its nitrogen; benzene cannot, so pyridine is far more soluble.",
    "trial-water--identify-bands": "Purple overlap, then yellow",
    "trial-water--record-quality": "Overlapping",
    "trial-propanol--identify-bands": "Blue, red, yellow",
  },
};
