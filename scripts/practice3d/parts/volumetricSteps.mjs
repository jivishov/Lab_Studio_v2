import { action, node } from "../common.mjs";

/**
 * The steps two parts share for making up a 100 mL volumetric flask to its mark (stage S19, the brass pack,
 * 2026-11-26): Make a Solution (`makingSolution.mjs`) and Rinse a Solution into a Volumetric Flask
 * (`quantitativeTransfer.mjs`). They were Make a Solution's own until the brass pack needed them; the wording, atoms
 * and parameters are that part's, unchanged. `steps` takes the part's own item ids.
 *
 * - the flask placed and the filling funnel seated in its neck, the funnel later lifted out;
 * - a rinse into the funnel whose washings run into the flask (decided 2026-10-04), in squirts (decided 2026-10-05);
 * - water from the wash bottle to a fraction of the flask's capacity;
 * - water drawn into a dropping pipette and added drop by drop to the mark, which records the final volume;
 * - the stopper seated and the flask inverted about ten times.
 */
export const volumetricSteps = ({ flask, funnel, wash, water, pipette, stopper }) => {
  // The steps made while the funnel sits in the flask's neck.
  const FUNNEL_SEATED = {
    requiredAttachmentState: "attached",
    attachmentParentDefinitionId: "volumetric-flask",
    attachmentChildDefinitionId: "funnel",
    attachmentSnapZoneId: "volumetric-flask-funnel-seat",
    attachmentParentInstanceId: flask,
    attachmentChildInstanceId: funnel,
  };
  /** A rinse into the funnel: `portions` squirts, each of `volumeMl` when given (the runtime's 3 mL otherwise). */
  const rinse = (id, label, targetInstanceId, targetDefinitionId, tag, success, { portions = 3, volumeMl } = {}) => action(id, "rinse", label, {
    sourceDefinitionId: "wash-bottle",
    sourceInstanceId: wash,
    targetDefinitionId,
    targetInstanceId,
    washingsReceiverInstanceId: flask,
    washingsReceiverDefinitionId: "volumetric-flask",
    rinseType: "quantitative-transfer",
    rinsePortions: portions,
    ...(volumeMl === undefined ? {} : { volumeMl }),
    tag,
    ...FUNNEL_SEATED,
  }, {
    atomId: "atom.rinse.quantitative-transfer",
    interaction: { type: "rinseTarget", sourceDefinitionId: "wash-bottle", targetDefinitionId },
    roles: { "rinse-water-source": "wash-bottle", "rinsed-vessel": targetDefinitionId, "receiving-vessel": "volumetric-flask" },
    success,
  });
  const fill = (id, label, fraction, success) => ({
    ...action(id, "transfer", label, { sourceInstanceId: wash, targetInstanceId: flask, solventAddition: true }, {
      atomId: "atom.transfer.unmeasured-solvent",
      interaction: { type: "pourInto", sourceDefinitionId: "wash-bottle", targetDefinitionId: "volumetric-flask" },
      roles: { "liquid-source": "wash-bottle", "receiving-vessel": "volumetric-flask" },
      success,
    }),
    volume: { source: "target-fill-fraction", fraction },
  });

  const placeFlask = action("place-flask", "place", "Place the volumetric flask", {
    equipmentDefinitionId: "volumetric-flask",
    equipmentInstanceId: flask,
    location: "workbench",
  }, {
    atomId: "atom.place.select-clean-dry-receiving-vessel",
    interaction: { type: "dragToZone", sourceDefinitionId: "volumetric-flask", stationId: "workbench" },
    roles: { "receiving-vessel": "volumetric-flask" },
    success: "The volumetric flask is on the bench.",
  });
  const seatFunnel = action("seat-funnel", "place", "Seat the filling funnel in the flask", {
    equipmentDefinitionId: "funnel",
    sourceDefinitionId: "funnel",
    targetDefinitionId: "volumetric-flask",
    snapZoneId: "volumetric-flask-funnel-seat",
    enforceInstanceIdentity: true,
    sourceInstanceId: funnel,
    targetInstanceId: flask,
  }, {
    atomId: "atom.place.filling-funnel",
    interaction: { type: "snapIntoTarget", sourceDefinitionId: "funnel", targetDefinitionId: "volumetric-flask", snapZoneId: "volumetric-flask-funnel-seat" },
    roles: { "narrow-necked-vessel": "volumetric-flask", "filling-funnel": "funnel" },
    success: "The funnel is seated in the neck of the flask.",
  });
  const rinseFunnel = rinse("rinse-funnel-into-flask", "Rinse the funnel into the flask", funnel, "funnel", "funnel-rinsed-into-flask",
    "The funnel is rinsed into the flask.");
  const removeFunnel = action("remove-funnel", "place", "Remove the filling funnel", {
    equipmentDefinitionId: "funnel",
    sourceDefinitionId: "funnel",
    location: "workbench",
    ...FUNNEL_SEATED,
    enforceInstanceIdentity: true,
    sourceInstanceId: funnel,
  }, {
    atomId: "atom.place.remove-filling-funnel",
    interaction: { type: "dragToZone", sourceDefinitionId: "funnel", stationId: "workbench" },
    roles: { "narrow-necked-vessel": "volumetric-flask", "filling-funnel": "funnel" },
    success: "The funnel is out of the flask and on the bench.",
  });
  const fillBelowMark = fill("fill-water-below-mark", "Fill with water to just below the mark", 0.99, "The flask is filled to just below the mark.");
  const drawWater = {
    ...action("draw-water-into-pipette", "transfer", "Draw deionized water into a dropping pipette", {
      sourceInstanceId: water,
      targetInstanceId: pipette,
    }, {
      atomId: "atom.transfer.draw-into-transfer-pipette",
      interaction: { type: "pourInto", sourceDefinitionId: "beaker-150ml", targetDefinitionId: "beral-pipette" },
      roles: { "pipette-liquid-source": "beaker-150ml", "transfer-pipette": "beral-pipette" },
      success: "The dropping pipette holds deionized water.",
    }),
    volume: { source: "target-fill-fraction", fraction: 1 },
  };
  const toMark = action("bring-to-mark-dropwise", "transfer", "Bring the flask to the mark drop by drop", {
    sourceInstanceId: pipette,
    targetInstanceId: flask,
    sourceDefinitionId: "beral-pipette",
    targetDefinitionId: "volumetric-flask",
    markDispense: "target",
    markVolumeMl: 100,
    dropVolumeMl: 0.05,
    solventAddition: true,
    outputMeasurementId: "final-volume",
    outputLabel: "Final volume",
  }, {
    atomId: "atom.dilute.dropwise-to-mark",
    interaction: { type: "dispenseDrops", sourceDefinitionId: "beral-pipette", targetDefinitionId: "volumetric-flask" },
    roles: { "transfer-pipette": "beral-pipette", "final-volume-vessel": "volumetric-flask" },
    success: "The flask is at the mark.",
  });
  const stopperFlask = action("stopper-flask", "place", "Stopper the flask", {
    equipmentDefinitionId: "rubber-stopper-set",
    sourceDefinitionId: "rubber-stopper-set",
    targetDefinitionId: "volumetric-flask",
    snapZoneId: "volumetric-flask-stopper-seat",
    enforceInstanceIdentity: true,
    sourceInstanceId: stopper,
    targetInstanceId: flask,
  }, {
    atomId: "atom.place.stopper-vessel",
    interaction: { type: "snapIntoTarget", sourceDefinitionId: "rubber-stopper-set", targetDefinitionId: "volumetric-flask", snapZoneId: "volumetric-flask-stopper-seat" },
    roles: { "vessel-stopper": "rubber-stopper-set", "final-volume-vessel": "volumetric-flask" },
    success: "The flask is stoppered.",
  });
  const invertToMix = action("invert-to-mix", "mix", "Invert the flask to mix", {
    mixOperation: "invert",
    vesselInstanceId: flask,
    sourceInstanceId: flask,
    vesselDefinitionId: "volumetric-flask",
    inversions: 10,
    tag: "mixed-by-inversion",
    requiredAttachmentState: "attached",
    attachmentParentDefinitionId: "volumetric-flask",
    attachmentChildDefinitionId: "rubber-stopper-set",
    attachmentSnapZoneId: "volumetric-flask-stopper-seat",
    attachmentParentInstanceId: flask,
    attachmentChildInstanceId: stopper,
  }, {
    atomId: "atom.mix.invert-stoppered-vessel",
    interaction: { type: "recordNotebook", valueParameter: "tag" },
    roles: { "final-volume-vessel": "volumetric-flask", "vessel-stopper": "rubber-stopper-set" },
    success: "The solution is mixed.",
  });
  const observe = action("observe-solution", "observe", "Record the solution's appearance", {
    note: "{{config.solutionObservation}}",
    tag: "solution-observation",
  }, { evidence: ["observe", "notebook"], success: "Observation recorded." });

  const nodes = {
    placeFlask: node("place-flask", "Place the volumetric flask", "Place the clean, dry 100 mL volumetric flask on the bench."),
    seatFunnel: node("seat-funnel", "Seat the funnel", "Seat the filling funnel in the neck of the volumetric flask."),
    rinseFunnel: node("rinse-funnel-into-flask", "Rinse the funnel", "Rinse the inside of the funnel with three small squirts from the wash bottle, so no solid is left on it.",
      { notebookTag: "funnel-rinsed-into-flask" }),
    removeFunnel: node("remove-funnel", "Remove the funnel", "Lift the funnel out of the flask and set it on the bench."),
    fillBelowMark: node("fill-water-below-mark", "Fill to below the mark", "Add deionized water from the wash bottle until the level is just below the mark on the neck."),
    drawWater: node("draw-water-into-pipette", "Fill a dropping pipette", "Draw deionized water from the beaker into the dropping pipette."),
    toMark: node("bring-to-mark-dropwise", "Bring to the mark", "Add water one drop at a time until the bottom of the meniscus touches the mark at eye level.",
      { measurementId: "final-volume" }),
    stopperFlask: node("stopper-flask", "Stopper the flask", "Seat the stopper firmly in the neck of the flask."),
    invertToMix: node("invert-to-mix", "Invert to mix", "Holding the stopper in place, turn the flask upside down and back about ten times.", { notebookTag: "mixed-by-inversion" }),
    observe: node("observe-solution", "Record the solution's appearance", "Record in the notebook what the finished solution looks like.", undefined, "observation"),
  };

  return {
    FUNNEL_SEATED, rinse, fill, placeFlask, seatFunnel, rinseFunnel, removeFunnel, fillBelowMark, drawWater, toMark, stopperFlask, invertToMix, observe, nodes,
  };
};
