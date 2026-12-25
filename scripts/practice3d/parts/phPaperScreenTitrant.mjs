import { phPaperScreenPart } from "./phPaperScreen.mjs";

/**
 * Screen the Titrant with pH Paper, a generic part (Emil's answers of 2026-12-24, item 2; the verifiers' S3 and C2 of
 * 2026-12-25): Screen a Solution with pH Paper's dip and reading, with the strip read from the titration model's
 * titrant and the beaker starting with that titrant, 0.100 M sodium hydroxide, so the strip's colour (purple, pH 13)
 * and what the beaker holds agree. Titration Curve Analysis screens its base with it. The steps are made in
 * `phPaperScreen.mjs`, from the same code as that part.
 */
const built = phPaperScreenPart("titrant");

/** The part with the sheet's defaults: the composable part an experiment composes, `ph-paper-screen-titrant-3d`. */
export default built.part;
export const sheet = built.sheet;
export const twins = [];
