import { useMemo, useRef, useState } from "react";
import { trackEvent } from "@utils/trackEvent";

const INITIAL_GRID: string[][] = [
  ["Outlet 1", "Manager", "Daniel", "", "Outlet 3", "Manager", "Priya"],
  ["", "Staff", "Jack", "", "", "Staff", "Wei Jie"],
  ["", "Staff", "Aisha", "", "", "Staff", "Marcus"],
  ["", "Hours", "10am - 9pm", "", "", "Hours", "9am - 10pm"],
  ["", "Region", "Central", "", "", "Region", "East"],
  ["", "", "", "", "", "", ""],
  ["Outlet 2", "Manager", "Mary", "", "Outlet 4", "Manager", "Kenneth"],
  ["", "Staff", "Xiao Ming", "", "", "Staff", "Siti"],
  ["", "Staff", "Rachel", "", "", "Staff", "Devon"],
  ["", "Hours", "10am - 10pm", "", "", "Hours", "11am - 9pm"],
  ["", "Region", "West", "", "", "Region", "North"],
  [
    "*Note: Outlet 3 closes 8pm on PH",
    "",
    "",
    "",
    "*Note: Outlet 4 closed Mondays",
    "",
    "",
  ],
];

const COL_HEADERS = ["A", "B", "C", "D", "E", "F", "G"];

interface CompiledOutlet {
  manager: string;
  staff: string[];
  hours: string;
  region: string;
  extra: Record<string, string>;
}

interface CompiledTableResult {
  schema_version: string;
  source: string;
  detected_regions: number;
  outlets: Record<string, CompiledOutlet>;
  footnotes: string[];
}

function compileVisualTable(grid: string[][]): CompiledTableResult {
  const numCols = grid[0]?.length ?? 0;

  // 1. Detect vertical regions split by completely empty spacer columns
  const regions: [number, number][] = [];
  let regionStart: number | null = null;
  for (let c = 0; c < numCols; c++) {
    const isBlankCol = grid.every(row => !(row[c] ?? "").trim());
    if (!isBlankCol && regionStart === null) {
      regionStart = c;
    } else if (isBlankCol && regionStart !== null) {
      regions.push([regionStart, c - 1]);
      regionStart = null;
    }
  }
  if (regionStart !== null) {
    regions.push([regionStart, numCols - 1]);
  }

  const outlets: Record<string, CompiledOutlet> = {};
  const footnotes: string[] = [];

  // 2. Scan each region independently, forward-filling parent labels
  for (const [startCol, endCol] of regions) {
    let currentOutlet: string | null = null;
    for (let r = 0; r < grid.length; r++) {
      const col0 = (grid[r][startCol] ?? "").trim();
      const col1 =
        startCol + 1 <= endCol ? (grid[r][startCol + 1] ?? "").trim() : "";
      const col2 =
        startCol + 2 <= endCol ? (grid[r][startCol + 2] ?? "").trim() : "";

      if (!col0 && !col1 && !col2) {
        currentOutlet = null; // blank spacer row ends current block
        continue;
      }

      if (col0.startsWith("*")) {
        footnotes.push(col0.replace(/^\*+/, "").trim());
        continue;
      }

      if (col0) {
        currentOutlet = col0;
        if (!outlets[currentOutlet]) {
          outlets[currentOutlet] = {
            manager: "",
            staff: [],
            hours: "",
            region: "",
            extra: {},
          };
        }
      }

      if (currentOutlet && col1) {
        const key = col1.toLowerCase();
        const entry = outlets[currentOutlet];
        if (key === "manager") entry.manager = col2;
        else if (key === "staff") {
          if (col2) entry.staff.push(col2);
        } else if (key === "hours") entry.hours = col2;
        else if (key === "region") entry.region = col2;
        else entry.extra[col1] = col2;
      }
    }
  }

  return {
    schema_version: "1.0",
    source: "Google Sheets ('table sample'!A1:G14)",
    detected_regions: regions.length,
    outlets,
    footnotes,
  };
}

type QueryId = "manager_o2" | "staff_o1" | "open_10pm";

