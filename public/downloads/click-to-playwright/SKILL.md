---
name: click-to-playwright
description: Turn an exploratory AI browser workflow into a deterministic, version-controlled TypeScript Playwright script with semantic ARIA locators, PII-redacted self-healing proposals, and security graduation gates. Use when converting manual click tasks or browser-agent runs on internal or partner portals into repeatable automation.
---

# Click to Playwright (`click-to-playwright`)

Use this skill to move a web workflow off ad-hoc AI clicks and onto deterministic Playwright code. The goal is simple: let an AI browser agent explore the page once, compile the verified path into strict semantic locators, and only call an LLM when the UI actually drifts.

## How to Feed Your Clicks to This Skill

1. **Playwright's built-in recorder (`npx playwright codegen`, recommended):** Run `npx playwright codegen --load-storage=.auth/storageState.json https://portal.example.internal`, click through the task yourself once, save the generated file, and pass it with this skill to your coding agent (Claude Code, Codex, Cursor, or Antigravity) to harden locators, add assertions, and wrap fragile steps in `resilientLocate()`.
2. **Live browser agent (Playwright MCP or Chrome extension):** Let the agent inspect the live portal once via Accessibility Tree snapshots (`ariaSnapshot()`) and emit the compiled Playwright script directly.
3. **Short screen recording or screenshots + notes (fallback):** Useful when you cannot run `codegen` locally to show the step sequence and visible labels, with the caveat that video and screenshots cannot see hidden `data-testid` attributes or exact ARIA roles, so locators still need a quick live-page check.

## Phase 1: Explore Once (Never Record Raw Coordinates)

Walk the workflow interactively against the target portal using **Accessibility Tree (AXTree) snapshots** instead of screenshots or fixed `(x, y)` coordinates.

For each step in the flow, record:

1. **Intent:** What the step accomplishes in plain English (for example, "export weekly campaign CSV").
2. **Primary locator candidate:** Prefer Playwright's semantic locator order:
   1. `getByTestId(...)` (only if the team owns the app or a stable attribute exists)
   2. `getByRole(role, { name })`
   3. `getByLabel(...)`
   4. `getByPlaceholder(...)` or `getByText(...)` (exact match when possible)
3. **Post-condition assertion:** What proves the action worked (for example, a download event fired, a heading changed, or a toast appeared).
4. **Risk classification:**
   - `read` — navigates, filters, searches, or downloads a non-sensitive report.
   - `write` — submits a form, updates a record, approves a payout, uploads a file, or changes access.

If a step acts on a table row, **never** locate the row by index (`nth(0)` or "first row"). Anchor it to a unique business key (`row.filter({ hasText: campaignId })`).

## Phase 2: Compile to Deterministic Playwright

Generate a standalone TypeScript script built around `self-healing-runner.ts`:

- **No raw pixel clicks:** Never emit `page.mouse.click(x, y)`.
- **No blind sleeps:** Never emit `page.waitForTimeout(...)`. Rely on Playwright's built-in auto-waiting and explicit assertions (`expect(locator).toBeVisible()`).
- **Explicit preconditions and postconditions:** Assert the expected page heading or URL before clicking, and verify the state change after.
- **No LLM calls on normal runs:** When the UI matches the compiled locators, the script runs deterministically with zero token cost.

## Phase 3: Wire the Self-Healing Fallback Safely

Wrap fragile targets in `resilientLocate(page, step)`:

1. Try the primary semantic locator first with a short timeout (for example, 3000–5000 ms).
2. On `TimeoutError`, capture a minimal Accessibility Tree snapshot via `page.locator("main").ariaSnapshot()` (or `page.locator("body").ariaSnapshot()` if no `<main>` landmark exists).
3. Pass the snapshot through `redactAriaSnapshot()` before any network call. Strip emails, NRIC/ID patterns, bearer tokens, account numbers, and currency values so live customer or employee data never leaves the machine.
4. Ask the LLM to return strict JSON matching `{ locatorType, role, name, exact, reason }`.
5. Write the proposed diff to `.locator-repair.patch.json` for PR review.
6. **Fail closed on `write` steps:** Never auto-click a mutating action with a newly guessed locator. Exit non-zero and wait for human approval. Only allow automatic retry on explicitly tagged `risk: "read"` steps when `ALLOW_READONLY_HEAL=1` is set.

## Phase 4: Security & API Graduation Gate

Before scheduling or sharing the script, check every item below:

- [ ] **Session hygiene:** Confirm `storageState.json`, `.auth/`, browser profiles, and `.env` are listed in `.gitignore`. Never commit live SSO cookies or session tokens.
- [ ] **Least privilege:** Run against a dedicated, scoped service or read-only role where the portal supports it. Do not reuse a super-admin SSO profile for routine exports.
- [ ] **Prompt-injection boundary:** Keep external untrusted text (vendor notes, support tickets, user comments) out of any prompt that also has browser-action permissions.
- [ ] **Patch audit:** Treat `.locator-repair.patch.json` like code. Review the diff and commit the updated primary locator to Git once verified.

### When to Stop Automating Clicks

Stop and request a real scoped API or webhook instead of hardening a Playwright script if **any** of these apply:

- The workflow moves money, approves payouts, or modifies financial ledgers.
- It bulk-exports personal data (PII) or regulated customer records.
- It grants, modifies, or revokes user access and permissions.
- It runs more than once a day or powers a customer-facing SLA.
- The portal has strict bot/MFA controls that would require bypassing security checks to run unattended. (Never bypass MFA, CAPTCHAs, or access controls.)
