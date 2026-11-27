"""Writes the S19 pack 5 experiment document: What Makes Hard Water Hard?, composed from catalogue parts.

It wrote `planning/2026-09-23_lab-studio-3d/evidence/S19_hard_water_analysis.experiment.json` (commit `8a65891`) from a
session scratchpad and was kept there; it moved here on 2026-11-27 (M15 of the fidelity review of S00-S20), unchanged
but for this note and LF line endings. It still writes that file byte for byte. Run it from the repository root:
`py -3.13 scripts/practice3d/makeHardWaterAnalysisEvidence.py`. A change to the experiment goes here and the file is
rewritten, so the two never diverge.
"""
import json
import pathlib

OUT = pathlib.Path('planning/2026-09-23_lab-studio-3d/evidence/S19_hard_water_analysis.experiment.json')

EMPTY = {"kind": "empty", "label": "empty", "solutes": [], "contamination": [], "wetState": "dry", "visualState": "empty"}


def liquid(label, volume, kind="liquid", visual="clear-liquid"):
    return {"kind": kind, "label": label, "solutes": [], "contamination": [], "wetState": "wet", "visualState": visual, "volumeMl": volume}


def solid(label, solute):
    return {"kind": "solid", "label": label, "massG": 10, "solutes": [{"id": solute, "label": label, "amount": 10, "unit": "g"}],
            "contamination": [], "wetState": "dry", "visualState": "powder"}


def item(id, definition, label, location="shelf", contents=None):
    return {"id": id, "definitionId": definition, "label": label, "location": location, "contents": contents or dict(EMPTY)}


bench = [
    # Shared through the whole experiment.
    item("analytical-balance-1", "analytical-balance", "Analytical balance", "workbench"),
    item("wash-bottle-1", "wash-bottle", "Wash bottle", "workbench", liquid("Deionized water", 500)),
    item("stirring-rod-1", "stirring-rod", "Stirring rod"),
    item("graduated-cylinder-1", "graduated-cylinder-25ml", "25 mL graduated cylinder"),
    item("beral-pipette-1", "beral-pipette", "Dropping pipette (carbonate)"),
    item("vacuum-source-1", "vacuum-source", "Vacuum pump", "workbench"),
    item("drying-oven-1", "drying-oven", "Drying oven", "workbench"),
    item("heat-safe-pad-1", "heat-safe-pad", "Heat-safe pad", "workbench"),
    item("lab-sink-1", "lab-sink", "Sink", "workbench"),
    item("crucible-tongs-1", "crucible-tongs", "Crucible tongs"),
    # The practice preparation.
    item("carbonate-bottle-1", "reagent-bottle", "Sodium carbonate", contents=solid("Sodium carbonate", "sodium-carbonate")),
    item("chloride-bottle-1", "reagent-bottle", "Calcium chloride", contents=solid("Calcium chloride", "calcium-chloride")),
    item("spatula-1", "spatula", "Spatula"),
    item("weigh-boat-1", "weigh-boat", "Weighing boat"),
    item("water-bottle-1", "distilled-water-bottle", "Distilled water", "workbench", liquid("Distilled water", 100)),
    item("carbonate-beaker-1", "beaker-250ml", "Sodium carbonate beaker"),
    item("practice-beaker-1", "beaker-250ml", "Calcium chloride beaker"),
    # One Buchner funnel and filter flask, rinsed and used for each run; a fresh paper and a labelled watch glass for each.
    item("buchner-funnel-1", "buchner-funnel", "Buchner funnel", "workbench"),
    item("filter-flask-1", "side-arm-filter-flask", "Side-arm filter flask", "workbench"),
    *[entry for run, name in (("p", "practice"), ("c", "Sample C"), ("d", "Sample D")) for entry in (
        item(f"filter-paper-{run}", "filter-paper", f"Filter paper ({name})"),
        item(f"watch-glass-{run}", "watch-glass", f"Watch glass labelled {name}"),
    )],
    # The two samples.
    *[entry for run in ("C", "D") for entry in (
        item(f"sample-bottle-{run.lower()}", "sample-bottle", f"Sample {run}", "workbench", liquid(f"Sample {run} (concentrated)", 120)),
        item(f"sample-portion-{run.lower()}", "beaker-150ml", f"Sample {run} for the dropper", "workbench", liquid(f"Sample {run} (concentrated)", 10)),
        item(f"sample-beaker-{run.lower()}", "beaker-250ml", f"Sample {run} beaker"),
    )],
    item("sample-pipette-1", "beral-pipette", "Dropping pipette (samples)"),
    item("reagent-beaker-1", "beaker-150ml", "Sodium carbonate solution, 0.50 M", "workbench",
         liquid("Sodium carbonate solution, 0.50 M", {"setup": "workingPortionMl"}, "solution", "clear-solution")),
]

