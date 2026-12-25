import { useMemo, useState, type KeyboardEvent } from "react";
import { studio3dEquipmentCatalog } from "../equipment3d/catalogue3d";
import type { StudioArtifactKind } from "../../studio/studioArtifact";
import { studioTemplates, type StudioTemplate } from "../../studio/studioState";
import { equipment3dAssetUrl, equipment3dEntry } from "../equipment3d/readiness";
import { catalogueSpecs } from "../player/panels";
import { Icon } from "../ui/Icon";
import type { PartFamily } from "./experiment/partsLibrary";
import { INTERACTION_ICON } from "./flowModel";
import { writeLibraryDrag, type LibraryDrag } from "./libraryDrag";
import type { StageView } from "./studioUi";
import { TECHNIQUE_STATUS, type CatalogueTechnique } from "./techniqueCatalog";

/**
 * The library (handoff §4.3): find on the left. Techniques are offered to experiment drafts
 * only; step templates are the generic single-step blueprints (plan §2.1), grouped by the
 * interaction their verb derives; equipment comes from the catalogue, with its 3D status. Every
 * card can be dragged onto the stage, or clicked (or Enter) to add it at the default place.
 *
 * An experiment built from parts (stage S09) is offered the parts library instead of techniques
 * and steps: each part and preset under its family, with the catalogue's description. It is not
 * offered equipment: each part brings the equipment it uses, and a bench item no part uses stops
 * the build. Choosing other equipment for a part's job comes in S10.
 */
export type LibraryTab = "techniques" | "steps" | "equipment" | "parts";
export type { StageView };

const TIPS: Record<StageView, Record<LibraryTab, string>> = {
  flow: {
    techniques: "Click a technique to configure it, then add it after the last step.",
    steps: "Drag onto the flow, or onto a connection to insert it there. Click or Enter adds after the selected step.",
    equipment: "Equipment is arranged in the Starting bench view.",
    parts: "Drag onto the flow, or onto an arrow to insert it there. Click or Enter adds after the selected part.",
  },
  bench: {
    techniques: "Techniques are added in the Flow view.",
    steps: "Steps are added in the Flow view.",
    equipment: "Drag onto the bench. Drag back to the shelf to return. Click or Enter adds at the next free spot.",
    parts: "Parts are added in the Flow view.",
  },
  preview: {
    techniques: "Techniques are added in the Flow view.",
    steps: "Selecting a step starts the preview there.",
    equipment: "Equipment is arranged in the Starting bench view.",
    parts: "Parts are added in the Flow view.",
  },
};

const SECTION: Record<LibraryTab, { label: string; icon: string }> = {
  techniques: { label: "Techniques", icon: "cards" },
  steps: { label: "Steps", icon: "move" },
  equipment: { label: "Equipment", icon: "flask" },
  parts: { label: "Parts", icon: "cards" },
};

/** The generic templates, and the icon their verb's interaction carries (§3.6). */
export const genericTemplates = studioTemplates.filter((t) => !t.labId && !t.techniqueId);
export const techniqueTemplates = studioTemplates.filter((t) => t.techniqueId);

/**
 * The interaction a template's verb derives (plan §2.3, `defaultInteractionForAction`): weigh reads
 * an instrument; measuring, transferring, dissolving and diluting pour; record and observe write in
 * the notebook; calculate submits a calculation. Other verbs are placed or moved.
 */
const VERB_INTERACTION: Record<string, keyof typeof INTERACTION_ICON> = {
  weigh: "readInstrument",
  measureVolume: "pourInto", transfer: "pourInto", dissolve: "pourInto", dilute: "pourInto", filter: "pourInto",
  record: "recordNotebook", observe: "recordNotebook",
  calculate: "submitCalculation",
  developChromatogram: "snapIntoTarget",
};

const templateIcon = (template: StudioTemplate): string =>
  !template.verb ? "cards" : INTERACTION_ICON[VERB_INTERACTION[template.verb] ?? "dragToZone"] ?? "move";

