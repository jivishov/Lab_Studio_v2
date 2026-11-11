import { useCallback, useMemo, useRef, useState, type DragEvent, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { Handle, Panel, Position, ReactFlow, ReactFlowProvider, type Connection, type Node, type NodeProps, type OnNodeDrag } from "@xyflow/react";
import type { ProcessNode } from "../../domain/types";
import { Icon } from "../ui/Icon";
import { ProvenanceChip } from "../ui/ProvenanceChip";
import { removeConnection } from "./draftEdits";
import {
  EDGE_MARKER, EDGE_TYPES, FLOW_PROPS, FlowBackdrop, LONG_TITLE, Thumbs, ZoomTools, edgeIndexUnder, onGrid, useFlowNodeChanges, useFlowPrefs, useFlowView, viewKey,
  type CondEdge,
} from "./flowKit";
import { CONDITION_GLYPH, CONDITION_LABEL, NODE_WIDTH, neighbourAlongEdges, nodeCards, type NodeCard } from "./flowModel";
import { LIBRARY_DRAG_TYPE, readLibraryDrag, type LibraryDrag } from "./libraryDrag";
import type { Studio3DController } from "./useStudio3DDraft";

/**
 * Stage: Flow view (handoff §4.4). React Flow draws the process; every change it makes is one
 * labelled Studio transaction (plan §4.6): dragging a node is `updateProcessNode`, connecting is
 * `addBranchEdge` or a retry, dropping a library step on an edge is `appendTemplateStep` with that
 * edge's anchor. Nothing is edited while the draft is read-only.
 */
/**
 * Stored layouts are in the original Studio's units (its generated grid is 230 × 128 px, sized for
 * its smaller nodes). The Flow view draws them spread to fit 232 px cards and divides back on
 * commit, so a layout edited here reads the same in the original Studio.
 */
const FLOW_SCALE = Object.freeze({ x: 1.3, y: 1.7 });
const toView = (p: { x: number; y: number }) => ({ x: p.x * FLOW_SCALE.x, y: p.y * FLOW_SCALE.y });
const toStored = (p: { x: number; y: number }) => ({ x: p.x / FLOW_SCALE.x, y: p.y / FLOW_SCALE.y });
type CardNode = Node<{ card: NodeCard; compact: boolean; ringIn: boolean }, "card">;
type FrameNode = Node<{ label: string; width: number; height: number }, "frame">;
type FlowNode = CardNode | FrameNode;

const CardNodeView = ({ data, selected }: NodeProps<CardNode>) => {
  const { card, compact, ringIn } = data;
  const classes = ["s3d-node", `s3d-node--${card.type}`, selected ? "is-selected" : "", card.issues ? "has-issue" : ""].filter(Boolean).join(" ");
  const outs = card.type === "decision" ? card.outConditions : [];
  return (
    <div className={classes} style={{ width: NODE_WIDTH }}>
      {card.isStart ? <span className="s3d-node__start"><Icon name="flag" size={11} />START</span> : null}
      <Handle type="target" position={Position.Left} className={`s3d-handle${ringIn ? " is-ring" : ""}`} />
      <div className="s3d-node__head">
        <span className="s3d-node__icon"><Icon name={card.icon} size={14} /></span>
        <span className="s3d-eyebrow s3d-node__eyebrow">{card.eyebrow}</span>
        {card.issues ? <span className="s3d-chip s3d-chip--err" title={`${card.issues} issue${card.issues === 1 ? "" : "s"}`}><Icon name="warn" size={12} />{card.issues}</span> : null}
        {card.hasHint ? <span title="Has hint text" className="s3d-node__hint"><Icon name="info" size={14} /></span> : null}
      </div>
      <div className="s3d-node__title">{card.title}</div>
      {card.title.length > LONG_TITLE ? <span className="s3d-node__callout" role="tooltip">{card.title}</span> : null}
      {!compact ? <Thumbs definitionIds={card.equipment} /> : null}
      {outs.length ? (
        <div className="s3d-node__outs">
          {outs.map((condition, i) => (
            <div key={`${condition}-${i}`}>
              <span>{CONDITION_LABEL[condition]}{CONDITION_GLYPH[condition] ? <Icon name={CONDITION_GLYPH[condition]!} size={11} /> : null}</span>
              <Handle type="source" id={`out-${i}`} position={Position.Right} className="s3d-handle s3d-handle--out" style={{ top: "auto", right: -18 }} />
            </div>
          ))}
        </div>
      ) : null}
      {!compact ? (
        <div className="s3d-node__chips">
          {card.inputRole ? <ProvenanceChip kind={card.inputRole === "teacherConfiguration" ? "teacher" : "entry"} studio /> : null}
          {card.type === "observation" ? <span className="s3d-chip s3d-chip--neutral"><Icon name="book" size={12} />Notebook</span> : null}
          {card.type === "calculation" ? (
            <span className="s3d-chip s3d-chip--neutral"><Icon name="equals" size={12} />{card.tolerance !== undefined ? <>Tolerance <span className="s3d-mono">±&#8201;{card.tolerance}</span></> : "Tolerance"}</span>
          ) : null}
          {card.validation.map((type) => <span key={type} className="s3d-chip s3d-chip--neutral s3d-mono">{type}</span>)}
          {card.evidence.length ? <span className="s3d-chip s3d-chip--outline" title={card.evidence.join(", ")}>Evidence · {card.evidence.length}</span> : null}
        </div>
      ) : null}
      {outs.length ? null : <Handle type="source" position={Position.Right} className="s3d-handle s3d-handle--out" />}
    </div>
  );
};

const FrameNodeView = ({ data }: NodeProps<FrameNode>) => (
  <div className="s3d-group-frame" style={{ width: data.width, height: data.height }} aria-hidden="true">
    <span>From: {data.label}</span>
  </div>
);

const nodeTypes = { card: CardNodeView, frame: FrameNodeView };

export interface FlowViewProps {
  studio: Studio3DController;
  onInspect: () => void;
  onAddFromLibrary: (item: LibraryDrag, anchor?: { anchorNodeId: string; placement: "after" }) => void;
  onToast: (text: string, action?: { label: string; run: () => void }) => void;
  /** The edge a library step is over while it is dragged, for the inspector's "Adding a step" (frame S2). */
  onHotEdge?: (edgeIndex: number | undefined) => void;
  focusVersion: number;
}

/** Only steps and techniques go on the Flow; equipment belongs on the Starting bench (§4.3). */
const acceptsDrag = (types: readonly string[]) =>
  types.includes(`${LIBRARY_DRAG_TYPE}+step`) || types.includes(`${LIBRARY_DRAG_TYPE}+technique`);

const FlowCanvas = ({ studio, onInspect, onAddFromLibrary, onToast, onHotEdge, focusVersion }: FlowViewProps) => {
  const { draft, readiness, selection, setSelection, readOnly, commit } = studio;
  const wrapRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<"select" | "connect">("select");
  const { snap, setSnap, minimap, setMinimap, compact, setCompact } = useFlowPrefs();
  const [hotEdge, setHotEdgeState] = useState<number>();
  const [hoveredEdge, setHoveredEdge] = useState<string>();
  const [connectFrom, setConnectFrom] = useState<string>();
  const [connectMenu, setConnectMenu] = useState<{ from: string; to: string; x: number; y: number }>();
  const { sizes, dragPositions, onNodesChange, endDrag } = useFlowNodeChanges();
  const handleDrag = useRef(false);

  const hotRef = useRef<number | undefined>(undefined);
  const setHotEdge = (index: number | undefined) => {
    if (hotRef.current === index) return;
    hotRef.current = index;
    setHotEdgeState(index);
    onHotEdge?.(index);
  };

  const cards = useMemo(() => nodeCards(draft, readiness.diagnostics), [draft, readiness.diagnostics]);
  const selectedNodeId = selection?.kind === "node" ? selection.id : undefined;
  const titleOf = useCallback((id: string) => draft.process.nodes.find((n) => n.id === id)?.title ?? id, [draft.process.nodes]);

  const nodes = useMemo<FlowNode[]>(() => {
    const cardNodes: CardNode[] = cards.map((card) => ({
      id: card.id,
      type: "card",
      position: dragPositions[card.id] ?? toView(card.position),
      ...(sizes[card.id] ? { measured: sizes[card.id] } : {}),
      data: { card, compact, ringIn: Boolean(connectFrom && connectFrom !== card.id) },
      selected: selectedNodeId === card.id,
      draggable: !readOnly,
      connectable: !readOnly,
      ariaLabel: `${card.eyebrow}: ${card.title}`,
    }));
    // Flattened experiment drafts (D8 a): faint, read-only frames around each source technique.
    const frames: FrameNode[] = [];
    const groups = new Map<string, NodeCard[]>();
    for (const card of cards) if (card.sourceTechniqueId) groups.set(card.sourceTechniqueId, [...(groups.get(card.sourceTechniqueId) ?? []), card]);
    for (const [techniqueId, members] of groups) {
      const xs = members.map((m) => (dragPositions[m.id] ?? toView(m.position)).x);
      const ys = members.map((m) => (dragPositions[m.id] ?? toView(m.position)).y);
      const x = Math.min(...xs) - 20;
      const y = Math.min(...ys) - 22;
      const technique = draft.techniques.find((t) => t.id === techniqueId);
      frames.push({
        id: `frame:${techniqueId}`, type: "frame", position: { x, y }, draggable: false, selectable: false, connectable: false, focusable: false, zIndex: -1,
        data: { label: technique?.title ?? techniqueId, width: Math.max(...xs) - x + NODE_WIDTH + 20, height: Math.max(...ys) - y + 170 },
        measured: { width: Math.max(...xs) - x + NODE_WIDTH + 20, height: Math.max(...ys) - y + 170 },
      });
    }
    return [...frames, ...cardNodes];
  }, [cards, compact, connectFrom, dragPositions, draft.techniques, readOnly, selectedNodeId, sizes]);

  // Fit once React Flow has measured the cards, and again when steps are added or the draft changes.
  const { flow, zoom, fit, frame, onMove } = useFlowView(`${draft.process.nodes.length}:${focusVersion}`);

  const edges = useMemo<CondEdge[]>(() => draft.process.edges.map((edge, index) => {
    const decisionOuts = draft.process.nodes.find((n) => n.id === edge.from)?.type === "decision"
      ? draft.process.edges.filter((e) => e.from === edge.from) : undefined;
    const id = `edge-${index}`;
    return {
      id,
      source: edge.from,
      target: edge.to,
      ...(decisionOuts ? { sourceHandle: `out-${decisionOuts.indexOf(edge)}` } : {}),
      type: "condition",
      selected: selection?.kind === "edge" && selection.index === index,
      markerEnd: EDGE_MARKER,
      data: {
        condition: edge.condition.type,
        label: edge.label,
        hot: hotEdge === index,
        hovered: hoveredEdge === id,
        selfLoop: edge.from === edge.to,
        ...(hotEdge === index ? { insertText: `Release to insert between “${titleOf(edge.from)}” and “${titleOf(edge.to)}”` } : {}),
      },
    };
  }), [draft.process.edges, draft.process.nodes, hotEdge, hoveredEdge, selection, titleOf]);

  const setLayout = (node: ProcessNode, x: number, y: number, label: string) => {
    const index = draft.process.nodes.findIndex((n) => n.id === node.id);
    const current = cards[index]?.position ?? { x: 0, y: 0 };
    commit(label, [{ type: "updateProcessNode", node: { ...node, layout: { ...current, ...node.layout, x: Math.round(x), y: Math.round(y) } } }]);
  };

  const onNodeDragStop: OnNodeDrag<FlowNode> = (event, node) => {
    endDrag();
    const processNode = draft.process.nodes.find((n) => n.id === node.id);
    if (!processNode || readOnly) return;
    // Alt bypasses grid snapping (§4.4).
    const stored = toStored(onGrid(node.position, snap, (event as unknown as MouseEvent).altKey));
    setLayout(processNode, stored.x, stored.y, `Move ${processNode.title}`);
  };

  const openConnectMenu = (from: string, to: string, x: number, y: number) => {
    if (readOnly) return;
    setConnectMenu({ from, to, x, y });
  };
  const onConnect = (connection: Connection) => {
    handleDrag.current = false;
    const rect = wrapRef.current?.getBoundingClientRect();
    const target = flow.getInternalNode(connection.target);
    const at = target ? flow.flowToScreenPosition({ x: target.internals.positionAbsolute.x, y: target.internals.positionAbsolute.y }) : { x: 0, y: 0 };
    openConnectMenu(connection.source, connection.target, at.x - (rect?.left ?? 0), at.y - (rect?.top ?? 0) + 20);
  };
  const endConnection = () => { setConnectMenu(undefined); setConnectFrom(undefined); };
  const addBranch = (from: string, to: string) => {
    commit(`Add branch: ${titleOf(from)} → ${titleOf(to)}`, [{ type: "addBranchEdge", from, to }], { selection: { kind: "edge", index: draft.process.edges.length } });
    endConnection();
  };
  const addRetry = (from: string, to: string) => {
    const index = draft.process.edges.length;
    const operations = from === to
      ? [{ type: "addRetryEdge" as const, nodeId: from }]
      : [{ type: "addBranchEdge" as const, from, to },
         { type: "updateProcessEdge" as const, index, edge: { from, to, label: "Retry", condition: { type: "retry" as const } } }];
    commit(from === to ? `Add retry on ${titleOf(from)}` : `Add retry: ${titleOf(from)} → ${titleOf(to)}`, operations, { selection: { kind: "edge", index } });
    endConnection();
  };

  const onNodeClick = (event: React.MouseEvent, node: FlowNode) => {
    if (node.type !== "card") return;
    if ((mode === "connect" || connectFrom) && !readOnly) {
      const from = connectFrom ?? selectedNodeId;
      // The first click (or a click on the source again) chooses where the connection starts.
      if (!from || (!connectFrom && from === node.id)) { setConnectFrom(node.id); setSelection({ kind: "node", id: node.id }); return; }
      const rect = wrapRef.current?.getBoundingClientRect();
      openConnectMenu(from, node.id, event.clientX - (rect?.left ?? 0), event.clientY - (rect?.top ?? 0));
      return;
    }
    setSelection({ kind: "node", id: node.id });
  };

  const removeSelected = () => {
    if (readOnly || !selectedNodeId) return;
    const title = titleOf(selectedNodeId);
    const result = commit(`Delete ${title}`, [{ type: "removeProcessNode", nodeId: selectedNodeId }], { selection: undefined });
    if (result.ok) onToast(`Deleted ${title}.`, { label: "Undo", run: studio.undo });
  };
  const removeEdge = (index: number) => {
    if (readOnly) return;
    if (removeConnection(studio, index)) onToast("Connection deleted.", { label: "Undo", run: studio.undo });
  };

  // Keyboard map (§4.9): only while the canvas has focus (WCAG 2.1.4).
  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("input, textarea, select")) return;
    const key = event.key;
    if (key === "Escape") { endConnection(); setHotEdge(undefined); return; }
    if (viewKey(key, { fit, frame: () => frame(selectedNodeId) })) { event.preventDefault(); return; }
    if (key === "Delete" || key === "Backspace") {
      event.preventDefault();
      if (selection?.kind === "edge") removeEdge(selection.index);
      else removeSelected();
      return;
    }
    if (!selectedNodeId) {
      if (key.startsWith("Arrow") && draft.process.startNodeId) { setSelection({ kind: "node", id: draft.process.startNodeId }); event.preventDefault(); }
      return;
    }
    if (key === "Enter") { event.preventDefault(); onInspect(); return; }
    if ((key === "c" || key === "C") && !readOnly) { setConnectFrom(selectedNodeId); onToast("Choose the step to connect to, or press Esc."); return; }
    if (key.startsWith("Arrow")) {
      event.preventDefault();
      if (event.shiftKey && !readOnly) {
        const node = draft.process.nodes.find((n) => n.id === selectedNodeId)!;
        const at = cards.find((c) => c.id === selectedNodeId)!.position;
        // 8 px on screen (1 px with Alt), in stored units.
        const step = event.altKey ? 1 : 8;
        const dx = (key === "ArrowLeft" ? -step : key === "ArrowRight" ? step : 0) / FLOW_SCALE.x;
        const dy = (key === "ArrowUp" ? -step : key === "ArrowDown" ? step : 0) / FLOW_SCALE.y;
        setLayout(node, at.x + dx, at.y + dy, `Nudge ${node.title}`);
        return;
      }
      const next = neighbourAlongEdges(draft, selectedNodeId, key);
      if (next) setSelection({ kind: "node", id: next });
    }
  };

  // Library drops (§4.4 magnetic editing): over an edge, insert there; elsewhere, after the selection.
  const onDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (readOnly || !acceptsDrag(event.dataTransfer.types)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    setHotEdge(event.dataTransfer.types.includes(`${LIBRARY_DRAG_TYPE}+step`) ? edgeIndexUnder(event.clientX, event.clientY) : undefined);
  };
  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    const item = readLibraryDrag(event.dataTransfer);
    const edgeIndex = hotEdge;
    setHotEdge(undefined);
    if (!item || readOnly || item.kind === "equipment") return;
    event.preventDefault();
    const edge = edgeIndex !== undefined ? draft.process.edges[edgeIndex] : undefined;
    if (edge && item.kind === "template") onAddFromLibrary(item, { anchorNodeId: edge.from, placement: "after" });
    else onAddFromLibrary(item);
  };

  const menuSelf = connectMenu ? connectMenu.from === connectMenu.to : false;

  return (
    <div className="s3d-flowview" ref={wrapRef} onKeyDown={onKeyDown} onDragOver={onDragOver}
      onDragLeave={(e) => { if (!wrapRef.current?.contains(e.relatedTarget as globalThis.Node | null)) setHotEdge(undefined); }} onDrop={onDrop}
      tabIndex={0} role="application" aria-roledescription="process flow" aria-label="Process flow. Arrow keys move along the connections; Enter opens the step.">
      <ReactFlow<FlowNode, CondEdge>
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={EDGE_TYPES}
        onNodesChange={onNodesChange}
        onNodeDragStop={onNodeDragStop}
        onNodeClick={onNodeClick}
        onEdgeClick={(_, edge) => setSelection({ kind: "edge", index: Number(edge.id.slice(5)) })}
        onEdgeMouseEnter={(_, edge) => setHoveredEdge(edge.id)}
        onEdgeMouseLeave={() => setHoveredEdge(undefined)}
        onPaneClick={() => { setSelection(undefined); endConnection(); }}
        onConnectStart={(_, params) => {
          // Dragging from an out-handle lights the compatible in-handles (§4.4).
          if (readOnly || !params.nodeId) return;
          handleDrag.current = true;
          setConnectFrom(params.nodeId);
        }}
        onConnectEnd={() => {
          if (handleDrag.current) { handleDrag.current = false; setConnectFrom(undefined); }
        }}
        onConnect={onConnect}
        onMove={onMove}
        nodesDraggable={!readOnly}
        nodesConnectable={!readOnly}
        {...FLOW_PROPS}
      >
        <FlowBackdrop minimap={minimap} />
        <Panel position="bottom-center" className="s3d-tbar-panel">
          <div className="s3d-tbar" role="toolbar" aria-label="Flow tools">
            <button type="button" className={mode === "select" ? "is-on" : ""} aria-pressed={mode === "select"} onClick={() => { setMode("select"); endConnection(); }}><Icon name="cursor" />Select</button>
            <button type="button" className={mode === "connect" ? "is-on" : ""} aria-pressed={mode === "connect"} disabled={Boolean(readOnly)} onClick={() => setMode("connect")}><Icon name="link" />Connect</button>
            <i />
            <button type="button" className={snap ? "is-on" : ""} aria-pressed={snap} onClick={() => setSnap((v) => !v)} title="Alt bypasses snapping"><Icon name="grid" />Snap to grid</button>
            <button type="button" disabled={Boolean(readOnly)} onClick={() => { commit("Auto-layout", [{ type: "autoLayoutProcess" }]); fit(); }}><Icon name="layout" />Auto-layout</button>
            <button type="button" className={minimap ? "is-on" : ""} aria-pressed={minimap} onClick={() => setMinimap((v) => !v)}><Icon name="map" />Minimap</button>
            <button type="button" className={compact ? "" : "is-on"} aria-pressed={!compact} onClick={() => setCompact((v) => !v)} title={compact ? "Show full details" : "Show compact cards"}><Icon name="details" />Details</button>
            <i />
            <ZoomTools zoom={zoom} onFit={fit} />
          </div>
        </Panel>
      </ReactFlow>
      {connectMenu ? (
        <div className="s3d-popmenu s3d-connect-menu" role="menu" style={{ left: connectMenu.x, top: connectMenu.y }} aria-label="Connection type">
          {/* A step never branches to itself; a connection back to the same step can only be a retry. */}
          {menuSelf ? null : <button type="button" role="menuitem" onClick={() => addBranch(connectMenu.from, connectMenu.to)}><Icon name="split" />Branch</button>}
          <button type="button" role="menuitem" onClick={() => addRetry(connectMenu.from, connectMenu.to)}><Icon name="retry" />Retry</button>
        </div>
      ) : null}
      {connectFrom && !connectMenu && !handleDrag.current ? <div className="s3d-callout s3d-callout--status">Connecting from “{titleOf(connectFrom)}”. Choose a step, or press Esc.</div> : null}
    </div>
  );
};

export const FlowView = (props: FlowViewProps) => (
  <ReactFlowProvider>
    <FlowCanvas {...props} />
  </ReactFlowProvider>
);