FILTER_ITEMS = lambda run, beaker: {
    "beaker-250ml-1": beaker, "stirring-rod-1": "stirring-rod-1", "analytical-balance-1": "analytical-balance-1",
    "buchner-funnel-1": "buchner-funnel-1", "side-arm-filter-flask-1": "filter-flask-1", "filter-paper-1": f"filter-paper-{run}",
    "vacuum-source-1": "vacuum-source-1", "wash-bottle-1": "wash-bottle-1",
}
DRY_ITEMS = lambda run: {
    "drying-oven-1": "drying-oven-1", "buchner-funnel-1": "buchner-funnel-1", "filter-paper-1": f"filter-paper-{run}",
    "side-arm-filter-flask-1": "filter-flask-1", "analytical-balance-1": "analytical-balance-1", "heat-safe-pad-1": "heat-safe-pad-1",
    "lab-sink-1": "lab-sink-1", "watch-glass-1": f"watch-glass-{run}", "crucible-tongs-1": "crucible-tongs-1", "scoopula-1": "spatula-1",
}
DRY_VALUES = lambda filtration, glass: {
    "paperMassG": {"setup": "paperMassG"}, "watchGlassMassG": {"setup": glass}, "firstDryingMinutes": {"setup": "firstDryingMinutes"},
    "filterPaperMassMeasurementId": {"from": {"part": filtration, "output": "filter-paper-mass"}},
}

# Hardness of the source water: the CaCO3 mass in g x 1,000,000 / the aliquot in mL is mg/L as CaCO3 in the concentrated
# aliquot; the samples were concentrated 200 times, so the source water's hardness is that / 200 (the 2D lab's step).
FORMULA = {
    "tree": {"op": "div", "args": [
        {"op": "div", "args": [{"op": "mul", "args": [{"input": "mass"}, {"number": 1000000}]}, {"input": "volume"}]},
        {"constant": "concentrationFactor"},
    ]},
    "inputs": {
        "volume": {"need": "sampleVolumeMeasurementId", "label": "the aliquot's volume, as measured"},
        "mass": {"need": "precipitateMassCalculationId", "label": "the dry solid's mass at constant mass, by difference"},
    },
    "constants": {"concentrationFactor": {
        "value": 200, "label": "How many times the samples were concentrated",
        "source": "The investigation's samples are preconcentrated 200 times (public/techniques/hard-water-two-sample-inquiry.json, preconcentrationFactor 200)",
    }},
    "decimalPlaces": 0,
    "unit": "mg/L as CaCO3",
}


