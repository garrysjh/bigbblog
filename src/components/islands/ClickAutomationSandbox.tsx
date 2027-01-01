import { useMemo, useRef, useState } from "react";
import { trackEvent } from "@utils/trackEvent";

type StrategyId = "pixels" | "css" | "aria" | "self_heal";
type PortalView = "ui" | "axtree" | "dom";

interface DriftState {
  banner: boolean;
  cssRefactor: boolean;
  renameButton: boolean;
}

interface TraceLine {
  time: string;
  text: string;
  tone: "normal" | "ok" | "warn" | "error";
}

interface SimulationResult {
  status: "pass" | "fail" | "paused";
  badge: string;
  latencyMs: number;
  costLabel: string;
  lines: TraceLine[];
  overlay: "none" | "miss_pixels" | "hit" | "candidate";
  canApprovePatch: boolean;
}

const STRATEGIES: Array<{
  id: StrategyId;
  label: string;
  shortLabel: string;
  code: string;
  summary: string;
}> = [
  {
    id: "pixels",
    label: "Raw (x, y) Pixels",
    shortLabel: "Pixels",
    code: "page.mouse.click(214, 148)",
    summary: "Fixed screen coordinate",
  },
  {
    id: "css",
    label: "CSS Path",
    shortLabel: "CSS",
    code: "div.actions > button.btn-export-csv",
    summary: "Class and wrapper selector",
  },
  {
    id: "aria",
    label: "Playwright ARIA",
    shortLabel: "ARIA",
    code: "page.getByRole('button', { name: 'Export CSV' })",
    summary: "Accessibility Tree locator",
  },
  {
    id: "self_heal",
    label: "Playwright + Self-Heal",
    shortLabel: "Self-Heal",
    code: "resilientLocate(page, exportCsvStep)",
    summary: "ARIA first, LLM diff on drift",
  },
];

