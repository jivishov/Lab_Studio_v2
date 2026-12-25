import { PLAYED_AS_EXPERIMENT_3D } from "./standIns";

/**
 * Routes of the additive Lab Studio 3D app, all under `#/3d` (plan §4.2). The shell's
 * `parseHashRoute` delegates here only while the `studio3dV1` flag is on.
 */
export type Studio3DRoute =
  | { view: "home" }
  | { view: "studio" }
  | { view: "technique"; techniqueId: string }
  | { view: "play"; labId: string }
  /** A shared experiment (stage S13): `encoded` is the share file inside the link (`experiment/share.ts`). */
  | { view: "open"; encoded: string };

/**
 * `segments` are the hash path segments after `3d`, without the query string. A 2D technique whose 3D experiment plays
 * in its place (`standIns.ts`, `PLAYED_AS_EXPERIMENT_3D`) opens that experiment, so its 2D file is never read.
 */
export const parseStudio3DRoute = (segments: readonly string[]): Studio3DRoute => {
  const [view, id] = segments;
  if (view === "studio") return { view: "studio" };
  if (view === "technique" && id && PLAYED_AS_EXPERIMENT_3D[id]) return { view: "play", labId: PLAYED_AS_EXPERIMENT_3D[id] };
  if (view === "technique" && id) return { view: "technique", techniqueId: id };
  if (view === "play" && id) return { view: "play", labId: id };
  if (view === "open" && id) return { view: "open", encoded: id };
  return { view: "home" };
};

export const studio3DRouteHash = (route: Studio3DRoute): string => {
  if (route.view === "studio") return "#/3d/studio";
  if (route.view === "technique") return `#/3d/technique/${route.techniqueId}`;
  if (route.view === "play") return `#/3d/play/${route.labId}`;
  if (route.view === "open") return `#/3d/open/${route.encoded}`;
  return "#/3d";
};

/**
 * The routes that have a 2D version. A shared experiment has none and never falls back to 2D: when 3D cannot run,
 * its page says so (stage S13), so it is kept out of `studio3DFallbackHash` by its type.
 */
export type Studio3DFallbackRoute = Exclude<Studio3DRoute, { view: "open" }>;

/**
 * The existing 2D route for the same content. When the 3D view cannot run, the app navigates
 * here instead of importing the 2D player (plan D3).
 */
export const studio3DFallbackHash = (route: Studio3DFallbackRoute): string => {
  if (route.view === "studio") return "#/studio";
  if (route.view === "technique") return `#/technique/${route.techniqueId}`;
  if (route.view === "play") return `#/play/${route.labId}`;
  return "#/techniques";
};