def sample(run):
    low = run.lower()
    return [
        {"instanceId": f"measure-{low}", "title": f"Measure Sample {run}", "part": "measuring-volume-3d",
         "items": {"graduated-cylinder-1": "graduated-cylinder-1", "sample-bottle-1": f"sample-bottle-{low}",
                   "sample-portion-1": f"sample-portion-{low}", "beral-pipette-1": "sample-pipette-1"},
         "values": {"targetVolumeMl": {"setup": "sampleVolumeMl"}, "pourVolumeMl": {"setup": "sampleVolumeMl", "offset": -1}}},
        {"instanceId": f"transfer-{low}", "title": f"Transfer Sample {run}", "part": "transfer-3d",
         "items": {"graduated-cylinder-1": "graduated-cylinder-1", "beaker-250ml-1": f"sample-beaker-{low}", "wash-bottle-1": "wash-bottle-1"},
         "values": {"transferObservation": {"setup": "transferObservation"}}},
        {"instanceId": f"precipitate-{low}", "title": f"Precipitate Sample {run}'s calcium", "part": "hard-water-precipitation-3d",
         "items": {"beaker-250ml-1": f"sample-beaker-{low}", "reagent-beaker-1": "reagent-beaker-1", "stirring-rod-1": "stirring-rod-1",
                   "beral-pipette-1": "beral-pipette-1", "wash-bottle-1": "wash-bottle-1"},
         "values": {"reagentVolumeMl": {"setup": "sampleReagentMl"}, "precipitateMassG": {"setup": f"sample{run}PrecipitateMassG"},
                    "precipitateObservation": {"setup": "precipitateObservation"}, "completenessObservation": {"setup": "completenessObservation"}}},
        {"instanceId": f"filter-{low}", "title": f"Filter Sample {run} by suction", "part": "vacuum-filtration-3d",
         "items": FILTER_ITEMS(low, f"sample-beaker-{low}"), "values": {"paperMassG": {"setup": "paperMassG"}}},
        {"instanceId": f"dry-{low}", "title": f"Dry Sample {run} to constant mass", "part": "constant-mass-drying-3d",
         "items": DRY_ITEMS(low), "values": DRY_VALUES(f"filter-{low}", f"glass{run}MassG")},
        {"instanceId": f"hardness-{low}", "title": f"Calculate Sample {run}'s hardness", "part": "hard-water-calculation-3d", "items": {},
         "values": {"sampleVolumeMeasurementId": {"from": {"part": f"measure-{low}", "output": "sample-volume"}},
                    "precipitateMassCalculationId": {"from": {"part": f"dry-{low}", "output": "precipitate-mass"}},
                    "calculationTolerance": 0.5},
         "words": {"step": f"Calculate Sample {run}'s hardness",
                   "question": f"Calculate the hardness of the water Sample {run} came from, in mg/L as CaCO3: the dry solid's mass in grams "
                               "× 1,000,000 ÷ the aliquot's volume in millilitres gives the concentrated aliquot's hardness, and the sample was "
                               "concentrated 200 times, so divide by 200. Enter it.",
                   "done": "The hardness is within tolerance."},
         "formula": FORMULA},
    ]


parts = [
    {"instanceId": "weigh-carbonate", "title": "Weigh the sodium carbonate", "part": "weighing-3d",
     "items": {"analytical-balance-1": "analytical-balance-1", "weigh-boat-1": "weigh-boat-1", "reagent-bottle-1": "carbonate-bottle-1", "spatula-1": "spatula-1"},
     "values": {"solidMassG": {"setup": "carbonateMassG"}}},
    {"instanceId": "dissolve-carbonate", "title": "Dissolve it in 20 mL of water", "part": "dissolving-3d",
     "items": {"beaker-250ml-1": "carbonate-beaker-1", "weigh-boat-1": "weigh-boat-1", "water-bottle-1": "water-bottle-1",
               "graduated-cylinder-1": "graduated-cylinder-1", "stirring-rod-1": "stirring-rod-1", "wash-bottle-1": "wash-bottle-1"},
     "values": {"soluteId": "sodium-carbonate", "solventVolumeMl": 20, "solutionObservation": "Clear and colourless, with no solid left"}},
    {"instanceId": "weigh-chloride", "title": "Weigh the calcium chloride", "part": "weighing-3d",
     "items": {"analytical-balance-1": "analytical-balance-1", "weigh-boat-1": "weigh-boat-1", "reagent-bottle-1": "chloride-bottle-1", "spatula-1": "spatula-1"},
     "values": {"solidMassG": {"setup": "chlorideMassG"}}},
    {"instanceId": "dissolve-chloride", "title": "Dissolve it in 20 mL of water", "part": "dissolving-3d",
     "items": {"beaker-250ml-1": "practice-beaker-1", "weigh-boat-1": "weigh-boat-1", "water-bottle-1": "water-bottle-1",
               "graduated-cylinder-1": "graduated-cylinder-1", "stirring-rod-1": "stirring-rod-1", "wash-bottle-1": "wash-bottle-1"},
     "values": {"soluteId": "calcium-chloride", "solventVolumeMl": 20, "solutionObservation": "Clear and colourless, with no solid left"}},
    {"instanceId": "precipitate-practice", "title": "Mix the two solutions", "part": "hard-water-precipitation-3d",
     "items": {"beaker-250ml-1": "practice-beaker-1", "reagent-beaker-1": "carbonate-beaker-1", "stirring-rod-1": "stirring-rod-1",
               "beral-pipette-1": "beral-pipette-1", "wash-bottle-1": "wash-bottle-1"},
     "values": {"reagentVolumeMl": {"setup": "practiceReagentMl"}, "precipitateMassG": {"setup": "practicePrecipitateMassG"},
                "precipitateObservation": {"setup": "precipitateObservation"}, "completenessObservation": {"setup": "completenessObservation"}}},
    {"instanceId": "filter-practice", "title": "Filter the practice precipitate by suction", "part": "vacuum-filtration-3d",
     "items": FILTER_ITEMS("p", "practice-beaker-1"), "values": {"paperMassG": {"setup": "paperMassG"}}},
    {"instanceId": "dry-practice", "title": "Dry it to constant mass", "part": "constant-mass-drying-3d",
     "items": DRY_ITEMS("p"), "values": DRY_VALUES("filter-practice", "glassPracticeMassG")},
    *sample("C"),
    *sample("D"),
]

