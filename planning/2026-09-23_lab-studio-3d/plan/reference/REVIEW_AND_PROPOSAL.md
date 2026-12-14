# Composable 3D: review of the evaluation, and a proposal

Written 2026-11-09 against branch `claude/lab-studio-3d` at `d77938a`.

Nothing in the repository was changed. I read code and ran small read-only counting scripts. I ran no tests, builds or browser checks, in line with the repository's validation policy. This file is local only, like the prompt and the evaluation it reviews: do not commit or push it.

## The short version

The evaluation's facts are right. I checked its line references and counts against the code and found one slip: it says 29 composable techniques in one place and 30 in another. The files say 30.

It is incomplete against the prompt. Of the nine questions it answers three fully, five in part, and one (risks) not at all.

Its main conclusion is too optimistic in a place that matters more than the missing compile step. It treats today's techniques as reusable parts. They are not yet. Each one was written for one experiment, with one piece of equipment per job, one material and fixed wording. If the Compile button existed tomorrow, a teacher could rearrange the experiments that already ship. They could not build a new one.

So on top of the compile step I propose three things:

1. Make the parts generic, and keep today's techniques as ready-made settings of them.
2. Let parts hand results to each other through connections the teacher draws, instead of names typed by hand.
3. Make Compile prove the experiment can be completed, by playing it through automatically.

After that come smaller changes that make new content cheap to add and safe to accept.

## Part 1. Review of the evaluation

### What holds up

Every file and line reference I checked is correct, including the type definitions, the validation function it cites, the percent-difference code in the reducer, the count of 47 model entries and the count of 2,776 actions of which 1,996 name an atom.

Its two main calls are sound and I would keep them. The Studio never calls the compiler, so the experiment file should become the thing the Studio edits. And teachers should assemble techniques, not atoms, because nothing in the code turns an atom into a working step.

I would also keep its items on a single step-rules module, plain-language validation messages, and allowing several copies of one technique in an experiment.

### What the prompt asked for and did not get

- **Risks (question 9).** There is no risks section at all: nothing on scientific errors, on the number of combinations to validate, on school hardware, or on upkeep.
- **How to test a compiled experiment (question 8).** It reviews code health but gives no test strategy.
- **Cost of a new instrument, and procedural glassware (question 5).** Not answered. The answer was within reach: the models are already built by code, one Python module per item on a shared library (`tools/blender/labeq`).
- **A sketch of a reaction and property layer (question 4).** The prompt asked what one would look like. The evaluation answers that a general chemistry simulator is out of scope and stops there.
- **Versions of shared experiments and the school-system links (question 7).** Barely touched.
- **Templates and live 3D preview (question 6).** Not treated.

### Where the conclusions go further than the evidence

**1. The parts are single-purpose.** A technique names "roles", the jobs its equipment does, such as "the vessel the precipitate forms in". In the 3D techniques, 102 of 105 roles accept exactly one kind of equipment. In 2D it is 318 of 373. I then checked every shipped lab: 1,125 bench items are assigned to roles across the 17 2D labs and 3 3D labs, and not one is a different kind of equipment from the one the technique was written with. The evaluation proposes a picker that lets the teacher choose equipment for each role. With today's content that picker would offer one choice almost every time.

The same holds for wording and materials. Only 1 of 43 2D techniques and none of the 15 3D ones declare any step wording that a lab may replace. Everywhere else a lab can fill numbers into the text but cannot change the words. Where the 3D hard-water lab needed a 25 mL cylinder in place of a larger one, a build script made a second copy of the technique with the name swapped everywhere (`twinOf` with `swapEquipment`, `scripts/practice3d/common.mjs:224`). The 3D lab builder refuses any other kind of substitution (`composeLab.mjs:78`).

There is good news here the evaluation missed. The role registry is already wider than the techniques use: 48 of its 86 roles allow two or more kinds of equipment. The compiler already supports substitution. The limit is in the content, not the engine.

**2. The atoms are not atomic.** The registry lists 245 atoms but only 22 verbs. 57 atoms are kinds of "place", 61 are kinds of "transfer", 63 are kinds of "observe". An atom such as `atom.transfer.measured-liquid-to-precipitation-vessel` is a verb plus the name of the experiment it was written for. The evaluation is right that teachers should not build from atoms. But it files the problem under a large, risky, deferred item ("action from atom") and does not name the layer that is actually missing: techniques that are not tied to one experiment.

