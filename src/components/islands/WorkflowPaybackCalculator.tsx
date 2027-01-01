import { useMemo, useRef, useState } from "react";
import { trackEvent } from "@utils/trackEvent";

function formatDuration(totalSeconds: number): string {
  const s = Math.max(1, Math.round(totalSeconds));
  if (s < 60) return `${s}s`;
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  if (mins < 60) return rem > 0 ? `${mins}m ${rem}s` : `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return remMins > 0 ? `${hrs}h ${remMins}m` : `${hrs}h`;
}

export default function WorkflowPaybackCalculator() {
  const [runsPerMonth, setRunsPerMonth] = useState(8);
  const [clicksPerRun, setClicksPerRun] = useState(8);
  const [uiChanges, setUiChanges] = useState(1);
  const [variesDaily, setVariesDaily] = useState(false);
  const interactedRef = useRef(false);

  const markInteracted = () => {
    if (!interactedRef.current) {
      interactedRef.current = true;
      trackEvent("sandbox_interacted", {
        sandbox: "workflow_payback_calculator",
      });
    }
  };

  const calc = useMemo(() => {
    const runs6Mo = runsPerMonth * 6;
    const skillTokens = runs6Mo * clicksPerRun * 650;
    const skillSeconds = runs6Mo * clicksPerRun * 3.2;

    const setupTokens = clicksPerRun * 750;
    const driftTokens = uiChanges * 1500;
    const pwTokens = setupTokens + driftTokens;
    const pwSeconds = runs6Mo * clicksPerRun * 0.25 + uiChanges * 3;

    const tokenSavingsPct =
      skillTokens > 0
        ? Math.max(
            0,
            Math.round(((skillTokens - pwTokens) / skillTokens) * 100)
          )
        : 0;

    let verdict: {
      badge: string;
      tone: "skill" | "optimize";
      detail: string;
    };

    if (variesDaily) {
      verdict = {
        badge: "Keep as a Claude in Chrome skill",
        tone: "skill",
        detail:
          "Because your inputs vary from run to run, keeping this as a browser skill lets you adapt in plain English instead of rewriting code, even though it uses more tokens.",
      };
    } else if (runsPerMonth <= 2 || tokenSavingsPct < 45) {
      verdict = {
        badge: "Keep as a Claude in Chrome skill for now",
        tone: "skill",
        detail:
          "At this frequency, the upfront effort to move into Playwright barely pays back. Revisit once you run it every week.",
      };
    } else {
      verdict = {
        badge: "Worth optimizing to Playwright",
        tone: "optimize",
        detail: `Fixed steps running ${runsPerMonth}×/month save ~${tokenSavingsPct}% in tokens over 6 months and cut total wait time from ${formatDuration(skillSeconds)} down to ${formatDuration(pwSeconds)}.`,
      };
    }

    return {
      runs6Mo,
      skillTokens,
      skillSeconds,
      pwTokens,
      pwSeconds,
      tokenSavingsPct,
      verdict,
    };
  }, [runsPerMonth, clicksPerRun, uiChanges, variesDaily]);

  const maxTokens = Math.max(calc.skillTokens, calc.pwTokens, 1);
  const maxSecs = Math.max(calc.skillSeconds, calc.pwSeconds, 1);

  return (
    <div
      className="not-prose my-6 border border-skin-line bg-skin-card bg-opacity-30 p-3 font-mono text-xs text-skin-base sm:p-4"
      aria-label="Calculator estimating 6-month tokens and wait time to decide between a Claude in Chrome skill and Playwright"
    >
      <style>{`
        .wpc-pass { color: #047857; }
        .wpc-warn { color: #92400e; }
        html[data-theme="dark"] .wpc-pass { color: #6ee7b7; }
        html[data-theme="dark"] .wpc-warn { color: #fcd34d; }
      `}</style>

      <div className="mb-3 border-b border-skin-line pb-2.5">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-skin-accent">
          Should I Optimize This Workflow?
        </div>
        <div className="text-[11px] opacity-75">
          6-month estimate comparing a Claude in Chrome skill against Playwright
          + Self-Heal.
        </div>
      </div>

      {/* Controls */}
      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="border border-skin-line bg-skin-fill p-2.5">
          <div className="mb-1.5 flex items-center justify-between text-[10px]">
            <label htmlFor="wpc-runs" className="opacity-80">
              Runs per month
            </label>
            <span className="font-semibold text-skin-accent">
              {runsPerMonth}× ({calc.runs6Mo} in 6 mo)
            </span>
          </div>
          <input
            id="wpc-runs"
            type="range"
            min={1}
            max={30}
            value={runsPerMonth}
            onChange={e => {
              markInteracted();
              setRunsPerMonth(Number(e.target.value));
            }}
            className="w-full accent-blue-600"
          />
        </div>

        <div className="border border-skin-line bg-skin-fill p-2.5">
          <div className="mb-1.5 flex items-center justify-between text-[10px]">
            <label htmlFor="wpc-clicks" className="opacity-80">
              Clicks per run
            </label>
            <span className="font-semibold text-skin-accent">
              {clicksPerRun} clicks
            </span>
          </div>
          <input
            id="wpc-clicks"
            type="range"
            min={3}
            max={20}
            value={clicksPerRun}
            onChange={e => {
              markInteracted();
              setClicksPerRun(Number(e.target.value));
            }}
            className="w-full accent-blue-600"
          />
        </div>

        <div className="border border-skin-line bg-skin-fill p-2.5">
          <div className="mb-1.5 text-[10px] opacity-80">
            Portal UI changes (per 6 mo)
          </div>
          <div className="grid grid-cols-3 gap-1">
            {[
              { value: 1, label: "Rare (1×)" },
              { value: 2, label: "Quarterly (2×)" },
              { value: 6, label: "Frequent (6×)" },
            ].map(opt => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  markInteracted();
                  setUiChanges(opt.value);
                }}
                aria-pressed={uiChanges === opt.value}
                className={`border px-1.5 py-1 text-[9.5px] transition-colors ${
                  uiChanges === opt.value
                    ? "border-skin-accent bg-skin-accent text-skin-inverted"
                    : "border-skin-line bg-skin-card bg-opacity-30 hover:border-skin-accent"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="border border-skin-line bg-skin-fill p-2.5">
          <div className="mb-1.5 text-[10px] opacity-80">
            Do inputs vary day to day?
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => {
                markInteracted();
                setVariesDaily(false);
              }}
              aria-pressed={!variesDaily}
              className={`border px-2 py-1 text-[9.5px] transition-colors ${
                !variesDaily
                  ? "border-skin-accent bg-skin-accent text-skin-inverted"
                  : "border-skin-line bg-skin-card bg-opacity-30 hover:border-skin-accent"
              }`}
            >
              Fixed steps
            </button>
            <button
              type="button"
              onClick={() => {
                markInteracted();
                setVariesDaily(true);
              }}
              aria-pressed={variesDaily}
              className={`border px-2 py-1 text-[9.5px] transition-colors ${
                variesDaily
                  ? "border-skin-accent bg-skin-accent text-skin-inverted"
                  : "border-skin-line bg-skin-card bg-opacity-30 hover:border-skin-accent"
              }`}
            >
              Varies daily
            </button>
          </div>
        </div>
      </div>

      {/* Verdict banner */}
      <div
        className={`mb-4 border p-3 ${
          calc.verdict.tone === "optimize"
            ? "border-emerald-500/60 bg-emerald-500/10"
            : "border-amber-500/60 bg-amber-500/10"
        }`}
        aria-live="polite"
      >
        <div
          className={`mb-1 text-[11px] font-semibold ${
            calc.verdict.tone === "optimize" ? "wpc-pass" : "wpc-warn"
          }`}
        >
          {calc.verdict.badge}
        </div>
        <div className="text-[10px] leading-relaxed opacity-90">
          {calc.verdict.detail}
        </div>
      </div>

      {/* Side-by-side 6-month bars */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="border border-skin-line bg-skin-fill p-2.5">
          <div className="mb-2 text-[10px] font-semibold">
            6-month token usage (est.)
          </div>
          <div className="space-y-2 text-[9.5px]">
            <div>
              <div className="mb-0.5 flex justify-between opacity-80">
                <span>AI Skill (every run)</span>
                <span>{calc.skillTokens.toLocaleString()}</span>
              </div>
              <div className="h-2.5 w-full bg-skin-card-muted">
                <div
                  className="h-2.5 bg-rose-500/75 transition-all"
                  style={{
                    width: `${Math.max(2, Math.round((calc.skillTokens / maxTokens) * 100))}%`,
                  }}
                />
              </div>
            </div>
            <div>
              <div className="mb-0.5 flex justify-between">
                <span>Playwright + Self-Heal</span>
                <span className="font-semibold">
                  {calc.pwTokens.toLocaleString()}
                </span>
              </div>
              <div className="h-2.5 w-full bg-skin-card-muted">
                <div
                  className="h-2.5 bg-emerald-500/80 transition-all"
                  style={{
                    width: `${Math.max(2, Math.round((calc.pwTokens / maxTokens) * 100))}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="border border-skin-line bg-skin-fill p-2.5">
          <div className="mb-2 text-[10px] font-semibold">
            6-month wait time (est.)
          </div>
          <div className="space-y-2 text-[9.5px]">
            <div>
              <div className="mb-0.5 flex justify-between opacity-80">
                <span>AI Skill (every run)</span>
                <span>{formatDuration(calc.skillSeconds)}</span>
              </div>
              <div className="h-2.5 w-full bg-skin-card-muted">
                <div
                  className="h-2.5 bg-rose-500/75 transition-all"
                  style={{
                    width: `${Math.max(2, Math.round((calc.skillSeconds / maxSecs) * 100))}%`,
                  }}
                />
              </div>
            </div>
            <div>
              <div className="mb-0.5 flex justify-between">
                <span>Playwright + Self-Heal</span>
                <span className="font-semibold">
                  {formatDuration(calc.pwSeconds)}
                </span>
              </div>
              <div className="h-2.5 w-full bg-skin-card-muted">
                <div
                  className="h-2.5 bg-emerald-500/80 transition-all"
                  style={{
                    width: `${Math.max(2, Math.round((calc.pwSeconds / maxSecs) * 100))}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-2.5 text-[9.5px] opacity-65">
        Illustrative estimates assuming ~650 tokens &amp; ~3.2s per AI click vs.
        ~0.25s per Playwright click, plus ~1,500 tokens per UI label fix.
      </div>
    </div>
  );
}