steps = [
    {"id": "plan", "title": "Plan the samples' analysis", "after": "dry-practice", "steps": [
        {"kind": "record", "id": "plan-reasoning", "title": "Explain why the calcium comes out completely",
         "description": "Use the prelab Ksp evidence to explain why calcium carbonate precipitates, and why an excess of carbonate takes nearly all the calcium out.",
         "tag": "ksp-reasoning", "input": {"inputMode": "text", "inputLabel": "Why calcium carbonate precipitates, and why the carbonate is in excess"}},
        {"kind": "record", "id": "plan-procedure", "title": "Write your procedure for Samples C and D",
         "description": "Write the step-by-step procedure for the two samples: the 20 mL aliquots, the 12 mL of 0.50 M sodium carbonate, suction filtration, drying to constant mass, a data table and the calculations, kept separate for each sample.",
         "tag": "inquiry-procedure", "input": {"inputMode": "text", "inputLabel": "Your procedure, data table and calculations for both samples"}},
        {"kind": "approval", "id": "approve-plan", "title": "Teacher's approval",
         "description": "Your teacher checks your plan before you start on the samples.", "tag": "inquiry-plan-approved"},
    ]},
    {"id": "sample-c-uncertainty", "title": "Sample C's uncertainty", "after": "hardness-c", "steps": [
        {"kind": "record", "id": "uncertainty-c", "title": "Weigh up Sample C's uncertainty",
         "description": "Separate the balance's readability from what the method loses or keeps: solid left in the beaker, solid washed through, soluble salts and water left in the solid, and that this is one trial.",
         "tag": "sample-c-uncertainty", "input": {"inputMode": "text", "inputLabel": "Sample C: the uncertainty in your result and where it comes from"}},
    ]},
    {"id": "report", "title": "Weigh up, compare and recommend", "after": "hardness-d", "steps": [
        {"kind": "record", "id": "uncertainty-d", "title": "Weigh up Sample D's uncertainty",
         "description": "Separate the balance's readability from what the method loses or keeps: solid left in the beaker, solid washed through, soluble salts and water left in the solid, and that this is one trial.",
         "tag": "sample-d-uncertainty", "input": {"inputMode": "text", "inputLabel": "Sample D: the uncertainty in your result and where it comes from"}},

        {"kind": "record", "id": "class-results", "title": "Read the class's other results",
         "description": "Your teacher's class table gives the other groups' Samples A, B, E and F at 35, 70, 160 and 210 mg/L as CaCO3. These are simulated class results, not measurements you made.",
         "tag": "class-results-read"},
        {"kind": "record", "id": "rank-samples", "title": "Rank all six samples",
         "description": "Order all six samples, your C and D with the class's four, from softest to hardest, keeping ties and uncertainty rather than inventing precision.",
         "tag": "class-ranking", "input": {"inputMode": "text", "inputLabel": "The six samples, softest to hardest"}},
        {"kind": "record", "id": "remaining-ions", "title": "Say which ions are left",
         "description": "Name the ions left in the water after the calcium carbonate is removed, and explain why softening by precipitation is not the same as ion exchange.",
         "tag": "remaining-ions", "input": {"inputMode": "text", "inputLabel": "The ions left, and precipitation softening versus ion exchange"}},
        {"kind": "record", "id": "client-letter", "title": "Write the client letter",
         "description": "Write to the client: the method, your two results with their uncertainty, which area's water is softest, and a cautious recommendation about a softener.",
         "tag": "client-letter", "input": {"inputMode": "text", "inputLabel": "Your letter to the client"}},
        {"kind": "record", "id": "clean-up", "title": "Clean up",
         "description": "Pour the filtrates down the sink with plenty of water, put the papers and solids in the solid waste, and wash and dry the watch glasses.",
         "tag": "cleanup"},
    ]},
]