const GROUPS: Array<{ id: string; label: string; icon: string; verbs: string[] }> = [
  { id: "measure", label: "Weigh and read", icon: "gauge", verbs: ["weigh"] },
  { id: "pour", label: "Pour and transfer", icon: "pour", verbs: ["measureVolume", "dissolve", "dilute", "filter", "transfer"] },
  { id: "heat", label: "Heat and dry", icon: "move", verbs: ["dry", "heat", "cool"] },
  { id: "place", label: "Place and seat", icon: "seat", verbs: ["developChromatogram", "place"] },
  { id: "record", label: "Record and calculate", icon: "pencil", verbs: ["observe", "record", "calculate"] },
];

const matches = (query: string, ...texts: Array<string | undefined>) =>
  !query || texts.some((text) => text?.toLowerCase().includes(query));

const activate = (event: KeyboardEvent, run: () => void) => {
  if (event.key === "Enter" || event.key === " ") { event.preventDefault(); run(); }
};

export const Thumbnail = ({ definitionId, size = 60 }: { definitionId?: string; size?: number }) => {
  const entry = definitionId ? equipment3dEntry(definitionId) : undefined;
  return entry
    ? <img className="s3d-lib-thumb" src={equipment3dAssetUrl(entry.thumbnail)} alt="" width={size} height={size} draggable={false} />
    : <span className="s3d-lib-thumb s3d-lib-thumb--none" aria-hidden="true"><Icon name="cube" size={20} /></span>;
};

/**
 * A technique's card image (§4.3): its first three Blender thumbnails composed together. No
 * per-technique composite render exists yet (the M2 composites are review states), so the card is
 * composed from the published item thumbnails; nothing is drawn that the models do not show.
 */
export const CompositeThumbnail = ({ ids, size = 60 }: { ids: string[]; size?: number }) => {
  if (ids.length === 0) return <Thumbnail size={size} />;
  const small = Math.round(size * 0.62);
  return (
    <span className="s3d-composite" style={{ width: size, height: size }} aria-hidden="true">
      {ids.slice(0, 3).map((id, i) => {
        const entry = equipment3dEntry(id);
        return entry ? <img key={id} src={equipment3dAssetUrl(entry.thumbnail)} alt="" width={i === 0 ? size * 0.8 : small} height={i === 0 ? size * 0.8 : small}
          className={`s3d-composite__img s3d-composite__img--${i}`} draggable={false} /> : null;
      })}
    </span>
  );
};

export const StatusChip = ({ status }: { status: CatalogueTechnique["status"] }) => {
  if (!status) return null;
  const s = TECHNIQUE_STATUS[status];
  return <span className={`s3d-chip s3d-chip--${s.tone}`}><Icon name={s.icon} size={12} />{s.label}</span>;
};

