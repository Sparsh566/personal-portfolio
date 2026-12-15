"use client";

import { useMemo, useState } from "react";
import { ArchitectureDiagramData, ArchitectureLayer, ArchitectureNode } from "@/types";

interface InteractiveArchitectureDiagramProps {
  projectTitle: string;
  diagram: ArchitectureDiagramData;
}

const LAYER_META: Record<
  ArchitectureLayer,
  { label: string; color: string; bg: string }
> = {
  client: { label: "CLIENT / UI", color: "#818cf8", bg: "#0f1024" },
  external: { label: "INPUT / EXTERNAL", color: "#38bdf8", bg: "#081724" },
  api: { label: "CORE SERVICE / API", color: "#6366f1", bg: "#0e1026" },
  ai: { label: "AI / ML ENGINE", color: "#ff003f", bg: "#1c0910" },
  data: { label: "DATA / VECTOR STORE", color: "#10b981", bg: "#071a13" },
  infra: { label: "CLOUD / INFRA", color: "#f59e0b", bg: "#1c1507" },
};

const COLUMN_GROUPS: ArchitectureLayer[][] = [
  ["client", "external"],
  ["api"],
  ["ai"],
  ["data", "infra"],
];

interface PositionedNode extends ArchitectureNode {
  x: number;
  y: number;
  w: number;
  h: number;
}

