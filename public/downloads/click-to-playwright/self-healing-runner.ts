/**
 * self-healing-runner.ts
 *
 * Starter template for "Explore with AI, compile to Playwright, self-heal on drift."
 *
 * Requirements:
 *   npm install -D @playwright/test typescript tsx
 *   npx playwright install chromium
 *
 * Environment variables (only needed when primary locator times out):
 *   LOCATOR_REPAIR_ENDPOINT  - HTTP endpoint accepting { model, prompt } or OpenAI-compatible chat URL
 *   LOCATOR_REPAIR_API_KEY   - API key for the LLM endpoint
 *   LOCATOR_REPAIR_MODEL     - Optional model identifier (default: "gpt-4o-mini")
 *   ALLOW_READONLY_HEAL      - Set to "1" to auto-retry risk: "read" steps after proposing a patch
 *
 * Security note:
 *   Add `storageState.json`, `.auth/`, and `downloads/` to `.gitignore`.
 *   Never commit live SSO cookies or session artifacts.
 */

import { chromium, type Locator, type Page } from "@playwright/test";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export type ActionRisk = "read" | "write";

export type SemanticLocatorSpec =
  | { kind: "testId"; value: string }
  | {
      kind: "role";
      role: Parameters<Page["getByRole"]>[0];
      name: string;
      exact?: boolean;
    }
  | { kind: "label"; value: string; exact?: boolean }
  | { kind: "text"; value: string; exact?: boolean };

export interface LocatorStep {
  id: string;
  intent: string;
  risk: ActionRisk;
  primary: SemanticLocatorSpec;
  timeoutMs?: number;
}

export interface LocatorRepairPatch {
  stepId: string;
  intent: string;
  risk: ActionRisk;
  timestamp: string;
  previous: SemanticLocatorSpec;
  proposed: SemanticLocatorSpec;
  reason: string;
  status: "pending_human_review";
}

const PATCH_FILE = path.resolve(process.cwd(), ".locator-repair.patch.json");

/**
 * Turn a typed SemanticLocatorSpec into a real Playwright Locator.
 * Deliberately excludes raw (x, y) pixel coordinates and fragile nth-child CSS paths.
 */
export function buildLocator(page: Page, spec: SemanticLocatorSpec): Locator {
  switch (spec.kind) {
    case "testId":
      return page.getByTestId(spec.value);
    case "role":
      return page.getByRole(spec.role, {
        name: spec.name,
        exact: spec.exact ?? true,
      });
    case "label":
      return page.getByLabel(spec.value, { exact: spec.exact ?? true });
    case "text":
      return page.getByText(spec.value, { exact: spec.exact ?? true });
  }
}

/**
 * Redact common PII and secret patterns from an Accessibility Tree snapshot
 * before sending any context to an external LLM endpoint.
 */
export function redactAriaSnapshot(raw: string): string {
  return (
    raw
      // Emails
      .replace(
        /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
        "[REDACTED_EMAIL]"
      )
      // Singapore NRIC/FIN pattern
      .replace(/\b[STFGM]\d{7}[A-Z]\b/gi, "[REDACTED_ID]")
      // Bearer / API-like tokens
      .replace(/\b(Bearer\s+)[A-Za-z0-9\-._~+/]+=*/gi, "$1[REDACTED_TOKEN]")
      .replace(/\b(sk|pk|tok|key)_[A-Za-z0-9_-]{12,}\b/g, "[REDACTED_KEY]")
      // Currency amounts
      .replace(
        /\b(?:SGD|USD|S\$|\$)\s?\d{1,3}(?:,\d{3})*(?:\.\d{2})?\b/gi,
        "[REDACTED_AMOUNT]"
      )
      // Long numeric account / phone strings (8+ digits)
      .replace(/\b\d{8,}\b/g, "[REDACTED_NUMBER]")
      // Cap payload size so snapshots stay small and focused
      .slice(0, 12_000)
  );
}

/**
 * Ask a pluggable OpenAI-compatible JSON endpoint to propose a replacement
 * semantic locator from the redacted Accessibility Tree snapshot.
 */
