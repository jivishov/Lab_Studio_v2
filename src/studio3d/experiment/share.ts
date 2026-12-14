import { checkExperiment, type ExperimentVerdict } from "../check/checkExperiment";
import { studio3DRouteHash } from "../routes3d";
import { buildFromDocument, type BuildResult, type BuiltExperiment } from "./build";
import { resolvePart, type Catalogue } from "./catalogue";
import { declaredIn } from "./connections";
import { documentShapeProblems, type ExperimentDocument } from "./document";
import { FILE_LIMITS } from "./fileLimits";

/**
 * Sharing an experiment with students (stage S13 of the composable 3D plan, 2026-11-16): a file, and a link that
 * carries the same file inside itself, so no server is needed (decision B6). Both hold the experiment document, never
 * compiled output: whoever opens one rebuilds the experiment from the document on their own device and checks it
 * with the automatic player before anything plays (`openShared`).
 *
 * The link is the share file as JSON, compressed with the browser's own `CompressionStream` (deflate) and written as
 * URL-safe base64 after `#/3d/open/`. The part after `#` is never sent to a server, which is why the link can carry
 * the experiment. It opens only in a build of the app with Lab Studio 3D turned on (`VITE_STUDIO_3D_V1`).
 *
 * Everything that comes in (a file, a link) is treated as untrusted: its format, version, fingerprint and shape are
 * checked, anything else is refused with a plain sentence, and fields this version does not know are dropped.
 */

export const SHARED_FORMAT = "lab-studio-shared-experiment";

export interface SharedExperiment {
  format: typeof SHARED_FORMAT;
  formatVersion: 1;
  /** The parts library's version the teacher built against (`catalogue.json`'s `version`). */
  catalogueVersion: string;
  /** `experimentFingerprint(document)`: an edit to the document that does not also redo this is refused. */
  fingerprint: string;
  document: ExperimentDocument;
}

/**
 * A link longer than this is said to be too long to rely on, and the file is offered instead. The figure is the
 * brief's starting point; the measured lengths of the shipped experiments are in the S13 evidence note, and Emil
 * chooses the final one.
 */
export const LINK_LENGTH_LIMIT = 8000;

/** A shared experiment bigger than this, unpacked, is refused rather than read. The largest shipped one is about 30 kB. */
const MAX_SHARED_CHARACTERS = FILE_LIMITS.shared;

/** Why a share file or link was refused for its size; a picked file is checked by its size before it is read. */
export const SHARED_TOO_LARGE = "This file is far larger than any shared experiment, so it was not opened.";

// ---------------------------------------------------------------------------------------------------------------
// The fingerprint.

/**
 * JSON with every object's keys in code-unit order. The app's other fingerprints (`experimentComposer/fingerprint.ts`)
 * sort keys with `localeCompare`, whose order follows the browser's language and can differ between two machines;
 * this one is checked on another machine than the one that made it, so it must not.
 */
