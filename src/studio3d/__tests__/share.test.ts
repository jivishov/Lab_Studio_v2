// @vitest-environment node
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { checkExperiment } from "../check/checkExperiment";
import { buildFromDocument } from "../experiment/build";
import { loadCatalogue, resolvePart, type Catalogue } from "../experiment/catalogue";
import { declaredIn } from "../experiment/connections";
import type { ExperimentDocument } from "../experiment/document";
import {
  decodeShareLink,
  encodeShareLink,
  encodeSharePayload,
  experimentFingerprint,
  LINK_LENGTH_LIMIT,
  openShared,
  packShared,
  readShared,
  readSharedText,
  sharedFileText,
  type SharedExperiment,
} from "../experiment/share";
import { parseStudio3DRoute } from "../routes3d";
import { readPublic } from "./support/publicFiles";

/**
 * Sharing an experiment with students (stage S13): the share file, the link that carries it, and opening one, which
 * rebuilds and checks the experiment on the student's side. Every way a share can be broken is refused with one
 * plain sentence.
 */

/** The shipped experiments, by id, as the Studio opens them as examples. */
const SHIPPED = ["intro-filtration-demo", "hard-water-demo", "paper-chromatography", "determine-sulfate-in-water"] as const;
const BASE = "https://example.org/lab-studio/";

let catalogue: Catalogue;
const documents = new Map<string, ExperimentDocument>();
const intro = () => documents.get("intro-filtration-demo")!;

/** A share whose document was changed and whose fingerprint was made again, as a tool that knows the format would. */
const remade = (document: ExperimentDocument, catalogueVersion = catalogue.version): SharedExperiment =>
  ({ ...packShared(document, catalogue), catalogueVersion });

const payloadOf = (link: string) => link.slice(link.indexOf("#/3d/open/") + "#/3d/open/".length);

beforeAll(async () => {
  catalogue = await loadCatalogue(readPublic);
  for (const id of SHIPPED) documents.set(id, await readPublic("labs-3d/documents", `${id}.json`) as ExperimentDocument);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the share file", () => {
  it("carries the document and the parts library's version, never compiled output", () => {
    const shared = packShared(intro(), catalogue);
    expect(Object.keys(shared).sort()).toEqual(["catalogueVersion", "document", "fingerprint", "format", "formatVersion"]);
    expect(shared).toMatchObject({ format: "lab-studio-shared-experiment", formatVersion: 1, catalogueVersion: catalogue.version });
    expect(shared.document).toEqual(intro());
    expect(shared.document).not.toBe(intro());
    expect(JSON.stringify(shared)).not.toContain("\"process\"");
  });

  it("reads back what it wrote, for every shipped experiment", () => {
    for (const document of documents.values()) {
      const shared = packShared(document, catalogue);
      expect(readSharedText(sharedFileText(shared))).toEqual({ ok: true, shared });
    }
  });

  it("gives an experiment one fingerprint whatever the order of its keys or where its parts sit on the canvas", () => {
    const document = intro();
    const reordered = Object.fromEntries(Object.entries(document).reverse()) as unknown as ExperimentDocument;
    expect(experimentFingerprint(reordered)).toBe(experimentFingerprint(document));
    expect(experimentFingerprint({ ...document, layout: { filtration: { x: 40, y: 80 } } })).toBe(experimentFingerprint(document));
    expect(experimentFingerprint({ ...document, title: `${document.title}.` })).not.toBe(experimentFingerprint(document));
  });

  it("refuses something that is not a share, in one sentence", () => {
    for (const value of [null, 3, "text", [], {}, intro(), { format: "lab-studio-experiment" }]) {
      expect(readShared(value)).toEqual({ ok: false, message: "This is not an experiment shared from Lab Studio." });
    }
    expect(readSharedText("{ not json")).toEqual({ ok: false, message: "This file is not an experiment shared from Lab Studio." });
  });

  it("refuses a file from a newer format version, and one with a version it does not know", () => {
    const shared = packShared(intro(), catalogue);
    expect(readShared({ ...shared, formatVersion: 2 })).toEqual({
      ok: false, message: "This experiment was shared from a newer version of Lab Studio than this one, so it cannot be opened here.",
    });
    expect(readShared({ ...shared, formatVersion: "1" })).toMatchObject({ ok: false, message: expect.stringMatching(/version this app does not know/) });
  });

  it("refuses an incomplete file", () => {
    const shared = packShared(intro(), catalogue);
    for (const key of ["catalogueVersion", "fingerprint", "document"] as const) {
      const { [key]: _gone, ...rest } = shared;
      expect(readShared(rest)).toMatchObject({ ok: false, message: expect.stringMatching(/^This shared experiment is incomplete/) });
    }
  });

  it("refuses a tampered file: a value changed by hand, without its fingerprint", () => {
    const shared = packShared(intro(), catalogue);
    const tampered = structuredClone(shared);
    tampered.document.setup[0].defaultValue = 999;
    expect(readShared(tampered)).toEqual({
      ok: false, message: "This shared experiment was changed after it was shared, so it cannot be opened. Ask your teacher to share it again.",
    });
  });

  it("refuses a damaged document even when its fingerprint was made again to match", () => {
    const damaged = { ...intro(), parts: "none" } as unknown as ExperimentDocument;
    expect(readShared(remade(damaged))).toMatchObject({ ok: false, message: expect.stringMatching(/^This shared experiment is damaged/) });
  });

  it("drops fields it does not know, at the top and in the document", () => {
    const withMore = { ...intro(), handedOutBy: "a later version" } as ExperimentDocument;
    const read = readShared({ ...remade(withMore), signature: "abc" });
    expect(read.ok).toBe(true);
    if (!read.ok) return;
    expect(Object.keys(read.shared).sort()).toEqual(["catalogueVersion", "document", "fingerprint", "format", "formatVersion"]);
    expect(read.shared.document).toEqual(intro());
  });
});