function truncateText(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 3)}...`;
}

export function InteractiveArchitectureDiagram({
  projectTitle,
  diagram,
}: InteractiveArchitectureDiagramProps) {
  const nodes = useMemo(() => diagram.nodes || [], [diagram.nodes]);
  const edges = useMemo(() => diagram.edges || [], [diagram.edges]);

  const [selectedId, setSelectedId] = useState<string | null>(
    nodes[0]?.id ?? null
  );
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const activeId = hoveredId ?? selectedId ?? nodes[0]?.id ?? null;

  const layout = useMemo(() => {
    const columns = COLUMN_GROUPS.map((layers) =>
      nodes.filter((n) => layers.includes(n.layer))
    ).filter((col) => col.length > 0);

    // Fallback if layers didn't match groups
    const activeColumns = columns.length > 0 ? columns : [nodes];
    const colCount = Math.max(activeColumns.length, 1);
    const maxRows = Math.max(...activeColumns.map((c) => c.length), 1);

    const svgWidth = 960;
    const nodeW = 196;
    const nodeH = 74;
    const rowGap = 32;
    const padY = 44;
    const svgHeight = Math.max(300, padY * 2 + maxRows * nodeH + Math.max(0, maxRows - 1) * rowGap);

    const usableW = svgWidth - 80;
    const colStep = colCount === 1 ? 0 : (usableW - nodeW) / (colCount - 1);

    const positioned: PositionedNode[] = [];
    activeColumns.forEach((col, cIdx) => {
      const colHeight = col.length * nodeH + Math.max(0, col.length - 1) * rowGap;
      const startY = (svgHeight - colHeight) / 2;
      const x = colCount === 1 ? (svgWidth - nodeW) / 2 : 40 + cIdx * colStep;

      col.forEach((node, rIdx) => {
        positioned.push({
          ...node,
          x,
          y: startY + rIdx * (nodeH + rowGap),
          w: nodeW,
          h: nodeH,
        });
      });
    });

    const nodeMap = new Map(positioned.map((n) => [n.id, n]));
    return { svgWidth, svgHeight, positioned, nodeMap };
  }, [nodes]);

  const activeNode =
    layout.nodeMap.get(activeId || "") || layout.positioned[0] || null;

  const activeEdges = useMemo(() => {
    if (!activeNode) return { incoming: [], outgoing: [] };
    return {
      incoming: edges.filter((e) => e.to === activeNode.id),
      outgoing: edges.filter((e) => e.from === activeNode.id),
    };
  }, [activeNode, edges]);

  if (nodes.length === 0) {
    return null;
  }

  return (
    <div className="bg-[#050508] border border-[#1a1c2e] p-5 sm:p-7 telemetry-bracket space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#1a1c2e] pb-4">
        <div>
          <span className="font-mono text-xs text-[#818cf8] uppercase font-bold tracking-wider">
            INTERACTIVE SYSTEM ARCHITECTURE
          </span>
          <h2 className="text-xl font-bold text-[#f8fafc] mt-1">
            {projectTitle} Component &amp; Data Flow
          </h2>
        </div>
        <span className="font-mono text-[11px] text-[#9496a8]">
          CLICK OR FOCUS ANY NODE TO INSPECT RESPONSIBILITIES &amp; DATA FLOWS
        </span>
      </div>

      {/* Desktop SVG Diagram */}
      <div className="hidden md:block bg-[#030306] border border-[#1a1c2e] p-3 overflow-hidden">
        <svg
          viewBox={`0 0 ${layout.svgWidth} ${layout.svgHeight}`}
          role="img"
          aria-label={`System architecture diagram for ${projectTitle}`}
          className="w-full h-auto select-none"
        >
          <defs>
            <marker
              id="arch-arrow-default"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#475569" />
            </marker>
            <marker
              id="arch-arrow-active"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#818cf8" />
            </marker>
          </defs>

          {/* Subtle Blueprint Grid */}
          <rect
            x="0"
            y="0"
            width={layout.svgWidth}
            height={layout.svgHeight}
            fill="#030306"
          />

          {/* Connector Edges */}
          {edges.map((edge, idx) => {
            const from = layout.nodeMap.get(edge.from);
            const to = layout.nodeMap.get(edge.to);
            if (!from || !to) return null;

            const isConnected =
              activeNode &&
              (edge.from === activeNode.id || edge.to === activeNode.id);

            const forward = to.x >= from.x;
            const startX = forward ? from.x + from.w : from.x;
            const startY = from.y + from.h / 2;
            const endX = forward ? to.x : to.x + to.w;
            const endY = to.y + to.h / 2;

            const dx = Math.max(48, Math.abs(endX - startX) * 0.45);
            const c1X = forward ? startX + dx : startX - dx;
            const c2X = forward ? endX - dx : endX + dx;
            const d = `M ${startX} ${startY} C ${c1X} ${startY}, ${c2X} ${endY}, ${endX} ${endY}`;

            const midX = (startX + endX) / 2;
            const midY = (startY + endY) / 2 - (idx % 2 === 0 ? 7 : -12);

            return (
              <g key={`${edge.from}-${edge.to}-${idx}`}>
                <path
                  d={d}
                  fill="none"
                  stroke={isConnected ? "#818cf8" : "#2b2e4a"}
                  strokeWidth={isConnected ? 2.2 : 1.3}
                  strokeOpacity={isConnected ? 0.95 : 0.6}
                  markerEnd={
                    isConnected
                      ? "url(#arch-arrow-active)"
                      : "url(#arch-arrow-default)"
                  }
                />
                {edge.label && (
                  <text
                    x={midX}
                    y={midY}
                    textAnchor="middle"
                    fill={isConnected ? "#cbd5e1" : "#64748b"}
                    fontSize="10"
                    fontFamily="monospace"
                  >
                    {truncateText(edge.label, 24)}
                  </text>
                )}
              </g>
            );
          })}

          {/* Component Nodes */}
          {layout.positioned.map((node) => {
            const meta = LAYER_META[node.layer] ?? LAYER_META.api;
            const isSelected = activeNode?.id === node.id;

            return (
              <g
                key={node.id}
                role="button"
                tabIndex={0}
                aria-label={`${node.label} (${meta.label})`}
                aria-pressed={isSelected}
                onClick={() => setSelectedId(node.id)}
                onMouseEnter={() => setHoveredId(node.id)}
                onMouseLeave={() => setHoveredId(null)}
                onFocus={() => setSelectedId(node.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedId(node.id);
                  }
                }}
                style={{ cursor: "pointer", outline: "none" }}
              >
                <rect
                  x={node.x}
                  y={node.y}
                  width={node.w}
                  height={node.h}
                  fill={isSelected ? meta.bg : "#07080f"}
                  stroke={isSelected ? meta.color : "#1e2238"}
                  strokeWidth={isSelected ? 2 : 1.2}
                />
                <rect
                  x={node.x}
                  y={node.y}
                  width="4"
                  height={node.h}
                  fill={meta.color}
                />
                <text
                  x={node.x + 14}
                  y={node.y + 20}
                  fill={meta.color}
                  fontSize="9"
                  fontWeight="bold"
                  fontFamily="monospace"
                >
                  {meta.label}
                </text>
                <text
                  x={node.x + 14}
                  y={node.y + 42}
                  fill="#f8fafc"
                  fontSize="13"
                  fontWeight="bold"
                  fontFamily="sans-serif"
                >
                  {truncateText(node.label, 22)}
                </text>
                {node.tech && (
                  <text
                    x={node.x + 14}
                    y={node.y + 60}
                    fill="#9496a8"
                    fontSize="10"
                    fontFamily="monospace"
                  >
                    {truncateText(node.tech, 24)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Mobile / Compact Interactive Node Selector */}
      <div className="md:hidden space-y-2">
        {nodes.map((node, idx) => {
          const meta = LAYER_META[node.layer] ?? LAYER_META.api;
          const isSelected = activeNode?.id === node.id;
          return (
            <button
              key={node.id}
              type="button"
              onClick={() => setSelectedId(node.id)}
              className={`w-full text-left p-3.5 border transition-colors cursor-pointer ${
                isSelected
                  ? "bg-[#0a0b16] border-[#6366f1]"
                  : "bg-[#0a0b12] border-[#1a1c2e]"
              }`}
            >
              <div className="flex items-center justify-between font-mono text-[10px] mb-1">
                <span style={{ color: meta.color }} className="font-bold">
                  0{idx + 1} {"//"} {meta.label}
                </span>
                {node.tech && <span className="text-[#9496a8]">{node.tech}</span>}
              </div>
              <div className="text-sm font-bold text-[#f8fafc]">{node.label}</div>
            </button>
          );
        })}
      </div>

      {/* Active Node Inspector Panel */}
      {activeNode && (
        <div className="bg-[#0a0b12] border border-[#1a1c2e] p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1a1c2e] pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="px-2 py-0.5 font-mono text-[10px] font-bold border"
                style={{
                  color: LAYER_META[activeNode.layer]?.color || "#818cf8",
                  borderColor: `${LAYER_META[activeNode.layer]?.color || "#818cf8"}66`,
                  backgroundColor: `${LAYER_META[activeNode.layer]?.color || "#818cf8"}18`,
                }}
              >
                {LAYER_META[activeNode.layer]?.label || activeNode.layer.toUpperCase()}
              </span>
              <h3 className="text-base font-bold text-[#f8fafc]">{activeNode.label}</h3>
            </div>
            {activeNode.tech && (
              <span className="font-mono text-xs text-[#10b981]">{activeNode.tech}</span>
            )}
          </div>

          <p className="text-sm text-[#cbd5e1] leading-relaxed">{activeNode.summary}</p>

          {(activeEdges.incoming.length > 0 || activeEdges.outgoing.length > 0) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 font-mono text-xs">
              <div className="bg-[#050508] border border-[#1a1c2e] p-3 space-y-1.5">
                <span className="text-[10px] text-[#9496a8] uppercase block font-bold">
                  RECEIVES INPUT FROM
                </span>
                {activeEdges.incoming.length === 0 ? (
                  <span className="text-[11px] text-[#64748b]">Entry / Origin node</span>
                ) : (
                  <ul className="space-y-1">
                    {activeEdges.incoming.map((edge, i) => {
                      const sourceNode = layout.nodeMap.get(edge.from);
                      return (
                        <li key={i} className="text-[11px] text-[#cbd5e1]">
                          <span className="text-[#818cf8] font-bold">
                            {sourceNode?.label || edge.from}
                          </span>
                          {edge.label ? ` (${edge.label})` : ""}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div className="bg-[#050508] border border-[#1a1c2e] p-3 space-y-1.5">
                <span className="text-[10px] text-[#9496a8] uppercase block font-bold">
                  SENDS OUTPUT TO
                </span>
                {activeEdges.outgoing.length === 0 ? (
                  <span className="text-[11px] text-[#64748b]">Terminal / Sink node</span>
                ) : (
                  <ul className="space-y-1">
                    {activeEdges.outgoing.map((edge, i) => {
                      const targetNode = layout.nodeMap.get(edge.to);
                      return (
                        <li key={i} className="text-[11px] text-[#cbd5e1]">
                          <span className="text-[#10b981] font-bold">
                            {targetNode?.label || edge.to}
                          </span>
                          {edge.label ? ` (${edge.label})` : ""}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Accessible Screen-Reader / Text Flow Fallback */}
      <details className="font-mono text-xs text-[#9496a8] border-t border-[#1a1c2e] pt-3">
        <summary className="cursor-pointer hover:text-[#cbd5e1] select-none">
          VIEW TEXT ARCHITECTURE SUMMARY ({nodes.length} COMPONENTS, {edges.length} FLOWS)
        </summary>
        <ul className="mt-3 space-y-1.5 pl-4 list-disc text-[11px] text-[#cbd5e1]">
          {edges.map((edge, idx) => {
            const fromLabel = layout.nodeMap.get(edge.from)?.label || edge.from;
            const toLabel = layout.nodeMap.get(edge.to)?.label || edge.to;
            return (
              <li key={idx}>
                {fromLabel} &rarr; {toLabel}
                {edge.label ? `: ${edge.label}` : ""}
              </li>
            );
          })}
        </ul>
      </details>
    </div>
  );
}
