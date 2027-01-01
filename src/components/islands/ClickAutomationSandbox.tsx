import { useMemo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { trackEvent } from "@utils/trackEvent";

type StrategyId = "pixels" | "css" | "aria" | "self_heal";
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
  overlay: "none" | "miss_pixels" | "hit" | "candidate";
  canApprovePatch: boolean;
}

const CANVAS_H = 148;
const BTN_W_APPROX = 128;
const BTN_H_APPROX = 34;
const BASELINE_X = 186;
const BASELINE_Y = 92;
const BANNER_SHIFT_PX = 38;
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
    label: "Raw (x, y) Pixels",
    shortLabel: "Pixels",
    code: "page.mouse.click(250, 109)",
    summary: "Fixed screen coordinate",
  },
  {
    id: "css",
    label: "CSS Path",
    shortLabel: "CSS",
    code: "div.actions > button.btn-export-csv",
    summary: "Class & wrapper selector",
  },
  {
    id: "aria",
    label: "Playwright ARIA",
    shortLabel: "ARIA",
    code: "page.getByRole('button', { name: 'Export CSV' })",
    summary: "Accessibility Tree role",
  },
  {
    id: "self_heal",
    label: "Playwright + Self-Heal",
    shortLabel: "Self-Heal",
    code: "resilientLocate(page, exportCsvStep)",
    summary: "0 tokens normally, diff on drift",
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
  const expectedAria = opts.patchedLabel ?? "Export CSV";
  const totalDx = Math.round(opts.dragOffset.dx);
  const totalDy = Math.round(
    opts.dragOffset.dy + (opts.banner ? BANNER_SHIFT_PX : 0)
  );
  const driftDist = Math.round(Math.hypot(totalDx, totalDy));

  if (strategy === "pixels") {
    if (driftDist > HIT_TOLERANCE_PX) {
      const reasons: string[] = [];
      if (opts.banner) reasons.push(`+${BANNER_SHIFT_PX}px banner shift`);
      if (Math.abs(totalDx) > 2 || Math.abs(opts.dragOffset.dy) > 2) {
        reasons.push(
          `dragged (${totalDx >= 0 ? "+" : ""}${totalDx}, ${Math.round(opts.dragOffset.dy) >= 0 ? "+" : ""}${Math.round(opts.dragOffset.dy)})px`
        );
      }
      return {
        status: "fail",
        badge: "FAIL · MISSED TARGET",
        latencyMs: 120,
        tokensThisRun: 0,
        tokens10Runs: 0,
        overlay: "miss_pixels",
        canApprovePatch: false,
        lines: [
          {
            time: "0ms",
            text: `Pointer aimed at recorded baseline (${BASELINE_X + 64}, ${BASELINE_Y + 17}).`,
            tone: "normal",
          },
          {
            time: "120ms",
            text: `Missed "${liveLabel}" by ${driftDist}px (${reasons.join(" + ")}). Clicked empty canvas.`,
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
          text: `Moving pointer to fixed coordinate (${BASELINE_X + 64}, ${BASELINE_Y + 17}).`,
          tone: "normal",
        },
        {
          time: "120ms",
          text: `Hit "${liveLabel}" (drift ${driftDist}px <= ${HIT_TOLERANCE_PX}px). Try dragging it or adding a banner.`,
          tone: "warn",
        },
      ],
    };
  }

  if (strategy === "css") {
    if (opts.cssRefactor) {
      return {
        status: "fail",
        badge: "FAIL · SELECTOR BROKEN",
        latencyMs: 4000,
        tokensThisRun: 0,
        tokens10Runs: 0,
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
            text: "TimeoutError: 0 matches. CSS refactor hashed class to .c_9x4k2 inside a new wrapper <div>.",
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
          text: `Matched "${liveLabel}" despite ${driftDist > 0 ? `${driftDist}px movement` : "baseline position"}.`,
          tone: "ok",
        },
      ],
    };
  }

  if (strategy === "aria") {
    if (expectedAria !== liveLabel && liveLabel !== "Export CSV") {
      return {
        status: "fail",
        badge: "FAIL · LABEL DRIFT",
        latencyMs: 4000,
        tokensThisRun: 0,
        tokens10Runs: 0,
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
            text: `TimeoutError: button is now named "${liveLabel}". Try Playwright + Self-Heal to propose a fix.`,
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
          text: `Clicked "${liveLabel}" (0 tokens). Ignored ${driftDist}px movement and CSS classes.`,
          tone: "ok",
        },
      ],
    };
  }

  // self_heal strategy
  if (expectedAria === liveLabel) {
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
          text: `Primary locator: role='button' name='${expectedAria}'`,
          tone: "normal",
        },
        {
          time: "180ms",
          text: opts.patchedLabel
            ? `Matched approved patch for "${liveLabel}". Runs 2..N use 0 LLM tokens.`
            : `Matched "${liveLabel}" on first try (0 LLM tokens).`,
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
        text: `Primary locator timed out: role='button' name='${expectedAria}'`,
        tone: "warn",
      },
      {
        time: "1980ms",
        text: "Read AXTree snapshot (~1,500 tokens). Found button with matching data-action='export'.",
        tone: "normal",
      },
      {
        time: "2650ms",
        text: `Proposed locator update to "${liveLabel}". Waiting for human approval before locking.`,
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

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const dragStartRef = useRef<{
    pointerX: number;
    pointerY: number;
    startDx: number;
    startDy: number;
  } | null>(null);
  const interactedRef = useRef(false);

  const markInteracted = () => {
    if (!interactedRef.current) {
      interactedRef.current = true;
      trackEvent("sandbox_interacted", {
        sandbox: "click_automation_simulator",
      });
    }
  };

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

  const handlePointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    markInteracted();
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
    if (!dragStartRef.current || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const rawDx =
      dragStartRef.current.startDx +
      (e.clientX - dragStartRef.current.pointerX);
    const rawDy =
      dragStartRef.current.startDy +
      (e.clientY - dragStartRef.current.pointerY);

    const maxLeft = Math.max(8, rect.width - BTN_W_APPROX - 8);
    const clampedLeft = Math.min(Math.max(8, BASELINE_X + rawDx), maxLeft);
    const clampedTop = Math.min(
      Math.max(8, BASELINE_Y + rawDy),
      CANVAS_H - BTN_H_APPROX - 8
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
  };

  const handleQuickRename = () => {
    markInteracted();
    setButtonLabel(prev =>
      prev.trim() === "Download Report" ? "Export CSV" : "Download Report"
    );
  };

  const handleApprovePatch = () => {
    markInteracted();
    setPatchedLabel(liveLabel);
  };

  const currentStrategy =
    STRATEGIES.find(s => s.id === strategy) ?? STRATEGIES[0];
  const currentBtnLeft = Math.max(8, Math.min(BASELINE_X + dragOffset.dx, 260));
  const currentBtnTop = Math.max(
    8,
    Math.min(BASELINE_Y + dragOffset.dy, CANVAS_H - BTN_H_APPROX - 8)
  );

  const axTreeText = [
    '- region "Partner Campaign Portal"',
    banner ? '  - banner "Scheduled sync: Sun 02:00 SGT"' : null,
    '  - heading "Campaigns" [level=2]',
    '  - table "Q4 Promo (Active), Weekend Flash (Live)"',
    '  - button "Refresh"',
    `  - button "${liveLabel}"`,
  ]
    .filter(Boolean)
    .join("\n");

  const domText = [
    '<section class="portal-shell">',
    banner
      ? '  <div class="alert-banner">Scheduled sync: Sun 02:00 SGT</div>'
      : null,
    '  <table class="campaigns">...</table>',
    cssRefactor
      ? `  <div class="wrap_2a"><div class="row_9">\n    <button class="c_3m1p9">Refresh</button>\n    <button class="${buttonClass}" data-action="export">${liveLabel}</button>\n  </div></div>`
      : `  <div class="actions">\n    <button class="btn-secondary">Refresh</button>\n    <button class="${buttonClass}" data-action="export">${liveLabel}</button>\n  </div>`,
    "</section>",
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

  // Old baseline center relative to workspace canvas (when banner shifts canvas down, old click stays at old spot!)
  const oldClickX = BASELINE_X + 64;
  const oldClickY = BASELINE_Y + 17 - (banner ? BANNER_SHIFT_PX : 0);
  const btnCenterX = currentBtnLeft + 60;
  const btnCenterY = currentBtnTop + 17;

  return (
    <div
      className="not-prose my-6 border border-skin-line bg-skin-card bg-opacity-30 p-3 font-mono text-xs text-skin-base sm:p-4"
      aria-label="Interactive mock frontend portal where dragging or renaming UI elements updates click automation strategies live"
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

      {/* Header */}
      <div className="mb-3 flex flex-col gap-2 border-b border-skin-line pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-skin-accent">
            Interactive Mock Portal
          </div>
          <div className="text-[11px] opacity-75">
            Drag the button, rename it, or toggle layout shifts to see which
            strategies break.
          </div>
        </div>
        <button
          type="button"
          onClick={handleReset}
          aria-label="Reset mock portal to baseline position and label"
          className="self-start border border-skin-line bg-skin-fill px-2.5 py-1 text-[11px] hover:border-skin-accent hover:text-skin-accent sm:self-auto"
        >
          Reset Portal
        </button>
      </div>

      {/* Controls row */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            markInteracted();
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
            Button label:
          </label>
          <input
            id="cas-btn-label"
            type="text"
            value={buttonLabel}
            maxLength={20}
            onChange={e => {
              markInteracted();
              setButtonLabel(e.target.value);
            }}
            aria-label="Edit the button label in the mock portal"
            className="w-28 bg-transparent px-1 py-0.5 text-[10px] text-skin-base outline-none focus:text-skin-accent"
          />
          <button
            type="button"
            onClick={handleQuickRename}
            className="border-l border-skin-line pl-1.5 text-[9px] text-skin-accent hover:opacity-75"
            aria-label="Quick toggle button label between Export CSV and Download Report"
          >
            Swap
          </button>
        </div>
      </div>

      {/* Main two-column area */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* Left pane: Visual Mock Browser Frontend */}
        <div className="flex flex-col border border-skin-line bg-skin-fill">
          {/* Mock browser chrome */}
          <div className="flex items-center justify-between gap-2 border-b border-skin-line bg-skin-card bg-opacity-50 px-2.5 py-1.5">
            <div className="flex items-center gap-1.5">
              <span className="inline-block h-2 w-2 rounded-full border border-skin-line bg-skin-fill" />
              <span className="inline-block h-2 w-2 rounded-full border border-skin-line bg-skin-fill" />
              <span className="inline-block h-2 w-2 rounded-full border border-skin-line bg-skin-fill" />
              <span className="ml-1 truncate text-[9px] opacity-65">
                portal.acme.internal
              </span>
            </div>
            <div
              className="flex gap-1"
              role="tablist"
              aria-label="Mock portal view"
            >
              {(
                [
                  { id: "ui", label: "Frontend" },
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
                  className={`border px-1.5 py-0.5 text-[9px] ${
                    portalView === tab.id
                      ? "border-skin-accent bg-skin-accent text-skin-inverted"
                      : "border-skin-line bg-skin-fill hover:border-skin-accent"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {portalView === "ui" && (
            <div className="flex flex-1 flex-col">
              {/* Optional shifting banner */}
              {banner && (
                <div
                  className="cas-tone-warn flex items-center justify-between border-b border-amber-500/50 bg-amber-500/15 px-3 text-[10px]"
                  style={{ height: `${BANNER_SHIFT_PX}px` }}
                >
                  <span>Scheduled sync: Sun 02:00 SGT</span>
                  <span className="opacity-70">+{BANNER_SHIFT_PX}px</span>
                </div>
              )}

              {/* Draggable portal workspace canvas */}
              <div
                ref={canvasRef}
                className="relative w-full select-none overflow-hidden bg-skin-card bg-opacity-20"
                style={{ height: `${CANVAS_H}px` }}
              >
                {/* Static portal header + mini campaign chips */}
                <div className="pointer-events-none p-2.5">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[11px] font-semibold">
                      Partner Campaigns
                    </span>
                    <span className="border border-skin-line bg-skin-fill px-1.5 py-0.5 text-[9px] opacity-70">
                      SSO: active
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 text-[9px]">
                    <div className="border border-skin-line bg-skin-fill px-2 py-1">
                      <div className="font-semibold">Q4 Promo</div>
                      <div className="opacity-65">Active</div>
                    </div>
                    <div className="border border-skin-line bg-skin-fill px-2 py-1">
                      <div className="font-semibold">Weekend Flash</div>
                      <div className="opacity-65">Live</div>
                    </div>
                  </div>
                </div>

                {/* Static Refresh button */}
                <span
                  className="pointer-events-none absolute border border-skin-line bg-skin-fill px-2 py-1.5 text-[10px] opacity-70"
                  style={{ left: "10px", top: `${BASELINE_Y}px` }}
                >
                  Refresh
                </span>

                {/* SVG overlay showing dashed drift line & missed fixed coordinate */}
                {result.overlay === "miss_pixels" && (
                  <svg
                    className="pointer-events-none absolute inset-0 h-full w-full"
                    style={{ fill: "none" }}
                    aria-hidden="true"
                  >
                    <line
                      x1={oldClickX}
                      y1={oldClickY}
                      x2={btnCenterX}
                      y2={btnCenterY}
                      stroke="rgba(225, 29, 72, 0.55)"
                      strokeWidth="1.2"
                      strokeDasharray="3 3"
                    />
                    <circle
                      cx={oldClickX}
                      cy={oldClickY}
                      r="11"
                      stroke="rgb(225, 29, 72)"
                      strokeWidth="1.5"
                      strokeDasharray="3 2"
                    />
                    <line
                      x1={oldClickX - 14}
                      y1={oldClickY}
                      x2={oldClickX + 14}
                      y2={oldClickY}
                      stroke="rgb(225, 29, 72)"
                      strokeWidth="1.1"
                    />
                    <line
                      x1={oldClickX}
                      y1={oldClickY - 14}
                      x2={oldClickX}
                      y2={oldClickY + 14}
                      stroke="rgb(225, 29, 72)"
                      strokeWidth="1.1"
                    />
                    <text
                      x={Math.max(8, oldClickX - 42)}
                      y={Math.max(12, oldClickY - 14)}
                      fontSize="8.5"
                      fontWeight="600"
                      fill="rgb(225, 29, 72)"
                    >
                      MISSED OLD (x, y)
                    </text>
                  </svg>
                )}

                {/* Draggable target button */}
                <button
                  type="button"
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  aria-label={`Drag target button "${liveLabel}" anywhere inside the mock portal`}
                  className={`absolute flex touch-none items-center gap-1 border px-2.5 py-1.5 text-[10px] font-semibold transition-shadow ${
                    isDragging ? "cursor-grabbing opacity-90" : "cursor-grab"
                  } ${
                    result.overlay === "hit"
                      ? "cas-tone-pass border-emerald-500 bg-emerald-500/15 ring-2 ring-emerald-500/40"
                      : result.overlay === "candidate"
                        ? "cas-tone-warn border-amber-500 bg-amber-500/15 ring-2 ring-amber-500/40"
                        : "border-skin-accent bg-skin-accent text-skin-inverted"
                  }`}
                  style={{
                    left: `${currentBtnLeft}px`,
                    top: `${currentBtnTop}px`,
                  }}
                >
                  <span className="opacity-60" aria-hidden="true">
                    ⋮⋮
                  </span>
                  <span className="max-w-[110px] truncate">{liveLabel}</span>
                </button>
              </div>

              {/* Footer metadata strip */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-skin-line px-2.5 py-1.5 text-[9px] opacity-75">
                <span>
                  pos: ({Math.round(currentBtnLeft)},{" "}
                  {Math.round(currentBtnTop + (banner ? BANNER_SHIFT_PX : 0))})
                </span>
                <span>
                  class: <code>.{buttonClass}</code>
                  {cssRefactor ? " (nested)" : ""}
                </span>
                <span>Drag button ↗</span>
              </div>
            </div>
          )}

          {portalView === "axtree" && (
            <pre className="flex-1 overflow-x-auto bg-skin-card bg-opacity-20 p-2.5 text-[10px] leading-relaxed">
              <code>{axTreeText}</code>
            </pre>
          )}

          {portalView === "dom" && (
            <pre className="flex-1 overflow-x-auto bg-skin-card bg-opacity-20 p-2.5 text-[10px] leading-relaxed">
              <code>{domText}</code>
            </pre>
          )}
        </div>

        {/* Right pane: 10-run token meter, strategies, and trace */}
        <div className="flex flex-col gap-2.5 border border-skin-line bg-skin-fill p-3">
          {/* 10-run token comparison strip */}
          <div className="border border-skin-line bg-skin-card bg-opacity-30 p-2">
            <div className="mb-1 flex items-center justify-between text-[10px]">
              <span className="opacity-75">10-run token estimate</span>
              <span className="cas-tone-pass font-semibold">
                {savedPct === 100
                  ? "100% fewer tokens"
                  : `${savedPct}% fewer tokens`}
              </span>
            </div>
            <div className="space-y-1 text-[9px]">
              <div className="flex items-center gap-2">
                <span className="w-20 shrink-0 opacity-70">Vision AI:</span>
                <div className="h-2 flex-1 bg-skin-card-muted">
                  <div className="h-2 w-full bg-rose-500/70" />
                </div>
                <span className="w-12 text-right opacity-80">45,000</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-20 shrink-0 opacity-70">
                  {currentStrategy.shortLabel}:
                </span>
                <div className="h-2 flex-1 bg-skin-card-muted">
                  <div
                    className="h-2 bg-emerald-500/80 transition-all"
                    style={{
                      width: `${Math.max(result.tokens10Runs > 0 ? 4 : 0, Math.round((result.tokens10Runs / total10Vision) * 100))}%`,
                    }}
                  />
                </div>
                <span className="w-12 text-right font-semibold">
                  {result.tokens10Runs.toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          {/* 4 selectable strategy cards with live status pills */}
          <div className="grid grid-cols-2 gap-1.5">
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
                    <span className="text-[9px] opacity-85">{pillText}</span>
                  </div>
                  <div className="truncate text-[9px] opacity-75">
                    {item.summary}
                  </div>
                </button>
              );
            })}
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
                  className="w-full border border-emerald-700 bg-emerald-700 px-2 py-1 text-[10px] font-semibold text-white hover:bg-emerald-800"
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
