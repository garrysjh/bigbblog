import { useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { trackEvent } from "@utils/trackEvent";

type StrategyId = "pixels" | "css" | "aria" | "self_heal" | "vision";
type PortalView = "ui" | "axtree" | "dom";

interface TraceLine {
  time: string;
  text: string;
  tone: "normal" | "ok" | "warn" | "error";
}

interface SimulationResult {
  status: "pass" | "fail" | "paused";
  badge: string;
  latencyMs: number;
  tokensThisRun: number;
  tokens10Runs: number;
  lines: TraceLine[];
  overlay: "none" | "miss_pixels" | "hit" | "candidate" | "timeout";
  canApprovePatch: boolean;
}

const CANVAS_H = 188;
const BASELINE_X = 132;
const BASELINE_Y = 122;
const BANNER_SHIFT_PX = 36;
const HIT_TOLERANCE_PX = 18;
const VISION_TOKENS_PER_RUN = 4500;

const STRATEGIES: Array<{
  id: StrategyId;
  label: string;
  shortLabel: string;
  code: string;
  summary: string;
}> = [
  {
    id: "pixels",
    label: "Pixels (x, y)",
    shortLabel: "Pixels",
    code: "page.mouse.click(192, 139)",
    summary: "Fixed coords",
  },
  {
    id: "css",
    label: "CSS Path",
    shortLabel: "CSS",
    code: "div.actions > button.btn-export-csv",
    summary: "Class selector",
  },
  {
    id: "aria",
    label: "Playwright",
    shortLabel: "Playwright",
    code: "page.getByRole('button', { name: 'Export CSV' })",
    summary: "AXTree role",
  },
  {
    id: "self_heal",
    label: "Self-Heal",
    shortLabel: "Self-Heal",
    code: "resilientLocate(page, exportCsvStep)",
    summary: "Diff on drift",
  },
  {
    id: "vision",
    label: "AI Skill",
    shortLabel: "AI Skill",
    code: "Claude in Chrome (runtime vision loop)",
    summary: "Flexible, costly",
  },
];

function evaluateStrategy(
  strategy: StrategyId,
  opts: {
    banner: boolean;
    cssRefactor: boolean;
    buttonLabel: string;
    dragOffset: { dx: number; dy: number };
    patchedLabel: string | null;
  }
): SimulationResult {
  const liveLabel = opts.buttonLabel.trim() || "Export CSV";
  const healedExpected = opts.patchedLabel ?? "Export CSV";
  const totalDx = Math.round(opts.dragOffset.dx);
  const totalDy = Math.round(
    opts.dragOffset.dy + (opts.banner ? BANNER_SHIFT_PX : 0)
  );
  const driftDist = Math.round(Math.hypot(totalDx, totalDy));

  if (strategy === "pixels") {
    if (driftDist > HIT_TOLERANCE_PX) {
      const reasons: string[] = [];
      if (opts.banner) reasons.push(`+${BANNER_SHIFT_PX}px banner`);
      if (Math.abs(totalDx) > 2 || Math.abs(opts.dragOffset.dy) > 2) {
        reasons.push(
          `dragged (${totalDx >= 0 ? "+" : ""}${totalDx}, ${Math.round(opts.dragOffset.dy) >= 0 ? "+" : ""}${Math.round(opts.dragOffset.dy)})px`
        );
      }
      return {
        status: "fail",
        badge: "FAIL · MISSED",
        latencyMs: 120,
        tokensThisRun: 0,
        tokens10Runs: 0,
        overlay: "miss_pixels",
        canApprovePatch: false,
        lines: [
          {
            time: "0ms",
            text: `Aimed at old spot (${BASELINE_X + 60}, ${BASELINE_Y + 17}).`,
            tone: "normal",
          },
          {
            time: "120ms",
            text: `Missed "${liveLabel}" by ${driftDist}px (${reasons.join(" + ")}). Clicked empty space.`,
            tone: "error",
          },
        ],
      };
    }
    return {
      status: "pass",
      badge: "PASS (FRAGILE)",
      latencyMs: 120,
      tokensThisRun: 0,
      tokens10Runs: 0,
      overlay: "hit",
      canApprovePatch: false,
      lines: [
        {
          time: "0ms",
          text: `Aimed at fixed (${BASELINE_X + 60}, ${BASELINE_Y + 17}).`,
          tone: "normal",
        },
        {
          time: "120ms",
          text: `Hit "${liveLabel}" (drift ${driftDist}px <= ${HIT_TOLERANCE_PX}px). Try dragging it or toggling Banner.`,
          tone: "warn",
        },
      ],
    };
  }

  if (strategy === "css") {
    if (opts.cssRefactor) {
      return {
        status: "fail",
        badge: "FAIL · BROKEN CSS",
        latencyMs: 4000,
        tokensThisRun: 0,
        tokens10Runs: 0,
        overlay: "timeout",
        canApprovePatch: false,
        lines: [
          {
            time: "0ms",
            text: "Querying div.actions > button.btn-export-csv",
            tone: "normal",
          },
          {
            time: "4000ms",
            text: "TimeoutError: 0 matches. Class hashed to .c_9x4k2 inside a new wrapper <div>.",
            tone: "error",
          },
        ],
      };
    }
    return {
      status: "pass",
      badge: "PASS",
      latencyMs: 155,
      tokensThisRun: 0,
      tokens10Runs: 0,
      overlay: "hit",
      canApprovePatch: false,
      lines: [
        {
          time: "0ms",
          text: "Querying div.actions > button.btn-export-csv",
          tone: "normal",
        },
        {
          time: "155ms",
          text: `Clicked "${liveLabel}" despite ${driftDist > 0 ? `${driftDist}px movement` : "baseline position"}.`,
          tone: "ok",
        },
      ],
    };
  }

  if (strategy === "aria") {
    // Strictly decoupled from Self-Heal's patchedLabel so the contrast stays honest
    if (liveLabel !== "Export CSV") {
      return {
        status: "fail",
        badge: "FAIL · RENAMED",
        latencyMs: 4000,
        tokensThisRun: 0,
        tokens10Runs: 0,
        overlay: "timeout",
        canApprovePatch: false,
        lines: [
          {
            time: "0ms",
            text: "Querying AXTree for role='button' name='Export CSV'",
            tone: "normal",
          },
          {
            time: "4000ms",
            text: `TimeoutError: button is now "${liveLabel}". Try Self-Heal or AI Skill.`,
            tone: "error",
          },
        ],
      };
    }
    return {
      status: "pass",
      badge: "PASS",
      latencyMs: 175,
      tokensThisRun: 0,
      tokens10Runs: 0,
      overlay: "hit",
      canApprovePatch: false,
      lines: [
        {
          time: "0ms",
          text: "Querying AXTree for role='button' name='Export CSV'",
          tone: "normal",
        },
        {
          time: "175ms",
          text: `Clicked "${liveLabel}" (0 tokens). Ignored ${driftDist}px movement and CSS.`,
          tone: "ok",
        },
      ],
    };
  }

  if (strategy === "vision") {
    return {
      status: "pass",
      badge: "PASS · SLOW/COSTLY",
      latencyMs: 3200,
      tokensThisRun: VISION_TOKENS_PER_RUN,
      tokens10Runs: VISION_TOKENS_PER_RUN * 10,
      overlay: "hit",
      canApprovePatch: false,
      lines: [
        {
          time: "0ms",
          text: "Captured screenshot & sent full page context to LLM.",
          tone: "normal",
        },
        {
          time: "2850ms",
          text: `Recognized "${liveLabel}" visually (survived drag, banner, CSS & rename).`,
          tone: "warn",
        },
        {
          time: "3200ms",
          text: "Clicked target. Repeats 4,500 tokens on every run even if unchanged.",
          tone: "warn",
        },
      ],
    };
  }

  // self_heal strategy
  if (healedExpected === liveLabel) {
    return {
      status: "pass",
      badge: opts.patchedLabel ? "PASS · PATCHED" : "PASS",
      latencyMs: 180,
      tokensThisRun: 0,
      tokens10Runs: opts.patchedLabel ? 1500 : 0,
      overlay: "hit",
      canApprovePatch: false,
      lines: [
        {
          time: "0ms",
          text: `Primary locator: role='button' name='${healedExpected}'`,
          tone: "normal",
        },
        {
          time: "180ms",
          text: opts.patchedLabel
            ? `Matched approved patch for "${liveLabel}". Runs 2..N use 0 tokens.`
            : `Matched "${liveLabel}" on first try (0 tokens).`,
          tone: "ok",
        },
      ],
    };
  }

  return {
    status: "paused",
    badge: "PAUSED · REVIEW DIFF",
    latencyMs: 2650,
    tokensThisRun: 1500,
    tokens10Runs: 1500,
    overlay: "candidate",
    canApprovePatch: true,
    lines: [
      {
        time: "0ms",
        text: `Primary timed out: role='button' name='${healedExpected}'`,
        tone: "warn",
      },
      {
        time: "1980ms",
        text: "Woke AI once (~1,500 tokens). Found matching export button.",
        tone: "normal",
      },
      {
        time: "2650ms",
        text: `Proposed update to "${liveLabel}". Approve below to lock at 0 tokens/run.`,
        tone: "warn",
      },
    ],
  };
}

export default function ClickAutomationSandbox() {
  const [banner, setBanner] = useState(false);
  const [cssRefactor, setCssRefactor] = useState(false);
  const [buttonLabel, setButtonLabel] = useState("Export CSV");
  const [dragOffset, setDragOffset] = useState<{ dx: number; dy: number }>({
    dx: 0,
    dy: 0,
  });
  const [portalView, setPortalView] = useState<PortalView>("ui");
  const [strategy, setStrategy] = useState<StrategyId>("pixels");
  const [patchedLabel, setPatchedLabel] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [canvasWidth, setCanvasWidth] = useState(320);
  const [btnWidth, setBtnWidth] = useState(124);
  const [replayState, setReplayState] = useState<"idle" | "moving" | "landed">(
    "idle"
  );

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const dragStartRef = useRef<{
    pointerX: number;
    pointerY: number;
    startDx: number;
    startDy: number;
  } | null>(null);
  const replayTimerRef = useRef<number | null>(null);
  const interactedRef = useRef(false);

  const markInteracted = () => {
    if (!interactedRef.current) {
      interactedRef.current = true;
      trackEvent("sandbox_interacted", {
        sandbox: "click_automation_simulator",
      });
    }
  };

  useEffect(() => {
    if (!canvasRef.current) return;
    const ro = new ResizeObserver(entries => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0) {
          setCanvasWidth(entry.contentRect.width);
        }
      }
    });
    ro.observe(canvasRef.current);
    return () => ro.disconnect();
  }, [portalView]);

  useEffect(() => {
    if (btnRef.current) {
      setBtnWidth(btnRef.current.offsetWidth || 124);
    }
  }, [buttonLabel, portalView]);

  useEffect(() => {
    return () => {
      if (replayTimerRef.current) window.clearTimeout(replayTimerRef.current);
    };
  }, []);

  const liveLabel = buttonLabel.trim() || "Export CSV";
  const buttonClass = cssRefactor ? "c_9x4k2" : "btn-export-csv";

  const result = useMemo(
    () =>
      evaluateStrategy(strategy, {
        banner,
        cssRefactor,
        buttonLabel,
        dragOffset,
        patchedLabel,
      }),
    [strategy, banner, cssRefactor, buttonLabel, dragOffset, patchedLabel]
  );

  const matrix = useMemo(
    () =>
      STRATEGIES.map(item => ({
        id: item.id,
        shortLabel: item.shortLabel,
        eval: evaluateStrategy(item.id, {
          banner,
          cssRefactor,
          buttonLabel,
          dragOffset,
          patchedLabel,
        }),
      })),
    [banner, cssRefactor, buttonLabel, dragOffset, patchedLabel]
  );

  const maxLeft = Math.max(10, canvasWidth - btnWidth - 10);
  const currentBtnLeft = Math.min(
    Math.max(10, BASELINE_X + dragOffset.dx),
    maxLeft
  );
  const currentBtnTop = Math.min(
    Math.max(66, BASELINE_Y + dragOffset.dy),
    CANVAS_H - 42
  );

  const oldClickX = Math.min(BASELINE_X + 60, canvasWidth - 20);
  const oldClickY = BASELINE_Y + 17 - (banner ? BANNER_SHIFT_PX : 0);
  const btnCenterX = currentBtnLeft + btnWidth / 2;
  const btnCenterY = currentBtnTop + 17;

  const cursorTargetX =
    result.overlay === "miss_pixels"
      ? oldClickX
      : result.overlay === "timeout"
        ? canvasWidth / 2
        : btnCenterX;
  const cursorTargetY =
    result.overlay === "miss_pixels"
      ? Math.max(14, oldClickY)
      : result.overlay === "timeout"
        ? 98
        : btnCenterY;

  const triggerSimulateClick = () => {
    markInteracted();
    if (portalView !== "ui") setPortalView("ui");
    if (replayTimerRef.current) window.clearTimeout(replayTimerRef.current);
    setReplayState("idle");
    window.requestAnimationFrame(() => {
      setReplayState("moving");
      replayTimerRef.current = window.setTimeout(() => {
        setReplayState("landed");
      }, 430);
    });
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    markInteracted();
    setReplayState("idle");
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      startDx: dragOffset.dx,
      startDy: dragOffset.dy,
    };
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!dragStartRef.current) return;
    const rawDx =
      dragStartRef.current.startDx +
      (e.clientX - dragStartRef.current.pointerX);
    const rawDy =
      dragStartRef.current.startDy +
      (e.clientY - dragStartRef.current.pointerY);

    const clampedLeft = Math.min(Math.max(10, BASELINE_X + rawDx), maxLeft);
    const clampedTop = Math.min(
      Math.max(66, BASELINE_Y + rawDy),
      CANVAS_H - 42
    );

    setDragOffset({
      dx: clampedLeft - BASELINE_X,
      dy: clampedTop - BASELINE_Y,
    });
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragStartRef.current = null;
    setIsDragging(false);
  };

  const handleReset = () => {
    markInteracted();
    setBanner(false);
    setCssRefactor(false);
    setButtonLabel("Export CSV");
    setDragOffset({ dx: 0, dy: 0 });
    setPatchedLabel(null);
    setReplayState("idle");
  };

  const handleQuickRename = () => {
    markInteracted();
    setReplayState("idle");
    setButtonLabel(prev =>
      prev.trim() === "Download Report" ? "Export CSV" : "Download Report"
    );
  };

  const handleApprovePatch = () => {
    markInteracted();
    setPatchedLabel(liveLabel);
    triggerSimulateClick();
  };

  const currentStrategy =
    STRATEGIES.find(s => s.id === strategy) ?? STRATEGIES[0];

  const axTreeText = [
    '- region "Acme Partner Hub"',
    banner ? '  - banner "Scheduled sync: Sun 02:00 SGT"' : null,
    '  - heading "Campaigns" [level=2]',
    '  - row "Q4 Promo | Active | +14.2%"',
    '  - row "Weekend Flash | Live | 3,420"',
    '  - button "Refresh"',
    `  - button "${liveLabel}"`,
  ]
    .filter(Boolean)
    .join("\n");

  const domText = [
    '<main class="acme-shell">',
    banner
      ? '  <div class="alert-banner">Scheduled sync: Sun 02:00 SGT</div>'
      : null,
    '  <section class="campaigns-grid">...</section>',
    cssRefactor
      ? `  <div class="wrap_2a"><div class="row_9">\n    <button class="c_3m1p9">Refresh</button>\n    <button class="${buttonClass}" data-action="export">${liveLabel}</button>\n  </div></div>`
      : `  <div class="actions">\n    <button class="btn-secondary">Refresh</button>\n    <button class="${buttonClass}" data-action="export">${liveLabel}</button>\n  </div>`,
    "</main>",
  ]
    .filter(Boolean)
    .join("\n");

  const statusPillClass = (status: SimulationResult["status"]) => {
    if (status === "pass")
      return "cas-status-pass border border-emerald-500/60 bg-emerald-500/15";
    if (status === "paused")
      return "cas-status-warn border border-amber-500/60 bg-amber-500/15";
    return "cas-status-fail border border-rose-500/60 bg-rose-500/15";
  };

  const traceToneClass = (tone: TraceLine["tone"]) => {
    if (tone === "ok") return "cas-tone-pass";
    if (tone === "warn") return "cas-tone-warn";
    if (tone === "error") return "cas-tone-fail";
    return "text-skin-base opacity-85";
  };

  const total10Vision = VISION_TOKENS_PER_RUN * 10;
  const savedPct = Math.round(
    ((total10Vision - result.tokens10Runs) / total10Vision) * 100
  );
  const previousPatchName = patchedLabel ?? "Export CSV";

  // Accurate top-bar token verdict (never celebrates 100% fewer tokens on a broken strategy!)
  const tokenVerdict =
    result.status === "fail"
      ? {
          text: "0/10 runs succeeded (Broken)",
          className: "cas-tone-fail font-semibold",
        }
      : strategy === "vision"
        ? {
            text: "Baseline (45,000 tokens / 10 runs)",
            className: "cas-tone-warn font-semibold",
          }
        : {
            text: `${savedPct}% fewer tokens`,
            className: "cas-tone-pass font-semibold",
          };

  return (
    <div
      className="not-prose my-6 border border-skin-line bg-skin-card bg-opacity-30 p-3 font-mono text-xs text-skin-base sm:p-4"
      aria-label="Interactive mock SaaS portal where dragging or renaming UI elements updates click automation strategies live"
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
        @keyframes cas-ripple {
          0% { transform: translate(-50%, -50%) scale(0.4); opacity: 0.95; }
          100% { transform: translate(-50%, -50%) scale(2.2); opacity: 0; }
        }
        .cas-ripple-anim {
          animation: cas-ripple 650ms ease-out forwards;
        }
      `}</style>

      {/* Top header */}
      <div className="mb-3 flex flex-col gap-2 border-b border-skin-line pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-skin-accent">
            Interactive Mock Portal
          </div>
          <div className="text-[11px] opacity-75">
            Drag the blue button, rename it, or toggle layout shifts, then hit{" "}
            <strong>Simulate Click</strong>.
          </div>
        </div>
        <button
          type="button"
          onClick={handleReset}
          aria-label="Reset mock portal to baseline position and label"
          className="self-start border border-skin-line bg-skin-fill px-2.5 py-1 text-[11px] hover:border-skin-accent hover:text-skin-accent sm:self-auto"
        >
          Reset
        </button>
      </div>

      {/* Controls toolbar */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            markInteracted();
            setReplayState("idle");
            setBanner(v => !v);
          }}
          aria-pressed={banner}
          className={`border px-2 py-1 text-[10px] transition-colors ${
            banner
              ? "border-skin-accent bg-skin-accent text-skin-inverted"
              : "border-skin-line bg-skin-fill hover:border-skin-accent"
          }`}
        >
          {banner ? "✓ " : "+ "}Maintenance Banner
        </button>
        <button
          type="button"
          onClick={() => {
            markInteracted();
            setReplayState("idle");
            setCssRefactor(v => !v);
          }}
          aria-pressed={cssRefactor}
          className={`border px-2 py-1 text-[10px] transition-colors ${
            cssRefactor
              ? "border-skin-accent bg-skin-accent text-skin-inverted"
              : "border-skin-line bg-skin-fill hover:border-skin-accent"
          }`}
        >
          {cssRefactor ? "✓ " : "+ "}CSS Refactor
        </button>

        <div className="flex items-center gap-1 border border-skin-line bg-skin-fill px-2 py-0.5">
          <label htmlFor="cas-btn-label" className="text-[10px] opacity-70">
            Label:
          </label>
          <input
            id="cas-btn-label"
            type="text"
            value={buttonLabel}
            maxLength={20}
            onChange={e => {
              markInteracted();
              setReplayState("idle");
              setButtonLabel(e.target.value);
            }}
            aria-label="Edit the Export CSV button label in the mock portal"
            className="w-28 bg-transparent px-1 py-0.5 text-[10px] text-skin-base outline-none focus:text-skin-accent"
          />
          <button
            type="button"
            onClick={handleQuickRename}
            className="border-l border-skin-line pl-1.5 text-[9px] text-skin-accent hover:opacity-75"
            aria-label="Toggle button label between Export CSV and Download Report"
          >
            Swap
          </button>
        </div>
      </div>

      {/* Main two-column layout */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* Left pane: Authentic SaaS Browser Mockup (explicit light SaaS palette for realism in both blog themes) */}
        <div
          className="flex flex-col overflow-hidden rounded-lg border shadow-md"
          style={{
            backgroundColor: "#ffffff",
            borderColor: "#cbd5e1",
            color: "#0f172a",
            fontFamily:
              'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
          }}
        >
          {/* macOS-style browser chrome */}
          <div
            className="flex items-center justify-between gap-2 border-b px-2.5 py-2"
            style={{ backgroundColor: "#f1f5f9", borderColor: "#e2e8f0" }}
          >
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <div
                className="flex shrink-0 items-center gap-1"
                aria-hidden="true"
              >
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: "#f87171" }}
                />
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: "#fbbf24" }}
                />
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: "#34d399" }}
                />
              </div>
              <div
                className="flex min-w-0 flex-1 items-center gap-1 truncate rounded px-2 py-0.5 text-[10px]"
                style={{
                  backgroundColor: "#ffffff",
                  border: "1px solid #e2e8f0",
                  color: "#475569",
                }}
              >
                <span aria-hidden="true" style={{ color: "#16a34a" }}>
                  ●
                </span>
                <span className="truncate">portal.acme.internal/campaigns</span>
              </div>
            </div>

            <div
              className="flex shrink-0 gap-1"
              role="tablist"
              aria-label="Mock portal view"
            >
              {(
                [
                  { id: "ui", label: "App" },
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
                  className="rounded px-1.5 py-0.5 text-[9px] font-medium transition-colors"
                  style={{
                    backgroundColor:
                      portalView === tab.id ? "#0f172a" : "#e2e8f0",
                    color: portalView === tab.id ? "#ffffff" : "#334155",
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {portalView === "ui" && (
            <div className="flex flex-1 flex-col">
              {/* SaaS top nav bar */}
              <div
                className="flex items-center justify-between border-b px-3 py-2"
                style={{ backgroundColor: "#ffffff", borderColor: "#f1f5f9" }}
              >
                <div className="flex items-center gap-2">
                  <span
                    className="inline-flex h-5 w-5 items-center justify-center rounded text-[10px] font-bold"
                    style={{ backgroundColor: "#2563eb", color: "#ffffff" }}
                  >
                    A
                  </span>
                  <span
                    className="text-[11px] font-semibold"
                    style={{ color: "#0f172a" }}
                  >
                    Acme Hub
                  </span>
                  <span
                    className="ml-1 rounded px-1.5 py-0.5 text-[9px] font-medium"
                    style={{ backgroundColor: "#eff6ff", color: "#1d4ed8" }}
                  >
                    Campaigns
                  </span>
                </div>
                <span
                  className="rounded-full px-2 py-0.5 text-[9px] font-medium"
                  style={{ backgroundColor: "#f1f5f9", color: "#475569" }}
                >
                  GS · SSO
                </span>
              </div>

              {/* Optional maintenance banner pushing content down */}
              {banner && (
                <div
                  className="flex items-center justify-between border-b px-3 text-[10px] font-medium"
                  style={{
                    height: `${BANNER_SHIFT_PX}px`,
                    backgroundColor: "#fef3c7",
                    borderColor: "#fcd34d",
                    color: "#92400e",
                  }}
                >
                  <span>Scheduled sync window: Sun 02:00 SGT</span>
                  <span className="text-[9px] opacity-80">
                    +{BANNER_SHIFT_PX}px
                  </span>
                </div>
              )}

              {/* Interactive dotted SaaS workspace canvas */}
              <div
                ref={canvasRef}
                className="relative w-full select-none overflow-hidden"
                style={{
                  height: `${CANVAS_H}px`,
                  backgroundColor: "#f8fafc",
                  backgroundImage:
                    "radial-gradient(#cbd5e1 0.85px, transparent 0.85px)",
                  backgroundSize: "14px 14px",
                }}
              >
                {/* Realistic SaaS campaign rows */}
                <div className="pointer-events-none space-y-1.5 p-2.5">
                  <div
                    className="flex items-center justify-between rounded-md border px-2.5 py-1.5 shadow-sm"
                    style={{
                      backgroundColor: "#ffffff",
                      borderColor: "#e2e8f0",
                    }}
                  >
                    <div>
                      <div
                        className="text-[10px] font-semibold"
                        style={{ color: "#0f172a" }}
                      >
                        Q4 Promo Bundle
                      </div>
                      <div className="text-[9px]" style={{ color: "#64748b" }}>
                        12 merchants · +14.2%
                      </div>
                    </div>
                    <span
                      className="rounded-full px-2 py-0.5 text-[9px] font-semibold"
                      style={{ backgroundColor: "#dcfce7", color: "#15803d" }}
                    >
                      Active
                    </span>
                  </div>
                  <div
                    className="flex items-center justify-between rounded-md border px-2.5 py-1.5 shadow-sm"
                    style={{
                      backgroundColor: "#ffffff",
                      borderColor: "#e2e8f0",
                    }}
                  >
                    <div>
                      <div
                        className="text-[10px] font-semibold"
                        style={{ color: "#0f172a" }}
                      >
                        Weekend Flash
                      </div>
                      <div className="text-[9px]" style={{ color: "#64748b" }}>
                        3,420 redemptions
                      </div>
                    </div>
                    <span
                      className="rounded-full px-2 py-0.5 text-[9px] font-semibold"
                      style={{ backgroundColor: "#dbeafe", color: "#1d4ed8" }}
                    >
                      Live
                    </span>
                  </div>
                </div>

                {/* Static secondary Refresh button */}
                <span
                  className="pointer-events-none absolute rounded-md border px-2.5 py-1.5 text-[10px] font-medium shadow-sm"
                  style={{
                    left: "10px",
                    top: `${BASELINE_Y}px`,
                    backgroundColor: "#ffffff",
                    borderColor: "#cbd5e1",
                    color: "#334155",
                  }}
                >
                  Refresh
                </span>

                {/* Dashed drift line + missed coordinate crosshair */}
                {result.overlay === "miss_pixels" && (
                  <svg
                    className="pointer-events-none absolute inset-0 h-full w-full"
                    style={{ fill: "none" }}
                    aria-hidden="true"
                  >
                    <line
                      x1={oldClickX}
                      y1={Math.max(14, oldClickY)}
                      x2={btnCenterX}
                      y2={btnCenterY}
                      stroke="rgba(225, 29, 72, 0.6)"
                      strokeWidth="1.3"
                      strokeDasharray="3 3"
                    />
                    <circle
                      cx={oldClickX}
                      cy={Math.max(14, oldClickY)}
                      r="11"
                      stroke="#e11d48"
                      strokeWidth="1.6"
                      strokeDasharray="3 2"
                    />
                    <text
                      x={Math.max(
                        8,
                        Math.min(oldClickX - 30, canvasWidth - 88)
                      )}
                      y={Math.max(12, oldClickY - 14)}
                      fontSize="8.5"
                      fontWeight="700"
                      fill="#be123c"
                    >
                      OLD (x, y)
                    </text>
                  </svg>
                )}

                {/* Draggable SaaS Primary Action Button */}
                <button
                  ref={btnRef}
                  type="button"
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  aria-label={`Drag "${liveLabel}" button anywhere inside the mock portal`}
                  className={`absolute flex touch-none items-center gap-1 rounded-md px-2.5 py-1.5 text-[10px] font-semibold shadow-sm transition-shadow ${
                    isDragging
                      ? "cursor-grabbing shadow-lg"
                      : "cursor-grab hover:shadow"
                  }`}
                  style={{
                    left: `${currentBtnLeft}px`,
                    top: `${currentBtnTop}px`,
                    backgroundColor:
                      result.overlay === "candidate"
                        ? "#d97706"
                        : result.overlay === "hit" && replayState === "landed"
                          ? "#059669"
                          : "#2563eb",
                    color: "#ffffff",
                    boxShadow:
                      result.overlay === "candidate"
                        ? "0 0 0 3px rgba(217, 119, 6, 0.3)"
                        : result.overlay === "hit" && replayState === "landed"
                          ? "0 0 0 3px rgba(16, 185, 129, 0.35)"
                          : "0 1px 2px rgba(15, 23, 42, 0.16)",
                  }}
                >
                  <span className="opacity-70" aria-hidden="true">
                    ⋮⋮
                  </span>
                  <span className="max-w-[116px] truncate">{liveLabel}</span>
                </button>

                {/* Animated ripple ring on click landing */}
                {replayState === "landed" && result.overlay !== "timeout" && (
                  <span
                    className="cas-ripple-anim pointer-events-none absolute h-8 w-8 rounded-full border-2"
                    style={{
                      left: `${cursorTargetX}px`,
                      top: `${cursorTargetY}px`,
                      borderColor:
                        result.overlay === "miss_pixels"
                          ? "#e11d48"
                          : result.overlay === "candidate"
                            ? "#d97706"
                            : "#059669",
                    }}
                    aria-hidden="true"
                  />
                )}

                {/* Animated gliding cursor */}
                {replayState !== "idle" && result.overlay !== "timeout" && (
                  <div
                    className="pointer-events-none absolute z-20"
                    style={{
                      left:
                        replayState === "moving" || replayState === "landed"
                          ? `${cursorTargetX}px`
                          : "22px",
                      top:
                        replayState === "moving" || replayState === "landed"
                          ? `${cursorTargetY}px`
                          : "24px",
                      transition:
                        "left 420ms cubic-bezier(0.22, 1, 0.36, 1), top 420ms cubic-bezier(0.22, 1, 0.36, 1)",
                    }}
                    aria-hidden="true"
                  >
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      className="h-4 w-4 drop-shadow"
                      style={{ fill: "none" }}
                    >
                      <path
                        d="M5 3L19 12L12 13.5L9.5 21L5 3Z"
                        fill="#0f172a"
                        stroke="#ffffff"
                        strokeWidth="1.8"
                      />
                    </svg>
                  </div>
                )}

                {/* Timeout status chip for CSS / ARIA failure */}
                {replayState === "landed" && result.overlay === "timeout" && (
                  <div
                    className="pointer-events-none absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2 rounded-md border px-2.5 py-1 text-[10px] font-semibold shadow-md"
                    style={{
                      backgroundColor: "#fff1f2",
                      borderColor: "#fda4af",
                      color: "#be123c",
                    }}
                  >
                    Searching… Timeout (0 matches)
                  </div>
                )}

                {/* Subtle drag hint */}
                <span
                  className="pointer-events-none absolute bottom-1.5 left-2.5 rounded px-1.5 py-0.5 text-[9px]"
                  style={{
                    backgroundColor: "rgba(255,255,255,0.85)",
                    color: "#64748b",
                  }}
                >
                  Drag blue button anywhere
                </span>
              </div>

              {/* Browser footer metadata strip */}
              <div
                className="flex flex-wrap items-center justify-between gap-2 border-t px-2.5 py-1.5 font-mono text-[9px]"
                style={{
                  backgroundColor: "#f1f5f9",
                  borderColor: "#e2e8f0",
                  color: "#475569",
                }}
              >
                <span>
                  pos: ({Math.round(currentBtnLeft)},{" "}
                  {Math.round(currentBtnTop + (banner ? BANNER_SHIFT_PX : 0))})
                </span>
                <span>
                  class: <code>.{buttonClass}</code>
                </span>
              </div>
            </div>
          )}

          {portalView === "axtree" && (
            <pre
              className="flex-1 overflow-x-auto p-3 font-mono text-[10px] leading-relaxed"
              style={{ backgroundColor: "#0f172a", color: "#e2e8f0" }}
            >
              <code>{axTreeText}</code>
            </pre>
          )}

          {portalView === "dom" && (
            <pre
              className="flex-1 overflow-x-auto p-3 font-mono text-[10px] leading-relaxed"
              style={{ backgroundColor: "#0f172a", color: "#e2e8f0" }}
            >
              <code>{domText}</code>
            </pre>
          )}
        </div>

        {/* Right pane: Token meter, 5 strategies, active code + Simulate button, trace */}
        <div className="flex flex-col gap-2.5 border border-skin-line bg-skin-fill p-3">
          {/* 10-run token comparison strip */}
          <div className="border border-skin-line bg-skin-card bg-opacity-30 p-2">
            <div className="mb-1 flex flex-wrap items-center justify-between gap-1 text-[10px]">
              <span className="opacity-75">10-run tokens</span>
              <span className={tokenVerdict.className}>
                {tokenVerdict.text}
              </span>
            </div>
            <div className="space-y-1 text-[9px]">
              <div className="flex items-center gap-2">
                <span className="w-16 shrink-0 opacity-70">AI Skill:</span>
                <div className="h-2 flex-1 bg-skin-card-muted">
                  <div className="h-2 w-full bg-rose-500/75" />
                </div>
                <span className="w-11 text-right opacity-80">45,000</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-16 shrink-0 truncate opacity-70">
                  {currentStrategy.shortLabel}:
                </span>
                <div className="h-2 flex-1 bg-skin-card-muted">
                  <div
                    className={`h-2 transition-all ${
                      result.status === "fail"
                        ? "bg-rose-500/70"
                        : strategy === "vision"
                          ? "bg-amber-500/80"
                          : "bg-emerald-500/80"
                    }`}
                    style={{
                      width: `${
                        result.status === "fail"
                          ? 0
                          : Math.max(
                              result.tokens10Runs > 0 ? 4 : 0,
                              Math.round(
                                (result.tokens10Runs / total10Vision) * 100
                              )
                            )
                      }%`,
                    }}
                  />
                </div>
                <span className="w-11 text-right font-semibold">
                  {result.tokens10Runs.toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          {/* 5 selectable strategy cards */}
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {STRATEGIES.map(item => {
              const liveEval = matrix.find(m => m.id === item.id)?.eval;
              const pillText =
                liveEval?.status === "pass"
                  ? "PASS"
                  : liveEval?.status === "paused"
                    ? "GATE"
                    : "FAIL";
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    markInteracted();
                    setStrategy(item.id);
                    setReplayState("idle");
                  }}
                  aria-pressed={strategy === item.id}
                  className={`border px-2 py-1.5 text-left transition-colors ${
                    strategy === item.id
                      ? "border-skin-accent bg-skin-accent text-skin-inverted"
                      : "border-skin-line bg-skin-card bg-opacity-30 hover:border-skin-accent"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 text-[10px] font-semibold">
                    <span className="truncate">{item.shortLabel}</span>
                    <span className="text-[8.5px] opacity-85">{pillText}</span>
                  </div>
                  <div className="truncate text-[8.5px] opacity-75">
                    {item.summary}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active locator snippet + Simulate Click replay button */}
          <div className="flex items-center justify-between gap-2 border border-skin-line bg-skin-card bg-opacity-30 px-2 py-1.5">
            <code className="min-w-0 flex-1 truncate text-[10px] text-skin-base">
              {currentStrategy.code}
            </code>
            <button
              type="button"
              onClick={triggerSimulateClick}
              aria-label="Animate simulated click on the mock portal"
              className="shrink-0 rounded px-2.5 py-1 text-[10px] font-semibold transition-opacity hover:opacity-90"
              style={{ backgroundColor: "#2563eb", color: "#ffffff" }}
            >
              Simulate Click ▶
            </button>
          </div>

          {/* Execution trace */}
          <div
            className="flex-1 border border-skin-line bg-skin-card bg-opacity-20 p-2.5"
            aria-live="polite"
          >
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-skin-line pb-1.5">
              <span
                className={`px-1.5 py-0.5 text-[9px] font-semibold ${statusPillClass(result.status)}`}
              >
                {result.badge}
              </span>
              <div className="flex gap-2.5 text-[9px] opacity-80">
                <span>{result.latencyMs}ms</span>
                <span>{result.tokensThisRun.toLocaleString()} tok/run</span>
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
              <div className="mt-2.5 border border-amber-500/40 bg-skin-fill p-2">
                <div className="mb-1 text-[9px] font-semibold uppercase tracking-wide opacity-70">
                  Proposed Locator Diff
                </div>
                <pre className="mb-2 overflow-x-auto text-[10px] leading-snug">
                  <code className="cas-tone-fail block">
                    {`- getByRole('button', { name: '${previousPatchName}' })`}
                  </code>
                  <code className="cas-tone-pass block">
                    {`+ getByRole('button', { name: '${liveLabel}' })`}
                  </code>
                </pre>
                <button
                  type="button"
                  onClick={handleApprovePatch}
                  aria-label="Approve proposed locator diff and lock for zero-token runs"
                  className="w-full rounded px-2 py-1 text-[10px] font-semibold text-white hover:opacity-90"
                  style={{ backgroundColor: "#047857" }}
                >
                  Approve Diff &amp; Lock (0 tokens/run)
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
