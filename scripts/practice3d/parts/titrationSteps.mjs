import { emptyContents, item } from "../common.mjs";

/**
 * The titration parts' shared pieces (stage S19, the titration pack, 2026-11-23): the bench items every titration
 * part names the same way, so one part hands the clamped burette on to the next, and the titrant played alone. Not a
 * part of its own: `build.mjs` lists only the part modules.
 *
 * The labels and contents are the hydrogen peroxide titration's bench (`public/labs/hydrogen-peroxide-redox
 * -titration.json`, `initialState.equipment`): its ring stand and burette clamp, its 50 mL burette, its titration
 * flask, its waste container and its potassium permanganate stock, which that lab standardizes against the iron(II) standard.
 */
export const STAND = "ring-stand-1";
export const BURETTE = "burette-1";
export const TITRANT_BOTTLE = "titrant-bottle-1";
export const WASTE = "waste-beaker-1";
export const FLASK = "titration-flask-1";

/** The hydrogen peroxide titration's titrant, as its bench holds it (`permanganate-stock-1`). */
export const PERMANGANATE = {
  kind: "solution",
  label: "Potassium permanganate solution",
  volumeMl: 240,
  solutes: [{ id: "potassium-permanganate", label: "Potassium permanganate", amount: 0.00489792, unit: "mol" }],
  concentration: { value: 0.020408, unit: "M" },
  contamination: [],
  wetState: "wet",
  visualState: "permanganate-solution",
};

/** What a titrant material names: the contents a teacher may swap, not the amounts in the bottle. */
export const materialOf = (contents) => ({ label: contents.label, kind: contents.kind, visualState: contents.visualState, solutes: contents.solutes });

/** The ring stand with its burette clamp and the burette, both on the tray. */
export const standItem = () => item(STAND, "ring-stand-clamp", "Ring stand and burette clamp");
export const buretteItem = () => item(BURETTE, "burette-50ml", "50 mL burette");

/** The 250 mL Erlenmeyer flask each trial is titrated in, on the tray. */
export const flaskItem = () => item(FLASK, "erlenmeyer-flask-250ml", "Titration flask");

/** The titrant's bottle, named for the titrant material, holding the hydrogen peroxide titration's stock. */
export const titrantBottle = () => item(TITRANT_BOTTLE, "reagent-bottle", "{{material.titrant}}", { ...emptyContents(), ...PERMANGANATE });

/** The empty waste beaker the rinsings and spent mixtures go into. */
export const wasteBeaker = () => item(WASTE, "waste-beaker", "Instructor-designated waste container");
