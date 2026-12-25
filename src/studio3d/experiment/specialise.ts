import roleRegistryJson from "../../domain/equipmentRoleRegistry.json";
import { atomById, atomFamilies } from "../../domain/atomRegistry";
import { sentenceEquipmentLabel } from "../../domain/equipmentLabels";
import { interactionZoneById, v1InteractionZones } from "../../domain/interactionZones";
import { emptyContents } from "../../domain/types";
import type {
  ActionDefinition,
  ActionFormulaContract,
  EquipmentInstance,
  InteractionZone,
  TechniqueConfigurationSlot,
  TechniqueConfigurationValue,
  TechniqueDefinition,
} from "../../domain/types";
import { equipmentById } from "../../equipment/catalog";
import { canShow, stepNeeds, type AbilityNeed } from "../equipment3d/modelAbilities";
import { reactionForming } from "../chemistry/workedOut";
import { equipment3dEntry } from "../equipment3d/readiness";
import { jobLiquid, printedName, printedRefusal } from "./printedLabels";
import type { ContentsMaterial, FormulaChoice, MaterialChoice, PartChoices, ProductMaterial } from "./partChoices";
import type { PartJob, PartJobAlternative, PartNeed, PartPreset, PartRecordKind, PartSheet } from "./partSheet";

/**
 * Turns a generic part and a teacher's choices into a technique that reads as if it had been written for them
 * (stage S04 of the composable 3D plan, 2026-11-10; `planning/2026-09-23_lab-studio-3d/proposals/C3D_GENERIC_PARTS_DESIGN.md`).
 * The build (`scripts/practice3d/`) and the browser run this same code. Equipment is rewritten by item, never by
 * matching strings; anything it cannot place exactly, it refuses.
 */

type Obj = Record<string, unknown>;
const isObj = (value: unknown): value is Obj => typeof value === "object" && value !== null && !Array.isArray(value);

// ---------------------------------------------------------------------------------------------------------------
// Paths: `actions/#place-beaker/label`. A list entry with an id is `#id`, any other by its position.

const join = (path: string, segment: string): string => (path ? `${path}/${segment}` : segment);
const segmentOf = (list: unknown[], index: number): string => {
  const entry = list[index];
  return isObj(entry) && typeof entry.id === "string" ? `#${entry.id}` : String(index);
};
const indexIn = (list: unknown[], segment: string): number =>
  segment.startsWith("#")
    ? list.findIndex((entry) => isObj(entry) && entry.id === segment.slice(1))
    : /^\d+$/.test(segment) && Number(segment) < list.length ? Number(segment) : -1;

/** Each string under `value`, with its path. */
const eachString = (value: unknown, path: string, visit: (path: string, text: string) => void): void => {
  if (typeof value === "string") visit(path, value);
  else if (Array.isArray(value)) value.forEach((entry, index) => eachString(entry, join(path, segmentOf(value, index)), visit));
  else if (isObj(value)) for (const [key, entry] of Object.entries(value)) eachString(entry, join(path, key), visit);
};

/** Where a path ends: its container and key, or nothing when the path is not there. */
const locate = (root: unknown, path: string): { parent: Obj | unknown[]; key: string | number } | undefined => {
  const segments = path.split("/");
  let current: unknown = root;
  for (const segment of segments.slice(0, -1)) {
    if (Array.isArray(current)) {
      const index = indexIn(current, segment);
      current = index < 0 ? undefined : current[index];
    } else {
      current = isObj(current) ? current[segment] : undefined;
    }
    if (current === undefined) return undefined;
  }
  const last = segments.at(-1)!;
  if (Array.isArray(current)) {
    const index = indexIn(current, last);
    return index < 0 ? undefined : { parent: current, key: index };
  }
  return isObj(current) && Object.hasOwn(current, last) ? { parent: current, key: last } : undefined;
};

// ---------------------------------------------------------------------------------------------------------------
// Placeholders: {{word.x}}, {{item.x}}, {{label.x}}, {{noun.x}}, {{material.x}}. `{{config.x}}` is the experiment's and is
// left alone. `{{label.x}}` is the bench item's label as written, for a step that quotes it (the beaker labelled
// "Unused Sample"), where `{{item.x}}` is the label as a sentence uses it (the fidelity review of S00-S20, M6).

const PLACEHOLDER = /\{\{(word|item|label|noun|material)\.([A-Za-z0-9_-]+)\}\}/g;
const hasPlaceholder = (text: string): boolean => /\{\{(?:word|item|label|noun|material)\.[A-Za-z0-9_-]+\}\}/.test(text);

/** Every string in a technique that holds a placeholder, by its path: a sheet's `templates`. */
export const templatesOf = (technique: TechniqueDefinition): Record<string, string> => {
  const templates: Record<string, string> = {};
  eachString(technique, "", (path, text) => {
    if (hasPlaceholder(text)) templates[path] = text;
  });
  return templates;
};

/**
 * The plain noun for a kind of equipment, the last word of its catalogue name: "beaker", "flask", "cylinder". A name
 * that ends in a formula or a symbol, such as "0.100 M NaOH", gives the last plain word of its id instead ("bottle"),
 * so a sentence never names the kind "naoh" (the fidelity review of S00-S20, M5).
 */
export const kindNoun = (definitionId: string): string => {
  const label = equipmentById.get(definitionId)?.label;
  if (!label) throw new Error(`There is no catalogue entry for "${definitionId}".`);
  const last = label.replace(/\s*\(.*\)\s*$/, "").trim().split(/\s+/).at(-1)!;
  if (/^[A-Z]?[a-z]+$/.test(last)) return last.toLowerCase();
  return definitionId.split("-").filter((word) => /^[a-z]+$/.test(word)).at(-1) ?? last;
};

const benchOf = (technique: TechniqueDefinition): EquipmentInstance[] => technique.initialState?.equipment ?? [];

const benchItem = (technique: TechniqueDefinition, itemId: string, where: string): EquipmentInstance => {
  const item = benchOf(technique).find((candidate) => candidate.id === itemId);
  if (!item) throw new Error(`${where}: "${technique.id}" has no bench item "${itemId}".`);
  return item;
};

const isProduct = (value: MaterialChoice): value is ProductMaterial => "substance" in value;

/** A material input's value: the sheet's default with the teacher's choice over it. */
const materialValue = (sheet: PartSheet, choices: PartChoices, id: string): MaterialChoice => {
  const input = sheet.materials.find((candidate) => candidate.id === id);
  if (!input) throw new Error(`${sheet.id}: there is no material input "${id}".`);
  const chosen = choices.materials?.[id];
  if (input.type === "product") return (chosen as ProductMaterial | undefined) ?? input.defaultValue;
  return { ...input.defaultValue, ...((chosen as ContentsMaterial | undefined) ?? {}) };
};

/** Fills the sheet's templates into `technique`: bench labels first, because `{{item.x}}` and `{{label.x}}` read them. */
const applyTemplates = (technique: TechniqueDefinition, sheet: PartSheet, choices: PartChoices): void => {
  const LABEL = /^initialState\/equipment\/#([^/]+)\/label$/;
  const fill = (template: string, path: string) =>
    template.replace(PLACEHOLDER, (_, type: string, id: string) => {
      if (type === "word") {
        const word = sheet.words.find((candidate) => candidate.id === id);
        if (!word) throw new Error(`${sheet.id}: "${path}" uses the wording input "${id}", which the sheet does not declare.`);
        return choices.words?.[id] ?? word.defaultValue;
      }
      if (type === "item") return sentenceEquipmentLabel(benchItem(technique, id, path).label);
      if (type === "label") return benchItem(technique, id, path).label;
      if (type === "noun") return kindNoun(benchItem(technique, id, path).definitionId);
      const material = materialValue(sheet, choices, id);
      return isProduct(material) ? material.substance : material.label;
    });
  const entries = Object.entries(sheet.templates);
  for (const [path, template] of [...entries.filter(([path]) => LABEL.test(path)), ...entries.filter(([path]) => !LABEL.test(path))]) {
    const label = LABEL.exec(path);
    if (label && choices.labels?.[label[1]] !== undefined) continue;
    const at = locate(technique, path);
    if (!at) throw new Error(`${sheet.id}: the template at "${path}" has no place in "${technique.id}".`);
    (at.parent as Record<string | number, unknown>)[at.key] = fill(template, path);
  }
};

// ---------------------------------------------------------------------------------------------------------------
// Equipment: which items an action means, and what each kind of equipment can do.

const INSTANCE_KEY = /^(.+)InstanceIds?$/;
const DEFINITION_KEY = /^(.+)DefinitionIds?$/;
const ZONE_KEY = /(?:^s|S)napZoneId$/;

const parametersOf = (action: ActionDefinition): Obj => (action.parameters ?? {}) as Obj;
const roleBindingsOf = (action: ActionDefinition): Record<string, string> =>
  ((action as unknown as Obj).equipmentRoleBindings ?? {}) as Record<string, string>;
const interactionOf = (action: ActionDefinition): Obj | undefined => {
  const interaction = (action as unknown as Obj).interaction;
  return isObj(interaction) ? interaction : undefined;
};

/** By parameter prefix (`source`, `attachmentParent`), the bench items an action's `<prefix>InstanceId(s)` name. */
const namedItems = (action: ActionDefinition, onBench: Set<string>): Map<string, string[]> => {
  const named = new Map<string, string[]>();
  for (const [key, value] of Object.entries(parametersOf(action))) {
    const match = INSTANCE_KEY.exec(key);
    if (!match) continue;
    const ids = (Array.isArray(value) ? value : [value]).filter((id): id is string => typeof id === "string" && onBench.has(id));
    if (ids.length) named.set(match[1], ids);
  }
  return named;
};

