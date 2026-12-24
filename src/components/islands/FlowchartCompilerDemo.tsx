import { useMemo, useRef, useState } from "react";
import { trackEvent } from "@utils/trackEvent";

type NodeKind = "trigger" | "action" | "decision" | "escalate";

interface GraphNode {
  id: string;
  cell: string;
  label: string;
  kind: NodeKind;
  x: number;
  y: number;
  tool?: string;
}

interface GraphEdge {
  from: string;
  to: string;
  condition?: string;
}

interface SimulationScenario {
  id: string;
  title: string;
  email: string;
  isRefund: boolean;
  withinWindow?: boolean;
  refundAmount?: number;
}

const NODE_W = 132;
const NODE_H = 42;

const INITIAL_NODES: GraphNode[] = [
  {
    id: "N1",
    cell: "F1",
    label: "Email Received",
    kind: "trigger",
    x: 240,
    y: 30,
    tool: "gmail.on_message",
  },
  {
    id: "N2",
    cell: "F5",
    label: "Refund request?",
    kind: "decision",
    x: 240,
    y: 108,
  },
  {
    id: "N3",
    cell: "C10",
    label: "Within 30 days?",
    kind: "decision",
    x: 145,
    y: 196,
  },
  {
    id: "N8",
    cell: "H13",
    label: "Tracking / L2 Triage",
    kind: "action",
    x: 375,
    y: 196,
    tool: "support.route_non_refund",
  },
  {
    id: "N4",
    cell: "B13",
    label: "Amount <= $50?",
    kind: "decision",
    x: 92,
    y: 288,
  },
  {
    id: "N7",
    cell: "D13",
    label: "Store Credit / VIP",
    kind: "escalate",
    x: 268,
    y: 288,
    tool: "crm.check_vip_and_route",
  },
  {
    id: "N5",
    cell: "A16",
    label: "Auto-Refund API",
    kind: "action",
    x: 92,
    y: 378,
    tool: "billing.issue_refund",
  },
  {
    id: "N6",
    cell: "C16",
    label: "Escalate to L2",
    kind: "escalate",
    x: 268,
    y: 378,
    tool: "zendesk.escalate_l2",
  },
];

const INITIAL_EDGES: GraphEdge[] = [
  { from: "N1", to: "N2" },
  { from: "N2", to: "N3", condition: "YES" },
  { from: "N2", to: "N8", condition: "NO" },
  { from: "N3", to: "N4", condition: "YES" },
  { from: "N3", to: "N7", condition: "NO" },
  { from: "N4", to: "N5", condition: "YES" },
  { from: "N4", to: "N6", condition: "NO" },
];

const SCENARIOS: SimulationScenario[] = [
  {
    id: "high-value",
    title: "Refund $180 (Day 5)",
    email:
      '"Please refund order #5109 ($180). Purchased 5 days ago, wrong size."',
    isRefund: true,
    withinWindow: true,
    refundAmount: 180,
  },
  {
    id: "low-value",
    title: "Refund $35 (Day 10)",
    email: '"Hi, order #4821 ($35) arrived damaged. Can I get a refund?"',
    isRefund: true,
    withinWindow: true,
    refundAmount: 35,
  },
  {
    id: "non-refund",
    title: "Order Status",
    email: '"Where is my package for order #9921? Tracking has not updated."',
    isRefund: false,
  },
];

