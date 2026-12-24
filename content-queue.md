# Bigbblog & LinkedIn Content Queue

## Cadence & Rules
- **Blog:** 1 flagship article every 2 weeks, with an interactive demo.
- **LinkedIn:** 2–3 posts per week (Tue & Thu at 8:30 AM SGT, optional Sat), derived from the flagship article at different angles plus opinion posts.
- **Proof Rule:** Attach a demo/visual when claiming *"I built this"*; no demo required when claiming *"I think this"*.
- **Publishing Rule:** Stage drafts for final OK before publishing; always place the blog URL in the first comment (not the post body).
- **Voice Rule:** Plain, concrete engineering notes. No AI tells ("It's not X, it's Y", "No X, no Y, no Z", em dashes in LinkedIn posts, broetry, or engagement bait).

---

## Pending Queue

### 1. Flagship Blog Post (Week 1)
- **ID:** `blog-001`
- **Status:** `ready-to-publish`
- **File:** `src/content/blog/agent-readable-layer-for-human-workflows.mdx`
- **Demo:** `src/components/islands/FlowchartCompilerDemo.tsx`
- **Live URL (after deploy):** `https://garryshi.com/posts/agent-readable-layer-for-human-workflows/`
- **Target Publish:** Before Week 1 Tuesday 8:30 AM SGT

### 2. LinkedIn Post 1 — Build & Demo Angle
- **ID:** `li-001`
- **Status:** `pending`
- **Target Slot:** Week 1 · Tuesday 8:30 AM SGT
- **Type:** `I built this` (attach 20–30s screen recording of `FlowchartCompilerDemo` or Google Sheet screenshot)
- **Depends On:** `blog-001` live on `garryshi.com`
- **Post Copy:**
  > At work, I had to wire an AI Customer Support agent into a decision flowchart originally built to train L1 BPO agents.
  >
  > The entire playbook lived in a Google Sheet. Boxes of text, unicode arrows pointing left and right, and color-coded cells marking where an agent should escalate to L2. A human trainer can read it in ten seconds. Dump that sheet to CSV and hand it to an LLM, and the layout collapses into empty commas and floating YES/NO labels.
  >
  > Instead of asking ops to rewrite their playbooks in YAML or forcing the LLM to guess from raw cells, I put a small compiler in the middle.
  >
  > A 60-line Google Apps Script reads the sheet values and background colors, walks the arrows, validates that every decision branch has both a YES and NO path, and serves a clean JSON state machine over an HTTP endpoint. When ops changes the auto-refund cap from $50 to $75 in one cell, the agent picks up the new rule on its next fetch with zero prompt edits.
  >
  > I wrote up the full breakdown and built a small interactive demo where you can edit either the visual blocks or the Mermaid text and watch a simulated support agent trace three different customer emails through the compiled graph.
  >
  > Link to the post and interactive demo is in the first comment.
- **First Comment:**
  > Full write-up, Apps Script code, and interactive flowchart compiler demo here: https://garryshi.com/posts/agent-readable-layer-for-human-workflows/
  >
  > If your team maintains SOPs in Sheets, Notion, or Figma, how are you feeding them to agents right now?

### 3. LinkedIn Post 2 — Architecture Opinion Angle
- **ID:** `li-002`
- **Status:** `pending`
- **Target Slot:** Week 1 · Thursday 8:30 AM SGT
- **Type:** `I think this` (text-only, no demo required)
- **Depends On:** `blog-001` live on `garryshi.com`
- **Post Copy:**
  > Most enterprise AI projects break on the same mismatch: humans reason spatially, while agents need structured text.
  >
  > When you build an agent on top of company workflows, someone always suggests one of two fixes. Either force non-technical teams to maintain YAML, JSON, or Mermaid in Git, or paste screenshots and raw spreadsheets straight into the system prompt and hope the model follows the branches.
  >
  > Both fail in production. Ops teams abandon text syntax within two weeks, so your machine spec goes stale. Meanwhile, raw visual exports cause silent branch hallucinations as soon as a workflow grows past a dozen steps.
  >
  > A workflow artifact should have two synced interfaces. Humans edit the visual layout (a spreadsheet, a flowchart, a table). A lightweight compiler turns that layout into a validated graph or API for the agent. Once both sides share the same underlying schema, you can even go the other way: when an agent hits a new edge case in production, it can propose a new branch in structured text that renders back into the visual view for human sign-off.
  >
  > Before writing a longer system prompt to make an agent "understand" a messy internal doc, check if a 60-line compiler and an API endpoint solves the problem permanently.
- **First Comment:**
  > I wrote more on how I applied this to a Customer Support Google Sheet flowchart (with a live two-way demo): https://garryshi.com/posts/agent-readable-layer-for-human-workflows/

### 4. LinkedIn Post 3 — Tactical Apps Script Angle
- **ID:** `li-003`
- **Status:** `pending`
- **Target Slot:** Week 2 · Tuesday 8:30 AM SGT
- **Type:** `I built this` (attach side-by-side image of the color-coded Google Sheet flowchart and JSON output)
- **Depends On:** `blog-001` live on `garryshi.com`
- **Post Copy:**
  > Google Apps Script is one of the most underrated tools for shipping internal AI workflows quickly.
  >
  > When we needed an AI agent to follow an L1 Customer Support flowchart stored in Google Sheets, spinning up a whole new workflow web app would have killed adoption. Ops already knew Sheets, already had permissions set up, and updated policies there weekly.
  >
  > So we left the spreadsheet alone and added a `doGet()` web app script behind it:
  >
  > 1. Read `getDisplayValues()` and `getBackgrounds()` to distinguish triggers, decisions, automated actions, and L2 escalations.
  > 2. Walk the arrow cells to build an explicit adjacency list.
  > 3. Run compile-time checks (catch missing YES/NO branches or orphaned boxes before an agent ever hits them).
  > 4. Return deterministic JSON over HTTPS for the agent to consume.
  >
  > Ops keeps their spreadsheet. Engineering gets a versioned, testable JSON contract. You can replay 50 past support tickets against the compiled graph to verify that a high-value refund still routes to L2 before any policy change goes live.
  >
  > I put the full 60-line Apps Script template and a live sandbox in my latest post (link in comments).
- **First Comment:**
  > Copy-pasteable Apps Script template + interactive demo: https://garryshi.com/posts/agent-readable-layer-for-human-workflows/

---

## Upcoming Backlog (Add ideas here)
- **Flagship Blog #2 (Week 3):** *(TBD — spec recorder: human clicks visually, machine gets a replayable spec)*

---

## Run Log
| Date (SGT) | Item ID | Action Taken | Status |
| :--- | :--- | :--- | :--- |
| 2026-12-24 | `blog-001`, `li-001..003` | Initialized queue with flagship post, interactive demo, and 3 LinkedIn drafts | `queued` |
| 2026-12-24 (Test Run) | `li-001` | Checked queue: `blog-001` is `ready-to-publish` (deploy pending). Kept `li-001` staged with copy + first comment + demo checklist; 3 pending LinkedIn posts remain. | `staged-waiting-deploy` |