/** Each role's bench items (`sourceInstanceIds`). */
const roleItemsOf = (part: TechniqueDefinition): Map<string, string[]> =>
  new Map((part.composition?.equipmentRoles ?? []).map((role) => [role.roleId, role.sourceInstanceIds ?? []]));

/**
 * The items an action involves: those its parameters name, and for each role binding the role's items of that
 * kind (the ones the action names, where it names any).
 */
const actionScope = (action: ActionDefinition, kindOf: Map<string, string>, roleItems: Map<string, string[]>): string[] => {
  const named = new Set([...namedItems(action, new Set(kindOf.keys())).values()].flat());
  const scope = new Set(named);
  for (const [roleId, kind] of Object.entries(roleBindingsOf(action))) {
    const ofKind = (roleItems.get(roleId) ?? []).filter((id) => kindOf.get(id) === kind);
    const inAction = ofKind.filter((id) => named.has(id));
    for (const id of inAction.length ? inAction : ofKind) scope.add(id);
  }
  return [...scope];
};

interface RegistryRole {
  id: string;
  allowedEquipmentIds: string[];
  prohibitedEquipmentIds?: string[];
  constraints?: Record<string, unknown>;
}
const registryRoles = new Map(((roleRegistryJson as unknown as { roles: RegistryRole[] }).roles).map((role) => [role.id, role]));

/**
 * The attachment point on `ownerKind` that takes `childKind` in the same way as `zone`, with a model anchor for it:
 * `zone` itself when it still fits (S05, 2026-11-10), so a change elsewhere never moves an item to another point.
 */
const matchingZone = (zone: InteractionZone, ownerKind: string, childKind: string | undefined): InteractionZone | undefined => {
  const fits = (candidate: InteractionZone) => candidate.ownerDefinitionId === ownerKind
    && candidate.relationType === zone.relationType
    && (childKind === undefined || candidate.accepts.includes(childKind))
    && Boolean(equipment3dEntry(ownerKind)?.anchors?.[candidate.id]);
  return fits(zone) ? zone : v1InteractionZones.find(fits);
};

/** The bench items that start in an attachment point, with the point and the item that holds them (one of the holder's kind). */
const startingZones = (part: TechniqueDefinition): Array<{ itemId: string; zone: InteractionZone; ownerId: string | undefined }> =>
  benchOf(part).flatMap((item) => {
    const zone = item.location === "snapZone" && item.snapZoneId ? interactionZoneById.get(item.snapZoneId) : undefined;
    if (!zone) return [];
    const owners = benchOf(part).filter((candidate) => candidate.definitionId === zone.ownerDefinitionId);
    return [{ itemId: item.id, zone, ownerId: owners.length === 1 ? owners[0].id : undefined }];
  });

/**
 * Steps that move material between items, so their source is poured or drawn from and their target filled. Other
 * steps name items as their source too (the paper folded, the scoop that breaks up the solid, the item weighed),
 * which says nothing about holding liquid (found in S05, 2026-11-10).
 */
const MOVING_TYPES = new Set(["pourInto", "rinseTarget", "dispenseDrops"]);
const MOVING_VERBS = new Set(["transfer", "precipitate", "filter", "rinse"]);
const movesMaterial = (action: ActionDefinition, type: unknown): boolean =>
  (typeof type === "string" && MOVING_TYPES.has(type)) || MOVING_VERBS.has(action.verb);

/** Contents that need a 3D fill to be drawn; a solid or a precipitate lies on its holder instead. */
const LIQUID_KINDS = new Set(["liquid", "solution", "mixture"]);

/** What an item does in the part's steps, and so what any kind doing its job must offer. */
interface Needs {
  pour: boolean;
  fill: boolean;
  scale: boolean;
  /** Attachment points the item holds something in, with the kinds it holds there. */
  holds: Array<{ zone: InteractionZone; childKinds: string[] }>;
  /** Attachment points the item is held in, with the holder's kind. */
  heldBy: Array<{ zone: InteractionZone; ownerKind: string }>;
  /** Uses this design does not understand yet; an item with any keeps its own kind. */
  unknown: string[];
}

const needsOf = (part: TechniqueDefinition, itemId: string): Needs => {
  const kindOf = new Map(benchOf(part).map((item) => [item.id, item.definitionId]));
  const roleItems = roleItemsOf(part);
  const needs: Needs = { pour: false, fill: false, scale: false, holds: [], heldBy: [], unknown: [] };
  const item = benchOf(part).find((candidate) => candidate.id === itemId);
  if (item && LIQUID_KINDS.has(item.contents?.kind ?? "empty")) needs.fill = true;
  // An item that starts in an attachment point (the paper in the funnel, the flask under it) is held there.
  for (const start of startingZones(part)) {
    if (start.itemId === itemId) needs.heldBy.push({ zone: start.zone, ownerKind: start.zone.ownerDefinitionId });
    else if (start.ownerId === itemId) needs.holds.push({ zone: start.zone, childKinds: [kindOf.get(start.itemId)!] });
  }
  for (const action of part.actions) {
    const type = interactionOf(action)?.type;
    const moving = movesMaterial(action, type);
    for (const [prefix, ids] of namedItems(action, new Set(kindOf.keys()))) {
      if (!ids.includes(itemId)) continue;
      if (prefix === "source") {
        // Poured or squirted from needs a lip; drawn from (a pipette, a drop) needs only to hold liquid.
        if (type === "pourInto" || type === "rinseTarget") needs.pour = true;
        else if (moving) needs.fill = true;
      } else if (prefix === "target") {
        // What is rinsed is not filled; what a placed item stands in is an attachment point (below).
        if (moving && type !== "rinseTarget" && action.verb !== "place") needs.fill = true;
      } else if (prefix === "vessel" || prefix === "washingsReceiver" || prefix === "receiver") {
        needs.fill = true;
      } else if (!["equipment", "attachmentParent", "attachmentChild"].includes(prefix)) {
        needs.unknown.push(`${action.id}: ${prefix}`);
      }
    }
    const scope = actionScope(action, kindOf, roleItems);
    for (const [key, value] of Object.entries(parametersOf(action))) {
      const zone = ZONE_KEY.test(key) && typeof value === "string" ? interactionZoneById.get(value) : undefined;
      if (!zone) continue;
      const owners = scope.filter((id) => kindOf.get(id) === zone.ownerDefinitionId);
      const children = scope.filter((id) => !owners.includes(id) && zone.accepts.includes(kindOf.get(id) ?? ""));
      if (owners.includes(itemId)) needs.holds.push({ zone, childKinds: children.map((id) => kindOf.get(id)!) });
      if (children.includes(itemId)) needs.heldBy.push({ zone, ownerKind: zone.ownerDefinitionId });
    }
  }
  return needs;
};

/**
 * Whether two kinds are handled alike on the bench: carried by the tip and laid down (a pipette) or stood up, and
 * standing alone or only in a support (a test tube in its rack). A pipette cannot stand in for a cylinder, nor a test
 * tube for a beaker on a bench with no rack (S05, 2026-11-10).
 */
const handledAlike = (kind: string, ownKind: string): boolean => {
  const entry = equipment3dEntry(kind);
  const own = equipment3dEntry(ownKind);
  return Boolean(entry && own) && Boolean(entry!.carriedByTip) === Boolean(own!.carriedByTip)
    && Boolean(entry!.benchRest) === Boolean(own!.benchRest)
    && (entry!.requiresSupport ?? "") === (own!.requiresSupport ?? "");
};

/**
 * What the item does in the steps, as abilities its kind's model must have (S14): a lip to pour from, a fill, a
 * scale where a role reads a volume, and every need S14's one table (`stepNeeds`) gives the item in the part's steps,
 * so a kind is offered only where the checker's "cannot show" finding would pass it (M3 of the fidelity review of
 * S00–S20, 2026-11-27). `canShow` asks the model.
 */
const abilitiesNeeded = (part: TechniqueDefinition, itemId: string, needs: Needs): AbilityNeed[] => [
  ...(needs.pour ? ["pour-from" as const] : []),
  ...(needs.fill ? ["hold-liquid" as const] : []),
  ...(needs.scale ? ["measure-volume" as const] : []),
  ...part.actions.flatMap((action) => stepNeeds(action)).filter((need) => need.instanceId === itemId).flatMap((need) => need.needs),
];

/** Whether a kind's model has the attachment points the steps and the starting bench use. */
const fitsZones = (kind: string, needs: Needs): boolean =>
  !needs.holds.some(({ zone, childKinds }) => !(childKinds.length ? childKinds : [undefined]).every((child) => matchingZone(zone, kind, child)))
  && needs.heldBy.every(({ zone, ownerKind }) => matchingZone(zone, ownerKind, kind));

/**
 * The kinds of equipment that can do one item's job in the part, worked out from the registries: allowed by every
 * role the item plays and prohibited by none; with a 3D model; whose model offers what the item does in the steps
 * (a lip to pour from, a fill, a scale where a role reads a volume); handled on the bench as the item's own kind is;
 * and with the attachment points the steps and the starting bench use. An item with no role, used in a way not
 * understood yet, or whose own kind the checks would not pass, keeps its own kind only. Sorted by id.
 */
