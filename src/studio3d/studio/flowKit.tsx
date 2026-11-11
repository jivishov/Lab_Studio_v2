import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Background, BackgroundVariant, BaseEdge, EdgeLabelRenderer, MiniMap, getBezierPath, useNodesInitialized, useReactFlow,
  type Edge, type EdgeProps, type NodeChange, type Viewport,
} from "@xyflow/react";
import type { EdgeConditionType } from "../../domain/types";
import { equipment3dAssetUrl, equipment3dEntry } from "../equipment3d/readiness";
import { Icon } from "../ui/Icon";
import { CONDITION_GLYPH, CONDITION_LABEL } from "./flowModel";
import { readStudioUi, updateStudioUi } from "./studioUi";

/**
 * What the Studio's two canvases share (handoff §4.4; stage S09 of the composable 3D plan took it out of
 * `FlowView.tsx`, 2026-11-10): the technique's process flow and the experiment's run of parts draw on the same
 * dot grid, with the same React Flow settings, edges, minimap, zoom tools, fitting and keyboard view keys.
 */

/** The 24 px dot grid. */
export const GRID = 24;

/** A title longer than about two card lines gets its full text in a hover callout (§4.4). */
export const LONG_TITLE = 44;

/** The React Flow settings both canvases use. The canvases handle Delete themselves; Space pans. */
export const FLOW_PROPS = {
  connectOnClick: false,
  elementsSelectable: true,
  snapToGrid: false,
  minZoom: 0.3,
  maxZoom: 1.6,
  zoomOnDoubleClick: false,
  deleteKeyCode: null,
  selectionKeyCode: null,
  multiSelectionKeyCode: null,
  panOnDrag: true,
  panActivationKeyCode: "Space",
  proOptions: { hideAttribution: true },
  fitView: true,
} as const;

/** A dropped position on the grid, unless snapping is off or Alt is held (§4.4). */
export const onGrid = (position: { x: number; y: number }, snap: boolean, altKey: boolean) =>
  (snap && !altKey ? { x: Math.round(position.x / GRID) * GRID, y: Math.round(position.y / GRID) * GRID } : position);

/** An equipment thumbnail on a card. */
export const Thumb = ({ definitionId, size = 28 }: { definitionId: string; size?: number }) => {
  const entry = equipment3dEntry(definitionId);
  return (
    <span className="s3d-node__thumb" style={{ width: size, height: size }} title={definitionId}>
      {entry ? <img src={equipment3dAssetUrl(entry.thumbnail)} alt="" width={size - 2} height={size - 2} draggable={false} /> : <Icon name="cube" size={14} />}
    </span>
  );
};

/** At most three thumbnails, then how many more. */
export const Thumbs = ({ definitionIds }: { definitionIds: string[] }) => (definitionIds.length ? (
  <div className="s3d-node__eq">
    {definitionIds.slice(0, 3).map((id) => <Thumb key={id} definitionId={id} />)}
    {definitionIds.length > 3 ? <span className="s3d-small">+{definitionIds.length - 3}</span> : null}
  </div>
) : null);

export type CondEdge = Edge<{ condition: EdgeConditionType; label: string; hot: boolean; hovered: boolean; insertText?: string; selfLoop: boolean }, "condition">;

