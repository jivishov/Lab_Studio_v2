/**
 * The universal indicator chart the pH paper atom reads (Lab Studio 3D, approved by Emil on 2026-12-24;
 * `planning/2026-09-23_lab-studio-3d/plan/designs/gap-ph-paper-atom.md`). The runtime reads its bands, which whole pH
 * values share a colour, to mark a strip's reading; the 3D viewer reads its colours to draw the dipped strip and the
 * chart the student matches it against.
 *
 * Universal indicator paper's colours vary between makers, and every chart is its maker's. The bands are the ones
 * school references give:
 * - Save My Exams, IGCSE Chemistry (Edexcel) revision notes 2.6.1 "Indicators": red pH 0–2, orange 3–4, yellow 5–6,
 *   green 7, blue-green 8–9, blue 10–12.
 *   https://www.savemyexams.com/igcse/chemistry/edexcel/19/revision-notes/2-inorganic-chemistry/2-6-acids-alkalis-and-titrations/2-6-1-indicators/
 * - Royal Society of Chemistry, Education, "Colour by pH": red for the strongest acid, purple for the strongest
 *   alkali. https://edu.rsc.org/primary-science/colour-by-ph/4013417.article
 * - Wikipedia, "Universal indicator": blue to violet alkaline. https://en.wikipedia.org/wiki/Universal_indicator
 * Purple for 13–14 is the RSC's and Wikipedia's, as the Save My Exams table ends at 12. The band names were read from
 * search summaries of these pages, not the pages themselves (the session that wrote this could not reach some of their
 * hosts); the design note says so, so they can be checked.
 *
 * The shades are the repository's own 2D pH paper chart (`public/assets/equipment-realistic/v1/ph-paper.png`, seven
 * unnumbered swatches): each the mean colour of a 40 × 60 px box in the middle of its swatch (x centres 138, 251, 366,
 * 481, 596 and 826; y 240 to 300). The picture has no blue-green, so that band's shade is derived, not taken from a
 * source: the mean of the picture's green and blue. Its indigo swatch (x 711) is not used.
 *
 * The 3D pH paper dispenser's lid (`tools/blender/equipment/ph_paper.py`) prints this chart too: a swatch for each whole
 * pH from 0 to 14 in these bands' shades, which its generator copies (remade 2026-12-25, the verifiers' C4; until then
 * the lid had an approximate chart that showed pH 9 blue). `src/studio3d/__tests__/phPaperLid.test.ts` holds the copy
 * and the packed model to these bands, so a change here needs the model rebuilt (the design note, "The colour chart
 * and its sources").
 */
export interface UniversalIndicatorBand {
  /** The lowest and highest whole pH the band covers, both included. */
  fromPh: number;
  toPh: number;
  /** The colour's name, as the references give it. */
  colourName: string;
  /** The shade drawn, sRGB. */
  hex: string;
}

export const UNIVERSAL_INDICATOR_BANDS: readonly UniversalIndicatorBand[] = [
  { fromPh: 0, toPh: 2, colourName: "red", hex: "#cd1e33" },
  { fromPh: 3, toPh: 4, colourName: "orange", hex: "#ec740c" },
  { fromPh: 5, toPh: 6, colourName: "yellow", hex: "#f4c40c" },
  { fromPh: 7, toPh: 7, colourName: "green", hex: "#4fa92b" },
  { fromPh: 8, toPh: 9, colourName: "blue-green", hex: "#3c7f61" },
  { fromPh: 10, toPh: 12, colourName: "blue", hex: "#295497" },
  { fromPh: 13, toPh: 14, colourName: "purple", hex: "#663e76" },
];

/** The chart's range, in whole pH units. */
export const UNIVERSAL_INDICATOR_MIN_PH = 0;
export const UNIVERSAL_INDICATOR_MAX_PH = 14;

/** The whole pH a strip shows for a solution's pH: rounded to the chart's whole units and kept within its range. */
export const phPaperReading = (ph: number): number =>
  Math.min(UNIVERSAL_INDICATOR_MAX_PH, Math.max(UNIVERSAL_INDICATOR_MIN_PH, Math.round(ph)));

/** The chart band a pH falls in, if any (a value between two whole units, such as 2.5, falls in none). */
export const universalIndicatorBand = (ph: number): UniversalIndicatorBand | undefined =>
  UNIVERSAL_INDICATOR_BANDS.find((band) => ph >= band.fromPh && ph <= band.toPh);

/**
 * Whether an entered pH is a fair reading of a strip that shows `stripPh`: the chart shows it in the strip's colour, or
 * it is within `tolerance` pH units of the strip's pH (a colour at a band's edge matched to the next band's swatch).
 */
export const isPhPaperReadingAccepted = (entered: number, stripPh: number, tolerance: number): boolean => {
  if (!Number.isFinite(entered) || !Number.isFinite(stripPh)) return false;
  if (Math.abs(entered - stripPh) <= Math.max(0, tolerance) + 1e-9) return true;
  const enteredBand = universalIndicatorBand(entered);
  return enteredBand !== undefined && enteredBand === universalIndicatorBand(stripPh);
};