export const allowedKinds = (part: TechniqueDefinition, itemId: string): string[] => {
  const own = benchItem(part, itemId, "allowedKinds").definitionId;
  const allowed = kindsPassing(part, itemId) ?? [own];
  // The item's own kind does the job as shipped; if the checks reject it, they misread how the item is used.
  return allowed.includes(own) ? allowed : [own];
};

/** `allowedKinds` before the item's own kind is held to them: undefined when the item keeps its own kind only. */
const kindsPassing = (part: TechniqueDefinition, itemId: string): string[] | undefined => {
  const item = benchItem(part, itemId, "allowedKinds");
  const roles = (part.composition?.equipmentRoles ?? []).filter((role) => role.sourceInstanceIds?.includes(itemId));
  const needs = needsOf(part, itemId);
  if (!roles.length || needs.unknown.length) return undefined;
  let candidates: string[] | undefined;
  const prohibited = new Set<string>();
  for (const role of roles) {
    const entry = registryRoles.get(role.roleId);
    if (!entry) return undefined;
    candidates = candidates ? candidates.filter((kind) => entry.allowedEquipmentIds.includes(kind)) : [...entry.allowedEquipmentIds];
    for (const kind of entry.prohibitedEquipmentIds ?? []) prohibited.add(kind);
    if (entry.constraints?.readsQuantity === "volume") needs.scale = true;
  }
  // `handledAlike` asks for a model first, so a kind with none never reaches `canShow`.
  const abilities = abilitiesNeeded(part, itemId, needs);
  return (candidates ?? [])
    .filter((kind) => !prohibited.has(kind) && handledAlike(kind, item.definitionId) && canShow(kind, abilities) && fitsZones(kind, needs))
    .sort();
};

/**
 * The part as it reads with the item doing its job the other way (S12, 2026-11-15): the role it gives up renamed in
 * the part's roles and in every step's bindings, the alternative's values dropped and set. Strings set with
 * placeholders are filled by the templates (`alternativeTemplates`). Throws when the alternative does not fit the part.
 */
const withAlternative = (part: TechniqueDefinition, where: string, itemId: string, alternative: PartJobAlternative): TechniqueDefinition => {
  const changed = structuredClone(part);
  const roles = changed.composition?.equipmentRoles ?? [];
  const role = roles.find((entry) => entry.roleId === alternative.replaces);
  if (!role?.sourceInstanceIds?.includes(itemId)) throw new Error(`${where}: "${itemId}" does not play the role "${alternative.replaces}" its alternative replaces.`);
  // The role changes for every item that plays it, so it may be the item's alone.
  if (role.sourceInstanceIds.length > 1) throw new Error(`${where}: the role "${alternative.replaces}" is played by more than "${itemId}", so it cannot change for "${itemId}" alone.`);
  if (roles.some((entry) => entry.roleId === alternative.role)) throw new Error(`${where}: the part already has the role "${alternative.role}" that "${itemId}" would take.`);
  if (!registryRoles.has(alternative.role)) throw new Error(`${where}: "${alternative.role}" is not a role in the registry.`);
  role.roleId = alternative.role;
  for (const action of changed.actions) {
    const bindings = roleBindingsOf(action);
    if (!Object.hasOwn(bindings, alternative.replaces)) continue;
    (action as unknown as Obj).equipmentRoleBindings = Object.fromEntries(
      Object.entries(bindings).map(([roleId, kind]) => [roleId === alternative.replaces ? alternative.role : roleId, kind]));
  }
  const missing = (path: string, what: string) => new Error(`${where}: the alternative for "${itemId}" ${what} "${path}", which "${part.id}" does not have.`);
  for (const path of alternative.drop) {
    const at = locate(changed, path);
    if (!at) throw missing(path, "drops");
    if (Array.isArray(at.parent)) at.parent.splice(at.key as number, 1);
    else delete at.parent[at.key as string];
  }
  for (const [path, value] of Object.entries(alternative.set)) {
    const at = locate(changed, path);
    if (!at) throw missing(path, "sets");
    (at.parent as Record<string | number, unknown>)[at.key] = structuredClone(value);
  }
  return changed;
};

/** The sheet's templates with the alternative's: none left where it drops or sets a value, its own placeholders added. */
const alternativeTemplates = (templates: Record<string, string>, alternative: PartJobAlternative): Record<string, string> => {
  const replaced = [...alternative.drop, ...Object.keys(alternative.set)];
  const kept = Object.entries(templates).filter(([path]) => !replaced.some((at) => path === at || path.startsWith(`${at}/`)));
  const added: Record<string, string> = {};
  for (const [path, value] of Object.entries(alternative.set)) {
    eachString(value, path, (at, text) => {
      if (hasPlaceholder(text)) added[at] = text;
    });
  }
  return { ...Object.fromEntries(kept), ...added };
};

/** The kinds an alternative offers for a job: those its role allows, other than the kinds the job's own role allows. */
const alternativeKinds = (part: TechniqueDefinition, where: string, itemId: string, alternative: PartJobAlternative): string[] => {
  const own = allowedKinds(part, itemId);
  return (kindsPassing(withAlternative(part, where, itemId, alternative), itemId) ?? []).filter((kind) => !own.includes(kind));
};

/** The alternative a chosen kind takes the job by, or nothing when the job's own role allows the kind. */
const alternativeFor = (part: TechniqueDefinition, sheet: PartSheet, job: PartJob, kind: string): PartJobAlternative | undefined =>
  allowedKinds(part, job.itemId).includes(kind)
    ? undefined
    : job.alternatives?.find((alternative) => alternativeKinds(part, sheet.id, job.itemId, alternative).includes(kind));

/** `allowedKinds` and those the job's alternatives allow, without those the sheet excludes. Sorted by id. */
const sheetKinds = (part: TechniqueDefinition, sheet: PartSheet | undefined, itemId: string): string[] => {
  const job = sheet?.jobs.find((entry) => entry.itemId === itemId);
  const excluded = new Set((job?.excludes ?? []).map((entry) => entry.kind));
  const others = (job?.alternatives ?? []).flatMap((alternative) => alternativeKinds(part, sheet!.id, itemId, alternative));
  return [...new Set([...allowedKinds(part, itemId), ...others])].filter((kind) => !excluded.has(kind)).sort();
};

/**
 * The kinds a part's sheet offers for a job: `allowedKinds` and those its alternatives allow, without those the sheet
 * excludes, each for a reason the registries do not record (a dropping pipette that cannot reach a 100 mL cylinder's
 * liquid), and without a kind whose model has another liquid's name written on it than the liquid the item holds
 * (`printedRefusal`, 2026-12-25). The liquid is the part's own, or with `materials` the teacher's material choice.
 * Sorted by id.
 */
export const jobKinds = (part: TechniqueDefinition, sheet: PartSheet | undefined, itemId: string, materials?: PartChoices["materials"]): string[] => {
  const liquid = jobLiquid(part, sheet, itemId, materials);
  return sheetKinds(part, sheet, itemId).filter((kind) => !printedRefusal(kind, liquid));
};

/**
 * The kinds the sheet would offer for a job that have a contents name written on their model, whatever the item
 * holds: the ones `jobKinds` offers only for the liquid that name is (2026-12-25). Sorted by id.
 */
export const jobLabelledKinds = (part: TechniqueDefinition, sheet: PartSheet | undefined, itemId: string): string[] =>
  sheetKinds(part, sheet, itemId).filter((kind) => printedName(kind) !== undefined);