setup = [
    {"id": "carbonateMassG", "label": "Sodium carbonate to weigh (planned)", "unit": "g", "kind": "number", "defaultValue": 2.037, "min": 0.5, "max": 10,
     "help": "The practice preparation's figure (public/techniques/hard-water-practice-preparation.json)."},
    {"id": "chlorideMassG", "label": "Calcium chloride to weigh (planned)", "unit": "g", "kind": "number", "defaultValue": 2.006, "min": 0.5, "max": 10,
     "help": "The practice preparation's figure: a little less than the carbonate's moles, so all the calcium precipitates."},
    {"id": "practiceReagentMl", "label": "Carbonate solution poured into the chloride", "unit": "mL", "kind": "number", "defaultValue": 19, "min": 5, "max": 19,
     "help": "All of the 20 mL but the last millilitre, which the dropping pipette takes for the test for completeness."},
    {"id": "practicePrecipitateMassG", "label": "Practice precipitate (the model's value)", "unit": "g", "kind": "number", "defaultValue": 1.71, "min": 0.1, "max": 2,
     "help": "The calcium carbonate the practice mixture gives. It is never shown to the student as a measurement."},
    {"id": "paperMassG", "label": "Dry filter paper's mass", "unit": "g", "kind": "number", "defaultValue": 0.553, "min": 0.1, "max": 2,
     "help": "What the balance shows for each dry 9 cm paper."},
    {"id": "glassPracticeMassG", "label": "Practice watch glass's mass", "unit": "g", "kind": "number", "defaultValue": 30.214, "min": 1, "max": 100,
     "help": "What the balance shows for the clean, dry practice watch glass."},
    {"id": "glassCMassG", "label": "Sample C watch glass's mass", "unit": "g", "kind": "number", "defaultValue": 29.876, "min": 1, "max": 100,
     "help": "What the balance shows for the clean, dry watch glass labelled Sample C."},
    {"id": "glassDMassG", "label": "Sample D watch glass's mass", "unit": "g", "kind": "number", "defaultValue": 30.531, "min": 1, "max": 100,
     "help": "What the balance shows for the clean, dry watch glass labelled Sample D."},
    {"id": "firstDryingMinutes", "label": "First drying stage", "unit": "min", "kind": "number", "defaultValue": 12, "min": 10, "max": 15,
     "help": "Dry within 10 to 15 minutes; the second stage is 5 minutes, and so is the constant-mass check."},
    {"id": "sampleVolumeMl", "label": "Aliquot of each sample", "unit": "mL", "kind": "number", "defaultValue": 20, "min": 5, "max": 25,
     "help": "The line the student fills the 25 mL cylinder to: poured to 1 mL below it, then drop by drop."},
    {"id": "transferObservation", "label": "Observation after each transfer", "kind": "text",
     "defaultValue": "The sample is clear and colourless, and none was spilled."},
    {"id": "workingPortionMl", "label": "0.50 M sodium carbonate working portion", "unit": "mL", "kind": "number", "defaultValue": 30, "min": 5, "max": 150,
     "help": "Poured from the stock into the 150 mL beaker before class, for both samples."},
    {"id": "sampleReagentMl", "label": "0.50 M sodium carbonate added to each sample", "unit": "mL", "kind": "number", "defaultValue": 12, "min": 3, "max": 70,
     "help": "The investigation's 12.0 mL: a slight excess over each sample's calcium, added in three equal portions while stirring."},
    {"id": "sampleCPrecipitateMassG", "label": "Sample C precipitate (the model's value)", "unit": "g", "kind": "number", "defaultValue": 0.32, "min": 0.0001, "max": 5,
     "help": "The calcium carbonate Sample C's aliquot gives: 80 mg/L as CaCO3 in the source water. Never shown as a measurement."},
    {"id": "sampleDPrecipitateMassG", "label": "Sample D precipitate (the model's value)", "unit": "g", "kind": "number", "defaultValue": 0.56, "min": 0.0001, "max": 5,
     "help": "The calcium carbonate Sample D's aliquot gives: 140 mg/L as CaCO3 in the source water. Never shown as a measurement."},
    {"id": "precipitateObservation", "label": "Observation after the first portion", "kind": "text",
     "defaultValue": "A white precipitate forms where the carbonate meets the calcium."},
    {"id": "completenessObservation", "label": "Observation at the drop test", "kind": "text",
     "defaultValue": "No new cloudiness where the drop meets the clear liquid."},
]

