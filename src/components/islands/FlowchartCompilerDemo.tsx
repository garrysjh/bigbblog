import { useMemo, useRef, useState } from "react";
import { trackEvent } from "@utils/trackEvent";

type NodeKind = "trigger" | "action" | "decision" | "escalate";

interface GraphNode {
  id: string;
  cell: string;
  label: string;
  kind: NodeKind;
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
  refundAmount?: number;
  isRefund: boolean;
}

const INITIAL_NODES: GraphNode[] = [
  {
    id: "N1",
    cell: "F1",
    label: "Agent receives Email",
    kind: "trigger",
    tool: "gmail.on_message",
  },
  {
    id: "N2",
    cell: "F3",
    label: "Check content of email",
    kind: "action",
    tool: "llm.extract_intent_and_order",
  },
  {
    id: "N3",
    cell: "F5",
    label: "Contains request for refund?",
    kind: "decision",
  },
  {
    id: "N4",
    cell: "C8",
    label: "Lookup Order ID & purchase date",
    kind: "action",
    tool: "orders.get_by_id",
  },
  {
    id: "N5",
    cell: "I8",
    label: "Classify non-refund intent",
    kind: "action",
    tool: "llm.classify_ticket",
  },
  {
    id: "N6",
    cell: "C10",
    label: "Order within 30-day window?",
    kind: "decision",
  },
  {
    id: "N7",
    cell: "I10",
    label: "Order Status or Login Help?",
    kind: "decision",
  },
  {
    id: "N8",
    cell: "B13",
    label: "Refund amount <= $50?",
    kind: "decision",
  },
  {
    id: "N9",
    cell: "D13",
    label: "Offer store credit or VIP L2 escalation",
    kind: "escalate",
    tool: "crm.check_vip_and_route",
  },
  {
    id: "N10",
    cell: "A16",
    label: "Auto-issue refund via Billing API",
    kind: "action",
    tool: "billing.issue_refund",
  },
  {
    id: "N11",
    cell: "C16",
    label: "Draft refund ticket for L2 approval",
    kind: "escalate",
    tool: "zendesk.escalate_l2",
  },
  {
    id: "N12",
    cell: "H13",
    label: "Send tracking or password reset link",
    kind: "action",
    tool: "support.send_self_serve",
  },
  {
    id: "N13",
    cell: "J13",
    label: "Route to L2 Human Queue (4h SLA)",
    kind: "escalate",
    tool: "zendesk.assign_l2",
  },
];

const INITIAL_EDGES: GraphEdge[] = [
  { from: "N1", to: "N2" },
  { from: "N2", to: "N3" },
  { from: "N3", to: "N4", condition: "YES" },
  { from: "N3", to: "N5", condition: "NO" },
  { from: "N4", to: "N6" },
  { from: "N5", to: "N7" },
  { from: "N6", to: "N8", condition: "YES" },
  { from: "N6", to: "N9", condition: "NO" },
  { from: "N8", to: "N10", condition: "YES" },
  { from: "N8", to: "N11", condition: "NO" },
  { from: "N7", to: "N12", condition: "YES" },
  { from: "N7", to: "N13", condition: "NO" },
];

const SCENARIOS: SimulationScenario[] = [
  {
    id: "auto-refund",
    title: "Refund $35 (Day 10)",
    email:
      '"Hi, I bought order #4821 ten days ago for $35 and it arrived damaged. Can I get a refund?"',
    isRefund: true,
    refundAmount: 35,
  },
  {
    id: "high-value-refund",
    title: "Refund $180 (Day 5)",
    email:
      '"Please refund order #5109 ($180). Purchased last Friday, wrong size."',
    isRefund: true,
    refundAmount: 180,
  },
  {
    id: "order-status",
    title: "Shipping Status",
    email:
      '"Hey, where is my package for order #9921? Tracking has not updated."',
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
  const seenNodeIds = new Set<string>();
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
      seenNodeIds.add(eMatch[1]);
      seenNodeIds.add(eMatch[3]);
      continue;
    }
    const nMatch = line.match(nodeRegex);
    if (nMatch) {
      const id = nMatch[1];
      seenNodeIds.add(id);
      const existing = nodeMap.get(id);
      const label = nMatch[2] ?? nMatch[3] ?? nMatch[4] ?? id;
      const kind: NodeKind = nMatch[2]
        ? "trigger"
        : nMatch[3]
          ? "decision"
          : existing?.kind === "escalate"
            ? "escalate"
            : "action";
      nodeMap.set(id, {
        id,
        cell: existing?.cell ?? "NEW",
        label,
        kind,
        tool: existing?.tool,
      });
    }
  }

  if (parsedEdges.length === 0) {
    return {
      nodes: prevNodes,
      edges: INITIAL_EDGES,
      error: "Keep at least one edge (e.g. N1 --> N2) to render the graph.",
    };
  }

  // Ensure any node referenced only in an edge still exists
  for (const id of seenNodeIds) {
    if (!nodeMap.has(id)) {
      nodeMap.set(id, { id, cell: "NEW", label: id, kind: "action" });
    }
  }

  return {
    nodes: Array.from(nodeMap.values()).filter(n => seenNodeIds.has(n.id)),
    edges: parsedEdges,
    error: null,
  };
}