/** Rewrites, by item, every kind the part names for an item whose kind changes. Throws where it cannot tell. */
const rewriteKinds = (technique: TechniqueDefinition, part: TechniqueDefinition, change: Record<string, string>): void => {
  const kindOf = new Map(benchOf(part).map((item) => [item.id, item.definitionId]));
  const newKind = (id: string) => change[id] ?? kindOf.get(id)!;
  const roleItems = roleItemsOf(part);
  const changedKinds = new Set(Object.keys(change).map((id) => kindOf.get(id)!));
  const handled = new Set<string>();
  const one = (kinds: string[], what: string): string | undefined => {
    const unique = [...new Set(kinds)];
    if (unique.length > 1) throw new Error(`${part.id}: ${what} would become ${unique.join(" and ")}; say which is meant.`);
    return unique[0];
  };
  /** A kind named with no item beside it: the action's items of that kind, or the bench's. */
  const traced = (kind: string, scope: string[], what: string): string => {
    const inScope = scope.filter((id) => kindOf.get(id) === kind);
    const candidates = inScope.length ? inScope : [...kindOf.keys()].filter((id) => kindOf.get(id) === kind);
    return one(candidates.map(newKind), `${what} ("${kind}", meaning ${candidates.join(" or ")})`) ?? kind;
  };
  /** Rewrites `<prefix>DefinitionId(s)` keys of `holder` by the items the action's parameters name with the same prefix. */
  const rewriteDefinitions = (holder: Obj, path: string, named: Map<string, string[]>, scope: string[]) => {
    for (const [key, value] of Object.entries(holder)) {
      const match = DEFINITION_KEY.exec(key);
      if (!match) continue;
      const pair = named.get(match[1]) ?? [];
      const at = (kind: unknown, index: number, of: number): unknown => {
        if (typeof kind !== "string") return kind;
        const id = pair.length === of ? pair[index] : undefined;
        return id && kindOf.get(id) === kind ? newKind(id) : traced(kind, scope, `${path}/${key}`);
      };
      if (typeof value === "string") {
        holder[key] = at(value, 0, 1);
        handled.add(join(path, key));
      } else if (Array.isArray(value)) {
        holder[key] = value.map((kind, index) => at(kind, index, value.length));
        value.forEach((_, index) => handled.add(join(join(path, key), String(index))));
      }
    }
  };

  for (const item of benchOf(technique)) {
    item.definitionId = newKind(item.id);
    handled.add(`initialState/equipment/#${item.id}/definitionId`);
  }
  // An item that starts held (the flask under the funnel) is held in the same way by its new kind.
  for (const start of startingZones(part)) {
    if (change[start.itemId] === undefined && (start.ownerId === undefined || change[start.ownerId] === undefined)) continue;
    const ownerKind = start.ownerId ? newKind(start.ownerId) : start.zone.ownerDefinitionId;
    const next = matchingZone(start.zone, ownerKind, newKind(start.itemId));
    if (!next) throw new Error(`${part.id}: a ${ownerKind} has no attachment point that holds a ${newKind(start.itemId)} as "${start.zone.id}" does (bench item "${start.itemId}").`);
    benchItem(technique, start.itemId, part.id).snapZoneId = next.id;
  }
  const kindsFor = (kind: string, items: string[]) => {
    const ofKind = items.filter((id) => kindOf.get(id) === kind);
    return ofKind.length ? ofKind.map(newKind) : [kind];
  };
  technique.requiredEquipment = [...new Set(part.requiredEquipment.flatMap((kind) => kindsFor(kind, [...kindOf.keys()])))];
  part.requiredEquipment.forEach((_, index) => handled.add(`requiredEquipment/${index}`));
  (technique.composition?.equipmentRoles ?? []).forEach((role, roleIndex) => {
    const original = part.composition!.equipmentRoles[roleIndex];
    if (!original.allowedDefinitionIds) return;
    role.allowedDefinitionIds = [...new Set(original.allowedDefinitionIds.flatMap((kind) => kindsFor(kind, original.sourceInstanceIds ?? [])))];
    original.allowedDefinitionIds.forEach((_, index) => handled.add(`composition/equipmentRoles/${roleIndex}/allowedDefinitionIds/${index}`));
  });

  technique.actions.forEach((action, actionIndex) => {
    const source = part.actions[actionIndex];
    const base = `actions/#${source.id}`;
    const named = namedItems(source, new Set(kindOf.keys()));
    const scope = actionScope(source, kindOf, roleItems);
    const parameters = parametersOf(action);
    rewriteDefinitions(parameters, `${base}/parameters`, named, scope);
    const interaction = interactionOf(action);
    if (interaction) rewriteDefinitions(interaction, `${base}/interaction`, named, scope);

    for (const [key, value] of Object.entries(parameters)) {
      const zone = ZONE_KEY.test(key) && typeof value === "string" ? interactionZoneById.get(value) : undefined;
      if (!zone) continue;
      handled.add(`${base}/parameters/${key}`);
      const owners = scope.filter((id) => kindOf.get(id) === zone.ownerDefinitionId);
      const children = scope.filter((id) => !owners.includes(id) && zone.accepts.includes(kindOf.get(id) ?? ""));
      if (![...owners, ...children].some((id) => change[id] !== undefined)) continue;
      const ownerKind = one(owners.map(newKind), `the holder at ${base}/parameters/${key}`) ?? zone.ownerDefinitionId;
      const childKind = one(children.map(newKind), `what is held at ${base}/parameters/${key}`);
      const next = matchingZone(zone, ownerKind, childKind);
      if (!next) throw new Error(`${part.id}: a ${ownerKind} has no attachment point that takes ${childKind ?? "it"} as "${zone.id}" does (${base}).`);
      parameters[key] = next.id;
    }

    const bindings = roleBindingsOf(action);
    for (const [roleId, kind] of Object.entries(bindings)) {
      const ofKind = (roleItems.get(roleId) ?? []).filter((id) => kindOf.get(id) === kind);
      const inAction = ofKind.filter((id) => scope.includes(id) && [...named.values()].flat().includes(id));
      const chosen = inAction.length ? inAction : ofKind;
      bindings[roleId] = chosen.length ? one(chosen.map(newKind), `${base} role "${roleId}"`)! : traced(kind, scope, `${base} role "${roleId}"`);
      handled.add(`${base}/equipmentRoleBindings/${roleId}`);
    }
  });

  // Anything else that names a changed kind is a place this design does not know how to rewrite.
  eachString(part, "", (path, text) => {
    if (changedKinds.has(text) && !handled.has(path)) throw new Error(`${part.id}: "${text}" at ${path} names equipment this design cannot rewrite by item.`);
  });
};

// ---------------------------------------------------------------------------------------------------------------
// Dropping the steps and slots a preset leaves out (what `twinOf` did, 2026-10-10).

/** The same slot-id pattern the compiler and the runtime use (`src/data/techniqueConfiguration.ts`). */
const CONFIG_REFERENCE = /\{\{config\.([A-Za-z0-9_-]+)\}\}/g;

/** Every `{{config.*}}` reference in a value, with the JSON path it is at. */
const configReferences = (value: unknown, path = ""): Array<{ slotId: string; path: string }> => {
  if (typeof value === "string") return [...value.matchAll(CONFIG_REFERENCE)].map((match) => ({ slotId: match[1], path }));
  if (Array.isArray(value)) return value.flatMap((entry, index) => configReferences(entry, `${path}[${index}]`));
  if (isObj(value)) return Object.entries(value).flatMap(([key, entry]) => configReferences(entry, `${path}.${key}`));
  return [];
};

/** Whether the steps run one after another, each to the next and nowhere else: every part before the titration pack. */
const isChain = (process: TechniqueDefinition["process"]): boolean =>
  process.startNodeId === process.nodes[0]?.id
  && process.edges.length === process.nodes.length - 1
  && process.edges.every((edge, i) => edge.from === process.nodes[i].id && edge.to === process.nodes[i + 1].id);

/**
 * The process without the dropped nodes, for a part whose steps branch (S19, the titration pack, 2026-11-23: a
 * titration's decision goes back for more titrant or to a fresh trial, and a tip check back to purge again). A way
 * into a dropped node goes on to where the node led, keeping its own label and condition, and the ways out of it go.
 * A node that leads on more than one way cannot be dropped. Returns the start.
 */
