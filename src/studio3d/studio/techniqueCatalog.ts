import { useEffect, useState } from "react";
import { loadBundledTechnique, loadBundledTechniqueSummaries } from "../../data/loadBundledTechniques";
import { configurationSlots } from "../../data/techniqueConfiguration";
import type { TechniqueDefinition } from "../../domain/types";
import { workflowConfigurationBlocker, workflowHostLabs, workflowNeedsConfiguration } from "../../studio/workflowConfiguration";
import { shelfSpots } from "../adapters/shelfSpots";
import { equipment3dEntry, equipment3dReadiness } from "../equipment3d/readiness";
import { packNumber } from "../packs";
import { notIn3DFrom2D } from "../standIns";

/**
 * Published techniques as the library and the Open dialog show them (handoff §4.3, §4.8). A
 * status comes from the core's own checks, in this order: a composition blocker makes it
 * host-bound; a missing model, or start items the shelf and the side station cannot hold, makes it
 * not yet in 3D; unresolved slots make it need setup. A 2D technique the 3D routes do not play from its
 * 2D file (`standIns.ts`: a 3D version stands in for it, or it is held from 3D) is not in 3D either.
 */
export type TechniqueStatus = "ready" | "setup" | "host" | "no3d";

export const TECHNIQUE_STATUS: Record<TechniqueStatus, { label: string; tone: "ok" | "warn" | "neutral"; icon: string }> = {
  ready: { label: "3D-ready", tone: "ok", icon: "check" },
  setup: { label: "Needs setup", tone: "warn", icon: "clip" },
  host: { label: "Host-bound", tone: "warn", icon: "lock" },
  no3d: { label: "Not yet in 3D", tone: "neutral", icon: "cube" },
};

export interface CatalogueTechnique {
  id: string;
  title: string;
  description: string;
  pack?: number;
  definition?: TechniqueDefinition;
  status?: TechniqueStatus;
  blocker?: string;
  hosts: Array<{ id: string; title: string; href: string }>;
  missingModels: string[];
  /** Start items with no room on the shelf or at the side station (S19 pack 5, 2026-11-24). */
  crowded: string[];
  /** Why the 3D routes do not play this 2D technique from its 2D file (`standIns.ts`, 2026-12-15). */
  notIn3D?: string;
  /** The first model in the technique, for small thumbnails. */
  thumbnailId?: string;
  /** Up to three modelled definitions, composed into the card image (§4.3 composite thumbnail). */
  compositeIds: string[];
  error?: string;
}

export const techniqueDefinitionIds = (technique: TechniqueDefinition): string[] =>
  [...new Set([...technique.requiredEquipment, ...technique.initialState.equipment.map((e) => e.definitionId)])];

/**
 * Whether a teacher has something to set: an unresolved classroom value. Internal record names are
 * derived, never asked for, as the 2D setup treats them (identifier-only techniques start directly).
 */
export const needsTeacherSetup = (technique: TechniqueDefinition): boolean =>
  workflowNeedsConfiguration(technique) && configurationSlots(technique).some((slot) => slot.kind === "classroom-quantity");

/**
 * The start items the 3D bench cannot lay out, for a technique whose models are all drawn: past a tier's end or the
 * side station's front. Tablet Separation, once the vacuum pack drew its last models, starts the balance and the oven
 * on the shelf, and the two are deeper together than the side station (S19 pack 5, 2026-11-24).
 */
export const crowdedStartItems = (technique: TechniqueDefinition): string[] => {
  const start = technique.initialState.equipment.filter((item) => item.location === "shelf");
  const spots = shelfSpots(start.map((item) => ({ instanceId: item.id, definitionId: item.definitionId })));
  return start.filter((item) => spots.get(item.id)?.overflow).map((item) => item.id);
};

export const describeTechnique = (technique: TechniqueDefinition): Pick<CatalogueTechnique, "status" | "blocker" | "hosts" | "missingModels" | "crowded" | "notIn3D" | "thumbnailId" | "compositeIds"> => {
  const blocker = workflowConfigurationBlocker(technique);
  const readiness = equipment3dReadiness(techniqueDefinitionIds(technique));
  const crowded = readiness.ready ? crowdedStartItems(technique) : [];
  const notIn3D = notIn3DFrom2D(technique.id);
  const status: TechniqueStatus = blocker ? "host" : !readiness.ready || crowded.length || notIn3D ? "no3d" : needsTeacherSetup(technique) ? "setup" : "ready";
  return {
    status,
    ...(blocker ? { blocker } : {}),
    ...(notIn3D ? { notIn3D } : {}),
    hosts: workflowHostLabs(technique).map((host) => ({ id: host.id, title: host.title, href: host.href })),
    missingModels: readiness.missing,
    crowded,
    thumbnailId: technique.initialState.equipment[0]?.definitionId ?? technique.requiredEquipment[0],
    compositeIds: techniqueDefinitionIds(technique).filter((id) => equipment3dEntry(id)).slice(0, 3),
  };
};

let catalogue: Promise<CatalogueTechnique[]> | undefined;

const loadCatalogue = (): Promise<CatalogueTechnique[]> => {
  catalogue ??= loadBundledTechniqueSummaries().then(async (summaries) => {
    const ids = summaries.map((s) => s.id);
    return Promise.all(summaries.map(async (summary): Promise<CatalogueTechnique> => {
      const base = { id: summary.id, title: summary.title, description: summary.description, pack: packNumber(ids, summary.id), hosts: [], missingModels: [], crowded: [], compositeIds: [] };
      try {
        const definition = await loadBundledTechnique(summary.id);
        return { ...base, definition, ...describeTechnique(definition) };
      } catch (error) {
        return { ...base, error: error instanceof Error ? error.message : String(error) };
      }
    }));
  });
  return catalogue;
};

export const useTechniqueCatalogue = (): { techniques: CatalogueTechnique[]; loading: boolean } => {
  const [techniques, setTechniques] = useState<CatalogueTechnique[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    loadCatalogue().then((list) => { if (active) { setTechniques(list); setLoading(false); } },
      () => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  return { techniques, loading };
};