function buildTopologicalRows(
  nodes: GraphNode[],
  edges: GraphEdge[]
): { label: string; nodeIds: string[] }[] {
  if (nodes.length === 0) return [];
  const depth = new Map<string, number>();
  const entryId = nodes[0].id;
  depth.set(entryId, 0);
  const queue = [entryId];

  while (queue.length > 0) {
    const curr = queue.shift()!;
    const d = depth.get(curr) ?? 0;
    for (const edge of edges.filter(e => e.from === curr)) {
      if (!depth.has(edge.to)) {
        depth.set(edge.to, d + 1);
        queue.push(edge.to);
      }
    }
  }

  const byDepth = new Map<number, string[]>();
  const orphans: string[] = [];

  for (const n of nodes) {
    const d = depth.get(n.id);
    if (d === undefined) {
      orphans.push(n.id);
    } else {
      const bucket = byDepth.get(d) ?? [];
      bucket.push(n.id);
      byDepth.set(d, bucket);
    }
  }

  const stageNames = [
    "Step 1 · Trigger",
    "Step 2 · Intake",
    "Step 3 · Primary Split",
    "Step 4 · Lookup & Classify",
    "Step 5 · Policy Check",
    "Step 6 · Threshold & Routing",
    "Step 7 · Execution",
  ];

  const rows = Array.from(byDepth.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([d, ids]) => ({
      label: stageNames[d] ?? `Step ${d + 1}`,
      nodeIds: ids,
    }));

  if (orphans.length > 0) {
    rows.push({ label: "Unconnected / Added Nodes", nodeIds: orphans });
  }

  return rows;
}

const KIND_BADGE: Record<NodeKind, string> = {
  trigger: "TRIGGER",
  action: "ACTION",
  decision: "DECISION",
  escalate: "ESCALATE",
};