export const ConditionEdge = ({ id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, data, selected, markerEnd }: EdgeProps<CondEdge>) => {
  const condition = data?.condition ?? "always";
  let path: string;
  let labelX: number;
  let labelY: number;
  if (data?.selfLoop) {
    // A retry to the same step loops under it (§4.4 "routed back").
    const drop = 70;
    path = `M${sourceX} ${sourceY} C${sourceX + 60} ${sourceY + drop}, ${targetX - 60} ${targetY + drop}, ${targetX} ${targetY}`;
    labelX = (sourceX + targetX) / 2;
    labelY = sourceY + drop * 0.75;
  } else if (condition === "retry" && targetX < sourceX) {
    const drop = 90;
    path = `M${sourceX} ${sourceY} C${sourceX + 80} ${sourceY + drop}, ${targetX - 80} ${targetY + drop}, ${targetX} ${targetY}`;
    labelX = (sourceX + targetX) / 2;
    labelY = Math.max(sourceY, targetY) + drop * 0.75;
  } else {
    [path, labelX, labelY] = getBezierPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition });
  }
  const glyph = CONDITION_GLYPH[condition];
  // The label pill opens on hover or selection (§4.4); the condition glyph is always shown.
  const open = Boolean(selected || data?.hovered);
  return (
    <>
      <BaseEdge id={id} path={path} markerEnd={markerEnd} className={`s3d-edge s3d-edge--${condition}${data?.hot ? " is-hot" : ""}${selected ? " is-selected" : ""}`} interactionWidth={18} />
      <EdgeLabelRenderer>
        <div className="s3d-edge-labels nodrag nopan" style={{ transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)` }}>
          {data?.hot ? (
            <>
              <span className="s3d-insert-marker"><Icon name="plus" size={16} /></span>
              {data.insertText ? <span className="s3d-callout s3d-callout--insert">{data.insertText}</span> : null}
            </>
          ) : glyph || open ? (
            <span className={`s3d-edge-pill${open ? " is-open" : ""}`}>
              {glyph ? <Icon name={glyph} size={12} /> : null}
              {open ? <span>{data?.label || CONDITION_LABEL[condition]}</span> : null}
            </span>
          ) : null}
        </div>
      </EdgeLabelRenderer>
    </>
  );
};

export const EDGE_TYPES = { condition: ConditionEdge };

/** The arrowhead every edge ends in. */
export const EDGE_MARKER = { type: "arrowclosed" as never, width: 16, height: 16 };

/** The canvas's dot grid, and the minimap when it is on. Frames are not drawn on the minimap. */
export const FlowBackdrop = ({ minimap }: { minimap: boolean }) => (
  <>
    {/* The 24 px dot grid moves with the canvas (§4.4). */}
    <Background variant={BackgroundVariant.Dots} gap={GRID} size={1.2} color="var(--canvas-dot)" bgColor="var(--canvas)" />
    {minimap ? <MiniMap className="s3d-minimap" style={{ width: 150, height: 92 }} pannable zoomable nodeColor={(n) => (n.type === "frame" ? "transparent" : n.selected ? "var(--brand)" : "var(--line-strong)")} nodeStrokeWidth={0} maskColor="var(--canvas-mask)" /> : null}
  </>
);

/** The snap, minimap and card-detail switches, kept for the next visit (`studioUi.ts`). */
export const useFlowPrefs = () => {
  const initial = useMemo(() => readStudioUi().flow, []);
  const [snap, setSnap] = useState(initial.snap);
  const [minimap, setMinimap] = useState(initial.minimap);
  const [compact, setCompact] = useState(initial.compact);
  useEffect(() => { updateStudioUi({ flow: { snap, minimap, compact } }); }, [snap, minimap, compact]);
  return { snap, setSnap, minimap, setMinimap, compact, setCompact };
};

/**
 * The nodes are controlled, so React Flow's measured sizes are kept here and given back to them (without them the
 * minimap and fitting treat every card as unmeasured), and so are the positions of cards being dragged.
 */
export const useFlowNodeChanges = () => {
  const [sizes, setSizes] = useState<Record<string, { width: number; height: number }>>({});
  const [dragPositions, setDragPositions] = useState<Record<string, { x: number; y: number }>>({});
  const onNodesChange = useCallback((changes: NodeChange[]) => {
    const moved: Record<string, { x: number; y: number }> = {};
    const measuredNow: Record<string, { width: number; height: number }> = {};
    for (const change of changes) if (change.type === "dimensions" && change.dimensions) measuredNow[change.id] = change.dimensions;
    if (Object.keys(measuredNow).length) setSizes((current) => ({ ...current, ...measuredNow }));
    for (const change of changes) if (change.type === "position" && change.position) moved[change.id] = change.position;
    if (Object.keys(moved).length) setDragPositions((current) => ({ ...current, ...moved }));
  }, []);
  const endDrag = useCallback(() => setDragPositions({}), []);
  return { sizes, dragPositions, onNodesChange, endDrag };
};

/**
 * Fitting and zoom: `fit` shows every card, `frame` one card (or every card with none), and the canvas fits once
 * React Flow has measured the cards and again whenever `refitKey` changes.
 */
export const useFlowView = (refitKey: unknown) => {
  const flow = useReactFlow();
  const [zoom, setZoom] = useState(1);
  const fit = useCallback(() => window.requestAnimationFrame(() => flow.fitView({ padding: 0.2, duration: 200 })), [flow]);
  const frame = (nodeId: string | undefined) => {
    if (!nodeId) { fit(); return; }
    flow.fitView({ nodes: [{ id: nodeId }], padding: 1.2, duration: 200, maxZoom: 1.2 });
  };
  const measured = useNodesInitialized();
  useEffect(() => { if (measured) fit(); }, [fit, measured, refitKey]);
  const onMove = (_: unknown, viewport: Viewport) => setZoom(viewport.zoom);
  return { flow, zoom, fit, frame, onMove };
};

/** Home fits and F frames the selection (§4.9); true when the key was one of them. */
export const viewKey = (key: string, view: { fit: () => void; frame: () => void }): boolean => {
  if (key === "Home") { view.fit(); return true; }
  if (key === "f" || key === "F") { view.frame(); return true; }
  return false;
};

/** The end of the toolbar: zoom out, the zoom (100 % on click), zoom in, and Fit. */
export const ZoomTools = ({ zoom, onFit }: { zoom: number; onFit: () => void }) => {
  const flow = useReactFlow();
  return (
    <>
      <button type="button" aria-label="Zoom out" onClick={() => flow.zoomOut({ duration: 150 })}><Icon name="minus" /></button>
      <button type="button" className="s3d-mono" aria-label="Zoom to 100%" onClick={() => flow.zoomTo(1, { duration: 150 })}>{Math.round(zoom * 100)}%</button>
      <button type="button" aria-label="Zoom in" onClick={() => flow.zoomIn({ duration: 150 })}><Icon name="plus" /></button>
      <i />
      <button type="button" onClick={onFit}><Icon name="fit" />Fit</button>
    </>
  );
};

/** The index of the edge under a point, for edges with the ids `edge-<index>`. */
export const edgeIndexUnder = (clientX: number, clientY: number): number | undefined => {
  const element = document.elementFromPoint(clientX, clientY)?.closest(".react-flow__edge");
  const id = element?.getAttribute("data-id") ?? element?.getAttribute("data-testid")?.replace("rf__edge-", "");
  const index = id?.startsWith("edge-") ? Number(id.slice(5)) : undefined;
  return index !== undefined && Number.isInteger(index) ? index : undefined;
};
