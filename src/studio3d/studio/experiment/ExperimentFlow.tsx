import { useMemo, useRef, useState, type DragEvent, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { Handle, Panel, Position, ReactFlow, ReactFlowProvider, type Connection, type Edge, type Node, type NodeProps, type OnNodeDrag } from "@xyflow/react";
import { Icon } from "../../ui/Icon";
import {
  EDGE_MARKER, EDGE_TYPES, FLOW_PROPS, FlowBackdrop, LONG_TITLE, Thumbs, ZoomTools, edgeIndexUnder, onGrid, useFlowNodeChanges, useFlowPrefs, useFlowView, viewKey,
  type CondEdge,
} from "../flowKit";
import { NODE_WIDTH } from "../flowModel";
import { LIBRARY_DRAG_TYPE, readLibraryDrag } from "../libraryDrag";
import { capital, clearLayout, connectResult, placeOnCanvas, removePart, removeStepGroup } from "./experimentEdits";
import { runCards, type RunCard, type RunStatus } from "./experimentFlowModel";
import { connectionsOf, needHandle, needText, resultHandle } from "./partConnections";
import type { ExperimentController, ExperimentSelection } from "./useExperimentDraft";

/**
 * The experiment's canvas (stage S09 of the composable 3D plan, 2026-11-10; handoff §4.4 with one card per part
 * instead of one per step): the parts and the groups of lab steps in the order they run, each with its step count
 * and what the last check said about it. Every change is one labelled `edit`; the arrows show the run order, which
 * the inspector changes. A part dragged from the library onto an arrow that leads to a part is inserted before that
 * part; anywhere else on the canvas, it is added at the end.
 *
 * Result connections (S10): a part's card has its results on the right and the values it reads on the left. Dragging
 * from a result to a need connects them; a connection the check would refuse is not made, and its sentence shows.
 * A connection the Studio guessed is drawn as one until the teacher confirms or changes it in the inspector.
 */
type RunNode = Node<{ card: RunCard; isStart: boolean }, "run">;
/** A connection from a result to a need: dashed, and amber while it is a guess. */
type LinkEdge = Edge<{ reader: string }, "smoothstep">;

const RUN_IN = "run-in";
const RUN_OUT = "run-out";

const STATUS_ICON = { ok: "check", warn: "warn", err: "x", neutral: undefined } as const;

/** What the last check said about a part or group, as a chip: on its card and in the inspector. */
export const RunStatusChip = ({ status }: { status: RunStatus }) => {
  const icon = STATUS_ICON[status.tone];
  return <span className={`s3d-chip s3d-chip--${status.tone}`}>{icon ? <Icon name={icon} size={12} /> : null}{status.label}</span>;
};

const RunNodeView = ({ data, selected }: NodeProps<RunNode>) => {
  const { card, isStart } = data;
  const classes = ["s3d-node", "s3d-xnode", card.kind === "part" ? "s3d-node--technique" : "s3d-xnode--steps", selected ? "is-selected" : "",
    card.status.tone === "err" ? "has-issue" : ""].filter(Boolean).join(" ");
  return (
    <div className={classes} style={{ width: NODE_WIDTH }}>
      {isStart ? <span className="s3d-node__start"><Icon name="flag" size={11} />START</span> : null}
      <Handle type="target" id={RUN_IN} position={Position.Left} className="s3d-handle" isConnectable={false} />
      <div className="s3d-node__head">
        <span className="s3d-node__icon"><Icon name={card.kind === "part" ? "cards" : "list"} size={14} /></span>
        <span className="s3d-eyebrow s3d-node__eyebrow">{card.eyebrow}</span>
      </div>
      <div className="s3d-node__title">{card.title}</div>
      {card.title.length > LONG_TITLE ? <span className="s3d-node__callout" role="tooltip">{card.title}</span> : null}
      <Thumbs definitionIds={card.equipment} />
      <div className="s3d-node__chips">
        {card.steps !== undefined ? <span className="s3d-chip s3d-chip--neutral">{card.steps} step{card.steps === 1 ? "" : "s"}</span> : null}
        <RunStatusChip status={card.status} />
      </div>
      {card.capacity?.length ? <p className="s3d-xnode__capacity" title={card.capacity.join(" ")}><Icon name="warn" size={11} />{card.capacity[0]}</p> : null}
      {card.takesOver ? <p className="s3d-xnode__shared" title={card.takesOver}><Icon name="link" size={11} />{card.takesOver}</p> : null}
      {card.status.reason ? <p className="s3d-xnode__reason" title={card.status.reason}>{card.status.reason}</p> : null}
      {card.needs?.length || card.results?.length ? (
        <div className="s3d-xnode__points">
          {card.needs?.map((point) => (
            <div key={point.need.slot} className={`s3d-xnode__point is-need${point.from ? " is-linked" : ""}${point.guess ? " is-guess" : ""}`}
              title={`Reads ${point.need.label} (${needText(point.need)})${point.from ? "" : ". Drag a result of an earlier part here."}`}>
              <Handle type="target" id={needHandle(point.need.slot)} position={Position.Left} className="s3d-handle s3d-handle--point" isConnectable />
              <span className="s3d-xnode__point-label">{capital(point.need.label)}</span>
              {point.guess ? <span className="s3d-xnode__mark is-guess">Guess</span> : !point.from ? <span className="s3d-xnode__mark is-open">Not connected</span> : null}
            </div>
          ))}
          {card.results?.map((point) => (
            <div key={point.result.name} className={`s3d-xnode__point is-result${point.readBy.length ? " is-linked" : ""}`}
              title={`Records ${point.result.label}. Drag from here to a value a later part reads.`}>
              <span className="s3d-xnode__point-label">{capital(point.result.label)}</span>
              <Handle type="source" id={resultHandle(point.result.name)} position={Position.Right} className="s3d-handle s3d-handle--point" isConnectable />
            </div>
          ))}
        </div>
      ) : null}
      <Handle type="source" id={RUN_OUT} position={Position.Right} className="s3d-handle s3d-handle--out" isConnectable={false} />
    </div>
  );
};

const nodeTypes = { run: RunNodeView };

/** A card's node id: parts and groups never share an id, but the prefix keeps the canvas from relying on it. */
const nodeIdOf = (card: Pick<RunCard, "kind" | "id">) => `${card.kind}:${card.id}`;
const selectionOf = (card: RunCard): ExperimentSelection => ({ kind: card.kind, id: card.id });

export interface ExperimentFlowProps {
  experiment: ExperimentController;
  onInspect: () => void;
  onToast: (text: string, action?: { label: string; run: () => void }) => void;
  /** Adds a library entry at a place among the parts, or at the end. */
  onAddPart: (entryId: string, index?: number) => void;
  focusVersion: number;
}

const ExperimentCanvas = ({ experiment, onInspect, onToast, onAddPart, focusVersion }: ExperimentFlowProps) => {
  const { document, selection, setSelection, edit, catalogue, check } = experiment;
  const { snap, setSnap, minimap, setMinimap } = useFlowPrefs();
  const { sizes, dragPositions, onNodesChange, endDrag } = useFlowNodeChanges();
  const [hoveredEdge, setHoveredEdge] = useState<string>();
  const [hotEdge, setHotEdge] = useState<number>();
  const wrapRef = useRef<HTMLDivElement>(null);
  const cards = useMemo(() => runCards(document, catalogue, check), [catalogue, check, document]);
  const { zoom, fit, frame, onMove } = useFlowView(`${cards.length}:${focusVersion}`);
  const selectedNodeId = selection && selection.kind !== "item" ? nodeIdOf(selection) : undefined;

  const nodes = useMemo<RunNode[]>(() => cards.map((card, index) => {
    const id = nodeIdOf(card);
    return {
      id,
      type: "run",
      position: dragPositions[id] ?? card.position,
      ...(sizes[id] ? { measured: sizes[id] } : {}),
      data: { card, isStart: index === 0 },
      selected: selectedNodeId === id,
      ariaLabel: `${card.eyebrow}: ${card.title}. ${card.status.label}.`,
    };
  }), [cards, dragPositions, selectedNodeId, sizes]);

  /**
   * Where a part dropped on the arrow `edgeIndex` goes among the parts: before the part the arrow leads to. An arrow
   * that leads to a group of lab steps takes no part, because the group stays after the part it follows.
   */
  const insertAt = (edgeIndex: number): number | undefined => {
    const target = cards[edgeIndex + 1];
    return target?.kind === "part" ? document.parts.findIndex((part) => part.instanceId === target.id) : undefined;
  };

  // Between parts the compiled experiment moves on when the step before has passed (compose's "Next").
  const edges = useMemo<CondEdge[]>(() => cards.slice(1).map((card, index) => {
    const id = `edge-${index}`;
    const hot = hotEdge === index;
    return {
      id,
      source: nodeIdOf(cards[index]),
      sourceHandle: RUN_OUT,
      target: nodeIdOf(card),
      targetHandle: RUN_IN,
      type: "condition",
      selectable: false,
      markerEnd: EDGE_MARKER,
      data: { condition: "validationPassed", label: "Next", hot, hovered: hoveredEdge === id, selfLoop: false,
        ...(hot ? { insertText: `Release to insert between “${cards[index].title}” and “${card.title}”` } : {}) },
    };
  }), [cards, hotEdge, hoveredEdge]);

  // Result connections: drawn only between points both cards show.
  const links = useMemo<LinkEdge[]>(() => connectionsOf(document).flatMap((link): LinkEdge[] => {
    const source = cards.find((card) => card.kind === "part" && card.id === link.from.part);
    const target = cards.find((card) => card.kind === "part" && card.id === link.reader);
    if (!source?.results?.some((point) => point.result.name === link.from.output) || !target?.needs?.some((point) => point.need.slot === link.slot)) return [];
    return [{
      id: `link:${link.reader}:${link.slot}`,
      source: nodeIdOf(source),
      sourceHandle: resultHandle(link.from.output),
      target: nodeIdOf(target),
      targetHandle: needHandle(link.slot),
      type: "smoothstep",
      className: `s3d-link-edge${link.guess ? " is-guess" : ""}`,
      ...(link.guess ? { label: "Guess" } : {}),
      data: { reader: link.reader },
    }];
  }), [cards, document]);

  const cardOf = (nodeId: string) => cards.find((card) => nodeIdOf(card) === nodeId);

  /** A drag from a result to a need: one labelled `edit`, refused with the check's own sentence when it cannot work. */
  const onConnect = (connection: Connection) => {
    const producer = cardOf(connection.source);
    const reader = cardOf(connection.target);
    const output = connection.sourceHandle?.startsWith("result:") ? connection.sourceHandle.slice("result:".length) : undefined;
    const slot = connection.targetHandle?.startsWith("need:") ? connection.targetHandle.slice("need:".length) : undefined;
    if (!producer || !reader || !output || !slot || !catalogue) return;
    const need = reader.needs?.find((point) => point.need.slot === slot)?.need.label ?? slot;
    edit(`Connect ${need} in ${reader.title} to ${producer.title}`, (current) => connectResult(current, reader.id, slot, { part: producer.id, output }, catalogue));
  };

  const onNodeDragStop: OnNodeDrag<RunNode> = (event, node) => {
    endDrag();
    const card = cardOf(node.id);
    if (!card) return;
    const at = onGrid(node.position, snap, (event as unknown as MouseEvent).altKey);
    if (at.x === card.position.x && at.y === card.position.y) return;
    edit(`Move ${card.title}`, (current) => placeOnCanvas(current, card.id, at));
  };

  const remove = (card: RunCard) => {
    const done = edit(`Remove ${card.title}`, (current) => (card.kind === "part" ? removePart(current, card.id, catalogue) : removeStepGroup(current, card.id)), { selection: undefined });
    if (done) onToast(`Removed ${card.title}.`, { label: "Undo", run: experiment.undo });
  };

  // Keyboard map (§4.9), while the canvas has focus: the arrows walk the run, Shift nudges.
  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("input, textarea, select")) return;
    const key = event.key;
    if (viewKey(key, { fit, frame: () => frame(selectedNodeId) })) { event.preventDefault(); return; }
    const index = cards.findIndex((card) => nodeIdOf(card) === selectedNodeId);
    if (index < 0) {
      if (key.startsWith("Arrow") && cards.length) { event.preventDefault(); setSelection(selectionOf(cards[0])); }
      return;
    }
    const card = cards[index];
    if (key === "Delete" || key === "Backspace") { event.preventDefault(); remove(card); return; }
    if (key === "Enter") { event.preventDefault(); onInspect(); return; }
    if (!key.startsWith("Arrow")) return;
    event.preventDefault();
    if (event.shiftKey) {
      const step = event.altKey ? 1 : 8;
      const dx = key === "ArrowLeft" ? -step : key === "ArrowRight" ? step : 0;
      const dy = key === "ArrowUp" ? -step : key === "ArrowDown" ? step : 0;
      edit(`Nudge ${card.title}`, (current) => placeOnCanvas(current, card.id, { x: card.position.x + dx, y: card.position.y + dy }));
      return;
    }
    const next = cards[index + (key === "ArrowLeft" || key === "ArrowUp" ? -1 : 1)];
    if (next) setSelection(selectionOf(next));
  };

  // Library drops (§4.4 magnetic editing): over an arrow, insert there; elsewhere, at the end.
  const onDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (!event.dataTransfer.types.includes(`${LIBRARY_DRAG_TYPE}+part`)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    const index = edgeIndexUnder(event.clientX, event.clientY);
    setHotEdge(index !== undefined && insertAt(index) !== undefined ? index : undefined);
  };
  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    const item = readLibraryDrag(event.dataTransfer);
    const edgeIndex = hotEdge;
    setHotEdge(undefined);
    if (item?.kind !== "part") return;
    event.preventDefault();
    onAddPart(item.id, edgeIndex !== undefined ? insertAt(edgeIndex) : document.parts.length);
  };

  return (
    <div className="s3d-flowview" ref={wrapRef} onKeyDown={onKeyDown} onDragOver={onDragOver} onDrop={onDrop}
      onDragLeave={(e) => { if (!wrapRef.current?.contains(e.relatedTarget as globalThis.Node | null)) setHotEdge(undefined); }}
      tabIndex={0} role="application" aria-roledescription="experiment run"
      aria-label="The experiment's parts in the order they run. Arrow keys move along the run; Enter opens the part.">
      <ReactFlow<RunNode, CondEdge | LinkEdge>
        nodes={nodes}
        edges={[...edges, ...links]}
        nodeTypes={nodeTypes}
        edgeTypes={EDGE_TYPES}
        onNodesChange={onNodesChange}
        onNodeDragStop={onNodeDragStop}
        onNodeClick={(_, node) => { const card = cardOf(node.id); if (card) setSelection(selectionOf(card)); }}
        onConnect={onConnect}
        isValidConnection={(connection) => Boolean(connection.sourceHandle?.startsWith("result:") && connection.targetHandle?.startsWith("need:"))}
        onEdgeClick={(_, edge) => { if (edge.type === "smoothstep" && edge.data && "reader" in edge.data) { setSelection({ kind: "part", id: edge.data.reader }); onInspect(); } }}
        onEdgeMouseEnter={(_, edge) => setHoveredEdge(edge.id)}
        onEdgeMouseLeave={() => setHoveredEdge(undefined)}
        onPaneClick={() => setSelection(undefined)}
        onMove={onMove}
        nodesDraggable
        nodesConnectable
        {...FLOW_PROPS}
      >
        <FlowBackdrop minimap={minimap} />
        <Panel position="bottom-center" className="s3d-tbar-panel">
          <div className="s3d-tbar" role="toolbar" aria-label="Canvas tools">
            <button type="button" className={snap ? "is-on" : ""} aria-pressed={snap} onClick={() => setSnap((v) => !v)} title="Alt bypasses snapping"><Icon name="grid" />Snap to grid</button>
            <button type="button" disabled={!document.layout} onClick={() => { edit("Auto-layout", clearLayout); fit(); }}><Icon name="layout" />Auto-layout</button>
            <button type="button" className={minimap ? "is-on" : ""} aria-pressed={minimap} onClick={() => setMinimap((v) => !v)}><Icon name="map" />Minimap</button>
            <i />
            <ZoomTools zoom={zoom} onFit={fit} />
          </div>
        </Panel>
      </ReactFlow>
    </div>
  );
};

/** The canvas, with its empty state over it until the first part is added. */
export const ExperimentFlow = (props: ExperimentFlowProps & { onOpen: () => void }) => {
  const { onOpen, ...canvas } = props;
  const flow = (
    <ReactFlowProvider>
      <ExperimentCanvas {...canvas} />
    </ReactFlowProvider>
  );
  if (props.experiment.document.parts.length || props.experiment.document.steps?.length) return flow;
  return (
    <div className="s3d-stage-empty">
      <div className="s3d-glass-card">
        <div className="s3d-empty-title">Build your experiment</div>
        <p>Add parts from the library in the order they run. Each part brings the equipment it needs, and the Studio plays the experiment as you build it.</p>
        <button type="button" className="s3d-button s3d-button--primary" onClick={onOpen}>Open an example</button>
      </div>
      {flow}
    </div>
  );
};