const canonicalJson = (value: unknown): string => JSON.stringify(value, (_key, child: unknown) => {
  if (child === null || typeof child !== "object" || Array.isArray(child)) return child;
  const entries = Object.entries(child as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return Object.fromEntries(entries);
});

/** A 53-bit string hash (cyrb53): enough to catch a damaged or hand-edited file. It is not a signature. */
const hash53 = (text: string): string => {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    h1 = Math.imul(h1 ^ code, 2654435761);
    h2 = Math.imul(h2 ^ code, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, "0");
};

/**
 * What identifies an experiment's design: the document without `layout`, the one field the build never reads (so
 * moving a part on the canvas is not a new experiment). The share file carries it, and so do the results a student
 * hands back, so the Studio can tell whether results were made on exactly the experiment it has open.
 */
export const experimentFingerprint = (document: ExperimentDocument): string => {
  // Where the Studio draws the parts, and where the library lists the experiment, are not its design.
  const { layout: _layout, topic: _topic, minutes: _minutes, level: _level, ...design } = document;
  return `experiment-${hash53(canonicalJson(design))}`;
};

// ---------------------------------------------------------------------------------------------------------------
// The share file.

/** The share for a document, against the parts library the teacher built it with. */
export const packShared = (document: ExperimentDocument, catalogue: Pick<Catalogue, "version">): SharedExperiment => {
  const copy = structuredClone(document);
  return { format: SHARED_FORMAT, formatVersion: 1, catalogueVersion: catalogue.version, fingerprint: experimentFingerprint(copy), document: copy };
};

export const sharedFileText = (shared: SharedExperiment): string => `${JSON.stringify(shared, null, 2)}\n`;

export type SharedRead = { ok: true; shared: SharedExperiment } | { ok: false; message: string };

const isObj = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

/** The document fields this version knows, in the order `document.ts` declares them. */
const DOCUMENT_FIELDS = [
  "format", "formatVersion", "id", "title", "description", "audience", "topic", "minutes", "level", "learningGoals", "safetyNotes", "bench", "parts", "steps",
  "setup", "rules", "chromatographyModels", "titrationModels", "kineticsModels", "modelAnswers", "layout",
] as const satisfies ReadonlyArray<keyof ExperimentDocument>;

/**
 * A value as a share file, or the one sentence that says why it is not one: not a share at all, from a newer version
 * of the app, incomplete, changed after it was shared, or a document that cannot be read. The checks run in that
 * order, the fingerprint on the document as it arrived; fields this version does not know are then dropped.
 */
export const readShared = (value: unknown): SharedRead => {
  const refuse = (message: string): SharedRead => ({ ok: false, message });
  if (!isObj(value) || value.format !== SHARED_FORMAT) return refuse("This is not an experiment shared from Lab Studio.");
  if (typeof value.formatVersion === "number" && value.formatVersion > 1) {
    return refuse("This experiment was shared from a newer version of Lab Studio than this one, so it cannot be opened here.");
  }
  if (value.formatVersion !== 1) return refuse("This shared experiment has a version this app does not know, so it cannot be opened.");
  if (typeof value.catalogueVersion !== "string" || !value.catalogueVersion || typeof value.fingerprint !== "string" || !isObj(value.document)) {
    return refuse("This shared experiment is incomplete, so it cannot be opened. Ask your teacher to share it again.");
  }
  if (experimentFingerprint(value.document as unknown as ExperimentDocument) !== value.fingerprint) {
    return refuse("This shared experiment was changed after it was shared, so it cannot be opened. Ask your teacher to share it again.");
  }
  if (documentShapeProblems(value.document).length) {
    return refuse("This shared experiment is damaged, so it cannot be opened. Ask your teacher to share it again.");
  }
  const raw = value.document;
  const document = Object.fromEntries(DOCUMENT_FIELDS.filter((key) => raw[key] !== undefined).map((key) => [key, raw[key]])) as unknown as ExperimentDocument;
  return { ok: true, shared: { format: SHARED_FORMAT, formatVersion: 1, catalogueVersion: value.catalogueVersion, fingerprint: value.fingerprint, document } };
};

/** A file's text as a share file. */
export const readSharedText = (text: string): SharedRead => {
  if (text.length > MAX_SHARED_CHARACTERS) return { ok: false, message: SHARED_TOO_LARGE };
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return { ok: false, message: "This file is not an experiment shared from Lab Studio." };
  }
  return readShared(value);
};

// ---------------------------------------------------------------------------------------------------------------
// The link.

/** Whether this browser can make and open experiment links. Without it, only the file is offered. */
export const canUseShareLinks = (): boolean => typeof CompressionStream === "function" && typeof DecompressionStream === "function";

/** Bytes through a compression or decompression stream; refuses output longer than `limit` bytes. */
const throughStream = async (bytes: Uint8Array, stream: CompressionStream | DecompressionStream, limit = Infinity): Promise<Uint8Array> => {
  const writer = stream.writable.getWriter();
  // A damaged input errors the stream; the reader below reports it, so these two are only kept from going unhandled.
  writer.write(bytes as Uint8Array<ArrayBuffer>).catch(() => undefined);
  writer.close().catch(() => undefined);
  const reader = stream.readable.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > limit) {
      await reader.cancel().catch(() => undefined);
      throw new Error("too large");
    }
    chunks.push(value);
  }
  const joined = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    joined.set(chunk, offset);
    offset += chunk.length;
  }
  return joined;
};

const toBase64Url = (bytes: Uint8Array): string => {
  let binary = "";
  for (let index = 0; index < bytes.length; index += 0x8000) binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

const fromBase64Url = (text: string): Uint8Array | undefined => {
  if (!/^[A-Za-z0-9_-]+$/.test(text)) return undefined;
  try {
    const binary = atob(text.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (text.length % 4)) % 4));
    return Uint8Array.from(binary, (character) => character.charCodeAt(0));
  } catch {
    return undefined;
  }
};

