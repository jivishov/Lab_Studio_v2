import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { equipment3dReadiness } from "../equipment3d/readiness";
import {
  canUseShareLinks,
  decodeShareLink,
  encodeSharePayload,
  openShared,
  readSharedText,
  SHARED_TOO_LARGE,
  type OpenedShared,
  type SharedExperiment,
} from "../experiment/share";
import { FILE_LIMITS, tooLargeToRead } from "../experiment/fileLimits";
import { load3DCatalogue } from "../labs3d";
import { studio3DFallbackHash, studio3DRouteHash } from "../routes3d";
import { Icon } from "../ui/Icon";
import { ExperimentLibrary } from "./ExperimentLibrary";
import { PartJourney } from "./PartJourney";
import { Player3D } from "./Player3D";
import { SharedResultsContext } from "./sharedResults";

/**
 * A shared experiment, opened by a student (stage S13): from a link (`#/3d/open/<encoded>`) or from a file chosen
 * on the 3D home page. Opening decodes or reads the share, reads it as untrusted input, rebuilds it with this app's
 * parts library and checks that it plays to the end (`experiment/share.ts`); only then does the intro offer Start.
 * If any step fails, the student sees one sentence and nothing plays.
 *
 * A shared experiment has no 2D version and never falls back to one: when this browser cannot draw the bench,
 * Player3D says so and offers nothing else (it is given no `fallbackHash`).
 */

type Opening =
  | { stage: "opening" }
  | { stage: "refused"; message: string; details: string[] }
  | { stage: "ready"; shared: SharedExperiment; opened: Extract<OpenedShared, { ok: true }>; catalogueVersion: string };

type ShareSource = { encoded: string } | { shared: SharedExperiment };

const NO_LIBRARY = "The parts library could not be loaded, so the experiment cannot be opened. Check the connection and reload the page.";
const UNEXPECTED = "This experiment could not be opened. Ask your teacher to share it again.";

const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

const openFrom = async (source: ShareSource): Promise<Opening> => {
  const read = "encoded" in source ? await decodeShareLink(source.encoded) : { ok: true as const, shared: source.shared };
  if (!read.ok) return { stage: "refused", message: read.message, details: [] };
  let catalogue;
  try {
    catalogue = await load3DCatalogue();
  } catch (error) {
    return { stage: "refused", message: NO_LIBRARY, details: [messageOf(error)] };
  }
  const opened = await openShared(read.shared, catalogue);
  return opened.ok
    ? { stage: "ready", shared: read.shared, opened, catalogueVersion: catalogue.version }
    : { stage: "refused", message: opened.message, details: opened.details };
};

const GateBar = () => (
  <header className="s3d-gatebar">
    <span className="s3d-mark"><Icon name="flask" size={18} /></span>
    <span className="s3d-gatebar__label">Shared experiment</span>
  </header>
);

/** `backHref` is where Exit and the results sheet's Back go. */
const SharedExperimentPage = ({ source, backHref }: { source: ShareSource; backHref: string }) => {
  const [opening, setOpening] = useState<Opening>({ stage: "opening" });
  const [playing, setPlaying] = useState(false);
  const key = "encoded" in source ? source.encoded : source.shared;

  useEffect(() => {
    let active = true;
    setOpening({ stage: "opening" });
    setPlaying(false);
    openFrom("encoded" in source ? { encoded: source.encoded } : { shared: source.shared })
      .catch((error: unknown): Opening => ({ stage: "refused", message: UNEXPECTED, details: [messageOf(error)] }))
      .then((next) => { if (active) setOpening(next); });
    return () => { active = false; };
    // `key` is the share itself, so a new wrapper object around the same share does not open it again.
  }, [key]);

  if (opening.stage === "opening") {
    return (
      <main className="s3d-gate-page">
        <div className="s3d-gate" aria-live="polite"><p className="s3d-eyebrow">Shared experiment</p><p>Opening the experiment and checking it…</p></div>
      </main>
    );
  }
  if (opening.stage === "refused") {
    return (
      <main className="s3d-gate-page">
        <GateBar />
        <section className="s3d-gate" aria-labelledby="s3d-shared-title">
          <p className="s3d-eyebrow">Shared experiment</p>
          <h1 id="s3d-shared-title">This experiment cannot be opened</h1>
          <p role="alert">{opening.message}</p>
          {opening.details.length ? (
            <details className="s3d-small">
              <summary>Details for your teacher</summary>
              <ul className="s3d-gate__list">{opening.details.map((detail, index) => <li key={index}>{detail}</li>)}</ul>
            </details>
          ) : null}
          <div className="s3d-gate__actions"><a href={backHref}>Open another experiment</a></div>
        </section>
      </main>
    );
  }

  const { shared, opened } = opening;
  const { document } = shared;
  if (playing) {
    // The results file names the experiment by the share's fingerprint, and the parts library this app built it with.
    const source = { experimentId: document.id, title: document.title, catalogueVersion: opening.catalogueVersion, fingerprint: shared.fingerprint };
    return (
      <SharedResultsContext.Provider value={source}>
        <Player3D definition={opened.built.lab} authoredDefinition={opened.built.authored} title={document.title} sourceTag="SHARED"
          backHref={backHref} parts={opened.built.parts} />
      </SharedResultsContext.Provider>
    );
  }
  const nodes = opened.built.lab.process.nodes;
  const readiness = equipment3dReadiness((opened.built.lab.initialState?.equipment ?? []).map((e) => e.definitionId));
  return (
    <main className="s3d-gate-page">
      <GateBar />
      <section className="s3d-gate" aria-labelledby="s3d-shared-title">
        <p className="s3d-eyebrow">Shared experiment · {opened.built.summary.parts.length} parts, {nodes.length} steps</p>
        <h1 id="s3d-shared-title">{document.title}</h1>
        {document.description ? <p>{document.description}</p> : null}
        {document.safetyNotes.length ? (
          <section aria-labelledby="s3d-shared-safety">
            <h2 id="s3d-shared-safety" className="s3d-journey-part__title">Safety</h2>
            <ul className="s3d-gate__list">{document.safetyNotes.map((note, index) => <li key={index}>{note}</li>)}</ul>
          </section>
        ) : null}
        <PartJourney parts={opened.built.summary.parts} nodes={nodes} partOf={opened.built.parts} />
        {!opened.sameVersion ? (
          <p className="s3d-note">This experiment was made with another version of Lab Studio. It was rebuilt and checked here, and it plays to the end.</p>
        ) : null}
        {!readiness.ready ? (
          <p className="s3d-blocker" role="alert">This experiment uses equipment that cannot be drawn in 3D yet ({readiness.missing.join(", ")}), so it cannot be played here. Ask your teacher.</p>
        ) : null}
        <div className="s3d-gate__actions">
          <span className="s3d-small">What you do here stays in this browser.</span>
          <button type="button" className="s3d-button s3d-button--primary" disabled={!readiness.ready} onClick={() => setPlaying(true)}>Start</button>
        </div>
      </section>
    </main>
  );
};