**3. Parts pass results to each other by hand-typed names.** A technique has an entry and an exit for the flow, and nothing for data. When the drying part needs the filter paper's mass from the filtration part, the lab file contains the typed text `filtration--filter-paper-mass`. There are about 60 such strings in the 2D labs and 3 in the 3D labs. A teacher cannot be asked to type these, and the evaluation does not say what replaces them.

**4. "Call the compiler" is less than half of the compile step.** The 3D loader (`loadLab3D` in `src/studio3d/labs3d.ts`) reads only the bundled list of labs. It compiles under a permission label that has just two values, `public-bundle` and `fixture-fallback` (`src/domain/bundledCatalogPolicy.ts:36`), so a teacher's file has no label to compile under. It then repairs the compiler's output before the player sees it: placeholders left in step titles, the order of steps, the labels of parts, and stopping distances. So the real compile step for 3D is the compiler plus those repairs, and today it exists only for bundled files.

**5. Nothing checks that an experiment can be finished.** The "reachability witnesses" the evaluation relies on prove that a file compiles under a given setup (`collectCompiledWitnesses.ts`). They do not play it. Playing is done by hand-written tests, one per lab. The same headless player is copied into six test files and once more into a planning probe. The product itself cannot tell a teacher "students can complete this".

**6. The first milestone tests the wrong thing.** "Two water samples: which is harder?" runs the same chemistry twice. That checks whether two copies of a technique can live in one experiment, which a cheap automatic check can cover. It does not show a teacher building something new. It would also put around thirty items on a bench that holds 21 today. That is my estimate, and I did not check whether they fit.

**7. One recommendation sits against a decision you already made.** It proposes a 2D smoke test of every compiled 3D file. Your D8 decision says 2D "never constrains a 3D design". Rule G-3, as written, is narrower: saved states must load in both players. Keeping the state format compatible is one thing. Making 2D playback a gate on teacher-built 3D experiments is another, and it is your call.

**8. It accepts that results do not respond to the student.** Masses and readings are typed by the teacher in advance. That is fine for a guided procedure. It deserved a sentence on what it means for the promise of an "interactive experiment", and it is the reason the prompt asked for the reaction-layer sketch.

Two smaller things it did not notice. The table that describes what each action does (`deriveActionEffectContract` in `atomRegistry.ts`) is a second hand-kept copy of the reducer's decision order. And only 47 of the 86 roles have a 3D model for every kind of equipment they allow; 19 have none.

## Part 2. Proposal

### 1. One experiment file and one compile function

You know the Studio must call the compiler. Two additions.

Put everything that happens between "file" and "playable" in one function: what the build script does, what the compiler does, and the four repairs the 3D loader does today. The Studio, the player, the automatic check below and the tests all call that one function. As long as the loader patches the output, two callers can get two different experiments from the same file.

Add a third permission label for teacher-authored experiments, with its own rules: catalogue techniques only, and always recompiled and checked when opened.

### 2. Generic parts, with today's techniques kept as presets

This is the change that turns "rearrange what ships" into "build something new".

- Each role accepts every kind of equipment the role registry allows for that job, unless the technique has a reason to narrow it.
- Steps refer to roles, not to catalogue items.
- The material in each vessel and the words in each step become inputs with defaults.
- Today's `hard-water-precipitation-3d` becomes "precipitation" plus a preset that fills in hard water, sodium carbonate and today's wording. The same for the other twins.

The safety net is simple and mechanical: each preset must compile to exactly the file that ships today. Compare the bytes.

Before generalising, move the catalogue names that are written into code into the registries as data. The evaluation points to two in the reducer and counts fifteen across eight files in `src/studio3d`.

This replaces the evaluation's "action from atom" item. Teachers still assemble techniques. Atoms can then be thinned over time to a verb plus roles, keeping old names as aliases so shipped files and saved student work still load.

### 3. Connections that carry results