function evaluateStrategy(
  strategy: StrategyId,
  drift: DriftState,
  patchedLabel: string | null
): SimulationResult {
  const liveLabel = drift.renameButton ? "Download Report" : "Export CSV";
  const expectedAriaLabel = patchedLabel ?? "Export CSV";

  if (strategy === "pixels") {
    if (drift.banner) {
      return {
        status: "fail",
        badge: "FAIL — MISSED TARGET",
        latencyMs: 120,
        costLabel: "$0.000",
        overlay: "miss_pixels",
        canApprovePatch: false,
        lines: [
          {
            time: "0ms",
            text: "Loaded portal viewport (360px container)",
            tone: "normal",
          },
          {
            time: "90ms",
            text: "Moving pointer to fixed coordinate (214, 148)",
            tone: "normal",
          },
          {
            time: "120ms",
            text: "Clicked empty row area pushed down 48px by maintenance banner. No download fired.",
            tone: "error",
          },
        ],
      };
    }
    return {
      status: "pass",
      badge: "PASS (FRAGILE)",
      latencyMs: 120,
      costLabel: "$0.000",
      overlay: "hit",
      canApprovePatch: false,
      lines: [
        {
          time: "0ms",
          text: "Loaded portal viewport (baseline geometry)",
          tone: "normal",
        },
        {
          time: "90ms",
          text: "Moving pointer to fixed coordinate (214, 148)",
          tone: "normal",
        },
        {
          time: "120ms",
          text: `Hit "${liveLabel}" by coincidence. Breaks on window resize, DPI change, or top banner.`,
          tone: "warn",
        },
      ],
    };
  }

  if (strategy === "css") {
    if (drift.cssRefactor) {
      return {
        status: "fail",
        badge: "FAIL — SELECTOR NOT FOUND",
        latencyMs: 4000,
        costLabel: "$0.000",
        overlay: "none",
        canApprovePatch: false,
        lines: [
          {
            time: "0ms",
            text: "Querying div.actions > button.btn-export-csv",
            tone: "normal",
          },
          {
            time: "4000ms",
            text: "TimeoutError: selector matched 0 elements. Class was hashed to .c_9x4k2 inside a new wrapper <div>.",
            tone: "error",
          },
        ],
      };
    }
    return {
      status: "pass",
      badge: "PASS",
      latencyMs: 155,
      costLabel: "$0.000",
      overlay: "hit",
      canApprovePatch: false,
      lines: [
        {
          time: "0ms",
          text: "Querying div.actions > button.btn-export-csv",
          tone: "normal",
        },
        {
          time: "110ms",
          text: `Matched button.${"btn-export-csv"} (survived ${drift.banner ? "banner shift" : "current layout"})`,
          tone: "normal",
        },
        {
          time: "155ms",
          text: `Clicked "${liveLabel}". Download event confirmed.`,
          tone: "ok",
        },
      ],
    };
  }

  if (strategy === "aria") {
    if (liveLabel !== "Export CSV") {
      return {
        status: "fail",
        badge: "FAIL — LABEL DRIFT",
        latencyMs: 4000,
        costLabel: "$0.000",
        overlay: "none",
        canApprovePatch: false,
        lines: [
          {
            time: "0ms",
            text: "Querying AXTree for role='button' name='Export CSV'",
            tone: "normal",
          },
          {
            time: "4000ms",
            text: `TimeoutError: found button "${liveLabel}" instead of "Export CSV".`,
            tone: "error",
          },
        ],
      };
    }
    return {
      status: "pass",
      badge: "PASS",
      latencyMs: 175,
      costLabel: "$0.000",
      overlay: "hit",
      canApprovePatch: false,
      lines: [
        {
          time: "0ms",
          text: "Querying AXTree for role='button' name='Export CSV'",
          tone: "normal",
        },
        {
          time: "130ms",
          text: "Auto-wait passed (visible, enabled, stable). CSS classes ignored.",
          tone: "normal",
        },
        {
          time: "175ms",
          text: 'Clicked "Export CSV". Download event confirmed.',
          tone: "ok",
        },
      ],
    };
  }

  // self_heal strategy
  if (expectedAriaLabel === liveLabel) {
    return {
      status: "pass",
      badge: patchedLabel ? "PASS (PATCHED)" : "PASS",
      latencyMs: 180,
      costLabel: "$0.000",
      overlay: "hit",
      canApprovePatch: false,
      lines: [
        {
          time: "0ms",
          text: `Primary locator: role='button' name='${expectedAriaLabel}'`,
          tone: "normal",
        },
        {
          time: "135ms",
          text: patchedLabel
            ? "Matched committed patch deterministically (0 LLM calls)."
            : "Matched primary locator on first try (0 LLM calls).",
          tone: "normal",
        },
        {
          time: "180ms",
          text: `Clicked "${liveLabel}". Download event confirmed.`,
          tone: "ok",
        },
      ],
    };
  }

  return {
    status: "paused",
    badge: "PAUSED — APPROVAL GATE",
    latencyMs: 2840,
    costLabel: "$0.004",
    overlay: "candidate",
    canApprovePatch: true,
    lines: [
      {
        time: "0ms",
        text: `Primary locator timed out: role='button' name='${expectedAriaLabel}'`,
        tone: "warn",
      },
      {
        time: "2020ms",
        text: "Captured AXTree snapshot. Redacted ops@acme.internal -> [REDACTED_EMAIL].",
        tone: "normal",
      },
      {
        time: "2790ms",
        text: `LLM proposed semantic replacement: name='${liveLabel}' (data-action="export" match).`,
        tone: "warn",
      },
      {
        time: "2840ms",
        text: "Wrote .locator-repair.patch.json. Waiting for human diff approval before click.",
        tone: "warn",
      },
    ],
  };
}