describe("the link", () => {
  it("carries the share after #/3d/open/, and the app's route reads it back", async () => {
    const shared = packShared(intro(), catalogue);
    const link = await encodeShareLink(shared, BASE);
    expect(link.startsWith(`${BASE}#/3d/open/`)).toBe(true);
    const payload = payloadOf(link);
    expect(payload).toMatch(/^[A-Za-z0-9_-]+$/);
    // As the shell splits the hash: no "?" and no "/" inside the payload.
    expect(parseStudio3DRoute(link.split("#/3d/")[1].split("?")[0].split("/"))).toEqual({ view: "open", encoded: payload });
    expect(await decodeShareLink(payload)).toEqual({ ok: true, shared });
  });

  it("is shorter than the limit for every shipped experiment", async () => {
    for (const document of documents.values()) {
      const link = await encodeShareLink(packShared(document, catalogue), BASE);
      expect(link.length).toBeLessThan(LINK_LENGTH_LIMIT);
    }
  });

  it("refuses a truncated link", async () => {
    const payload = await encodeSharePayload(packShared(intro(), catalogue));
    for (const cut of [payload.slice(0, Math.floor(payload.length / 2)), payload.slice(0, -3), payload.slice(0, 1)]) {
      expect(await decodeShareLink(cut)).toEqual({
        ok: false, message: "This link is incomplete or damaged, so the experiment cannot be opened. Copy the whole link again, or ask your teacher for the file.",
      });
    }
  });

  it("refuses a link with characters a link never has, or with one character changed", async () => {
    const payload = await encodeSharePayload(packShared(intro(), catalogue));
    expect(await decodeShareLink(`${payload}.`)).toMatchObject({ ok: false, message: expect.stringMatching(/^This link is incomplete or damaged/) });
    const middle = Math.floor(payload.length / 2);
    const changed = `${payload.slice(0, middle)}${payload[middle] === "A" ? "B" : "A"}${payload.slice(middle + 1)}`;
    expect((await decodeShareLink(changed)).ok).toBe(false);
  });

  it("refuses a link that holds something other than a share", async () => {
    const shared = packShared(intro(), catalogue);
    const payload = await encodeSharePayload({ ...shared, format: "something-else" } as unknown as SharedExperiment);
    expect(await decodeShareLink(payload)).toEqual({ ok: false, message: "This is not an experiment shared from Lab Studio." });
  });

  it("says the browser cannot open links when it has no decompression, so the file is the way in", async () => {
    const payload = await encodeSharePayload(packShared(intro(), catalogue));
    vi.stubGlobal("DecompressionStream", undefined);
    expect(await decodeShareLink(payload)).toEqual({ ok: false, message: "This browser cannot open experiment links. Ask your teacher for the file instead." });
  });
});

describe("opening a share", () => {
  it("rebuilds and checks every shipped experiment on the student's side, the same as the Studio builds it", async () => {
    for (const document of documents.values()) {
      const opened = await openShared(packShared(document, catalogue), catalogue);
      expect(opened.ok, document.id).toBe(true);
      if (!opened.ok) continue;
      expect(opened.sameVersion).toBe(true);
      // As the Studio and `openShared` build it, with the parts library's declarations: without them the sulfate
      // experiment's worked-out precipitate mass has no value (the fidelity review of S00-S20, M12; test triage,
      // 2026-11-28, group 5).
      const direct = await buildFromDocument({
        document, resolvePart: (part, choices) => resolvePart(catalogue, part, choices), declared: declaredIn(catalogue), authority: "teacher",
      });
      expect(direct.ok).toBe(true);
      if (!direct.ok) continue;
      expect(opened.built.lab).toEqual(direct.built.lab);
      expect(opened.verdict).toEqual(checkExperiment(direct.built, { answers: document.modelAnswers ?? {} }));
    }
  });

  it("refuses a share with a part the parts library does not have, saying why for the teacher", async () => {
    const document = structuredClone(intro());
    document.parts[0].part = "no-such-part-3d";
    const opened = await openShared(remade(document), catalogue);
    expect(opened).toMatchObject({
      ok: false,
      message: "This experiment cannot be built, so it cannot be played. Ask your teacher to check it in the Studio and share it again.",
    });
    expect(opened.ok ? [] : opened.details.join(" ")).toMatch(/no-such-part-3d/);
  });

  it("says a share from another version of the app must be shared again when it no longer builds", async () => {
    const document = structuredClone(intro());
    document.parts[0].part = "no-such-part-3d";
    expect(await openShared(remade(document, "catalogue-fnv1a-00000000"), catalogue)).toMatchObject({
      ok: false,
      message: "This experiment was made with another version of Lab Studio, and it does not work in this one. Ask your teacher to share it again.",
    });
  });

  it("opens a share from another version of the app when it still builds and plays through", async () => {
    const opened = await openShared(remade(intro(), "catalogue-fnv1a-00000000"), catalogue);
    expect(opened).toMatchObject({ ok: true, sameVersion: false });
  });

  it("refuses a share that builds but cannot be played to the end", async () => {
    // A free-text step with no model answer stops the automatic player, as it stops the Studio's check.
    const document = structuredClone(documents.get("paper-chromatography")!);
    expect(Object.keys(document.modelAnswers ?? {}).length).toBeGreaterThan(0);
    delete document.modelAnswers;
    const opened = await openShared(remade(document), catalogue);
    expect(opened).toMatchObject({
      ok: false,
      message: "This experiment cannot be played to the end, so it was not opened. Ask your teacher to check it in the Studio and share it again.",
    });
  });
});
