import {
  emptyContents,
  type EquipmentDefinition,
  type EquipmentInstance,
  type SnapZone,
} from "../domain/types";
import { interactionZoneById } from "../domain/interactionZones";
import stockBottleVariants from "./stockBottleVariants.json";

const stockBottleCapacityMl: Record<string, number> = {
  ...Object.fromEntries(Object.keys(stockBottleVariants).map((id) => [id, 1000])),
  "distilled-water-bottle-2l": 2000,
};

const realisticAssetById: Record<string, string> = {
  "brass-color-depth-comparison": "brass-color-depth-comparison",
  "brass-fume-hood-digestion": "brass-fume-hood-digestion",
  "analytical-balance": "analytical-balance",
  "beaker-150ml": "beaker-150ml",
  "beaker-250ml": "beaker-250ml",
  "beral-pipette": "beral-pipette",
  "buchner-funnel": "buchner-funnel",
  "burette-50ml": "burette-50ml",
  "capillary-spotter": "capillary-spotter",
  "chromatography-chamber": "chromatography-chamber",
  "chromatography-paper": "chromatography-paper",
  "conductivity-tester": "conductivity-tester",
  "crucible-tongs": "crucible-tongs",
  "crucible-with-lid": "crucible-with-lid",
  "data-collection-interface": "data-collection-interface",
  "distilled-water-bottle": "distilled-water-bottle",
  "dropper-bottle": "dropper-bottle",
  "drying-oven": "drying-oven",
  "bunsen-burner": "bunsen-burner",
  "erlenmeyer-flask-250ml": "erlenmeyer-flask-250ml",
  "filter-paper": "filter-paper",
  "foam-cup-calorimeter": "foam-cup-calorimeter",
  "funnel": "funnel",
  "funnel-stand": "funnel-stand",
  "gas-syringe": "gas-syringe",
  "graduated-pipette-10ml": "graduated-pipette-10ml",
  "graduated-cylinder": "graduated-cylinder-100ml",
  "graduated-cylinder-25ml": "graduated-cylinder-25ml",
  "hot-plate-stirrer": "hot-plate-stirrer",
  "hand-warmer-calorimeter": "hand-warmer-calorimeter-cal-00",
  "magnet": "magnet",
  "magnetic-stir-bar": "magnetic-stir-bar",
  "marble-chips": "marble-chips",
  "metric-ruler": "metric-ruler",
  "melting-point-apparatus": "melting-point-apparatus",
  "naoh-bottle": "reagent-bottle",
  "permanent-marker": "permanent-marker",
  "phenolphthalein-dropper": "dropper-bottle",
  "ph-meter": "ph-meter",
  "ph-paper": "ph-paper",
  "pipette-pump": "pipette-pump",
  "propanol-bottle": "propanol-bottle",
  "polystyrene-cup-8oz": "polystyrene-cup-8oz",
  "probe-thermometer": "probe-thermometer",
  "pencil": "pencil",
  "reagent-bottle": "reagent-bottle",
  "ring-stand": "ring-stand",
  "ring-stand-clamp": "ring-stand-clamp",
  "rubber-stopper-set": "rubber-stopper-set",
  "rubber-stopper-delivery-tube": "rubber-stopper-delivery-tube",
  "rubbing-alcohol-bottle": "rubbing-alcohol-bottle",
  "sample-bottle": "sample-bottle",
  "sample-rack": "sample-rack",
  "separatory-funnel": "separatory-funnel",
  "side-arm-filter-flask": "side-arm-filter-flask",
  "small-vial": "small-vial",
  "spectrophotometer": "spectrophotometer",
  "spatula": "spatula",
  "scoopula": "scoopula",
  "stirring-rod": "stirring-rod",
  "test-tube": "test-tube",
  "stopwatch": "stopwatch",
  "thermometer": "thermometer",
  "luer-lock-syringe": "luer-lock-syringe-empty",
  "luer-lock-syringe-locked": "luer-lock-syringe-locked",
  "locking-nail": "locking-nail",
  "reagent-tray": "reagent-tray",
  "unknown-acid-bottle": "reagent-bottle",
  "volumetric-flask": "volumetric-flask",
  "cuvette": "cuvette",
  "clay-triangle": "clay-triangle",
  "vacuum-source": "vacuum-source",
  "wire-gauze": "wire-gauze",
  "waste-beaker": "beaker-250ml",
  "wash-bottle": "wash-bottle",
  "watch-glass": "watch-glass",
  "weigh-boat": "weigh-boat",
  "wooden-calorimeter-cover": "wooden-calorimeter-cover",
};