Techniques already declare what they produce: 508 outputs across the 2D catalogue (measurements, calculations, notebook entries). The other end is missing. Add declared inputs ("I need a mass measurement in grams"), show both ends as connection points on the node, and let the compiler write the internal name. Two checks then come almost for free: the kinds and units must match, and the producer must come before the consumer on every path.

Treat equipment the same way. When two neighbouring parts need the same job done, the editor offers the same bench item by default. That is how the liquid gets from one part to the next today: in the hard-water lab one beaker serves three parts.

Separately, the compiler decides which names to make unique per copy by how a parameter name is spelled (a list of name endings, `compileLabComposition.ts:189-233`). The 2D catalogue uses 521 different parameter names. A new name that misses the pattern would be shared silently between two copies of a technique. I found no live bug. I found thirteen id-like names outside the patterns and did not check whether they matter. Replace spelling with a declared table.

### 4. Compile proves the experiment can be completed

Take the headless player out of the tests and make it one module in the product. It walks the flow from the start along every declared path, performs each step through the same runtime the student uses, and supplies the answers a student would type. It reports either "completes" or "stops at this node, for this reason", using the runtime's own message.

It serves four purposes:

- **The teacher** sees "students can complete this", or the failing node highlighted with a plain reason.
- **The tests** shrink to one player and a list of labs. Six copies go away.
- **New content** has a gate that does not depend on someone reading it carefully.
- **Live preview** comes cheaply: to show the 3D scene at step 9, play to step 9 and open the player there.

While it plays it can check things nobody checks today: that no liquid or solid appears or vanishes without a declared source, that every item a step uses has a 3D model able to show it, and that the bench does not overflow. The shelf layout code already flags items that do not fit (`shelfSpots.ts:79`) but nothing acts on the flag.

The one piece of real design work: the player must know the right answer for each typed input. The runtime already knows it, because it marks the answer. It needs to be able to hand it over.

### 5. Each 3D model declares what it can do

Model entries already list grip, graduations, anchors, displays, controls and states. Add the other side: each kind of step states what it needs from the model in each role. Pouring needs a lip on the source and a fill scale on the target. Reading needs a display. Compile compares the two.

This tells a teacher exactly why an item cannot be used in a step, and tells whoever builds the next model exactly what it must offer. It also answers the prompt's question about the cost of a new instrument. If the instrument reuses display and control behaviour that exists, the cost is a model. If it needs new behaviour, the cost is a model plus one handler in the shared runtime.

### 6. A small chemistry rule layer

Not a general simulator. Three small pieces:

- **A substance table:** formula, molar mass, state, solubility, colour, acid or base strength, specific heat, density.
- **Reaction rules:** what reacts with what, in what ratio, under what condition, giving what products and how much heat.
- **One function** that takes what is in a vessel and returns what is there after the rules have run to completion, with the limiting reagent deciding the amount.

From that the runtime can compute precipitate mass, pH, temperature rise and colour from what the student actually measured and mixed. Teacher-typed values stay as an override, so shipped labs do not change. Each reading shows the student and teacher whether it was computed or stated by the teacher.

Safeguards: a rule that does not balance, element by element, fails the build. Each rule carries textbook reference cases with tolerances. The layer lists what it does not model (rates, non-ideal solutions, complex equilibria).

Start with one rule, the calcium carbonate precipitation in the hard-water chain, so the precipitate mass follows from the sample the student measured. One caution: this only works where the runtime tracks what is in each vessel. Some 2D routes only track which steps are done and would need converting first.

### 7. Sharing

A shared experiment is one self-contained file, or a link to it: the experiment, plus the catalogue version it was built with. The app is static, so plain file hosting is enough to begin with.

Never trust compiled output from a shared file. On opening, recompile and run the automatic check. If the catalogue has moved on and the experiment still completes, open it. If not, tell the teacher what changed.

For results, start with a file the student can download and hand in: notebook, measurements, calculations, score. Grade passback to school systems comes after that, because the server knows nothing about 3D today.

### 8. Making the build cheap