rules = [
    {"fields": ["sampleReagentMl", "sampleReagentMl"], "plus": 2, "atMost": "workingPortionMl",
     "message": "The working portion must hold both samples' carbonate and a little more for the dropping pipette."},
]

model_answers = {
    "plan-reasoning": "Calcium carbonate's Ksp is very small, so once carbonate is in excess the product of the ions' concentrations is far above it and nearly all the calcium comes out as solid.",
    "plan-procedure": "For each sample: measure 20 mL into its labelled beaker, add 12 mL of 0.50 M sodium carbonate in three portions while stirring, test for completeness, filter by suction through a weighed paper, rinse and wash, dry on a weighed labelled watch glass to constant mass, and work out the hardness divided by 200. A separate data table for C and D.",
    "uncertainty-c": "The balance reads to 0.0001 g, far smaller than the losses: a little solid left in the beaker or washed through, salts or water left in the solid. One trial, so no spread to judge.",
    "uncertainty-d": "The balance reads to 0.0001 g, far smaller than the losses: a little solid left in the beaker or washed through, salts or water left in the solid. One trial, so no spread to judge.",
    "rank-samples": "A 35, B 70, C 80, D 140, E 160, F 210 mg/L as CaCO3, softest to hardest.",
    "remaining-ions": "Sodium and chloride stay dissolved, with any magnesium. Precipitation softening removes calcium as a solid; ion exchange swaps it for sodium on a resin, so they are different processes.",
    "client-letter": "We measured the hardness by precipitating the calcium as calcium carbonate and weighing it. Area A's water is the softest. Our two samples were 80 and 140 mg/L as CaCO3, each from one trial. A softener is worth considering where the water is hard, but the choice depends on your needs.",
}

document = {
    "format": "lab-studio-experiment",
    "formatVersion": 1,
    "id": "hard-water-analysis-3d",
    "title": "What Makes Hard Water Hard?",
    "description": "Practise on a known mixture, then analyse two concentrated water samples by gravimetry: precipitate their calcium as calcium carbonate, filter by suction, dry to constant mass, weigh, and work out each source's hardness in mg/L as CaCO3.",
    "audience": "Chemistry students",
    "learningGoals": [
        "Use limiting-reactant and Ksp reasoning to precipitate calcium completely as calcium carbonate.",
        "Collect a precipitate by suction filtration and dry it to constant mass.",
        "Correct a 20 mL concentrated aliquot's result by the 200 times concentration and report the source water's hardness in mg/L as CaCO3.",
        "Rank the class's six samples, weigh up the uncertainty, and write a qualified recommendation.",
    ],
    "safetyNotes": [
        "Wear splash-proof goggles; the solutions can irritate the eyes and are harmful if swallowed.",
        "Check the filter flask is held under the funnel before you pour, and pull the hose off before you switch the pump off.",
        "The oven runs at 110 to 120 °C: handle the watch glass with crucible tongs, and never weigh it warm.",
        "Pour the filtrates down the sink with plenty of water, and put the papers and solids in the solid waste.",
    ],
    "bench": bench,
    "parts": parts,
    "steps": steps,
    "setup": setup,
    "rules": rules,
    "modelAnswers": model_answers,
}

OUT.write_bytes((json.dumps(document, indent=2, ensure_ascii=False) + "\n").encode("utf-8"))
print("wrote", OUT, len(parts), "parts")