export const publicAssetPath = (path: string): string => {
  const base = import.meta.env.BASE_URL.endsWith("/")
    ? import.meta.env.BASE_URL
    : `${import.meta.env.BASE_URL}/`;
  return `${base}${path.replace(/^\/+/, "")}`;
};

export const equipmentAssetPath = (path: string): string => publicAssetPath(path);

const assetFor = (id: string): string => {
  const realisticId = realisticAssetById[id];
  if (realisticId === "") return equipmentAssetPath(`assets/equipment/${id}.svg`);
  return realisticId
    ? equipmentAssetPath(`assets/equipment-realistic/v1/${realisticId}.svg`)
    : equipmentAssetPath(`assets/equipment/${id}.svg`);
};

/**
 * An attachment spot on an item: its id, its label and where the 2D bench draws it. What the spot accepts is
 * not written here. It is the `accepts` list of the zone with the same id in `src/domain/interactionZones.ts`,
 * which the 3D bench, the Studio's job lists and the content check read; the runtime and the technique validator
 * read `snapZones`, so taking the list from there keeps the two from disagreeing (S15, 2026-11-18). A new kind
 * a spot should take goes into that one list. `attachmentSpots.test.ts` checks that each zone is owned by the
 * item that declares it here.
 */
const spot = (id: string, label: string, x: number, y: number): SnapZone => {
  const zone = interactionZoneById.get(id);
  if (!zone) throw new Error(`Attachment spot "${id}" has no zone in src/domain/interactionZones.ts.`);
  return { id, label, accepts: [...zone.accepts], x, y };
};

const equipment = (
  id: string,
  label: string,
  category: EquipmentDefinition["category"],
  affordances: EquipmentDefinition["affordances"],
  capacityAmount = 0,
  precisionAmount = 0,
  allowedContents: string[] = ["empty"],
  snapZones: SnapZone[] = [],
  options: { shelfPlaceable?: boolean; threeDOnly?: true } = {},
): EquipmentDefinition => ({
  id,
  label,
  category,
  asset: assetFor(id),
  shelfPlaceable: options.shelfPlaceable ?? true,
  dimensions: { width: 120, height: 120, unit: "px" },
  capacity: { amount: capacityAmount, unit: capacityAmount > 0 ? "mL" : "none" },
  precision: {
    amount: precisionAmount,
    unit: precisionAmount > 0 ? (category === "measurement" ? "mL" : "g") : "none",
  },
  allowedContents,
  affordances,
  snapZones: [
    {
      id: `${id}-bench-zone`,
      label: `${label} workbench zone`,
      accepts: [id],
      x: 0,
      y: 0,
    },
    ...snapZones,
  ],
  accessibleName: label,
  ...(options.threeDOnly ? { threeDOnly: true as const } : {}),
});