async function callRepairModel(
  step: LocatorStep,
  redactedSnapshot: string
): Promise<{ proposed: SemanticLocatorSpec; reason: string }> {
  const endpoint = process.env.LOCATOR_REPAIR_ENDPOINT;
  const apiKey = process.env.LOCATOR_REPAIR_API_KEY;
  const model = process.env.LOCATOR_REPAIR_MODEL ?? "gpt-4o-mini";

  if (!endpoint || !apiKey) {
    throw new Error(
      `Locator "${step.id}" timed out and LOCATOR_REPAIR_ENDPOINT / LOCATOR_REPAIR_API_KEY are not set. ` +
        `Update the primary locator manually after inspecting the portal.`
    );
  }

  const systemPrompt = [
    "You repair broken Playwright semantic locators using a redacted Accessibility Tree snapshot.",
    "Return ONLY valid JSON matching this schema:",
    '{"locatorType":"role"|"label"|"text"|"testId","role":"button"|"link"|"textbox"|"checkbox"|"combobox"|"menuitem"|"tab"|null,"name":"exact string","exact":true,"reason":"short explanation"}',
    "Never return CSS selectors, XPath, or x/y coordinates.",
  ].join("\n");

  const userPrompt = [
    `Step ID: ${step.id}`,
    `Intent: ${step.intent}`,
    `Previous locator: ${JSON.stringify(step.primary)}`,
    "Redacted Accessibility Tree snapshot:",
    redactedSnapshot,
  ].join("\n\n");

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    }),
  });

  if (!res.ok) {
    throw new Error(`Repair model request failed with HTTP ${res.status}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("Repair model returned an empty response.");
  }

  const parsed = JSON.parse(content) as {
    locatorType: "role" | "label" | "text" | "testId";
    role?: string | null;
    name: string;
    exact?: boolean;
    reason?: string;
  };

  let proposed: SemanticLocatorSpec;
  if (parsed.locatorType === "role" && parsed.role) {
    proposed = {
      kind: "role",
      role: parsed.role as Parameters<Page["getByRole"]>[0],
      name: parsed.name,
      exact: parsed.exact ?? true,
    };
  } else if (parsed.locatorType === "label") {
    proposed = {
      kind: "label",
      value: parsed.name,
      exact: parsed.exact ?? true,
    };
  } else if (parsed.locatorType === "testId") {
    proposed = { kind: "testId", value: parsed.name };
  } else {
    proposed = {
      kind: "text",
      value: parsed.name,
      exact: parsed.exact ?? true,
    };
  }

  return {
    proposed,
    reason:
      parsed.reason ?? "Matched closest semantic element in AXTree snapshot.",
  };
}

/**
 * Append a proposed locator repair to .locator-repair.patch.json for human diff review.
 */
export async function proposeLocatorRepair(
  step: LocatorStep,
  proposed: SemanticLocatorSpec,
  reason: string
): Promise<LocatorRepairPatch> {
  let existing: LocatorRepairPatch[] = [];
  try {
    const raw = await readFile(PATCH_FILE, "utf8");
    existing = JSON.parse(raw) as LocatorRepairPatch[];
  } catch {
    // First patch file write
  }

  const patch: LocatorRepairPatch = {
    stepId: step.id,
    intent: step.intent,
    risk: step.risk,
    timestamp: new Date().toISOString(),
    previous: step.primary,
    proposed,
    reason,
    status: "pending_human_review",
  };

  const next = [...existing.filter(item => item.stepId !== step.id), patch];
  await writeFile(PATCH_FILE, JSON.stringify(next, null, 2) + "\n", "utf8");
  return patch;
}

/**
 * Try the deterministic Playwright semantic locator first (zero LLM cost).
 * If it times out:
 *   1. Capture and redact the Accessibility Tree snapshot.
 *   2. Ask the repair model for a semantic replacement.
 *   3. Write the diff to .locator-repair.patch.json.
 *   4. Fail closed for write steps so a human approves the change before execution.
 */
export async function resilientLocate(
  page: Page,
  step: LocatorStep
): Promise<{ locator: Locator; healed: boolean }> {
  const timeoutMs = step.timeoutMs ?? 4_000;
  const primaryLocator = buildLocator(page, step.primary);

  try {
    await primaryLocator.waitFor({ state: "visible", timeout: timeoutMs });
    return { locator: primaryLocator, healed: false };
  } catch {
    // Fall through to redacted AXTree repair proposal
  }

  const root =
    (await page.locator("main").count()) > 0
      ? page.locator("main")
      : page.locator("body");
  const rawSnapshot = await root.ariaSnapshot();
  const redactedSnapshot = redactAriaSnapshot(rawSnapshot);

  const { proposed, reason } = await callRepairModel(step, redactedSnapshot);
  await proposeLocatorRepair(step, proposed, reason);

  if (step.risk === "write" || process.env.ALLOW_READONLY_HEAL !== "1") {
    throw new Error(
      `[HUMAN APPROVAL REQUIRED] Step "${step.id}" (${step.risk}) drifted. ` +
        `Proposed repair saved to ${PATCH_FILE}. Review the diff and update the primary locator before re-running.`
    );
  }

  const healedLocator = buildLocator(page, proposed);
  await healedLocator.waitFor({ state: "visible", timeout: timeoutMs });
  return { locator: healedLocator, healed: true };
}

/**
 * Anonymized example: export a weekly campaign report from a partner portal
 * using a locally saved SSO session (never committed to Git).
 */
export async function exportPartnerCampaignCsv(): Promise<void> {
  const portalUrl =
    process.env.PARTNER_PORTAL_URL ??
    "https://portal.example.internal/campaigns";
  const storageStatePath = path.resolve(
    process.cwd(),
    ".auth/storageState.json"
  );
  const downloadDir = path.resolve(process.cwd(), "downloads");
  await mkdir(downloadDir, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    storageState: storageStatePath,
    acceptDownloads: true,
  });
  const page = await context.newPage();

  try {
    await page.goto(portalUrl, { waitUntil: "domcontentloaded" });

    // 1. Precondition check: make sure the session did not expire to an SSO login screen
    const heading = page.getByRole("heading", {
      name: "Partner Campaign Portal",
    });
    await heading.waitFor({ state: "visible", timeout: 8_000 });

    // 2. Locate the export action via semantic ARIA role (not x/y pixels or hashed CSS)
    const { locator: exportBtn, healed } = await resilientLocate(page, {
      id: "export-campaign-csv",
      intent: "Download the weekly campaign performance CSV report",
      risk: "read",
      primary: {
        kind: "role",
        role: "button",
        name: "Export CSV",
        exact: true,
      },
    });

    if (healed) {
      console.warn(
        `Step "export-campaign-csv" used a proposed locator repair. Commit the reviewed diff from ${PATCH_FILE}.`
      );
    }

    // 3. Trigger download and wait for the browser download event (never sleep())
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      exportBtn.click(),
    ]);
    const targetPath = path.join(downloadDir, download.suggestedFilename());
    await download.saveAs(targetPath);

    console.log(`Saved report to ${targetPath}`);
  } finally {
    await context.close();
    await browser.close();
  }
}

// Run directly via: npx tsx self-healing-runner.ts
if (require.main === module) {
  exportPartnerCampaignCsv().catch(err => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