const rerouted = (technique: TechniqueDefinition, name: string, droppedNodeIds: ReadonlySet<string>): string => {
  const process = technique.process;
  let edges = process.edges.map((edge) => ({ ...edge }));
  let start = process.startNodeId;
  for (const node of process.nodes) {
    if (!droppedNodeIds.has(node.id)) continue;
    const onward = edges.filter((edge) => edge.from === node.id && edge.to !== node.id);
    if (onward.length > 1) throw new Error(`${name}: the step "${node.actionId}" leads on more than one way, so it cannot be dropped.`);
    const to = onward[0]?.to;
    if (start === node.id) {
      if (to === undefined) throw new Error(`${name}: the part's first step "${node.actionId}" leads nowhere, so it cannot be dropped.`);
      start = to;
    }
    edges = edges.filter((edge) => edge.from !== node.id)
      .flatMap((edge) => (edge.to !== node.id ? [edge] : to === undefined || to === edge.from ? [] : [{ ...edge, to }]));
  }
  const seen = new Set<string>();
  process.edges = edges.filter((edge) => {
    const key = `${edge.from}\u0000${edge.to}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  process.nodes = process.nodes.filter((node) => !droppedNodeIds.has(node.id));
  process.startNodeId = start;
  return start;
};

/**
 * A kept step's names for dropped nodes (`continueNodeId`, `trialNodeIds`, any `...NodeId(s)`): a list forgets
 * them; a single name refuses the drop, as the step could not do what it says.
 */
const forgetDroppedNodes = (technique: TechniqueDefinition, name: string, droppedNodeIds: ReadonlySet<string>): void => {
  if (!droppedNodeIds.size) return;
  for (const action of technique.actions) {
    const parameters = parametersOf(action);
    for (const [key, value] of Object.entries(parameters)) {
      if (!/NodeIds?$/.test(key) && key !== "nodeId") continue;
      if (typeof value === "string" && droppedNodeIds.has(value)) {
        throw new Error(`${name}: the step "${action.id}" goes to "${value}" (${key}), which is dropped.`);
      }
      if (Array.isArray(value) && value.some((entry) => droppedNodeIds.has(entry))) {
        parameters[key] = value.filter((entry) => !droppedNodeIds.has(entry));
      }
    }
  }
};

/**
 * Leaves out the steps that stand in for a part played before (action ids) and the slots that only fill the
 * practice bench, joins up the steps again, and empties bench contents that name a dropped slot. Steps that run one
 * after another are chained again in order, as before the titration pack; a part whose steps branch keeps its
 * branches (`rerouted`). Throws when a dropped slot is used anywhere else, a reference is undeclared, or a kept
 * slot is unused.
 */
const dropFrom = (technique: TechniqueDefinition, name: string, dropSteps: string[], dropSlots: string[]): void => {
  const composition = technique.composition!;
  const dropped = new Set(dropSteps);
  for (const actionId of dropped) {
    if (!technique.actions.some((entry) => entry.id === actionId)) throw new Error(`${name}: no step "${actionId}" to drop.`);
  }
  if (technique.successCriteria.some((criterion) => dropped.has((criterion as { actionId?: string }).actionId ?? ""))) {
    throw new Error(`${name}: a dropped step is the success step.`);
  }
  technique.actions = technique.actions.filter((entry) => !dropped.has(entry.id));
  const droppedNodeIds = new Set(technique.process.nodes.filter((entry) => dropped.has(entry.actionId ?? "")).map((entry) => entry.id));
  if (isChain(technique.process)) {
    const nodes = technique.process.nodes.filter((entry) => !droppedNodeIds.has(entry.id));
    technique.process.nodes = nodes;
    technique.process.startNodeId = nodes[0].id;
    technique.process.edges = nodes.slice(1).map((next, i) => ({ from: nodes[i].id, to: next.id, label: "Next", condition: { type: "validationPassed" } }));
    composition.ports = composition.ports.map((port) => ({ ...port, nodeId: port.kind === "entry" ? nodes[0].id : nodes.at(-1)!.id }));
  } else {
    const start = rerouted(technique, name, droppedNodeIds);
    composition.ports = composition.ports.map((port) => {
      if (port.kind === "entry") return { ...port, nodeId: start };
      if (droppedNodeIds.has(port.nodeId)) throw new Error(`${name}: the part's exit step is dropped.`);
      return port;
    });
  }
  forgetDroppedNodes(technique, name, droppedNodeIds);
  composition.evidenceOutputs = composition.evidenceOutputs.filter((output) => !dropped.has(output.actionId ?? ""));
  const outputIds = new Set(composition.evidenceOutputs.map((output) => output.id));
  composition.completion.requiredEvidenceOutputIds = composition.completion.requiredEvidenceOutputIds.filter((outputId) => outputIds.has(outputId));
  const legacy = (composition as unknown as { legacyActionEffects?: Array<{ actionId: string }> });
  if (legacy.legacyActionEffects) legacy.legacyActionEffects = legacy.legacyActionEffects.filter((entry) => !dropped.has(entry.actionId));

  const droppedSlots = new Set(dropSlots);
  for (const slotId of droppedSlots) {
    if (!composition.configurationSlots.some((slot) => slot.id === slotId)) throw new Error(`${name}: no slot "${slotId}" to drop.`);
  }
  composition.configurationSlots = composition.configurationSlots.filter((slot) => !droppedSlots.has(slot.id));
  technique.initialState.equipment = technique.initialState.equipment.map((entry) =>
    (configReferences(entry.contents).some((reference) => droppedSlots.has(reference.slotId)) ? { ...entry, contents: emptyContents() } : entry));
  const declared = new Set(composition.configurationSlots.map((slot) => slot.id));
  const references = configReferences(technique);
  for (const reference of references) {
    if (droppedSlots.has(reference.slotId)) throw new Error(`${name}: dropped slot "${reference.slotId}" is still used at ${reference.path}.`);
    if (!declared.has(reference.slotId)) throw new Error(`${name}: "{{config.${reference.slotId}}}" at ${reference.path} has no slot.`);
  }
  for (const slot of composition.configurationSlots) {
    if (!references.some((reference) => reference.slotId === slot.id)) throw new Error(`${name}: slot "${slot.id}" is kept but nothing uses it.`);
  }
};

// ---------------------------------------------------------------------------------------------------------------
// A teacher's formula (stage S06).

/** The need a value names through its slot (`{{config.precipitateMassCalculationId}}`), if it names one. */
const needNamedBy = (sheet: PartSheet, value: unknown): PartNeed | undefined => {
  const slot = typeof value === "string" ? /^\{\{config\.([A-Za-z0-9_-]+)\}\}$/.exec(value)?.[1] : undefined;
  return slot === undefined ? undefined : sheet.needs.find((need) => need.slot === slot);
};

/**
 * Writes a teacher's formula into the step the sheet's formula input names: the step takes the `formula` template
 * and the formula's unit, and each input reads its need through the need's slot, so an experiment connects it as it
 * connects the need. The step keeps its result's name, its tolerance and its other parameters; the ones that named
 * needs for the old template go, because the formula's inputs name them now. Every need the step read must still be
 * read, or a preset that drops the need's stand-in would keep a slot nothing uses. An optional need the formula does
 * not read (S24-parts-1) is returned to be dropped, its slot and its stand-in with it.
 */
const applyFormula = (technique: TechniqueDefinition, sheet: PartSheet, formula: FormulaChoice): { dropSteps: string[]; dropSlots: string[] } => {
  const where = sheet.id;
  const step = technique.actions.find((action) => action.id === sheet.formula!.actionId)!;
  const unread = new Set<PartNeed>();
  const kept = Object.fromEntries(Object.entries(parametersOf(step)).filter(([key, value]) => {
    const need = needNamedBy(sheet, value);
    if (need) unread.add(need);
    return !need && key !== "template" && key !== "unit";
  }));
  const inputs: ActionFormulaContract["inputs"] = {};
  for (const [name, input] of Object.entries(formula.inputs)) {
    const need = sheet.needs.find((entry) => entry.slot === input.need);
    if (!need) throw new Error(`${where}: the formula's "${name}" reads "${input.need}", which is not one of the values the part needs.`);
    const source = `{{config.${need.slot}}}`;
    inputs[name] = {
      ...(need.kind === "measurement" ? { sourceMeasurementId: source } : { sourceCalculationId: source }),
      ...(input.label !== undefined ? { label: input.label } : {}),
    };
    unread.delete(need);
  }
  // An optional need the formula leaves unread goes, with its stand-in (S24-parts-1): nothing connects to it.
  const read = new Set(Object.values(formula.inputs).map((input) => input.need));
  const dropped = sheet.needs.filter((need) => need.optional && !read.has(need.slot));
  const missing = [...unread].filter((need) => !need.optional);
  if (missing.length) {
    throw new Error(`${where}: the formula does not read ${missing.map((need) => need.label).join(" or ")}, which the step read; a formula here reads every one.`);
  }
  step.parameters = { ...kept, template: "formula", unit: formula.unit } as ActionDefinition["parameters"];
  step.formula = {
    tree: structuredClone(formula.tree),
    inputs,
    ...(formula.constants !== undefined ? { constants: structuredClone(formula.constants) } : {}),
    ...(formula.decimalPlaces !== undefined ? { decimalPlaces: formula.decimalPlaces } : {}),
  };
  const present = new Set(technique.actions.map((action) => action.id));
  const dropSteps = new Set(dropped.flatMap((need) => (need.standIn !== undefined && present.has(need.standIn) ? [need.standIn] : [])));
  // A setting only a dropped stand-in reads (the value it notes when the part is played alone) goes with it.
  const rest = configReferences({
    ...technique,
    actions: technique.actions.filter((action) => !dropSteps.has(action.id)),
    process: { ...technique.process, nodes: technique.process.nodes.filter((entry) => !dropSteps.has(entry.actionId ?? "")) },
  });
  const onlyThere = configReferences([...technique.actions.filter((action) => dropSteps.has(action.id)),
    ...technique.process.nodes.filter((entry) => dropSteps.has(entry.actionId ?? ""))])
    .map((reference) => reference.slotId)
    .filter((slotId) => !rest.some((reference) => reference.slotId === slotId));
  return { dropSteps: [...dropSteps], dropSlots: [...new Set([...dropped.map((need) => need.slot), ...onlyThere])] };
};

// ---------------------------------------------------------------------------------------------------------------
// Choices, ids and the public functions.

const sortKeys = (value: unknown): unknown =>
  Array.isArray(value) ? value.map(sortKeys)
    : isObj(value) ? Object.fromEntries(Object.keys(value).sort().map((key) => [key, sortKeys(value[key])])) : value;
const canonical = (value: unknown): string => JSON.stringify(sortKeys(value));

/** Eight hex digits from a fixed hash (FNV-1a) of the choices, the same in the build and in the browser. */
const choicesHash = (choices: PartChoices): string => {
  let hash = 0x811c9dc5;
  for (const char of canonical(choices)) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
};

/** A sheet for a part that has none yet: nothing may vary, and presets may only drop steps and slots. */
const bareSheet = (part: TechniqueDefinition): PartSheet => ({
  schemaVersion: 1, id: part.id, techniqueId: part.id, description: "", family: "", jobs: [], words: [], materials: [], capacity: [], values: {},
  settings: [], needs: [], results: [], handsOn: {}, presets: [], templates: {},
});