export default function FlowchartCompilerDemo() {
  const [nodes, setNodes] = useState<GraphNode[]>(INITIAL_NODES);
  const [edges, setEdges] = useState<GraphEdge[]>(INITIAL_EDGES);
  const [selectedId, setSelectedId] = useState<string>("N8");
  const [rightTab, setRightTab] = useState<"mermaid" | "json" | "checks">(
    "mermaid"
  );
  const [mermaidText, setMermaidText] = useState<string>(() =>
    serializeMermaid(INITIAL_NODES, INITIAL_EDGES)
  );
  const [parseError, setParseError] = useState<string | null>(null);
  const [activeScenarioId, setActiveScenarioId] = useState<string | null>(
    "high-value-refund"
  );
  const tracked = useRef(false);

  const selectedNode = nodes.find(n => n.id === selectedId) ?? nodes[0];
  const activeScenario = SCENARIOS.find(s => s.id === activeScenarioId) ?? null;

  // Live-evaluate refund threshold from N8.label (Audit S3)
  const liveRefundCap = useMemo(() => {
    const n8 = nodes.find(n => n.id === "N8");
    const match = n8?.label.match(/\$(\d+(?:\.\d+)?)/);
    return match ? Number(match[1]) : 50;
  }, [nodes]);

  const activeTrace = useMemo(() => {
    if (!activeScenario) return null;
    if (!activeScenario.isRefund) {
      return {
        path: ["N1", "N2", "N3", "N5", "N7", "N12"],
        outcome:
          "Non-refund intent classified as Order Status. Agent fetches live tracking and closes ticket.",
      };
    }
    const amount = activeScenario.refundAmount ?? 0;
    const withinCap = amount <= liveRefundCap;
    if (withinCap) {
      return {
        path: ["N1", "N2", "N3", "N4", "N6", "N8", "N10"],
        outcome: `Within live $${liveRefundCap} cap ($${amount} <= $${liveRefundCap}). Agent calls billing.issue_refund() and replies with confirmation.`,
      };
    }
    return {
      path: ["N1", "N2", "N3", "N4", "N6", "N8", "N11"],
      outcome: `Exceeds live $${liveRefundCap} autonomous cap ($${amount} > $${liveRefundCap}). Agent drafts L2 ticket via zendesk.escalate_l2 and sends 24h review notice.`,
    };
  }, [activeScenario, liveRefundCap]);

  // Dynamic BFS rows so newly added Mermaid nodes render automatically (Audit S2)
  const dynamicRows = useMemo(
    () => buildTopologicalRows(nodes, edges),
    [nodes, edges]
  );

  const compiledJson = useMemo(() => {
    return JSON.stringify(
      {
        schema_version: "1.0",
        source: "Google Sheets (Sample Flowchart!A1:J18)",
        compiled_at: "live",
        entry_node: nodes[0]?.id ?? "N1",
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
      const conditions = new Set(out.map(e => e.condition?.toUpperCase()));
      return !(conditions.has("YES") && conditions.has("NO"));
    });

    const referencedTargets = new Set(edges.map(e => e.to));
    const entryId = nodes[0]?.id;
    const orphanNodes = nodes.filter(
      n => n.id !== entryId && !referencedTargets.has(n.id)
    );

    const terminalNodes = nodes.filter(
      n => edges.filter(e => e.from === n.id).length === 0
    );
    const terminalsWithoutTool = terminalNodes.filter(n => !n.tool);

    return [
      {
        name: "All decision nodes have YES and NO branches",
        ok: incompleteDecisions.length === 0,
        detail:
          incompleteDecisions.length === 0
            ? `${decisionNodes.length} decision nodes verified.`
            : `Missing branch on: ${incompleteDecisions.map(n => `${n.id} (${n.cell})`).join(", ")}`,
      },
      {
        name: "No unreachable / orphaned cells",
        ok: orphanNodes.length === 0,
        detail:
          orphanNodes.length === 0
            ? `All ${nodes.length} nodes reachable from ${entryId}.`
            : `Unreachable: ${orphanNodes.map(n => n.id).join(", ")}`,
      },
      {
        name: "Terminal steps bind to an explicit tool or escalation",
        ok: terminalsWithoutTool.length === 0,
        detail:
          terminalsWithoutTool.length === 0
            ? `${terminalNodes.length} terminal nodes mapped to deterministic tools.`
            : `Unmapped terminals: ${terminalsWithoutTool.map(n => n.id).join(", ")}`,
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

  function handleNodeKindChange(newKind: NodeKind) {
    const updated = nodes.map(n =>
      n.id === selectedNode.id ? { ...n, kind: newKind } : n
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
    setSelectedId("N8");
    setActiveScenarioId("high-value-refund");
  }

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
            One Artifact, Two Interfaces: Sheet Flowchart ↔ Agent Graph
          </div>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="border border-skin-line px-2 py-1 font-mono text-xs text-skin-base hover:border-skin-accent"
        >
          Reset graph
        </button>
      </div>

      {/* Agent Simulation Bar */}
      <div className="mb-4 border border-skin-line bg-skin-fill p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs font-semibold text-skin-base">
            Simulate incoming customer email (live cap: ${liveRefundCap}):
          </span>
          <div className="flex flex-wrap gap-1.5">
            {SCENARIOS.map(sc => {
              const active = sc.id === activeScenarioId;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setActiveScenarioId(active ? null : sc.id)}
                  className={`border px-2 py-1 font-mono text-xs transition-colors ${
                    active
                      ? "border-skin-accent bg-skin-accent text-skin-inverted"
                      : "border-skin-line bg-skin-card bg-opacity-30 text-skin-base hover:border-skin-accent"
                  }`}
                >
                  {sc.title}
                </button>
              );
            })}
          </div>
        </div>
        {activeScenario && activeTrace && (
          <div className="space-y-1 border-t border-skin-line pt-2 text-xs">
            <div className="italic opacity-85">{activeScenario.email}</div>
            <div className="font-mono text-skin-accent">
              Trace: {activeTrace.path.join(" → ")}
            </div>
            <div className="opacity-90">{activeTrace.outcome}</div>
          </div>
        )}
      </div>

      {/* Split Pane */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Left: Visual Human View */}
        <div className="flex flex-col border border-skin-line bg-skin-fill p-3">
          <div className="mb-2 flex items-center justify-between border-b border-skin-line pb-2">
            <span className="font-mono text-xs font-semibold text-skin-base">
              Human View (Sheet Blocks)
            </span>
            <span className="font-mono text-[11px] opacity-70">
              Click a block to edit
            </span>
          </div>

          <div className="space-y-3">
            {dynamicRows.map(row => (
              <div key={row.label}>
                <div className="mb-1 font-mono text-[10px] uppercase tracking-wider opacity-60">
                  {row.label}
                </div>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {row.nodeIds.map(id => {
                    const node = nodes.find(n => n.id === id);
                    if (!node) return null;
                    const isSelected = node.id === selectedNode.id;
                    const inTrace = activeTrace?.path.includes(node.id);
                    const outgoing = edges.filter(e => e.from === node.id);
                    return (
                      <button
                        key={node.id}
                        type="button"
                        onClick={() => setSelectedId(node.id)}
                        className={`border p-2 text-left transition-colors ${
                          isSelected
                            ? "border-skin-accent bg-skin-accent bg-opacity-15"
                            : inTrace
                              ? "border-skin-accent bg-skin-card bg-opacity-50"
                              : "border-skin-line bg-skin-card bg-opacity-20 hover:border-skin-accent"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 font-mono text-[10px]">
                          <span className="font-semibold text-skin-accent">
                            {node.id} · {node.cell}
                          </span>
                          <span className="opacity-70">
                            {KIND_BADGE[node.kind]}
                          </span>
                        </div>
                        <div className="mt-0.5 text-xs font-medium leading-snug text-skin-base">
                          {node.label}
                        </div>
                        {outgoing.length > 0 && (
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {outgoing.map(edge => (
                              <span
                                key={`${edge.from}-${edge.to}-${edge.condition ?? "next"}`}
                                className="border border-skin-line bg-skin-fill px-1 py-0.5 font-mono text-[10px] opacity-80"
                              >
                                {edge.condition
                                  ? `${edge.condition} → ${edge.to}`
                                  : `→ ${edge.to}`}
                              </span>
                            ))}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Inline Node Editor */}
          <div className="mt-4 border-t border-skin-line pt-3">
            <div className="mb-1.5 font-mono text-xs font-semibold text-skin-base">
              Editing {selectedNode.id} (Cell {selectedNode.cell}) — try
              changing &quot;$50&quot; to &quot;$200&quot;
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={selectedNode.label}
                onChange={e => handleNodeLabelChange(e.target.value)}
                aria-label="Edit selected node label"
                className="flex-1 border border-skin-line bg-skin-fill px-2.5 py-1.5 text-xs text-skin-base focus:border-skin-accent focus:outline-none"
              />
              <select
                value={selectedNode.kind}
                onChange={e => handleNodeKindChange(e.target.value as NodeKind)}
                aria-label="Edit selected node type"
                className="border border-skin-line bg-skin-fill px-2 py-1.5 font-mono text-xs text-skin-base focus:border-skin-accent focus:outline-none"
              >
                <option value="trigger">trigger</option>
                <option value="action">action</option>
                <option value="decision">decision</option>
                <option value="escalate">escalate</option>
              </select>
            </div>
          </div>
        </div>

        {/* Right: Machine View */}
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
                  {tab === "checks" ? "Validation" : tab}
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
                  Edit any label (e.g. &quot;$50&quot; → &quot;$200&quot;) or
                  add a new node + edge to see the left view update live.
                </div>
              )}
            </div>
          )}

          {rightTab === "json" && (
            <pre className="max-h-[370px] flex-1 overflow-auto border border-skin-line bg-skin-card bg-opacity-30 p-2.5 font-mono text-[11px] leading-relaxed text-skin-base">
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
                Try deleting a <code>YES</code> or <code>NO</code> edge in the
                Mermaid tab to see compile-time validation catch the dead end
                before an agent hits it in production.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
