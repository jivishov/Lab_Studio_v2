import { useEffect, useId, useMemo, useState } from "react";
import { ALL_TOPICS, libraryGroups, libraryTopics, minutesText, topicOf } from "../library";
import { loadLab3DSummaries, type Lab3DSummary } from "../labs3d";
import { studio3DRouteHash } from "../routes3d";
import { Icon } from "../ui/Icon";

type Loaded = { state: "loading" } | { state: "failed" } | { state: "ready"; entries: Lab3DSummary[] };

/** One experiment's card: its title, what it does, about how long it takes and its level; it opens the experiment. */
const LibraryCard = ({ entry }: { entry: Lab3DSummary }) => {
  const minutes = minutesText(entry.minutes);
  return (
    <li>
      <a className="s3d-libcard" href={studio3DRouteHash({ view: "play", labId: entry.id })}>
        <span className="s3d-libcard__title">{entry.title}</span>
        <span className="s3d-libcard__desc">{entry.description}</span>
        {minutes || entry.level ? (
          <span className="s3d-libcard__meta">
            {minutes ? <span className="s3d-libcard__minutes"><Icon name="clock" size={13} />{minutes}</span> : null}
            {entry.level ? <span className="s3d-libcard__level">{entry.level}</span> : null}
          </span>
        ) : null}
      </a>
    </li>
  );
};

/**
 * The shipped 3D experiments on the home page (S22-library, 2026-12-14), grouped by topic, with a search box and a
 * topic filter (`library.ts`). Each card is a link to the experiment's page. A list that cannot be read says so and
 * leaves the rest of the home page working.
 */
export const ExperimentLibrary = () => {
  const [loaded, setLoaded] = useState<Loaded>({ state: "loading" });
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState(ALL_TOPICS);
  const searchId = useId();
  const topicId = useId();

  useEffect(() => {
    let active = true;
    loadLab3DSummaries().then(
      (entries) => { if (active) setLoaded({ state: "ready", entries }); },
      () => { if (active) setLoaded({ state: "failed" }); },
    );
    return () => { active = false; };
  }, []);

  const entries = loaded.state === "ready" ? loaded.entries : [];
  const topics = useMemo(() => libraryTopics(entries), [entries]);
  const groups = useMemo(() => libraryGroups(entries, { query, topic }), [entries, query, topic]);
  const shown = groups.reduce((count, group) => count + group.entries.length, 0);
  const filtered = query.trim() !== "" || topic !== ALL_TOPICS;
  const clear = () => {
    setQuery("");
    setTopic(ALL_TOPICS);
  };

  if (loaded.state === "loading") return <p className="s3d-library__note" role="status">Loading the experiments…</p>;
  if (loaded.state === "failed") return <p className="s3d-blocker" role="alert">The list of experiments could not be loaded. Reload the page to try again.</p>;

  return (
    <section className="s3d-library" aria-labelledby="s3d-library-title">
      <div className="s3d-library__bar">
        <h2 id="s3d-library-title" className="s3d-library__title">Experiments</h2>
        <div className="s3d-field s3d-library__search">
          <label htmlFor={searchId}>Search</label>
          <span className="s3d-input">
            <Icon name="search" size={14} />
            <input id={searchId} type="search" value={query} placeholder="Title, technique or topic"
              onChange={(event) => setQuery(event.target.value)} />
          </span>
        </div>
        <div className="s3d-field s3d-library__topic">
          <label htmlFor={topicId}>Topic</label>
          <select id={topicId} value={topic} onChange={(event) => setTopic(event.target.value)}>
            <option value={ALL_TOPICS}>All topics ({entries.length})</option>
            {topics.map((name) => (
              <option key={name} value={name}>{name} ({entries.filter((entry) => topicOf(entry) === name).length})</option>
            ))}
          </select>
        </div>
        <p className="s3d-library__count" role="status">
          {filtered ? `${shown} of ${entries.length} experiments` : `${entries.length} experiments`}
        </p>
      </div>
      {groups.length === 0 ? (
        <div className="s3d-library__empty">
          <p>No experiment matches {query.trim() ? <>“{query.trim()}”</> : "this choice"}{topic !== ALL_TOPICS ? <> in {topic}</> : null}.</p>
          <button type="button" className="s3d-button" onClick={clear}>Show every experiment</button>
        </div>
      ) : groups.map((group) => (
        <section key={group.topic} className="s3d-library__group" aria-label={group.topic}>
          <h3 className="s3d-library__topicname">{group.topic} <span className="s3d-library__topiccount">{group.entries.length}</span></h3>
          <ul className="s3d-library__cards">
            {group.entries.map((entry) => <LibraryCard key={entry.id} entry={entry} />)}
          </ul>
        </section>
      ))}
    </section>
  );
};
