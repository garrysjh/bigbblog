# Bigbblog Content & Sandbox Audit Guide

Use this rubric to audit any blog article (`src/content/blog/*.md|*.mdx`), interactive sandbox (`src/components/islands/*.tsx`), or LinkedIn post (`content-queue.md`) before publishing.

## 1. Blog Article Audit
- **Proof Rule:** If the post claims *"I built this"*, does it include a working demo, runnable code, or concrete artifact?
- **Voice & AI-Tell Check:** Flag any "It's not X, it's Y", "No X, no Y, no Z", "Here's the thing", "At its core", forced triads, inflated claims, or filler closers.
- **Technical Honesty:** Do code snippets handle obvious real-world edge cases, or explicitly call out simplifications/trade-offs?
- **Visual Grounding:** Does the post show the real artifact (screenshot, diagram, or interactive widget) early enough to anchor the reader?
- **Frontmatter & Build:** Valid `pubDatetime`, `slug`, `tags`, `description`, and clean `npx astro check && npx astro build`.

## 2. Interactive Sandbox / Element Audit
- **True Interactivity:** Does editing inputs or clicking controls actually change behavior/output dynamically (avoid hardcoded mock paths when dynamic evaluation is simple)?
- **Sync & Edge Cases:** If two views claim to stay in sync, test adding/deleting/renaming items on both sides—does anything silently drop or desync?
- **Visual Clarity:** Can a reader understand the relationships/topology at a glance without reading code?
- **Theme & Layout:** Uses `bigbblog` Tailwind tokens (`skin-line`, `skin-card`, `skin-accent`, `skin-base`, `skin-fill`), wraps cleanly on mobile, and uses `client:visible`.
- **Accessibility & Telemetry:** Interactive controls have `aria-label` / `role`, keyboard focus states, and first-interaction `trackEvent("sandbox_interacted", ...)`.

## 3. LinkedIn Post Audit
- **Above-the-Fold Hook (~210 chars):** Does the opening 1–2 lines deliver a concrete tension, result, or contrarian claim before LinkedIn's "...more" cut?
- **Format & Voice:** Natural short paragraphs (no broetry one-sentence-per-line spam), no em dashes, no emoji bullets, no engagement bait ("Agree?", "Thoughts?").
- **Distribution:** External blog link placed in the **first comment**, not the post body.
- **Asset Spec:** Clear visual/GIF/screenshot instruction for *"I built this"* posts; clean text for *"I think this"* posts.

## Audit Output Format
Record findings in `content-queue.md` under `## Pending Audit & Recommended Changes` using:
- **Severity:** `High` (bug / broken UX / factual error) | `Medium` (clarity, hook, or interactivity gap) | `Polish` (nice-to-have refinement)
- **Target:** File path or queue item ID
- **Issue & Recommended Change:** Specific, actionable edit the author can approve with a one-line reply (e.g., *"Apply A1, A2, S1; skip L1"*).