/** The part of a link after `#/3d/open/`: the share file, compressed, in URL-safe base64. */
export const encodeSharePayload = async (shared: SharedExperiment): Promise<string> =>
  toBase64Url(await throughStream(new TextEncoder().encode(JSON.stringify(shared)), new CompressionStream("deflate")));

/**
 * The link a student opens: `base` is the address of the app (`origin` and `pathname`), with the share after `#`.
 * Only in a build with Lab Studio 3D turned on does the app read it.
 */
export const encodeShareLink = async (shared: SharedExperiment, base: string): Promise<string> =>
  `${base}${studio3DRouteHash({ view: "open", encoded: await encodeSharePayload(shared) })}`;

const BROKEN_LINK = "This link is incomplete or damaged, so the experiment cannot be opened. Copy the whole link again, or ask your teacher for the file.";

/** The part of a link after `#/3d/open/`, as a share file: decoded, unpacked and read as `readShared` reads a file. */
export const decodeShareLink = async (encoded: string): Promise<SharedRead> => {
  if (!canUseShareLinks()) return { ok: false, message: "This browser cannot open experiment links. Ask your teacher for the file instead." };
  const bytes = fromBase64Url(encoded);
  if (!bytes) return { ok: false, message: BROKEN_LINK };
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(await throughStream(bytes, new DecompressionStream("deflate"), MAX_SHARED_CHARACTERS));
  } catch {
    return { ok: false, message: BROKEN_LINK };
  }
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return { ok: false, message: BROKEN_LINK };
  }
  return readShared(value);
};

// ---------------------------------------------------------------------------------------------------------------
// Opening one: rebuilt and checked on the student's device.

export type OpenedShared =
  | { ok: true; built: BuiltExperiment; verdict: ExperimentVerdict; sameVersion: boolean }
  /** `message` is for the student; `details` are the build's or the check's own words, for their teacher. */
  | { ok: false; message: string; details: string[] };

const OTHER_VERSION = "This experiment was made with another version of Lab Studio, and it does not work in this one. Ask your teacher to share it again.";
const NO_BUILD = "This experiment cannot be built, so it cannot be played. Ask your teacher to check it in the Studio and share it again.";
const NO_PLAY = "This experiment cannot be played to the end, so it was not opened. Ask your teacher to check it in the Studio and share it again.";

const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/**
 * A share, rebuilt from its document with this app's parts library as a teacher's experiment (`buildFromDocument`),
 * then played by the automatic player with the experiment's model answers (`checkExperiment`), as the Studio checks
 * it. It opens only on the Studio's own terms for "Students can complete this": the player reaches the end and finds
 * no error. When the app's parts library is not the one the teacher built with, the share is built anyway; if it
 * then fails, the student is told the experiment was made with another version of the app.
 */
export const openShared = async (shared: SharedExperiment, catalogue: Catalogue): Promise<OpenedShared> => {
  const sameVersion = shared.catalogueVersion === catalogue.version;
  const refuse = (message: string, details: string[]): OpenedShared => ({ ok: false, message: sameVersion ? message : OTHER_VERSION, details });
  let result: BuildResult;
  try {
    result = await buildFromDocument({
      document: shared.document,
      resolvePart: (part, choices) => resolvePart(catalogue, part, choices),
      declared: declaredIn(catalogue),
      authority: "teacher",
    });
  } catch (error) {
    result = { ok: false, diagnostics: [{ severity: "error", message: messageOf(error) }] };
  }
  if (!result.ok) return refuse(NO_BUILD, result.diagnostics.filter((entry) => entry.severity === "error").map((entry) => entry.message));
  let verdict: ExperimentVerdict;
  try {
    verdict = checkExperiment(result.built, { answers: shared.document.modelAnswers ?? {} });
  } catch (error) {
    return refuse(NO_PLAY, [messageOf(error)]);
  }
  const errors = verdict.findings.filter((finding) => finding.severity === "error").map((finding) => finding.message);
  if (!verdict.completes || errors.length) return refuse(NO_PLAY, errors.length ? errors : [`The automatic player stopped after ${verdict.steps} steps.`]);
  return { ok: true, built: result.built, verdict, sameVersion };
};