**Acceptance checks for every new part, all automatic.** The file is valid. It compiles alone. It compiles twice in one experiment with no name shared between the copies (this is the cheap check that covers what the evaluation's milestone was testing). The automatic player completes it. Nothing appears or vanishes. Every role has at least one modelled item. The models can show every step. No placeholder is left in any text. The bench fits. With these in place, technique packs and model packs can be built by parallel sessions and accepted on evidence.

**Stop parallel sessions colliding.** The atom registry and the role registry are single hand-edited files that every session touches. Split them into one file per family and merge them in a build step, the way the model registry is already generated from one module per item.

**Glassware by family.** Give the shared model library one builder per family (beaker, flask, cylinder, test tube, burette) driven by a size table. A new size is then a table row. Graduations and anchors come from the same numbers, so section 5's declarations fill themselves in.

**Remove the copies as you go.** The seven players become one. The 3D step rules copied from the 2D sidebar become one module. The hand-kept mirror of the reducer's decision order is generated from one table. Catalogue names in code become data.

**A performance budget.** A probe that counts draw calls already exists (`probes/count-draws.cjs`). Set a budget per experiment, check it at compile time from the model data, and measure once on a real school device. That last step is a performance test, so it needs your explicit go-ahead.

**Drafting by AI, later.** Once sections 1 to 4 exist, an experiment file is small structured data and Compile is a strict judge. A model can then draft an experiment from a written protocol, and nothing it drafts can reach students unless it compiles and completes. Without the checks, that route is not safe.

### 9. A better first milestone

Two steps, in place of "two water samples".

**A.** Rebuild the shipped hard-water experiment in the Studio from the generic parts. Pass when the compiled result is identical to the file that ships today. This proves the editor, the compile function and the generic parts without any new science.

**B.** In the same editor, changing only materials, equipment choices and wording, build an experiment that does not ship. Good candidates are another gravimetric analysis with different reagents, or separating a sand and salt mixture with the parts in a different order. Pass when the automatic player completes it and it plays in 3D, with no code change.

B is the actual test of your vision. It is larger than the evaluation's milestone because the six techniques in the chain have to be made generic first. That work is needed anyway, and it is better to find out early whether it holds.

### 10. Order of work

1. **Foundations, which can run in parallel:** the single compile function with the loader's repairs inside it; the automatic player, replacing the test copies; the "compile twice" check.
2. **Generic parts** for the six hard-water techniques, each proven by its preset compiling to today's file.
3. **The editor:** nodes are techniques, with flow connections, result connections and equipment choices; a Compile button that shows the automatic player's verdict on the nodes.
4. **Milestone A, then B**, then the shared file and the results download.
5. **Scale:** model declarations, glassware families, more parts and models through the acceptance checks, the first chemistry rule.
6. **Later:** AI drafting, grade passback.

I have not put durations on these. I did not measure enough to give ones I would stand behind.

### 11. Risks

- **A teacher builds something scientifically wrong.** Contained by the rule layer's balance checks, the "computed or teacher-stated" label, the conservation check during automatic play, and a curated catalogue.
- **Too many combinations to validate.** Do not validate combinations. Check each part alone, check the joins by declared kinds, and play each real experiment when it is compiled.
- **Making parts generic breaks shipped labs.** Each preset must reproduce today's file exactly.
- **The reducer is 8,552 lines with special cases inside.** Move names to data first. Do not rewrite it.
- **School hardware.** A budget checked at compile time, plus one real measurement.
- **Carrying 2D and 3D together.** Needs your decision; see below.
- **Shared files are untrusted input.** Recompile on open and never run compiled content from a file.
- **Bench space.** Check the fit at compile time.

### 12. Decisions that are yours

- Whether the Studio's 3D document becomes the experiment file. You deferred this in D8 until the first 3D experiment played.
- Whether teacher-built experiments are 3D only, with the saved-state format kept compatible, or must also play in 2D.
- Whether the automatic player counts as a basic check that sessions may run under the validation policy. It is a pure function with no browser, but it is more than linting.
- Whether the compiler's output is fixed in the shared core or wrapped. I recommend wrapping first, because the core is shared with 2D.
- How far the chemistry layer should go.

### What I did not verify

- Whether thirty or more items fit on the bench.
- Whether anything beyond the two-value label would reject a teacher's file.
- Whether two copies of one 3D technique collide today.
- Whether the thirteen parameter names outside the compiler's patterns need unique names.
- Any performance figure.
- How much of the runtime tracks vessel contents closely enough for the chemistry rules.
- The sizes of the work items, which are judgement, not measurement.