export const v1EquipmentCatalog: EquipmentDefinition[] = [
  equipment(
    "brass-fume-hood-digestion",
    "Fume hood with covered brass digestion",
    "tool",
    ["draggable", "recordable"],
    0,
    0,
    ["empty"],
    [],
    { shelfPlaceable: false },
  ),
  equipment(
    "brass-color-depth-comparison",
    "Paired copper color-depth comparison",
    "measurement",
    ["draggable", "measurable", "recordable"],
  ),
  equipment(
    "analytical-balance",
    "Analytical balance",
    "measurement",
    ["draggable", "weighable", "recordable"],
    0,
    0.001,
    ["empty"],
    [
      spot("analytical-balance-pan", "Balance pan", 54, 58),
    ],
  ),
  // `solid` because the green-chemistry route's two labelled recovery containers - "Unused Sample"
  // (`purify-a-mixture-green-chemistry_2026-07-27.md` EX-08) and "Product Made from Heating
  // Samples" (EX-19) - are 250 mL beakers that receive a recovered solid, and the catalog must not
  // deny a content kind the route actually reaches.
  // The stirring rod rests standing in the beaker while a reagent is added and stirred in (Pack 2's
  // precipitation practice, decided 2026-10-05).
  equipment("beaker-250ml", "250 mL beaker", "container", [
    "draggable",
    "fillable",
    "pourable",
    "measurable",
  ], 250, 5, ["empty", "liquid", "solid", "solution", "mixture", "precipitate"], [
    spot("beaker-250ml-stirring-rod-rest", "Stirring rod standing in the beaker", 66, 40),
  ]),
  equipment("graduated-cylinder", "Graduated cylinder", "measurement", [
    "draggable",
    "fillable",
    "pourable",
    "measurable",
  ], 100, 1, ["empty", "liquid", "solution"]),
  // Made for the 3D player only (S15, decided 2026-11-16): a 3D model, no 2D picture. As the 25 mL cylinder, but
  // 0.2 mL divisions and no filling funnel seat.
  equipment("graduated-cylinder-10ml", "10 mL graduated cylinder", "measurement", [
    "draggable",
    "fillable",
    "pourable",
    "measurable",
  ], 10, 0.2, ["empty", "liquid", "solution"], [], { threeDOnly: true }),
  equipment("graduated-cylinder-25ml", "25 mL graduated cylinder", "measurement", [
    "draggable",
    "fillable",
    "pourable",
    "measurable",
  ], 25, 0.5, ["empty", "liquid", "solution"], [
    // A temporary filling funnel in the mouth, removed before the volume is read (decided 2026-09-26).
    spot("graduated-cylinder-funnel-seat", "Graduated cylinder filling funnel seat", 39, 14),
  ]),
  // `solid` because Investigation 6's K-02 puts a dry microsample into the tube before K-03 adds any
  // solvent, so the tube legitimately holds a solid on its own for one step.
  equipment("test-tube", "Test tube", "container", [
    "draggable",
    "fillable",
    "pourable",
    "recordable",
  ], 20, 0.5, ["empty", "liquid", "solid", "solution", "mixture", "precipitate"], [
    // Stoppered and inverted to mix a dilution (transmittance-dilution, decided 2026-10-05).
    spot("test-tube-stopper-seat", "Test tube stopper seat", 27, 4),
  ]),
  // `solid` and `mixture` because Make a Solution tips a weighed solid through a funnel into the dry
  // flask, then rinses it in and swirls it with water until it dissolves (decided 2026-10-04).
  equipment(
    "volumetric-flask",
    "Volumetric flask",
    "container",
    [
      "draggable",
      "fillable",
      "pourable",
      "measurable",
    ],
    100,
    0.1,
    ["empty", "liquid", "solid", "solution", "mixture"],
    [
      spot("volumetric-flask-stopper-seat", "Volumetric flask stopper seat", 49, 26),
      // A temporary filling funnel in the neck, removed before the flask is filled to its mark
      // (decided 2026-10-04).
      spot("volumetric-flask-funnel-seat", "Volumetric flask filling funnel seat", 49, 26),
    ],
  ),
  equipment(
    "burette-50ml",
    "50 mL burette",
    "measurement",
    ["draggable", "fillable", "pourable", "measurable", "recordable"],
    50,
    0.05,
    ["empty", "liquid", "solution"],
    [
      spot("burette-funnel-seat", "Burette filling funnel seat", 48.75, 23),
    ],
  ),
  equipment(
    "ring-stand-clamp",
    "Ring stand and clamp",
    "tool",
    ["draggable"],
    0,
    0,
    ["empty"],
    [
      spot("ring-stand-burette-clamp", "Burette clamp", 60, 35),
      spot("ring-stand-burette-receiver", "Receiving flask position beneath the burette", 212, 420),
    ],
  ),
  // Made for the 3D player only (S15, decided 2026-11-16): a 3D model, no 2D picture. As the 250 mL flask, but
  // without its stopper and pH probe seats.
  equipment("erlenmeyer-flask-125ml", "125 mL Erlenmeyer flask", "container", [
    "draggable",
    "fillable",
    "pourable",
    "measurable",
    "recordable",
  ], 125, 0, ["empty", "liquid", "solution", "mixture"], [], { threeDOnly: true }),
  equipment(
    "erlenmeyer-flask-250ml",
    "250 mL Erlenmeyer flask",
    "container",
    [
      "draggable",
      "fillable",
      "pourable",
      "measurable",
      "recordable",
    ],
    250,
    0,
    ["empty", "liquid", "solution", "mixture"],
    [
      spot("erlenmeyer-stopper-neck", "Flask neck stopper seat", 53, 24),
      spot("erlenmeyer-ph-probe-zone", "Liquid-access zone for the pH probe", 53, 52),
    ],
  ),
  equipment("ph-meter", "pH meter", "measurement", [
    "draggable",
    "measurable",
    "recordable",
  ], 0, 0, ["empty"]),
  equipment("dropper-bottle", "Indicator dropper bottle", "reagent", [
    "draggable",
    "pourable",
  ], 30, 1, ["empty", "liquid", "solution"]),
  equipment("phenolphthalein-dropper", "Phenolphthalein", "reagent", [
    "draggable",
    "pourable",
  ], 30, 1, ["empty", "liquid", "solution"]),
  equipment("waste-beaker", "Waste beaker", "container", [
    "draggable",
    "fillable",
    "pourable",
  ], 250, 0, ["empty", "liquid", "solution", "mixture"]),
  equipment("filter-paper", "Filter paper", "filtration", ["draggable", "filterTarget"], 0, 0, [
    "empty",
    "precipitate",
  ]),
  equipment("chromatography-paper", "Chromatography paper", "chromatography", [
    "draggable",
    "spotTarget",
    "recordable",
  ], 0, 0, ["empty", "mixture"]),
  equipment(
    "chromatography-chamber",
    "Chromatography chamber",
    "chromatography",
    ["draggable", "fillable", "pourable", "chromatographyChamber"],
    50,
    1,
    ["empty", "liquid"],
    [
      spot("chromatography-chamber-paper-slot", "Paper slot in solvent chamber", 78, 84),
    ],
  ),
  equipment("capillary-spotter", "Capillary spotter", "tool", ["draggable", "fillable", "pourable"], 1, 0, [
    "liquid",
    "solution",
    "mixture",
  ]),
  equipment("metric-ruler", "Metric ruler", "measurement", [
    "draggable",
    "measurable",
    "recordable",
  ], 0, 0),
  equipment("pencil", "Pencil", "tool", ["draggable", "recordable"], 0, 0, ["empty"]),
  equipment(
    "ring-stand",
    "Ring stand",
    "filtration",
    ["draggable"],
    0,
    0,
    ["empty"],
    [
      spot("ring-stand-funnel-seat", "Circular funnel support ring", 113, 190),
      spot("ring-stand-clay-triangle-seat", "Clay triangle support ring", 126, 194),
      spot("ring-stand-crucible-seat", "Crucible seat on clay triangle", 126, 166),
      spot("ring-stand-calorimeter-support", "Calorimeter cup support ring", 126, 194),
      spot("ring-stand-stirrer-bay", "Magnetic stirrer position beneath the support ring", 142, 378),
      // The Bunsen burner stands on the base under the ring, its flame below the crucible (HEAT-05; Pack 2).
      spot("ring-stand-burner-bay", "Burner position beneath the support ring", 142, 378),
    ],
  ),
  equipment("funnel", "Glass funnel", "filtration", ["draggable"], 0, 0, ["empty"]),
  equipment(
    "funnel-stand",
    "Funnel and stand",
    "filtration",
    ["draggable", "filterTarget", "fillable"],
    150,
    0,
    ["empty", "liquid", "mixture", "precipitate"],
    [
      spot("funnel-stand-paper-seat", "Filter paper seat", 127, 154),
      spot("funnel-receiving-vessel-zone", "Receiving vessel under funnel", 127, 315),
    ],
    { shelfPlaceable: false },
  ),
  equipment("wash-bottle", "Wash bottle", "reagent", ["draggable", "pourable"], 500, 5, [
    "liquid",
  ]),
  equipment(
    "drying-oven",
    "Drying oven",
    "heating",
    ["heatSource"],
    0,
    0,
    ["empty", "precipitate"],
    [
      spot("drying-oven-chamber", "Oven chamber", 60, 62),
    ],
  ),
  equipment(
    "watch-glass",
    "Watch glass",
    "container",
    ["draggable", "fillable", "pourable", "weighable", "recordable"],
    0,
    0.001,
    ["empty", "solid", "precipitate"],
    [
      spot("watch-glass-paper-seat", "Paper seat on watch glass", 51, 30),
    ],
  ),
  // `pourable` because Investigation 10's T-11 tips the weighed chips into the acid, and the
  // reducer's solid-transfer branch rejects a source without the affordance. No content used marble
  // chips as a transfer source before, so the addition changes no existing behaviour.
  equipment("marble-chips", "Marble chips", "sample", [
    "draggable",
    "weighable",
    "recordable",
    "pourable",
  ], 0, 0.001, ["solid"]),
  equipment(
    "rubber-stopper-delivery-tube",
    "Rubber stopper with delivery tube",
    "tool",
    ["draggable"],
    0,
    0,
    ["empty"],
    [
      spot("delivery-tube-gas-syringe-port", "Delivery tube gas syringe port", 132, 30),
    ],
  ),
  equipment("gas-syringe", "Gas syringe", "measurement", [
    "draggable",
    "measurable",
    "recordable",
  ], 100, 1, ["empty"], [
    // 3D only (S19 pack 9, 2026-11-26, C51): the reaction flask's place beside the syringe's stand.
    spot("gas-syringe-flask-seat", "Reaction flask position beside the gas syringe", 30, 120),
  ]),
  equipment("stopwatch", "Stopwatch", "measurement", [
    "draggable",
    "recordable",
  ], 0, 0, ["empty"]),
  equipment("thermometer", "Thermometer", "measurement", [
    "draggable",
    "measurable",
    "recordable",
  ], 0, 0, ["empty"]),
  equipment(
    "probe-thermometer",
    "Probe thermometer",
    "measurement",
    ["draggable", "measurable", "recordable"],
    0,
    0,
    ["empty"],
  ),
  equipment(
    "hot-plate-stirrer",
    "Hot plate stirrer",
    "heating",
    ["draggable", "heatSource"],
    0,
    0,
    ["empty"],
    [
      spot("hot-plate-stirrer-deck", "Hot plate heating surface", 77, 34),
    ],
  ),
  equipment("magnetic-stir-bar", "Magnetic stir bar", "tool", ["draggable"], 0, 0, ["empty"]),
  // `pourable` because EX-19 recovers the cooled product out of the crucible, and the solid-transfer
  // path rejects a source without the affordance ("The selected source is not pourable.").
  //
  // This widens a capability, so the newly reachable surface was checked rather than assumed: all
  // nine shipped actions naming this crucible as their source are `weigh`/`dry`/`cool` with
  // `readInstrument`/`placeInInstrument` interactions, none of which consults `pourable`, so no
  // existing traversal changes. What the affordance newly permits is the crucible passing the
  // solid-transfer source gate, the interaction-intent pour gate, and the authoring-time pour-source
  // checks in domain and studio validation. It also makes the crucible structurally eligible as a
  // configured solid-stock container, which stays unreachable because that handler additionally
  // requires the container the setup step itself declares.
  equipment("crucible-with-lid", "Crucible with lid", "container", [
    "draggable",
    "fillable",
    "pourable",
    "weighable",
    "recordable",
  ], 0, 0.001, ["empty", "solid", "mixture"]),
  equipment("crucible-tongs", "Crucible tongs", "tool", ["draggable"], 0, 0),
  equipment("clay-triangle", "Clay triangle", "heating", ["draggable"], 0, 0, ["empty"]),
  equipment("wire-gauze", "Wire gauze", "heating", ["draggable"], 0, 0, ["empty"]),
  equipment("bunsen-burner", "Bunsen burner", "heating", [
    "draggable",
    "heatSource",
  ], 0, 0),
  equipment("reagent-bottle", "Reagent bottle", "reagent", ["draggable", "pourable"], 250, 1, [
    "liquid",
    "solution",
    "solid",
  ]),
  equipment("distilled-water-bottle", "Distilled water bottle", "reagent", ["draggable", "pourable"], 500, 1, [
    "liquid",
    "solution",
  ]),
  equipment("propanol-bottle", "2-propanol bottle", "reagent", ["draggable", "pourable"], 250, 1, [
    "liquid",
    "solution",
  ]),
  equipment("rubbing-alcohol-bottle", "Rubbing alcohol bottle", "reagent", ["draggable", "pourable"], 250, 1, [
    "liquid",
    "solution",
  ]),
  equipment("unknown-acid-bottle", "Unknown acid", "reagent", ["draggable", "pourable"], 250, 1, [
    "liquid",
    "solution",
  ]),
  equipment("naoh-bottle", "0.100 M NaOH", "reagent", ["draggable", "pourable"], 250, 1, [
    "liquid",
    "solution",
  ]),
  // `solid` because the teacher's configured solid master stock is established in this bottle
  // before EX-06 loads the planned mixture, and a solid-mass `sourceInventory` is refused unless
  // the named container may hold a solid as well as pour one out.
  equipment("sample-bottle", "Sample bottle", "sample", [
    "draggable",
    "fillable",
    "pourable",
    "recordable",
  ], 125, 0, ["empty", "liquid", "solid", "solution", "mixture"]),
  equipment(
    "separatory-funnel",
    "Separatory funnel",
    "container",
    ["draggable", "fillable", "pourable", "recordable"],
    250,
    0,
    ["empty", "liquid", "solution", "mixture"],
  ),
  equipment("sample-rack", "Sample rack", "sample", ["draggable", "recordable"], 0, 0, [
    "empty",
  ], [
    spot("sample-rack-slot-1", "Rack slot 1", 16, 18),
    spot("sample-rack-slot-2", "Rack slot 2", 36, 18),
    spot("sample-rack-slot-3", "Rack slot 3", 56, 18),
    spot("sample-rack-slot-4", "Rack slot 4", 76, 18),
    spot("sample-rack-slot-5", "Rack slot 5", 96, 18),
    spot("sample-rack-slot-6", "Rack slot 6", 116, 18),
  ]),
  equipment("small-vial", "Small vial", "reagent", ["draggable", "pourable"], 20, 0.01, [
    "empty",
    "solid",
    "solution",
  ]),
  equipment("reagent-tray", "Reagent tray", "tool", ["draggable", "recordable"], 0, 0, [
    "empty",
  ]),
  equipment(
    "luer-lock-syringe",
    "Modified Luer Lock syringe",
    "measurement",
    ["draggable", "fillable", "measurable", "pourable", "recordable"],
    60,
    1,
    ["empty", "liquid", "solution", "mixture"],
    [
      spot("luer-lock-syringe-plunger-hole", "Plunger locking hole", 60, 106),
    ],
  ),
  equipment("locking-nail", "Syringe locking nail", "tool", ["draggable"], 0, 0, ["empty"]),
  equipment("luer-lock-syringe-locked", "Locked luer-lock syringe", "measurement", [
    "draggable",
    "fillable",
    "measurable",
    "pourable",
    "recordable",
  ], 60, 1, ["empty", "liquid", "solution", "mixture"]),
  equipment("cuvette", "Cuvette", "measurement", [
    "draggable",
    "fillable",
    "measurable",
    "recordable",
  ], 4, 0.1, ["empty", "liquid", "solution"]),
  equipment(
    "spectrophotometer",
    "Spectrophotometer",
    "measurement",
    ["draggable", "measurable", "recordable"],
    0,
    0,
    ["empty"],
    [
      spot("spectrophotometer-cuvette-slot", "Cuvette slot", 112, 74),
    ],
  ),
  equipment("rubber-stopper-set", "Rubber stopper", "tool", ["draggable"], 0, 0, ["empty"]),
  // Made for the 3D player only (S15, decided 2026-11-16): a 3D model, no 2D picture. Otherwise as the 150 mL beaker.
  equipment("beaker-100ml", "100 mL beaker", "container", [
    "draggable",
    "fillable",
    "pourable",
    "measurable",
  ], 100, 5, ["empty", "liquid", "solution", "mixture", "precipitate"], [], { threeDOnly: true }),
  equipment("beaker-150ml", "150 mL beaker", "container", [
    "draggable",
    "fillable",
    "pourable",
    "measurable",
  ], 150, 5, ["empty", "liquid", "solution", "mixture", "precipitate"]),
  equipment(
    "polystyrene-cup-8oz",
    "8 ounce polystyrene cup",
    "container",
    ["draggable", "fillable", "pourable", "recordable"],
    237,
    0,
    ["empty", "liquid", "solution", "mixture"],
    [
      spot("polystyrene-cup-inner-nest", "Inner cup nesting area", 59, 61),
      spot("polystyrene-cup-cover-seat", "Wooden cover seat", 59, 25),
      spot("polystyrene-cup-stir-bar-zone", "Inner cup stir bar zone", 59, 94),
    ],
  ),
  equipment(
    "wooden-calorimeter-cover",
    "Wooden calorimeter cover",
    "tool",
    ["draggable"],
    0,
    0,
    ["empty"],
    [
      spot("wooden-cover-probe-hole", "Thermometer hole in wooden cover", 59, 24),
    ],
  ),
  equipment("weigh-boat", "Weighing boat", "container", [
    "draggable",
    "fillable",
    "pourable",
    "weighable",
  ], 0, 0.001, ["empty", "solid"]),
  equipment(
    "hand-warmer-calorimeter",
    "Hand-warmer calorimeter assembly",
    "container",
    ["fillable", "pourable", "recordable"],
    237,
    0,
    ["empty", "liquid", "solution", "mixture"],
    [
      spot("hand-warmer-stirrer-base", "Magnetic stirrer position on the stand base beneath the support ring", 59, 83),
      spot("hand-warmer-cup-support-ring", "Outer cup position through the support ring", 59, 51),
      spot("hand-warmer-inner-cup-nest", "Inner cup nesting position", 59, 51),
      spot("hand-warmer-cover-seat", "Wooden cover seat", 59, 39),
      spot("hand-warmer-probe-hole", "Probe hole in the wooden cover", 59, 38),
      spot("hand-warmer-stir-bar-well", "Inner cup stir bar zone", 59, 63),
    ],
    { shelfPlaceable: false },
  ),
  // Two nested 8 oz foam cups under a cover, as the 3D model draws them (S19 pack 9, 2026-11-26, C56): 237 mL, emptied
  // by tipping, with the cover's hole the thermometer goes through. No shipped 2D lab places it.
  equipment("foam-cup-calorimeter", "Foam cup calorimeter", "container", [
    "draggable",
    "fillable",
    "pourable",
    "recordable",
  ], 237, 1, ["empty", "liquid", "solution", "mixture"], [
    spot("foam-cup-calorimeter-probe-hole", "Thermometer hole in the cover", 60, 20),
  ]),
  equipment(
    "buchner-funnel",
    "Buchner funnel",
    "filtration",
    ["draggable", "filterTarget", "fillable"],
    100,
    0,
    ["empty", "liquid", "mixture", "precipitate"],
    [
      spot("buchner-funnel-paper-seat", "Buchner funnel perforated plate", 50, 32),
      spot("buchner-funnel-receiver-neck", "Side-arm flask neck under Buchner funnel", 50, 86),
    ],
  ),
  equipment("side-arm-filter-flask", "Side-arm filter flask", "container", [
    "draggable",
    "fillable",
    "pourable",
    "recordable",
  ], 250, 0, ["empty", "liquid", "solution", "mixture", "precipitate"]),
  equipment("vacuum-source", "Vacuum source", "tool", ["draggable", "recordable"], 0, 0, [
    "empty",
  ]),
  equipment("conductivity-tester", "Conductivity tester", "measurement", [
    "draggable",
    "measurable",
    "recordable",
  ], 0, 0, ["empty"]),
  equipment("melting-point-apparatus", "Melting point apparatus", "measurement", [
    "draggable",
    "heatSource",
    "measurable",
    "recordable",
  ], 0, 0, ["empty"]),
  equipment("ph-paper", "pH paper", "measurement", [
    "draggable",
    "measurable",
    "recordable",
  ], 0, 0, ["empty", "liquid", "solution"]),
  equipment("permanent-marker", "Permanent marker", "tool", ["draggable", "recordable"], 0, 0, [
    "empty",
  ]),
  equipment("magnet", "Magnet", "tool", ["draggable", "recordable"], 0, 0, ["empty"]),
  equipment("data-collection-interface", "Data collection interface", "measurement", [
    "draggable",
    "recordable",
  ], 0, 0, ["empty"]),
  equipment("graduated-pipette-10ml", "10 mL graduated pipette", "measurement", [
    "draggable",
    "fillable",
    "pourable",
    "measurable",
  ], 10, 0.1, ["empty", "liquid", "solution"], [
    // A pipette pump fitted on the top end; liquid is never drawn by mouth (decided 2026-10-02).
    spot("graduated-pipette-pump-seat", "Graduated pipette pump seat", 21, 4),
  ]),
  equipment("beral-pipette", "Beral pipette", "tool", [
    "draggable",
    "fillable",
    "pourable",
  ], 3, 0.2, ["empty", "liquid", "solution"]),
  equipment("pipette-pump", "Pipette pump", "tool", ["draggable"], 0, 0, ["empty"]),
  equipment("spatula", "Spatula", "tool", ["draggable"], 0, 0, ["empty", "solid"]),
  equipment("scoopula", "Metal scoopula", "tool", ["draggable"], 0, 0, ["solid"]),
  equipment("stirring-rod", "Stirring rod", "tool", ["draggable"], 0, 0),
  // Pack 2 (decided 2026-10-05): a heat-safe pad that hot glassware cools on (the source's cooling
  // surface, S-05/S-06), and the bench's sink, which the filtrate is poured down (FD-12, S-07).
  equipment("heat-safe-pad", "Heat-safe pad", "heating", ["draggable"], 0, 0, ["empty"], [
    spot("heat-safe-pad-surface", "Heat-safe pad surface", 60, 40),
  ]),
  // A liquid poured into it runs down the drain (the reducer's `toDrain` transfer keeps nothing in it).
  equipment("lab-sink", "Sink", "tool", ["fillable"], 7500, 0, ["empty", "liquid", "solution", "mixture"], [], { shelfPlaceable: false }),
];