export default function ClickAutomationSandbox() {
  const [drift, setDrift] = useState<DriftState>({
    banner: false,
    cssRefactor: false,
    renameButton: false,
  });
  const [portalView, setPortalView] = useState<PortalView>("ui");
  const [strategy, setStrategy] = useState<StrategyId>("pixels");
  const [patchedLabel, setPatchedLabel] = useState<string | null>(null);
  const [hasRun, setHasRun] = useState(true);
  const interactedRef = useRef(false);

  const markInteracted = () => {
    if (!interactedRef.current) {
      interactedRef.current = true;
      trackEvent("sandbox_interacted", {
        sandbox: "click_automation_simulator",
      });
    }
  };

  const result = useMemo(
    () => evaluateStrategy(strategy, drift, patchedLabel),
    [strategy, drift, patchedLabel]
  );

  const matrix = useMemo(
    () =>
      STRATEGIES.map(item => ({
        id: item.id,
        shortLabel: item.shortLabel,
        eval: evaluateStrategy(item.id, drift, patchedLabel),
      })),
    [drift, patchedLabel]
  );

  const toggleDrift = (key: keyof DriftState) => {
    markInteracted();
    setDrift(prev => ({ ...prev, [key]: !prev[key] }));
    setHasRun(true);
  };

  const handleReset = () => {
    markInteracted();
    setDrift({ banner: false, cssRefactor: false, renameButton: false });
    setPatchedLabel(null);
    setHasRun(true);
  };

  const handleSelectStrategy = (id: StrategyId) => {
    markInteracted();
    setStrategy(id);
    setHasRun(true);
  };

  const handleRun = () => {
    markInteracted();
    setHasRun(true);
  };

  const handleApprovePatch = () => {
    markInteracted();
    const liveLabel = drift.renameButton ? "Download Report" : "Export CSV";
    setPatchedLabel(liveLabel);
    setHasRun(true);
  };

  const handleResetPatch = () => {
    markInteracted();
    setPatchedLabel(null);
    setHasRun(true);
  };

  const buttonLabel = drift.renameButton ? "Download Report" : "Export CSV";
  const buttonClass = drift.cssRefactor ? "c_9x4k2" : "btn-export-csv";

  const axTreeText = [
    '- region "Partner Campaign Portal"',
    drift.banner
      ? '  - banner "Scheduled sync window: Sunday 02:00 SGT"'
      : null,
    '  - heading "Partner Campaign Portal" [level=2]',
    '  - text "SSO: ops@acme.internal"',
    "  - table",
    '    - row "Q4 Promo | Active"',
    '    - row "Weekend Flash | Live"',
    '  - button "Refresh"',
    `  - button "${buttonLabel}"`,
  ]
    .filter(Boolean)
    .join("\n");

  const domText = [
    '<section class="portal-shell">',
    drift.banner
      ? '  <div class="alert-banner">Scheduled sync window: Sunday 02:00 SGT</div>'
      : null,
    "  <header><h2>Partner Campaign Portal</h2><span>SSO: ops@acme.internal</span></header>",
    '  <table class="campaigns">...</table>',
    drift.cssRefactor
      ? `  <div class="k8s_wrap_2a"><div class="act_row_9">\n    <button class="c_3m1p9">Refresh</button>\n    <button class="${buttonClass}" data-action="export">${buttonLabel}</button>\n  </div></div>`
      : `  <div class="actions">\n    <button class="btn-secondary">Refresh</button>\n    <button class="${buttonClass}" data-action="export">${buttonLabel}</button>\n  </div>`,
    "</section>",
  ]
    .filter(Boolean)
    .join("\n");

  const statusPillClass = (status: SimulationResult["status"]) => {
    if (status === "pass") {
      return "cas-status-pass border border-emerald-500/60 bg-emerald-500/15";
    }
    if (status === "paused") {
      return "cas-status-warn border border-amber-500/60 bg-amber-500/15";
    }
    return "cas-status-fail border border-rose-500/60 bg-rose-500/15";
  };

  const traceToneClass = (tone: TraceLine["tone"]) => {
    if (tone === "ok") return "cas-tone-pass";
    if (tone === "warn") return "cas-tone-warn";
    if (tone === "error") return "cas-tone-fail";
    return "text-skin-base opacity-85";
  };

  const currentStrategy =
    STRATEGIES.find(s => s.id === strategy) ?? STRATEGIES[0];
  const previousPatchName = patchedLabel ?? "Export CSV";

  return (
    <div
      className="not-prose my-6 border border-skin-line bg-skin-card bg-opacity-30 p-4 font-mono text-xs text-skin-base"
      aria-label="Interactive UI Drift Simulator comparing click automation strategies"
    >
      <style>{`
        .cas-status-pass, .cas-tone-pass { color: #047857; }
        .cas-status-warn, .cas-tone-warn { color: #92400e; }
        .cas-status-fail, .cas-tone-fail { color: #be123c; }
        html[data-theme="dark"] .cas-status-pass,
        html[data-theme="dark"] .cas-tone-pass { color: #6ee7b7; }
        html[data-theme="dark"] .cas-status-warn,
        html[data-theme="dark"] .cas-tone-warn { color: #fcd34d; }
        html[data-theme="dark"] .cas-status-fail,
        html[data-theme="dark"] .cas-tone-fail { color: #fda4af; }
      `}</style>
      {/* Top control bar */}
      <div className="mb-4 flex flex-col gap-2 border-b border-skin-line pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-skin-accent">
            UI Drift Simulator
          </div>
          <div className="text-[11px] opacity-75">
            Toggle real portal changes and compare how each automation strategy
            responds.
          </div>
        </div>
        <button
          type="button"
          onClick={handleReset}
          aria-label="Reset portal to baseline and clear locator patch"
          className="self-start border border-skin-line bg-skin-fill px-2.5 py-1 text-[11px] text-skin-base hover:border-skin-accent hover:text-skin-accent sm:self-auto"
        >
          Reset (Baseline)
        </button>
      </div>

      {/* Drift mutation toggles */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="mr-1 text-[11px] opacity-70">UI changes:</span>
        <button
          type="button"
          onClick={() => toggleDrift("banner")}
          aria-pressed={drift.banner}
          className={`border px-2.5 py-1 text-[11px] transition-colors ${
            drift.banner
              ? "border-skin-accent bg-skin-accent text-skin-inverted"
              : "border-skin-line bg-skin-fill text-skin-base hover:border-skin-accent"
          }`}
        >
          {drift.banner ? "✓ " : "+ "}Maintenance Banner
        </button>
        <button
          type="button"
          onClick={() => toggleDrift("cssRefactor")}
          aria-pressed={drift.cssRefactor}
          className={`border px-2.5 py-1 text-[11px] transition-colors ${
            drift.cssRefactor
              ? "border-skin-accent bg-skin-accent text-skin-inverted"
              : "border-skin-line bg-skin-fill text-skin-base hover:border-skin-accent"
          }`}
        >
          {drift.cssRefactor ? "✓ " : "+ "}CSS Refactor
        </button>
        <button
          type="button"
          onClick={() => toggleDrift("renameButton")}
          aria-pressed={drift.renameButton}
          className={`border px-2.5 py-1 text-[11px] transition-colors ${
            drift.renameButton
              ? "border-skin-accent bg-skin-accent text-skin-inverted"
              : "border-skin-line bg-skin-fill text-skin-base hover:border-skin-accent"
          }`}
        >
          {drift.renameButton ? "✓ " : "+ "}Rename Button
        </button>
      </div>

      {/* Two-column body */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* Left pane: Mock Internal Ops Portal */}
        <div className="flex flex-col border border-skin-line bg-skin-fill p-3">
          <div className="mb-3 flex items-center justify-between border-b border-skin-line pb-2">
            <span className="font-semibold text-skin-base">
              Mock Ops Portal
            </span>
            <div
              className="flex gap-1"
              role="tablist"
              aria-label="Portal inspection view"
            >
              {(
                [
                  { id: "ui", label: "Rendered UI" },
                  { id: "axtree", label: "AXTree" },
                  { id: "dom", label: "DOM" },
                ] as const
              ).map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={portalView === tab.id}
                  onClick={() => {
                    markInteracted();
                    setPortalView(tab.id);
                  }}
                  className={`border px-1.5 py-0.5 text-[10px] ${
                    portalView === tab.id
                      ? "border-skin-accent bg-skin-accent text-skin-inverted"
                      : "border-skin-line bg-skin-card bg-opacity-40 text-skin-base hover:border-skin-accent"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {portalView === "ui" && (
            <div className="relative flex-1 overflow-hidden border border-skin-line bg-skin-card bg-opacity-25 p-3">
              {/* Simulated missed fixed-coordinate crosshair overlay */}
              {hasRun && result.overlay === "miss_pixels" && (
                <div
                  className="pointer-events-none absolute right-6 top-[118px] z-10 flex items-center gap-1"
                  aria-hidden="true"
                >
                  <svg
                    width="28"
                    height="28"
                    viewBox="0 0 28 28"
                    className="h-7 w-7 shrink-0"
                    style={{ fill: "none" }}
                  >
                    <circle
                      cx="14"
                      cy="14"
                      r="10"
                      stroke="rgb(225, 29, 72)"
                      strokeWidth="1.5"
                      strokeDasharray="3 2"
                    />
                    <line
                      x1="14"
                      y1="2"
                      x2="14"
                      y2="26"
                      stroke="rgb(225, 29, 72)"
                      strokeWidth="1.2"
                    />
                    <line
                      x1="2"
                      y1="14"
                      x2="26"
                      y2="14"
                      stroke="rgb(225, 29, 72)"
                      strokeWidth="1.2"
                    />
                  </svg>
                  <span className="cas-tone-fail border border-rose-500/60 bg-skin-fill px-1.5 py-0.5 text-[9px] font-semibold">
                    (214, 148) MISSED
                  </span>
                </div>
              )}

              {/* Optional maintenance banner pushing content down */}
              {drift.banner && (
                <div className="cas-tone-warn mb-3 flex h-[36px] items-center justify-between border border-amber-500/50 bg-amber-500/15 px-2 text-[10px]">
                  <span>Sync window: Sun 02:00 SGT</span>
                  <span className="opacity-70">+48px</span>
                </div>
              )}

              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="text-[11px] font-semibold text-skin-base">
                  Partner Campaign Portal
                </div>
                <span className="border border-skin-line bg-skin-fill px-1.5 py-0.5 text-[9px] opacity-80">
                  SSO: ops@acme.internal
                </span>
              </div>

              <table className="mb-3 w-full border-collapse text-[10px]">
                <thead>
                  <tr className="bg-skin-card bg-opacity-60">
                    <th className="border border-skin-line px-1.5 py-1 text-left">
                      Campaign
                    </th>
                    <th className="border border-skin-line px-1.5 py-1 text-left">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-skin-line px-1.5 py-1">
                      Q4 Promo
                    </td>
                    <td className="border border-skin-line px-1.5 py-1">
                      Active
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-skin-line px-1.5 py-1">
                      Weekend Flash
                    </td>
                    <td className="border border-skin-line px-1.5 py-1">
                      Live
                    </td>
                  </tr>
                </tbody>
              </table>

              <div className="flex items-center justify-end gap-2">
                <span className="border border-skin-line bg-skin-fill px-2 py-1 text-[10px] opacity-75">
                  Refresh
                </span>
                <div className="relative">
                  <span
                    className={`inline-block border px-2 py-1 text-[10px] font-semibold ${
                      hasRun && result.overlay === "hit"
                        ? "cas-tone-pass border-emerald-500 bg-emerald-500/15 ring-2 ring-emerald-500/40"
                        : hasRun && result.overlay === "candidate"
                          ? "cas-tone-warn border-amber-500 bg-amber-500/15 ring-2 ring-amber-500/40"
                          : "border-skin-accent bg-skin-accent text-skin-inverted"
                    }`}
                  >
                    {buttonLabel}
                  </span>
                </div>
              </div>

              {hasRun && result.overlay === "hit" && (
                <div className="cas-tone-pass mt-2 text-right text-[9px]">
                  CLICKED TARGET ({buttonLabel})
                </div>
              )}
              {hasRun && result.overlay === "candidate" && (
                <div className="cas-tone-warn mt-2 text-right text-[9px]">
                  CANDIDATE MATCH — AWAITING APPROVAL
                </div>
              )}

              <div className="mt-3 border-t border-skin-line pt-2 text-[10px] opacity-70">
                class: <code>.{buttonClass}</code>
                {drift.cssRefactor ? " (wrapped in 2 extra divs)" : ""}
              </div>
            </div>
          )}

          {portalView === "axtree" && (
            <pre className="flex-1 overflow-x-auto border border-skin-line bg-skin-card bg-opacity-30 p-2.5 text-[10px] leading-relaxed text-skin-base">
              <code>{axTreeText}</code>
            </pre>
          )}

          {portalView === "dom" && (
            <pre className="flex-1 overflow-x-auto border border-skin-line bg-skin-card bg-opacity-30 p-2.5 text-[10px] leading-relaxed text-skin-base">
              <code>{domText}</code>
            </pre>
          )}
        </div>

        {/* Right pane: Strategy & Execution Trace */}
        <div className="flex flex-col border border-skin-line bg-skin-fill p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-semibold text-skin-base">
              Automation Strategy
            </span>
            {patchedLabel && (
              <button
                type="button"
                onClick={handleResetPatch}
                aria-label="Reset committed locator patch back to Export CSV"
                className="cas-status-pass border border-emerald-500/50 bg-emerald-500/10 px-1.5 py-0.5 text-[9px] hover:opacity-80"
              >
                Patched ({patchedLabel}) ×
              </button>
            )}
          </div>

          <div className="mb-3 grid grid-cols-2 gap-1.5">
            {STRATEGIES.map(item => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectStrategy(item.id)}
                aria-pressed={strategy === item.id}
                className={`border px-2 py-1.5 text-left transition-colors ${
                  strategy === item.id
                    ? "border-skin-accent bg-skin-accent text-skin-inverted"
                    : "border-skin-line bg-skin-card bg-opacity-30 text-skin-base hover:border-skin-accent"
                }`}
              >
                <div className="text-[10px] font-semibold">{item.label}</div>
                <div className="text-[9px] opacity-75">{item.summary}</div>
              </button>
            ))}
          </div>

          <div className="mb-2 flex items-center justify-between gap-2 border border-skin-line bg-skin-card bg-opacity-30 px-2 py-1.5">
            <code className="truncate text-[10px] text-skin-base">
              {currentStrategy.code}
            </code>
            <button
              type="button"
              onClick={handleRun}
              aria-label="Run selected click automation strategy"
              className="shrink-0 border border-skin-accent bg-skin-accent px-2 py-0.5 text-[10px] font-semibold text-skin-inverted hover:opacity-90"
            >
              Run
            </button>
          </div>

          {/* Live execution trace */}
          <div
            className="flex-1 border border-skin-line bg-skin-card bg-opacity-20 p-2.5"
            aria-live="polite"
          >
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-skin-line pb-1.5">
              <span
                className={`px-1.5 py-0.5 text-[10px] font-semibold ${statusPillClass(result.status)}`}
              >
                {result.badge}
              </span>
              <div className="flex gap-3 text-[10px] opacity-80">
                <span>{result.latencyMs}ms</span>
                <span>LLM: {result.costLabel}</span>
              </div>
            </div>

            <div className="space-y-1.5 text-[10px] leading-snug">
              {result.lines.map((line, idx) => (
                <div key={`${strategy}-${idx}`} className="flex gap-2">
                  <span className="w-10 shrink-0 text-right opacity-50">
                    {line.time}
                  </span>
                  <span className={traceToneClass(line.tone)}>{line.text}</span>
                </div>
              ))}
            </div>

            {result.canApprovePatch && (
              <div className="mt-3 border border-amber-600/40 bg-skin-fill p-2">
                <div className="mb-1 text-[9px] font-semibold uppercase tracking-wide opacity-70">
                  Proposed Locator Diff (.locator-repair.patch.json)
                </div>
                <pre className="mb-2 overflow-x-auto text-[10px] leading-snug">
                  <code className="cas-tone-fail block">
                    {`- page.getByRole('button', { name: '${previousPatchName}' })`}
                  </code>
                  <code className="cas-tone-pass block">
                    {`+ page.getByRole('button', { name: '${buttonLabel}' })`}
                  </code>
                </pre>
                <button
                  type="button"
                  onClick={handleApprovePatch}
                  aria-label="Approve proposed locator diff and re-run deterministically"
                  className="w-full border border-emerald-700 bg-emerald-700 px-2 py-1 text-[10px] font-semibold text-white hover:bg-emerald-800"
                >
                  Approve Diff &amp; Re-run ($0.000)
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom compact live matrix */}
      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-skin-line pt-2.5 text-[10px]">
        <span className="opacity-70">All strategies right now:</span>
        {matrix.map(item => (
          <button
            key={item.id}
            type="button"
            onClick={() => handleSelectStrategy(item.id)}
            className={`px-1.5 py-0.5 ${statusPillClass(item.eval.status)}`}
            aria-label={`Inspect ${item.shortLabel} strategy`}
          >
            {item.shortLabel}:{" "}
            {item.eval.status === "pass"
              ? "PASS"
              : item.eval.status === "paused"
                ? "GATE"
                : "FAIL"}
          </button>
        ))}
      </div>
    </div>
  );
}