export const LibraryPanel = ({ artifactKind, view, techniques, loading, readOnly, parts, onAdd, onDragItem, onRailOpen }: {
  artifactKind: StudioArtifactKind;
  view: StageView;
  techniques: CatalogueTechnique[];
  loading: boolean;
  readOnly: boolean;
  /** Given when an experiment built from parts is open: its library, undefined while the catalogue loads. */
  parts?: { families: PartFamily[] | undefined; error?: string };
  onAdd: (item: LibraryDrag) => void;
  /** The card being dragged, so the inspector can name the operation that will run (frame S2). */
  onDragItem?: (item: LibraryDrag | undefined) => void;
  /** At 1024–1279 px the library is a 56 px rail; a rail button opens it as a flyout (§4.10). */
  onRailOpen?: () => void;
}) => {
  const experiment = artifactKind === "lab";
  const sections: LibraryTab[] = parts ? ["parts"] : experiment ? ["techniques", "steps", "equipment"] : ["steps", "equipment"];
  const [tab, setTab] = useState<LibraryTab>(sections[0]);
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const shownTab: LibraryTab = sections.includes(tab) ? tab : sections[0];

  const templates = useMemo(() => genericTemplates.filter((t) => matches(q, t.title, t.description, t.verb)), [q]);
  const techniqueList = useMemo(() => techniques.filter((t) => matches(q, t.title, t.id, t.description)), [q, techniques]);
  const equipment = useMemo(() => studio3dEquipmentCatalog.filter((e) => matches(q, e.label, e.id, e.category)), [q]);
  const publishedTemplates = useMemo(() => techniqueTemplates.filter((t) => matches(q, t.title, t.techniqueId)), [q]);
  const partFamilies = useMemo(() => (parts?.families ?? [])
    .map((family) => ({ ...family, cards: family.cards.filter((c) => matches(q, c.title, c.description, family.label)) }))
    .filter((family) => family.cards.length), [parts?.families, q]);
  const count = shownTab === "techniques" ? techniqueList.length : shownTab === "steps" ? templates.length + publishedTemplates.length
    : shownTab === "parts" ? partFamilies.reduce((sum, family) => sum + family.cards.length, 0) : equipment.length;

  /** A library card; `unavailable` says why it cannot be added, and leaves it neither draggable nor pressable. */
  const card = (item: LibraryDrag, label: string, body: React.ReactNode, className = "", unavailable?: string) => {
    const disabled = readOnly || Boolean(unavailable);
    return (
      <div
        key={`${item.kind}:${item.id}`}
        className={`s3d-lib-card ${className}${disabled ? " is-disabled" : ""}`}
        role="button"
        tabIndex={0}
        aria-disabled={disabled}
        aria-label={unavailable ? `${label}: ${unavailable}` : `Add ${label}`}
        draggable={!disabled}
        onDragStart={(event) => { writeLibraryDrag(event.dataTransfer, item); onDragItem?.(item); }}
        onDragEnd={() => onDragItem?.(undefined)}
        onClick={() => { if (!disabled) onAdd(item); }}
        onKeyDown={(event) => activate(event, () => { if (!disabled) onAdd(item); })}
      >
        {body}
        {disabled ? null : <span className="s3d-lib-card__plus" aria-hidden="true"><Icon name="plus" size={13} /></span>}
      </div>
    );
  };

  return (
    <aside className="s3d-panel s3d-library" aria-label="Library">
      <nav className="s3d-lib-rail" aria-label="Library sections">
        {sections.map((id) => (
          <button key={id} type="button" className="s3d-button s3d-button--icon s3d-button--quiet" title={SECTION[id].label}
            aria-label={`Open the library: ${SECTION[id].label}`}
            onClick={() => { setTab(id); onRailOpen?.(); }}><Icon name={SECTION[id].icon} size={18} /></button>
        ))}
      </nav>
      <div className="s3d-lib-head">
        <div className="s3d-lib-title">Library <span className="s3d-count">{count}</span></div>
        <label className="s3d-search">
          <Icon name="search" />
          <input type="search" placeholder={parts ? "Find a part…" : "Find a step or equipment…"} value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Find in the library" />
        </label>
        <div className="s3d-lib-chips" role="tablist" aria-label="Library sections">
          {sections.map((id) => (
            <button key={id} type="button" role="tab" aria-selected={shownTab === id} className={`s3d-chip-button${shownTab === id ? " is-on" : ""}`} onClick={() => setTab(id)}>
              {SECTION[id].label}
            </button>
          ))}
        </div>
      </div>
      <div className="s3d-lib-body">
        {shownTab === "parts" ? (
          !parts?.families ? <p className="s3d-small">{parts?.error ?? "Loading the parts library…"}</p> : partFamilies.map((family) => (
            <div key={family.id} className="s3d-lib-group">
              <div className="s3d-lib-group__label"><Icon name="cards" size={12} />{family.label}</div>
              {family.cards.map((c) => card({ kind: "part", id: c.id }, c.title, (
                <>
                  <CompositeThumbnail ids={c.equipment} size={56} />
                  <div className="s3d-lib-card__text">
                    <div className="s3d-lib-card__name">{c.title}</div>
                    <div className="s3d-lib-card__detail s3d-lib-card__desc" title={c.unavailable ?? c.description}>{c.unavailable ?? c.description}</div>
                    {c.steps !== undefined ? <span className="s3d-chip s3d-chip--neutral">{c.steps} steps</span> : null}
                  </div>
                </>
              ), "s3d-lib-card--tech", c.unavailable))}
            </div>
          ))
        ) : shownTab === "techniques" ? (
          loading ? <p className="s3d-small">Loading published techniques…</p> : techniqueList.map((t) => card({ kind: "technique", id: t.id }, t.title, (
            <>
              <CompositeThumbnail ids={t.compositeIds} size={56} />
              <div className="s3d-lib-card__text">
                <div className="s3d-lib-card__name">{t.title}</div>
                <div className="s3d-lib-card__detail">
                  {t.definition ? `${t.definition.process.nodes.length} steps` : t.error ?? ""}
                  {t.pack ? ` · Pack ${t.pack}` : ""}
                  {t.hosts.length ? ` · hosts: ${t.hosts.length} lab${t.hosts.length === 1 ? "" : "s"}` : ""}
                </div>
                <StatusChip status={t.status} />
                {t.status === "host" && t.hosts.length ? (
                  <div className="s3d-lib-card__hosts">{t.hosts.map((h) => <a key={h.id} href={h.href} onClick={(e) => e.stopPropagation()}>{h.id}</a>)}</div>
                ) : null}
              </div>
            </>
          ), "s3d-lib-card--tech"))
        ) : shownTab === "steps" ? (
          <>
            {GROUPS.map((group) => {
              const list = templates.filter((t) => t.verb && group.verbs.includes(t.verb));
              return list.length ? (
                <div key={group.id} className="s3d-lib-group">
                  <div className="s3d-lib-group__label"><Icon name={group.icon} size={12} />{group.label}</div>
                  {list.map((t) => card({ kind: "template", id: t.id }, t.title, (
                    <>
                      <span className="s3d-tpl__icon"><Icon name={templateIcon(t)} size={14} /></span>
                      <span className="s3d-tpl__name" title={`${t.description} (generic template, verb ${t.verb})`}>{t.title}</span>
                    </>
                  ), "s3d-tpl"))}
                </div>
              ) : null;
            })}
            {publishedTemplates.length ? (
              <div className="s3d-lib-group">
                <div className="s3d-lib-group__label"><Icon name="cards" size={12} />Published technique</div>
                {publishedTemplates.map((template) => {
                  const t = techniques.find((c) => c.id === template.techniqueId);
                  return card({ kind: "technique", id: template.techniqueId! }, template.title, (
                    <>
                      <CompositeThumbnail ids={t?.compositeIds ?? []} size={56} />
                      <div className="s3d-lib-card__text">
                        <div className="s3d-lib-card__name">{t?.title ?? template.title}</div>
                        <div className="s3d-lib-card__detail">{t?.definition ? `${t.definition.process.nodes.length} steps` : "Loading…"}</div>
                        <StatusChip status={t?.status} />
                      </div>
                    </>
                  ), "s3d-lib-card--tech");
                })}
              </div>
            ) : null}
          </>
        ) : (
          <div className="s3d-lib-cards2">
            {equipment.map((e) => {
              const specs = catalogueSpecs(e.id);
              const has3d = Boolean(equipment3dEntry(e.id));
              return card({ kind: "equipment", id: e.id }, e.label, (
                <>
                  <div className="s3d-lib-card__thumb"><Thumbnail definitionId={e.id} /></div>
                  <div className="s3d-lib-card__name">{e.label}</div>
                  <div className="s3d-lib-card__detail">{specs.length ? specs.map((s) => s.replace(/^(Capacity|Precision) /, "")).join(" · ") : e.category}</div>
                  <span className={`s3d-chip ${has3d ? "s3d-chip--neutral" : "s3d-chip--outline"}`}>{has3d ? "3D" : "2D only"}</span>
                </>
              ), "s3d-lib-card--eq");
            })}
          </div>
        )}
      </div>
      <div className="s3d-lib-foot"><Icon name="info" /><span>{readOnly ? "This published technique is read-only. Choose “Edit a copy” to add to it." : TIPS[view][shownTab]}</span></div>
    </aside>
  );
};