// Explicit stock sizes preserve the original bottle capacities used by other activities.
for (const [id, baseId] of Object.entries(stockBottleVariants)) {
  const base = v1EquipmentCatalog.find((item) => item.id === baseId)!;
  const capacityMl = stockBottleCapacityMl[id] ?? 1000;
  const capacityLabel = capacityMl % 1000 === 0 ? `${capacityMl / 1000} L` : `${capacityMl} mL`;
  v1EquipmentCatalog.push({
    ...base,
    id,
    label: `${base.label} (${capacityLabel})`,
    accessibleName: `${base.accessibleName} (${capacityLabel})`,
    capacity: { amount: capacityMl, unit: "mL" },
    snapZones: base.snapZones.map((zone) => ({
      ...zone,
      id: zone.id.replace(baseId, id),
      accepts: zone.accepts.map((accepted) => accepted === baseId ? id : accepted),
    })),
  });
}

/**
 * Kinds made for the 3D player that 2D never lists. `v1EquipmentCatalog` above is the list the 2D Teacher Studio's
 * equipment list, the Studio assistant's catalogue search and the 2D shelf read, so a kind kept here leaves them as they
 * were (the verifiers' S2 of 2026-12-25). The runtime, its validation and the 3D player find it through `equipmentById`,
 * and the 3D Studio lists it beside the catalogue (`src/studio3d/equipment3d/catalogue3d.ts`). The 10 mL cylinder, the
 * 125 mL Erlenmeyer flask and the 100 mL beaker (S15) are 3D-only too, but stay in `v1EquipmentCatalog`, as they have
 * since 2026-11-16.
 */
