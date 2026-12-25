import { describe, expect, it } from "vitest";
import {
  parseStudio3DRoute,
  studio3DFallbackHash,
  studio3DRouteHash,
  type Studio3DFallbackRoute,
  type Studio3DRoute,
} from "../routes3d";

const withFallback: Studio3DFallbackRoute[] = [
  { view: "home" },
  { view: "studio" },
  { view: "technique", techniqueId: "transmittance-dilution" },
  { view: "play", labId: "hard-water-demo" },
];
const routes: Studio3DRoute[] = [...withFallback, { view: "open", encoded: "eJyrVkrLz1eyUkpKLFKqBQAdegQv" }];

describe("Lab Studio 3D routes", () => {
  it("round-trips every route through its hash", () => {
    for (const route of routes) {
      const segments = studio3DRouteHash(route).replace(/^#\/3d\/?/, "").split("/").filter(Boolean);
      expect(parseStudio3DRoute(segments)).toEqual(route);
    }
  });

  it("opens the 3D experiment that plays in place of a 2D technique, so the 2D file is never read (2026-12-25)", () => {
    expect(parseStudio3DRoute(["technique", "titration-curve-analysis"])).toEqual({ view: "play", labId: "titration-curve-analysis-3d" });
    expect(parseStudio3DRoute(["technique", "beers-law-calibration"])).toEqual({ view: "technique", techniqueId: "beers-law-calibration" });
  });

  it("falls back to the 3D home for unknown or incomplete paths", () => {
    expect(parseStudio3DRoute([])).toEqual({ view: "home" });
    expect(parseStudio3DRoute(["unknown"])).toEqual({ view: "home" });
    expect(parseStudio3DRoute(["play"])).toEqual({ view: "home" });
    expect(parseStudio3DRoute(["open"])).toEqual({ view: "home" });
  });

  it("navigates to the existing 2D route for the same content (plan D3)", () => {
    expect(withFallback.map(studio3DFallbackHash)).toEqual([
      "#/techniques",
      "#/studio",
      "#/technique/transmittance-dilution",
      "#/play/hard-water-demo",
    ]);
  });

  it("gives a shared experiment no 2D route at all (stage S13)", () => {
    // @ts-expect-error A shared experiment never falls back to 2D, so the fallback does not take its route.
    expect(() => studio3DFallbackHash({ view: "open", encoded: "x" })).not.toThrow();
  });
});