function serializeMermaid(nodes: GraphNode[], edges: GraphEdge[]): string {
  const lines = ["flowchart TD"];
  for (const n of nodes) {
    const clean = n.label.replace(/"/g, "'");
    if (n.kind === "decision") {
      lines.push(`  ${n.id}{"${clean}"}`);
    } else if (n.kind === "trigger") {
      lines.push(`  ${n.id}(["${clean}"])`);
    } else {
      lines.push(`  ${n.id}["${clean}"]`);
    }
  }
  for (const e of edges) {
    if (e.condition) {
      lines.push(`  ${e.from} -->|${e.condition}| ${e.to}`);
    } else {
      lines.push(`  ${e.from} --> ${e.to}`);
    }
  }
  return lines.join("\n");
}

function parseMermaidUpdates(
  text: string,
  prevNodes: GraphNode[]
): { nodes: GraphNode[]; edges: GraphEdge[]; error: string | null } {
  const nodeMap = new Map<string, GraphNode>();
  for (const n of prevNodes) {
    nodeMap.set(n.id, { ...n });
  }

  const parsedEdges: GraphEdge[] = [];
  const lines = text
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(l => l && !l.startsWith("flowchart") && !l.startsWith("graph"));

  const nodeRegex =
    /^([A-Za-z0-9_]+)\s*(?:\(\["([^"]+)"\]\)|\{"([^"]+)"\}|\["([^"]+)"\])$/;
  const edgeRegex =
    /^([A-Za-z0-9_]+)\s*-->\s*(?:\|([^|]+)\|\s*)?([A-Za-z0-9_]+)$/;

  for (const line of lines) {
    const eMatch = line.match(edgeRegex);
    if (eMatch) {
      parsedEdges.push({
        from: eMatch[1],
        to: eMatch[3],
        condition: eMatch[2]?.trim(),
      });
      continue;
    }
    const nMatch = line.match(nodeRegex);
    if (nMatch) {
      const id = nMatch[1];
      const existing = nodeMap.get(id);
      if (!existing) continue;
      const label = nMatch[2] ?? nMatch[3] ?? nMatch[4] ?? existing.label;
      nodeMap.set(id, { ...existing, label });
    }
  }

  if (parsedEdges.length === 0) {
    return {
      nodes: prevNodes,
      edges: INITIAL_EDGES,
      error: "Keep at least one edge (e.g. N1 --> N2) to render arrows.",
    };
  }

  return {
    nodes: Array.from(nodeMap.values()),
    edges: parsedEdges,
    error: null,
  };
}

export default function FlowchartCompilerDemo() {
  const [nodes, setNodes] = useState<GraphNode[]>(INITIAL_NODES);
  const [edges, setEdges] = useState<GraphEdge[]>(INITIAL_EDGES);
  const [selectedId, setSelectedId] = useState<string>("N4");
  const [rightTab, setRightTab] = useState<"mermaid" | "json" | "checks">(
    "mermaid"
  );
  const [mermaidText, setMermaidText] = useState<string>(() =>
    serializeMermaid(INITIAL_NODES, INITIAL_EDGES)
  );
  const [parseError, setParseError] = useState<string | null>(null);
  const [activeScenarioId, setActiveScenarioId] =
    useState<string>("high-value");
  const tracked = useRef(false);

  const selectedNode = nodes.find(n => n.id === selectedId) ?? nodes[0];
  const activeScenario =
    SCENARIOS.find(s => s.id === activeScenarioId) ?? SCENARIOS[0];

  const liveRefundCap = useMemo(() => {
    const n4 = nodes.find(n => n.id === "N4");
    const match = n4?.label.match(/\$(\d+(?:\.\d+)?)/);
    return match ? Number(match[1]) : 50;
  }, [nodes]);

  const activeTrace = useMemo(() => {
    if (!activeScenario.isRefund) {
      return {
        nodes: ["N1", "N2", "N8"],
        outcome:
          "Non-refund path: agent routes directly to tracking / L2 triage.",
      };
    }
    const amt = activeScenario.refundAmount ?? 0;
    if (amt <= liveRefundCap) {
      return {
        nodes: ["N1", "N2", "N3", "N4", "N5"],
        outcome: `Within live $${liveRefundCap} cap ($${amt} <= $${liveRefundCap}) → calls billing.issue_refund().`,
      };
    }
    return {
      nodes: ["N1", "N2", "N3", "N4", "N6"],
      outcome: `Exceeds live $${liveRefundCap} cap ($${amt} > $${liveRefundCap}) → drafts L2 escalation ticket.`,
    };
  }, [activeScenario, liveRefundCap]);

  const activeEdgeKeys = useMemo(() => {
    const set = new Set<string>();
    for (let i = 0; i < activeTrace.nodes.length - 1; i++) {
      set.add(`${activeTrace.nodes[i]}->${activeTrace.nodes[i + 1]}`);
    }
    return set;
  }, [activeTrace]);

  const compiledJson = useMemo(() => {
    return JSON.stringify(
      {
        schema_version: "1.0",
        source: "Google Sheets ('flowchart sample')",
        entry_node: "N1",
        nodes: nodes.map(n => ({
          id: n.id,
          cell: n.cell,
          type: n.kind,
          instruction: n.label,
          ...(n.tool ? { tool: n.tool } : {}),
          next: edges
            .filter(e => e.from === n.id)
            .map(e => ({
              ...(e.condition ? { when: e.condition } : {}),
              target: e.to,
            })),
        })),
      },
      null,
      2
    );
  }, [nodes, edges]);

  const validationChecks = useMemo(() => {
    const decisionNodes = nodes.filter(n => n.kind === "decision");
    const incompleteDecisions = decisionNodes.filter(d => {
      const out = edges.filter(e => e.from === d.id);
      const conds = new Set(out.map(e => e.condition?.toUpperCase()));
      return !(conds.has("YES") && conds.has("NO"));
    });

    const targets = new Set(edges.map(e => e.to));
    const orphans = nodes.filter(n => n.id !== "N1" && !targets.has(n.id));

    return [
      {
        name: "Every decision node has YES and NO edges",
        ok: incompleteDecisions.length === 0,
        detail:
          incompleteDecisions.length === 0
            ? `${decisionNodes.length} decision nodes verified.`
            : `Missing branch on: ${incompleteDecisions.map(n => n.id).join(", ")}`,
      },
      {
        name: "No unreachable / orphaned nodes",
        ok: orphans.length === 0,
        detail:
          orphans.length === 0
            ? `All ${nodes.length} nodes reachable from N1.`
            : `Unreachable: ${orphans.map(n => n.id).join(", ")}`,
      },
    ];
  }, [nodes, edges]);

  function handleNodeLabelChange(newLabel: string) {
    const updated = nodes.map(n =>
      n.id === selectedNode.id ? { ...n, label: newLabel } : n
    );
    setNodes(updated);
    setMermaidText(serializeMermaid(updated, edges));
    setParseError(null);
  }

  function handleMermaidEdit(nextText: string) {
    setMermaidText(nextText);
    const parsed = parseMermaidUpdates(nextText, nodes);
    setParseError(parsed.error);
    if (!parsed.error) {
      setNodes(parsed.nodes);
      setEdges(parsed.edges);
    }
  }

  function handleReset() {
    setNodes(INITIAL_NODES);
    setEdges(INITIAL_EDGES);
    setMermaidText(serializeMermaid(INITIAL_NODES, INITIAL_EDGES));
    setParseError(null);
    setSelectedId("N4");
    setActiveScenarioId("high-value");
  }

  const nodeById = useMemo(() => new Map(nodes.map(n => [n.id, n])), [nodes]);

  return (
    <div
      onClickCapture={() => {
        if (!tracked.current) {
          tracked.current = true;
          trackEvent("sandbox_interacted", { sandbox: "flowchart_compiler" });
        }
      }}
      className="not-prose my-8 border border-skin-line bg-skin-card bg-opacity-30 p-4 sm:p-5"
    >
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-skin-line pb-3">
        <div>
          <div className="font-mono text-xs text-skin-accent">
            Interactive dual-view demo · edit either side
          </div>
          <div className="font-serif text-lg font-semibold text-skin-base">
            Visual Flowchart ↔ Synced Mermaid / JSON Graph
          </div>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="border border-skin-line px-2 py-1 font-mono text-xs text-skin-base hover:border-skin-accent"
        >
          Reset
        </button>
      </div>

      {/* Simulation Bar */}
      <div className="mb-4 border border-skin-line bg-skin-fill p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs font-semibold text-skin-base">
            Simulate email (live cap: ${liveRefundCap}):
          </span>
          <div className="flex flex-wrap gap-1.5">
            {SCENARIOS.map(sc => (
              <button
                key={sc.id}
                type="button"
                onClick={() => setActiveScenarioId(sc.id)}
                className={`border px-2 py-1 font-mono text-xs transition-colors ${
                  sc.id === activeScenarioId
                    ? "border-skin-accent bg-skin-accent text-skin-inverted"
                    : "border-skin-line bg-skin-card bg-opacity-30 text-skin-base hover:border-skin-accent"
                }`}
              >
                {sc.title}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-0.5 border-t border-skin-line pt-2 text-xs">
          <div className="italic opacity-80">{activeScenario.email}</div>
          <div className="font-mono text-skin-accent">
            {activeTrace.outcome}
          </div>
        </div>
      </div>

      {/* Split Pane */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Left: Real SVG Flowchart */}
        <div className="flex flex-col border border-skin-line bg-skin-fill p-3">
          <div className="mb-2 flex items-center justify-between border-b border-skin-line pb-2">
            <span className="font-mono text-xs font-semibold text-skin-base">
              Visual Flowchart (click any box)
            </span>
            <span className="font-mono text-[11px] opacity-70">
              Active path highlighted
            </span>
          </div>

          <div className="overflow-x-auto">
            <svg
              viewBox="0 0 465 420"
              style={{ fill: "none" }}
              className="mx-auto block h-auto w-full max-w-[465px] select-none"
              role="img"
              aria-label="Interactive customer support refund flowchart"
            >
              <defs>
                <marker
                  id="arrow-muted"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path
                    d="M 0 1 L 10 5 L 0 9 z"
                    fill="rgba(var(--color-text-base), 0.45)"
                  />
                </marker>
                <marker
                  id="arrow-active"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path
                    d="M 0 1 L 10 5 L 0 9 z"
                    fill="rgb(var(--color-accent))"
                  />
                </marker>
              </defs>

              {/* Edges with drawn arrows + YES/NO labels */}
              {edges.map(edge => {
                const from = nodeById.get(edge.from);
                const to = nodeById.get(edge.to);
                if (!from || !to) return null;

                const isActive = activeEdgeKeys.has(`${edge.from}->${edge.to}`);
                const x1 = from.x;
                const y1 = from.y + NODE_H / 2;
                const x2 = to.x;
                const y2 = to.y - NODE_H / 2;
                const midY = (y1 + y2) / 2;
                const d =
                  x1 === x2
                    ? `M ${x1} ${y1} L ${x2} ${y2 - 2}`
                    : `M ${x1} ${y1} L ${x1} ${midY} L ${x2} ${midY} L ${x2} ${y2 - 2}`;

                const labelX = x1 === x2 ? x1 + 18 : (x1 + x2) / 2;
                const labelY = x1 === x2 ? midY : midY - 6;

                return (
                  <g key={`${edge.from}-${edge.to}-${edge.condition ?? ""}`}>
                    <path
                      d={d}
                      fill="none"
                      stroke={
                        isActive
                          ? "rgb(var(--color-accent))"
                          : "rgba(var(--color-text-base), 0.35)"
                      }
                      strokeWidth={isActive ? 2.2 : 1.3}
                      markerEnd={
                        isActive ? "url(#arrow-active)" : "url(#arrow-muted)"
                      }
                    />
                    {edge.condition && (
                      <g>
                        <rect
                          x={labelX - 16}
                          y={labelY - 8}
                          width={32}
                          height={15}
                          rx={2}
                          fill={
                            isActive
                              ? "rgb(var(--color-accent))"
                              : "rgb(var(--color-card))"
                          }
                          stroke={
                            isActive ? "none" : "rgb(var(--color-border))"
                          }
                          strokeWidth={isActive ? 0 : 1}
                        />
                        <text
                          x={labelX}
                          y={labelY + 3}
                          textAnchor="middle"
                          fill={
                            isActive
                              ? "rgb(var(--color-fill))"
                              : "rgb(var(--color-text-base))"
                          }
                          className="font-mono text-[9px] font-bold"
                        >
                          {edge.condition}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}

              {/* Interactive SVG Nodes */}
              {nodes.map(node => {
                const isSelected = node.id === selectedNode.id;
                const inTrace = activeTrace.nodes.includes(node.id);
                const rx =
                  node.kind === "trigger"
                    ? 18
                    : node.kind === "decision"
                      ? 2
                      : 5;

                const boxFill = isSelected
                  ? "rgba(var(--color-accent), 0.16)"
                  : inTrace
                    ? "rgb(var(--color-card))"
                    : "rgb(var(--color-fill))";
                const boxStroke =
                  isSelected || inTrace
                    ? "rgb(var(--color-accent))"
                    : "rgb(var(--color-border))";

                return (
                  <g
                    key={node.id}
                    onClick={() => setSelectedId(node.id)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={node.x - NODE_W / 2}
                      y={node.y - NODE_H / 2}
                      width={NODE_W}
                      height={NODE_H}
                      rx={rx}
                      fill={boxFill}
                      stroke={boxStroke}
                      strokeWidth={isSelected ? 2.4 : inTrace ? 1.8 : 1.1}
                      strokeDasharray={
                        node.kind === "decision" && !isSelected
                          ? "4 2"
                          : undefined
                      }
                    />
                    <text
                      x={node.x}
                      y={node.y - 6}
                      textAnchor="middle"
                      fill="rgb(var(--color-accent))"
                      className="font-mono text-[9px] font-semibold"
                    >
                      {node.id} · {node.cell}
                    </text>
                    <text
                      x={node.x}
                      y={node.y + 9}
                      textAnchor="middle"
                      fill="rgb(var(--color-text-base))"
                      className="font-sans text-[11px] font-medium"
                    >
                      {node.label.length > 20
                        ? `${node.label.slice(0, 19)}…`
                        : node.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Minimal Inline Editor */}
          <div className="mt-2 border-t border-skin-line pt-2.5">
            <label className="mb-1 block font-mono text-[11px] opacity-80">
              Edit{" "}
              <strong className="text-skin-accent">{selectedNode.id}</strong>{" "}
              (Cell {selectedNode.cell}) — try changing <code>$50</code> to{" "}
              <code>$200</code>:
            </label>
            <input
              type="text"
              value={selectedNode.label}
              onChange={e => handleNodeLabelChange(e.target.value)}
              aria-label="Edit selected node label"
              className="w-full border border-skin-line bg-skin-fill px-2.5 py-1.5 font-mono text-xs text-skin-base focus:border-skin-accent focus:outline-none"
            />
          </div>
        </div>

        {/* Right: Synced Machine View */}
        <div className="flex flex-col border border-skin-line bg-skin-fill p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-skin-line pb-2">
            <span className="font-mono text-xs font-semibold text-skin-base">
              Machine View (Synced)
            </span>
            <div className="flex gap-1" role="tablist">
              {(["mermaid", "json", "checks"] as const).map(tab => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={rightTab === tab}
                  onClick={() => setRightTab(tab)}
                  className={`border px-2 py-0.5 font-mono text-[11px] uppercase ${
                    rightTab === tab
                      ? "border-skin-accent bg-skin-accent text-skin-inverted"
                      : "border-skin-line text-skin-base hover:border-skin-accent"
                  }`}
                >
                  {tab === "checks" ? "Checks" : tab}
                </button>
              ))}
            </div>
          </div>

          {rightTab === "mermaid" && (
            <div className="flex flex-1 flex-col">
              <textarea
                value={mermaidText}
                onChange={e => handleMermaidEdit(e.target.value)}
                spellCheck={false}
                aria-label="Editable Mermaid graph"
                className="min-h-[340px] flex-1 resize-y border border-skin-line bg-skin-card bg-opacity-30 p-2.5 font-mono text-xs leading-relaxed text-skin-base focus:border-skin-accent focus:outline-none"
              />
              {parseError ? (
                <div className="mt-2 font-mono text-xs text-skin-accent">
                  {parseError}
                </div>
              ) : (
                <div className="mt-2 font-mono text-[11px] opacity-70">
                  Edit any label in quotes (e.g. &quot;Amount &lt;= $200?&quot;)
                  and watch the SVG diagram + active arrow update live.
                </div>
              )}
            </div>
          )}

          {rightTab === "json" && (
            <pre className="max-h-[380px] flex-1 overflow-auto border border-skin-line bg-skin-card bg-opacity-30 p-2.5 font-mono text-[11px] leading-relaxed text-skin-base">
              <code>{compiledJson}</code>
            </pre>
          )}

          {rightTab === "checks" && (
            <div className="space-y-2.5 py-1">
              {validationChecks.map(check => (
                <div
                  key={check.name}
                  className="border border-skin-line bg-skin-card bg-opacity-20 p-2.5"
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-xs font-semibold">
                    <span>{check.name}</span>
                    <span className="text-skin-accent">
                      {check.ok ? "PASS" : "FAIL"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs opacity-80">{check.detail}</p>
                </div>
              ))}
              <p className="pt-1 text-xs opacity-75">
                Delete a <code>YES</code> or <code>NO</code> edge in the Mermaid
                tab to see compile-time validation flag the broken branch before
                an agent hits it.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
