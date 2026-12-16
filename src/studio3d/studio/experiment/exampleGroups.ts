import type { Lab3DSummary } from "../../labs3dSetup";
import { ALL_TOPICS, hasEveryWord, libraryGroups, type LibraryGroup } from "../../library";

/**
 * The shipped experiments as examples in the Studio's Open… dialog (S22-examples, 2026-12-14; `plan/GROWTH_PLAN.md`,
 * section 6): grouped by topic in the home page library's order, narrowed by a search. Nothing is stored (G-13).
 */

/** An example's own parts, as the dialog counts them: the experiment's own steps are not a part. */
export const examplePartTitles = (example: Pick<Lab3DSummary, "parts">): string[] =>
  example.parts.filter((part) => !part.nodeIds).map((part) => part.title);

/**
 * What the search looks in: the library's fields (title, description, topic, level) and the titles of the
 * example's parts, so that "suction" or "burette" finds the examples built from those parts.
 */
const exampleSearchText = (example: Lab3DSummary): string =>
  [example.title, example.description, example.topic ?? "", example.level ?? "", ...example.parts.map((part) => part.title)].join(" ");

/** The examples that hold every word of `query`, in any order and ignoring case, under their topics. */
export const exampleGroups = (examples: readonly Lab3DSummary[], query: string): LibraryGroup[] =>
  libraryGroups(examples.filter((example) => hasEveryWord(exampleSearchText(example), query)), { query: "", topic: ALL_TOPICS });