export default function TableCompilerDemo() {
  const [grid, setGrid] = useState<string[][]>(() =>
    INITIAL_GRID.map(r => [...r])
  );
  const [leftTab, setLeftTab] = useState<"visual" | "csv">("visual");
  const [rightTab, setRightTab] = useState<"json" | "steps">("json");
  const [activeQuery, setActiveQuery] = useState<QueryId>("staff_o1");
  const tracked = useRef(false);

  const compiled = useMemo(() => compileVisualTable(grid), [grid]);

  const rawCsv = useMemo(() => {
    return grid
      .map(row =>
        row.map(cell => (cell.includes(",") ? `"${cell}"` : cell)).join(",")
      )
      .join("\n");
  }, [grid]);

  const queryResult = useMemo(() => {
    if (activeQuery === "manager_o2") {
      const mgr = compiled.outlets["Outlet 2"]?.manager || "(missing)";
      return {
        question: "Who manages Outlet 2?",
        rawProblem:
          "Raw CSV has no column headers and merges Outlet 2 and Outlet 4 onto the same row (Outlet 2,Manager,Mary,,Outlet 4,Manager,Kenneth).",
        compiledAnswer: `outlets["Outlet 2"].manager → "${mgr}"`,
      };
    }
    if (activeQuery === "staff_o1") {
      const staff = compiled.outlets["Outlet 1"]?.staff ?? [];
      return {
        question: "List all staff working at Outlet 1.",
        rawProblem:
          "In raw CSV, Col A is blank on rows 2–3 (,Staff,Jack,,,Staff,Wei Jie). Without forward-fill + region splitting, Jack and Wei Jie sit on the same unlabeled row.",
        compiledAnswer: `outlets["Outlet 1"].staff → [${staff.map(s => `"${s}"`).join(", ")}]`,
      };
    }
    const openLate = Object.entries(compiled.outlets)
      .filter(([, data]) => data.hours.toLowerCase().includes("10pm"))
      .map(([name]) => name);
    return {
      question: "Which outlets stay open until 10pm?",
      rawProblem:
        "Hours rows have blank outlet names in Col A and Col E, and footnotes sit below in row 12 with no foreign key.",
      compiledAnswer: `Matches (${openLate.length}): ${openLate.length ? openLate.join(", ") : "None"}`,
    };
  }, [activeQuery, compiled]);

  function handleCellChange(r: number, c: number, val: string) {
    setGrid(prev => {
      const next = prev.map(row => [...row]);
      next[r][c] = val;
      return next;
    });
  }

  function handleReset() {
    setGrid(INITIAL_GRID.map(r => [...r]));
    setActiveQuery("staff_o1");
  }

  return (
    <div
      onClickCapture={() => {
        if (!tracked.current) {
          tracked.current = true;
          trackEvent("sandbox_interacted", { sandbox: "table_compiler" });
        }
      }}
      className="not-prose my-8 border border-skin-line bg-skin-card bg-opacity-30 p-4 sm:p-5"
    >
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-skin-line pb-3">
        <div>
          <div className="font-mono text-xs text-skin-accent">
            Interactive visual-table demo · edit any cell
          </div>
          <div className="font-serif text-lg font-semibold text-skin-base">
            Non-Sequential Sheet Layout → Keyed Hash Map (JSON API)
          </div>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="border border-skin-line px-2 py-1 font-mono text-xs text-skin-base hover:border-skin-accent"
        >
          Reset sheet
        </button>
      </div>

      {/* Agent Query Comparison Bar */}
      <div className="mb-4 border border-skin-line bg-skin-fill p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs font-semibold text-skin-base">
            Test an agent query:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["staff_o1", "Staff at Outlet 1"],
                ["manager_o2", "Manager of Outlet 2"],
                ["open_10pm", "Open until 10pm?"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveQuery(id)}
                className={`border px-2 py-1 font-mono text-xs transition-colors ${
                  activeQuery === id
                    ? "border-skin-accent bg-skin-accent text-skin-inverted"
                    : "border-skin-line bg-skin-card bg-opacity-30 text-skin-base hover:border-skin-accent"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 gap-2 border-t border-skin-line pt-2 text-xs sm:grid-cols-2">
          <div className="border-l-2 border-skin-line pl-2.5">
            <div className="font-mono text-[11px] font-semibold opacity-75">
              Why raw CSV trips up agents
            </div>
            <p className="mt-0.5 leading-relaxed opacity-85">
              {queryResult.rawProblem}
            </p>
          </div>
          <div className="border-l-2 border-skin-accent pl-2.5">
            <div className="font-mono text-[11px] font-semibold text-skin-accent">
              Compiled JSON lookup (live)
            </div>
            <p className="mt-0.5 font-mono text-xs text-skin-base">
              {queryResult.compiledAnswer}
            </p>
          </div>
        </div>
      </div>

      {/* Split Pane */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Left: Visual Grid or Raw CSV */}
        <div className="flex flex-col border border-skin-line bg-skin-fill p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-skin-line pb-2">
            <span className="font-mono text-xs font-semibold text-skin-base">
              Human Sheet (&apos;table sample&apos;)
            </span>
            <div className="flex gap-1" role="tablist">
              {(
                [
                  ["visual", "Visual Grid"],
                  ["csv", "Raw CSV"],
                ] as const
              ).map(([tab, label]) => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={leftTab === tab}
                  onClick={() => setLeftTab(tab)}
                  className={`border px-2 py-0.5 font-mono text-[11px] uppercase ${
                    leftTab === tab
                      ? "border-skin-accent bg-skin-accent text-skin-inverted"
                      : "border-skin-line text-skin-base hover:border-skin-accent"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {leftTab === "visual" ? (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse font-mono text-[11px]">
                <thead>
                  <tr>
                    <th className="w-6 border border-skin-line bg-skin-card bg-opacity-40 px-1 py-1 text-center opacity-60">
                      #
                    </th>
                    {COL_HEADERS.map(h => (
                      <th
                        key={h}
                        className={`border border-skin-line bg-skin-card bg-opacity-40 px-1.5 py-1 text-center opacity-70 ${
                          h === "D" ? "w-4" : ""
                        }`}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {grid.map((row, rIdx) => (
                    <tr key={rIdx}>
                      <td className="border border-skin-line bg-skin-card bg-opacity-20 px-1 py-0.5 text-center opacity-50">
                        {rIdx + 1}
                      </td>
                      {row.map((cell, cIdx) => {
                        const isSpacerCol = cIdx === 3;
                        const isOutletHeader =
                          (cIdx === 0 || cIdx === 4) &&
                          cell.startsWith("Outlet");
                        const isKeyCol =
                          (cIdx === 1 || cIdx === 5) && cell.trim() !== "";
                        return (
                          <td
                            key={cIdx}
                            className={`border border-skin-line p-0 ${
                              isSpacerCol
                                ? "bg-skin-card bg-opacity-40"
                                : isOutletHeader
                                  ? "bg-skin-accent bg-opacity-15 font-semibold"
                                  : isKeyCol
                                    ? "bg-skin-card bg-opacity-30 font-medium"
                                    : ""
                            }`}
                          >
                            {isSpacerCol ? (
                              <div
                                className="h-6 w-3"
                                title="Blank spacer col"
                              />
                            ) : (
                              <input
                                type="text"
                                value={cell}
                                onChange={e =>
                                  handleCellChange(rIdx, cIdx, e.target.value)
                                }
                                aria-label={`Cell ${COL_HEADERS[cIdx]}${rIdx + 1}`}
                                className="w-full min-w-[68px] bg-transparent px-1.5 py-1 text-[11px] text-skin-base focus:bg-skin-card focus:outline-none"
                              />
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="mt-2 font-mono text-[11px] opacity-70">
                Try editing Outlet 1&apos;s Hours (C4) to{" "}
                <code>10am - 10pm</code> or renaming Jack (C2) to see the
                compiled JSON and live query update.
              </div>
            </div>
          ) : (
            <div className="flex flex-1 flex-col">
              <pre className="max-h-[340px] flex-1 overflow-auto border border-skin-line bg-skin-card bg-opacity-30 p-2.5 font-mono text-[11px] leading-relaxed text-skin-base">
                <code>{rawCsv}</code>
              </pre>
              <div className="mt-2 font-mono text-[11px] opacity-70">
                Notice how Col D becomes empty <code>,,</code>, parent labels
                disappear on rows 2–5, and left/right outlets merge onto the
                same line.
              </div>
            </div>
          )}
        </div>

        {/* Right: Compiled JSON or Parser Steps */}
        <div className="flex flex-col border border-skin-line bg-skin-fill p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-skin-line pb-2">
            <span className="font-mono text-xs font-semibold text-skin-base">
              Machine View ({compiled.detected_regions} regions detected)
            </span>
            <div className="flex gap-1" role="tablist">
              {(
                [
                  ["json", "Compiled JSON"],
                  ["steps", "Parser Logic"],
                ] as const
              ).map(([tab, label]) => (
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
                  {label}
                </button>
              ))}
            </div>
          </div>

          {rightTab === "json" ? (
            <pre className="max-h-[360px] flex-1 overflow-auto border border-skin-line bg-skin-card bg-opacity-30 p-2.5 font-mono text-[11px] leading-relaxed text-skin-base">
              <code>{JSON.stringify(compiled, null, 2)}</code>
            </pre>
          ) : (
            <ol className="space-y-2.5 py-1 text-xs leading-relaxed">
              <li className="border border-skin-line bg-skin-card bg-opacity-20 p-2.5">
                <div className="font-mono font-semibold text-skin-accent">
                  1. Detect vertical visual regions
                </div>
                <p className="mt-1 opacity-85">
                  Scan for completely empty spacer columns (Column D) to split
                  the sheet into independent left/right panels (<code>A:C</code>{" "}
                  and <code>E:G</code>) instead of reading across unrelated
                  outlets.
                </p>
              </li>
              <li className="border border-skin-line bg-skin-card bg-opacity-20 p-2.5">
                <div className="font-mono font-semibold text-skin-accent">
                  2. Forward-fill implicit parent labels
                </div>
                <p className="mt-1 opacity-85">
                  Carry <code>Outlet 1</code> down across blank left cells until
                  hitting a blank spacer row or a new outlet label. Group
                  repeated keys like <code>Staff</code> into an array.
                </p>
              </li>
              <li className="border border-skin-line bg-skin-card bg-opacity-20 p-2.5">
                <div className="font-mono font-semibold text-skin-accent">
                  3. Separate footnotes from records
                </div>
                <p className="mt-1 opacity-85">
                  Rows starting with <code>*</code> are captured under{" "}
                  <code>footnotes[]</code> rather than corrupting the last
                  outlet record.
                </p>
              </li>
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}
