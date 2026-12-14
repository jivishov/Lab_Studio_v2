import { EXPERIMENT_TOPICS } from "./experiment/document";
import type { Lab3DSummary } from "./labs3dSetup";

/**
 * The 3D home page's experiment library (S22-library, 2026-12-14; `plan/GROWTH_PLAN.md`, section 6): the shipped
 * experiments grouped by topic, searched by words and narrowed to one topic. Nothing here is stored (G-13): the
 * search and the topic last only as long as the page.
 */

/** The heading for an experiment whose document names no topic, such as one a later build adds without one. */
export const NO_TOPIC = "Other experiments";

/** The topic filter's "every topic" choice. */
export const ALL_TOPICS = "";

export interface LibraryFilter {
  /** Words the student typed; an entry must contain every one, in any order, ignoring case. */
  query: string;
  /** One topic, or `ALL_TOPICS`. */
  topic: string;
}

export interface LibraryGroup {
  topic: string;
  entries: Lab3DSummary[];
}

export const topicOf = (entry: Pick<Lab3DSummary, "topic">): string => entry.topic ?? NO_TOPIC;

/** The fixed list's order, then any topic it does not know, then the entries with none. */
const topicRank = (topic: string): number => {
  const at = (EXPERIMENT_TOPICS as readonly string[]).indexOf(topic);
  return at >= 0 ? at : topic === NO_TOPIC ? EXPERIMENT_TOPICS.length + 1 : EXPERIMENT_TOPICS.length;
};

const words = (text: string): string[] => text.toLocaleLowerCase().split(/\s+/).filter(Boolean);

/** Whether `text` holds every word of `query`, in any order, ignoring case; an empty query matches everything. */
export const hasEveryWord = (text: string, query: string): boolean => {
  const lower = text.toLocaleLowerCase();
  return words(query).every((word) => lower.includes(word));
};

/** What the search looks in: the title, the description, the topic and the level. */
const searchedText = (entry: Lab3DSummary): string => [entry.title, entry.description, entry.topic ?? "", entry.level ?? ""].join(" ");

export const matchesFilter = (entry: Lab3DSummary, filter: LibraryFilter): boolean => {
  if (filter.topic !== ALL_TOPICS && topicOf(entry) !== filter.topic) return false;
  return hasEveryWord(searchedText(entry), filter.query);
};

/** The topics the entries have, in the library's order: the topic filter's choices. */
export const libraryTopics = (entries: readonly Lab3DSummary[]): string[] =>
  [...new Set(entries.map(topicOf))].sort((a, b) => topicRank(a) - topicRank(b));

/**
 * The entries that match, under their topics in the library's order. Within a topic they keep the order of the
 * list they came in (the build's), so related experiments stay side by side. A topic with no match is left out.
 */
export const libraryGroups = (entries: readonly Lab3DSummary[], filter: LibraryFilter): LibraryGroup[] => {
  const shown = entries.filter((entry) => matchesFilter(entry, filter));
  return libraryTopics(shown).map((topic) => ({ topic, entries: shown.filter((entry) => topicOf(entry) === topic) }));
};

/** An experiment's minutes and level on one line, "About 20 min · Standard", or nothing when it has neither. */
export const libraryMeta = (entry: Pick<Lab3DSummary, "minutes" | "level">): string | undefined =>
  [minutesText(entry.minutes), entry.level].filter(Boolean).join(" · ") || undefined;

/** "About 20 min", or nothing when the document gives no estimate. */
export const minutesText = (minutes: number | undefined): string | undefined =>
  minutes === undefined ? undefined : `About ${minutes} min`;