/** The choices without those that change nothing, keys sorted, so equal choices give equal ids. Throws on an unknown name. */
const normalise = (part: TechniqueDefinition, sheet: PartSheet, choices: PartChoices): PartChoices => {
  const where = `${sheet.id}`;
  const keep = <T>(entries: Record<string, T> | undefined, changes: (id: string, value: T) => boolean) =>
    Object.fromEntries(Object.entries(entries ?? {}).filter(([id, value]) => changes(id, value)).sort(([a], [b]) => a.localeCompare(b)));
  if (choices.receivesStoppered && !sheet.handsOn.unstopper) throw new Error(`${where}: the part has no step that takes a stopper out of what it receives.`);
  // A part that receives its item stoppered has the stopper among its items too (C20).
  const stopper = choices.receivesStoppered ? sheet.handsOn.unstopper!.stopper : undefined;
  const itemOf = (id: string): EquipmentInstance => (id === stopper?.id ? stopper : benchItem(part, id, where));
  const items = keep(choices.items, (id, kind) => itemOf(id).definitionId !== kind);
  const labels = keep(choices.labels, (id, label) => itemOf(id).label !== label);
  const words = keep(choices.words, (id, text) => {
    const word = sheet.words.find((candidate) => candidate.id === id);
    if (!word) throw new Error(`${where}: there is no wording input "${id}".`);
    return word.defaultValue !== text;
  });
  const materials = keep(choices.materials, (id, value) => {
    const input = sheet.materials.find((candidate) => candidate.id === id);
    if (!input) throw new Error(`${where}: there is no material input "${id}".`);
    const merged = input.type === "product" ? value : { ...input.defaultValue, ...value };
    return canonical(merged) !== canonical(input.defaultValue);
  });
  if (choices.formula !== undefined && !sheet.formula) throw new Error(`${where}: the part takes no formula.`);
  const list = (values: string[] | undefined) => [...new Set(values ?? [])].sort();
  const dropSteps = list(choices.dropSteps);
  const dropSlots = list(choices.dropSlots);
  return {
    ...(Object.keys(items).length ? { items } : {}),
    ...(Object.keys(labels).length ? { labels } : {}),
    ...(Object.keys(words).length ? { words } : {}),
    ...(Object.keys(materials).length ? { materials } : {}),
    ...(choices.formula !== undefined ? { formula: choices.formula } : {}),
    ...(choices.receivesStoppered ? { receivesStoppered: true } : {}),
    ...(dropSteps.length ? { dropSteps } : {}),
    ...(dropSlots.length ? { dropSlots } : {}),
  };
};

const checkMaterial = (sheet: PartSheet, id: string, value: MaterialChoice): void => {
  const input = sheet.materials.find((candidate) => candidate.id === id)!;
  if (input.type === "product") {
    const product = value as Partial<ProductMaterial>;
    if (typeof product.substance !== "string" || !product.substance.trim() || typeof product.soluteId !== "string" || !product.soluteId.trim()) {
      throw new Error(`${sheet.id}: the material "${id}" needs a substance and a substance id.`);
    }
    return;
  }
  const contents = value as Partial<ContentsMaterial>;
  if (contents.label !== undefined && (typeof contents.label !== "string" || !contents.label.trim())) throw new Error(`${sheet.id}: the material "${id}" needs a name.`);
  if (contents.kind !== undefined && !input.accepts.includes(contents.kind)) {
    throw new Error(`${sheet.id}: the material "${id}" can be ${input.accepts.join(" or ")}, not ${contents.kind}.`);
  }
};

/**
 * Puts the part's unstopper step first (C20, decided 2026-11-22): the stopper, seated in the item the part receives,
 * goes on the bench just after that item; the step and its node go first; its bindings join the part's roles with
 * the items the step names. The received item must already be the kind the step takes a stopper out of. Returns the
 * templates with the step's own, so its placeholders are filled with the rest. The step leads to the part's old first
 * step, so the steps are still a chain when they were one, and a part whose steps branch keeps its way in.
 */
const withUnstopper = (technique: TechniqueDefinition, sheet: PartSheet, templates: Record<string, string>): Record<string, string> => {
  const { receives, unstopper } = sheet.handsOn;
  if (!receives || !unstopper) throw new Error(`${sheet.id}: the part has no step that takes a stopper out of what it receives.`);
  const fragment = structuredClone(unstopper);
  const received = benchItem(technique, receives, sheet.id);
  const kind = parametersOf(fragment.action).attachmentParentDefinitionId;
  if (received.definitionId !== kind) {
    const name = (id: unknown) => equipmentById.get(String(id))?.label ?? String(id);
    throw new Error(`${sheet.id}: only a ${name(kind)} can arrive stoppered as "${receives}", and here it is a ${name(received.definitionId)}.`);
  }
  const bench = benchOf(technique);
  bench.splice(bench.indexOf(received) + 1, 0, fragment.stopper);
  technique.actions.unshift(fragment.action);
  technique.process.edges.unshift({ from: fragment.node.id, to: technique.process.startNodeId, label: "Next", condition: { type: "validationPassed" } });
  technique.process.nodes.unshift(fragment.node);
  technique.process.startNodeId = fragment.node.id;
  if (!technique.requiredEquipment.includes(fragment.stopper.definitionId)) technique.requiredEquipment.push(fragment.stopper.definitionId);
  const composition = technique.composition;
  if (!composition) throw new Error(`${sheet.id}: the part has no composition for the unstopper step's roles.`);
  const named = new Set(Object.values(parametersOf(fragment.action)).filter((value): value is string => typeof value === "string"));
  for (const [roleId, roleKind] of Object.entries(roleBindingsOf(fragment.action))) {
    const ids = bench.filter((item) => item.definitionId === roleKind && named.has(item.id)).map((item) => item.id);
    let role = composition.equipmentRoles.find((entry) => entry.roleId === roleId);
    if (!role) {
      role = { roleId, required: true, allowedDefinitionIds: [], sourceInstanceIds: [] };
      composition.equipmentRoles.push(role);
    }
    if (role.allowedDefinitionIds && !role.allowedDefinitionIds.includes(roleKind)) role.allowedDefinitionIds.push(roleKind);
    role.sourceInstanceIds = [...new Set([...(role.sourceInstanceIds ?? []), ...ids])];
  }
  const own = { initialState: { equipment: [fragment.stopper] }, actions: [fragment.action], process: { nodes: [fragment.node] } };
  return { ...templates, ...templatesOf(own as unknown as TechniqueDefinition) };
};

/** The part's default technique with normalised choices applied. The id is the part's; callers name the result. */
const apply = (part: TechniqueDefinition, sheet: PartSheet, choices: PartChoices): TechniqueDefinition => {
  if (sheet.techniqueId !== part.id) throw new Error(`The sheet "${sheet.id}" describes "${sheet.techniqueId}", not "${part.id}".`);
  for (const [id, value] of Object.entries(choices.materials ?? {})) checkMaterial(sheet, id, value);
  for (const [itemId, kind] of Object.entries(choices.items ?? {})) {
    if (!sheet.jobs.some((job) => job.itemId === itemId)) throw new Error(`${sheet.id}: "${itemId}" is not one of the part's jobs, so its kind cannot change.`);
    const allowed = jobKinds(part, sheet, itemId, choices.materials);
    if (!allowed.includes(kind)) {
      const excluded = sheet.jobs.find((job) => job.itemId === itemId)?.excludes?.find((entry) => entry.kind === kind)?.reason
        ?? printedRefusal(kind, jobLiquid(part, sheet, itemId, choices.materials));
      throw new Error(`${sheet.id}: a ${kind} cannot do the job of "${itemId}" here${excluded ? ` (${excluded})` : ""}; it can be ${allowed.join(", ")}.`);
    }
  }
  // A job keeping the part's own kind holds the teacher's liquid too: a bottle with another liquid's name on it is false.
  for (const job of sheet.jobs) {
    if (choices.items?.[job.itemId] !== undefined) continue;
    const kind = benchItem(part, job.itemId, sheet.id).definitionId;
    const refusal = printedRefusal(kind, jobLiquid(part, sheet, job.itemId, choices.materials));
    if (refusal) throw new Error(`${sheet.id}: the ${kind} doing the job of "${job.itemId}" cannot stay (${refusal}); choose another kind for it.`);
  }

  // A kind only an alternative allows changes the part first: its role, the step that uses the item, and the templates.
  let base = part;
  let templates = sheet.templates;
  for (const [itemId, kind] of Object.entries(choices.items ?? {})) {
    const alternative = alternativeFor(part, sheet, sheet.jobs.find((job) => job.itemId === itemId)!, kind);
    if (!alternative) continue;
    base = withAlternative(base, sheet.id, itemId, alternative);
    templates = alternativeTemplates(templates, alternative);
  }
  const technique = structuredClone(base);
  if (choices.items) rewriteKinds(technique, base, choices.items);
  if (choices.receivesStoppered) templates = withUnstopper(technique, sheet, templates);
  for (const [itemId, label] of Object.entries(choices.labels ?? {})) benchItem(technique, itemId, sheet.id).label = label;
  applyTemplates(technique, templates === sheet.templates ? sheet : { ...sheet, templates }, choices);
  for (const input of sheet.materials) {
    const value = materialValue(sheet, choices, input.id);
    if (input.type === "contents" && !isProduct(value)) {
      for (const itemId of input.items) {
        const contents = benchItem(technique, itemId, sheet.id).contents as unknown as Obj;
        contents.label = value.label;
        if (value.kind !== undefined) contents.kind = value.kind;
        if (value.visualState !== undefined) contents.visualState = value.visualState;
        if (value.solutes !== undefined) contents.solutes = structuredClone(value.solutes);
      }
    } else if (input.type === "product" && isProduct(value) && choices.materials?.[input.id] !== undefined) {
      for (const actionId of input.actions) {
        const action = technique.actions.find((candidate) => candidate.id === actionId);
        if (!action) throw new Error(`${sheet.id}: the material "${input.id}" names a step "${actionId}" the part does not have.`);
        Object.assign(parametersOf(action), { precipitateSubstance: value.substance, precipitateSoluteId: value.soluteId });
      }
    }
  }
  const unread = choices.formula ? applyFormula(technique, sheet, choices.formula) : { dropSteps: [], dropSlots: [] };
  const dropSteps = [...new Set([...(choices.dropSteps ?? []), ...unread.dropSteps])];
  dropFrom(technique, sheet.id, dropSteps, [...(choices.dropSlots ?? []), ...unread.dropSlots]);
  eachString(technique, "", (path, text) => {
    if (hasPlaceholder(text)) throw new Error(`${sheet.id}: "${text}" at ${path} still holds a placeholder.`);
  });
  return technique;
};

