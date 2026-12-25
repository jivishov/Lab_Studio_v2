import { Lab3DRoute } from "./player/Lab3DRoute";
import { Home3D, SharedExperimentRoute } from "./player/SharedExperimentRoute";
import { Technique3DRoute } from "./player/Technique3DRoute";
import type { Studio3DRoute } from "./routes3d";
import { Studio3D } from "./studio/Studio3D";
import { useStudio3DTheme } from "./ui/theme";
import "./styles/studio3d.css";
import "./styles/studio3d-studio.css";
import "./styles/library.css";
// The HUD theme last, so it wins a tie with the light rules (hud.css).
import "./styles/hud.css";

/**
 * Entry point of the additive Lab Studio 3D app (plan §4.2), mounted by the shell only while
 * `studio3dV1` is on. `#/3d/technique/:id` runs Player3D, `#/3d/studio` runs Studio 3D (M6),
 * `#/3d/play/:labId` runs a 3D experiment from `public/labs-3d/` (D8, 2026-10-10), and `#/3d/open/:encoded` a
 * shared experiment (stage S13). The home view opens a shared experiment's file. Each root carries the theme,
 * Light or HUD (ui/theme.ts).
 */
export const Studio3DApp = ({ route }: { route: Studio3DRoute }) => {
  const [theme] = useStudio3DTheme();
  if (route.view === "studio") {
    return (
      <div className="s3d" data-theme={theme}>
        <Studio3D />
      </div>
    );
  }
  if (route.view === "technique") {
    return (
      <div className="s3d" data-theme={theme}>
        <Technique3DRoute key={route.techniqueId} techniqueId={route.techniqueId} />
      </div>
    );
  }
  if (route.view === "play") {
    return (
      <div className="s3d" data-theme={theme}>
        <Lab3DRoute key={route.labId} labId={route.labId} />
      </div>
    );
  }
  if (route.view === "open") {
    return (
      <div className="s3d" data-theme={theme}>
        <SharedExperimentRoute key={route.encoded} encoded={route.encoded} />
      </div>
    );
  }
  return (
    <div className="s3d" data-theme={theme} data-studio3d-view={route.view}>
      <Home3D />
    </div>
  );
};