export const threeDOnlyEquipmentExtension: EquipmentDefinition[] = [
  // Made for the 3D player only (the pH paper atom, approved by Emil on 2026-12-24): a 3D model, no 2D picture. One
  // strip of universal indicator paper, torn off before the lab; single-use, it keeps the colour of the solution it was
  // dipped in. `ph-paper` is the dispenser box, whose display shows a teacher-prepared reading.
  equipment("ph-paper-strip", "pH paper strip", "measurement", [
    "draggable",
    "measurable",
    "recordable",
  ], 0, 0, ["empty"], [], { threeDOnly: true }),
];

export const equipmentById = new Map(
  [...v1EquipmentCatalog, ...threeDOnlyEquipmentExtension].map((item) => [item.id, item]),
);

export const createEquipmentInstance = (
  definitionId: string,
  suffix = "1",
  location: EquipmentInstance["location"] = "shelf",
): EquipmentInstance => {
  const definition = equipmentById.get(definitionId);
  if (!definition) {
    throw new Error(`Unknown equipment definition: ${definitionId}`);
  }
  return {
    id: `${definitionId}-${suffix}`,
    definitionId,
    label: definition.label,
    location,
    contents: emptyContents(),
  };
};

export const groupedEquipment = v1EquipmentCatalog.reduce<Record<string, EquipmentDefinition[]>>(
  (groups, item) => {
    groups[item.category] = [...(groups[item.category] ?? []), item];
    return groups;
  },
  {},
);