/**
 * The part specialised to the choices (stage S04). `part` is the part's default technique, the one the sheet
 * describes. With no choices that change anything the result is the part itself, with its own id; otherwise its
 * id is the part's plus `_` and a hash of the choices.
 */
export const specialise = (part: TechniqueDefinition, sheet: PartSheet | undefined, choices: PartChoices = {}): TechniqueDefinition => {
  const own = sheet ?? bareSheet(part);
  const normal = normalise(part, own, choices);
  const technique = apply(part, own, normal);
  technique.id = Object.keys(normal).length ? `${part.id}_${choicesHash(normal)}` : part.id;
  return technique;
};

/**
 * A preset of the part, with any further choices over the preset's own. With none, it keeps the preset's id
 * (`transfer-3d`); otherwise the preset's id plus `_` and a hash. A composable preset is a twin experiments compose.
 */
export const presetOf = (part: TechniqueDefinition, sheet: PartSheet | undefined, preset: PartPreset, extra: PartChoices = {}): TechniqueDefinition => {
  const own = sheet ?? bareSheet(part);
  const merged: PartChoices = {
    items: { ...preset.choices.items, ...extra.items },
    labels: { ...preset.choices.labels, ...extra.labels },
    words: { ...preset.choices.words, ...extra.words },
    materials: { ...preset.choices.materials, ...extra.materials },
    formula: extra.formula ?? preset.choices.formula,
    receivesStoppered: extra.receivesStoppered ?? preset.choices.receivesStoppered,
    dropSteps: [...(preset.choices.dropSteps ?? []), ...(extra.dropSteps ?? [])],
    dropSlots: [...(preset.choices.dropSlots ?? []), ...(extra.dropSlots ?? [])],
  };
  const normal = normalise(part, own, merged);
  const technique = apply(part, own, normal);
  technique.id = canonical(normal) === canonical(normalise(part, own, preset.choices)) ? preset.id : `${preset.id}_${choicesHash(normal)}`;
  return preset.composable ? asComposable(technique) : technique;
};

/**
 * Marks a technique as one experiments compose (a twin): its `practice-3d` tag becomes `twin-3d` and its catalogue
 * disposition `composable`. Changes `technique` in place and returns it. A part whose default is itself a twin
 * (Measure Liquid Volume, which has no practice version) is written through this too.
 */
export const asComposable = (technique: TechniqueDefinition): TechniqueDefinition => {
  technique.metadata.tags = technique.metadata.tags.map((tag) => (tag === "practice-3d" ? "twin-3d" : tag));
  technique.composition!.catalogDisposition = "composable";
  return technique;
};

/** A preset the sheet names, with any further choices. */
export const applyPreset = (part: TechniqueDefinition, sheet: PartSheet, presetId: string, extra: PartChoices = {}): TechniqueDefinition => {
  const preset = sheet.presets.find((candidate) => candidate.id === presetId);
  if (!preset) throw new Error(`${sheet.id}: there is no preset "${presetId}".`);
  return presetOf(part, sheet, preset, extra);
};

// ---------------------------------------------------------------------------------------------------------------
// The sheet's declarations, held to what the part's steps do (stage S05).

/** The names a step records under, by the record the reducer writes: a measurement, a calculation, a notebook tag. */
const recordsOf = (action: ActionDefinition): Record<PartRecordKind, string[]> => {
  const parameters = parametersOf(action);
  const mass = (action as unknown as { mass?: { outputMeasurementId?: unknown } }).mass;
  const names = (...values: unknown[]) => values.filter((value): value is string => typeof value === "string" && value !== "");
  return {
    measurement: names(parameters.measurementId, parameters.outputMeasurementId, mass?.outputMeasurementId),
    calculation: names(parameters.calculationId),
    notebook: names(parameters.tag),
  };
};

/** The value a slot starts with: the sheet's, else the technique's own. */
const startingValue = (sheet: PartSheet, slot: TechniqueConfigurationSlot): TechniqueConfigurationValue | undefined =>
  sheet.values[slot.id] ?? slot.defaultValue;

/**
 * Throws when the sheet's family, settings, needs, results or hand-on marks disagree with the part: every slot is a
 * setting or a need and starts with a value inside its limits; each result is recorded by its step under its name,
 * as the record and in the unit declared; each need's stand-in records the slot's name; hand-on marks are jobs.
 */
const checkDeclarations = (part: TechniqueDefinition, sheet: PartSheet): void => {
  const where = sheet.id;
  if (!sheet.description.trim()) throw new Error(`${where}: the sheet has no description for teachers.`);
  if (!atomFamilies.includes(sheet.family)) throw new Error(`${where}: "${sheet.family}" is not one of the atom registry's families.`);
  const slots = new Map((part.composition?.configurationSlots ?? []).map((slot) => [slot.id, slot]));
  const declared = [...sheet.settings.map((entry) => entry.slot), ...sheet.needs.map((entry) => entry.slot)];
  for (const slotId of declared) {
    if (!slots.has(slotId)) throw new Error(`${where}: there is no configuration slot "${slotId}".`);
    if (declared.filter((other) => other === slotId).length > 1) throw new Error(`${where}: the slot "${slotId}" is declared twice.`);
  }
  for (const slot of slots.values()) {
    if (!declared.includes(slot.id)) throw new Error(`${where}: the slot "${slot.id}" is neither a setting nor a need.`);
    if (startingValue(sheet, slot) === undefined) throw new Error(`${where}: the slot "${slot.id}" has no default in the sheet or the technique.`);
  }
  for (const setting of sheet.settings) {
    if (setting.min === undefined && setting.max === undefined) continue;
    const value = startingValue(sheet, slots.get(setting.slot)!);
    if (typeof value !== "number" || (setting.min !== undefined && value < setting.min) || (setting.max !== undefined && value > setting.max)) {
      throw new Error(`${where}: the setting "${setting.slot}" starts at ${JSON.stringify(value)}, outside ${setting.min ?? ""} to ${setting.max ?? ""}.`);
    }
  }
  const step = (actionId: string, what: string): ActionDefinition => {
    const action = part.actions.find((entry) => entry.id === actionId);
    if (!action) throw new Error(`${where}: ${what} names a step "${actionId}" the part does not have.`);
    return action;
  };
  const unitOf = (action: ActionDefinition): unknown => parametersOf(action).unit;
  for (const result of sheet.results) {
    const action = step(result.actionId, `the result "${result.name}"`);
    if (!recordsOf(action)[result.kind].includes(result.name)) throw new Error(`${where}: "${result.actionId}" does not record "${result.name}" as a ${result.kind}.`);
    if (!part.composition?.evidenceOutputs.some((output) => output.referenceId === result.name && output.actionId === result.actionId)) {
      throw new Error(`${where}: no evidence output of "${result.actionId}" refers to "${result.name}".`);
    }
    if (result.kind === "notebook" ? result.unit !== undefined : !result.unit) throw new Error(`${where}: the result "${result.name}" has the wrong unit for a ${result.kind}.`);
    if (unitOf(action) !== undefined && unitOf(action) !== result.unit) throw new Error(`${where}: "${result.actionId}" records "${result.name}" in ${String(unitOf(action))}, not ${result.unit}.`);
  }
  for (const need of sheet.needs) {
    const slot = slots.get(need.slot)!;
    if (slot.valueType !== "string") throw new Error(`${where}: the need "${need.slot}" holds a name, so its slot must be a string.`);
    if (!need.standIn) continue;
    const action = step(need.standIn, `the need "${need.slot}"`);
    if (!recordsOf(action)[need.kind].includes(`{{config.${need.slot}}}`)) throw new Error(`${where}: the stand-in "${need.standIn}" does not record the ${need.kind} "${need.slot}" names.`);
    if (need.unit !== undefined && unitOf(action) !== undefined && unitOf(action) !== need.unit) throw new Error(`${where}: the stand-in "${need.standIn}" records in ${String(unitOf(action))}, not ${need.unit}.`);
  }
  if (sheet.needs.some((need) => need.optional) && !sheet.formula) throw new Error(`${where}: only a part with a formula input may have an optional need.`);
  for (const itemId of [sheet.handsOn.receives, sheet.handsOn.passes, sheet.handsOn.passesStoppered]) {
    if (itemId !== undefined && !sheet.jobs.some((job) => job.itemId === itemId)) throw new Error(`${where}: the hand-on mark "${itemId}" is not a job.`);
  }
  if (sheet.handsOn.passesStoppered !== undefined && sheet.handsOn.passes === undefined) {
    throw new Error(`${where}: the part hands an item on stoppered but does not say which item it hands on.`);
  }
  if (sheet.formula) {
    const { actionId, label, tolerance } = sheet.formula;
    const action = step(actionId, "the formula input");
    if (!label.trim()) throw new Error(`${where}: the formula input has no label for teachers.`);
    if (action.verb !== "calculate" || part.process.nodes.at(-1)?.actionId !== actionId) {
      throw new Error(`${where}: a formula replaces the part's last step, a calculation; "${actionId}" is not that step.`);
    }
    if (!sheet.settings.some((setting) => setting.slot === tolerance) || parametersOf(action).tolerance !== `{{config.${tolerance}}}`) {
      throw new Error(`${where}: the formula's tolerance "${tolerance}" is not the setting "${actionId}" reads its tolerance from.`);
    }
  }
  if (sheet.workedOut) {
    // A worked-out mass (S17): two number settings, and a product material whose default the chemistry table can form.
    const { slot, label, product, reagentVolume } = sheet.workedOut;
    if (!label.trim()) throw new Error(`${where}: the worked-out setting has no words for teachers.`);
    for (const slotId of [slot, reagentVolume]) {
      if (!sheet.settings.some((setting) => setting.slot === slotId) || slots.get(slotId)?.valueType !== "number") {
        throw new Error(`${where}: the worked-out setting names "${slotId}", which is not a number setting.`);
      }
    }
    const material = sheet.materials.find((entry) => entry.id === product);
    if (material?.type !== "product") throw new Error(`${where}: the worked-out setting's product "${product}" is not a product material.`);
    if (!reactionForming(material.defaultValue.soluteId)) {
      throw new Error(`${where}: the chemistry table has no reaction forming "${material.defaultValue.soluteId}".`);
    }
  }
};