/** `#/3d/open/<encoded>`: a shared experiment from its link. */
export const SharedExperimentRoute = ({ encoded }: { encoded: string }) => (
  <SharedExperimentPage source={{ encoded }} backHref={studio3DRouteHash({ view: "home" })} />
);

/** The other spelling of the 3D home's address, so a file played in place can leave it with a hash change. */
const HOME_AGAIN = "#/3d/";

/**
 * The 3D home page (`#/3d`): the library of shipped experiments by topic (S22-library, 2026-12-14;
 * `ExperimentLibrary`), and "Open an experiment file", for a student whose teacher shared a file. Where this
 * browser can make links, the file is opened at its own address, so Exit, reloading and Back all behave as they do
 * for a link. Where it cannot, the file plays in place and leaving it returns here.
 */
export const Home3D = () => {
  const [inPlace, setInPlace] = useState<SharedExperiment>();
  const [message, setMessage] = useState<string>();
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const leave = () => setInPlace(undefined);
    window.addEventListener("hashchange", leave);
    return () => window.removeEventListener("hashchange", leave);
  }, []);

  const pick = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (tooLargeToRead(file, FILE_LIMITS.shared)) {
      setMessage(SHARED_TOO_LARGE);
      return;
    }
    let text: string;
    try {
      text = await file.text();
    } catch {
      setMessage("This file could not be read. Choose it again.");
      return;
    }
    const read = readSharedText(text);
    if (!read.ok) {
      setMessage(read.message);
      return;
    }
    setMessage(undefined);
    if (canUseShareLinks()) {
      try {
        window.location.hash = studio3DRouteHash({ view: "open", encoded: await encodeSharePayload(read.shared) });
        return;
      } catch {
        // Fall through to playing it in place.
      }
    }
    // Leaving goes to HOME_AGAIN, which must differ from the address now shown for the change to be noticed.
    if (window.location.hash === HOME_AGAIN) window.history.replaceState(null, "", studio3DRouteHash({ view: "home" }));
    setInPlace(read.shared);
  };

  if (inPlace) return <SharedExperimentPage source={{ shared: inPlace }} backHref={HOME_AGAIN} />;
  return (
    <main className="s3d-library-page">
      <div className="s3d-library-page__inner">
        <header className="s3d-library-page__head">
          <div className="s3d-library-page__intro">
            <p className="s3d-eyebrow">Lab Studio 3D</p>
            <h1 id="s3d-home-title">Open an experiment</h1>
            <p>Choose an experiment below. A link from your teacher opens its experiment straight away.</p>
          </div>
          <section className="s3d-gate s3d-library-page__file" aria-label="Open a file from your teacher">
            <p>If your teacher gave you a file, open it here.</p>
            {message ? <p className="s3d-blocker" role="alert">{message}</p> : null}
            <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={(event) => { void pick(event); }} />
            <div className="s3d-gate__actions">
              <a href={studio3DFallbackHash({ view: "home" })}>Open the 2D version</a>
              <button type="button" className="s3d-button s3d-button--primary" onClick={() => fileRef.current?.click()}>
                <Icon name="upload" size={14} />Open an experiment file
              </button>
            </div>
          </section>
        </header>
        <ExperimentLibrary />
      </div>
    </main>
  );
};