/**
 * What a part module hands the build: its technique written with placeholders and its sheet without templates.
 * Returns the default technique (every placeholder filled with the sheet's defaults) and the full sheet.
 */
export const partFrom = (template: TechniqueDefinition, sheet: Omit<PartSheet, "templates">): { part: TechniqueDefinition; sheet: PartSheet } => {
  const full: PartSheet = { ...sheet, templates: templatesOf(template) };
  for (const job of full.jobs) benchItem(template, job.itemId, full.id);
  for (const preset of full.presets) {
    if (preset.id === template.id) throw new Error(`${full.id}: the preset "${preset.id}" has the part's own id.`);
  }
  const part = apply(template, full, {});
  for (const job of full.jobs) {
    const own = benchItem(part, job.itemId, full.id).definitionId;
    for (const entry of job.excludes ?? []) {
      // An exclusion of a kind the registries already refuse, or of the item's own kind, is a mistake in the sheet.
      if (entry.kind === own || !allowedKinds(part, job.itemId).includes(entry.kind)) {
        throw new Error(`${full.id}: "${job.itemId}" excludes ${entry.kind}, which is its own kind or not allowed anyway.`);
      }
    }
    for (const alternative of job.alternatives ?? []) checkAlternative(part, full, job, alternative);
  }
  checkDeclarations(part, full);
  checkUnstopper(part, full);
  return { part, sheet: full };
};

/**
 * Throws unless the part's unstopper step (C20) takes its own stopper out of the item the part receives, has ids of
 * its own, and makes a part: the part specialised with the received item of the step's kind, stoppered.
 */
const checkUnstopper = (part: TechniqueDefinition, sheet: PartSheet): void => {
  const { receives, unstopper } = sheet.handsOn;
  if (!unstopper) return;
  const where = sheet.id;
  if (!receives) throw new Error(`${where}: the unstopper step takes a stopper out of what the part receives, and the part receives nothing.`);
  if (!unstopper.label.trim()) throw new Error(`${where}: the unstopper step's stopper has no job label for teachers.`);
  const parameters = parametersOf(unstopper.action);
  if (parameters.attachmentParentInstanceId !== receives || parameters.attachmentChildInstanceId !== unstopper.stopper.id) {
    throw new Error(`${where}: the unstopper step must take "${unstopper.stopper.id}" out of "${receives}".`);
  }
  if (unstopper.node.actionId !== unstopper.action.id) throw new Error(`${where}: the unstopper step's node does not run its step.`);
  if (benchOf(part).some((item) => item.id === unstopper.stopper.id) || part.actions.some((action) => action.id === unstopper.action.id)
    || part.process.nodes.some((node) => node.id === unstopper.node.id)) {
    throw new Error(`${where}: the unstopper step's ids are already the part's.`);
  }
  const kind = parameters.attachmentParentDefinitionId;
  if (typeof kind !== "string" || !jobKinds(part, sheet, receives).includes(kind)) {
    throw new Error(`${where}: "${receives}" cannot be ${String(kind)}, the kind the unstopper step takes a stopper out of.`);
  }
  const own = benchItem(part, receives, where).definitionId;
  apply(part, sheet, normalise(part, sheet, { ...(own !== kind ? { items: { [receives]: kind } } : {}), receivesStoppered: true }));
};

/**
 * Throws unless an alternative offers a kind the job's own role does not, and the part specialises with each such
 * kind into steps the atom registry accepts: every step that binds the new role names an atom of the step's verb
 * and interaction whose required roles it binds and whose roles cover its bindings, and is not judged done by a
 * notebook tag it no longer records.
 */
const checkAlternative = (part: TechniqueDefinition, sheet: PartSheet, job: PartJob, alternative: PartJobAlternative): void => {
  const where = `${sheet.id}: the alternative for "${job.itemId}" as "${alternative.role}"`;
  const kinds = alternativeKinds(part, sheet.id, job.itemId, alternative);
  if (!kinds.length) throw new Error(`${where} offers no kind the job's own role does not.`);
  for (const kind of kinds) {
    const technique = apply(part, sheet, { items: { [job.itemId]: kind } });
    for (const action of technique.actions) {
      const bindings = roleBindingsOf(action);
      if (!Object.hasOwn(bindings, alternative.role)) continue;
      const atom = action.atomId ? atomById.get(action.atomId) : undefined;
      if (!atom) throw new Error(`${where}: "${action.id}" names no atom in the registry.`);
      const unbound = atom.requiredRoles.filter((roleId) => !bindings[roleId]);
      const unknown = Object.keys(bindings).filter((roleId) => ![...atom.requiredRoles, ...atom.optionalRoles].includes(roleId));
      if (unbound.length || unknown.length) {
        throw new Error(`${where}: "${action.id}" binds ${Object.keys(bindings).join(", ")}, but its atom "${atom.id}" takes ${atom.requiredRoles.join(", ")}.`);
      }
      const type = interactionOf(action)?.type;
      if (atom.verb !== action.verb || (typeof type === "string" && !(atom.allowedInteractionTypes as readonly string[]).includes(type))) {
        throw new Error(`${where}: "${action.id}" is a ${action.verb} by ${String(type)}, which its atom "${atom.id}" is not.`);
      }
      const records = recordsOf(action).notebook;
      for (const node of technique.process.nodes.filter((entry) => entry.actionId === action.id)) {
        for (const rule of node.validation as unknown as Array<{ type?: string; notebookTag?: string }>) {
          if (rule.type === "notebookEntry" && !records.includes(rule.notebookTag ?? "")) {
            throw new Error(`${where}: "${node.id}" is judged by the notebook tag "${rule.notebookTag}", which "${action.id}" no longer records.`);
          }
        }
      }
    }
  }
};

/**
 * Settings that would not fit: what each item starts holding, and the sheet's `capacity` entries, against the
 * catalogue capacity of the item's kind. `values` are over the sheet's `values` and the slots' defaults; a slot
 * with no value is not checked.
 */
export const capacityProblems = (technique: TechniqueDefinition, sheet: PartSheet | undefined, values: Record<string, TechniqueConfigurationValue> = {}): string[] => {
  const slots = new Map((technique.composition?.configurationSlots ?? []).map((slot) => [slot.id, slot]));
  const valueOf = (slotId: string): number | undefined => {
    if (!slots.has(slotId)) return undefined;
    const value = values[slotId] ?? sheet?.values[slotId] ?? slots.get(slotId)!.defaultValue;
    const number = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : Number.NaN;
    return Number.isFinite(number) ? number : undefined;
  };
  const amount = (raw: unknown): number | undefined => {
    if (typeof raw === "number") return raw;
    const match = typeof raw === "string" ? /^\{\{config\.([A-Za-z0-9_-]+)\}\}$/.exec(raw) : null;
    return match ? valueOf(match[1]) : undefined;
  };
  const holds = (item: EquipmentInstance): number | undefined => {
    const capacity = equipmentById.get(item.definitionId)?.capacity;
    return capacity && capacity.unit === "mL" && capacity.amount > 0 ? capacity.amount : undefined;
  };
  const problems: string[] = [];
  const startsOverfull = new Set<string>();
  for (const item of benchOf(technique)) {
    const limit = holds(item);
    const volume = amount((item.contents as unknown as Obj | undefined)?.volumeMl);
    if (limit !== undefined && volume !== undefined && volume > limit) {
      startsOverfull.add(item.id);
      problems.push(`The ${sentenceEquipmentLabel(item.label)} holds ${limit} mL, but it starts with ${volume} mL.`);
    }
  }
  for (const entry of sheet?.capacity ?? []) {
    // An item that starts with more than it holds is said once (Transfer Liquid's cylinder starts with the setting
    // its capacity entry adds up).
    if (startsOverfull.has(entry.itemId)) continue;
    const item = benchOf(technique).find((candidate) => candidate.id === entry.itemId);
    const limit = item ? holds(item) : undefined;
    const parts = entry.slots.filter((slotId) => slots.has(slotId)).map(valueOf);
    if (!item || limit === undefined || !parts.length || parts.some((part) => part === undefined)) continue;
    const total = (parts as number[]).reduce((sum, part) => sum + part, 0);
    if (total > limit) problems.push(`The ${sentenceEquipmentLabel(item.label)} holds ${limit} mL, but ${entry.slots.join(" and ")} put ${total} mL in it.`);
  }
  return problems;
};
